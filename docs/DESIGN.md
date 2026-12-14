# Design direction and Phase 1 brief

## Status

Phase 0 establishes design principles and a shared token package boundary only. **No final visual identity or production screen design is approved.** Any colors, spacing, type values, or starter layouts in the repository are provisional foundation values. They must not be treated as an approved brand system.

JobSnap is a working name. Keep display naming configurable so a future naming decision does not require changes throughout application logic. Omnas Labs LLC is the company; no external project's brand, assets, or proprietary design system should be reused.

## Field-use priorities

Design for a contractor standing at a job site, often outdoors, using one hand and a poor connection. Favor a practical, polished professional tool:

- Put photo capture and the next useful job action within easy reach.
- Use large touch targets, clear typography, strong contrast, and layouts that remain readable in outdoor light.
- Minimize typing with useful defaults and short, labeled inputs. Do not make defaults silently misrepresent facts.
- Keep navigation shallow and labels concrete. Preserve task context when a user leaves to capture or import media.
- Make actions responsive while accurately showing whether work is saved locally or synchronized.
- Provide explicit loading, empty, error, permission-denied, and offline states.
- Support screen readers, dynamic text sizing, keyboard access on web, visible focus, reduced motion, and accessible names for icon controls.
- Never rely on color, animation, or an icon alone to communicate status or an error.

Avoid crowded dashboards, excessive cards, repetitive content, decorative graphs, nested navigation, enterprise CRM styling, and unnecessary animation. Any motion must serve orientation or feedback and respect reduced-motion preferences.

## Proposed navigation for review in Phase 1

| Destination           | Purpose                                                                          |
| --------------------- | -------------------------------------------------------------------------------- |
| Home                  | Give the contractor a concise view of work requiring attention and relevant jobs |
| Projects              | Find jobs and open their documentation                                           |
| Central camera action | Start capture with clear project and category context                            |
| Customers             | Find customers and their job history                                             |
| Profile               | Business identity, account settings, and later subscription controls             |

The central camera item is an action, not an empty navigation destination. Phase 1 must decide its behavior when no project is selected, how users return to their previous task, and whether a new job can be started from capture. These are design decisions for review, not Phase 0 features. Desktop web may adapt layout while retaining recognizable labels and information architecture.

## Shared tokens and separate UI

Use `packages/design-tokens` for a small set of portable token values and semantic names. Keep native and web UI implementations in their respective applications unless shared UI demonstrably improves maintenance and accessibility.

Phase 1 should define the semantic system before increasing token count:

- Text, surfaces, borders, actions, focus, and feedback colors, including contrast requirements.
- Type scale, readable line lengths, and support for platform font scaling.
- Spacing, touch targets, radii, and layout widths.
- Interaction states including focus, pressed, selected, disabled, and busy.
- Status treatments that remain distinguishable without color.

Do not add a component framework, animation library, cross-platform UI abstraction, or final brand assets simply to fill out the package. Evaluate dependencies against concrete needs.

## Required interaction states for later implementation

| Situation                           | User-visible requirement                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| First use or no projects            | Explain the empty state and provide a single relevant next action                          |
| Loading                             | Preserve context; label pending actions and prevent duplicate submission                   |
| Offline capture                     | Confirm durable local save; explain queued uploads and avoid implying server completion    |
| Uploading                           | Show actionable progress; support interruption and retries without duplicate photographs   |
| Retry or permanent failure          | Explain the issue in plain language; distinguish automatic retry from required user action |
| Camera or library permission denied | Explain the needed permission with a recoverable route; preserve existing work             |
| Quota reached                       | Explain storage usage and available actions using server-provided policy                   |
| Unknown capture time                | Label the time as unknown or user-supplied; do not substitute upload time                  |
| Account or business switch          | Make the current context clear; apply the secure local-data and queued-work policy         |
| Expired or revoked report           | Show a concise unavailable state that does not disclose private project information        |
| Destructive action                  | Clearly describe its effect and recoverability before execution                            |

Exact interaction patterns and copy are deferred to the implementing phase. The table is a design requirement, not a claim that these states exist today.

## Photos and reports

The camera workflow should keep project identity and before/progress/after category clear. Photograph order, captions, capture-time provenance, and offline status must be understandable without hiding important information in menus. A before-and-after comparison must identify each side accessibly and remain usable without dragging a slider.

Report composition must make the selected content explicit. Private notes, customer contact fields, and unselected images are excluded by default. Customer-facing reports should emphasize the contractor's branding and work evidence, use readable layouts on phones, and require no recipient account. Expiration and revocation must not be obscured by the sharing interface.

## Phase 1 deliverables and review

Phase 1 will establish the visual identity, final token values, reusable native and web primitives, application shell, and approved navigation. Compare candidate directions using realistic contractor examples and all important states; do not judge only an ideal populated screen.

Verify the shell at narrow and wide web widths and on representative iOS/Android devices or simulators. Check keyboard focus, screen-reader labels and reading order, text scaling, contrast, touch target size, reduced motion, safe areas, and visible feedback. Record which checks were actually performed and any unavailable device coverage.

Phase 1 design approval does not authorize later product features. Its detailed acceptance criteria and verification steps are in [ROADMAP.md](ROADMAP.md).
