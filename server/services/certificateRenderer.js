const TEMPLATE_STYLES = {
  'classic-gold': {
    bg: '#FFFDF5',
    borderColor: '#C9A227',
    accent: '#C9A227',
    titleColor: '#1a1a1a',
    fontFamily: "'Playfair Display', Georgia, serif",
    ornament: 'gold',
  },
  'modern-orange': {
    bg: '#FFFFFF',
    borderColor: '#F97316',
    accent: '#F97316',
    titleColor: '#111111',
    fontFamily: "'Inter', sans-serif",
    ornament: 'modern',
  },
  'professional-black': {
    bg: '#FAFAFA',
    borderColor: '#111111',
    accent: '#111111',
    titleColor: '#111111',
    fontFamily: "'Georgia', serif",
    ornament: 'minimal',
  },
  academic: {
    bg: '#F8F6F0',
    borderColor: '#1E3A5F',
    accent: '#1E3A5F',
    titleColor: '#1E3A5F',
    fontFamily: "'Times New Roman', serif",
    ornament: 'academic',
  },
  minimal: {
    bg: '#FFFFFF',
    borderColor: '#E5E5E5',
    accent: '#F97316',
    titleColor: '#333333',
    fontFamily: "'Helvetica Neue', sans-serif",
    ornament: 'none',
  },
  workshop: {
    bg: '#FFF7ED',
    borderColor: '#F97316',
    accent: '#EA580C',
    titleColor: '#111111',
    fontFamily: "'Inter', sans-serif",
    ornament: 'workshop',
  },
  emerald: {
    bg: '#F0FDF4',
    borderColor: '#059669',
    accent: '#059669',
    titleColor: '#064E3B',
    fontFamily: "'Georgia', serif",
    ornament: 'gold',
  },
  royal: {
    bg: '#F8FAFC',
    borderColor: '#1D4ED8',
    accent: '#1D4ED8',
    titleColor: '#1E3A8A',
    fontFamily: "'Playfair Display', Georgia, serif",
    ornament: 'academic',
  },
  burgundy: {
    bg: '#FFF1F2',
    borderColor: '#9F1239',
    accent: '#9F1239',
    titleColor: '#4C0519',
    fontFamily: "'Playfair Display', Georgia, serif",
    ornament: 'gold',
  },
  midnight: {
    bg: '#0F172A',
    borderColor: '#E2E8F0',
    accent: '#E2E8F0',
    titleColor: '#F8FAFC',
    fontFamily: "'Inter', sans-serif",
    ornament: 'modern',
  },
  violet: {
    bg: '#F5F3FF',
    borderColor: '#7C3AED',
    accent: '#7C3AED',
    titleColor: '#4C1D95',
    fontFamily: "'Georgia', serif",
    ornament: 'academic',
  },
  teal: {
    bg: '#F0FDFA',
    borderColor: '#0D9488',
    accent: '#0D9488',
    titleColor: '#134E4A',
    fontFamily: "'Helvetica Neue', sans-serif",
    ornament: 'workshop',
  },
};

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const getOrnament = (type, accent) => {
  switch (type) {
    case 'gold':
      return `<svg width="60" height="60" viewBox="0 0 60 60" fill="none"><circle cx="30" cy="30" r="28" stroke="${accent}" stroke-width="2"/><path d="M30 8 L34 26 L52 30 L34 34 L30 52 L26 34 L8 30 L26 26 Z" fill="${accent}" opacity="0.3"/></svg>`;
    case 'modern':
      return `<div style="width:80px;height:4px;background:linear-gradient(90deg,${accent},transparent);margin:0 auto;"></div>`;
    case 'academic':
      return `<svg width="50" height="50" viewBox="0 0 50 50"><path d="M25 5 L45 15 L45 35 L25 45 L5 35 L5 15 Z" stroke="${accent}" stroke-width="2" fill="none"/></svg>`;
    case 'workshop':
      return `<div style="display:flex;gap:8px;justify-content:center;"><div style="width:12px;height:12px;background:${accent};border-radius:50%;"></div><div style="width:12px;height:12px;background:${accent};opacity:0.6;border-radius:50%;"></div><div style="width:12px;height:12px;background:${accent};opacity:0.3;border-radius:50%;"></div></div>`;
    default:
      return `<div style="width:60px;height:2px;background:${accent};margin:0 auto;"></div>`;
  }
};

