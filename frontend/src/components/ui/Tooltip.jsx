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
          className={`pointer-events-none absolute z-40 w-max max-w-[240px] rounded border border-[#CBD5E1] bg-[#0B1F3A] px-2.5 py-1.5 text-[11px] leading-snug text-white shadow-lg ${posClass}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}
