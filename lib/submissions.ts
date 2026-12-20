// Shared shapes + validation for public tool submissions.
// Used by the submit modal (client), the /api/submissions route (server)
// and the dashboard Submissions tab, so the rules live in one place.

export const SUBMISSION_PRICING = ['Free', 'Freemium', 'Paid', 'Open Source'] as const
export type SubmissionPricing = (typeof SUBMISSION_PRICING)[number]

export type SubmissionStatus = 'pending' | 'approved' | 'rejected'

export type ToolSubmission = {
  id: string
  name: string
  url: string
  category: string
  pricing: SubmissionPricing
  tagline: string
  description: string | null
  submitter_email: string | null
  tags: string | null
  status: SubmissionStatus
  created_at: string
  reviewed_at: string | null
}

export type SubmissionInput = {
  name: string
  url: string
  category: string
  pricing: string
  tagline: string
  description?: string
  submitterEmail?: string
  tags?: string
}

export const TAGLINE_MAX = 140
export const DESCRIPTION_MAX = 1000

export type FieldErrors = Partial<Record<keyof SubmissionInput, string>>

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Normalise a user-typed URL: add https:// when missing, reject junk. */
export function normaliseUrl(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (url.username || url.password) return null
    // Must look like a public site: a dot in the host, no localhost.
    const host = url.hostname.toLowerCase()
    if (!host.includes('.') || host === 'localhost' || host.endsWith('.local')) return null
    return url.toString()
  } catch {
    return null
  }
}

export function validateSubmission(
  raw: Record<string, unknown>,
  categorySlugs: string[],
): { ok: true; value: Required<Omit<SubmissionInput, 'pricing'>> & { pricing: SubmissionPricing } } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {}
  const name = clean(raw.name)
  const urlRaw = clean(raw.url)
  const category = clean(raw.category)
  const pricing = clean(raw.pricing)
  const tagline = clean(raw.tagline)
  const description = clean(raw.description)
  const submitterEmail = clean(raw.submitterEmail)
  const tags = clean(raw.tags)

  if (name.length < 2 || name.length > 80) errors.name = 'Give the tool a name (2–80 characters).'
  const url = normaliseUrl(urlRaw)
  if (!url) errors.url = 'Enter a valid website URL, like https://example.com.'
  if (!categorySlugs.includes(category)) errors.category = 'Pick a category.'
  if (!(SUBMISSION_PRICING as readonly string[]).includes(pricing)) errors.pricing = 'Pick a pricing option.'
  if (tagline.length < 10 || tagline.length > TAGLINE_MAX) {
    errors.tagline = `One line, 10–${TAGLINE_MAX} characters.`
  }
  if (description.length > DESCRIPTION_MAX) errors.description = `Keep it under ${DESCRIPTION_MAX} characters.`
  if (submitterEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submitterEmail)) {
    errors.submitterEmail = 'That email does not look right.'
  }
  if (tags.length > 200) errors.tags = 'Keep tags under 200 characters.'

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    value: {
      name,
      url: url!,
      category,
      pricing: pricing as SubmissionPricing,
      tagline,
      description,
      submitterEmail,
      tags,
    },
  }
}

function normaliseName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

function normaliseHostPath(url: string): string {
  try {
    const u = new URL(url)
    return `${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}`.toLowerCase()
  } catch {
    return url.toLowerCase()
  }
}

/** True when a tool with the same name or same site is already listed. */
export function isDuplicate(
  input: { name: string; url: string },
  existing: Array<{ name: string; url: string }>,
): boolean {
  const name = normaliseName(input.name)
  const hostPath = normaliseHostPath(input.url)
  return existing.some(
    (tool) => normaliseName(tool.name) === name || normaliseHostPath(tool.url) === hostPath,
  )
}

export function slugifyToolName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function yamlString(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

/**
 * The exact .v0-cms tool file for an approved submission, so publishing is
 * "save this as .v0-cms/tools/<slug>.md and push" — no retyping.
 */
export function submissionToToolFile(submission: ToolSubmission, today = new Date()): { filename: string; content: string } {
  const slug = slugifyToolName(submission.name) || 'new-tool'
  const addedAt = today.toISOString().slice(0, 10)
  const lines = [
    '---',
    `name: ${yamlString(submission.name)}`,
    `tagline: ${yamlString(submission.tagline)}`,
    `url: ${yamlString(submission.url)}`,
    `category: ${submission.category}`,
    `pricing: ${submission.pricing}`,
    'featured: false',
    `addedAt: '${addedAt}'`,
    'status: published',
    '---',
    '',
  ]
  if (submission.description) lines.push(submission.description, '')
  return { filename: `${slug}.md`, content: lines.join('\n') }
}