export const renderCertificateHTML = (design, studentName = 'STUDENT NAME') => {
  const template = design.template || 'modern-orange';
  const styles = TEMPLATE_STYLES[template] || TEMPLATE_STYLES['modern-orange'];
  const settings = design.designSettings || {};
  const primaryColor = settings.primaryColor || styles.accent;
  const secondaryColor = settings.secondaryColor || styles.titleColor;
  const fontFamily = settings.fontFamily || styles.fontFamily;
  const borderStyle = settings.borderStyle || 'double';

  const title = escapeHtml(design.title || 'Certificate of Completion');
  const subtitle = escapeHtml(design.subtitle || '');
  const description = escapeHtml(design.description || 'This certificate is proudly presented to');
  const organization = escapeHtml(design.organization || '');
  const eventName = escapeHtml(design.eventName || '');
  const date = escapeHtml(design.date || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }));
  const issuerName = escapeHtml(design.issuerName || '');
  const signatureText = escapeHtml(design.signatureText || '');
  const name = escapeHtml(studentName);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Playfair+Display:wght@400;700&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: ${fontFamily}; }
    .cert {
      width: 1122px;
      height: 793px;
      background: ${styles.bg};
      border: 8px ${borderStyle} ${primaryColor};
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 80px;
      overflow: hidden;
    }
    .cert-inner {
      border: 2px solid ${primaryColor};
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 60px;
      position: relative;
    }
    .corner { position: absolute; width: 40px; height: 40px; border-color: ${primaryColor}; }
    .corner-tl { top: 20px; left: 20px; border-top: 3px solid; border-left: 3px solid; }
    .corner-tr { top: 20px; right: 20px; border-top: 3px solid; border-right: 3px solid; }
    .corner-bl { bottom: 20px; left: 20px; border-bottom: 3px solid; border-left: 3px solid; }
    .corner-br { bottom: 20px; right: 20px; border-bottom: 3px solid; border-right: 3px solid; }
    .org { font-size: 14px; letter-spacing: 3px; text-transform: uppercase; color: ${secondaryColor}; margin-bottom: 16px; opacity: 0.8; }
    .title { font-size: 42px; font-weight: 700; color: ${secondaryColor}; text-align: center; margin: 12px 0; letter-spacing: 1px; }
    .subtitle { font-size: 20px; color: ${primaryColor}; text-align: center; margin-bottom: 24px; font-weight: 600; }
    .desc { font-size: 16px; color: ${styles.bg === '#0F172A' ? '#CBD5E1' : '#555'}; text-align: center; margin: 20px 0 8px; font-style: italic; }
    .student-name { font-size: 48px; font-weight: 700; color: ${primaryColor}; text-align: center; margin: 16px 0; border-bottom: 2px solid ${primaryColor}; padding-bottom: 8px; min-width: 400px; }
    .event { font-size: 18px; color: ${secondaryColor}; text-align: center; margin: 16px 0; }
    .date { font-size: 14px; color: ${styles.bg === '#0F172A' ? '#94A3B8' : '#666'}; margin-top: 24px; }
    .footer { display: flex; justify-content: space-between; width: 100%; margin-top: 40px; padding: 0 40px; }
    .signature { text-align: center; }
    .sig-line { width: 200px; border-top: 1px solid ${secondaryColor}; margin-bottom: 8px; }
    .sig-name { font-size: 14px; font-weight: 600; color: ${secondaryColor}; }
    .sig-text { font-size: 12px; color: #888; }
    .ornament { margin: 16px 0; }
  </style>
</head>
<body>
  <div class="cert">
    <div class="cert-inner">
      <div class="corner corner-tl"></div>
      <div class="corner corner-tr"></div>
      <div class="corner corner-bl"></div>
      <div class="corner corner-br"></div>
      ${organization ? `<div class="org">${organization}</div>` : ''}
      <div class="ornament">${getOrnament(styles.ornament, primaryColor)}</div>
      <div class="title">${title}</div>
      ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
      <div class="ornament">${getOrnament(styles.ornament, primaryColor)}</div>
      <div class="desc">${description}</div>
      <div class="student-name">${name}</div>
      ${eventName ? `<div class="event">${eventName}</div>` : ''}
      <div class="date">${date}</div>
      <div class="footer">
        <div class="signature">
          <div class="sig-line"></div>
          ${issuerName ? `<div class="sig-name">${issuerName}</div>` : ''}
          ${signatureText ? `<div class="sig-text">${signatureText}</div>` : ''}
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export { TEMPLATE_STYLES };
