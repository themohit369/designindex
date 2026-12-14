import { FontPairingsStudio } from '@/components/built-in/font-pairings-studio'
import { JsonLdGenerator } from '@/components/built-in/json-ld-generator'
import { SerpPreviewer } from '@/components/built-in/serp-previewer'

const BUILT_IN_TOOLS: Record<string, () => React.ReactNode> = {
  'font-pairings-studio': () => <FontPairingsStudio />,
  'json-ld-schema-generator': () => <JsonLdGenerator />,
  'serp-and-opengraph-previewer': () => <SerpPreviewer />,
}

export function BuiltInTool({ slug }: { slug: string }) {
  const render = BUILT_IN_TOOLS[slug]
  if (!render) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
        This built-in tool isn&apos;t available yet.
      </p>
    )
  }
  return render()
}
