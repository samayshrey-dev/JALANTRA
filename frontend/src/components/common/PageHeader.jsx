import Breadcrumbs from '../ui/Breadcrumbs';

export default function PageHeader({ title, subtitle, badge, breadcrumbs, actions }) {
  return (
    <div className="space-y-2 border-b border-[#183052] pb-4">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-medium tracking-[-0.03em] text-[#F5F8FF] sm:text-2xl">
              {title}
            </h1>
            {badge && (
              <span className="rounded border border-[#1E3A5F] bg-[#0A172B] px-2 py-0.5 font-mono text-[11px] text-[#28D7FF]">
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
