export default function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded border border-[#E2E8F0] bg-white p-1 ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.key)}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-[#1677FF] ${
              isActive
                ? 'bg-[#0B1F3A] text-white'
                : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1F3A]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  isActive ? 'bg-white/15 text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
