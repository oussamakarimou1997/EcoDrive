# OSAKA 97 — Current development handover

Updated 2026-12-10. Read [master documentation](OSAKA97_MASTER_DOCUMENTATION.md) and [changelog](OSAKA97_CHANGELOG.md) before continuing.

## Checkpoint
Owner authorized development resumption. Authorized branch feature-faq; latest application/test commit 689e73a4f890e370242133a6c4d26e58fabc103e. Main baseline ef34e4f49ab704db98474f32f25bd01bac4cb1c1.

2026-12-10 — 8.7A.4–8.7A.10 (repository/CI verified): actual M1 p5 motorcycle span omits package heading. Regression 495a157ae473aef8ef518fbe430f009b6a8aca2c confirmed validator rejection (CI 48533584845: 102 pass/1 fail). Scoped contiguous known-package list inheritance 546a2e64067740a275b61477147923a99f90191b resolved validator rejection; CI 48533923218 blocked API test with HTTP 429. Test-only clock isolation c44b3cd9e02bf7e5020ddd2a4fe7d3c6a6c45d64 preserved runtime limits; CI 48534130235 confirmed exact MOT answer and page, but expected PDF title was wrong. Assertion correction 689e73a4f890e370242133a6c4d26e58fabc103e passed [CI 48534401757](https://github.com/oussamakarimou1997/EcoDrive/actions/runs/48534401757): 103 pass, 0 fail, 492 assertions. Mock AI API regression returns verbatim MOT Regular, Flexi, Lumpsum. with Training Module - 1 v.1.pdf page 5. No live verification yet; other vehicle list cases and unsupported package cases still need dedicated coverage. Runtime limits unchanged.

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

## Exact next unfinished task
**8.7A.12 — Extend real-source package regression coverage.** Test LMV, HVT, HVB, HME and unsupported vehicle/package queries; verify no inheritance across unrelated sentences or fabricated spans. Then improve benchmark matcher to reject competing vehicle answers, verify exact-head CI and preview build, rerun live benchmark and manually review all answers. Address six remaining supported empty cases. Require fresh independent holdout before release.

## Safety and continuation
No production changes, merge to main, database migrations, permissions changes, secret changes or R2 writes. Preview only; existing rate/analytics writes during authorized live tests are expected. Verify HTTPS preview hostname and schema gate; stop on 503, do not bypass. Do not use old deployment guide's remote migration instructions. Never expose secrets or personal records. Do not assume build success proves deployed runtime SHA. Owner prefers incremental changes and concise Darija updates, next/check workflow.

## Documentation maintenance
At new conversation start read all three docs, inspect current branch and commit, compare code and CI to checkpoint, identify exact unfinished task. After significant milestone update master, append changelog, refresh this file. Preserve historical facts and label repository verified / project history / inference / unknown. Documentation-only commits may trigger automatic preview CI/build. Verify before claiming completion. Original requirements before earliest Git commit and full historical transcripts remain unrecovered. Development resumed by owner; continue incrementally within authorized scope.
