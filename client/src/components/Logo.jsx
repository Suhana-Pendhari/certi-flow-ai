import { Award } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ size = 'md', link = true, light = false }) {
  const sizes = {
    sm: { icon: 20, text: 'text-lg' },
    md: { icon: 24, text: 'text-xl' },
    lg: { icon: 32, text: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;
  const textColor = light ? 'text-white' : 'text-dark';

  const content = (
    <div className="flex items-center gap-2">
      <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-orange to-orange-600 shadow-lg shadow-orange/30">
        <Award size={s.icon} className="text-white" strokeWidth={2.5} />
      </div>
      <div>
        <span className={`font-display font-bold ${s.text} ${textColor}`}>
          Certi<span className="text-orange">Flow</span> AI
        </span>
      </div>
    </div>
  );

  if (link) return <Link to="/" className="hover:opacity-90 transition-opacity">{content}</Link>;
  return content;
}
