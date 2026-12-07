export default function LoadingSkeleton({ rows = 4, heightClass = 'h-24' }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading content">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: Math.min(rows, 4) }).map((_, idx) => (
          <div
            key={idx}
            className={`${heightClass} animate-pulse rounded border border-[#183052] bg-[#091426] p-4`}
          >
            <div className="h-2.5 w-24 rounded bg-[#183052]" />
            <div className="mt-4 h-6 w-32 rounded bg-[#142947]" />
          </div>
        ))}
      </div>
      <div className="h-56 animate-pulse rounded border border-[#183052] bg-[#091426] p-4" />
    </div>
  );
}
