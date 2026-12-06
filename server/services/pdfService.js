import { generateWithPuppeteer } from './puppeteerRenderer.js';

export const generateCertificatePDF = async (design, studentName, fileName) => {
  const result = await generateWithPuppeteer(design, studentName, fileName);
  console.log(`[PDF] ${studentName}: rendered with Puppeteer`);
  return result;
};

export const sanitizeFileName = (name) =>
  name.replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_').substring(0, 50);

export const buildCertificateFileName = (studentName, studentEmail) => {
  const namePart = sanitizeFileName(studentName);
  const emailPart = sanitizeFileName((studentEmail || '').split('@')[0] || 'student');
  return `${namePart}_${emailPart}_Certificate.pdf`;
};
