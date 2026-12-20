'use client'

import { PRICING_FILTERS, type PricingFilter } from '@/lib/types'
import { cn } from '@/lib/utils'

export type SortOrder = 'featured' | 'newest' | 'az'

type FilterBarProps = {
  pricing: PricingFilter | null
  onPricingChange: (value: PricingFilter | null) => void
  sort: SortOrder
  onSortChange: (value: SortOrder) => void
}

export function FilterBar({ pricing, onPricingChange, sort, onSortChange }: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div
        role="group"
        aria-label="Filter by pricing"
        className="scrollbar-none flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border bg-background p-0.5"
      >
        {[null, ...PRICING_FILTERS].map((option) => {
          const isActive = pricing === option
          return (
            <button
              key={option ?? 'any'}
              type="button"
              aria-pressed={isActive}
              onClick={() => onPricingChange(option)}
              className={cn(
                'h-8 shrink-0 whitespace-nowrap rounded-md px-2.5 text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                isActive ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option ?? 'Any price'}
            </button>
          )
        })}
      </div>

      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        Sort
        <select
          value={sort}
          onChange={(event) => onSortChange(event.target.value as SortOrder)}
          className="h-8 rounded-md border bg-background px-2 text-base text-foreground focus:border-brand sm:text-sm pointer-coarse:h-9"
        >
          <option value="featured">Featured</option>
          <option value="newest">Newest</option>
          <option value="az">A–Z</option>
        </select>
      </label>
    </div>
  )
}
