import { useId } from 'react';
import { motion } from 'framer-motion';
import { MOTION_EASE } from '../../motion/motionTokens';

export default function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  const groupId = useId();

  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded-sm border border-white/15 bg-[#071725] p-1 ${className}`}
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
            className={`relative inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-1 focus:ring-[#62B6C9] ${
              isActive ? 'text-white' : 'text-[#A6AFB5] hover:text-white'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={`jalnetra-tab-${groupId}`}
                transition={MOTION_EASE.springTab}
                aria-hidden="true"
                className="absolute inset-0 rounded-sm bg-[#31566B]"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`relative z-10 rounded-sm px-1.5 py-0.5 font-mono text-[10px] transition-colors duration-150 ${
                  isActive ? 'bg-[#071725]/60 text-white' : 'bg-[#102A3A] text-[#A6AFB5]'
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
