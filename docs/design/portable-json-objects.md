# Portable bounded JSON objects

See ADR0015 for ownership and release controls. Existing callers of
conditional-records/isBoundedJsonObject retain their API/error class. A pure
shared core validates exact UTF8 bytes, object root, finite leaves, unsafe keys,
depth, nodes, array lengths, object key counts, key length and string length.
Reject UTF16 length excess before bounded UTF8 allocation/native JSON parsing.

New json-objects import/require branches ship real ESM/CJS and matching strict
declarations through the existing web/CommonJS builds. Schema validates explicit
closed integer budgets: bytes<=262144, depth<=32, nodes<=20000, arrays<=4096,
object keys/key units<=1024, string units<=262144; every minimum is1. Invalid
budgets throw fixed JsonObjectInputError. Invalid JSON/excess returns false;
success is a string type predicate and retains exact caller bytes, not a new DTO.
Hosts still validate their own content and authenticated authority.

The optional browser leaf bundles only itself, the pure core and existing Schema.
The Node record path continues to own native crypto and record operations. No
root export or runtime dependency changes. Native browser qualification runs on
an owned ephemeral loopback fixture under restrictive CSP, with no external
requests or inference. It establishes functionality, not real mobile performance.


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
