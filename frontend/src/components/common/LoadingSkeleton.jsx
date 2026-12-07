export default function LoadingSkeleton({ rows = 3, heightClass = 'h-24' }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: Math.min(rows, 4) }).map((_, idx) => (
          <div
            key={idx}
            className={`${heightClass} animate-pulse rounded-lg border border-slate-800 bg-[#0B1528] p-4`}
          >
            <div className="h-3 w-24 rounded bg-slate-800" />
            <div className="mt-4 h-6 w-32 rounded bg-slate-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

