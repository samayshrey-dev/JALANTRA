import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Accordion({ items = [], defaultOpenIndex = 0 }) {
  const [openIndex, setOpenIndex] = useState(defaultOpenIndex);

  return (
    <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-[#0B172C]">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.title}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-medium text-[#F4F8FF] transition-colors hover:bg-white/[0.03]"
            >
              <span>{item.title}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#7E96B5] transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#28D7FF]' : ''
                  }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="border-t border-white/10 bg-[#050C1A]/60 px-4 py-3 text-xs leading-relaxed text-[#A8BCD6]">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
