import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { POPOVER_VARIANTS } from '../../motion/motionTokens';

export default function Tooltip({ content, children, position = 'top' }) {
  const [visible, setVisible] = useState(false);

  const posClass =
    position === 'bottom'
      ? 'top-full left-1/2 -translate-x-1/2 mt-2'
      : 'bottom-full left-1/2 -translate-x-1/2 mb-2';

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      <AnimatePresence>
        {visible && content && (
          <motion.span
            role="tooltip"
            variants={POPOVER_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className={`pointer-events-none absolute z-40 w-max max-w-[240px] rounded border border-white/20 bg-[#040914] px-2.5 py-1.5 text-[11px] leading-snug text-[#F4F8FF] shadow-xl ${posClass}`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
