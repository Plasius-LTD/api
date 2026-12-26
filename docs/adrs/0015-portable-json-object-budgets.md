# ADR0015: Portable bounded JSON-object entry

Status: accepted for implementation; publication/adoption pending.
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
