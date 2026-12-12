export default function ChartCard({ title, subtitle, badge, actions, children, className = '' }) {
  return (
    <section className={`ocean-panel rounded-sm p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-medium tracking-[-0.015em] text-white">{title}</h2>
            {badge && (
              <span className="rounded-sm border border-white/12 bg-[#071725] px-2 py-0.5 text-[10px] text-[#62B6C9]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-[#A6AFB5]">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}
