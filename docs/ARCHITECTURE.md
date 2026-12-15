# Architecture

Status: Phase 1G. Mobile includes the session-only Workday, Projects, photography, Customers, and Business Profile workflows. Authentication, business tables, tenant policies, real uploads, billing, and reports remain future work.

## Repository and dependency direction

```text
apps/mobile        Expo Router / React Native; native UI and future local queue
apps/web           Next.js App Router; web UI and future Route Handler API
packages/core      Framework-independent configuration and future business rules
packages/types     Shared contracts; never hand-written claims of generated DB types
packages/validation Zod trust-boundary validation (environment parsing today)
packages/design-tokens Provisional layout/accessibility values; identity deferred
supabase           Local CLI configuration, empty migration baseline, pgTAP smoke test
docs               Product, architecture, security, storage, design, roadmap, decisions
scripts            Repository configuration validation
.github            CI and dependency update configuration; no deployment workflow
```

Applications depend on shared packages using `workspace:*`. Shared packages export TypeScript source; Next.js transpiles them and Expo's default Metro configuration resolves the workspace. They have no React, DOM, native-module, or server SDK runtime dependencies. Types flow from `types` to `core`; environment validation uses Zod. There is no build orchestrator, separate package publishing, or package output synchronization step. `pnpm typecheck` checks every package independently. `skipLibCheck` skips third-party declaration internals only; application checks remain strict.

Native and browser components are separate. `productConfig` centralizes the working display name and company. Package names, Expo slug/scheme, and repository identifiers are stable technical identifiers; review them before the first native release if the working name changes. There are no store bundle/application IDs or signing profiles yet.

## Mobile navigation

Expo Router owns navigation state. The root stack presents the `(tabs)` group and the full-screen `/capture` route. Home is `/`. Projects, Customers, and Profile each keep their own nested stack, ready for detail and edit screens when those phases are approved. Use an index route for each tab's landing screen and add its detail routes to the same stack. Show the stack header for detail routes that need a native back action. Future authentication and onboarding flows belong outside the primary tab group.

The tab bar places Capture in the center as an action. It opens one root-stack screen, covers the tab bar, and dismisses back to the originating stack. Closing a direct Capture link without a prior screen replaces it with Home. The current capture view is a permissions-free demonstration.

The `/dev/design` and `/dev/components` routes sit under a root stack guard tied to `__DEV__`. Production navigation and direct links to those routes fall back to Home. Keep development previews outside the tab group. The appearance provider remains above all navigation so previews can exercise the same System, Light, and Dark modes as the shell.

The Projects directory is `/projects`, with a shareable filter parameter. The existing `/project-preview/[id]` route now hosts the workspace and supports section parameters for photos, timeline, notes, customer, and report previews. New and Edit share the root workday panel, and Capture receives a stable project ID and optional category. The session-only workday provider owns customers, projects, photos, notes, timeline and report fixtures, simulated uploads, and unsaved project drafts. Save and status updates are local state changes, so both Home and Projects read the same data.

Phase 1F adds a full-screen simulated Capture route and a project-scoped media route for viewing photos and comparisons. The existing workspace provider owns one temporary capture session and the saved photo and comparison records. Photo saves update project recency and append one activity event to the project timeline and Home. Gallery counts are derived from photos. A comparison stores two same-project photo IDs; deleting or recategorizing a source photo removes the comparison when the pairing becomes invalid. Camera and import controls use bundled samples in session memory. Device media and uploads remain Phase 4 work.

Phase 1G uses the existing `WorkspaceProvider` as the sole owner of mock customer and business profile state. Customer IDs survive changes to contact details and archival. Project addresses remain independent snapshots and can be changed explicitly in the job form. Archived customers remain visible on associated projects and can be restored in the directory. Customer-preselected New Job routes accept only active IDs. Business logo selection stores a local sample-mark ID in the profile draft. It resets on reload along with all other session data. Business profile and contact data are available for later reporting.

## Planned runtime boundaries

```mermaid
flowchart LR
  Mobile[Expo mobile] -->|user-scoped requests| API[Next.js Route Handlers]
  Web[Next.js web] --> API
  Mobile -->|authentication| Auth[Supabase Auth]
  Web -->|authentication| Auth
  API -->|verified caller + business scope| DB[PostgreSQL + RLS]
  API -->|authorized signing / verification| R2[Private Cloudflare R2]
  Mobile -->|short-lived presigned PUT| R2
  Recipient[Customer without account] -->|report capability token| Report[Report access verifier]
  Report -->|selected immutable snapshot| DB
  Report -->|selected media proxy| R2
```

