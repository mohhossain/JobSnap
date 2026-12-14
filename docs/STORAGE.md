# Storage and offline upload design

Status: **proposed for Phase 4; no bucket, credentials, upload engine, background worker, or production storage integration is provisioned in Phase 0.** Reports/PDFs and subscriptions add their integrations in Phases 5 and 6. This document defines the invariants those implementations must preserve.

## Object layout and ownership

Use separate private buckets and credentials per environment. Disable public bucket access and public custom-domain routes. PostgreSQL stores metadata and immutable object keys, never image binaries or permanent public URLs. Servers use AWS SDK v3 against the configured R2 S3-compatible endpoint; native/browser bundles receive only scoped short-lived URLs.

```text
businesses/{businessId}/
  staging/{reservationId}/{attemptId}
  branding/{objectId}.jpg
  projects/{projectId}/
    photos/{photoId}/{objectId}.jpg
    thumbnails/{photoId}/{objectId}.jpg
    reports/{reportId}/{objectId}.pdf
```

This refines the brief's proposed paths by adding immutable object IDs and a staging prefix. A new photo rendition, logo, or report artifact always gets a new canonical object key; it never overwrites an existing referenced asset. The server generates all identifiers/keys and validates their relationship to the authenticated business/project. Keys contain no customer names, addresses, email, original filenames, or tokens. A prefix is useful for organization and cleanup; it is not an authorization policy.

Only server workers can write canonical retained keys. Client uploads receive PUT authorization for one staging key. Client-supplied keys are rejected. Canonical GET signing checks verified object metadata and current tenant membership; listing an entire bucket is not an application operation.

## Optimization and metadata policy

- Normalize project photos to JPEG in the initial pipeline, preserving orientation visually. Start with an approximately 2048-pixel longest-side maximum and a 300–800 KB typical size target; these are quality targets, not guaranteed sizes or rigid quota limits. Validate actual results against configurable hard limits.
- Generate a small separate thumbnail (initial target roughly 320–480 pixels on the longest side) and validate it independently. Generate thumbnails from verified decoded content, not an untrusted thumbnail uploaded by a client. The processing pipeline must bound dimensions, pixel count, decoded memory, CPU, and output bytes.
- Gallery formats such as HEIC must be decoded/normalized on supported devices before submission; unsupported formats produce a clear error. Accept only the formats explicitly supported by the server verifier. SVG, executable content, arbitrary documents, and client-uploaded PDFs are not photo inputs. Branding may use a separately approved PNG/JPEG path if transparency is required.
- Strip all EXIF, GPS, device serial/maker metadata, embedded previews, and arbitrary comments from uploads and generated thumbnails. Apply orientation before stripping. The server re-encodes verified images to enforce this policy even if a malicious client skips compression. PDFs contain only selected report information and no hidden source-image metadata.
- Store capture time separately with a provenance field: device camera timestamp, imported EXIF timestamp, explicit user correction, or unknown. Preserve an original time-zone offset when available; an EXIF local time without a trustworthy zone must not be silently interpreted as UTC. Keep the raw time/offset in bounded structured metadata only if needed to represent ambiguity; prefer null UTC time plus an explicit “time unknown” display when conversion is unreliable.
- Store server `uploaded_at` separately. Device/import times are user-controlled evidence, not verified proof of when work occurred. If a user corrects capture time, preserve that provenance and include only the corrected selected value in future reports.
- Location is not collected from EXIF by default. An optional future explicit location feature needs consent, a separate field/access policy, and explicit report selection. Project address is user-entered business content and does not justify retaining hidden GPS data.
- Original full-resolution image preservation is deferred. Local compressed captures are retained until confirmed upload or explicit user cleanup; gallery originals remain in the user's gallery. Do not advertise archival or forensic authenticity guarantees for compressed images.

## Authorized upload protocol

The exact route names may change; the following transaction boundaries must not.

