# GHL handoff — preparation only

Updated December 9, 2026. No GHL credentials, adapters that send, webhook endpoints, workflow enrollment, or external calls are enabled by this milestone.

## Ownership and mapping

| Field/domain | Authority | Proposed handoff |
| --- | --- | --- |
| Customer UUID, household, pet UUIDs | Supabase | Stable external customer UUID in a dedicated GHL custom field; pets and households remain in Supabase |
| Name, email, phone, care contacts | Staff-managed Supabase current record | Explicit selected contact fields only; inbound discrepancies become staff reconciliation tasks, not silent overwrite |
| Request UUID, requested dates, service, status | Supabase | Request event with stable request UUID and explicit `Requested — not confirmed`; never a calendar reservation |
| Confirmed stay / capacity / sharing | Supabase, future approved inventory | No events currently exist; cannot be inferred from request or document acceptance |
| Conversations/delivery/provider suppression | GHL | Delivery IDs map to an outbox item; no message transport now |
| Consent disclosure/source/time/channel/purpose | Supabase append-only consent events | GHL must receive approved changes; existing SMS interest is not opt-in permission |
| Unsubscribe/DND/STOP | Both, restrictive state wins immediately | Preserve inbound provider suppression even if older local consent says yes; do not clear DND automatically |
| Vaccination documents and staff notes | Supabase private | Never synchronize document bytes, signed URLs, care notes or veterinary contacts to GHL without separately approved need |

`customers.ghl_contact_id` is unique locally. For a dedicated location it maps a customer UUID to one verified GHL contact ID. If the integration later supports multiple locations, migrate to a unique `(location_id, customer_id)` mapping and unique `(location_id, ghl_contact_id)` before use. Do not merge households based on shared email/phone. Incoming ambiguous matches require staff resolution. A returning intake is not a verified identity and is deliberately not auto-merged.

## Events, retries, and reconciliation (future implementation contract)

Write a versioned outbox record in the same transaction as an approved local event. Proposed event names: `request.created.v1`, `request.reviewed.v1`, `contact.updated.v1`, `consent.changed.v1`. Payload contains UUID, aggregate version, timestamp, minimum approved fields and source system. `booking.confirmed.v1` is reserved and MUST NOT be emitted while capacity approval is disabled. Document acceptance has no booking side effect.

Unique outbox key `(aggregate_id, event_type, aggregate_version)` prevents duplicate logical dispatch. A leased worker uses bounded exponential backoff with jitter and provider Retry-After, records attempt/error codes without payloads, and sends permanent failures to staff review. On ambiguous contact creation timeout, look up the stable external customer field before retrying creation. Never use a blind create retry. GHL native email/phone deduplication is not sufficient for household identity.

Authenticate incoming webhooks against raw bytes before parsing or persisting. Validate installed location, timestamp/replay expectations from the actual contract, and supported event type. `integration_events` already enforces `(provider, external_id)` uniqueness; insert the receipt and apply local state atomically. A repeated receipt gets an acknowledgement without repeating side effects. Periodic reconciliation compares mappings/versions and provider suppression states, reports missing contacts or drift, and does not send messages or recreate reservations.

Sending later needs a second approval boundary: approved audience snapshot + content + disclosure version + channel. Recheck opt-outs just before dispatch. Imported contacts or phone numbers grant no consent. Marketing SMS interest stored by the current form is never eligible. Operational messages are scoped to the requested service and are not a way around channel/provider restrictions.

## Credentials and permissions to supply locally later

- `GHL_LOCATION_ID`: the dedicated Country Pet Hideaway **test** sub-account/location ID, confirmed by its owner.
- Choose an approved auth mode. Private integration: `GHL_PRIVATE_INTEGRATION_TOKEN`, scoped to this sub-account. OAuth marketplace integration: `GHL_CLIENT_ID`, `GHL_CLIENT_SECRET`, `GHL_REDIRECT_URI`, and encrypted per-installation access/refresh tokens with expiry. Do not put tokens in public variables or source control.
- Initial contact synchronization permissions: `contacts.readonly`, `contacts.write`. Validate the location with `locations.readonly`. If reading the configured custom-field definition through the API, include `locations/customFields.readonly`; prefer owner-created field IDs rather than granting field creation rights.
- `GHL_CUSTOMER_ID_FIELD_ID`, `GHL_REQUEST_ID_FIELD_ID`: owner-created fields for stable references; determine exact intended shape before mapping multiple requests to a single contact. A contact field must never become the authoritative history store.
- `GHL_WEBHOOK_PUBLIC_KEYS`: currently supported public verification keys loaded from the official provider documentation, with key rotation handling. These are verification keys, not a shared secret. Register only necessary contact/opt-out events for the installed location.
- No message-send, campaign/workflow enrollment, calendar-write, payment, or agency-wide permissions requested for contact handoff. Future grooming scheduling needs approved durations, availability and exactly one owning calendar before any calendar permissions are added.

The official [scope catalog](https://marketplace.gohighlevel.com/docs/Authorization/Scopes/) identifies endpoint-specific permissions; verify those against the selected integration installation. The [webhook guide](https://marketplace.gohighlevel.com/docs/webhook/WebhookIntegrationGuide/) currently specifies Ed25519 verification of `X-GHL-Signature` over raw bytes and announces a December 21, 2026 key rotation. Re-fetch the current keys at implementation; none are hard-coded here. Retrieved December 9, 2026.

## Handoff acceptance before enabling anything

Confirm location ownership; approved field map; explicit purpose/channel disclosures; no imported consent assumption; test opt-out conflict precedence; webhook signature and replay tests; contact-create timeout/retry tests; outbox uniqueness; reconciliation reports; no calendar creation for requests. Live send and enrollment remain disabled until separately authorized and provider requirements are reviewed.
