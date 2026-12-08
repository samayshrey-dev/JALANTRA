import { Search } from 'lucide-react';
import Input from '../ui/Input';

export default function FilterBar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search locations, codes, or alerts...',
  children,
}) {
  return (
    <div className="ocean-panel flex flex-wrap items-end justify-between gap-3 rounded-lg p-3.5">
      {onSearchChange && (
        <div className="min-w-[220px] flex-1">
          <Input
            type="search"
            icon={Search}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        </div>
      )}
      <div className="flex flex-wrap items-end gap-2.5">{children}</div>
    </div>
  );
}
