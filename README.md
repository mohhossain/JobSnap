# JobSnap

Independent mobile-first contractor documentation SaaS for **Omnas Labs LLC**. JobSnap is a working name. This repository contains **Phase 0 only**: technical foundations and architecture, with neutral verification screens. It is not a working SaaS or a production-ready release. Phase 1 has not started.

JobSnap is independently developed by a solo founder and has no affiliation with Finnity. The [GitHub repository](https://github.com/mohhossain/JobSnap) uses `main` as its default branch.

## Start here

- [Implementation and verification report](docs/VERIFICATION.md)
- [Product and scope](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md) and [decisions](docs/DECISIONS.md)
- [Proposed database](docs/DATABASE.md), [security](docs/SECURITY.md), and [storage/offline architecture](docs/STORAGE.md)
- [Design principles](docs/DESIGN.md) and [phase acceptance gates](docs/ROADMAP.md)
- [Engineering instructions](AGENTS.md)

## Required tools

Use Node **24.24.0** (`.nvmrc`) and pnpm **10.34.10** (`packageManager`). A different major Node release is intentionally rejected by `engine-strict`. Git is required. Docker Desktop, Podman, or another Docker-compatible engine is required only for the local Supabase stack. A native iOS run needs full Xcode plus an installed simulator; Android needs Android Studio/SDK, a suitable JDK, and an emulator or device. Native build compatibility is governed by the selected Expo SDK. Expo Go must support that SDK; otherwise use a matching development build in a later phase.

The setup machine originally had Node 26.8.1 and 20.7.0, but no pnpm, Docker, or full Xcode simulator. Android SDK directories are present, but `adb` and `emulator` were not on PATH and native execution was not tested. Validation used an isolated Node/pnpm install under `/private/tmp/jobsnap-toolchain`; that temporary directory is not a repository dependency or a durable installation.

## Install and run

With nvm already installed:

```sh
cd /Users/mohammadhossain/Desktop/jobsnap
nvm install
nvm use
npm install --global pnpm@10.34.10
pnpm install --frozen-lockfile
```

Remote Supabase is the default development backend (`https://divgcwkbqpxxlsoyejov.supabase.co`). For a fresh checkout, copy the templates and set the Supabase URL and publishable key together in each app’s `.env.local`. The Phase 0 starters validate this configuration without making database requests. No secret key is needed.

```sh
cp -n apps/web/.env.example apps/web/.env.local
cp -n apps/mobile/.env.example apps/mobile/.env.local
```

Run each app in a separate terminal, or use `pnpm dev` to run both:

```sh
pnpm dev:web
# http://127.0.0.1:3000
```

```sh
pnpm dev:mobile
# Expo Metro on localhost:8082; press i/a when a simulator/emulator is available.
```

For the mobile browser verification view:

```sh
pnpm --filter @jobsnap/mobile web
```

The default dev servers bind locally. To test a physical phone on the same trusted network, stop the localhost server and run `pnpm --filter @jobsnap/mobile exec expo start --lan --port 8082`. Future API access from a device also needs a reachable LAN API/Supabase address; `localhost` on a phone means the phone. Configure explicit local/LAN HTTP endpoints only in development. Do not expose the local Supabase stack to the public internet.

## Validation and builds

```sh
pnpm check                 # formatting, lint, types, tests, config/template validation
pnpm mobile:check          # Expo package compatibility
pnpm mobile:doctor         # official Expo project checks (network access)
pnpm build                 # Next production build + Expo iOS/Android/web export
pnpm audit:dependencies    # fails on high/critical advisories; review all reported levels
pnpm start:web             # serve a completed Next build on localhost:3000
```

Additional commands: `pnpm format`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:watch`, `pnpm config:check`, `pnpm build:web`, and `pnpm build:mobile`. Root `typecheck` includes Next route type generation. Source packages require no separate build. The workspace uses exact direct versions, SDK-compatible Expo ranges, a committed lockfile, and strict peer checks.

`build:mobile` exports JavaScript/Hermes bundles and assets to `apps/mobile/dist`; it does **not** produce a signed IPA/APK/AAB or prove device execution. The web uses the supported Webpack builder because Turbopack's CSS worker could not bind its local IPC port in the setup environment. No check suppresses TypeScript or ESLint errors. Third-party declaration checking is skipped consistently with framework defaults, while all project source is strict.

## Optional local Supabase

Start a Docker-compatible engine first, then:

```sh
pnpm db:start
pnpm db:status
pnpm db:test
pnpm db:stop
```

The project ID is `jobsnap-local`. Default local ports are API `54321`, PostgreSQL `54322`, Studio `54323`, and captured email `54324`; the shadow DB uses `54320`. Inspect `supabase/config.toml` before changing them. Auth email confirmation is enabled and uses the local mail viewer. Redirect routes and native callbacks will be implemented and explicitly allowlisted in Phase 2.

No application SQL migrations or tenant policies exist yet. `seed.sql` is empty, and pgTAP currently checks only the empty public schema. Automatic exposure of new public tables is disabled. Supabase Storage, Realtime, edge runtime, and analytics are disabled; R2 will supply binary storage in Phase 4. Do not use local defaults as production configuration. `db:status` may display local credentials: do not paste its output into logs or reports.

Use the pinned Supabase v2 maintenance CLI for this TOML configuration. The apps use the remote development URL directly. Do not link the CLI, run migrations, provision buckets, or deploy as part of Phase 0. CI's database job uses an isolated runner-local stack and no hosted credentials.

## Environment and security boundaries

Public config variables use `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*`. Only a Supabase publishable/legacy anon key belongs there. Supabase secret/service-role keys and R2 credentials belong only in `apps/web/.env.local` or future server secret management. No R2 credential belongs on a client. Partial integration groups, malformed keys, and inappropriate endpoint protocols fail with redacted errors. Public variables are embedded at build time, so rebuild after changes.

The Supabase and AWS SDKs are installed, but service clients are intentionally not initialized. No upload URL, Auth session, customer record, subscription, or public report is created. Authentication/RLS, rate limiting, secure native session persistence, upload verification, quotas, and reporting controls are documented acceptance requirements for their phases, not claims of implemented protection.

GitHub Actions validates the foundation and never deploys. Dependency updates are reviewed with Expo/React/React Native treated as a compatibility group. [VERIFICATION.md](docs/VERIFICATION.md) lists the remaining audit findings and environmental gaps. Nothing was committed or pushed automatically.

## Next phase

After reviewing the foundation, explicitly authorize Phase 1 to choose visual identity, navigation, accessible components, and screen states. Product data features begin only in their later approved phases.
