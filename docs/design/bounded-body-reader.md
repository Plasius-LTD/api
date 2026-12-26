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
