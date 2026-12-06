import { Award } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ size = 'md', link = true, light = false }) {
  const sizes = {
    sm: { icon: 16, text: 'text-base', box: 'w-8 h-8' },
    md: { icon: 22, text: 'text-xl', box: 'w-9 h-9 sm:w-10 sm:h-10' },
    lg: { icon: 32, text: 'text-2xl', box: 'w-10 h-10' },
  };
  const s = sizes[size] || sizes.md;
  const textColor = light ? 'text-white' : 'text-dark';

  const content = (
    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
      <div className={`flex items-center justify-center ${s.box} rounded-xl bg-gradient-to-br from-orange to-orange-600 shadow-lg shadow-orange/30 shrink-0`}>
        <Award size={s.icon} className="text-white" strokeWidth={2.5} />
      </div>
      <span className={`font-display font-bold ${s.text} ${textColor} truncate`}>
        Certi<span className="text-orange">Flow</span> AI
      </span>
    </div>
  );

  if (link) return <Link to="/" className="hover:opacity-90 transition-opacity min-w-0">{content}</Link>;
  return content;
}
