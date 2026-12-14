# Security architecture

Status: **proposed controls and release gates, not an implemented product security claim.** Phase 0 supplies repository/configuration hygiene and validation foundations. Authentication, RLS, upload verification, share-link enforcement, and operational retention must be implemented and tested in their approved phases before accepting real customer data.

The remote development project has the Data API enabled, automatic API access grants disabled, and automatic RLS enabled. Future migrations must explicitly define least-privilege grants, RLS policies, and business-level tenant isolation. Never disable RLS or grant unrestricted access to resolve permission errors. Remote Supabase is the development default. The optional local stack supports isolated database tests.

## Trust boundaries

The mobile app, browser, public report recipient, URL parameters, file metadata, offline queue, and external webhook payloads are untrusted. Next.js Route Handlers validate request shape, authenticate identity, authorize the business/resource/action, and return an allowlisted response. PostgreSQL independently enforces tenant scope and relational integrity. R2 keeps objects private and accepts only narrowly scoped server-authorized operations. No client assertion of a business ID, owner role, subscription tier, content type, or successful upload grants authority.

Most authenticated database work uses a server/client Supabase connection carrying the verified user's access token, so RLS still applies. Privileged operations use a distinct server-only client or restricted database functions. A service-role/secret key bypasses RLS and must never be a convenient general-purpose solution for a failing policy. Every elevated path must recheck identity and permissions and constrain its query by both business and resource. Supabase documents the privilege boundary in its [RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Identity and session handling

