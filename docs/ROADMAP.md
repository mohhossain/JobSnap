# Delivery roadmap

## Delivery rules and present status

**Current authorized phase: Phase 0 — Technical foundation.** This roadmap describes future work; it is not authorization to start later phases or evidence that any phase has passed verification. Do not automatically advance to the next phase.

For each phase, record the implemented scope, commands and manual checks performed, actual results, and unresolved issues. An unavailable dependency, service, simulator, or device makes the corresponding check **unverified**, not passed. Do not describe the system as production-ready because its foundation builds.

Business tables and policies are proposals in Phase 0. Review [DATABASE.md](DATABASE.md), [SECURITY.md](SECURITY.md), and [STORAGE.md](STORAGE.md) before implementing their respective phases. Development and production resources remain independent, private, and separate from any other project.

## Phase 0 — Technical foundation

**Scope:** Inspect the directory and tools; establish pnpm workspaces, Expo/Expo Router mobile and Next.js App Router web foundations; shared core/types/validation/design-token packages; strict TypeScript; ESLint; Prettier; lightweight tests; validated environment templates; Supabase local configuration; root commands; GitHub Actions; documentation; persistent agent instructions; ignore rules.

**Acceptance criteria**

- The monorepo installs with a committed-to-repository-ready lockfile and mutually compatible, documented dependency selections.
- Both applications are correctly initialized and shared workspace imports resolve.
- Strict TypeScript, linting, formatting checks, and available automated tests pass without suppressed legitimate failures.
- Application-specific environment examples contain placeholders only and define public versus server-only boundaries.
- GitHub Actions defines the required verification and has valid configuration.
- Supabase local configuration and empty migration/test/seed boundaries are established without the complete production schema.
- Architecture, product, database, security, storage, design, decisions, and roadmap documents are present, with actual limitations recorded.
- Web and mobile foundations are verified to the extent the environment permits; unavailable startup, build, simulator, device, or local service checks are explicitly unverified.
- No paid or production services are provisioned, no future integrations are implemented, and no functional product screens are built.

**Verification**

1. Record available runtime, package manager, native tooling, Docker, and Supabase CLI versions and compatibility constraints.
2. Install dependencies, verify the lockfile, and test a frozen-lockfile install using the repository's documented workflow.
3. Run the root lint, format-check, type-check, test, and build commands defined in `package.json`; preserve failures in the implementation report.
4. Start the web foundation and check its starter response. Start Expo and perform the available bundle/startup checks; distinguish bundling from native simulator or device execution.
5. Validate CI structure, workspace package resolution, and environment validation, including rejection of invalid values and absence of real secrets in tracked templates.
6. Check Supabase configuration; start local services and run available local checks only if the required tooling exists. Document unavailable services explicitly.
7. Review scope and required files against the initialization brief. Record verification evidence and environmental limits in the implementation report.

## Phase 1 — Design system and navigation

**Scope:** Visual identity, semantic tokens, reusable primitives, native/web application shells, and approved navigation. No functional authentication, projects, or upload engine.

**Acceptance criteria**

- The visual direction and navigation are reviewed and approved for field use; working-name configuration remains easy to change.
- Native and web components use coherent tokens and accessible interaction states without unnecessary UI abstraction.
- The shell supports the agreed Home, Projects, camera action, Customers, and Profile navigation, with clearly labeled placeholders where later features are pending.
- Loading, empty, error, offline, and permission examples demonstrate the intended design behavior without pretending to implement backend features.

**Verification**

1. Review representative layouts with realistic contractor content, long text, empty states, and errors.
2. Check responsive web layout, keyboard interaction, focus visibility, screen readers, text scaling, contrast, touch targets, reduced motion, and native safe areas.
3. Exercise navigation on available iOS and Android devices or simulators and web; record missing coverage.
4. Run lint, formatting, type checks, and relevant component/navigation tests.

## Phase 2 — Authentication and business onboarding

**Scope:** Registration, login, recovery, secure sessions, business profile and branding metadata, initial business migrations, membership, tenant isolation, and security tests. Binary logo upload uses the Phase 4 storage pipeline.

**Acceptance criteria**

- Auth flows handle loading, invalid credentials, recovery, expiration, and sign-out correctly.
- Native credentials use secure platform storage; server-only credentials cannot enter clients.
- Reviewed migrations implement the required profiles, businesses, and membership foundation with UUIDs, UTC timestamps, ownership constraints, and deny-by-default RLS.
- Business onboarding is transactionally consistent and prevents unauthorized membership or privilege escalation.
- Account and business switching enforce the agreed local-data cleanup policy.

**Verification**

1. Apply migrations to a fresh local database and test the documented migration/reset process.
2. Test anonymous users, two unrelated businesses, owner/member roles, nonmembers, expired sessions, unauthorized membership changes, and direct API/database access.
3. Exercise auth and recovery on web and available native platforms, including restart, expiration, and sign-out.
4. Inspect browser/mobile bundles for server-only imports; run security policy tests, lint, type checks, and relevant tests.

## Phase 3 — Customers and projects

**Scope:** Customer details/history; projects with customers, address, description, notes, status transitions, timeline, search, and filters.

**Acceptance criteria**

- Authorized users can create, read, and edit customers and projects within their business.
- Scheduled, in-progress, completed, and archived states follow documented transition rules.
- Foreign keys and tenant constraints prevent cross-business customer/project associations even when API validation is bypassed.
- Search, filtering, notes, timelines, and deletion behavior respect tenant permissions and stable ordering/pagination.
- Validation and empty/error/loading states preserve useful context and avoid duplicate writes.

**Verification**

