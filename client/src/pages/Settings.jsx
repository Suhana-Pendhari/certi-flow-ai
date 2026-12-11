import { motion } from 'framer-motion';
import { User, Mail, Key, Server, Cloud, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CREATOR_NAME, APP_NAME } from '../utils/constants';

export default function Settings() {
  const { user } = useAuth();

  const sections = [
    {
      icon: User,
      title: 'Profile',
      items: [
        { label: 'Name', value: user?.name },
        { label: 'Email', value: user?.email },
      ],
    },
    {
      icon: Heart,
      title: 'About',
      items: [
        { label: 'Application', value: APP_NAME },
        { label: 'Built by', value: CREATOR_NAME },
        { label: 'Tagline', value: 'Create. Personalize. Deliver.' },
      ],
    },
    {
      icon: Key,
      title: 'API Configuration',
      description: 'API keys are configured in the server .env file for security.',
      items: [
        { label: 'AI Provider', value: 'Gemini (default) or Mistral' },
        { label: 'Environment', value: 'Set GEMINI_API_KEY in .env' },
      ],
    },
    {
      icon: Cloud,
      title: 'Certificate Storage',
      description: 'Certificates open from this app on phone and desktop. Cloudinary is used when the API key is allowed to upload.',
      items: [
        { label: 'Provider', value: 'Cloudinary' },
        { label: 'Folder', value: 'certiflow-ai/{userId}/{batchId}/' },
        { label: 'Setup', value: 'Set CLOUDINARY_* keys in .env' },
      ],
    },
    {
      icon: Mail,
      title: 'Email Configuration',
      description: 'Gmail SMTP credentials are stored securely on the server.',
      items: [
        { label: 'SMTP', value: 'Gmail via Nodemailer' },
        { label: 'Sender', value: CREATOR_NAME },
        { label: 'Setup', value: 'Configure GMAIL_USER and GMAIL_APP_PASSWORD in .env' },
      ],
    },
    {
      icon: Server,
      title: 'Database',
      items: [
        { label: 'Storage', value: 'MongoDB' },
        { label: 'Connection', value: 'Set MONGODB_URI in .env' },
      ],
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-2">Settings</h1>
      <p className="text-gray-500 mb-8">Application configuration and account info</p>

      <div className="space-y-6 max-w-2xl">
        {sections.map(({ icon: Icon, title, description, items }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="card p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-orange/10 flex items-center justify-center">
                <Icon size={20} className="text-orange" />
              </div>
              <h2 className="font-semibold text-dark">{title}</h2>
            </div>
            {description && <p className="text-sm text-gray-500 mb-4">{description}</p>}
            <div className="space-y-3">
              {items.map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0 gap-4">
                  <span className="text-sm text-gray-500 shrink-0">{label}</span>
                  <span className="text-sm font-medium text-dark text-right break-words min-w-0">{value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
