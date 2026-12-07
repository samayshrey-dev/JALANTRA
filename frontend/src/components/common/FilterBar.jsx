import { Search } from 'lucide-react';

export default function FilterBar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search locations, codes, or alerts...',
  children,
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-slate-800 bg-[#0B1528] p-3">
      {onSearchChange && (
        <label className="relative flex-1 min-w-[220px]">
          <span className="sr-only">{searchPlaceholder}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-md border border-slate-700 bg-[#091326] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
          />
        </label>
      )}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

