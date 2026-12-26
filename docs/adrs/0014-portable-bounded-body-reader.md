# ADR0014: Portable bounded native response consumption

Status: Accepted for implementation; publication and host adoption require qualification.

API Task103 is a child of package Story2661 and Feature2637. The consuming feature
inherits the registered `hearthward.family-playtest.enabled` remote flag, presently
disabled. The host evaluates its capability and backend flag before admission.
This reusable leaf has no product switch or entitlement authority.

## Decision

Provide optional `@plasius/api/body-reader` with native byte consumption and an
unknown JSON companion. API owns HTTP transport boundaries; existing storage
readers are internal storage protocols, not portable response readers. Do not
duplicate a private stream loop or introduce another utility package. Use native
UTF-8/JSON and streams; hosts use their existing Schema and DTO validators.

Explicit byte, data-chunk and single-operation time limits bound decompressed or
chunked responses without relying on Content-Length. Cancellation releases the
owned reader without waiting for a producer's cancellation promise. Fixed errors
contain no response, abort reason or producer details. There is no fetch, retry,
credential, cache, queue, telemetry or global mutable admission state.

Compile the same import-free leaf to CJS and native browser ESM. A generated
`dist/web/package.json` marker distinguishes ESM JavaScript and declarations;
conditional exports keep the current CJS root and all older subpaths intact.
The tested build helper creates the marker. No runtime dependency is added.

## Consequences and limits

The host still owns HTTP status/type, authorization, admission, producer buffers,
DTO size/shape, retention and concurrency. JSON parsing is native and synchronous;
its input ceiling is 256 KiB and deadline is checked after parsing. Neither this
reader nor an abort signal can interrupt arbitrary synchronous JavaScript.
Streams and signals must belong to the current realm. A producer must not mutate
a chunk before the consumer can observe it. Output is detached before another
read. Accumulation and final output temporarily require about twice the byte
ceiling plus a bounded chunk array, independently for each admitted operation.

Disable the consuming feature remotely before reverting its reader dependency.
The optional additive package release itself does not activate a hosted route.
No infrastructure, external vendor setting or alternative publishing path is
introduced. Source/main CI, existing production OIDC CD and independent sealed
archive/registry/Node/browser qualification precede any private host consumption.
