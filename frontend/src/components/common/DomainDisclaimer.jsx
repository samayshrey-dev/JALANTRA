import { Info } from 'lucide-react';

export default function DomainDisclaimer({ title, children, tone = 'info' }) {
  const containerClass =
    tone === 'warning'
      ? 'border-amber-400/25 bg-[#1A2933]'
      : 'border-white/12 bg-[#102A3A]';
  const iconColor = tone === 'warning' ? 'text-amber-300' : 'text-[#62B6C9]';
  const titleColor = tone === 'warning' ? 'text-[#F4F1EA]' : 'text-white';

  return (
    <div className={`flex items-start gap-2.5 rounded-sm border px-4 py-3 text-xs ${containerClass}`}>
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className={`font-medium ${titleColor}`}>{title}</p>}
        <p className="leading-relaxed text-[#A6AFB5]">{children}</p>
      </div>
    </div>
  );
}
