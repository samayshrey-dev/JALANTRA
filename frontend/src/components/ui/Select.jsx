import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/**
 * Custom accessible Select listbox replacing raw browser <select> elements.
 */
export default function Select({
  label,
  icon: Icon,
  options = [],
  value,
  onChange,
  placeholder = 'Select option...',
  disabled = false,
  ariaLabel,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const listboxId = useId();

  const selected = options.find((opt) => opt.value === value) || null;

  useEffect(() => {
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <div ref={rootRef} className={`relative flex flex-col gap-1.5 text-xs ${className}`}>
      {label && (
        <span className="flex items-center gap-1.5 font-medium text-[#334155]">
          {Icon && <Icon className="h-3.5 w-3.5 text-[#1677FF]" aria-hidden="true" />}
          {label}
        </span>
      )}

      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-w-[180px] items-center justify-between gap-2 rounded border border-[#CBD5E1] bg-white px-3 py-2 text-left text-xs text-[#0B1F3A] transition-colors hover:border-[#94A3B8] focus:border-[#1677FF] focus:outline-none focus:ring-1 focus:ring-[#1677FF]/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="truncate">
          {selected ? selected.label : <span className="text-[#94A3B8]">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#1677FF]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 top-full z-30 mt-1 max-h-60 w-full min-w-[210px] overflow-y-auto rounded border border-[#E2E8F0] bg-white p-1 shadow-xl"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange?.(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? 'bg-[#EFF6FF] font-medium text-[#1677FF]'
                      : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0B1F3A]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {opt.meta && (
                      <span className="font-mono text-[10px] text-[#64748B]">{opt.meta}</span>
                    )}
                    {isSelected && <Check className="h-3.5 w-3.5 text-[#1677FF]" aria-hidden="true" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
