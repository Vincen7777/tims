export function KpiCardSkeleton() {
  return <div className="bg-white rounded-xl border border-neutral-300 p-5 shadow-sm animate-pulse">
    <div className="h-4 bg-neutral-200 rounded w-24 mb-3" />
    <div className="h-8 bg-neutral-200 rounded w-32 mb-2" />
    <div className="h-3 bg-neutral-200 rounded w-40" />
  </div>;
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white rounded-xl border border-neutral-300 shadow-sm overflow-hidden animate-pulse">
      <div className="p-5 border-b"><div className="h-5 bg-neutral-200 rounded w-40" /></div>
      <div className="p-4 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex gap-4">
            {Array.from({ length: cols }).map((_, j) => (
              <div key={j} className="h-4 bg-neutral-200 rounded flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  return <div className="bg-white rounded-xl border border-neutral-300 p-5 shadow-sm animate-pulse">
    <div className="h-5 bg-neutral-200 rounded w-32 mb-4" />
    <div className="h-[250px] bg-neutral-200 rounded" />
  </div>;
}
