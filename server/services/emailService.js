import sgMail from '@sendgrid/mail';
import nodemailer from 'nodemailer';
import fs from 'fs/promises';
import { downloadCertificatePDF } from './cloudinaryService.js';
import { generateCertificatePDF } from './pdfService.js';
import { CREATOR_NAME, APP_NAME } from '../utils/constants.js';

// ─── Provider detection ───────────────────────────────────────────────────────

const sendgridApiKey  = () => (process.env.SENDGRID_API_KEY || '').trim();
const sendgridFrom    = () => (process.env.SENDGRID_FROM_EMAIL || '').trim();
const gmailUser       = () => (process.env.GMAIL_USER || '').trim();
const gmailPassword   = () => (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');

const useSendGrid = () => Boolean(sendgridApiKey() && sendgridFrom());

export const logEmailConfig = () => {
  if (sendgridApiKey() && sendgridFrom()) {
    console.log(`[Email] ✅ Provider: SendGrid — from: ${sendgridFrom()}`);
  } else if (sendgridApiKey() && !sendgridFrom()) {
    console.warn('[Email] ⚠️  SENDGRID_API_KEY is set but SENDGRID_FROM_EMAIL is missing — email will fail');
  } else if (gmailUser() && gmailPassword()) {
    console.log(`[Email] ✅ Provider: Gmail SMTP — ${gmailUser()}`);
    console.warn('[Email] ⚠️  Gmail SMTP may be blocked on Render free tier. Set SENDGRID_API_KEY + SENDGRID_FROM_EMAIL to fix.');
  } else {
    console.warn('[Email] ⚠️  No email provider configured. Set SENDGRID_API_KEY and SENDGRID_FROM_EMAIL.');
  }
};

// ─── PDF buffer helpers ───────────────────────────────────────────────────────

const asBuffer = (value) => {
  if (!value) return null;
  if (Buffer.isBuffer(value)) return value.length ? value : null;
  if (value.buffer) {
    const buf = Buffer.from(value.buffer);
    return buf.length ? buf : null;
  }
  return null;
};

const loadPdfBuffer = async ({ pdfBuffer, localFilePath, cloudinaryUrl, filePath, fileName, design, studentName }) => {
  // 1. MongoDB stored buffer — fastest, works on any host
  const stored = asBuffer(pdfBuffer);
  if (stored) return stored;

  // 2. Local filesystem — only works if file still exists (not on Render's ephemeral FS)
  if (localFilePath) {
    try { return await fs.readFile(localFilePath); } catch { /* expected on Render */ }
  }

  // 3. Cloudinary / remote URL — skip internal /api/ paths
  const url = [cloudinaryUrl, filePath].find((v) => v && !String(v).includes('/api/'));
  if (url) {
    try { return await downloadCertificatePDF(url); } catch { /* fall through */ }
  }

  // 4. Regenerate from design using Puppeteer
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

// ─── SendGrid sender ──────────────────────────────────────────────────────────

const sendViaSendGrid = async ({ to, subject, text, fileName, fileBuffer, studentName }) => {
  sgMail.setApiKey(sendgridApiKey());

  const fromEmail = sendgridFrom();
  const fromName  = APP_NAME;

  const message = {
    to,
    from: { email: fromEmail, name: fromName },
    replyTo: { email: fromEmail, name: fromName },
    subject,
    // Plain text + HTML both provided — improves spam score
    text,
    html: `<pre style="font-family:sans-serif;font-size:15px;line-height:1.6;white-space:pre-wrap">${text}</pre>`,
    attachments: [
      {
        content: fileBuffer.toString('base64'),
        filename: fileName || 'Certificate.pdf',
        type: 'application/pdf',
        disposition: 'attachment',
      },
    ],
    // Mail helper settings that improve deliverability
    mailSettings: {
      bypassSpamManagement: { enable: false },
    },
    trackingSettings: {
      clickTracking:  { enable: false },
      openTracking:   { enable: false },
    },
  };

  console.log(`[Email] SendGrid: sending to ${to}`);
  const [response] = await sgMail.send(message);

  if (response.statusCode >= 400) {
    throw new Error(`SendGrid returned status ${response.statusCode}`);
  }

  console.log(`[Email] SendGrid: delivered (status ${response.statusCode}) → ${to}`);
};

// ─── Gmail SMTP sender (fallback when SendGrid not configured) ────────────────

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
    throw new Error('No email provider configured. Set SENDGRID_API_KEY + SENDGRID_FROM_EMAIL in Render environment variables.');
  }
  cachedTransporter = createTransport(587, false);
  return cachedTransporter;
};

const sendViaGmail = async ({ to, subject, text, fileName, fileBuffer }) => {
  const mailOptions = {
    from: `"${APP_NAME}" <${gmailUser()}>`,
    to,
    subject,
    text,
    attachments: [{ filename: fileName || 'Certificate.pdf', content: fileBuffer, contentType: 'application/pdf' }],
  };

  try {
    console.log(`[Email] Gmail SMTP port 587 → ${to}`);
    await getTransporter().sendMail(mailOptions);
    console.log(`[Email] Sent via port 587 → ${to}`);
    return;
  } catch (err587) {
    const authFailed = err587?.code === 'EAUTH' || /invalid login|username and password|authentication/i.test(err587?.message || '');
    if (authFailed) {
      throw new Error(`Gmail authentication failed. Use an App Password from myaccount.google.com/apppasswords. Error: ${err587.message}`);
    }
    const isTimeout = err587?.code === 'ETIMEDOUT' || err587?.code === 'ESOCKET' || /timeout/i.test(err587?.message || '');
    if (!isTimeout) throw err587;
    console.warn(`[Email] Port 587 timed out. Trying port 465...`);
  }

  cachedTransporter = null;
  const fallback = createTransport(465, true);
  try {
    console.log(`[Email] Gmail SMTP port 465 → ${to}`);
    await fallback.sendMail(mailOptions);
    console.log(`[Email] Sent via port 465 → ${to}`);
  } catch (err465) {
    throw new Error(
      `Gmail SMTP failed on both ports — Render free tier blocks outbound SMTP. ` +
      `Set SENDGRID_API_KEY + SENDGRID_FROM_EMAIL to fix this. Error: ${err465.message}`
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

  const payload = { to: studentEmail, subject: content.subject, text: content.body, fileName, fileBuffer, studentName };

  if (useSendGrid()) {
    await sendViaSendGrid(payload);
  } else {
    await sendViaGmail(payload);
  }

  return { success: true, pdfBuffer: fileBuffer };
};
