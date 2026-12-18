# Country Pet Hideaway

Marketing website for Country Pet Hideaway, a boarding, grooming, and dog pool business in Reinholds, PA. The site is fully static: customers book by phone or email, and there are no online forms, accounts, or databases.

## Run

Requires Node 22+ and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000.

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin used for canonical links, Open Graph, the sitemap, robots.txt, and JSON-LD | `https://countrypethideaway.vercel.app` |

Set it in Vercel under Project Settings → Environment Variables (Production), then redeploy. It is read at build time.

## Checks

```sh
npm run typecheck
npm test               # unit tests: redirects, sitemap, robots, JSON-LD, contact data
npm run build
npx next start -p 3002 # then, in another terminal:
npm run test:browser   # every page at 390/768/1024/1440px, contact page, redirects
```

Set `SCREENSHOT_DIR=/some/folder` when running `test:browser` to save full-page screenshots.

## Structure

- `src/app`: pages, `contact/`, `sitemap.ts`, `robots.ts`, icons
- `src/lib/content.ts`: business details, services, navigation, site URL
- `src/lib/team.ts`: owners and team; photos live in `public/images/Staff/`
- `src/lib/pricing.ts`: rates with units and effective dates
- `src/lib/structured-data.ts`: LocalBusiness JSON-LD
- `next.config.ts`: redirects from the legacy site and retired form, staff, and privacy routes
- `docs/sources`: archive of the legacy site
- `supabase/migrations`: retained for reference from the retired request system; not used by the site

Uses Next.js App Router, TypeScript, and custom CSS. Fonts load from Google Fonts with local system fallbacks.
