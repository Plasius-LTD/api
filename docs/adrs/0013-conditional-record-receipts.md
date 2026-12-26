# ADR0013: Optional atomic conditional-record receipts

Status: implemented and registry release verified for Task99.

Keep generic conditional JSON backup behavior in API, composed with host durable
CAS and released client recovery runtimes. Store logical revision/value/receipts
in one atomic ETag-fenced record. Check ID receipts before revision and preserve
tombstones. Use bounded exact-byte digests and strict Schema snapshots; no custom
crypto, new dependency or service. Existing API entries remain stable.

Explicit limits/fresh auth/abort/deadlines and noncooperative-call admission bounds
are part of runtime behavior, not metadata. Hosts own encryption, authoritative
scope/auth at persistence, request admission and hard erasure. Timeout is uncertain,
not rollback. Require source/main CI and approved OIDC CD plus exact registry and
independent consumers before adoption.


## Verified public release (26 December 2026)

Task99/PR100 source8fdcc2e passed CI51871845703, CodeQL51871843633 and100%
patch (reported automatic target82.54%, no configuration changed). Protected
mergefd6cb882/mainCI51872087696 passed.74 record/391 total API tests,18 actual
packed ESM/CJS consumer cases/types/audits0 pass, including published save-session
commit/lost acknowledgement/dispose/restart/exact-ID replay without a second effect.
Runtime76/76 lines,49/49functions,121/121branches all100%; whole API92.32%lines,
99.41%functions,89.50%branches. Types/lint/build/privacy/pack/full audit0 pass.

Normal minor prepare51872225152/PR101 produced1.7.0 at
e89e03c05f70b7433edf7e13328a37f1eed51179. Exact-mainCI51872414228 and owning
main/cd.yml/production OIDC CD51872492302 succeeded. Final release published
2026-12-26T00:47:33Z, production deployment8853196690. Exact162-file archive
17881989263/SHA256ad42cb925aaaa6754d56af3936f87ee416d22a7625cb65e3556442a60994bd44
and SBOM17881839985/12runtime components verified. Registry initially exposed
metadata while its tarball returned404; adoption was held. After propagation,
registry bytes exactly matched the sealed archive, signed SLSA source/main/cd.yml
provenance and immutable source tag. Archive and registry each pass18 actual
independent consumers/types/full audit0 and legacy root exports. Signature audit
20signatures/7attestations passes. No new stage/token/service or local usable publish.
Actual host account/auth/storage/content adapters and hosted rollout remain separate.
