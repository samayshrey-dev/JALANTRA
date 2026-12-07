export default function ChartCard({ title, subtitle, badge, actions, children, className = '' }) {
  return (
    <section className={`rounded border border-[#E2E8F0] bg-white p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-[#F1F5F9] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium tracking-[-0.015em] text-[#0B1F3A]">{title}</h2>
            {badge && (
              <span className="rounded bg-[#F1F5F9] px-2 py-0.5 font-mono text-[10px] text-[#475569]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}
