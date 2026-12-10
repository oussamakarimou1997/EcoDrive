# OSAKA 97 — Current development handover

Updated 2026-12-10. Read [master documentation](OSAKA97_MASTER_DOCUMENTATION.md) and [changelog](OSAKA97_CHANGELOG.md) before continuing.

## Checkpoint
Authorized branch feature-faq; latest application/test commit 1fd93a701c903ce70d567987b43040fc45360097. Main historical baseline ef34e4f49ab704db98474f32f25bd01bac4cb1c1.

## 2026-12-10 — 8.7C.1 checkpoint (repository and live logs verified)
- 8.7A.12: package scope regression eed2299bd3ea35e7f732172e37c20440ea2af4f7; CI 48535081724: 104 pass, 516 assertions.
- 8.7A.14: benchmark vehicle matcher b69ec97ba333dd6577c9654419c2f6908c74ceb5; CI 48535264271 passed. Benchmark jobs 149112817329 and 149116488909 both 18/25 strict, seven supported empty, zero wrong, three unsupported rejected, zero technical. Second run after successful build; exact runtime SHA unverified.
- 8.7B.1: direct package path supported LMV only; AI rejection suspected, not proven. 8.7B.2: 213dff7124b1705b2ddc667b727e5117c2f8b30d adds directVehiclePackages before existing direct/procedural paths, requiring narrow query shape, unique reviewed row and contextual validation. 8.7B.3: 1fd93a701c903ce70d567987b43040fc45360097 adds two tests for all five vehicle subjects, exact references, no AI and rejection of ambiguous/unreviewed/unsupported evidence.
- 8.7B.4: [CI 48538988065](https://github.com/oussamakarimou1997/EcoDrive/actions/runs/48538988065) 106 pass, zero fail, 549 assertions. Preview build c05293c5-4bbe-4586-849c-9803d5283194 succeeded. 8.7B.6: [live job 149126346223](https://github.com/oussamakarimou1997/EcoDrive/actions/runs/48535264144/job/149126346223) 19/25 strict (76%), 16/22 supported correct, six empty, zero wrong, all three unsupported rejected, zero technical. MOT exact answer MOT Regular, Flexi, Lumpsum. M1 p5, keyword mode. All 25 logged outcomes reviewed against known expected evidence. Runtime SHA not independently verified; repeated regression set is not independent holdout.
- Remaining: M1 p2 values; M3 p8 CTS response fields; M4 p2 renewal location and fee; M4 p5 registered mobile; M4 p13 working in Dubai other-emirate visa; M5 p2 wallet funded before reapply. Next 8.7C.2: diagnose actual reviewed evidence and pipeline gates for these six, add real-source regression tests before targeted fixes. Target >=24/25 strict, fresh holdout before release. No production changes authorized. Narrow package recovery and strict benchmark matcher have limited query/vehicle coverage; do not generalize beyond verified cases.

## Exact next unfinished task
**8.7C.2 — Diagnose six remaining empty answers.** Inspect actual reviewed source and pipeline, test each failure before targeted fixes. Preserve safety gates and existing regression coverage.

## Safety and continuation
No production changes, merge to main, database migrations, permissions changes, secret changes or R2 writes. Preview only; existing rate/analytics writes during authorized live tests are expected. Verify HTTPS preview hostname and schema gate; stop on 503, do not bypass. Do not use old deployment guide's remote migration instructions. Never expose secrets or personal records. Do not assume build success proves deployed runtime SHA. Owner prefers incremental changes and concise Darija updates, next/check workflow.

## Documentation maintenance
At new conversation start read all three docs, inspect current branch and commit, compare code and CI to checkpoint, identify exact unfinished task. After significant milestone update master, append changelog, refresh this file. Preserve historical facts and label repository verified / project history / inference / unknown. Documentation-only commits may trigger automatic preview CI/build. Verify before claiming completion. Original requirements before earliest Git commit and full historical transcripts remain unrecovered. Development resumed by owner; continue incrementally within authorized scope.
