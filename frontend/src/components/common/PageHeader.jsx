import Breadcrumbs from '../ui/Breadcrumbs';

export default function PageHeader({ title, subtitle, badge, breadcrumbs, actions }) {
  return (
    <div className="space-y-2 border-b border-[#183052] pb-4">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-xl font-semibold tracking-tight text-[#F5F8FF] sm:text-2xl">
              {title}
            </h1>
            {badge && (
              <span className="rounded border border-[#24466D] bg-[#091426] px-2 py-0.5 font-mono text-[11px] text-[#28D7FF]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1 text-xs text-[#91A4BC] sm:text-sm">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
