export default function ChartCard({ title, subtitle, badge, actions, children, className = '' }) {
  return (
    <section className={`tech-panel rounded p-4 ${className}`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-[#142947] pb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium tracking-[-0.015em] text-[#F5F8FF]">{title}</h2>
            {badge && (
              <span className="rounded border border-[#24466D] bg-[#050B16] px-1.5 py-0.5 font-mono text-[10px] text-[#28D7FF]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-[#91A4BC]">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}
