# Database checks

Run `pnpm db:start` then `pnpm db:test` with a running Docker-compatible engine. The Phase 0 pgTAP smoke test verifies the empty application schema, not tenant isolation. It is also wired into CI, where Docker is available. Local execution may be unverified when Docker is missing; consult `docs/VERIFICATION.md`.

Phase 2 must add users from two businesses, an anonymous identity, owners, future member roles, revoked membership, forged associations, direct SQL/PostgREST attempts, and bootstrap/ownership-transfer cases. Exercise SELECT/INSERT/UPDATE/DELETE using the actual request roles and JWT claims, not only a service-role connection. Pair positive tests with denial tests, and verify composite foreign keys even when bypassing RLS. Do not claim RLS coverage from this foundation smoke test.
