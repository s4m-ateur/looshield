/** Grey placeholder cards shown while the weather loads. */
export default function LoadingSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">{label}</span>
      <div className="card space-y-3">
        <div className="h-6 w-1/2 animate-pulse rounded bg-loo-100" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-20 animate-pulse rounded bg-loo-100" />
          <div className="h-20 animate-pulse rounded bg-loo-100" />
        </div>
      </div>
      <div className="card space-y-3">
        <div className="h-6 w-2/3 animate-pulse rounded bg-loo-100" />
        <div className="h-7 animate-pulse rounded bg-loo-100" />
        <div className="flex items-end gap-1">
          {SKELETON_BARS.map((h, i) => (
            <div key={i} className="w-8 animate-pulse rounded-t bg-loo-100" style={{ height: h }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Heights (px) of the placeholder timeline bars. */
const SKELETON_BARS = [40, 60, 80, 100, 90, 70, 50, 40] as const;
