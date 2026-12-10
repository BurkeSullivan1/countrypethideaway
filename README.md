# Country Pet Hideaway

Local-only website and Phase 2 staff/intake workspace for Noble Systems. Nothing has been deployed or sent to customers.

## Run

Requires Node 22+ and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Public pages work without credentials. Requests return a truthful 503 setup state until a dedicated Supabase development project is connected.

```sh
npm test
npm run typecheck
npm run build
npm run test:workspace # actual app/browser + local SQL; mocked Auth/Storage
```

See [implementation status](docs/IMPLEMENTATION_STATUS.md), [owner review](docs/OWNER_CONFIRMATION.md), and [backend setup](docs/BACKEND_SETUP.md).

## Structure

- `src/app`: public pages, staff dashboard, protected API routes
- `src/lib/pricing.ts`: all published prices with units, effective dates, source paths, and pending approval
- `src/lib/validation.ts`: input and published holiday-window rules
- `src/lib/intake-safety.ts`: streamed limits, scanner interface, CAPTCHA and structured logs
- `scripts/backend-maintenance.ts`: safe orphan cleanup, scan queue and retention reports
- `src/lib/campaigns.ts`: seven draft templates; no sending capability
- `supabase/migrations`: private schema, RLS, transactional intake, constrained staff-review RPC
- `docs/sources`: raw HTML/JS/CSS, text extraction, retrieval dates, asset provenance
- `public/images`: locally archived legacy originals (owner reuse approval pending)
- `tests`: validation, embedded PostgreSQL/RLS, duplicate submission, rollback, and promotion suppression checks

Uses Next.js App Router, TypeScript, Supabase, and custom accessible CSS. Tailwind/shadcn were not necessary for the small bespoke component set. Fonts use a Google Fonts stylesheet with local system fallbacks; approve that external request in the privacy review or self-host before launch.
