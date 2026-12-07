import { Info } from 'lucide-react';

export default function DomainDisclaimer({ title, children, tone = 'info' }) {
  const styles =
    tone === 'warning'
      ? 'border-amber-500/30 bg-amber-500/5 text-amber-200'
      : 'border-sky-500/30 bg-sky-500/5 text-sky-200';

  const iconColor = tone === 'warning' ? 'text-amber-400' : 'text-sky-400';

  return (
    <div className={`flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-xs ${styles}`}>
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className="font-semibold tracking-tight">{title}</p>}
        <p className="text-slate-300 leading-relaxed">{children}</p>
      </div>
    </div>
  );
}

