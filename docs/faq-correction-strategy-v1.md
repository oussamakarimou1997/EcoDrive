# 8.8B.85.3.5 — Correction strategy and technical diagnosis

Baseline: 9b4616b39324324b4c7ebf5b7db58f00c993780b; 61-row path-faithful report and semantic review v1. Static code inspection of worker/faqSearch.ts; no new execution or runtime changes.

## Verified failure stages
All 19 empty answerable rows reach precise contextual routing and have the expected page in the eligible pool. Eighteen have an expected-page ranked chunk but no accepted expected-page chunk; this does not establish that the exact required span was ranked or why validation rejected it. M1-A2 lacks an expected-page ranked chunk; inspect segmentation, lexical matching and cutoff before validation. No evidence of missing source-page retrieval in these 19 cases.

| Case | Eligible count | Expected page ranked | Expected page accepted | Investigation |
|---|---:|---|---|---|
| M1-A1 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M1-A2 | 2 | false | false | Trace segmentation, scoring and rank cutoff |
| M1-A3 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M1-A5 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M1-A6 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M2-A3 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M2-A4 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M2-A5 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M3-A1 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M3-A3 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M3-A4 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M3-A6 | 6 | true | false | Trace exact span and validator/scoped-context decision |
| M4-A1 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M4-A2 | 3 | true | false | Trace exact span and validator/scoped-context decision |
| M4-A3 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M4-A5 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M4-A6 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M5-A4 | 8 | true | false | Trace exact span and validator/scoped-context decision |
| M5-A5 | 8 | true | false | Trace exact span and validator/scoped-context decision |

## Confirmed code paths
- M1-U1: directTrainingAnswer cancellation branch matches cancellation words without distinguishing AED penalty from notice duration; direct return bypasses contextual validation. Add attribute/unit guard and tests for monetary requests vs notice, including positive and negative paraphrases.
- M2-U4: directTrainingAnswer lecture branch can match required/mandatory/how many and return mandatory count without resolving requested exemption. M4-U3: proceduralAnswer gear/reactivation regex ignores before/after polarity. Both return grounded facts but conflict with frozen unsupported labels. Owner policy required; do not silently relabel or change engine.
- M2-A6: natural=false/precise=false in observed route (verify natural flag from report: false); handler initializes chosen to ranked.slice(0,4), permitting whole-page keyword output without key. Diagnose conversion intent and constrain natural factual questions to scoped evidence; preserve legitimate keyword/live searches and no-key fail-closed behavior for precise requests.
- M2-A1/A2, M5-A2 and Q3: inspect row-level vehicle, experience, stage, condition and gender binding; do not accept page-level co-occurrence as proof. Q3 mixed row needs exact 7-hour female extraction, not merely selection of the entire row.
- Existing validator uses scoped-context decision first, then conservative token anchors and explicit conditions; exact rejecting predicate per case remains unverified. Do not loosen global anchors or add benchmark-specific hardcoded answers.

## Owner decision (blocking runtime correction)
A (recommended): permit concise source-grounded correction of an explicitly false premise only when the same subject and requested attribute are directly resolved, with no invented fact; missing monetary amounts, personal details, or genuinely unknown facts remain empty. Preserve v1 labels and report conflicts separately; any revised evaluation policy/dataset requires explicit versioning and approval.
B: retain strict frozen empty behavior for unsupported cases, including false-premise questions; define how to distinguish these from valid negative questions. Neither option approved yet.

## Ordered execution gates (proposed)
1. Owner policy decision; verify preceding documentation CI.
2. Add diagnostic-only exact-span trace for all 19 cases (segmentation, rank, scoped decision and rejection reason), verify no runtime behavior change; capture targeted regression fixtures before fixes.
3. Correct attribute/polarity shortcut guards and conversion fallback in small isolated changes, with positive/negative and unseen paraphrase tests; retain security and source isolation.
4. Correct evidenced candidate/validator defects incrementally, including row scope; no broad relaxation. Re-run existing regression suite and frozen path-faithful challenge, compare immutable reports.
5. Separate model/preview evaluation, Q3 final extraction, original PDF verification and release authorization remain later gates. No production or main changes.

No tests newly executed in this planning step. Previous 447/447 regression result and 61/61 diagnostic execution are historical evidence, not proof of proposed fixes.
