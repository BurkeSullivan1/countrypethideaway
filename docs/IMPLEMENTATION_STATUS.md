# Implementation status

Updated December 10, 2026 (America/New_York). Milestone: staff customer/pet/request/document workspace and hardened intake. **Implementation and local/mock acceptance completed; hosted Supabase acceptance blocked on credentials.** No public deployment, DNS/legacy-site change, live message or campaign enrollment.

## December 10 guided forms and video hero

Stay and grooming intake now use one animated card at a time, with progress, Back navigation, a final editable summary, and state retained between steps. Each pet gets its own step. Cat requests exclude private suites; cat-only stays skip dog extras; grooming selections reveal size/coat details; records can be deferred or uploaded. Published holiday window rules remain enforced. The final payload uses the existing schema/API, consent is separate and unchecked by default, and retry keys/files are retained. No booking confirmation or backend connection was added.

User-supplied `public/images/Gallery/puppy.mp4` (1920×1080, ~15 seconds, ~9.9 MB) now fills the homepage hero behind a readable gradient. It is muted, looping and inline, with an explicit play/pause control. Reduced-motion/data-saving visitors receive the still-photo fallback without an automatic video request. Video provenance is recorded in the asset manifest; it is not evidence of facility appearance. This supersedes the earlier kickoff choice to omit the video, at the user's explicit request.

Verification for the guided-form/video change: production build and TypeScript passed; all 11 existing tests passed. `scripts/wizard-browser-check.ts` passed with mocked submission responses for stay/grooming branches, back/edit persistence, cat/suite restrictions, holiday windows, file retention, stable retry keys, responsive layouts, video playback/pause and reduced motion. The updated `WORKSPACE_TEST_PRODUCTION=1 npm run test:workspace` passed against the production app with the existing local PGlite/Auth/Storage fixture, including actual wizard intake through staff review. Hosted verification remains blocked. The video overlay was lightened further at the user's request. The local preview remains running on port 3002.

## December 10 photo refresh

User supplied three Facebook photos in `public/images/Gallery`. Visually inspected all three: the outdoor trio now leads the homepage, the little dogs replace the older boarding photo on the homepage and boarding page, and the Christmas portrait features in a homepage gallery section. All three lead the gallery. Asset provenance is recorded in `docs/sources/asset-manifest.json`; exact Facebook post URLs were not supplied. Home, boarding and gallery image loading/layout verified at 1440px and 390px. Original files are preserved.

## December 10 configuration check — hosted milestone blocked

- Rechecked all standard local env files and process-variable presence without printing values. No Supabase credentials or scanner configuration were available. No hosted target was contacted, migrations applied, staff users created, or hosted tests performed.
- Prepared ignored `.env.local` with owner-only file permissions, blank Supabase fields, `APP_ORIGIN=http://127.0.0.1:3002`, and a locally generated rate-limit HMAC secret. The secret was not printed. Existing application features were not changed.
- Supabase CLI is not installed globally. To enable migration work, authenticate locally with `npx supabase login` and link the verified dedicated development project with `npx supabase link --project-ref YOUR_DEV_PROJECT_REF`; enter credentials only in the terminal prompts. Do not run `db push` until the project identity and existing migration history have been inspected.
- Next input needed: populate the three Supabase variables in `.env.local`, supply the nonsecret development project name/reference, and establish CLI access. Then verify the target, inspect/apply only missing migrations in order, provision the user's permanent Auth identity/staff membership, and run hosted synthetic acceptance.
- All earlier verification below remains local/mock evidence from December 9. Real scanner and signed-link-expiry acceptance remain blocked; unscanned documents must remain quarantined.

## Backend verification: actual results

- Supabase credential values remain absent. `.env.local` now exists with blank Supabase fields and locally generated non-Supabase configuration (see December 10 check above).
- No dedicated hosted development target could be identified or verified. No hosted migrations were applied, and no hosted Auth/Storage/RLS results are claimed.
- Exact setup and variable names are in [BACKEND_SETUP.md](BACKEND_SETUP.md). Enter secrets only in ignored `.env.local` or an approved secret manager, never chat.
- Fresh development setup applies all three migrations in filename order. Existing foundation projects apply 002/003 after verifying migration history. Preserve any unknown private backend.

