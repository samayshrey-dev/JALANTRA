import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Accordion({ items = [], defaultOpenIndex = 0 }) {
  const [openIndex, setOpenIndex] = useState(defaultOpenIndex);

  return (
    <div className="divide-y divide-[#183052] rounded border border-[#183052] bg-[#091426]">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.title}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-medium text-[#F5F8FF] transition-colors hover:bg-[#0B1F3A]/60"
            >
              <span>{item.title}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#91A4BC] transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#28D7FF]' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="border-t border-[#142947] bg-[#050B16]/50 px-4 py-3 text-xs leading-relaxed text-[#91A4BC]">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
