import { useId } from 'react';
import { motion } from 'framer-motion';
import { MOTION_EASE } from '../../motion/motionTokens';

export default function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  const groupId = useId();

  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#060F20] p-1 ${className}`}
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
            className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-1 focus:ring-[#28D7FF] ${
              isActive ? 'text-white' : 'text-[#A8BCD6] hover:text-white'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={`jalnetra-tab-${groupId}`}
                transition={MOTION_EASE.springTab}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-[#1677FF]"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] transition-colors duration-150 ${
                  isActive ? 'bg-white/20 text-white' : 'bg-[#040914] text-[#8DA3C0]'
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