1. **Prepare on device.** Copy the capture/import into a persistent, private app directory, normalize orientation/format, remove sensitive metadata, compute intended byte size/checksum, and durably enqueue it before showing it as queued. Do not rely on a temporary camera URI surviving process termination.
2. **Request reservation.** Send authenticated user context, business/project ID, purpose, declared content type and bytes, and an idempotency key. The server validates the request, current membership, live project/business, configured limits, and operation ownership. It rejects client attempts to supply arbitrary object keys or server-owned fields.
3. **Reserve in PostgreSQL.** In one transaction, lock the business usage row, read effective entitlements, verify `used_bytes + reserved_bytes + requested_reservation <= storage_limit_bytes`, create/reuse the reservation, and increment reserved bytes exactly once. Reserve a bounded allowance for the canonical image, thumbnail, or generated artifact, not merely the client's optimistic target size. The request fingerprint must match an existing idempotency key.
4. **Sign staging PUT.** Issue a short-lived URL (initial target five minutes, configurable) for a fresh attempt staging key with expected media-type headers. Record the maximum issued URL expiry before returning it. Sign only after authorization and reservation commit. Refreshing a URL rechecks authorization/reservation state; it cannot extend a cancelled reservation or issue a canonical-key PUT.
5. **Upload bytes.** The app PUTs the persistent file directly to R2 using the required headers. The signed URL is used immediately and is never logged or stored as durable queue data. Interrupted transfers retry through the operation state machine, not by creating unrelated photos.
6. **Request completion.** A completion request supplies the reservation ID, never proof of verification. The server rechecks the actor/business/project and atomically claims a verification lease. Duplicate completions return the same state/result; only one verifier owns the lease at a time.
7. **Verify and normalize.** Read R2 metadata for an initial size check, then fetch bytes with a strict stream/read cap. Verify actual length, magic bytes, supported decoded format, pixel dimensions, checksum, and decoding limits; enforce metadata stripping through server re-encoding. Do not trust HEAD content-type or an ETag as a cryptographic content digest. Generate the thumbnail and compute canonical checksums/sizes.
8. **Write immutable canonical objects.** Upload the actual verified/re-encoded buffers to fresh server-only canonical keys. Never perform an unchecked HEAD-then-copy from a mutable staging key: a still-valid client URL could replace it between verification and copying. Recheck stored final sizes/checksums as supported by the selected SDK/API and verify the exact accepted artifacts.
9. **Commit ready state.** In a transaction, recheck live ancestors/authorization and lease, verify actual retained bytes fit the reserved allowance (or atomically reserve the additional amount if policy allows), insert/finalize object/photo metadata, subtract reserved bytes, and add verified used bytes once. Only then is the photo `ready` and downloadable. The database commit is the app's success boundary.
10. **Clean staging and acknowledge.** Delete staging attempts after their URLs and possible in-flight writes are no longer usable. Return the canonical photo/result ID. The client marks the durable queue completed and releases its local working file according to cache policy only after it has confirmed this result.

The database and R2 cannot commit atomically. Canonical writes made before a failed database commit become unreachable orphans handled by reconciliation; a successful database commit is recovered by status lookup after a lost response. A canonical object is never declared verified before the successful R2 write. Workers use leases, stable operation identifiers, and retry-safe steps; they do not treat a timeout as proof that an operation failed.

Suggested state transitions are `reserved → uploading → verifying → completed`, with `cancelled`, `rejected`, or `expired` terminal outcomes. A transient verification failure can release/expire its lease for retry without freeing the reservation prematurely. A terminal state is not reusable by a new attempt. The server rejects all illegal transitions and records a sanitized reason.

## Quota accounting and concurrency

