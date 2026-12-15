# Design direction and Phase 1 brief

## Status

Phase 1A establishes the approved **Modern Industrial** design foundation. Charcoal surfaces, clear type, and restrained borders support a practical professional interface for field work. The temporary Expo preview demonstrates tokens and appearance modes. Production navigation and screens belong to later approved scope.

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

## Primary navigation

| Destination           | Purpose                                                                          |
| --------------------- | -------------------------------------------------------------------------------- |
| Home                  | Give the contractor a concise view of work requiring attention and relevant jobs |
| Projects              | Find jobs and open their documentation                                           |
| Central camera action | Start capture with clear project and category context                            |
| Customers             | Find customers and their job history                                             |
| Profile               | Business identity, account settings, and later subscription controls             |

Capture opens a full-screen route over the current destination. Dismissing it restores the originating destination. The placeholder shows Before, Progress, and After selection. Project context, capture permissions, and media features belong to later phases. Desktop web may adapt layout while retaining recognizable labels and information architecture.

## Shared tokens and separate UI

Use `packages/design-tokens` for a small set of portable token values and semantic names. Keep native and web UI implementations in their respective applications unless shared UI demonstrably improves maintenance and accessibility.

The palette and semantic light/dark roles live in the shared TypeScript package. Blue is the interaction color. Safety amber marks attention and pending status. Success, warning, and error use text labels and accessible foreground/surface pairs in both themes. Light secondary text and dark interaction blue use adjusted shades for contrast. Target at least 4.5:1 for ordinary text and 3:1 for focus indicators and control boundaries.

Inter is bundled locally at weights 400, 500, 600, and 700 under the SIL Open Font License. Expo uses native system type while assets load or if loading fails. Next.js self-hosts the same files with a platform fallback. Body and label sizes are 16 and 14, with 20 and 28 for headings. Keep font scaling enabled.

Spacing uses 4, 8, 12, 16, 24, and 32. Screen padding is 16, touch targets are at least 48, and primary controls are at least 52 high. Button and card radii are 8 and 12. Prefer flat surfaces and reserve the subtle raised elevation for callouts that need separation. Avoid gradients and decorative movement.

Expo defaults to System and observes OS changes. Light and Dark override the preview and update the status bar. The preview preference lasts for the current session. Web exposes the shared tokens as CSS variables and follows the system preference.

