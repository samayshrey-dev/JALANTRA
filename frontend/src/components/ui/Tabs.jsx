export default function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded border border-[#183052] bg-[#050B16] p-1 ${className}`}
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
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-[#28D7FF] ${
              isActive
                ? 'bg-[#1677FF]/15 text-[#28D7FF] shadow-[inset_0_0_0_1px_rgba(40,215,255,0.35)]'
                : 'text-[#91A4BC] hover:bg-[#0B1F3A]/60 hover:text-[#F5F8FF]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="rounded bg-[#091426] px-1.5 py-0.5 font-mono text-[10px] text-[#91A4BC]">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
