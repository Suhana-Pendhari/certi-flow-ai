import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import fs from 'fs/promises';
import { downloadCertificatePDF } from './cloudinaryService.js';
import { generateCertificatePDF } from './pdfService.js';
import { CREATOR_NAME, APP_NAME } from '../utils/constants.js';

// ─── Provider detection ───────────────────────────────────────────────────────

const resendApiKey = () => (process.env.RESEND_API_KEY || '').trim();
const gmailUser    = () => (process.env.GMAIL_USER || '').trim();
const gmailPassword = () => (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');

const useResend = () => Boolean(resendApiKey());

export const logEmailConfig = () => {
  if (useResend()) {
    console.log(`[Email] ✅ Provider: Resend (API key set, length: ${resendApiKey().length})`);
  } else if (gmailUser() && gmailPassword()) {
    console.log(`[Email] ✅ Provider: Gmail SMTP — ${gmailUser()} (password length: ${gmailPassword().length})`);
    console.warn('[Email] ⚠️  Gmail SMTP may be blocked on Render free tier. Set RESEND_API_KEY to avoid timeouts.');
  } else {
    console.warn('[Email] ⚠️  No email provider configured. Set RESEND_API_KEY (recommended) or GMAIL_USER + GMAIL_APP_PASSWORD.');
  }
};

// ─── PDF buffer helpers ───────────────────────────────────────────────────────

const asBuffer = (value) => {
  if (!value) return null;
  if (Buffer.isBuffer(value)) return value.length ? value : null;
  if (value.buffer) {
    const buffer = Buffer.from(value.buffer);
    return buffer.length ? buffer : null;
  }
  return null;
};

const loadPdfBuffer = async ({ pdfBuffer, localFilePath, cloudinaryUrl, filePath, fileName, design, studentName }) => {
  // 1. MongoDB stored buffer (fastest, works on any host)
  const stored = asBuffer(pdfBuffer);
  if (stored) return stored;

  // 2. Local filesystem (only works if the file still exists on this machine)
  if (localFilePath) {
    try {
      return await fs.readFile(localFilePath);
    } catch {
      // ephemeral filesystem — expected on Render
    }
  }

  // 3. Cloudinary / remote URL (skip internal /api/ paths)
  const url = [cloudinaryUrl, filePath].find((v) => v && !String(v).includes('/api/'));
  if (url) {
    try {
      return await downloadCertificatePDF(url);
    } catch {
      // fall through to regeneration
    }
  }

  // 4. Regenerate from design
  if (design && studentName) {
    const { pdfBuffer: rebuilt } = await generateCertificatePDF(design, studentName, fileName || 'Certificate.pdf');
    return rebuilt;
  }

  throw new Error('Certificate PDF could not be loaded for email attachment');
};

// ─── Email content ────────────────────────────────────────────────────────────

const emailContent = ({ studentName, eventName, organization, certificateTitle }) => ({
  subject: `Your ${certificateTitle || 'Certificate of Completion'}`,
  body: `Dear ${studentName},

Congratulations! We are pleased to present you with your certificate for completing ${eventName || 'the program'}.

${organization ? `Issued by: ${organization}\n\n` : ''}Your certificate is attached to this email. Please download and save it for your records.

Best regards,
${CREATOR_NAME}
${APP_NAME}`,
});

// ─── Resend sender ────────────────────────────────────────────────────────────

const sendViaResend = async ({ to, subject, text, fileName, fileBuffer }) => {
  const resend = new Resend(resendApiKey());

  // Resend requires a verified sender domain.
  // "onboarding@resend.dev" works for testing on the free plan.
  // Once you verify your own domain in the Resend dashboard, change this to
  // something like: `"CertiFlow AI" <noreply@yourdomain.com>`
  const from = process.env.RESEND_FROM_EMAIL || 'CertiFlow AI <onboarding@resend.dev>';

  console.log(`[Email] Resend: sending to ${to} from ${from}`);

  const result = await resend.emails.send({
    from,
    to,
    subject,
    text,
    attachments: [
      {
        filename: fileName || 'Certificate.pdf',
        content: fileBuffer,  // Buffer is accepted by Resend SDK
      },
    ],
  });

  if (result.error) {
    throw new Error(`Resend error: ${result.error.message || JSON.stringify(result.error)}`);
  }

  console.log(`[Email] Resend: delivered (id: ${result.data?.id}) → ${to}`);
};

// ─── Gmail SMTP sender (fallback) ────────────────────────────────────────────

let cachedTransporter = null;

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
  cachedTransporter = createTransport(587, false);
  return cachedTransporter;
};

const sendViaGmail = async ({ to, subject, text, fileName, fileBuffer }) => {
  // Attempt 1: port 587 STARTTLS
  try {
    console.log(`[Email] Gmail SMTP port 587 → ${to}`);
    await getTransporter().sendMail({
      from: `"${APP_NAME}" <${gmailUser()}>`,
      to,
      subject,
      text,
      attachments: [{ filename: fileName || 'Certificate.pdf', content: fileBuffer, contentType: 'application/pdf' }],
    });
    console.log(`[Email] Sent via port 587 → ${to}`);
    return;
  } catch (err587) {
    const authFailed = err587?.code === 'EAUTH' || /invalid login|username and password|authentication/i.test(err587?.message || '');
    if (authFailed) {
      throw new Error(
        `Gmail authentication failed. Use a Gmail App Password (not your regular password). ` +
        `Get one at myaccount.google.com/apppasswords. Original: ${err587.message}`
      );
    }
    console.warn(`[Email] Port 587 failed (${err587.code || err587.message}). Trying port 465...`);
    const isTimeout = err587?.code === 'ETIMEDOUT' || err587?.code === 'ESOCKET' || /timeout/i.test(err587?.message || '');
    if (!isTimeout) throw err587;
  }

  // Attempt 2: port 465 SSL
  cachedTransporter = null;
  const fallback = createTransport(465, true);
  try {
    console.log(`[Email] Gmail SMTP port 465 → ${to}`);
    await fallback.sendMail({
      from: `"${APP_NAME}" <${gmailUser()}>`,
      to,
      subject,
      text,
      attachments: [{ filename: fileName || 'Certificate.pdf', content: fileBuffer, contentType: 'application/pdf' }],
    });
    console.log(`[Email] Sent via port 465 → ${to}`);
  } catch (err465) {
    console.error(`[Email] Port 465 also failed (${err465.code || err465.message})`);
    throw new Error(
      `Email delivery failed on both SMTP port 587 and 465 — Render free tier blocks outbound SMTP. ` +
      `Set RESEND_API_KEY to fix this. Error: ${err465.message}`
    );
  } finally {
    fallback.close();
  }
};

// ─── Public API ───────────────────────────────────────────────────────────────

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
  if (!studentEmail) throw new Error('Student email is missing');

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

  const payload = {
    to: studentEmail,
    subject: content.subject,
    text: content.body,
    fileName,
    fileBuffer,
  };

  if (useResend()) {
    await sendViaResend(payload);
  } else {
    await sendViaGmail(payload);
  }

  return { success: true, pdfBuffer: fileBuffer };
};
