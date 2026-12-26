# ADR0012: Optional opaque scoped service credentials

Status: accepted for Task95; implementation/release pending.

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
