# ADR0012: Optional opaque scoped service credentials

Status: implemented and registry release verified for Task95.

Keep generic credential generation/authentication in API's optional entry,
composing established Node crypto and existing constant-time comparison rather
than private site/worker copies. Require explicit scope/lifetime and a fresh
host-owned hash-only descriptor. Return no raw secret from authentication; fail
closed without reflecting input. Issuance is a privileged host operation and
raw one-time output goes directly to secure storage. Existing root and queue APIs
stay stable. No new dependency, infrastructure or custom primitive is needed.

Host auth/credential storage, revocation/rotation lifecycle, Keychain and provider
execution remain separate. Site Feature2637 remains disabled. Existing strict
source/main CI and approved main/production OIDC plus actual registry/consumer
qualification gate consumption. No local usable publication or new staging.

## Verified release

Source PR96/head8ece667 passed CI51868080027, CodeQL51868076198 and100% Codecov
patch (automatic target82.03%; no config/gate changes).45 credential/317 API tests,
12 actual packed ESM/CJS consumers/types/audits0 pass; changed runtime32/32 lines,
21/21 functions,51/51 branches (100%). Whole API91.91% lines/99.31% functions/
88.61% branches; types/lint/build/privacy/pack/full audit0 pass. Protected merge
3cd995bb/mainCI51868342974 passed.

Normal prepare51868521634/PR97 produced1.6.0 at
33bde1b2395288ce65845c4c924aa056fe03b46c. Exact-mainCI51868672382 and owning
main/production OIDC CD51868771836 succeeded. Final release published
2026-12-26T00:11:49Z; production deployment8852769830. Archive17880682920
SHA256e0b282eb2ce09f4de82004a59a0b759d545b5638f291c1bc12aa9e1ed67c78ba and
SBOM17880174919/12 runtime components match pipeline metadata. Exact155-file
archive equals anonymous registry bytes; signed SLSA identifies source/main/
cd.yml. Archive and registry each pass12 independent ESM/CJS cases/strict types/
full audit0 and legacy root export checks; signature audit18 signatures/
5 attestations. Immutable tag resolves to exact source.

No dependency, new stage, token, resource or local usable publication. No actual
deployment credential was issued or stored on a Mac. Actual host credential
records/revocation, Keychain, worker execution, moderation/effect authority,
renderer/login/cost qualification and hosted rollout remain separate gates.
