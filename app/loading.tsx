export default function Loading() {
  return (
    <main aria-busy="true" className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-12 md:px-6 md:py-16">
      <span className="sr-only" role="status">
        Loading DesignIndex…
      </span>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div className="h-10 w-2/3 max-w-xl rounded-md bg-muted motion-safe:animate-pulse" />
        <div className="h-5 w-1/2 max-w-md rounded-md bg-muted motion-safe:animate-pulse" />
        <div className="h-11 w-full max-w-2xl rounded-md border bg-muted/60 motion-safe:animate-pulse" />
      </div>
      <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-lg border p-5">
            <div className="size-10 rounded-md bg-muted motion-safe:animate-pulse" />
            <div className="h-5 w-1/2 rounded-md bg-muted motion-safe:animate-pulse" />
            <div className="h-4 w-full rounded-md bg-muted motion-safe:animate-pulse" />
            <div className="h-4 w-3/4 rounded-md bg-muted motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
    </main>
  )
}
