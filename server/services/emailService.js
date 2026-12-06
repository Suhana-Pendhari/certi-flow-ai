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

const postJson = async (url, headers, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Email API error ${response.status}: ${text.slice(0, 300)}`);
  }
  return text;
};

const getFromAddress = () =>
  process.env.EMAIL_FROM || `"${APP_NAME}" <${(process.env.GMAIL_USER || 'noreply@example.com').trim()}>`;

const sendViaResend = async ({ to, subject, text, attachment }) => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured');
  await postJson(
    'https://api.resend.com/emails',
    { Authorization: `Bearer ${apiKey}` },
    {
      from: getFromAddress(),
      to: [to],
      subject,
      text,
      attachments: [
        {
          filename: attachment.filename,
          content: attachment.content.toString('base64'),
        },
      ],
    }
  );
};

const sendViaBrevo = async ({ to, subject, text, attachment }) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) throw new Error('BREVO_API_KEY is not configured');
  const senderEmail = (process.env.EMAIL_FROM || process.env.GMAIL_USER || '').match(/<([^>]+)>/)?.[1]
    || process.env.EMAIL_FROM
    || process.env.GMAIL_USER;
  if (!senderEmail) throw new Error('EMAIL_FROM or GMAIL_USER is required as the sender address');
  await postJson(
    'https://api.brevo.com/v3/smtp/email',
    { 'api-key': apiKey },
    {
      sender: { email: senderEmail.trim(), name: APP_NAME },
      to: [{ email: to }],
      subject,
      textContent: text,
      attachment: [
        {
          name: attachment.filename,
          content: attachment.content.toString('base64'),
        },
      ],
    }
  );
};

const sendViaSendGrid = async ({ to, subject, text, attachment }) => {
  const apiKey = process.env.SENDGRID_API_KEY;
  if (!apiKey) throw new Error('SENDGRID_API_KEY is not configured');
  const fromEmail = (process.env.EMAIL_FROM || process.env.GMAIL_USER || '').match(/<([^>]+)>/)?.[1]
    || process.env.EMAIL_FROM
    || process.env.GMAIL_USER;
  if (!fromEmail) throw new Error('EMAIL_FROM or GMAIL_USER is required as the sender address');
  await postJson(
    'https://api.sendgrid.com/v3/mail/send',
    { Authorization: `Bearer ${apiKey}` },
    {
      personalizations: [{ to: [{ email: to }] }],
      from: { email: fromEmail.trim(), name: APP_NAME },
      subject,
      content: [{ type: 'text/plain', value: text }],
      attachments: [
        {
          content: attachment.content.toString('base64'),
          filename: attachment.filename,
          type: 'application/pdf',
          disposition: 'attachment',
        },
      ],
    }
  );
};

const sendEmail = async ({ to, subject, text, attachment }) => {
  if (process.env.RESEND_API_KEY) return sendViaResend({ to, subject, text, attachment });
  if (process.env.BREVO_API_KEY) return sendViaBrevo({ to, subject, text, attachment });
  if (process.env.SENDGRID_API_KEY) return sendViaSendGrid({ to, subject, text, attachment });

  const transporter = await getTransporter();
  await transporter.sendMail({
    from: getFromAddress(),
    to,
    subject,
    text,
    attachments: [
      {
        filename: attachment.filename,
        content: attachment.content,
        contentType: 'application/pdf',
      },
    ],
  });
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

  await sendEmail({
    to: studentEmail,
    subject: emailContent.subject || `Your ${certificateTitle || 'Certificate of Completion'}`,
    text: emailContent.body,
    attachment: { filename: fileName || 'Certificate.pdf', content: fileBuffer },
  });

  return { success: true };
};
