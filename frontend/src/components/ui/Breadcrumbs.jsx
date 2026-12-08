import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumbs({ items = [] }) {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#7E96B5]">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3 w-3 text-[#375175]" aria-hidden="true" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="transition-colors hover:text-[#28D7FF]">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'font-medium text-[#28D7FF]' : undefined}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
