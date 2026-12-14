# DesignIndex

Curated directory of 1,300+ design tools across 28 categories.
Next.js + Tailwind, Vercel Geist design system. Content lives as
markdown files in `.v0-cms/` (one file per tool / category).

## Run locally (Mac)

Requires Node.js 20+ (https://nodejs.org). Then, in Terminal:

```bash
cd design-tools-website
npm install
npm run dev
```

Open http://localhost:3000

First `npm install` needs internet (packages + Geist fonts are
fetched once); after that the dev server runs offline. Tool
favicons load from Google's favicon service, so offline they
fall back to a letter tile.

## Production build check

```bash
npm run build
npm run start
```

## Adding a tool

Copy any file in `.v0-cms/tools/`, rename it to the slug you want
(`my-tool.md` -> `/tools/my-tool`), and edit the frontmatter:
name, tagline (optional), url, category (must match a file in
`.v0-cms/categories/`), pricing, featured, addedAt, status.
Restart `npm run dev` is not needed; refresh the page.

## Before deploying

Set `NEXT_PUBLIC_SITE_URL` to the real domain (used for the
sitemap, robots.txt and social metadata). It currently falls
back to `https://designindex.studio`, which is also the domain
in the footer "Submit a tool" email — change both if the final
domain is different.
