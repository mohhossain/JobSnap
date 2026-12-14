# Migrations

There are no application migrations in Phase 0. Review `docs/DATABASE.md` before Phase 2.

Future changes use timestamped, immutable SQL migrations created with `pnpm exec supabase migration new <description>`. Add constraints, grants, RLS, and negative pgTAP tests together. Rebuild an isolated local database and test both clean install and upgrade paths. Never edit an already-applied migration, use a remote `db push` as a shortcut, or modify production without explicit authorization. See the documented expand/contract and recovery strategy.