The proposal in [DATABASE.md](DATABASE.md#subscription-entitlement-and-storage-records) stores counters per business and treats them as server-maintained derived data.

- Count retained photos, thumbnails, logos, PDFs, and referenced old report assets. Count a shared physical object once even when selected by multiple reports. Continue counting objects marked `deleting` until R2 confirms their removal.
- All reservation, completion, cancellation, and deletion-accounting updates lock the same usage row and are idempotent. This prevents two devices from both using the last available quota. Never perform a free-space read and a later independent increment.
- Keep reserved capacity until completion or safe terminal cleanup. A URL that expired moments ago may have an in-flight request; wait a bounded upload grace period, verify/delete staging, and reconcile before releasing the reservation. Record every attempt and its latest expiry. Late writes are never made public and must be swept again.
- A verified object cannot exceed its reservation allowance without another atomic quota check. Failure to gain extra space rejects the result and cleans the uploaded objects; it must not silently overdraw the account.
- If a plan is downgraded below existing usage, retain readable existing data, block new storage growth, and offer deletion/upgrade. Do not delete customer documentation automatically to meet a smaller plan.
- A reconciliation worker recomputes used bytes from retained canonical objects and pending reservations, compares them with R2 inventory/metadata, and alerts on drift. Repair is deliberate and audited; do not routinely overwrite counters while uploads are committing.
- Logical quota enforcement does **not** guarantee a hard byte ceiling at R2 ingress. A direct presigned PUT with a claimed content type is not a complete content/size validation mechanism. An abusive client may write oversized staging data before verification removes it; staging/canonical overlap also consumes temporary physical space. Use signed exact length/checksum constraints only after testing R2 and mobile/browser support, plus bounded URL issuance, per-actor reservation limits, verification caps, cleanup, and storage-cost alerts. If a strict pre-ingress size ceiling is required, replace direct PUT with a size-limiting streaming gateway in a separately reviewed design. Do not pretend an unsupported S3 POST policy solves it.

R2's [presigned URL documentation](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) describes these URLs as bearer access and documents supported operations. Headers constrain the request contract; they do not establish that the payload is a valid image. The implementation must test the selected AWS SDK's signing/checksum behavior against R2 rather than assume complete AWS S3 parity.

## Download and report access

For authenticated in-app media, authorize membership, active business/project, ready photo, and the exact stored object before issuing a short-lived GET URL (initial target 60 seconds, configurable). Sign the exact key retrieved from the database. Never concatenate a client key into a signer. Return safe content-type/disposition headers, avoid cross-user cache leakage, and apply `nosniff` on application responses.

GET URLs remain bearer credentials until expiry; application logout or database revocation cannot individually revoke an already issued R2 URL. Bound this exposure through short expiry and cancellation/cleanup semantics. Never cache these URLs as permanent database values or place them in analytics. Client caches are scoped to user, business, object ID, and content version.

Public report images/PDFs use the server proxy described in [SECURITY.md](SECURITY.md#public-report-capabilities), checking the report token and selected frozen asset on every request. They do not reveal a direct R2 URL that would outlive report-link revocation. Downloaded bytes and requests already in flight cannot be recalled. PDF generation only receives the frozen snapshot and selected verified media; it cannot fetch arbitrary user URLs or internal services.

Browser direct uploads require a narrow R2 CORS allowlist for exact application origins and only required methods/headers. CORS is a browser rule, not authentication; it does not prevent misuse by native or non-browser clients. Configure development origins separately. Cloudflare's [CORS guidance](https://developers.cloudflare.com/r2/buckets/cors/) documents the allowed-header requirements; test preflight, expiry, and exposed headers against actual browser clients.

## Persistent offline queue

Use a durable local database with app-private persistent files. A queue record contains:

- Queue/schema version, operation UUID/idempotency key, immutable Auth user ID, business ID, project ID, and local session-generation marker.
- Persistent file location, prepared file checksum/size, category/caption/capture-time provenance, and creation time.
- State (`queued`, `preparing`, `waiting_for_auth`, `waiting_for_network`, `uploading`, `verifying`, `completed`, `needs_attention`, `cancelled`), attempt count, next retry time, last safe error code, and optional server reservation/result IDs.

Never persist raw access tokens or signed URLs in the queue. Resolve the current secure session just before each authenticated operation. The queue's identity/business/project are immutable; switching the active business cannot retag queued work. Every worker iteration compares the current authenticated user and tenant context with the record, then the server independently checks current membership and project state. A different account cannot resume or complete the operation even on the same phone.

Use a small bounded concurrency pool, exponential backoff with full jitter and a configurable ceiling, honor `Retry-After`, and pause offline. Network/5xx errors retry; 401 refreshes or pauses authentication; 403/member removal and 404/deleted project require attention; quota/entitlement failures pause for user action; invalid media is terminal until explicitly replaced. Expired URLs trigger reauthorization and URL renewal for the existing reservation, not duplicate photo creation. Avoid unlimited retries of a permanent failure.

Persist transitions before/after network steps and recover incomplete work at startup. A lost completion response triggers a status lookup using the same operation key. A missing local file is a visible recoverable error, never silently “uploaded.” Retain unsynced content across crashes and session expiry. A new capture's local operation ID can exist before the server creates its photo ID; stable idempotency provides the mapping.

Use OS file protection for the app directory and evaluate encrypted local database/file storage when implementing the queue; do not describe a sandbox directory as encryption. Exclude sensitive working media from unencrypted backups where the platform supports it. SecureStore is for small secrets, not image bytes.

On user-initiated logout/account switch, warn clearly if queued captures will be removed, then cancel in-flight jobs, advance the session-generation marker, clear tokens, delete account-scoped queue files/database records and downloaded cache, and only then activate the new account. Gallery originals remain untouched. A forced token expiry pauses and retains local work for the same account instead of deleting it. If product design later offers preserving drafts across explicit signout, it must add per-account encryption/key lifecycle and explicit user consent before altering this default cleanup policy.

An already issued staging URL can still finish after logout or member removal. Treat any such result as unverified: the new identity cannot finalize it, normal finalization rechecks membership, and cleanup removes it when safe. Cancellation does not imply instantaneous revocation of a bearer URL.

Expo/background execution is platform constrained. Begin with reliable foreground/resume processing and document that progress may pause when the OS suspends the app. Do not promise guaranteed background uploads until tested on physical iOS/Android devices under suspension, termination, low battery, and poor network conditions.

## Deletion and reconciliation

1. In a database transaction tombstone the requested resource, revoke affected report links, block new reservations and downloads, cancel pending work, and persist an outbox job containing all necessary cleanup identities. Resolve report-pinned assets explicitly.
2. Workers delete canonical and staging objects idempotently using stored keys. A missing object counts as already deleted; permission/network errors remain retryable failures with alerts. Do not mark usage reclaimed or delete the only object-key record until deletion is confirmed.
3. Wait for outstanding staging URL lifetimes and in-flight grace before declaring cleanup complete; run another sweep to catch late writes. Deleted project tombstones block stale offline completions permanently within the supported retry horizon.
4. After physical deletion, atomically mark object metadata deleted and decrement usage once. Remove child metadata in FK order only after required retention/deletion evidence is recorded. Finish business deletion last.

Run an abandoned-reservation sweeper and orphan-object reconciliation with conservative age thresholds to avoid racing active operations. Match both business and operation IDs; never delete all keys under a prefix merely because a transient database query returned no rows. Use a dry-run inventory/report for broad orphan repair, bounded batches, retry limits with alerts, and an audit trail. An R2 lifecycle rule on staging may be a later defense in depth, but it must not remove active uploads or replace application accounting. Completed photos/reports do not have an automatic expiry rule.

Retention targets and backup-restoration requirements are in [DATABASE.md](DATABASE.md#ownership-deletion-and-retention). Operation cleanup schedules, grace intervals, maximum upload runtime, and alert thresholds must be chosen and exercised before Phase 4 launch. No claims of completed deletion are made while durable cleanup jobs remain unresolved.

## Verification gates

Phase 4 acceptance requires physical-device and real/private test-bucket checks for capture/import, normalization/EXIF stripping, orientation and color quality, thumbnail generation, oversized and malformed payload rejection, quota races, idempotent replay, app termination recovery, expired signed URLs, account switching, deleted projects, and orphan cleanup. Test browser preflight separately from native uploads. Use isolated non-production credentials with no real customer data.

Phase 5 adds snapshot immutability, report-pinned photos/logos, public-token expiry/revocation on all media routes, sanitized PDF generation, and PDF storage accounting. Phase 6 adds verified entitlement changes and downgrade/renewal races. Phase 0 does not claim these gates have passed.
