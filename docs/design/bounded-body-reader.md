# Bounded body reader contract

`readBoundedBody(body, policy, signal?)` returns detached `Uint8Array` bytes.
`readBoundedJsonBody(body, policy, signal?)` uses fatal UTF-8 and native JSON.parse,
returning `unknown`. Null is an empty byte body and invalid JSON. JSON primitives,
arrays and objects are accepted; DTO validation and authority remain with hosts.

Policy must contain exactly three own data fields on a plain or null-prototype
object: integer `maxBytes` 1..4194304 (JSON 1..262144), `maxChunks` 1..16384,
and `timeoutMs` 1..60000. Policy is copied before the first asynchronous read.
Invalid policy/stream/signal rejects with `BodyReaderInputError` and fixed message
`Invalid body reader input.`. Inputs are current-realm native streams/signals.

Each data chunk, including an empty chunk, consumes a chunk allowance. The final
done result consumes none. Check bytes before allocation, copy accepted views,
join into detached output, and check a monotonic deadline before publishing.
No Content-Length, compression estimate or network timeout substitutes for actual
consumption limits. The reader does not perform fetch or change HTTP semantics.

`BodyReadError.code` is `limit`, `unavailable` or `invalid-json`, with messages
`Body limit exceeded.`, `Body unavailable.` and `Invalid JSON body.` respectively.
Abort, timeout, locked/failed stream and invalid runtime chunks are unavailable.
Errors never carry raw bytes, producer exceptions or abort reasons. The caller
chooses any retry; this module never retries or writes persistent state.

Pre-abort acquires no reader. After ownership, failure cancels and releases the
reader; cancellation failure is observed, never awaited. Completion removes the
single deadline/listener and releases the lock without cancelling a successful
stream. Native pending-read cancellation cannot revive a timed-out result.
Synchronous decoding/parsing and byte copies are bounded but not preemptible.
See ADR0014 for memory, producer, realm and host-admission constraints.

Tests cover exact/over budgets, empty chunks, mutable buffers, malformed policy,
UTF-8/JSON failure, locked/failed/stalled streams, pre/during/post abort, deadline,
late completion, cleanup and independent installed native ESM/CJS/type consumers.
The loopback browser fixture loads the actual packed ESM under restrictive CSP;
it closes its temporary server and does not provide application hosting.

## Verified release

Verified release: @plasius/api@1.8.0, source4cef985f694e8ec0e6886864d78f9b7db93da4d1, sourcePR104/CI51881146826/CodeQL51881144311/patch98.21% target83.37%, merge18b533af/exact-mainCI51881468433. Normal minor prepare51881587846/PR105/exact-release-mainCI51881767295 and production OIDC CD51881874755 succeeded. Production deployment8854245221 successful; tagv1.8.0 dereferences exactsource; published2026-12-26T02:11:32Z.

172-file archive17886505647 SHA256073c0031c0122a397199c411ff25b514a58025224c8ac361dc72d16415e140a7 and SBOM17886032952/SHA5d5826bd2c1f08c3b9b4eb7fdd6e4d26f11bbb82f0a04a0eab99b3a5681e8205/12 runtime components verified. Anonymous registry bytes equal pipeline, signed source/main/cd.yml provenance,26 actual archive+registry ESM/CJS/type consumers/full audits0/older root exports passed. Registry21 verified signatures/8 attestations. Native Chromium and WebKit loaded5081-byte import-free ESM under restrictive CSP, native byte/JSON/abort behavior passed. No new runtime dependency, stage/token/settings/local usable publication or host rollout. Mobile speech and zero-cost hosting remain separate.