## Completed functionality

### Public website retained

All original public pages, real archived imagery/provenance, pricing, policy distinctions, redirects, noindex protection and warm responsive styling remain. Boarding and suite record deadlines remain distinct; no automatic quote, available-slot claim, or Confirm action exists. `docs/CONTENT_INVENTORY.md` and `docs/OWNER_CONFIRMATION.md` remain the source/approval references.

### Customer and pet management

- `/dashboard/customers`: search by name/email/phone, stable ordering, 25-row pages and total count.
- `/dashboard/customers/[id]`: current contacts and emergency/veterinary contacts, related household contacts/pets, add pet, paginated request history and sensitive-change audit.
- `/dashboard/pets/[id]`: pet details and care editing, customer/household link, request history, paginated change history.
- Server validation and Auth-based database RPC checks on all mutations; no direct client write policies. Current-record edits require a reason and optimistic version match to avoid lost updates.
- Immutable original request JSON is protected by a database trigger. Editing a customer or pet never rewrites the submitted care/request history.

### Request workspace

- `/dashboard`: pagination beyond the former 100-row cap; service (standard/suite/grooming/all stays), current status, requested arrival date range and document-review filters.
- `/dashboard/requests/[id]`: linked current customer/pets, immutable submitted details, assigned staff, internal notes, paginated activity/notes, related documents.
- All requests explicitly say “not confirmed.” Existing Requested/In review → In review/Declined/Cancelled rules remain. Terminal requests cannot reopen through the review API. No confirmation status exists in the database.
- Each protected page/API revalidates Auth and staff membership; data reads then use the caller’s user token so RLS applies too. Staff routes are explicitly dynamic, including when built without credentials.

### Document review

- Private random quarantine paths, clean-scan gate on normal staff downloads and on acceptance. Existing documents are initially quarantined/unconfigured after migration 002.
- Review states: pending, accepted, needs replacement; reviewer, timestamp, reason, history, and staff-entered pet/vaccine/administration-date entries.
- No automatic vaccine validity, inferred expiry, pet-status change or booking confirmation.
- Clean records receive authorized 60-second download links. Unconfigured/pending/error/infected records return 423 to staff; unauthenticated users return 401.

### Intake safety and maintenance

- Persistent atomic database throttles for intake and login; HMAC ingress identifiers. Missing rate-limit setup fails closed. Default shared bucket until a trusted proxy IP header is explicitly configured.
- Streamed body limits independent of Content-Length (intake 6 MB, staff mutation 32 KB, login 4 KB), 5 MB file cap, MIME/magic-byte checking, honeypot, configurable Turnstile action/hostname verification. CAPTCHA refreshes after a failed submission.
- Quarantine scan-provider interface with an authenticated HTTPS adapter and timeout. Missing/error/invalid verdict never implies clean; no production mock scanner.
- Upload ledger precedes object creation. Transactional attachment and orphan claim prevent cleanup/attachment races. Ambiguous DB errors never trigger blind deletion of possibly attached files.
- `scripts/backend-maintenance.ts`: dry-run by default; explicit scan apply, explicit orphan grace period + apply; retention candidate reports. Retention periods are unset/disabled until explicitly approved. No automatic customer retention deletion implemented.
- Structured error codes/correlation IDs without customer fields, uploaded contents, tokens or raw provider/database exceptions.
- Legacy orphan objects with no ledger are not automatically deleted; manual inventory/reconciliation remains necessary if such objects exist.

### GHL handoff

[Detailed handoff](GHL_HANDOFF.md) covers authoritative fields, stable IDs, unverified identity/duplicate handling, request versus confirmed events, transactional outbox/retries/reconciliation, restrictive opt-out precedence, required local credentials and minimum proposed permissions. This is a handoff contract, not a running integration. Existing seven campaign drafts remain Draft. No sending, enrollment or second booking calendar was added. SMS interest remains ineligible as permission to send.

## Verification evidence

### Local database/unit tests

`npm test`: **11 passing**. Real migration SQL runs in embedded PGlite with simulated Supabase Auth/Storage schemas. Tests cover:

