# FAQ false-premise policy v1 — owner approval

Approved in project conversation 2026-12-12: “Proceed with Option A — authorize source-grounded false-premise correction while preserving the frozen v1 dataset.”

A correction is permitted only if reviewed evidence directly resolves the same subject, requested attribute and relevant conditions, and explicitly contradicts the premise. Return a concise grounded correction with source reference; never infer an unknown amount, identity, threshold or condition from a related fact. Ambiguous or unsupported facts remain empty under the existing contract. Preserve existing source isolation, privacy, rate limits and fail-closed behavior.

Examples for future regression fixtures (not newly executed):
- M2-U4: mandatory eight Heavy Bus theory lectures can correct an exemption premise if the evidence directly establishes the requirement.
- M4-U3: gear category change only after reactivation can correct the before-reactivation premise.
- M1-U1: cancellation notice hours cannot answer an AED penalty amount; remain empty absent monetary evidence.

Frozen benchmarks/faq-developer-challenge-v1.json and its original expected labels remain immutable. Report original-label results separately from policy-aligned review; do not silently convert conflicts into passes. Any new benchmark version requires explicit versioning and approval. This policy approval is not approval to deploy, merge main, change production or certify model accuracy.

Next: 8.8B.85.3.5.2 exact-span diagnostic tracing for 19 answerable empties; then targeted regression fixtures before runtime corrections.