Only `/api/health` exists today. It reports process liveness, not database/storage readiness, and returns no configuration. All protected endpoints must independently verify the caller, validate input, authorize the current business/resource, and apply the relevant idempotency, rate, and entitlement rules when implemented. User-scoped database access preserves RLS. Elevated operations are narrow, documented exceptions with explicit checks; a service key is never a general replacement for authorization.

Supabase owns authentication and relational metadata. R2 owns private binary objects. Application customers receive a narrowly scoped report capability rather than an account. The complete proposed data model, owner/member matrix, non-recursive policy strategy, bootstrap transaction, and migration process are in [DATABASE.md](DATABASE.md) and [SECURITY.md](SECURITY.md). These controls are not implemented by merely installing SDKs.

The upload architecture uses durable local files, account/business-scoped queue entries, transactional quota reservations, server-generated staging keys, verified immutable canonical objects, and retryable cleanup. [STORAGE.md](STORAGE.md) defines the state machine and the distinction between logical quota enforcement and temporary physical ingress. Phase 4 implements it. Report images are checked through the report proxy on each request so revocation applies to subsequent reads; member-only downloads may use short-lived presigned GET URLs.

## Environment boundaries

Remote Supabase is the default development backend. Each app reads the remote project URL and publishable key from its ignored `.env.local`. Docker and local Supabase are optional for isolated database work.

Each app has its own `.env.example`; copy it to `.env.local`. No cloud credentials are needed for starter screens. An absent integration is allowed in Phase 0; a partially configured integration is rejected. Future feature handlers must explicitly require their necessary integration and fail closed when unavailable. Do not treat optional configuration as authorization to fall back to fake service behavior.

Both apps map explicit public variable names into `parsePublicEnv`; no spreading of `process.env` or serializing the server environment is allowed. Next's `getServerEnv` is protected by `server-only` and invoked from the root layout. Errors contain allowlisted field names, never input values. Public Supabase keys are shape-checked to catch accidentally placed secret/service-role keys; this is not JWT verification or proof that a key is genuine. Production configured endpoints require HTTPS. Local HTTP is limited to development/test local/LAN destinations.

`NEXT_PUBLIC_*` and `EXPO_PUBLIC_*` are public build-time values. Changing them requires rebuilding/restarting the relevant app. The default environment is production for production application builds unless explicitly configured; development templates intentionally opt into local endpoints. Production configuration must explicitly use production values and separate credentials. Future native Auth persistence must use a secure platform-backed adapter, with account-switch cleanup before any queued operation can resume. No session persistence exists yet.

## Tooling and verification

Node 24 LTS and pnpm 10 are pinned. Expo's bundled compatibility map determines React/React Native/native-library versions; both applications use one compatible React version. The React Native Metro peer is pinned explicitly rather than disabling peer validation. ESLint 10 uses typed TypeScript rules, React hooks rules, Next rules, and Prettier compatibility. Vitest covers environment trust boundaries and liveness behavior. Native E2E/UI testing is deferred until relevant interactions exist.

GitHub Actions performs frozen install, formatting, linting, types, unit/config checks, Expo compatibility/Doctor, web/native bundle builds, and a dependency audit. A separate Docker-backed job starts an isolated local Supabase stack and runs the empty-schema smoke test. It does not use hosted-project secrets or deploy. Configuration validation and local command success are distinct from a remotely executed Actions run; see [VERIFICATION.md](VERIFICATION.md).

The selected framework behavior was checked against the official [Expo version table](https://docs.expo.dev/versions/), [Expo monorepo guide](https://docs.expo.dev/guides/monorepos/), [Router installation guide](https://docs.expo.dev/router/installation/), and [Next.js installation guide](https://nextjs.org/docs/app/getting-started/installation), then verified against installed package metadata and actual builds. The lockfile records exact resolutions. Upgrade Expo/React/React Native as a tested compatibility group.

## Scope and operational boundaries

No production account, bucket, database, domain, subscription integration, or deployment is created. No existing unrelated credentials or proprietary code is reused. Native store signing, auth redirect schemes, distributed rate limiting, background processing infrastructure, runtime observability, and retention durations require decisions in their respective phases. Resend, RevenueCat, and PDF generation remain future integrations. [ROADMAP.md](ROADMAP.md) defines each phase's acceptance gates; Phase 1 requires a new user instruction.
