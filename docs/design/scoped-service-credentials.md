# Scoped service credentials

Task95 / site Story2661 / Feature2637, inheriting disabled
hearthward.family-playtest.enabled. Add optional shared credential runtime;
no player/site/admin entitlement or hosted rollout follows from consumption.

Use established Node randomBytes/SHA-256 and existing API constant-time
comparison, with Schema1.5.9 strict bounded snapshots. Actual issuance returns
one raw opaque credential and a detached frozen hash-only descriptor. The
canonical versioned ASCII token contains a public random ID and separate random
secret. Descriptor contains ID, subject, exact queue/operation grants, issue/
expiry time, hash and optional immediate revocation marker. No implicit scope,
wildcard or lifetime. Bound lifetime to30 days and queues/operations to16 each.

Parse only canonical length/format for lookup ID. Authenticate against a fresh
host-owned descriptor plus expected subject/queue/operation/time, returning only
a frozen narrow principal or null. Reject malformed/unknown/accessor/prototype/
system fields, duplicates, unsafe time and expired/revoked/incorrect identity or
scope. Raw credential must never enter descriptor/principal/error/logs. Hosts
own issuer authorization, fresh record reads, storage and revocation/rotation.
Mac Keychain and managed backend storage/secrets hold their respective values;
no browser worker credential, network, shell, storage or custom primitive here.

Requirements-first functional tests cover format, immutability, exact grants,
wrong secret/ID/subject/queue/operation, time/expiry/revocation and rotated-token
isolation, malformed/bounded inputs and absence of secret reflection. Independent
maintenance consumers use actual packed ESM/CJS plus strict types. Preserve queue/
root tests, every changed runtime source in LCOV >=80% and the existing Codecov
patch target; aim complete branches. Docs/tests/types/lint/build/privacy/pack/
audits, source/main CI, approved main/cd.yml/production OIDC and exact registry/
provenance/consumer qualification precede host adoption. No new stage/token or
service, and no inference of another repository's publish-reviewer policy.
