import { Info } from 'lucide-react';

export default function DomainDisclaimer({ title, children, tone = 'info' }) {
  const containerClass =
    tone === 'warning'
      ? 'border-amber-200 bg-amber-50/70'
      : 'border-[#E2E8F0] bg-white';
  const iconColor = tone === 'warning' ? 'text-amber-600' : 'text-[#1677FF]';
  const titleColor = tone === 'warning' ? 'text-amber-950' : 'text-[#0B1F3A]';

  return (
    <div className={`flex items-start gap-2.5 rounded border px-3.5 py-2.5 text-xs ${containerClass}`}>
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className={`font-medium ${titleColor}`}>{title}</p>}
        <p className="leading-relaxed text-[#475569]">{children}</p>
      </div>
    </div>
  );
}
