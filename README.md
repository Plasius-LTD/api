# @plasius/api

[![npm version](https://img.shields.io/npm/v/@plasius/api.svg)](https://www.npmjs.com/package/@plasius/api)
[![Build Status](https://img.shields.io/github/actions/workflow/status/Plasius-LTD/api/ci.yml?branch=main&label=build&style=flat)](https://github.com/Plasius-LTD/api/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/codecov/c/github/Plasius-LTD/api)](https://codecov.io/gh/Plasius-LTD/api)
[![License](https://img.shields.io/github/license/Plasius-LTD/api)](./LICENSE)
[![Code of Conduct](https://img.shields.io/badge/code%20of%20conduct-yes-blue.svg)](./CODE_OF_CONDUCT.md)
[![Security Policy](https://img.shields.io/badge/security%20policy-yes-orange.svg)](./SECURITY.md)
[![Changelog](https://img.shields.io/badge/changelog-md-blue.svg)](./CHANGELOG.md)

Public generic API helper package.

## Portable bounded response reading

The optional import-free `@plasius/api/body-reader` entry supports native browser
ESM and Node CJS. Its root and earlier Node helpers keep their existing exports.

```ts
import { readBoundedJsonBody } from '@plasius/api/body-reader';

// The host owns fetch authorization, HTTP status/type checks and admission.
const dto: unknown = await readBoundedJsonBody(response.body, {
  maxBytes: 65_536,
  maxChunks: 512,
  timeoutMs: 5_000,
}, signal);
// Validate dto using the host's Schema / published DTO contract before use.
```

`readBoundedBody` returns detached bytes and allows 1..4 MiB. The JSON companion
allows 1..256 KiB, fatal UTF-8 and native JSON.parse, returning unknown data.
Both require `maxChunks` 1..16384 (including empty chunks) and `timeoutMs`
1..60000. Policies are plain own-data objects with exactly these three fields.
Null means an empty body for bytes and invalid JSON. Native streams/signals must
belong to the current realm. See the [contract](docs/design/bounded-body-reader.md)
for fixed errors, memory/producer constraints and synchronous parsing limits.

The one operation deadline includes consumption and decoding; caller abort and
failure cancel/release the reader without waiting for an uncooperative producer.
There is no fetch, retry, credential, cache or telemetry. Hosts still bound
concurrency and validate response status/content and DTO authority. Install-time
dependencies of older API helpers do not enter this optional runtime graph.

`npm run build` compiles the same leaf into both export branches and generates
the native ESM marker; do not edit `dist`. Full coverage includes independent
packed ESM/CJS/types consumers and older subpaths. A separately installed
`fixtures/leased-jobs/body-browser.mjs` checks the actual packed ESM with a native
Chromium browser under restrictive CSP; set `CHROMIUM` to an existing executable.
Its temporary loopback fixture is closed afterward and is not an app server.

The linked consuming Feature2637 inherits the remote
`hearthward.family-playtest.enabled` flag, disabled until host qualification.
Disable the feature before rolling back its transport dependency. Publication
uses the existing main/production GitHub CD path and does not activate a host.

## What this package contains

- Public helper exports compiled to `dist/**`
- Reusable transport-security helper utilities
- Reusable session helper utilities compatible with `withSession` middleware
- Reusable generic parameter-validation middleware for request ingress checks
- Reusable opaque progressive-cooldown and immutable-acceptance reservation controls
- Governance/legal materials (`docs/**`, `legal/**`)

## Package Boundary (Public by Design)

- `@plasius/api` is intentionally a **generic helper package**.
- Private application handlers and business-specific backend code must remain in private consumer repositories.
- Publish safeguards now block packaging of private runtime trees (`src/**`, local settings, and generated OpenAPI artifacts).
- `npm run pack:check` also fails if public code roots (`src/**`, `tests/**`, `demo/**`) contain forbidden private/product identifiers.

## Transport Security Baseline

- Exports helper functions:
  - `applyBaselineSecurityHeaders(headers, options?)`
  - `isHttpsRequest(request)`
  - `isInsecureLocalRequest(request)`
  - `shouldEnforceHttps()`
- These helpers support strict header policy and HTTPS enforcement behavior for callers.
- `Cross-Origin-Opener-Policy` defaults to `same-origin`. OAuth routes that
  navigate a cross-origin identity-provider popup may opt into the bounded
  `same-origin-allow-popups` value without changing the remaining baseline:

```ts
applyBaselineSecurityHeaders(headers, {
  crossOriginOpenerPolicy: "same-origin-allow-popups",
});
```

- `withSecurity(options?)` accepts the same bounded option. Unsupported runtime
  values fail closed to `same-origin`.

## Session Helper Baseline

- Exports helper functions:
  - `ensureSession(request, options?)`
  - `getSessionIdFromRequest(request, cookieName?)`
  - `createSessionCookie(sessionId, options?)`
- `withSession` middleware is implemented using these helpers and keeps secure defaults (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`).

## Request Validation Baseline

- Exports helper middleware:
  - `withValidatedParam({ paramName, validate, contextKey? })`
- Consumers keep validation policy local by supplying their own validator and normalized value contract.

## Shared request limits

`withRateLimiting` uses its existing Redis backend unless you supply a
`SharedRateLimitCounter`. The explicit backend owns distributed atomic
admission. For example, after trusted auth middleware sets the invocation user:

```ts
import { withRateLimiting } from "@plasius/api/middleware";

const limitRequests = withRateLimiting({
  perUser: { limit: 60, windowMs: 60_000 },
  perApi: { limit: 120, windowMs: 60_000 },
  sharedCounter: {
    store: sharedStore, // implement SharedRateLimitCounter in the host
    namespace: "content-operations",
    routeKey: "content-details",
    timeoutMs: 1_500,
  },
});
```

The store receives only a 64-character keyed digest, an absolute epoch-ms
window end, the configured limit and an abort signal. It must atomically
consume one permit in that bucket, expire the record, honour cancellation and
avoid retrying an ambiguous consume. Return `{status: "allowed", remaining}`
after the commit, `{status: "exhausted"}` only for proven quota exhaustion,
or `{status: "unavailable"}` for backend failure. The middleware returns 429
for exhaustion and 503 for failure, timeouts and invalid results.

Shared-counter `windowMs` accepts integer durations from 1 ms through 31 days
(`31 * 86_400_000`). For example, `global: { limit: 100, windowMs: 31 *
86_400_000 }` can be combined with daily `perUser` and `perApi` limits. Windows
are aligned to the Unix epoch; this is neither a calendar month nor a rolling
quota. An arbitrary 31-day interval may span two allowances. Include that burst
in any cost model and ensure the host store retains the counter until its
absolute window end. Changing the configured duration changes quota boundaries;
coordinate the policy across replicas and disable the host feature during a
policy migration. Restore a compatible shorter policy before rolling back to
package versions that only accept windows of up to one day.

Use the same namespace, HMAC secret (`RATE_LIMIT_HMAC_SECRET` or
`HMAC_SECRET`), window policy and clock across replicas that share a quota.
Choose distinct namespaces for unrelated budgets; assign fixed route keys
independently of URL paths. `perUser` requires the verified invocation
principal and never falls back to a bearer token, address or request header.
Use a separate global/route limiter before authentication if needed. All
custom store policies fail closed; `failOpen: true` is rejected. The deadline
covers all scopes (1–10,000 ms, default 1,500 ms). An earlier scope's permit
remains consumed if a later scope rejects; cancellation or an ambiguous write
does not refund it. The host remains responsible for bounding provider load and
testing its store's behaviour across replicas.

## Opaque progressive cooldowns

`OpaqueProgressiveCooldownController` coordinates an immutable submission store
with a separately authorised anti-abuse control store. It provides atomic
reservation, owner-bound immutable-write admission, acceptance-gated commit,
release, idempotent replay, bounded
reconciliation, exact `Retry-After`, and a default 5m → 15m → 1h → 6h → 24h
cooldown ladder that resets after 48 quiet hours.

The controller accepts only an already purpose/version-scoped 256-bit keyed
pseudonym encoded as unpadded base64url. Never pass an account ID, email address,
IP address, bearer token, cookie, user agent, or device fingerprint. The package
derives a second purpose-isolated state digest before calling the store. Store
keys use the canonical `fbs1.<43-character base64url>` wire form and reservation
IDs use canonical 128-bit `fbr1.<22-character base64url>` values so adapters can
persist the shared entity-manager aggregate without translation. The package
never logs control input or dependency errors.

Every controller also exposes an immutable `policyAttestation`. Its
`pcp1.<sha256>` fingerprint deterministically covers the exact resolved timing,
capacity, retry, and reconciliation policy. A consumer whose own durable record
shape depends on those values must validate and pin the expected fingerprint,
then derive its horizons from `policyAttestation.policy`; it must not duplicate
policy constants. The fingerprint is a public compatibility identifier, not a
signature or secret. Trust still comes from receiving the attestation directly
from the configured controller dependency.

```ts
import {
  DEFAULT_PROGRESSIVE_COOLDOWN_POLICY_ATTESTATION,
  OpaqueProgressiveCooldownController,
  PROGRESSIVE_COOLDOWN_ACCEPTANCE_ANCHOR_VERSION,
  deriveOpaqueProgressiveCooldownStateKey,
  isProgressiveCooldownPolicyAttestation,
  type ImmutableAcceptanceVerifier,
  type ProgressiveCooldownStore,
} from "@plasius/api/progressive-cooldown";

declare const store: ProgressiveCooldownStore;
declare const acceptanceVerifier: ImmutableAcceptanceVerifier;

const cooldowns = new OpaqueProgressiveCooldownController({
  store,
  acceptanceVerifier,
});

if (PROGRESSIVE_COOLDOWN_ACCEPTANCE_ANCHOR_VERSION !== "reservation-v1") {
  throw new Error("Unsupported progressive-cooldown acceptance anchor.");
}

if (
  !isProgressiveCooldownPolicyAttestation(cooldowns.policyAttestation) ||
  cooldowns.policyAttestation.fingerprint !==
    DEFAULT_PROGRESSIVE_COOLDOWN_POLICY_ATTESTATION.fingerprint
) {
  throw new Error("Unsupported progressive-cooldown policy.");
}

const reservation = await cooldowns.reserve({
  scope: {
    purpose: "submission.bug",
    version: "v1",
    opaqueSubjectKey: purposeScopedKeyedPseudonym,
  },
  idempotencyKey,
});

if (reservation.status === "reserved") {
  const writeAdmission = await cooldowns.beginImmutableWrite({
    scope: {
      purpose: "submission.bug",
      version: "v1",
      opaqueSubjectKey: purposeScopedKeyedPseudonym,
    },
    idempotencyKey,
    reservationId: reservation.reservationId,
    attemptGeneration: reservation.attemptGeneration,
    attemptToken: reservation.attemptToken,
  });

  if (writeAdmission.status === "write-started") {
    // Invoke conditional immutable storage only from this branch.
  }
}

// Isolated control-store adapters may address companion policy state without
// copying the package-owned derivation. Never return or log this key.
const stateKey = deriveOpaqueProgressiveCooldownStateKey({
  purpose: "submission.bug",
  version: "v1",
  opaqueSubjectKey: purposeScopedKeyedPseudonym,
});
```

The raw `attemptToken` is one-use control authority returned only to the
invocation that creates a reservation. Same-key replays receive
`attempt-pending` or `pending-reconciliation` and never receive write or release
authority. The control store retains only a domain-separated digest and the
generation. Consumers must keep the raw token in request-local memory, redact it
from exceptions and telemetry, and discard it when the invocation finishes.

`beginImmutableWrite` is the mandatory final control-plane step before a Blob,
database, or queue write. It atomically changes `reserved` to `writing`.
`release` requires the matching owner generation/token and succeeds only while
the record is still `reserved`; once writing begins, an ambiguous provider
outcome remains reconciliation-only and cannot be released by another request.

A background reconciler must call `reconcileImmutableAcceptance` with only the
canonical `fbs1` state key and `fbr1` reservation ID stored in its isolated
outbox. The command intentionally has no scope, opaque subject, idempotency key,
packet locator, or attempt authority. It replays a committed result without
probing content, verifies unresolved acceptance under the controller deadline,
and conditionally commits through the same cooldown transition as the request
path. An absent acceptance remains pending before its fixed boundary; at that
boundary the stale control record is pruned without creating or releasing
content. A verification that crosses the fixed boundary expires rather than
extending the configured reconciliation lifetime.

The immutable packet must carry the exact server-owned reservation time passed
to `ImmutableAcceptanceVerifier` as `acceptedAtMs`. A successful result exposes
the same value separately from the later `committedAtMs` transition. Individual
cooldown expiry is anchored to acceptance time, so write latency or delayed
reconciliation cannot extend user suppression; the aggregate still keeps the
maximum expiry across out-of-order commits.

```ts
const reconciliation = await cooldowns.reconcileImmutableAcceptance({
  stateKey: outbox.stateId,
  reservationId: outbox.reservationId,
  signal,
});
```

Consumers must:

- evaluate their remotely controlled Feature flag before creating reservations;
- derive opaque subjects with a secret-keyed, purpose/version-scoped function
  outside this package;
- implement atomic compare-and-swap with bounded deadlines;
- return a new revision for every successful update;
- honour the controller-provided abort signal and total operation deadline in
  every store and verifier call;
- verify immutable acceptance from an identifier-isolated control/outbox
  projection before commit;
- call `beginImmutableWrite` only after every fallible validation and packet
  construction step, and invoke immutable storage only after `write-started`;
- never place attempt tokens in packets, outboxes, logs, traces, analytics,
  Admin, MCP, or exception text;
- treat state keys and reservation records as pseudonymous personal data;
- begin live deletion no later than
  `hardDeleteByMs - PROGRESSIVE_COOLDOWN_PURGE_SAFETY_MS`;
- ensure live data, soft-deleted copies, and backups are absent by
  `hardDeleteByMs`;
- exclude state, revisions, keys, and dependency exceptions from logs,
  analytics, Admin, MCP, and content storage.

Store/verifier outages and corrupt state fail closed with a bounded, non-reflective
`unavailable` result. Only explicit revision conflicts are retried. See the
[design](./docs/design/opaque-progressive-cooldown.md) and
[ADR-0008](./docs/adrs/adr-0008-opaque-progressive-cooldown-reservations.md),
as tightened by
[ADR-0010](./docs/adrs/adr-0010-owner-bound-immutable-write-admission.md).
Identifier-isolated background convergence is specified by
[ADR-0011](./docs/adrs/adr-0011-identifier-isolated-acceptance-reconciliation.md).
Reservation-time acceptance and the package-owned state-key projection are
specified by
[ADR-0012](./docs/adrs/adr-0012-anchor-acceptance-to-reservation-time.md).
Persisted leases, cooldowns, six-day default reconciliation retention, and the
following fixed 24-hour deletion/backup safety window are exact: shorter,
longer, overflowing, non-canonical, future-event, or temporally regressive
values are rejected. When the injected clock itself is invalid,
`retryAfterSeconds` remains available but `retryAtMs` is intentionally omitted
because no truthful absolute timestamp can be produced.

## API Error Localization

- Exports package-owned `en-GB` error translations through `apiEnGbTranslations`.
- Standard HTTP error helpers now return default English text from `@plasius/translations` and include a stable `errorKey`.
- Text-body middleware responses keep their existing default English body and expose the key through the `x-plasius-error-key` response header.

```ts
import { apiErrorTranslationKeys, createApiErrorResponse } from "@plasius/api";

const response = createApiErrorResponse(404, apiErrorTranslationKeys.notFound);
```

## Security Configuration

- `CORS_ALLOWED_ORIGINS` or `ALLOWED_ORIGINS`: comma-separated trusted browser origins for credentialed CORS. Credentialed wildcard CORS is rejected by default.
- `HMAC_SECRET`: required before request IP addresses are hashed for privacy-preserving request logs.
- `RATE_LIMIT_HMAC_SECRET`: required for rate-limit identity hashing. If omitted, `HMAC_SECRET` is used.
- `AUTH_COOKIE_SAME_SITE` or `COOKIE_SAME_SITE`: optional cookie `SameSite` override. Defaults to `Lax`; use `None` only for HTTPS deployments that genuinely require cross-site cookies.
- `PUBLIC_BASE_URL`, `FRONTEND_DOMAIN`, or `DOMAIN`: configured deployment origin used before request-derived URL data for cookie security decisions.
- `TRUST_PROXY_HEADERS`: opt-in flag for using forwarded host/proto/IP headers. Leave unset unless the deployment edge strips and rewrites those headers.
- `RATE_LIMIT_FAIL_OPEN`: optional override for production rate-limit backend outages. Production fails closed by default.

## Install

```bash
npm install @plasius/api
```

## Entrypoints

- Main module: `@plasius/api`
- Middleware module: `@plasius/api/middleware`
- Progressive cooldown module: `@plasius/api/progressive-cooldown`

### Example

```ts
import {
  applyBaselineSecurityHeaders,
  isHttpsRequest,
  shouldEnforceHttps,
} from "@plasius/api";
```

```ts
import {
  withCors,
  withRateLimiting,
  withMiddleware,
} from "@plasius/api/middleware";
```

```ts
import { withValidatedParam } from "@plasius/api/middleware";

const requireUserId = withValidatedParam({
  paramName: "id",
  validate: (rawValue) =>
    typeof rawValue === "string" && rawValue.trim()
      ? { ok: true, value: rawValue.trim() }
      : { ok: false, error: "Invalid user ID" },
});
```

## Local development

```bash
npm ci
npm run build
npm test
npm run pack:check
```

`npm run build` compiles the public package entrypoint to `dist/`.

## Publish checklist

1. Update `CHANGELOG.md` under `Unreleased`.
2. Run `npm ci && npm run clean && npm run build && npm test && npm run pack:check`.
3. Open and merge the reviewed change through the protected branch workflow.
4. Bind the npm trusted publisher for `@plasius/api` to repository
   `Plasius-LTD/api`, workflow `cd.yml`, environment `production`, and the
   `npm publish` action.
5. Dispatch `cd.yml` from protected `main` with `phase: prepare`. It owns
   versioning, the release pull request, exact-SHA CI admission, tagging, and
   tokenless publication through the `production` environment.
6. Verify the protected environment, tag, provenance, npm result, and post-release
   CI.

Publication uses Node 24.18.0 LTS. Do not publish from a local machine or
configure a long-lived npm token.

## Public Artifact Integrity

CI rejects the administrative contributor-registry path from both the exact Git
index and the npm dry-run inventory without reading its contents.
Same-repository pull requests run on GitHub-hosted runners; protected `main` CI
uses the workflow-restricted self-hosted runner group, and fork code is never
scheduled there. Release metadata lands through a unique pull request, then a
second `cd.yml` run is dispatched from the exact successful `main` CI SHA. A
read-only job validates and seals the package and SBOM before the
GitHub-hosted `production` job verifies that immutable hand-off and publishes
through npm OIDC with provenance. The privileged job runs no dependency or
package lifecycle code, and no long-lived npm write token or fallback is
configured. Rollback disables `cd.yml`.

## Governance

- Contributing guidance: [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- Security policy: [`SECURITY.md`](./SECURITY.md)
- Code of conduct: [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md)
- Public CI runner operations:
  [`docs/public-ci-runner-access.md`](./docs/public-ci-runner-access.md)
- ADRs: [`docs/adrs`](./docs/adrs)
- CLA and legal docs: [`legal`](./legal)

## License

Apache-2.0

## Bounded leased jobs (Task91)

Optional `@plasius/api/leased-jobs` supplies `createLeasedJobQueue(policy, ports)`
and typed enqueue/claim/renew/complete/cancel/owner-status operations. Root APIs
remain unchanged. Verified release1.5.0 was published through owning main/cd.yml/production
OIDC run51865840785 atcfc6be378f02c3c007b688a77c515cb3ea5d1f6f. Exact registry
bytes, source/workflow provenance, independent installed consumers and audits
are qualified; site adoption and host admission are separate gates.

Policy explicitly supplies `maxPending` (queued plus leased,1–128), `maxActive`
(1–16, no greater than pending), `maxRetained` (pending–256), `maxAttempts` (1–100),
`jobTtlMs`, `leaseMs`, `retentionMs` (1–3600000), and `operationMs` (1–60000).
Lease duration cannot exceed job lifetime. IDs are1–80 ASCII token characters
(alphanumeric first, then alphanumeric/colon/dot/underscore/hyphen). They must
be opaque identifiers, never credentials, raw content, URLs or paths.

Ports supply a durable atomic CAS store, fresh authorization, and optionally a
server millisecond clock/nonce factory. Injected nonce factories are trusted
test/infrastructure hooks; never use client/model output. Default clock is Date.now and nonce is
established crypto.randomUUID. Authenticate callers before constructing trusted
commands; `authorize` must bind the exact queue/owner/worker/job scope and check
revocation/host admission. It runs before storage and again before output/CAS.
The runtime does not grant capabilities, mint credentials or authorize effects.

Store one queue-bound bounded metadata record with an opaque changing revision
and server updatedAt. Clock regression behind that update or within an operation
rejects without claiming authority.
CAS must atomically enforce revision and honor its signal/deadline at mutation.
For claim/renew/complete the context deadline is additionally fenced by lease/job
expiry. FIFO chooses the oldest eligible queued job; expired leases requeue only
within job lifetime/attempt budget. Identical enqueue/completion replay is safe;
conflicting reuse, stale worker/nonce/generation and terminal mutation reject.
Owner status never exposes input references or worker/lease authority. Completed
result references require separate host authorization before any delivery.

Timeout/abort/storage/auth failures yield fixed LeasedJobOperationError; invalid
caller/configuration inputs yield fixed LeasedJobInputError. No retries occur.
A timeout after CAS invocation may have committed: reconcile by job ID/lease,
never assume rollback or blindly repeat an effect. Noncooperative ports cannot
hold the caller's pending operation, but the host still owns resource cleanup.
Terminal metadata is pruned on authorized operations; host storage TTL must also
bound idle queue retention. Hosts independently delete raw input/result artifacts
at their configured expiry. No content/credentials/telemetry/background polling,
broker connection or new infrastructure is supplied by this module.

Independent maintenance consumers exercise real packed ESM/CJS and strict types.
See [design](docs/design/leased-worker-jobs.md), [ADR0011](docs/adrs/0011-bounded-worker-job-leases.md)
and [validation](docs/tdrs/0011-leased-job-validation.md). Source/main CI, approved
main/cd.yml/production OIDC, exact registry/provenance and installed-consumer
qualification precede site adoption; no local usable publication or new stage.

## Scoped service credentials (Task95)

Optional `@plasius/api/service-credentials` exports `issueServiceCredential`,
`serviceCredentialId`, `authenticateServiceCredential`, types and format limits.
Verified release1.6.0 was published through owning main/cd.yml/production OIDC
CD51868771836 at33bde1b2395288ce65845c4c924aa056fe03b46c. Exact registry bytes,
signed source/workflow provenance, independent consumers/types/audits are
qualified. Root and queue APIs remain stable; no dependency or browser worker
credential is added. Actual site/worker/Keychain adoption remains separate.

Issuance requires explicit `subject`, exact queue/operation `grants`, server `now`
and `ttlMs` (positive milliseconds capped at30 days, with no default). Each subject/queue/
operation is1–80 ASCII token characters; up to16 distinct queues and16 distinct
operations per queue are allowed. Wildcards, duplicates, empty/overfull grants
and unsafe time arithmetic reject with fixed `ServiceCredentialInputError`.

The issuer uses established Node random bytes for a public ID and separate
secret. It returns an81-character canonical `psc1` credential once alongside a
detached deeply frozen descriptor. Persist only `record` (ID, subject, grants,
issue/expiry time and SHA-256 digest). Send `credential` directly to secure storage
such as Keychain; never logs, source control, URLs or a browser. The helper is
not an issuance-authority check, storage adapter or automatic rotation service.

`serviceCredentialId(raw)` validates the complete canonical format before returning
the public lookup ID. Fetch its authoritative descriptor freshly on each operation;
never accept a descriptor from the caller. `authenticateServiceCredential(raw,
stored, {subject, queue, operation, now})` checks identity/hash, exact scope,
issue/expiry/lifetime and immediate `revokedAt`, returning only a frozen `{id,
subject}` or null. It reuses the API's constant-time comparison. Malformed values,
unknown fields, accessors/prototypes, wrong scope/secret and revoked/expired records
fail closed without reflecting credentials. No permissions beyond the host's
purpose-specific queue operations are implied.

Hosts must authenticate every job claim/result, reread worker-enabled/revocation
state, authorize issuance/rotation and securely dispose raw one-time material.
Rotate by issuing a new descriptor and revoking the old under host authority;
old tokens cannot authenticate with replacement descriptors. No new primitive,
network, shell, Keychain or storage implementation is introduced by this module.
Independent packed maintenance consumers verify actual queue+credential composition
in ESM/CJS with strict types. See [design](docs/design/scoped-service-credentials.md),
[ADR0012](docs/adrs/0012-scoped-service-credentials.md) and
[validation](docs/tdrs/0012-service-credential-validation.md). Owning source/main
CI, normal main/production OIDC CD and exact registry/provenance/consumer checks
precede host adoption; no new staging or local usable publication.

## Replayable conditional records (Task99)

Optional `@plasius/api/conditional-records` exports `createConditionalRecords`,
`isBoundedJsonObject`, types and fixed input/operation errors. Existing root, queue
and credential APIs are unchanged. Release1.7.0 is verified through owning
main/production OIDC CD51872492302 at e89e03c05f70b7433edf7e13328a37f1eed51179,
with exact registry/provenance/signatures and18 independent consumers/types/audits0.
The runtime implements logical revision checks,
receipt replay/collision detection, bounded JSON validation and atomic storage
orchestration; hosts supply actual encrypted storage and fresh authorization.

```ts
import {createConditionalRecords} from '@plasius/api/conditional-records';
const records = createConditionalRecords({
  json: {maxBytes:65536, maxDepth:12, maxNodes:12000, maxArrayLength:512,
    maxObjectKeys:128, maxKeyLength:128, maxStringLength:2048},
  maxReceipts:64, maxActive:4, operationMs:5000,
}, {store, authorize}); // trusted host dependencies, never request-provided
const result = await records.write({scope: serverDerivedScope, expectedRevision:0,
  operationId:'globally_unique_attempt', value:'{"state":"ready"}'}, signal);
```

A scope is1–512 bounded ASCII key characters; do not use raw credentials or email
addresses. Derive it from the authenticated principal, never a caller's account
parameter. `read({scope}, signal)` returns `found` with logical revision0/value
null when absent. `write` requires expected revision0..MAX_SAFE_INTEGER-1. Omitted
or null value means deletion: persist a tombstone with the next revision, never
reset to absence. A non-null value must be a bounded JSON object string. Host
business/content validation is still required; this is untrusted backup data.

Optional operation IDs are1–128 ASCII letters/digits/underscore/hyphen. Generate
a unique ID per attempt and retain it across retries/restarts. Matching exact
expected-revision/value bytes acknowledges the original revision **before** stale
revision checking; differing input returns `collision`. Later state is not
replaced during replay. New writes require matching revision and exactly one CAS;
failed CAS returns `conflict` without retry. No-ID legacy writes remain conditional.
Retain1–128 receipts atomically alongside the value/revision; evicted old IDs have
stale revisions and cannot apply again. If another writer has advanced state, an
old replay acknowledgement is not a fresh read; reconcile subsequent conflicts.

Storage `read` returns null or `{etag,state:{scope,revision,value?,receipts}}`;
omitted `value` is a tombstone. Receipts are ordered `{id,digest,revision}`. CAS
atomically checks `expectedEtag` (null means absent) and persists the entire frozen
state, returning `{applied:true,etag}` with a changed opaque ETag or `{applied:false}`.
Do not implement read-then-unconditional-upsert. Preserve receipts/tombstone on
ordinary deletion; hard account erasure removes the whole record. The store must
enforce the supplied signal/deadline and host authorization at persistence.

Fresh `authorize('read'|'write',scope,context)` runs before storage and again before
any read/replay/conflict output or mutation. False returns `denied`. Invalid input
throws fixed `ConditionalRecordInputError`; malformed stores, port failures,
timeout/abort/backward clock throw fixed `ConditionalRecordOperationError`.
A timed-out CAS may already be committed: replay the original ID rather than
assuming rollback. No side effect is undone by a late authorization change.
Do not log payloads or scopes; encryption, hard erasure, request admission and
credentials remain host responsibilities.

All resource policies are explicit positive integers: JSON bytes/string length
<=262144, depth<=32, nodes<=20000, array length<=4096, keys/key length<=1024;
maxActive<=64 and operationMs<=60000. JSON validation rejects nonobject roots,
nonfinite numbers, prototype-related keys and exceeded budgets. Per-instance
active operations and outstanding calls are bounded by maxActive; timed-out
noncooperative calls hold permits until settlement, so later calls return `busy`.
Keep/reuse the controller where this process bound is needed and separately bound
request/body admission. No background polling, hidden retries or new service.

Independent packed ESM/CJS consumers include the published game-runtime save
session: commit then lose response, dispose/restart, load and replay the same ID
without a second effect. See [design](docs/design/conditional-records.md),
[ADR0013](docs/adrs/0013-conditional-record-receipts.md) and
[validation](docs/tdrs/0013-conditional-record-validation.md). Approved source/main
CI and owning main/production OIDC release plus registry/consumer verification
are required before adoption.

## Verified bounded reader release (26 December 2026)

Verified release: @plasius/api@1.8.0, source4cef985f694e8ec0e6886864d78f9b7db93da4d1, sourcePR104/CI51881146826/CodeQL51881144311/patch98.21% target83.37%, merge18b533af/exact-mainCI51881468433. Normal minor prepare51881587846/PR105/exact-release-mainCI51881767295 and production OIDC CD51881874755 succeeded. Production deployment8854245221 successful; tagv1.8.0 dereferences exactsource; published2026-12-26T02:11:32Z.

172-file archive17886505647 SHA256073c0031c0122a397199c411ff25b514a58025224c8ac361dc72d16415e140a7 and SBOM17886032952/SHA5d5826bd2c1f08c3b9b4eb7fdd6e4d26f11bbb82f0a04a0eab99b3a5681e8205/12 runtime components verified. Anonymous registry bytes equal pipeline, signed source/main/cd.yml provenance,26 actual archive+registry ESM/CJS/type consumers/full audits0/older root exports passed. Registry21 verified signatures/8 attestations. Native Chromium and WebKit loaded5081-byte import-free ESM under restrictive CSP, native byte/JSON/abort behavior passed. No new runtime dependency, stage/token/settings/local usable publication or host rollout. Mobile speech and zero-cost hosting remain separate.

Source qualification:47 reader regressions/439 total Vitest and26 installed consumer cases pass. Reader49lines/13functions/58branches100%, marker7lines/1function100%; combined1439/1554lines92.59%. Strict source/changed-test types, lint/build/privacy/pack and full audit0. The optional reader does not grant DTO/world authority; admission and concurrency remain host-owned.


## Portable JSON object budgets (1.9.0)

The optional `@plasius/api/json-objects` entry is implemented for browser and
Node consumers, published and independently qualified in1.9.0. Consume the
registry release; do not adopt a source/candidate alias. `isBoundedJsonObject(raw, budget)` validates a
bounded object string without altering its exact bytes. Explicit budgets cover
UTF8 bytes, depth, nodes, array length, object keys, key units and string units.
Invalid closed policy throws fixed `JsonObjectInputError`; invalid or excessive
JSON returns false. The existing conditional-record helper/error class remains
stable and now shares the same core. Native parsing is synchronous and bounded.
No Node globals or storage/auth/network capability is provided by this leaf.
See [the contract](docs/design/portable-json-objects.md),
[ADR0015](docs/adrs/0015-portable-json-object-budgets.md) and
[qualification](docs/tdrs/0015-json-object-validation.md).

[The1.9.0 release evidence](docs/release-evidence/json-objects-1.9.0.json)
records actual archive/registry/installed/native-browser qualification, distinct
from any application rollout or physical mobile performance claim.
