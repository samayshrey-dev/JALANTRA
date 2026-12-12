import Breadcrumbs from '../ui/Breadcrumbs';

export default function PageHeader({ title, subtitle, badge, breadcrumbs, actions }) {
  return (
    <div className="space-y-2 border-b border-white/12 pb-5">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-normal tracking-[-0.025em] text-white sm:text-3xl">
              {title}
            </h1>
            {badge && (
              <span className="rounded-sm border border-white/15 bg-[#102A3A] px-2.5 py-0.5 text-[11px] text-[#62B6C9]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-[#A6AFB5] sm:text-sm">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
