export default function ChartCard({ title, subtitle, badge, actions, children, className = '' }) {
  return (
    <section className={`ocean-panel rounded-lg p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium tracking-[-0.015em] text-[#F4F8FF]">{title}</h2>
            {badge && (
              <span className="rounded-full border border-white/10 bg-[#050C1A] px-2 py-0.5 font-mono text-[10px] text-[#28D7FF]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-[#A8BCD6]">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}
