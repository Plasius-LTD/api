# ADR0015: Portable bounded JSON-object entry

Status: accepted; published and independently qualified in1.9.0. Host adoption is separate.
Task107 / linked package Story2661 / Feature2637 / Epic2636. The consuming host
inherits disabled hearthward.family-playtest.enabled and its access capabilities.
This library grants no access and evaluates no rollout. Rollback disables host
admission; existing Node record APIs retain their semantics.

The conditional-record entry contains Node crypto for atomic receipt identity.
Its JSON-object helper also uses Buffer. A real browser consumer cannot bundle
that entry merely to validate its fixed private backup format. Add optional
@plasius/api/json-objects and share one pure core with conditional records.
Use native TextEncoder for equivalent UTF8 byte accounting, preserving exact raw
strings and all structural limits. Keep the legacy error class/wrapper and record
hashing, snapshots, policy, replay and authorization unchanged.

Expose only isBoundedJsonObject, JsonObjectInputError and JsonObjectBudget.
The new entry validates explicit closed Schema budgets and emits fixed errors.
No Node/Azure/Redis/DOM/crypto dependency, storage, logging, network, authority or
hidden defaults. Bounded native JSON parsing is synchronous, not preemptible.
Do not ship a private duplicate, Node polyfill or externalized broken import.

Tests precede source; compare original record behavior, native UTF8 edge cases
and every structural/policy boundary. All changed runtime appears in LCOV>=80%.
Real anonymous packed ESM/CJS/types/native-browser consumers, unchanged full
quality gates/docs and approved main/cd.yml/production OIDC plus exact registry
provenance/consumer qualification precede adoption. No dependency/lock change,
new service, stage, token, release-policy or rollout bypass is introduced.


## Published qualification (26 December 2026)

SourcePR108/db380e6b passed CI51923556020/CodeQL and exact-head automated review
without findings. Merge978416f3/mainCI51923766071 passed. Normal minor owning
main/cd.yml preparation51923904983/metadataPR109 produced1.9.0 at
19355d967afaede219d6e00f4fd5c4b65b4effe8. Exact release-mainCI51924035699
and production OIDC CD51924146610 succeeded; actual publish deployment8859097052.
No workflow, approval, runner, dependency or quality gate changed.

Sealed187-file archive17903310221/SHA256
c1c214d09a5739319bb2524c3ff78853e3ca289df6c155ea3eafa57404bdf69d
and SBOM17902558846 were independently downloaded/digest-checked. Registry bytes
equal the archive; tag/source/integrity/signed source-workflow provenance pass.
Npm verified23 registry signatures/10 attestations. Fresh anonymous archive and
registry installs each pass32 actual ESM/CJS consumers, strict NodeNext .mts/.cts
with skipLibCheck:false, legacy root exports and audit0; every installed file
matches the sealed archive. Both formats retain existing record behavior/errors.
Each install's Chromium/WebKit fixtures passes10 native checks,80938-byte
bundle, no Node dependencies/globals and zero external requests.

All474 source tests pass. Every changed runtime line/function/branch is covered:
record adapter65/45/88, pure core12/6/36, new entry8/3/5, each100%. Whole92.64%
lines, unchanged quality gates. Initial registry install returned ETARGET while
metadata was freshening; no success was inferred. Qualification was repeated
with a dedicated empty anonymous npm cache, and all actual registry steps passed.
[Sanitized evidence](../release-evidence/json-objects-1.9.0.json) is retained.
Application adoption, physical iPhone/audio, performance/cost and hosted-game
admission remain separate; the consuming family rollout stays disabled.
