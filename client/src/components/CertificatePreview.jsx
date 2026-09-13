import { TEMPLATE_CONFIG } from '../utils/templates';

export default function CertificatePreview({ design, studentName = 'STUDENT NAME', scale = 1 }) {
  const template = design?.template || 'modern-orange';
  const config = TEMPLATE_CONFIG[template] || TEMPLATE_CONFIG['modern-orange'];
  const settings = design?.designSettings || {};
  const primaryColor = settings.primaryColor || config.accent;
  const secondaryColor = settings.secondaryColor || config.titleColor;
  const fontFamily = settings.fontFamily || config.fontFamily;

  const title = design?.title || 'Certificate of Completion';
  const subtitle = design?.subtitle || '';
  const description = design?.description || 'This certificate is proudly presented to';
  const organization = design?.organization || '';
  const eventName = design?.eventName || '';
  const date = design?.date || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const issuerName = design?.issuerName || '';
  const signatureText = design?.signatureText || '';

  const baseWidth = 560;
  const baseHeight = 396;

  return (
    <div
      className="relative overflow-hidden shadow-2xl rounded-lg mx-auto"
      style={{ width: baseWidth * scale, height: baseHeight * scale }}
    >
      <div
        className="flex flex-col items-center justify-center p-8 relative"
        style={{
          width: baseWidth,
          height: baseHeight,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          background: config.bg,
          border: `4px double ${primaryColor}`,
          fontFamily,
        }}
      >
        <div
          className="absolute inset-3 flex flex-col items-center justify-center p-6"
          style={{ border: `1px solid ${primaryColor}` }}
        >
          {/* Corners */}
          {['tl', 'tr', 'bl', 'br'].map((c) => (
            <div
              key={c}
              className="absolute w-5 h-5"
              style={{
                top: c.includes('t') ? 12 : 'auto',
                bottom: c.includes('b') ? 12 : 'auto',
                left: c.includes('l') ? 12 : 'auto',
                right: c.includes('r') ? 12 : 'auto',
                borderTop: c.includes('t') ? `2px solid ${primaryColor}` : 'none',
                borderBottom: c.includes('b') ? `2px solid ${primaryColor}` : 'none',
                borderLeft: c.includes('l') ? `2px solid ${primaryColor}` : 'none',
                borderRight: c.includes('r') ? `2px solid ${primaryColor}` : 'none',
              }}
            />
          ))}

          {organization && (
            <p className="text-[8px] tracking-[0.2em] uppercase mb-2 opacity-70" style={{ color: secondaryColor }}>
              {organization}
            </p>
          )}

          <div className="w-12 h-0.5 mb-2" style={{ background: `linear-gradient(90deg, ${primaryColor}, transparent)` }} />

          <h2 className="text-lg font-bold text-center leading-tight" style={{ color: secondaryColor }}>
            {title}
          </h2>

          {subtitle && (
            <p className="text-xs font-semibold mt-1 mb-2" style={{ color: primaryColor }}>
              {subtitle}
            </p>
          )}

          <div className="w-8 h-0.5 my-2" style={{ background: primaryColor, opacity: 0.5 }} />

          <p className="text-[9px] italic text-gray-500 mt-2">{description}</p>

          <p
            className="text-xl font-bold mt-2 pb-1 text-center min-w-[200px]"
            style={{ color: primaryColor, borderBottom: `2px solid ${primaryColor}` }}
          >
            {studentName}
          </p>

          {eventName && (
            <p className="text-[10px] mt-2 font-medium" style={{ color: secondaryColor }}>
              {eventName}
            </p>
          )}

          <p className="text-[8px] text-gray-500 mt-3">{date}</p>

          <div className="flex justify-center w-full mt-4 px-8">
            <div className="text-center">
              <div className="w-24 border-t mb-1 mx-auto" style={{ borderColor: secondaryColor }} />
              {issuerName && <p className="text-[8px] font-semibold" style={{ color: secondaryColor }}>{issuerName}</p>}
              {signatureText && <p className="text-[7px] text-gray-400">{signatureText}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
