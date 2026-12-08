import Breadcrumbs from '../ui/Breadcrumbs';

export default function PageHeader({ title, subtitle, badge, breadcrumbs, actions }) {
  return (
    <div className="space-y-2 border-b border-white/10 pb-5">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-normal tracking-[-0.03em] text-[#F4F8FF] sm:text-3xl">
              {title}
            </h1>
            {badge && (
              <span className="rounded-full border border-white/15 bg-[#0B172C] px-2.5 py-0.5 font-mono text-[11px] text-[#28D7FF]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1.5 text-xs text-[#A8BCD6] sm:text-sm">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
