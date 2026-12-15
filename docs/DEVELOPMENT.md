# Development checkpoint

Phase 1F implements session-only camera simulation, capture review, gallery management, an immersive photo viewer, and saved before-and-after comparisons. It also refines Phase 1E sorting, project actions, workspace tabs, and job forms. Phase 1F.1 refines Capture, review, gallery selection, and comparisons. Phase 1F.2 is approved. Phase 1G implements session-only Customers and Business Profile. Phase 1H polishes the approved screens and is the final Phase 1 review gate. See the [roadmap](ROADMAP.md), [architecture](ARCHITECTURE.md), and [design standard](DESIGN.md).

- [Capture route](../apps/mobile/src/app/capture.tsx) accepts project and category context. The [workspace provider](../apps/mobile/src/workday/store.tsx) owns the capture session and shares saved photos, activity, and comparisons with Workday.
- [Project workspace](../apps/mobile/src/app/project-preview/%5Bid%5D.tsx) hosts the [gallery](../apps/mobile/src/workday/gallery.tsx). The [project media route](../apps/mobile/src/app/project-media/%5Bid%5D.tsx) opens the viewer and comparison.
- [Photo rules](../apps/mobile/src/workday/photo-data.ts) and [tests](../apps/mobile/src/workday/photo-data.test.ts) cover capture context, session edits, idempotent save, counts, activity, deletion, and comparison integrity.

Open `/dev/workday` in Expo development and choose **Open 84-photo demo** to load the isolated review fixture. It spans seven dates and includes a matched synthetic shed comparison. App reload resets mock changes. Only bundled sample images are available. Expo web is the current visual verification surface for 320px, 390px, and 430px widths in both themes. Native gestures and keyboard layout, screen-reader behavior, and device text scaling still need verification. See the [verification notes](VERIFICATION.md) for foundation coverage.

## Phase 1G review

- Review Customers, customer details, linked projects, and customer-preselected New Job at `/customers`.
- Review the Business profile editor, sample logo picker, personal account details, and appearance controls at `/profile`.
- Archived customers retain existing project links. The current job address is preserved when a customer's address changes. All records and appearance preferences reset on app reload.
- Native keyboard, screen-reader, device text scaling, and external call/email app handoff need device verification. Browser checks verify contact URL construction and intercept the email action without opening a composer.

## Phase 1 closure

The gallery toolbar opens saved comparisons. Create a comparison from that sheet or start one from selected photos. The alternate view is labeled Split. Selection counts keep room for action targets and wrap when necessary.

- Expo web is the verification surface for Phase 1H. Native gestures, system keyboard and safe areas, screen-reader navigation, and device text scaling need device verification.
- Call and email buttons delegate to device handlers. Phase 1 checks use mock contact records and test URL generation and browser email dispatch without sending anything.
- The mock workspace, personal account, business profile, sample logo choices, customer and project records, and job drafts reset on reload. Appearance preferences are also session-only.
- Capture and import use bundled demo images. The upload queue, upload status changes, report previews, and development workday states are simulations. The 84-photo and synthetic comparison fixtures remain development-only.

## Phase 2 handoff

After Phase 1H approval and separate authorization, use the [Phase 2 roadmap](ROADMAP.md#phase-2--authentication-and-business-onboarding) for authentication and business onboarding. Define how the approved profile and business fields map to authenticated business membership, branding, and secure session storage. Verify isolation, account switching, and user-specific cleanup before connecting mock views to live state. Existing sample records, demo logos, and development fixtures must stay outside user and business data. Customer and project persistence, real media capture and cloud uploads, customer-facing reports, and billing remain in their later phases.

## Local Graphify workflow

From the repository root, bootstrap the isolated CLI once. Graphify installs its interpreter independently of the bootstrap Python.

```sh
python3 -m venv .graphify-tools/bootstrap
.graphify-tools/bootstrap/bin/pip install uv
UV_TOOL_DIR="$PWD/.graphify-tools/tools" \
UV_TOOL_BIN_DIR="$PWD/.graphify-tools/bin" \
UV_CACHE_DIR="$PWD/.graphify-tools/cache" \
UV_PYTHON_INSTALL_DIR="$PWD/.graphify-tools/python" \
  .graphify-tools/bootstrap/bin/uv tool install --python 3.12 'graphifyy[sql]==0.9.130'
```

Verify the indexing scope and build or incrementally refresh after relevant changes.

```sh
.graphify-tools/tools/graphifyy/bin/python scripts/graphify-local.py --check
.graphify-tools/tools/graphifyy/bin/python scripts/graphify-local.py
.graphify-tools/bin/graphify def WorkspaceProvider
.graphify-tools/bin/graphify query "ProjectWorkspace Capture" --depth 1 --budget 450
```

Use `--force` on the refresh script if Graphify rejects an intentional reduction after files or exclusions change. The deterministic index covers supported source, tests, SQL, configurations, and Markdown structure without a semantic API. Read Supabase's TOML configuration and CSS declarations directly. For test discovery, use a scoped `query` on the symbol or test filename and check the assertions in source.

Follow `.graphifyignore` when adding private or generated paths. Keep `graphify-out/` local and use the underlying files to verify any result. See the [official Graphify repository](https://github.com/Graphify-Labs/graphify).
