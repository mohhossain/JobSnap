# Engineering instructions

## Project context and scope

- This is an independent project for Omnas Labs LLC, currently using the working name JobSnap. It has no affiliation with Finnity or its development team. Do not reuse external project infrastructure, credentials, or proprietary code.
- **Current development phase: Phase 1H — Final UI polish and Phase 1 closure.** Respect the user's approved scope. A newer explicit user instruction can authorize a scope change.
- Phase 1H permits targeted polish to the approved Phase 1 workflows and preparation of the Phase 2 handoff. Stop for approval after Phase 1H. Phase 2, real device media, persistence, and backend features require separate authorization.
- Read the relevant documents before modifying architecture: `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/STORAGE.md`, `docs/DESIGN.md`, `docs/ROADMAP.md`, and `docs/DECISIONS.md`. Read only the subset needed for the change, plus any more specific instructions.
- Keep working-name display values centralized. Avoid hardcoding the product name into business logic, data contracts, and reusable packages.

## Local code graph

- Before broad repository exploration, use the existing local Graphify index to locate relevant source files, components, routes, dependencies, and tests. Query only the relevant parts of the graph and never load the entire graph into context. Skip graph queries when the relevant source file is already known.
- Treat source code as authoritative. Read the relevant source before editing, reuse existing implementations, and read only the documentation needed for the task.
- At the end of each implementation task with relevant source changes, run `.graphify-tools/tools/graphifyy/bin/python scripts/graphify-local.py` once from the repository root. Skip the refresh if no relevant files changed.
- Handle graph maintenance as part of the task without requiring manual work from the developer. If graph generation fails, report the issue and continue normal development.
- Keep graph processing local and avoid external AI APIs and their costs. Open the HTML dashboard only on request. See [the development checkpoint](docs/DEVELOPMENT.md) for setup.

## Implementation standards

- Prefer simple, maintainable solutions. Avoid unnecessary dependencies, abstractions, microservices, and build orchestration.
- Preserve the chosen stack: Expo/React Native/Expo Router for mobile; Next.js App Router and Route Handlers for web/server; TypeScript throughout; Supabase Auth/PostgreSQL/RLS; private Cloudflare R2 objects via server-generated presigned URLs.
- Keep reusable types, business rules, validation, and tokens in shared packages. Keep native and web UI separate unless sharing provides a clear benefit. Do not import web server dependencies into mobile or browser code.
- Preserve strict TypeScript. Do not use `any` as a shortcut, hide errors, disable legitimate checks, or suppress valid type failures to make a command pass. Use explicit types, narrowing, and `unknown` at untrusted boundaries.
- Validate all external inputs at trust boundaries, including environment variables, HTTP requests, provider responses/events, deep links, imported files, and persisted local data. Shared schemas do not replace server-side validation or database constraints.
- Select stable, mutually compatible dependency versions using available tooling and authoritative compatibility guidance. Keep the pnpm lockfile consistent and avoid unnecessary dependency changes.
- Add meaningful tests for new business logic and regressions. Test behavior and important failure cases, especially tenant boundaries, idempotency, quota concurrency, and account switching when those features are introduced.
- Update documentation when implementation decisions, environment requirements, commands, or limitations change. Record material architectural decisions and their consequences in `docs/DECISIONS.md`.

## Security and data integrity

- The remote development project has the Data API enabled, automatic API access grants disabled, and automatic RLS enabled. Future migrations must explicitly define least-privilege grants, RLS policies, and business-level tenant isolation. Never disable RLS or grant unrestricted access to resolve permission errors.
- Use remote Supabase for app development by default. Docker and local Supabase are optional. The repository is [mohhossain/JobSnap](https://github.com/mohhossain/JobSnap) on `main`.

- Never bypass authentication or authorization to make functionality work. Maintain business-level tenant isolation and deny-by-default access, including direct database access under PostgreSQL Row Level Security.
- Authorize the acting user and business for every protected server operation. Never trust a client-supplied business ID, role, object key, entitlement, or resource association without verification.
- Prevent cross-business associations with database constraints as well as server checks. Test unrelated businesses, anonymous users, members with different permissions, and revoked access.
- Never expose secrets. Do not hardcode credentials or put Supabase service-role keys, R2 credentials, or other server secrets in browser/mobile bundles, public environment variables, source control, examples, or logs.
- Use secure native session storage when authentication is implemented. Treat account/business switching and local cleanup as security boundaries; never replay one identity's queued work under another identity.
- Do not log passwords, access tokens, private customer information, signed URLs, report bearer tokens, or storage credentials. Use privacy-conscious diagnostic metadata.
- Keep media private. Generate object keys and short-lived signed URLs on the server after authorization. Validate restricted uploads, verify completion, reserve quota for pending uploads, and implement idempotent cleanup in the relevant phase.
- Public reports must expose only selected content through cryptographically random, expiring, revocable access tokens. They must not provide unrestricted project access.
- Apply input validation, sensitive-endpoint rate limiting, duplicate-request protection, server-side entitlement enforcement, and dependency security checks in the phases where the relevant functionality is introduced.
- Preserve capture-time provenance separately from upload time, use UTC for stored timestamps, and implement documented EXIF/location, data-retention, and account-deletion policies.
- Never introduce breaking database changes without documented migrations. Follow the migration strategy, test constraints/RLS on clean local databases, and avoid destructive changes without a recoverable plan.
- **Never modify production databases without explicit authorization.**
- **Never create paid infrastructure without approval. Do not deploy to production automatically.**

## UI acceptance checklist

Apply the permanent standard in `docs/DESIGN.md` to every UI task, including customer-facing and marketing screens.

- Use semantic tokens and visible hierarchy. Remove redundant copy, decorative UI, nested cards, and template dashboard styling. Give photos, status, and the next useful action room to read.
- Check 48-point targets, WCAG 2.2 AA contrast, large text and wrapping, keyboard focus, screen reader labels and states, and plain-language feedback. Demonstrate loading, empty, disabled, error, and offline states where applicable.
- Review the actual rendered UI in light and dark at typical and narrow mobile widths where supported. Exercise relevant interactions and revise visual or usability issues before completion. Report coverage and limitations explicitly. Do not request screen-recording permissions for verification.

## Validation and completion

- Run linting, type checking, and relevant tests before declaring a task complete. Run formatting, builds, startup checks, and additional verification when required by the change or the phase acceptance criteria. Use the current commands documented in `README.md` and root `package.json`.
- Do not fabricate test results. State the exact checks performed and distinguish passed, failed, and unverified results. A missing tool, offline dependency, unavailable simulator, or inaccessible service is a limitation, not a passing check.
- Do not hide errors, treat a successful bundle as proof of native-device behavior, or present incomplete functionality as production-ready.
- Report unresolved issues clearly, including environmental blockers, verification gaps, consequences, and the next useful step. Complete independent authorized work despite a blocker when possible.
- When finishing a phase, verify its acceptance criteria in `docs/ROADMAP.md` and report actual evidence. Do not automatically start the next phase.

## Workspace and Git safety

- Inspect the repository and existing changes before editing. Do not overwrite, discard, or reformat unrelated user changes.
- Do not perform destructive Git operations without authorization.
- Do not commit or push automatically unless explicitly instructed.
- Keep credentials, generated artifacts, dependencies, local caches, and environment-specific files out of version control according to `.gitignore`. Environment templates must contain placeholders only.
- Do not create an additional permission checkpoint for routine reversible work that is already within the user's approved scope. The explicit restrictions above still apply.
