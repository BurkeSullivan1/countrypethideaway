# Development backend setup

December 10, 2026 verification: Supabase credentials remain absent. An ignored, owner-readable `.env.local` has been prepared with blank Supabase fields, the local app origin, and a generated HMAC secret. Preserve that generated value; fill the Supabase fields locally, never in chat. No hosted project was contacted or modified.

## Exact setup steps

1. In Supabase, create/select a dedicated development project, e.g. `country-pet-hideaway-dev`. Verify its organization, project name and project reference in Project Settings. Confirm it contains no real client records and does not replace an unknown existing private backend. Record the nonsecret project reference in local deployment notes.
2. For a fresh project, open the SQL editor and run these files **in order**, one complete file per transaction:
   - `supabase/migrations/202612090001_foundation.sql`
   - `supabase/migrations/202612090002_staff_workspace.sql`
   - `supabase/migrations/202612090003_intake_safety.sql`
   If the foundation already exists, verify its tables and migration history and apply only the two new files. Do not rerun or drop existing tables blindly. Prefer the Supabase CLI migration workflow for ongoing work: authenticate locally, `supabase link --project-ref YOUR_DEV_PROJECT_REF`, inspect `supabase migration list`, review `supabase db push --dry-run`, then `supabase db push`. Confirm the linked reference before each mutation. [Supabase migration reference](https://supabase.com/docs/guides/deployment/database-migrations).
3. Use the already prepared `.env.local` (only copy `.env.example` if the file is absent). Fill these **server-only** variables from that project's settings:

   ```dotenv
   SUPABASE_URL=https://YOUR_DEV_PROJECT_REF.supabase.co
   SUPABASE_ANON_KEY=YOUR_PROJECT_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_PROJECT_SERVICE_ROLE_KEY
   APP_ORIGIN=http://127.0.0.1:3002
   RATE_LIMIT_HMAC_SECRET=LOCALLY_GENERATED_RANDOM_SECRET
   INTAKE_REQUIRE_CAPTCHA=false
   ```

   Generate the HMAC secret locally with `openssl rand -hex 32`. Do not paste the output into chat. Never use a `NEXT_PUBLIC_` prefix for credentials. The example deliberately has no actual secret values.
4. Provision an email/password **synthetic staff** user through Supabase Auth. Insert its Auth UUID into staff membership using an administrator-only SQL editor:

   ```sql
   insert into public.staff_members(user_id, role, display_name)
   values ('REPLACE_WITH_SYNTHETIC_AUTH_USER_UUID', 'staff', 'Development reviewer');
   ```

   No public signup or staff-role mutation endpoint exists. Create a second ordinary Auth user without membership for denial tests. Use non-deliverable synthetic customer emails; never enroll real people in workflows.
5. Confirm the `vaccinations` bucket exists, is private, has the 5 MB cap and PDF/JPEG/PNG MIME allowlist. Keep Storage object policies closed to anon/authenticated users. Server-side service credentials upload/download only after the application authorizes the operation. Existing documents become unconfigured/quarantined after migration 002.
6. Start `npm run dev -- --hostname 127.0.0.1 --port 3002`. The exact scheme/host/port must match `APP_ORIGIN`. Open that URL and use synthetic data only.
7. Submit boarding with two pets and an optional synthetic PDF, then grooming. Verify one customer/household per **unique request**, pet links, Requested status, consent events, and private document record. Retrying an identical idempotency key must return the same receipt. A changed payload/file with the same key must return 409. Separate identities are never auto-merged on email.
8. Sign in at `/dashboard`, review customer/pets, edit a care field with a reason, inspect the immutable original request, assign staff/add a note, and move Requested → In review. Review documents only after a real configured scan reports clean. Check actor/time/reason in history; acceptance must leave request status unchanged.
9. Use an unsigned browser, the nonstaff Auth user and an expired/revoked token to test every staff page/API. Verify direct database RLS, raw Storage denial and signed-link expiry after 60 seconds. Do not claim hosted verification until these pass against the actual project.

## Spam protection and limits

Public intake and login use atomic database rate limits: 10 attempts per ten minutes per HMAC ingress key (separate login namespace). `RATE_LIMIT_HMAC_SECRET` is mandatory; missing protection fails closed. With no trusted IP configuration, all callers share a conservative bucket. Set `TRUSTED_IP_HEADER` only to a single-address header that the deployed trusted proxy strips and overwrites; arbitrary client forwarding headers are not trusted by default. Validate this configuration behind the real deployment proxy.

The request body is streamed with a 6 MB cap regardless of Content-Length; files are capped at 5 MB and checked by MIME and magic bytes. Staff mutation bodies are capped at 32 KB, login at 4 KB. Honeypot spam is rejected. For public traffic configure `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `INTAKE_REQUIRE_CAPTCHA=true`, and exact `APP_ORIGIN`. Turnstile checks action and hostname server-side. Tokens may need refreshing after failed submissions; the widget exposes its own refresh. Synthetic development may leave CAPTCHA off. Provider CAPTCHA has not been tested live.

## Quarantine and scan provider

All new file paths are random `quarantine/UUID.ext` objects inside private Storage. No normal staff download URL is issued unless `scan_status=clean`; acceptance is also blocked by the database until clean. Pending/unconfigured/error/infected files remain blocked. There is no pretend scanner or production bypass.

Set `SCAN_PROVIDER_URL` (approved HTTPS endpoint) and `SCAN_PROVIDER_TOKEN` locally. The adapter POSTs raw file bytes with MIME Content-Type and Bearer authorization; provider response must be JSON `{"status":"clean"}` or `{"status":"infected"}`. Redirects, timeout, malformed response, or provider failure yield `error`, never clean. Before use verify the provider's data handling, detection and authentication contract with known clean and malicious test files approved for testing.

Commands default to dry-run:

```sh
node --env-file=.env.local --import tsx scripts/backend-maintenance.ts scan
node --env-file=.env.local --import tsx scripts/backend-maintenance.ts scan --apply
node --env-file=.env.local --import tsx scripts/backend-maintenance.ts orphans --older-than-hours=24
node --env-file=.env.local --import tsx scripts/backend-maintenance.ts orphans --older-than-hours=24 --apply
node --env-file=.env.local --import tsx scripts/backend-maintenance.ts retention
```

The example 24-hour value is an explicitly chosen **upload lease grace period**, not a customer retention recommendation. Choose it operationally; the command has no implicit value and requires at least an hour. A ledger is written before upload. Cleanup locks/claims only old unattached ledger entries, rechecks database document references, and prevents late attachment to a claimed object. A storage failure or ambiguous transaction response leaves the ledger for reconciliation; it does not blindly delete a possibly attached file. Retries on deletion failure are safe. Legacy untracked orphan objects from before ledger introduction need separate inventory/reconciliation; this worker intentionally does not delete unknown objects.

Retention settings are disabled with no periods. `retention_policies` requires explicit days, approver and timestamp before enabling a policy. The command reports candidates only; deletion of retained customer records is deliberately not implemented without approved archival/legal/relationship semantics. No default deletion period is invented.

## Security and verification boundaries

Staff sessions are HttpOnly/SameSite Strict, Secure in production, max one hour. Auth verifies each token and staff membership on every protected operation; reads then use the user token so RLS also applies. Session refresh is not implemented: expiry requires sign-in. Document download additionally checks clean status, then issues a 60-second service-signed download URL. Supabase Storage RLS remains closed to ordinary users.

Request payload snapshots are protected by a database trigger. Staff writes use allowlisted RPCs with Auth-based membership checks, version conflict detection for editable records, required reasons, and append-only audit rows. Request terminal transitions remain enforced. Confirmation does not exist.

`npm test` runs real migration SQL in PGlite with simulated Supabase schemas. `npm run test:workspace` runs the actual browser/app against PGlite plus a test-only Auth/Storage/PostgREST facsimile. No production test-login flag exists. The fixture explicitly marks a synthetic file clean to exercise review UI; that is not evidence of malware scanning. PGlite serializes its connection, so simultaneous local replay tests do not establish hosted multi-connection race behavior.

Hosted acceptance still needs credentials, verified development identity, applied migrations, real Auth/RLS/Storage tests, real concurrent separate connections, failed storage/RPC recovery, signature expiry, and configured scanner/CAPTCHA tests. See `GHL_HANDOFF.md` for the next integration contract. Live sending and enrollment stay disabled.

## Permanent staff login for this development project

Once the target and migrations are verified, create a permanent user through Supabase Authentication → Users using your own email and a unique password entered only in the dashboard. Choose direct user creation rather than an email invitation for this no-messaging milestone. Do not put the password in source code or chat. The Auth UUID can then be added to `staff_members` with an appropriate owner/staff role; this membership, not the email address, authorizes the application. Keep synthetic acceptance identities separate from this permanent login.

For agent-applied migrations, authenticate the CLI locally (`npx supabase login`, then `npx supabase link --project-ref YOUR_DEV_PROJECT_REF`) and enter any database password only at the terminal prompt. API keys alone do not grant SQL migration access. The next session must verify the dedicated project name/reference and current migration state before applying missing migrations.
