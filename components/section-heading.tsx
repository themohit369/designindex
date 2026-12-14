type SectionHeadingProps = {
  id?: string
  title: string
  description?: string
  count?: number
  action?: React.ReactNode
}

export function SectionHeading({ id, title, description, count, action }: SectionHeadingProps) {
  return (
    <div className="flex items-end justify-between gap-4 border-b pb-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id={id} className="flex scroll-mt-24 items-center gap-2 text-lg font-semibold tracking-tight leading-tight">
          {title}
          {count !== undefined && (
            <span className="font-mono text-xs font-normal text-muted-foreground">{count}</span>
          )}
        </h2>
        {description && <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}
