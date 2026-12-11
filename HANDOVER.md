# OSAKA 97 — Current development handover

Updated 2026-12-11. Read [master documentation](OSAKA97_MASTER_DOCUMENTATION.md) and [changelog](OSAKA97_CHANGELOG.md) before continuing.

## Checkpoint
Authorized branch feature-faq; latest application/test commit 2e1b624aa31b0bd40873691aa6a0bd688e2d7b5f. Main historical baseline ef34e4f49ab704db98474f32f25bd01bac4cb1c1.



## 2026-12-11 — 8.7C.63 checkpoint (regression benchmark 25/25)
- 8.7C.24–29: wallet full-handler abstention regression 8daf7f76 (122 pass, 1 fail); scoped directWalletReapplication 6165fefa; safety tests a6029020; CI 48554792037: 125 pass, 0 fail, 638 assertions. Preview build 65cdec5e-2d05-4ed9-979c-e7186afc9604 succeeded.
- 8.7C.31–32: rerun failed-jobs request initially rejected on successful workflow; owner reran manually. Live job 149206445314: 24/25, wallet recovered, CTS duration empty.
- 8.7C.33–39: CTS duration audit, abstention regression 43abf231 (125 pass, 1 fail), directCTSDuration 6b45b343, safety tests 3df53aa; CI 48565237836: 128 pass, 0 fail, 658 assertions. Preview build d57d7a7c-e400-4393-b140-109d81e35ddf succeeded.
- 8.7C.41–43: owner reran benchmark; live job 149223265682: 24/25, CTS duration recovered, CTS attendance empty.
- 8.7C.44–50: CTS attendance audit, abstention regression 813de704 (128 pass, 1 fail), directCTSAttendance 60d073cc (129 pass, 664 assertions), safety tests 356c4911; CI 48570351960: 131 pass, 0 fail, 678 assertions.
- 8.7C.51–53: preview build 2293e303-8262-4a96-985d-d01ba2f7bc35 succeeded; single-job rerun succeeded via connector. Live job 149243326066: 23/25 (92%), 20/22 supported correct, values and LMV no-home-country-license empty, zero wrong, 3/3 unsupported rejected, zero technical. CTS attendance recovered.
- 8.7C.54–56: reviewed sources and existing validators support values M1 p2 and LMV 20 hours M1 p11. No direct recovery for either; AI abstention, timeout or retrieval failure can yield empty, actual live cause not proven. Full-handler regression commit 4316096c1bfa613221db665fab42d2df9cfa3b37; CI 48574335617: 131 pass, 2 expected fail (answer vs empty), 682 assertions.
- 8.7C.57–58: application commit 6531c56f3005a62df4742134aca6c92f00899144 adds directStableReviewedAnswer before legacy direct/procedural paths. Narrow explicit query and exact reviewed sentence patterns, contextual validation, training/non-managed filter and exactly one matching row. CI 48723349079: 133 pass, 0 fail, 690 assertions; both exact answer/reference regressions pass with mock AI abstention and zero AI calls.
- 8.7C.59–60: test commit 2e1b624aa31b0bd40873691aa6a0bd688e2d7b5f adds four safety/approval tests. [CI 48724096261](https://github.com/oussamakarimou1997/EcoDrive/actions/runs/48724096261/job/149777288958): 137 pass, 0 fail, 713 assertions. Exact commit preview build 5453f126-57fd-4450-b009-3c71a61a46a1 succeeded.
- 8.7C.61–62: [live job 149779326656](https://github.com/oussamakarimou1997/EcoDrive/actions/runs/48535264144/job/149779326656) succeeded. All 25 logged outcomes reviewed: 25/25 strict (100%), 22/22 supported correct, zero missing/wrong/technical, 3/3 unsupported rejected. Values exact M1 p2 and LMV exact M1 p11 returned keyword mode. Prior recoveries retained. Repeated regression set, not independent holdout; runtime SHA unverified. Narrow exact-pattern recovery is brittle to wording/source changes; helper negatives do not guarantee rejection across every fallback path or conflicting nonmatching evidence.
- Next 8.7C.64: verify documentation CI, then prepare a fresh independent holdout from reviewed sources, excluding previous benchmark questions and near duplicates, freeze expected answers/references and unsupported cases before execution; verify runtime version and release safety separately. No production release authorized.

## Exact next unfinished task
**8.7C.64 — Documentation CI verification, then fresh independent holdout preparation.**

## Safety and continuation
No production changes, merge to main, database migrations, permissions changes, secret changes or R2 writes. Preview only; existing rate/analytics writes during authorized live tests are expected. Verify HTTPS preview hostname and schema gate; stop on 503, do not bypass. Do not use old deployment guide's remote migration instructions. Never expose secrets or personal records. Do not assume build success proves deployed runtime SHA. Owner prefers incremental changes and concise Darija updates, next/check workflow.

## Documentation maintenance
At new conversation start read all three docs, inspect current branch and commit, compare code and CI to checkpoint, identify exact unfinished task. After significant milestone update master, append changelog, refresh this file. Preserve historical facts and label repository verified / project history / inference / unknown. Documentation-only commits may trigger automatic preview CI/build. Verify before claiming completion. Original requirements before earliest Git commit and full historical transcripts remain unrecovered. Development resumed by owner; continue incrementally within authorized scope.
