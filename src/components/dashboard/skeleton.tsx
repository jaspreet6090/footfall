export function DashboardSkeleton() {
  return (
    <div aria-busy className="animate-pulse">
      <div className="mb-6 h-12 w-64 rounded-lg bg-line" />
      <div className="mb-4 h-9 w-40 rounded-lg bg-line" />
      <div className="h-[420px] rounded-xl border border-line bg-surface" />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-80 rounded-xl border border-line bg-surface" />
        ))}
      </div>
    </div>
  );
}
