# ADR 0011: Optional bounded leased-job controller

Status: implemented and registry release verified for Task91.

Add actual job queue transitions to optional ./leased-jobs. Keep root APIs and
the separate progressive-cooldown protocol stable. Reuse Schema strict bounded
snapshots and explicit CAS/deadline ports. One atomic bounded metadata record
provides queue admission and lease fencing without a broker. Hosts own durable
storage, authorization, private artifacts and effects. Nonces bind an already
authenticated worker; they are not credentials. No raw speech/prompts/URLs/paths.

No hidden retry, partial effects, platform connection or top-level process.
Explicit limits and expiry bound resource use; late/stale completions cannot
replace state. Site Feature2637 keeps disabled hearthward.family-playtest.enabled.
Release only through owning main/cd.yml/production OIDC after CI and exact
registry/provenance/consumer qualification, before host adoption.

## Verified release

PR92/head4bbe604da5e02c664ef5e04fcb8546d9d2d062b8 passed CI51865259613,
CodeQL51865255585 and Codecov100% patch against unchanged91.74% target.
Initial88.03% patch failure160348491612 was retained and corrected with actual
fallback/corrupt-state/terminal tests, without gate/config changes.53 queue/272
API tests and6 independent packed ESM/CJS cases pass; runtime117/117 lines,
60/60 functions,238/238 branches. Whole API91.65% lines/99.25% functions/88.12%
branches, types/lint/build/privacy/pack/full audits0 pass. Source merged d3f15d35,
exact-mainCI51865429601 passed.

Normal prepare51865571318/PR93 produced1.5.0 at
cfc6be378f02c3c007b688a77c515cb3ea5d1f6f; exact-mainCI51865732055 and owning
main/production OIDC CD51865840785 succeeded. Final release published
2026-12-25T23:45:55Z, production deployment8852446656. Archive17879209092
SHA256e6ce412b84ce456c1babf07067ea80081dedd09d1dd14ac6fbdf5b3f88f5ab50 and
SBOM17879253850/12 runtime components are verified. Exact148-file archive and
anonymous registry bytes match, signed SLSA binds source/main/cd.yml; each archive
and registry installation passes6 independent cases/strict types/audit0 and
legacy root ESM/CJS export smoke tests. Signature audit verifies18 signatures/
5 attestations. No new stage, credential, resource or local usable publication.

A local in-memory maximum256-row/80-character-ID benchmark observed193075 bytes,
200 samples, mean1.75ms/p95 1.92ms. This is algorithm evidence, not cloud latency
or cost qualification. Actual storage/authorization/artifact/worker adapters,
moderation/effect authority, frontend rendering/login and hosted rollout remain
separate gates. Publication alone cannot enable a player or worker.
