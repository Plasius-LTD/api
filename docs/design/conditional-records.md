# Replayable conditional JSON records

API owns record/receipt semantics, storage owns actual encrypted atomic CAS, and
client save runtimes own local recovery. Existing blob conditional upload can
recognize matching current content, but an API must also acknowledge a prior
operation after later state changes. Add an optional entry without changing root,
queue or credential APIs and without embedding private world/account policy.

Logical revisions, nullable JSON values and bounded receipts persist atomically
under an independent ETag. Omission/null requests a tombstone; ordinary deletion
never resets revisions or receipts. Exact expected-revision/value bytes determine
the SHA-256 receipt digest. Check ID receipts before revision; replay acknowledges
the original revision, collisions/conflicts never write. Dropped receipts cannot
reapply stale revisions. Hosts own hard erasure, encryption, principal-to-scope
mapping, live authorization at persistence and content validation.

Reuse Schema strict detached DTO validation and standard Node SHA-256. Explicit
JSON structural/byte budgets reject dangerous keys; only bounded object strings
are accepted. Authorization repeats before output/CAS. Per-instance active and
unsettled-port limits, deadlines, abort and monotonic clock checks prevent caller
hangs and retry amplification. A timed-out commit is uncertain; retry only the
original ID. No custom primitive, new dependency/service or implicit retries.

Tests precede runtime and preserve existing APIs. Real packed ESM/CJS consumers
compose the released save session with commit/lost acknowledgement/restart/replay.
All changed runtime in LCOV>=80%, unchanged patch gates, tests/types/lint/build/
privacy/pack/audits, source/main CI and approved main/cd.yml/production OIDC plus
exact registry/provenance/installed consumers precede adoption. Host integration
and rollout are separate; no new staging, local usable publish or control bypass.
