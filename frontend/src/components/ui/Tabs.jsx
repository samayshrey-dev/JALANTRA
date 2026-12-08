export default function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#081529] p-1 ${className}`}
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
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-[#28D7FF] ${isActive
                ? 'bg-[#1677FF] text-white'
                : 'text-[#A8BCD6] hover:bg-white/5 hover:text-white'
              }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-[#050C1A] text-[#7E96B5]'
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
