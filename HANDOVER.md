# OSAKA 97 — Current development handover

Updated 2026-12-10. Read [master documentation](OSAKA97_MASTER_DOCUMENTATION.md) and [changelog](OSAKA97_CHANGELOG.md) before continuing.

## Checkpoint
Development paused by owner for documentation. Do not resume until owner requests it. Authorized branch feature-faq; application baseline a53056d36ed3deaae811604078ee25f9037cd053. Main baseline ef34e4f49ab704db98474f32f25bd01bac4cb1c1. Documentation commits follow application baseline. Latest implementation 8.7A.1 commit 583fff95d65d5ba91e52a6d7fd8ef99b8963ee5a (worker/faqSearch.ts); 8.7A.2 a53056d36ed3deaae811604078ee25f9037cd053 (tests/faq-search.test.ts).
Last verified completed milestone **8.7A.3 CI verification**, performed read-only during documentation audit: [run 48530472637](https://github.com/oussamakarimou1997/EcoDrive/actions/runs/48530472637), job 149096278980, 102 pass, 0 fail, 485 assertions; Cloudflare check success build d8bff970-9d2b-4305-8eb4-341890b82d14. Runtime exact SHA not verified. No new application code written during documentation.

## Latest live results
[Run 48509473392 job 149089459557](https://github.com/oussamakarimou1997/EcoDrive/actions/runs/48509473392/job/149089459557), 8.6H, 2026-12-10: 19/25 automated (76%), 18/25 strict (72%), 15/22 supported correct, six supported empty, one wrong vehicle, three unsupported correctly empty, zero technical errors. Target 24/25 strict. Earlier strict scores 11/25 then 15/25; original fixed benchmark 25/25 is separate and not generalization evidence. Repeated questions are regression, not independent holdout. Latest vehicle guard has not been live-tested.

| Query | Expected reviewed evidence | Actual |
|---|---|---|
| Which values guide Eco Drive's training mission? | M1 p2 integrity, ethics | empty |
| Which packages are offered for motorcycle learners? | M1 p5 MOT Regular, Flexi, Lumpsum | wrong LMV sentence, automated false pass |
| Which response fields indicate successful CTS lecture attendance entries? | M3 p8 response code and message | empty |
| Where can a learning permit be renewed and is the fee included? | M4 p2 RTA website, extra fee not included | empty |
| What should a customer do if they do not possess the registered mobile number? | M4 p5 ICP link to update | empty |
| What documents are needed for another emirate visa when working in Dubai? | M4 p13 both trade licenses with matching company names and NOC from Dubai branch | empty |
| When should a customer reapply after E-Wallet Account Verification Failed? | M5 p2 wait until wallet funded | empty |

## Exact next unfinished task (when owner resumes)
**8.7A.4 — Real-source vehicle package regression and scoped attribute inheritance.**
1. Reopen worker/faqSearch.ts, worker/trainingSources.ts and tests/faq-search.test.ts at current branch; verify no unexpected code changes.
2. Use actual M1 p5 text: LMV packages Regular, Flexi, Lumpsum, VIP. MOT Regular, Flexi, Lumpsum. HVT, HVB and HME Regular and Lumpsum. Current new synthetic test inserts word packages into MOT span; actual span omits it. Determine whether attribute validator rejects actual MOT evidence. Do not assert failure without test.
3. Add real-source regression proving wrong LMV rejected and correct MOT evidence returned with M1 p5 provenance, not merely empty. Test other vehicle categories and unsupported queries. If needed, implement narrowly scoped attribute inheritance within verified same-page list context without permitting competing subjects or adding fabricated text. Keep direct and AI paths safe.
4. Run exact-head CI, inspect logs and Cloudflare preview check; then rerun live benchmark only after meaningful recovery changes. Manually review all answers. Address six remaining empty cases with generalizable semantic/contextual improvements.
5. Improve benchmark matcher to reject competing vehicle subject even if keywords and source page match; retain historical results. Require fresh holdout before release.

## Safety and continuation
No production changes, merge to main, database migrations, permissions changes, secret changes or R2 writes. Preview only; existing rate/analytics writes during authorized live tests are expected. Verify HTTPS preview hostname and schema gate; stop on 503, do not bypass. Do not use old deployment guide's remote migration instructions. Never expose secrets or personal records. Do not assume build success proves deployed runtime SHA. Owner prefers incremental changes and concise Darija updates, next/check workflow.

## Documentation maintenance
At new conversation start read all three docs, inspect current branch and commit, compare code and CI to checkpoint, identify exact unfinished task. After significant milestone update master, append changelog, refresh this file. Preserve historical facts and label repository verified / project history / inference / unknown. Documentation-only commits may trigger automatic preview CI/build. Verify before claiming completion. Original requirements before earliest Git commit and full historical transcripts remain unrecovered. No new development until owner authorizes resumption.
