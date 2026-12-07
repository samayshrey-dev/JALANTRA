import { useMemo, useState } from 'react';
import { ArrowDownUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';
import EmptyState from '../common/EmptyState';

export default function DataTable({
  columns = [],
  rows = [],
  rowKey = 'id',
  pageSize = 10,
  emptyTitle = 'No records available',
  emptyDescription = 'Adjust your filters or select another study location.',
}) {
  const { prefs } = usePreferences();
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const cellPad = prefs.density === 'compact' ? 'py-2 px-3' : 'py-3 px-3';

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    return [...rows].sort((a, b) => {
      const av = a?.[sortKey];
      const bv = b?.[sortKey];
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortDir, sortKey]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded border border-[#183052] bg-[#050B16]/60">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#183052] bg-[#091426] font-mono text-[11px] uppercase tracking-wider text-[#91A4BC]">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="px-3 py-2.5 font-medium">
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[#F5F8FF]"
                    >
                      <span>{col.label}</span>
                      <ArrowDownUp className="h-3 w-3 opacity-70" aria-hidden="true" />
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#142947] tabular-nums">
            {visibleRows.map((row, idx) => (
              <tr
                key={row[rowKey] ?? idx}
                className="transition-colors hover:bg-[#0B1F3A]/45"
              >
                {columns.map((col) => (
                  <td key={col.key} className={`${cellPad} text-[#C8D6E8]`}>
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#91A4BC]">
          <span className="font-mono text-[11px]">
            Page {safePage} of {totalPages} ({sortedRows.length} records)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="rounded border border-[#183052] bg-[#091426] p-1.5 hover:border-[#28D7FF]/50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="rounded border border-[#183052] bg-[#091426] p-1.5 hover:border-[#28D7FF]/50 disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
