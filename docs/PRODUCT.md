# Product brief

## Product and audience

JobSnap is the working name of an independent product owned by Omnas Labs LLC. The team is a solo founder assisted by Codex. The product has no affiliation with Finnity or its development team; do not reuse external project infrastructure, credentials, or proprietary code.

Build a simple, affordable, mobile-first B2B SaaS for independent contractors and small trade businesses on iOS, Android, and web. The purpose is to document work, demonstrate its quality, help resolve disputes with clear records, and give customers professional reports.

Target businesses include general contractors, handymen, painters, pressure washing businesses, auto detailers, cleaners, landscapers, plumbers, electricians, and roofers. Users often work outdoors, with one hand available and intermittent connectivity. The application should reduce office work and typing.

## Core experience

**Create a job → Capture before photos → Document progress → Capture after photos → Generate a report → Share with the customer.**

Use “job” in product discussions for the work a contractor performs. The proposed data model uses `projects` for these records; confirm customer-facing terminology during Phase 1. A report recipient must be able to view an authorized report without creating an account or installing the application.

## Scope and phase boundary

The current authorized scope is **Phase 0: technical foundation**. The features below describe the planned MVP, not implemented or available functionality. Phase 0 establishes apps, shared packages, local configuration, validation, testing, CI, and architecture documentation. Starter screens exist only to verify that the foundations run. Final visual identity, production screens, authentication flows, database business tables, uploads, report generation, billing, and external integrations belong to later phases.

The roadmap in [ROADMAP.md](ROADMAP.md) defines acceptance criteria and verification for every phase. Completing Phase 0 does not authorize Phase 1.

## Planned MVP

| Area                          | Planned behavior                                                                                                                                                                         | Delivery phase                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Authentication and onboarding | Registration, login, password recovery, secure sessions, business profile, company logo, and branding                                                                                    | 2; logo binary upload depends on 4 |
| Customers                     | Create and edit customers, contact details, and customer project history                                                                                                                 | 3                                  |
| Projects                      | Create and edit projects; associate a customer; store address, description, and notes; scheduled, in-progress, completed, and archived statuses; activity timeline; search and filtering | 3                                  |
| Photo capture                 | Native camera, device gallery import, before/progress/after categories, captions, capture-time metadata, on-device compression, and lightweight thumbnails                               | 4                                  |
| Reliable photo transfer       | Persistent offline upload queue, progress, retries, idempotent completion, account-switch safety, quotas including pending reservations, and project galleries                           | 4                                  |
| Photo comparison              | Before-and-after comparisons with explicit photo selection                                                                                                                               | 4, reused in 5                     |
| Reports                       | Business branding, selected photographs, before-and-after comparisons, work summaries, and PDF export                                                                                    | 5                                  |
| Report delivery               | Secure customer-facing web links, link expiration and revocation, email delivery, and native mobile sharing; recipients need no account                                                  | 5                                  |
| Monetization                  | Configurable free/paid tiers, server-enforced entitlements, storage quotas, and usage tracking                                                                                           | 6                                  |

Quota correctness and storage accounting are security and reliability requirements when uploads become available in Phase 4. Phase 6 adds subscription-driven entitlements and billing integration; it must not be the first point at which upload limits are enforced.

## Product constraints

- Keep pricing, plan limits, and entitlements configurable. Do not encode commercial policy throughout business logic.
- Support business-level tenancy from the first data-backed feature, including future team expansion. Initial customers may be solo operators; data isolation must not assume one business per account.
- A report is an intentional selection of information. Sharing it must not expose every photograph, note, customer field, or activity entry in a project.
- Store private media in private Cloudflare R2 buckets. Store metadata and object keys in PostgreSQL. Do not use permanent public photo URLs.
- Preserve capture-time provenance. Upload time is a separate fact and must not be displayed as capture time.
- Treat offline work as a visible, durable state. Users must know whether content is saved locally, queued, uploading, uploaded, or requires attention.
- Securely handle sign-out, business switching, account switching, retention, and deletion. Sensitive content from one identity must never become visible or upload under another identity.
- Keep the working product name in a small, explicit configuration surface. Do not use it as a permanent database or API identifier where a neutral identifier is sufficient.

## Non-goals

This is not an enterprise CRM or a comprehensive construction management suite. Do not expand the MVP into estimating, invoicing, payroll, inventory, complex scheduling, dispatch, time tracking, marketplace matching, or enterprise analytics without separately agreed scope. Full-resolution archival is a future option, not a default requirement.

Avoid cluttered dashboards, excessive cards, repeated information, unnecessary graphs, complicated nested navigation, unnecessary animations, and generic visual patterns that do not serve field work.

## Experience outcomes to evaluate

These are qualitative evaluation goals, not claims about current behavior or measured results:

- A contractor can identify the next action in the job documentation flow without training.
- Capturing and categorizing a photo requires minimal typing and remains understandable without connectivity.
- A recipient can open a shared report, understand the work, and view selected evidence without an account.
- Users can distinguish durable local work from content synchronized to the server.
- Outdoor readability, screen-reader operation, and large touch targets remain useful on real devices.
- A user cannot read, link, mutate, share, or upload another business's resources.

## Related documents

- [ARCHITECTURE.md](ARCHITECTURE.md): system boundaries and shared code.
- [DATABASE.md](DATABASE.md): proposed entities, constraints, tenancy, and migrations.
- [SECURITY.md](SECURITY.md): threat boundaries, privacy, authorization, and report access.
- [STORAGE.md](STORAGE.md): media lifecycle, quotas, metadata, and offline transfers.
- [DESIGN.md](DESIGN.md): field-use principles and deferred design decisions.
- [ROADMAP.md](ROADMAP.md): scoped delivery and verification.
