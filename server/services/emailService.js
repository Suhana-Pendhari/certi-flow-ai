import nodemailer from 'nodemailer';
import fs from 'fs/promises';
import { generateEmail } from './aiService.js';
import { downloadCertificatePDF } from './cloudinaryService.js';
import { generateCertificatePDF } from './pdfService.js';
import { CREATOR_NAME, APP_NAME } from '../utils/constants.js';

let cachedTransporter = null;

const getTransporter = async () => {
  if (cachedTransporter) return cachedTransporter;

  const user = (process.env.GMAIL_USER || '').trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');

  if (!user || !pass) {
    throw new Error('Gmail credentials not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env');
  }

  const attempts = [
    { host: 'smtp.gmail.com', port: 465, secure: true },
    { host: 'smtp.gmail.com', port: 587, secure: false },
  ];

  let lastError = null;
  for (const options of attempts) {
    const transporter = nodemailer.createTransport({
      ...options,
      auth: { user, pass },
    });
    try {
      await transporter.verify();
      cachedTransporter = transporter;
      return transporter;
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(lastError?.message || 'Could not connect to Gmail SMTP');
};

const defaultEmailContent = ({ studentName, eventName, organization, certificateTitle }) => ({
  subject: `Your ${certificateTitle || 'Certificate of Completion'}`,
  body: `Dear ${studentName},

Congratulations! We are pleased to present you with your certificate for completing ${eventName || 'the program'}.

${organization ? `Issued by: ${organization}\n\n` : ''}Your certificate is attached to this email. Please download and save it for your records.

Best regards,
${CREATOR_NAME}
${APP_NAME}`,
});

const loadPdfBuffer = async ({ localFilePath, cloudinaryUrl, filePath, fileName, design, studentName }) => {
  if (localFilePath) {
    try {
      return await fs.readFile(localFilePath);
    } catch {
      // continue
    }
  }

  const url = cloudinaryUrl || filePath;
  if (url) {
    try {
      return await downloadCertificatePDF(url);
    } catch {
      // continue
    }
  }

  if (design && studentName) {
    const { pdfBuffer } = await generateCertificatePDF(design, studentName, fileName || 'Certificate.pdf');
    return pdfBuffer;
  }

  throw new Error('Certificate PDF could not be loaded for email attachment');
};

export const sendCertificateEmail = async ({
  studentName,
  studentEmail,
  filePath,
  localFilePath,
  cloudinaryUrl,
  fileName,
  eventName,
  organization,
  certificateTitle,
  design,
  useAI = false,
}) => {
  if (!studentEmail) {
    throw new Error('Student email is missing');
  }

  const transporter = await getTransporter();
  let emailContent;

  if (useAI) {
    try {
      emailContent = await generateEmail({ studentName, eventName, organization, certificateTitle });
      emailContent.body = `${emailContent.body}\n\n— ${CREATOR_NAME}\n${APP_NAME}`;
    } catch {
      emailContent = defaultEmailContent({ studentName, eventName, organization, certificateTitle });
    }
  } else {
    emailContent = defaultEmailContent({ studentName, eventName, organization, certificateTitle });
  }

  const fileBuffer = await loadPdfBuffer({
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

  await transporter.sendMail({
    from: `"${APP_NAME}" <${(process.env.GMAIL_USER || '').trim()}>`,
    to: studentEmail,
    subject: emailContent.subject || `Your ${certificateTitle || 'Certificate of Completion'}`,
    text: emailContent.body,
    attachments: [{ filename: fileName || 'Certificate.pdf', content: fileBuffer, contentType: 'application/pdf' }],
  });

  return { success: true };
};
