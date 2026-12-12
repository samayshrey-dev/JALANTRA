import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Check, ChevronDown, Search } from 'lucide-react';
import { MotionPopover } from '../../motion/MotionPrimitives';

export default function Select({
  label,
  icon: Icon,
  options = [],
  value,
  onChange,
  placeholder = 'Select option...',
  disabled = false,
  searchable = false,
  searchPlaceholder = 'Filter options...',
  ariaLabel,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const rootRef = useRef(null);
  const listboxId = useId();

  const selected = options.find((opt) => opt.value === value) || null;

  const visibleOptions = useMemo(() => {
    if (!searchable || !searchTerm.trim()) return options;
    const q = searchTerm.trim().toLowerCase();
    return options.filter(
      (opt) =>
        String(opt.label || '').toLowerCase().includes(q) ||
        String(opt.meta || '').toLowerCase().includes(q)
    );
  }, [options, searchable, searchTerm]);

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
        className="flex min-w-[180px] items-center justify-between gap-2 rounded-sm border border-white/15 bg-[#071725] px-3 py-2 text-left text-xs text-white transition-colors hover:border-white/30 focus:border-[#62B6C9] focus:outline-none focus:ring-1 focus:ring-[#62B6C9]/40 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="truncate">
          {selected ? selected.label : <span className="text-[#A6AFB5]">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#A6AFB5] transition-transform duration-150 ${open ? 'rotate-180 text-[#62B6C9]' : ''
            }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <MotionPopover className="absolute left-0 top-full z-30 mt-1 w-full min-w-[230px] rounded-sm border border-white/15 bg-[#102A3A] p-1 shadow-xl">
            {searchable && options.length > 6 && (
              <div className="relative border-b border-white/10 p-1.5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A6AFB5]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full rounded-sm border border-white/10 bg-[#071725] py-1 pl-7 pr-2 text-xs text-white placeholder:text-[#A6AFB5] focus:border-[#62B6C9] focus:outline-none"
                />
              </div>
            )}
            <ul id={listboxId} role="listbox" className="max-h-60 overflow-y-auto py-0.5">
              {visibleOptions.length === 0 ? (
                <li className="px-3 py-2 text-center text-[11px] text-[#A6AFB5]">
                  No matching options.
                </li>
              ) : (
                visibleOptions.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <li key={opt.value} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange?.(opt.value);
                          setOpen(false);
                          setSearchTerm('');
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-left text-xs transition-colors duration-150 ${
                          isSelected
                            ? 'bg-[#31566B] font-medium text-white'
                            : 'text-[#F4F1EA] hover:bg-white/5 hover:text-white'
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
                })
              )}
            </ul>
          </MotionPopover>
        )}
      </AnimatePresence>
    </div>
  );
}
