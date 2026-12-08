import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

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
        <span className="flex items-center gap-1.5 font-medium text-[#C8D6E8]">
          {Icon && <Icon className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />}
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
        className="flex min-w-[180px] items-center justify-between gap-2 rounded-lg border border-white/15 bg-[#050C1A] px-3 py-2 text-left text-xs text-[#F4F8FF] transition-colors hover:border-white/30 focus:border-[#28D7FF]/70 focus:outline-none focus:ring-1 focus:ring-[#28D7FF]/40 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="truncate">
          {selected ? selected.label : <span className="text-[#647A96]">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#7E96B5] transition-transform duration-150 ${open ? 'rotate-180 text-[#28D7FF]' : ''
            }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 top-full z-30 mt-1 max-h-60 w-full min-w-[210px] overflow-y-auto rounded-lg border border-white/15 bg-[#081529] p-1 shadow-2xl"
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
                  className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-xs transition-colors ${isSelected
                      ? 'bg-[#1677FF]/20 font-medium text-[#28D7FF]'
                      : 'text-[#C8D6E8] hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {opt.meta && (
                      <span className="font-mono text-[10px] text-[#7E96B5]">{opt.meta}</span>
                    )}
                    {isSelected && <Check className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />}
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
