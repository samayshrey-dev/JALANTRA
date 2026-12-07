import { Info } from 'lucide-react';

export default function DomainDisclaimer({ title, children, tone = 'info' }) {
  const borderClass = tone === 'warning' ? 'border-amber-500/35' : 'border-[#24466D]';
  const iconColor = tone === 'warning' ? 'text-amber-400' : 'text-[#28D7FF]';
  const titleColor = tone === 'warning' ? 'text-amber-200' : 'text-[#F5F8FF]';

  return (
    <div className={`flex items-start gap-2.5 rounded border ${borderClass} bg-[#091426]/90 px-3.5 py-2.5 text-xs`}>
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className={`font-semibold tracking-tight ${titleColor}`}>{title}</p>}
        <p className="leading-relaxed text-[#91A4BC]">{children}</p>
      </div>
    </div>
  );
}
