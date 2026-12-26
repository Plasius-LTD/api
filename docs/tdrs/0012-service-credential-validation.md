# TDR0012: Credential functional qualification

Derive tests before implementation. Use actual standard issuance and verify its
format/scoping/expiry/revocation/immutability and rotated-record isolation;
never log generated secrets. Strict malformed/unsafe descriptor/command tests
and independent packed ESM/CJS consumers exercise real behavior. Preserve old
queue/root checks, >=80% changed source LCOV and unchanged Codecov target.
Qualification establishes functional interoperability, not a cryptographic
research claim. Source/main CI, approved OIDC CD and registry/provenance/audits
precede any site/worker use.
