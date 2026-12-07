import { useState } from 'react';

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
      {visible && content && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-40 w-max max-w-[240px] rounded border border-[#24466D] bg-[#050B16] px-2.5 py-1.5 text-[11px] leading-snug text-[#F5F8FF] shadow-xl ${posClass}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}
