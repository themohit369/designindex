export default function DashboardLoading() {
  return (
    <main aria-busy="true" className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 md:px-6">
      <span className="sr-only" role="status">
        Loading dashboard…
      </span>
      <div aria-hidden="true" className="flex items-center justify-between gap-4 border-b pb-6">
        <div className="flex flex-col gap-2">
          <div className="h-7 w-44 rounded-md bg-muted motion-safe:animate-pulse" />
          <div className="h-4 w-64 max-w-full rounded-md bg-muted motion-safe:animate-pulse" />
        </div>
        <div className="h-9 w-28 shrink-0 rounded-md bg-muted motion-safe:animate-pulse" />
      </div>
      <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-lg border p-5">
            <div className="h-4 w-1/2 rounded-md bg-muted motion-safe:animate-pulse" />
            <div className="h-8 w-2/3 rounded-md bg-muted motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="h-64 rounded-lg border bg-muted/40 motion-safe:animate-pulse" />
    </main>
  )
}
