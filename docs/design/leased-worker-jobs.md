# Bounded leased worker jobs

Task91; parent site Story2661 / Feature2637. Host rollout inherits disabled
hearthward.family-playtest.enabled; this generic API grants no product access.

Implement optional ./leased-jobs over one durable queue-record CAS. Explicit
policy bounds waiting/active/retained jobs, attempts, job/lease TTL, terminal
retention and operation duration. Only bounded opaque IDs/references and server
timestamps enter metadata; no credentials/media/text/URLs/paths. Hosts own input
and result artifacts, their expiry, authentication and world effects. Reuse
released Schema strict snapshots and the established API CAS/deadline pattern.
The progressive-cooldown reservation protocol remains separate and unchanged.

Enqueue identical IDs/metadata idempotently, reject conflicting reuse. Claim
oldest waiting job subject to active ceiling, increment attempt and bind fresh
nonce to authenticated worker. Renew within job lifetime. Validate worker, job,
nonce and attempt for completion; same-result replay is idempotent, conflicting
or stale replay rejects. Expired leases requeue only within TTL/attempt limits.
Owner-only status conceals other owners; cancellation is terminal/idempotent.
Prune terminal metadata after retention. No automatic retry after CAS conflict.

Fresh host authorization occurs before I/O and immediately before CAS. It is
not an authentication implementation; storage/host must enforce authoritative
credentials, revocation and CAS conditions. Abort/deadline races release hung
ports and observe late rejection. Storage must honor cancellation/deadline and
atomic revision checks. Technical failures have fixed non-reflecting errors.
No raw content or telemetry, background polling, broker or new resource.

Derive tests before source: FIFO/idempotence/collision/bounds/lease expiry,
renewal/attempt exhaustion/wrong binding/terminal replay/cancel/privacy/pruning,
concurrent CAS, immutability and malformed/corrupt state. Cover auth revoked or
throwing, store errors, abort/deadline/noncooperative waits and no hidden retry.
Independent maintenance consumers exercise actual packed ESM/CJS and strict
types. Preserve existing APIs/tests and >=80% coverage/all changed source LCOV,
types/lint/build/privacy/pack/full audits. Approved source/main CI and owning
main/cd.yml/production OIDC, exact registry/signatures/provenance/consumers precede
adoption. No new staging/token/local publication, policy or gate bypass.

Timeout after CAS invocation has an uncertain mutation outcome; callers must
reconcile idempotently rather than claim rollback. CAS context is tightened to
job/lease expiry before mutation and late responses grant no lease authority.
Host storage must honor atomic revision/deadline conditions and idle queue TTL;
private input/result artifact deletion remains separately enforced by the host.