- Valid multi-pet requests, date validation, moving/fixed holiday arrival/departure restrictions, cat/suite rejection and separate grooming semantics.
- Atomic intake rollback, stable-key replay, conflicting payload rejection, simultaneous local replay convergence, immutable snapshot preservation after edits.
- Customer/pet updates and stale version rejection; sensitive-change history; note and assignment audit.
- Unconfigured document acceptance rejection; reviewer/date metadata using an explicit synthetic clean-status fixture; no booking side effect.
- RLS denial across customers, pets, requests, documents, notes, history and invoker view; outsider RPC denial; confirmation blocked.
- Atomic throttles, streamed oversize body rejection, scanner unconfigured/outage/invalid response/insecure URL fail-closed behavior, required CAPTCHA failure, promotion suppression.
- Orphan claim rejects attached files and prevents late attachment; failed attachment rolls back customer creation.

**Limit:** PGlite serializes one embedded connection. This is not proof of multi-connection hosted concurrency or live gateway behavior.

### Browser acceptance with local/mock backend

`npm run test:workspace`: **passed** using actual Next.js forms/pages/APIs + PGlite migrations, with test-only HTTP/Auth/Storage fixtures in `tests/helpers/supabase-fixture.ts`. No test authentication path exists in the production app.

Demonstrated:

1. Synthetic customer completes the public stay form with two pets and a synthetic PDF; request, contacts, pets and record persist.
2. Identical repeated submissions keep one customer/request; synthetic grooming request also persists.
3. Forced Storage upload failure creates no request; cleanup dry-run deletes nothing, apply removes only the unattached ledger entry and preserves the attached document.
4. Synthetic staff signs in and reviews linked customer/pets/request; unscanned record download is blocked.
5. Staff reviews request, assigns staff, writes a note, edits customer and pet care, and sees history while original snapshot stays unchanged.
6. Test fixture explicitly marks one synthetic file clean to exercise document acceptance and the signed-link route. This is **not** a real malware scan.
7. Expired-session fixture loses access; protected customer page redirects to sign-in.
8. 107 synthetic requests verify page 5 beyond the old cap, service/date/document filters and customer search. Responsive workspace checked at 390px, no browser runtime errors.

Screenshots: `docs/workspace-desktop.png`, `docs/workspace-mobile.png` (synthetic records only).

**Not verified by this fixture:** real Supabase password/refresh/revocation mechanics, actual Storage access policies, actual signed URL expiry, real scanner verdicts, provider CAPTCHA or multi-process database races. These remain hosted acceptance items.

### Build and public regression

- Production `npm run build`: passed, including TypeScript. All staff pages are dynamic.
- `npm run typecheck`: passed.
- `npm run test:browser`: 14 routes, images, mobile menu/layout, multi-pet controls, truthful missing-setup response, anonymous staff denial, cross-origin rejection and all eight legacy redirects passed.
- `npm audit --audit-level=high`: zero known vulnerabilities.
- No deployment or customer messages performed. Owned preview/test processes are stopped after verification.

## Remaining blockers and next milestone

**Next milestone: hosted synthetic acceptance, with no booking confirmation or messaging.**

1. Provide the dedicated development Supabase project locally and verify its identity before writes. Apply/verify migrations and provision synthetic staff/nonstaff users.
2. Execute the full acceptance flow against real Auth/RLS/Storage, including signed-link expiry, expired/revoked sessions, cross-account denial, concurrent separate HTTP/database connections, and ambiguous transaction/failed-upload recovery.
3. Configure an approved scanner and, for publicly reachable intake, CAPTCHA plus trusted ingress rate-key configuration. Until scanning is configured, files stay unavailable for normal download and acceptance.
4. Owner approves retention values/archival semantics, credentials/facility claims, rates, vaccine/deposit policies and photo rights. No periods or terms have been invented.
5. Capacity and sharing rules remain the explicit prerequisite for any future reservation approval engine. GHL credentials and approved consent/provider requirements are separate later work; sending and enrollment remain disabled.

## Run locally

`npm ci`, then `npm run dev -- --hostname 127.0.0.1 --port 3002`. Without credentials the public site works and protected functionality displays setup/sign-in states. `npm run test:workspace` creates an ephemeral synthetic fixture on 54329 and an app on 3014, then tears both down. Browser checks currently use installed macOS Chrome; change the executable path on another host. No credentials are checked into the working tree.