Run `pnpm dev:mobile` to open [Home](http://localhost:8082/). Use the development-only [design preview](http://localhost:8082/dev/design) to set appearance, then choose **Open app shell** to inspect that theme. The [component showcase](http://localhost:8082/dev/components) remains available in development.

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

## Permanent UI acceptance standard

Apply this standard to every JobSnap UI change, including public landing pages and reports. Use Linear as a reference for hierarchy and density, Apple Photos for photo-first interactions, Milwaukee ONE-KEY for field practicality, and Stripe for restraint. Use these as quality references and keep JobSnap's own identity, layouts, and assets.

- Give every visible element a job. Favor aligned rows and dividers. Use cards sparingly and never nest them. Avoid oversized greetings, stats, generic dashboard layouts, redundant headings and helper text, decorative icons and illustrations, generic marketing copy, and empty space that pushes relevant work off screen.
- Use the approved tokens and Inter consistently. Keep corners, borders, and elevation restrained. Avoid decorative gradients, glow, glass, excessive pills or badges, arbitrary accents, icon backgrounds, and unnecessary movement. Use blue for primary actions and amber for attention or pending work. Give photographs enough room to communicate evidence.
- Design for small screens, bright light, work gloves, and one-handed use where practical. Keep touch targets at least 48 logical pixels. Let content grow with text scaling and wrap. Use clear labels, focus indicators, screen reader roles and states, sensible reading order, and WCAG 2.2 AA contrast. Communicate feedback with text and respect reduced motion when adding optional motion.
- Give loading, empty, disabled, error, and offline states an honest next step when one exists. Keep pending, queued, and completed work distinct. Check that primary and secondary actions are easy to tell apart and that keyboard and screen reader users can operate dialogs and forms.
- Review the rendered UI in both themes at typical and narrow mobile widths where supported. Exercise primary interactions, error and loading states, keyboard focus and dismissal, and text wrapping. Review density, alignment, hierarchy, and whether the interface feels practical for field work. Revise any screen that resembles a generic template. Record evidence and limitations. Automated checks alone do not satisfy visual review.

Phase 1B mobile components live in `apps/mobile/src/ui` and consume the Phase 1A theme. The Expo showcase uses sample data, local state, and simulated uploads. Confirmation uses native alerts on devices and a browser dialog with modal focus behavior on web. Lucide supplies a consistent 24-point, 2-stroke icon set and uses Expo-compatible React Native SVG for rendering.

### Component refinement

Use one-point boundaries for ordinary outlined buttons and fields. Reserve a stronger blue boundary for focus, keep invalid fields visibly labeled, and distinguish disabled and read-only fields by surface and text. Segmented controls share a neutral track, use a tinted selection, and keep individual unselected segments free of outlines. Retain 48-point touch targets and allow labels to wrap.

Use Inter Medium for mobile control labels, regular for helper text, metadata and routine statuses, and semibold or bold for headings. Routine feedback uses compact text with a purposeful icon when it aids recognition. Use restrained containers for warnings that need explanation and keep errors explicit and visually distinct. Prefer inline status labels in lists, with subtle separators and no extra row containers.

## Daily workspace

Home keeps the JobSnap wordmark, notifications, and profile action compact above the scroll area. The workday date, derived counts, and New job appear first. A conditional upload row precedes a single photo-led featured project, compact active rows, up to two upcoming jobs, and recent activity. Use local date boundaries and allow project text to wrap. The primary tab bar remains anchored during scroll.

The `apps/mobile/src/workday` module owns typed sample records and derived summaries. Form submissions and upload simulation actions mutate session memory. The project preview and Capture resolve the fixture ID from their route parameters. The global Capture button still opens without project context. The development-only [workday state selector](http://localhost:8082/dev/workday) exercises populated, empty, loading, error, and offline appearances. The profile avatar uses fictional initials. Upload progress is manually driven for review. Sample records reset when the app reloads.

Bundled photography is resized and recompressed. Photos illustrate fictional JobSnap records and do not depict the fixture addresses.

| Asset          | Source and license                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deck.jpg`     | Opwdecks, [Cedar deck stain](https://commons.wikimedia.org/wiki/File:Cedar_deck_stain.jpg), public domain dedication.                                                                                                                                                     |
| `gate.jpg`     | Image © Acabashi, [Garden fence and gate at Nuthurst](https://commons.wikimedia.org/wiki/File:Garden_fence_and_gate_at_Nuthurst,_West_Sussex,_England.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The optimized copy retains the same license. |
| `cabinets.jpg` | [Kitchen renovation project cabinets finished](https://commons.wikimedia.org/wiki/File:Kitchen_renovation_project_cabinets_finished_microwave_installed_new_floor_painted_walls_and_ceiling.JPG), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).              |

## Projects and project workspace

Phase 1E keeps Workday's approved hierarchy and uses a 2.2:1 featured crop, inline pending-upload feedback, square thumbnails, schedule-aware links, and grouped activity. The Projects directory defaults to Active and sorts Scheduled chronologically until an explicit sort is chosen. Search covers project, customer, address, and reference. Returning from a project keeps the mounted directory's search and sort.

Project name is the only required field for an immediate job. Scheduling uses local date and time controls. Web uses the platform browser picker, while mobile uses accessible day and 15-minute adjustments. Customer selection leaves the address alone. The explicit reuse action applies a known customer address. Unsaved project forms are preserved in session memory across dismissal. Saving opens the new project or returns to the edited workspace.

The workspace puts photos and Capture ahead of administration. Overview, Photos, and Timeline share the same project record. Photo category counts come from real fixture records, and only corresponding photos appear in timelines. This phase reuses the three previously credited assets. The report entry point shows fixture status and describes the preview's limits. Notes and status changes write to the same activity list used by Workday. Archive remembers the previous status, and restoring retains the schedule and existing records. Project deletion is deferred.

## Camera and visual documentation

Phase 1F.1 uses a dominant viewfinder with a single bottom camera tray. The latest capture thumbnail and count share one entry point to review. Switching projects or closing Capture requires saving or discarding pending photos. Phase 1F.2 keeps the camera itself dark in both themes. Review and gallery chrome follow the active theme. Photo stages use a neutral dark background.

The review stage stays the same size as users swipe between landscape and portrait captures. The active thumbnail has a colored frame. Selecting multiple captures adds separate checkmarks and replaces the caption action with the selection count. The preview fills the space above the grouped editing controls. Caption, category and Save stay in the bottom safe area. Category scope names the current photo or selected count, and deletion confirms the affected photos. The caption opens into a single-line editor. Review and gallery share the selection indicator, and gallery actions stay in the same toolbar when selection begins.

The gallery keeps three thumbnail columns, local capture-date groups, and per-date counts. Capture and comparison creation have labeled actions above populated grids. Saved comparisons use larger paired previews. Selection actions have accessible names and apply to the filtered collection.

The comparison slider clips two uncropped, contained images against one shared canvas. Matching image ratios fill the canvas. Mixed ratios retain some matte so both originals stay visible. Split displays both photos at a shared rendered height and lets their widths follow their proportions. The full-screen preview uses dark chrome and keeps direct drag and button alternatives. The development-only shed pair shows the same synthetic scene before and after restoration. Other demo photos may show different jobs. The portrait deck sample is a crop of the same credited cedar deck photo and does not depict a different stage of work.

## Customers and Business Profile

The customer directory uses compact rows with name, optional company, and project count. It defaults to active customers in ascending alphabetical order. An archived view provides search, sorting, and restore. Customer details group contact information and linked project statuses. New Job from customer details preselects the customer while address reuse remains explicit.

Contact editors use labeled fields and keep Save visible below the scrolling form. Leaving a dirty editor prompts the user to keep editing or discard the changes. Business Profile uses local sample marks for logo selection, replacement, and removal. The Profile landing screen keeps business details, read-only personal account information, and the existing appearance control close to hand.

Phase 1H adds compact initials marks to customer rows and shares identity and contact layouts across customer and business details. Dedicated customer and business editors hide the tab bar and retain labeled fields and the bottom Save action. Archived details offer Restore directly, and Archive is in Customer actions. The gallery toolbar opens saved comparisons and provides one general creation action in the comparison sheet. Compare selected photos remains available for a preselected pair.
