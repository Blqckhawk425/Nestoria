export default function Loading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-32 animate-pulse rounded bg-sunken" />
      <div className="h-10 w-72 animate-pulse rounded bg-sunken" />
      <div className="grid gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="card h-40 animate-pulse bg-sunken/60" />)}
      </div>
    </div>
  );
}
