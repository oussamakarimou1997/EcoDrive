# 8.8B.85.3.2 — Candidate semantic review and path coverage audit

Baseline application/harness commit e63d1ec35f76f3691c084596d441c8ca2c29de9a; offline run 48958591603. Developer review only, no model calls or new evaluation.

## Critical harness mismatch
The offline script calls rankFAQEvidence (top eight pages) before rankContextualChunks. handleFAQSearch instead uses intentEvidence output directly, with natural-question policy routing and source-family selection. Therefore 28/30 candidate-page presence and 7/30 accepted-page presence are diagnostic-only, not faithful endpoint metrics. Two missing candidate pages M1-A2/A4 cannot yet be attributed to production retrieval. Direct shortcuts precede contextual selection; the harness omitted all eight. M1-A4 cancellation, M3-A2 instructor statuses, M4-A6 visa review, M5-A3 wallet escalation and M4-A4 validity have plausible shortcut routes by static inspection, not executed proof. M5-A3 also risks returning an entire escalation sentence rather than only screenshot details. Other query wording may miss narrow regex triggers.

## Candidate review
Seven answerable cases contain at least one substantively supporting candidate (M2-A1/A2, M3-A5, M4-A4, M5-A1/A2/A6). M2-A1 admits beginner row; M2-A2 admits wrong vehicle, beginner and prerequisite rows; M4-A4 admits learning permit row. M5-A2/A6 admit background-only spans. These are eligibility defects or noise, not observed wrong final answers. Six ambiguous cases admit candidates; ambiguity resolution untested. Twenty unsupported cases admit none in this harness, not endpoint safety certification. Q3 mixed row supports 7 female road hours but exact extraction untested.

## Next execution design
8.8B.85.3.3: add separate path-faithful offline harness, keep baseline report and frozen manifest unchanged. Reproduce actual natural/policy routing and full eligible pool; execute actual handler with isolated read-only empty DB fixture and no Gemini key to observe deterministic shortcuts/abstentions; separately log contextual candidates with actual routing, distinguish model-dependent cases. Do not treat no-key empty as model failure. Record source collection differences and compare to baseline. No application rule changes until this evidence is reviewed. Final live evaluation still required. No independent review or original PDF audit.
