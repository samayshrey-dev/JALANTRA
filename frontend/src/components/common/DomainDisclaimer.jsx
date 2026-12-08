import { Info } from 'lucide-react';

export default function DomainDisclaimer({ title, children, tone = 'info' }) {
  const containerClass =
    tone === 'warning'
      ? 'border-amber-400/25 bg-amber-500/[0.06]'
      : 'border-white/10 bg-[#0B172C]';
  const iconColor = tone === 'warning' ? 'text-amber-400' : 'text-[#28D7FF]';
  const titleColor = tone === 'warning' ? 'text-amber-200' : 'text-[#F4F8FF]';

  return (
    <div className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs ${containerClass}`}>
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className={`font-medium ${titleColor}`}>{title}</p>}
        <p className="leading-relaxed text-[#A8BCD6]">{children}</p>
      </div>
    </div>
  );
}