- Use Supabase Auth rather than building password storage. Validate tokens server-side with the supported Auth verification mechanism; do not trust a decoded JWT or client-provided session object alone. Validate audience, issuer, expiry, and current user status as appropriate to the selected SDK flow.
- Persist native refresh/session material through an Expo SecureStore-backed adapter, accounting for its platform size/behavior constraints. Do not store tokens in AsyncStorage, the queue database, logs, or arbitrary JSON files. Tokens stay out of Expo public configuration.
- Use the supported Supabase SSR cookie flow on web, `Secure` in production and appropriate `SameSite`/path settings. Keep privileged tokens server-only. Make cookie `HttpOnly` where the selected flow permits; document any required browser-readable session material instead of incorrectly claiming it is inaccessible to JavaScript. Add CSP and XSS protections to protect the chosen flow.
- Enforce allowed redirect origins and exact recovery/deep-link routes. Never accept an arbitrary post-login redirect. Rate-limit registration, login, recovery, and resend endpoints without disclosing whether an account exists.
- For cookie-authenticated mutation routes, enforce same-origin/CSRF protection; explicit native bearer-token routes must not inherit a permissive browser CORS policy. Never use GET for mutations.
- Business membership is checked against current database state, not a stale JWT organization claim. A removed member loses new API/RLS authorization immediately even if their Auth session remains valid.
- User-initiated logout/account switching cancels active work, invalidates the local session generation, clears secure session storage and account-scoped caches, and resolves queued captures before switching. Expired sessions pause a queue; they never migrate its ownership. Details are in [offline storage](STORAGE.md#persistent-offline-queue).

## Permissions

Only the owner exists in the initial product. Future active members are documented now so tenant isolation does not depend on a single-user assumption. Team invitations and membership administration are not Phase 0 functionality.

| Action                                                 | Owner                          | Future active member                          | Removed/non-member                                                         | Public recipient                   |
| ------------------------------------------------------ | ------------------------------ | --------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------- |
| Read/edit own profile                                  | Own only                       | Own only                                      | Own only if signed in                                                      | No                                 |
| Read business display/contact settings                 | Yes                            | Yes                                           | No                                                                         | Explicit snapshot fields only      |
| Change business settings/logo                          | Yes                            | No                                            | No                                                                         | No                                 |
| Read membership directory                              | Yes, minimal fields            | Own membership only                           | Own removed status only if an endpoint explicitly permits it; otherwise no | No                                 |
| Invite/remove members, transfer ownership              | Controlled owner operation     | No                                            | No                                                                         | No                                 |
| Read customers/projects/photos/notes/activity          | Yes                            | Yes within business                           | No                                                                         | No                                 |
| Create/edit customers/projects; capture/caption photos | Yes                            | Yes within business                           | No                                                                         | No                                 |
| Create notes/edit own notes                            | Yes                            | Yes                                           | No                                                                         | No                                 |
| Edit another user's notes                              | Yes                            | No                                            | No                                                                         | No                                 |
| Archive projects                                       | Yes                            | Yes                                           | No                                                                         | No                                 |
| Delete customer/project/photo/note/report              | Controlled owner operation     | No                                            | No                                                                         | No                                 |
| Prepare draft reports                                  | Yes                            | Yes                                           | No                                                                         | No                                 |
| Finalize reports, create/revoke links                  | Yes                            | No                                            | No                                                                         | No                                 |
| Read finalized report                                  | Yes                            | Yes internally                                | No                                                                         | One valid link's selected snapshot |
| View billing/effective quota detail                    | Yes                            | No; only a permission-filtered upload outcome | No                                                                         | No                                 |
| Set entitlements/counters/upload verification state    | Server only                    | No                                            | No                                                                         | No                                 |
| Delete business/account                                | Controlled owner/self workflow | Self-account workflow only                    | Self-account workflow only                                                 | No                                 |

Member access is collaborative within one business, not author-only for all content. An owner does not gain access to another business just because the same customer or project name appears there. Resource UUID possession is never sufficient. New roles or broader sharing require an explicit review of this matrix and matching tests.

## Deny-by-default PostgreSQL RLS

Enable RLS on every application table before granting API access. No anonymous table access is allowed. Grant only necessary commands to `authenticated`; revoke client `TRUNCATE`, `REFERENCES`, schema creation, and unneeded function execution. Migration/table-owner and `BYPASSRLS` connections are privileged and are not evidence that policies work. PostgreSQL documents default deny, owner bypass, and foreign-key checks outside RLS in its [row-security reference](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).

Implement separate SELECT, INSERT, UPDATE, and DELETE policies rather than an overly broad `FOR ALL` policy. SELECT/UPDATE/DELETE need a restrictive `USING`; INSERT/UPDATE need a restrictive `WITH CHECK`. `auth.uid()` must be non-null. Both old and new row conditions must remain in the same authorized tenant. Column privileges/triggers separately prevent rewriting `business_id`, actors, ownership, immutable keys, server timestamps, finalized content, or counters. Inspect policy composition because permissive policies combine with OR; a later broad policy must not nullify an earlier narrow one.

### Non-recursive membership checks

Place small predicates in an unexposed `private` schema, conceptually `is_active_member(business_id)` and `is_business_owner(business_id)`. They derive the caller from `auth.uid()` and accept no arbitrary caller user ID. They return only a boolean; they cannot enumerate memberships or read customer data.

These predicates may be `SECURITY DEFINER` solely to read membership/business status without recursively invoking their own RLS. Pin an empty `search_path`, schema-qualify every reference, forbid dynamic SQL, revoke default execution from PUBLIC/anon, and grant only the exact authenticated policy use required. Use a dedicated NOLOGIN function-owner role with minimal SELECT privileges on the necessary tables and an explicitly reviewed RLS-bypass mechanism. A mere `SECURITY DEFINER` label does not automatically bypass RLS; ownership/`BYPASSRLS` and `FORCE ROW LEVEL SECURITY` must be tested together. Do not add `FORCE` blindly and introduce infinite recursion. The [Supabase function guidance](https://supabase.com/docs/guides/database/functions) explains function privilege and search-path hazards.

`is_active_member` requires an active membership and an active business. `is_business_owner` additionally requires `businesses.owner_user_id = auth.uid()`. All deleted/deleting ancestors must deny relevant content access. Soft-deleted child records are hidden from ordinary reads; owner recovery/deletion workflows use separate, tightly authorized operations. Read helpers do not write data and do not expose an impersonation argument.

### Safe initial business creation

A first-time user has no membership, so a normal membership policy cannot authorize bootstrapping itself. Use one authenticated onboarding transaction/function that obtains the caller from the verified Auth context, creates/validates their profile, generates a new business ID, inserts that business with the caller as owner, creates the caller's active membership, and initializes configured free entitlements and zero storage counters. The caller supplies validated business display data, not another owner/user ID, existing business ID, quota, or role.

This narrowly scoped bootstrap uses explicitly reviewed elevated privileges, rate limits and an idempotency key. It may create a new tenant only; it cannot attach the caller to an existing business. Commit only if owner and membership invariants hold. Retry returns the same tenant for that onboarding key. Cap repeated creation according to configurable abuse controls without hardcoding a paid plan. Owner transfer/member changes similarly go through dedicated authorized transactions and cannot be made through arbitrary table DML.

### Per-table policy contract

“Server only” means no client DML grants/policies; dedicated authenticated server functions still check the relevant caller before changing data. No new table inherits access implicitly.

| Table                                                     | SELECT                                                                  | INSERT / UPDATE                                                                             | DELETE                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `profiles`                                                | `id = auth.uid()`                                                       | Self, allowlisted fields; create through onboarding                                         | Account-deletion service only                               |
| `businesses`                                              | Active member                                                           | Bootstrap creates; owner changes allowlisted settings                                       | Deletion service only                                       |
| `business_members`                                        | Owner sees tenant directory; active member sees own row                 | Membership service only                                                                     | Membership/tenant deletion service only                     |
| `customers`, `projects`                                   | Active member, non-deleted records                                      | Active member; tenant/actor immutable; valid active parents                                 | Owner soft-delete workflow; purge worker physically deletes |
| `project_photos`                                          | Active member and live project; verified content only                   | Creation/finalization service; caption/category update through allowlisted member operation | Owner workflow / purge worker                               |
| `project_notes`                                           | Active member and live project                                          | Member creates own; author or owner updates                                                 | Owner workflow / purge worker                               |
| `project_activity`                                        | Active member and live project                                          | Mutation/audit service appends only                                                         | Retention/purge service only                                |
| `reports`, `report_photos`                                | Active member and live project                                          | Member drafts; owner finalization service freezes; no edits after finalized                 | Owner workflow / purge worker                               |
| `report_links`                                            | Server only; owner metadata endpoint omits hash                         | Owner-authorized server link service only                                                   | Purge service; revoke instead of ordinary delete            |
| `stored_objects`                                          | Server only; member media endpoint returns sanitized metadata           | Verified upload/generation/deletion services only                                           | Purge worker only                                           |
| `upload_reservations`                                     | Server only; owner-of-request status endpoint returns safe fields       | Authenticated upload service scoped to actor/business/project                               | Cleanup service only                                        |
| `subscriptions`, `business_entitlements`, `storage_usage` | Business owner only, excluding provider identifiers via safe projection | Trusted configuration/billing/quota services only                                           | Tenant deletion service only                                |
| `plan_versions`                                           | Server only; public pricing endpoint may return approved presentation   | Trusted configuration service only                                                          | Restrict referenced versions                                |
| `idempotency_records`, `deletion_jobs`, `provider_events` | Server only                                                             | Dedicated operation/worker service only                                                     | Retention worker only                                       |

Column-level grants or dedicated safe projections prevent `SELECT *` from exposing private provider identifiers or internal metadata. Views must use invoker security where supported and be tested with caller roles; do not accidentally expose a definer view that bypasses RLS. Functions, realtime subscriptions, exports, background jobs, and search endpoints require the same authorization review as tables. Do not enable realtime publication by default.

Composite tenant/project foreign keys provide integrity even on elevated writes. Error responses must not reveal whether another tenant's row exists: unauthorized and missing resource lookups return an equivalent safe response. Check current permissions inside the same transaction as critical writes to avoid authorization/membership-removal races; serialize owner transfer, finalization, quota reservation, and deletion where necessary.

## Public report capabilities

1. The owner selects content and finalizes an immutable report snapshot. Internal fields never enter the public serializer.
2. Generate at least 32 cryptographically random bytes on the server, encoded URL-safe. Store a SHA-256 digest of the high-entropy token, not the raw token. No sequential ID, project ID, or weak random string substitutes for this secret.
3. Return the raw token only when creating the link. A later “copy again” action rotates/reissues a token if needed; never recover plaintext from storage. Redact the entire token-bearing route from application/proxy/analytics/error logs.
4. On every public page, image, thumbnail, and PDF request, validate the token, expiry, revocation, finalized report, live project/business, and requested asset membership in that frozen report. Tokens grant read access to exactly one report. No anonymous database policy or broad project media endpoint is opened.
5. Use an authenticated server media proxy for public report assets, with checks on each request and no reusable R2 URL exposed to the recipient. It streams only the selected object through a restricted server path. Apply private/no-store responses, `Referrer-Policy: no-referrer`, appropriate CSP, and `X-Robots-Tag: noindex, nofollow`; avoid third-party analytics/scripts on token pages. Request-scoped verified access must not become a persistent bypass cache.
6. Revocation/expiry blocks subsequent application and media requests. Already received pages/files cannot be recalled, and an in-flight response may finish. Internal member downloads may use short-lived presigned URLs; those remain usable until expiry even if membership is removed, so keep their lifetime small and disclose that boundary in the implementation.

Use generic invalid/expired/revoked responses and rate-limit both successful and unsuccessful access. Avoid response timing or content that enumerates reports. Public report content remains user-provided text: escape it, prohibit arbitrary HTML/script, and ensure PDF rendering cannot fetch arbitrary remote/internal URLs. Templates accept only approved fields and verified stored assets.

## Uploads, request integrity, and entitlements

- Validate external inputs with bounded schemas, reject unknown privileged fields, and limit request body size, strings, arrays, pagination, image dimensions, and processing work. Validate at HTTP, worker, database, and file-decoder boundaries.
- Authenticate and authorize before generating a storage key or signed URL. Never accept an arbitrary bucket/key or use a caller-supplied URL for server fetching. Permit only image formats explicitly supported by the compression/verification pipeline; server-generated PDFs are a separate purpose.
- Reserve quota transactionally, bind idempotency to user/business/operation and a request fingerprint, and verify actual bytes before committing an upload. Content-type headers and successful PUT responses do not prove safety. Full behavior is in [STORAGE.md](STORAGE.md).
- Derive effective subscription limits from server-owned configuration/verified provider state. Never trust mobile purchase success, a JWT plan flag, or a client counter. Future webhook handlers verify provider authenticity, replay/deduplicate events, and reconcile out-of-order updates before changing entitlements.
- Use shared durable rate-limit state for hosted multi-instance endpoints; an in-process map is insufficient. Rate-limit Auth, onboarding, signing/completion, report creation/access, and future webhooks by suitable actor/business/IP dimensions. Exact limits are configurable and load-tested in the relevant phase. Fail safely when limit/quota authorization cannot be obtained.
- Idempotency results must be tenant/actor scoped, expire according to the operation, and contain no secrets. A conflicting request fingerprint must fail. For link creation where plaintext is not retained, a network failure may require an owner-authorized replacement link rather than pretending the old token can be recovered.

## Secrets and operational hygiene

Only public Supabase URL/publishable key and non-sensitive app configuration belong in `EXPO_PUBLIC_*` or `NEXT_PUBLIC_*`. Public keys still require correct RLS. R2 credentials, database credentials, Supabase service-role/secret keys, future webhook secrets, and email provider keys remain server-only. `.env.example` files contain placeholders only; real `.env` files are ignored. CI uses isolated test values and must not require production secrets for foundation checks.

Use separate Supabase projects, R2 buckets, credentials, redirect allowlists, and application configuration for development/staging/production. Scope R2 credentials to the required bucket/operations. Rotate exposed credentials; deleting a Git line is not rotation. Access to production database/storage administration is restricted and audited. No production infrastructure, paid service, deployment, or production database change is authorized by Phase 0.

Logs contain operation ID, sanitized error code, coarse timings, and only necessary pseudonymous resource identifiers. Never log passwords, Auth headers, access/refresh tokens, public link tokens or hashes, signed URLs, credentials, full request bodies, filenames containing customer names, addresses, photos, captions, note text, or provider payloads. Configure equivalent redaction for hosting access logs, traces, analytics, mobile crash reporting, and outbound HTTP instrumentation. Limit log retention and access before launch; token routes need explicit hosting-log review.

Commit lockfiles, review dependency additions, run lint/type/tests/build in CI, and run dependency security audits as an explicit release/maintenance check. An unavailable advisory service is reported, not described as a clean audit. Investigate advisories in context rather than ignoring all failures or forcing incompatible upgrades. Security updates require normal verification. CI never auto-deploys or changes production databases.

## Deletion, recovery, and release verification

Follow the ordered deletion workflow in [DATABASE.md](DATABASE.md#ownership-deletion-and-retention) and object cleanup in [STORAGE.md](STORAGE.md#deletion-and-reconciliation). Revoke access immediately, then retry physical cleanup with durable evidence. Before launch, approve retention periods, backup expiry, data export, any legally required exceptions, and a customer-facing privacy/deletion policy. Do not promise instant erasure from third-party backups without evidence.

Required tests before releasing each relevant feature:

- Real-role RLS integration tests: anon, signed-in outsider, owner A, owner B, one user in two businesses, future member, removed member, and expired session.
- Cross-tenant/project FK substitution, immutable field tampering, missing auth context, bootstrap replay, unauthorized owner transfer, owner-removal prevention, policy recursion, and service-function impersonation attempts.
- Concurrent reservations at quota, retries after timeouts, forged upload completion, oversized/invalid image content, decompression bombs, changed staging bytes, expired URL reuse, and project deletion during upload.
- Report token entropy, absence of plaintext in persistence/logs, unselected asset requests, modified customer/photo metadata after finalization, expired/revoked link requests, cache behavior, and PDF renderer request restrictions.
- Account switching with an in-flight upload, process restart, lost network, duplicate operations, logout cleanup, removed membership, and another account attempting to resume a queued item.
- End-to-end deletion retry, restoration without resurrected shares, verified backup/restore, and an incident exercise covering exposed credentials/token revocation.

These tests are future acceptance gates. Phase 0 must accurately report its actual checks and all unverified security behavior.
