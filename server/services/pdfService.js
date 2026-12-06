import PDFDocument from 'pdfkit';
import { TEMPLATE_STYLES } from './certificateRenderer.js';

const PAGE_WIDTH = 842;
const PAGE_HEIGHT = 595;

const pickFonts = (fontFamily = '') => {
  const family = fontFamily.toLowerCase();
  if (family.includes('times') || family.includes('georgia') || family.includes('playfair') || family.includes('serif')) {
    return { regular: 'Times-Roman', bold: 'Times-Bold', italic: 'Times-Italic' };
  }
  return { regular: 'Helvetica', bold: 'Helvetica-Bold', italic: 'Helvetica-Oblique' };
};

const drawRectBorder = (doc, x, y, w, h, color, style) => {
  doc.save();
  doc.strokeColor(color);
  if (style === 'dashed') {
    doc.lineWidth(2.5).dash(8, { space: 5 }).rect(x, y, w, h).stroke().undash();
  } else if (style === 'solid') {
    doc.lineWidth(4).rect(x, y, w, h).stroke();
  } else {
    doc.lineWidth(5).rect(x, y, w, h).stroke();
    doc.lineWidth(1.2).rect(x + 6, y + 6, w - 12, h - 12).stroke();
  }
  doc.restore();
};

const writeCentered = (doc, text, y, { font, size, color }) => {
  if (!text) return y;
  const width = PAGE_WIDTH - 140;
  doc.font(font).fontSize(size).fillColor(color);
  const h = doc.heightOfString(String(text), { width, align: 'center' });
  doc.text(String(text), 70, y, { width, align: 'center' });
  return y + h;
};

export const generateCertificatePDF = async (design, studentName, fileName) => {
  const template = design.template || 'modern-orange';
  const styles = TEMPLATE_STYLES[template] || TEMPLATE_STYLES['modern-orange'];
  const settings = design.designSettings || {};
  const primary = settings.primaryColor || styles.accent;
  const secondary = settings.secondaryColor || styles.titleColor;
  const bg = styles.bg || '#FFFFFF';
  const borderStyle = settings.borderStyle || 'double';
  const fonts = pickFonts(settings.fontFamily || styles.fontFamily);
  const muted = bg === '#0F172A' ? '#CBD5E1' : '#555555';

  const title = design.title || 'Certificate of Completion';
  const subtitle = design.subtitle || '';
  const description = design.description || 'This certificate is proudly presented to';
  const organization = design.organization || '';
  const eventName = design.eventName || '';
  const date = design.date || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const issuerName = design.issuerName || '';
  const signatureText = design.signatureText || '';
  const name = studentName || 'STUDENT NAME';

  const pdfBuffer = await new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [PAGE_WIDTH, PAGE_HEIGHT],
      margin: 0,
      info: { Title: `${title} — ${name}`, Author: 'CertiFlow AI' },
    });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT).fill(bg);

    drawRectBorder(doc, 22, 22, PAGE_WIDTH - 44, PAGE_HEIGHT - 44, primary, borderStyle);
    doc.save().strokeColor(primary).lineWidth(1.2).rect(40, 40, PAGE_WIDTH - 80, PAGE_HEIGHT - 80).stroke().restore();

    const corner = (cx, cy, left, top) => {
      doc.save().strokeColor(primary).lineWidth(2);
      doc.moveTo(cx, cy).lineTo(cx + (left ? 18 : -18), cy).stroke();
      doc.moveTo(cx, cy).lineTo(cx, cy + (top ? 18 : -18)).stroke();
      doc.restore();
    };
    corner(52, 52, true, true);
    corner(PAGE_WIDTH - 52, 52, false, true);
    corner(52, PAGE_HEIGHT - 52, true, false);
    corner(PAGE_WIDTH - 52, PAGE_HEIGHT - 52, false, false);

    let y = 78;
    if (organization) {
      y = writeCentered(doc, organization.toUpperCase(), y, { font: fonts.regular, size: 11, color: secondary }) + 12;
    }

    doc.save().strokeColor(primary).lineWidth(2);
    doc.moveTo(PAGE_WIDTH / 2 - 40, y).lineTo(PAGE_WIDTH / 2 + 40, y).stroke();
    doc.restore();
    y += 16;

    y = writeCentered(doc, title, y, { font: fonts.bold, size: 28, color: secondary }) + 8;

    if (subtitle) {
      y = writeCentered(doc, subtitle, y, { font: fonts.bold, size: 14, color: primary }) + 10;
    }

    y = writeCentered(doc, description, y + 6, { font: fonts.italic, size: 12, color: muted }) + 12;
    y = writeCentered(doc, name, y, { font: fonts.bold, size: 30, color: primary }) + 4;

    const nameWidth = Math.min(380, Math.max(220, String(name).length * 12));
    doc.save().strokeColor(primary).lineWidth(1.5);
    doc.moveTo((PAGE_WIDTH - nameWidth) / 2, y).lineTo((PAGE_WIDTH + nameWidth) / 2, y).stroke();
    doc.restore();
    y += 14;

    if (eventName) {
      y = writeCentered(doc, eventName, y, { font: fonts.regular, size: 13, color: secondary }) + 10;
    }

    writeCentered(doc, date, y, { font: fonts.regular, size: 11, color: muted });

    const sigY = PAGE_HEIGHT - 92;
    doc.save().strokeColor(secondary).lineWidth(1);
    doc.moveTo(PAGE_WIDTH / 2 - 80, sigY).lineTo(PAGE_WIDTH / 2 + 80, sigY).stroke();
    doc.restore();
    if (issuerName) {
      writeCentered(doc, issuerName, sigY + 8, { font: fonts.bold, size: 11, color: secondary });
    }
    if (signatureText) {
      writeCentered(doc, signatureText, sigY + 24, { font: fonts.regular, size: 9, color: muted });
    }

    doc.end();
  });

  return { pdfBuffer, fileName };
};

export const sanitizeFileName = (name) =>
  name.replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_').substring(0, 50);

export const buildCertificateFileName = (studentName, studentEmail) => {
  const namePart = sanitizeFileName(studentName);
  const emailPart = sanitizeFileName((studentEmail || '').split('@')[0] || 'student');
  return `${namePart}_${emailPart}_Certificate.pdf`;
};
