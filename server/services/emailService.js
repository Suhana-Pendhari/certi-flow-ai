import nodemailer from 'nodemailer';
import fs from 'fs/promises';
import { downloadCertificatePDF } from './cloudinaryService.js';
import { generateCertificatePDF } from './pdfService.js';
import { CREATOR_NAME, APP_NAME } from '../utils/constants.js';

let cachedTransporter = null;

const gmailUser = () => (process.env.GMAIL_USER || '').trim();

const gmailPassword = () => (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');

const getFromAddress = () => `"${APP_NAME}" <${gmailUser()}>`;

const createTransport = (port, secure) =>
  nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port,
    secure,
    family: 4,
    auth: { user: gmailUser(), pass: gmailPassword() },
    connectionTimeout: 20000,
    greetingTimeout: 20000,
    socketTimeout: 60000,
    requireTLS: !secure,
  });

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;
  if (!gmailUser() || !gmailPassword()) {
    throw new Error('Gmail is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env');
  }
  // Port 587 on IPv4 is the connection that succeeds on this network.
  // Forcing IPv4 avoids the IPv6 "Connection timeout" from smtp.gmail.com.
  cachedTransporter = createTransport(587, false);
  return cachedTransporter;
};

export const logEmailConfig = () => {
  const user = gmailUser();
  const pass = gmailPassword();
  if (!user && !pass) {
    console.warn('[Email] ⚠️  GMAIL_USER and GMAIL_APP_PASSWORD are not set — email sending will fail');
  } else if (!user) {
    console.warn('[Email] ⚠️  GMAIL_USER is not set');
  } else if (!pass) {
    console.warn('[Email] ⚠️  GMAIL_APP_PASSWORD is not set');
  } else {
    console.log(`[Email] ✅ Gmail configured: ${user} (password length: ${pass.length})`);
  }
};

const asBuffer = (value) => {
  if (!value) return null;
  if (Buffer.isBuffer(value)) return value.length ? value : null;
  if (value.buffer) {
    const buffer = Buffer.from(value.buffer);
    return buffer.length ? buffer : null;
  }
  return null;
};

const emailContent = ({ studentName, eventName, organization, certificateTitle }) => ({
  subject: `Your ${certificateTitle || 'Certificate of Completion'}`,
  body: `Dear ${studentName},

Congratulations! We are pleased to present you with your certificate for completing ${eventName || 'the program'}.

${organization ? `Issued by: ${organization}\n\n` : ''}Your certificate is attached to this email. Please download and save it for your records.

Best regards,
${CREATOR_NAME}
${APP_NAME}`,
});

const loadPdfBuffer = async ({ pdfBuffer, localFilePath, cloudinaryUrl, filePath, fileName, design, studentName }) => {
  const stored = asBuffer(pdfBuffer);
  if (stored) return stored;

  if (localFilePath) {
    try {
      return await fs.readFile(localFilePath);
    } catch {
      // The file may have been saved on another machine.
    }
  }

  const url = [cloudinaryUrl, filePath].find((value) => value && !String(value).includes('/api/'));
  if (url) {
    try {
      return await downloadCertificatePDF(url);
    } catch {
      // Rebuild from the saved design below.
    }
  }

  if (design && studentName) {
    const { pdfBuffer: rebuilt } = await generateCertificatePDF(design, studentName, fileName || 'Certificate.pdf');
    return rebuilt;
  }

  throw new Error('Certificate PDF could not be loaded for email attachment');
};

const sendWithFallback = async (message) => {
  // Attempt 1: port 587 STARTTLS (IPv4)
  try {
    console.log(`[Email] Attempting SMTP port 587 → ${message.to}`);
    await getTransporter().sendMail(message);
    console.log(`[Email] Sent via port 587 → ${message.to}`);
    return;
  } catch (error) {
    console.warn(`[Email] Port 587 failed (${error.code || error.message}). Trying port 465...`);
    const timedOut = error?.code === 'ETIMEDOUT' || error?.code === 'ESOCKET' || /timeout/i.test(error?.message || '');
    const authFailed = error?.code === 'EAUTH' || /invalid login|username and password|authentication/i.test(error?.message || '');
    // Auth errors won't be fixed by switching ports — rethrow immediately with a clear message
    if (authFailed) {
      throw new Error(
        `Gmail authentication failed. Check GMAIL_USER and GMAIL_APP_PASSWORD in Render environment variables. ` +
        `Make sure you are using a Gmail App Password (not your regular password). ` +
        `Original error: ${error.message}`
      );
    }
    if (!timedOut) throw error;
  }

  // Attempt 2: port 465 SSL (IPv4)
  cachedTransporter = null;
  const fallback = createTransport(465, true);
  try {
    console.log(`[Email] Attempting SMTP port 465 → ${message.to}`);
    await fallback.sendMail(message);
    console.log(`[Email] Sent via port 465 → ${message.to}`);
  } catch (error465) {
    console.error(`[Email] Port 465 also failed (${error465.code || error465.message})`);
    throw new Error(
      `Email delivery failed on both port 587 and 465. ` +
      `This may mean Render is blocking outbound SMTP or Gmail credentials are wrong. ` +
      `Error: ${error465.message}`
    );
  } finally {
    fallback.close();
  }
};

export const sendCertificateEmail = async ({
  studentName,
  studentEmail,
  filePath,
  localFilePath,
  cloudinaryUrl,
  pdfBuffer,
  fileName,
  eventName,
  organization,
  certificateTitle,
  design,
}) => {
  if (!studentEmail) {
    throw new Error('Student email is missing');
  }

  const content = emailContent({ studentName, eventName, organization, certificateTitle });
  const fileBuffer = await loadPdfBuffer({
    pdfBuffer,
    localFilePath,
    cloudinaryUrl,
    filePath,
    fileName,
    design,
    studentName,
  });

  if (!fileBuffer?.length) {
    throw new Error('Certificate PDF could not be loaded for email attachment');
  }

  await sendWithFallback({
    from: getFromAddress(),
    to: studentEmail,
    subject: content.subject,
    text: content.body,
    attachments: [
      {
        filename: fileName || 'Certificate.pdf',
        content: fileBuffer,
        contentType: 'application/pdf',
      },
    ],
  });

  return { success: true, pdfBuffer: fileBuffer };
};
