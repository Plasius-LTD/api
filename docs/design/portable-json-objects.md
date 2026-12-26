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
