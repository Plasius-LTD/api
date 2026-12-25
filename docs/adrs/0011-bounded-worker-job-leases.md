# ADR 0011: Optional bounded leased-job controller

Status: accepted for Task91; implementation/release pending.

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
