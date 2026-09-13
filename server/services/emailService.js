import nodemailer from 'nodemailer';
import { generateEmail } from './aiService.js';
import { downloadCertificatePDF } from './cloudinaryService.js';
import { CREATOR_NAME, APP_NAME } from '../utils/constants.js';

const getTransporter = () => {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error('Gmail credentials not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env');
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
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

export const sendCertificateEmail = async ({
  studentName,
  studentEmail,
  filePath,
  cloudinaryUrl,
  fileName,
  eventName,
  organization,
  certificateTitle,
  useAI = false,
}) => {
  const transporter = getTransporter();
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

  const pdfUrl = cloudinaryUrl || filePath;
  if (!pdfUrl) {
    throw new Error('Certificate file URL not found');
  }

  const fileBuffer = await downloadCertificatePDF(pdfUrl);

  await transporter.sendMail({
    from: `"${APP_NAME}" <${process.env.GMAIL_USER}>`,
    to: studentEmail,
    subject: emailContent.subject,
    text: emailContent.body,
    attachments: [{ filename: fileName, content: fileBuffer, contentType: 'application/pdf' }],
  });

  return { success: true };
};