1. Test valid edits, invalid input, state transitions, duplicate submissions, pagination, and search/filter combinations.
2. Attempt cross-business reads, writes, joins, foreign-key references, and membership changes through both APIs and direct database access.
3. Verify deletion/archival rules and activity audit behavior, including timestamps and actor attribution.
4. Exercise the customer-to-project journey on available platforms and run all relevant checks.

## Phase 4 — Photo documentation engine

**Scope:** Camera, library import, photo categories/captions, compression, thumbnails, capture metadata, durable offline queue, R2 integration, galleries, before-and-after comparisons, logo upload, quota reservations, and cleanup.

**Acceptance criteria**

- Media is private and accessible only through authorized short-lived URLs with server-generated keys.
- Server verification validates uploaded bytes and metadata before making an object available; file restrictions and reservations prevent quota bypass.
- Persistent local files and queue entries survive restart and recover with backoff, idempotency, and visible status.
- Sign-out, account switching, business switching, lost permission, and stale reservations cannot upload to the wrong tenant.
- Optimized images target approximately 2048 pixels on the longest side and 300–800 KB average where content allows; quality is evaluated rather than guaranteed by a fixed byte size.
- Thumbnails, EXIF stripping/location policy, capture-time provenance, orphan cleanup, and project deletion operate as documented.
- No R2 credentials or permanent private-media URLs reach client bundles.

**Verification**

1. Capture/import representative images on real devices where available; inspect quality, orientation, size, thumbnail output, and EXIF/location handling.
2. Simulate offline operation, process termination, restart, network flapping, expired URLs, interrupted uploads, and retry exhaustion.
3. Test concurrent reservations, duplicate completion requests, malicious file content, incorrect MIME/size, cross-tenant keys, and revoked membership.
4. Verify cleanup after abandonment, failed completion, project deletion, and account changes without deleting valid uploads.
5. Reconcile usage with committed objects and pending reservations; run storage integration, security, and application checks using isolated development resources.

## Phase 5 — Reports and sharing

**Scope:** Branded completion reports, selected photos, comparisons, summaries, PDF generation, customer-facing web reports, secure link lifecycle, Resend email, and native share sheets.

**Acceptance criteria**

- A recipient can view a valid shared report without an account or app installation.
- Reports expose only explicitly selected content; private project/customer fields and unselected photos remain inaccessible.
- Cryptographically random access tokens, safe token storage, expiration, revocation, rate limiting, and protected media delivery implement the reviewed report-access design.
- PDF and web representations are readable, branded, accessible where the format supports it, and consistent with selected content.
- Share links, tokens, signed URLs, and customer data are excluded from logs and inappropriate caching/referrer paths.

**Verification**

1. Exercise report selection, generation, rendering, email delivery in a controlled test environment, and native sharing.
2. Inspect representative multi-page PDFs and mobile/desktop web reports for layout, images, content selection, and branding.
3. Test token guessing/rate limits, expired/revoked links, deleted reports, unselected photo IDs, stale cached media, and cross-business references.
4. Verify logs and cache behavior, recipient access without a session, and relevant accessibility/security/integration checks.

## Phase 6 — Monetization

**Scope:** Configurable free/paid plans, RevenueCat integration, server entitlements, subscription lifecycle, storage quotas, and usage tracking.

**Acceptance criteria**

- Plan prices, limits, and entitlements are configuration, with server-side enforcement for protected actions.
- Subscription state changes are authenticated, idempotent, and resilient to duplicate or out-of-order provider events.
- Purchase, restore, renewal, cancellation, grace period, refund, and downgrade behaviors are documented and understandable.
- Usage includes committed storage and pending reservations; concurrent requests cannot exceed enforced limits.
- Business billing ownership and provider identity mapping cannot mix tenants or accidentally transfer entitlements on account switching.

**Verification**

1. Use provider sandbox purchases and test the documented lifecycle, restore, and failure cases.
2. Replay duplicate/out-of-order webhook events and reject invalid signatures or identities.
3. Attempt client-side entitlement tampering, concurrent limit bypass, and unauthorized subscription association.
4. Reconcile provider state, business entitlements, and measured usage; test configuration changes and downgrade behavior.
5. Run relevant integration, authorization, lint, type, and automated checks.

## Phase 7 — Production readiness

**Scope:** Security audit, performance, accessibility, end-to-end coverage, production configuration, operations, and deployment preparation. Deployment remains a separately authorized action.

**Acceptance criteria**

- Critical security and tenant-isolation findings are resolved with evidence and regression coverage.
- The complete contractor-to-recipient journey is verified across supported web/native environments, including offline recovery and account switching.
- Performance and accessibility budgets are defined, measured, and met or have clearly accepted exceptions.
- Production configuration, secret handling, retention/deletion, backups, restore, monitoring, incident response, migration rollout, and rollback procedures are documented and rehearsed in a safe environment.
- Release artifacts, store requirements, privacy disclosures, and deployment prerequisites are ready for review; no automatic production deployment occurs.

**Verification**

1. Run a full test and dependency-security review, targeted adversarial authorization checks, and a review of logs and secret boundaries.
2. Measure startup, navigation, image transfer, report rendering, and database behavior with realistic volumes and poor network conditions.
3. Perform manual accessibility checks alongside automation on representative devices and browsers.
4. Rehearse backup restoration, migration recovery, object cleanup, account deletion, and incident procedures against isolated resources.
5. Produce a release checklist with exact evidence, open risks, accountable decisions, and environment-specific deployment commands for review.

## Decisions deferred from Phase 0

Final identity and navigation belong to Phase 1. Detailed schema migrations, permission implementation, report snapshot semantics, retention durations, subscription tiers, pricing, provider provisioning, and production deployment must be settled in their relevant phases and recorded in [DECISIONS.md](DECISIONS.md). Do not convert an unresolved proposal into implemented policy silently.
