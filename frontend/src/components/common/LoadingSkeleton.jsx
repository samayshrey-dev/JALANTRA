export default function LoadingSkeleton({ rows = 4, heightClass = 'h-24' }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading content">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: Math.min(rows, 4) }).map((_, idx) => (
          <div
            key={idx}
            className={`${heightClass} ocean-panel animate-pulse rounded-lg p-4`}
          >
            <div className="h-2.5 w-24 rounded bg-white/10" />
            <div className="mt-4 h-6 w-32 rounded bg-white/10" />
          </div>
        ))}
      </div>
      <div className="ocean-panel h-56 animate-pulse rounded-lg p-4" />
    </div>
  );
}
