import Breadcrumbs from '../ui/Breadcrumbs';

export default function PageHeader({ title, subtitle, badge, breadcrumbs, actions }) {
  return (
    <div className="space-y-2 border-b border-[#E2E8F0] pb-5">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-normal tracking-[-0.03em] text-[#0B1F3A] sm:text-3xl">
              {title}
            </h1>
            {badge && (
              <span className="rounded-full border border-[#CBD5E1] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#475569]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1.5 text-xs text-[#64748B] sm:text-sm">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
