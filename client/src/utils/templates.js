export const TEMPLATES = [
  { id: 'classic-gold', name: 'Classic Gold', preview: 'bg-amber-50 border-amber-400' },
  { id: 'modern-orange', name: 'Modern Orange', preview: 'bg-white border-orange' },
  { id: 'professional-black', name: 'Professional Black', preview: 'bg-gray-50 border-gray-900' },
  { id: 'academic', name: 'Academic', preview: 'bg-blue-50 border-blue-900' },
  { id: 'minimal', name: 'Minimal', preview: 'bg-white border-gray-200' },
  { id: 'workshop', name: 'Workshop Certificate', preview: 'bg-orange-50 border-orange-500' },
];

export const TEMPLATE_CONFIG = {
  'classic-gold': { bg: '#FFFDF5', accent: '#C9A227', titleColor: '#1a1a1a', fontFamily: 'Playfair Display, Georgia, serif' },
  'modern-orange': { bg: '#FFFFFF', accent: '#F97316', titleColor: '#111111', fontFamily: 'Inter, sans-serif' },
  'professional-black': { bg: '#FAFAFA', accent: '#111111', titleColor: '#111111', fontFamily: 'Georgia, serif' },
  academic: { bg: '#F8F6F0', accent: '#1E3A5F', titleColor: '#1E3A5F', fontFamily: 'Times New Roman, serif' },
  minimal: { bg: '#FFFFFF', accent: '#F97316', titleColor: '#333333', fontFamily: 'Helvetica Neue, sans-serif' },
  workshop: { bg: '#FFF7ED', accent: '#EA580C', titleColor: '#111111', fontFamily: 'Inter, sans-serif' },
};

export const DEFAULT_DESIGN = {
  name: 'Untitled Certificate',
  template: 'modern-orange',
  title: 'Certificate of Completion',
  subtitle: '',
  description: 'This certificate is proudly presented to',
  organization: '',
  eventName: '',
  date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
  issuerName: '',
  signatureText: '',
  certificateIdPrefix: 'CERT',
  designSettings: {
    primaryColor: '#F97316',
    secondaryColor: '#111111',
    fontFamily: 'Inter, sans-serif',
    borderStyle: 'double',
  },
};
