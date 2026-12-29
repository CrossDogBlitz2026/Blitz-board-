# BB-FI-08A · Quarterback perception and pressure

[Owner specification](handoffs/BB-FI-08A-CODEX.md) · [Six pinned examples](../examples/qb-vision-review.json) · [Coach instructions](../../README.md#review-qb-vision) · [Observation tests](../../tests/qb-observations.test.mjs) · [Integrated tests](../../tests/qb-vision-review.test.mjs)

## Recheck after the Mesh pilot

At `131be62` on `codex/practice-period-packs`, the full handoff, v8 implementation (`0a4dc32`), [07A reconciliation](BB-FI-07A.md) and six review pins were already present. The results below this section describe the original v8 checkpoint. Play v9 now installs the separate [Mesh choice](BB-FI-09A.md), and the invalid future replay test uses v10.

**Cases 14 and 18.** In the [additional regression](../../tests/qb-vision-review.test.mjs), rep E supplies two identical tracks of Drive against Double A. Both use the same QB launch positions and all eleven aligned defenders. The control receives each captured frame. In the second observation stream the test omits RE during captures 82–102 and restores him at 103. Both delivered views and pressure estimates agree through tick 87. The control first reports RE hot at 88, with a 4.00 yd range. The incomplete view must stay unknown and never trigger hot through tick 108. Both assertions passed. Capture 103 would arrive at 109, after the actual recorded sack. The interruption is a test input. The pin still shows an earlier warning and zero receiver decisions. A live no-warning sack remains unverified.

**07A.** Confirmed the full handoff through section 12, recorded 36-case coverage and the eight original plus eight supplemental examples. Both the formation inspector and structure tests ran alongside QB and Mesh checks. Independent review of Empty fallback rules and TE attachment, physical Safari, offline Duo from Files and the measured 3.5 × 2 inch wristband remain open.

**Fresh checks.** The initial focused run passed 83 tests. After adding the interruption fixture, the integrated QB file passed 13/13. These runs overlap. `npm run verify` passed 77 asset checks, 600 tests with zero skips or failures, and 9,672 standard matchups. This follow-up changed tests and documentation only. Browser results below are from the original run.

**Fresh performance.** Node 24.22.3, Linux x64. Default `npm run bench` medians in ms were 7.82 Mesh Rail, 6.32 Split Zone, 5.75 Wide Zone and 101.17 for 32 headless snaps. Host timings vary. On this same checkout, the 16-snap workload described below, alternating policies with six warmups and 30 timed batches, measured v7 at 56.24 ms for 2,632 ticks (21.37 µs/tick) and v8 at 71.56 ms for 2,760 ticks (25.93 µs/tick). The 27.2% increase exceeded the 10% investigation threshold. Repeating the eight equal-duration, same-release, same-target and same-result cases three times per batch gave 3,705 ticks each and 78.71 vs 97.29 ms (+23.6%). The adapter overhead persists even controlling for play length. Mixed process heap after GC ranged from 8.46 to 8.65 MiB across both checks. Profile capture and pocket evaluation on target hardware before broader rollout.

## Scope and checkpoint

On 2026-12-12 the clean local and remote branch `codex/practice-period-packs` matched at `50ab236d6100190d2710dc696781c427eb9c3f9a`. Application 0.27.0 already had 563 passing tests, 75 static checks and 9,672 matchups. The supplied 549 count predates completion of [07A](BB-FI-07A.md). Coverage 18/19, run fit 11/12, blocking 8, default hybrid play 6 and opt-in strict 7 are unchanged. This pilot adds explicit play 8 only. No migrations, infrastructure or new dependencies.

**07A reconciliation.** The checkout contains the [complete 07A handoff](handoffs/BB-FI-07A-CODEX.md) through section 12, its 36-case record, both sets of eight pins and the two inspector test files. They cover personnel vs alignment, outside-in numbering, discrete passing, front and protection keys, field space, surfaces, gaps, stage availability and motion, unsupported line orders and historical film labels. Both suites ran again in verification. The tied strong3 convention still has no third receiver to redirect in a five-slot tie. New unbalanced assignments, legal eligibility adjudication, vulnerability predictions and independent coordinator grading remain outside that software evidence. No 07A mechanics were redone. No separate 01A or 01B record was found. The 26A edge pilot is present.

## What was reproduced

| Path | Evidence and boundary |
| --- | --- |
| quarterback.js · strictPass, scoutWindows, windowCoverage | Before the patch, QB (0,−5), stationary Y (0,5), defender (0,1), t = 1 s. Flipping only the private engagement field changed lane 1 to 0 and advance to throw. Confirmed in a controlled v7 call. No assertion that every real engagement is invisible. |
| strict-progression.js · observedPocket | Defender (0,−2), velocity (0,−2) yd/s. The same flag removed a hot cue at three yards. v7 otherwise already stripped jobs and used common closing speed. Changing the expiration alone was not shown to change v7. |
| quarterback.js · flightWindow and snap-contact.js | The sampler projects the QB's own landmarks. Chip completion and check-release replace the current sampler. Press/chuck displacement wraps it upon contact. No opponent trajectory sampling was found in flightWindow. Reading a later revision early is prevented by retaining the version and release status at the observation tick. No perfect prediction of future disruptions is claimed. |
| simulation.js · simulate, beginScramble | Live rushers and real contact determine world pressure and sacks. V7 used current geometry and excluded engagements for voluntary pressure. Initial scramble direction also read live defenders. V8 uses delivered geometry for the pressure clock, escape trigger and exit. The original world still handles crossing the line, movement, tackles and the physical sack before a voluntary choice. |
| Other branches | Hybrid ranking retains assignment, speed, active-rush, nextThreat and block-expiry inputs. The exact pass target in breaksOnPass, post-release defense, post-escape pursuit, chip targeting and full protection coordination need separate audits. These are outside the delivered QB pilot. |

## Implementation and assumptions

- In [qb-observations.js](../../dist/qb-observations.js) the sole game setting is a six-tick delay at 60 Hz. Zero delay is a controlled adapter comparison. At tick zero the aligned positions are available immediately, without fabricated velocity. After all defenders move at tick t, only their stable IDs and coordinates are captured. Consecutive snapshots supply displacement per second. A missing previous sample leaves velocity unknown. Proximity can still count, with no extrapolated drift or assumed closing. A missing current view supplies neither an emergency cue nor a window. The ordinary clock deadline still applies.
- An eight-slot private ring holds six ticks, the current sample and a predecessor. Slot order is stable by defender ID. The pocket uses scalar results from the delivered slot. Only an authorized scan or exit requires the frozen detached player view. Own receiver readiness, position and then-installed sampler are captured alongside it. The evaluation projects that own route to modeled arrival. It does not inspect a later release, private defensive state or an unattended route window. The live receiver is rebound for physical resolution only after commitment. No additional RNG or reaction delay.
- The depth display counts markers at least 10 yd deep. A marker at 8 to under 10, or more than three deep, yields ambiguous. These synthetic labels describe geometry and never choose coverage or a route. The adapter assumes the whole field is visible. It models neither gaze nor occlusion. Contact is uncertain, so even engaged defenders remain potential obstacles. This can overstate threats. The current QB location is known to the QB.
- The inherited estimate uses 8.2 yd/s common defender speed, a 0.20 s break assumption, a 29 yd/s ball, 0.23–1.63 s flight and a 0.47 lane cutoff. Pressure uses immediate proximity through 2.65 yd or positive closing. Hot radius is 4.08 yd or 4.7 for quick response, closing 2.8, escape 3.65 and a late threat 4. These are modeling assumptions. The existing xComp formula uses an NFL reference and is uncalibrated for high school.
- [Strict progression](../../dist/strict-progression.js) preserves permitted reads, deadlines, seeded thresholds, conversion checks and hot restrictions. A progressing QB checks one normal receiver, plus an authorized RB alert on Stick, Mesh or Slants with five-man auto protection and a releasing back outside 00. Unsupported shots, screens, action, options and runs keep existing handling and report exclusion. No new high-low or conditional selection rule. Commitment and release have distinct events at the same tick. No separate footwork, recognition errors or throwaway-legality model.
- Film → QB reads shows the current threat onset and arrival, latest delivered picture, evaluated rows, pressure recorded by the world, release and result. V8 allows an empty read review when a sack ends the snap. Practice and drive/backup validators carry playVersion 8. Saved calls store the drawing, so use a pin to retain the policy. Worker summaries expose outcomes and pass time, not a full trace. Exported staff film is a portable rendering, not an editable observation log.

## Coach walkthrough

All six pins are HS left hash, first-and-10 at own 30, seed 27, coverage 18, run fit 11, blocking 8. Under Practice import the linked script, choose Open on field, Run play and then Film → QB reads → Show decision on field. Use Next rep to stage the next example. One second is 60 ticks.

| Rep | Compare evidence with the choice | Outcome |
| --- | --- | --- |
| A · Stick vs Cross Dog v7 | Live RE pressure, RB hot release at 75. | Complete, +15 |
| B · Same v8 | Same frames through 75. Pressure 75 → available 81. Window 76 → available 82. First permitted scan and throw at 82. | Complete, +16 |
| C · Same shell, drawn SS rotation | SS starts 13 yd deep in both B/C. At tick 76 SS is 3.31 deep vs 16.93. The same RB answer is viable. | Complete, +14 |
| D · Stick vs Overload | Scrub to 1.48 s. Y has 3.74 yd projected separation but DT obstructs the lane (0.714). Rejected at 89. H also rejected at 110. | Sack at 115 |
| E · Drive vs Double A | RE cue 82 → 88. Physical pressure 96. Latest available positions are from 102 at sack 108. No receiver decision. The QB did have a warning. | Sack at 108 |
| F · Stick vs 3–4 Under Press | Y rejected at 89. H has 7.57 yd of projected space on the 104 → 110 sample. | Release at 110, incomplete |

## Acceptance evidence

These are grouped tests, not 40 independent test functions. The tables give the expected constraints and actual results. All timing values are ticks. Direct synthetic controls use a neutral roll, explicit strict order, first-and-10 own 30, QB (0,−5), Y (0,5), two deep markers and other defenders away from the lane unless varied. These compress readiness for isolation. Integrated examples use actual readiness and the above pin settings unless specified. Only controls with checked equal prefixes are treated as causal pairs.

| Cases | Setup and expectation | First evidence or decision difference, observed status |
| --- | --- | --- |
| 1, 5–8 | Vary call, man target, defender order, guard private rush, green dog, speed, contact, future and velocity fields with throwing getters. Keep positions identical, including LE in lane and NT closing. | Equal delivered defenders and pocket every tick through 32. Same rejection at 32. V7 flag positive control diverges at 60. Pass. |
| 2–4 | Change one deep marker at 20. One-, two-, three-high, ambiguous and zero-high controls. | Same evidence through 25. New appearance at 26 where geometry crosses bands. No coverage ID or mandatory throw. Pass. |
| 9, 16–17 | Y available, protecting or held. Replace Y sampler at 24 and forbid H sampling. | First read 29 uses sample 23 only. Ready Y throws, unavailable Y advances. No early access to replacement or H. Pass. |
| 10–11, 22 | LE at y = 1, lateral 0.90 ↔ 0.78 at 20. Reverse the pair as positive control. | Equal prefix to 25, evidence differs at 26, choice at 29. Closed with >3 yd separation advances, clear throws. Pass. |
| 12–13, 15, 20 | Same blitz label. LE at (0,−1) moving ±0.05 yd/tick from 30. Y pending, RB authorized. | Closing cue delivered at 30 or 36 for zero/six. Throw at 32 or 36. Receding player produces no alert. Pass. |
| 14 | E, world rush vs delayed positions. | World ends at 108 before observation of contact or a receiver scan. No second decision or delayed tackle. Pass for physical precedence. A sack with no prior perceived warning remains unverified. |
| 18–19, 21, 38–39 | Omit one ID at 23, repeat scans, wrap through tick 499, reject bad delays/IDs and duplicate slots. | Hold at 29, recovered view at 30 with unknown velocity, single throw/release at 36. Stale and future reads unavailable. Frozen observations and trace mutation checks pass. |
| 23 | B/C identical defensive snap positions, SS drawn down in C. | Two-high does not prevent the RE alert. SS differs by sample 76, no forced decision change at 82. Pass. |
| 24–25 | Smash vs Cover 1 and Cover 3, Stick pins. | Existing progression characterized. Smash chooses Y at 107 for both. Dedicated corner high-low and Stick widen/squeeze conflict rules and their paired tests are deferred. |
| 26–27 | Flood and Mesh vs Cover 1 and Cover 3. | Flood checks Y at 119, takes it vs Cover 1 and progresses to Z at 140 vs Cover 3. Mesh starts H/Y at 108/129 in both. Delivered timing passes. These stock looks have different observations. |
| 28, 31 | Verts, RB Screen, Boot, Glance and Bubble RPO, Duo, seeds 0/27. | Exclusion reported. No strict trace or divergence from v6 frames, events, read, RPO or result. Pass. |
| 29 | Stick vs Cover 3 and Cross Dog on third/fourth-and-10. | Against Cover 3 reject short Y at 89 and take Z at 152. Cross Dog permits short RB on third at 96, denies on fourth before sack at 101. Pass. |
| 30 | Y Cross fourth-and-28 escape, Stick empty order, both vs Cover 3. | Right exit at 152 agrees with independently scored frame 146. Empty order discards at 152 on delivered range. Pass. |
| 32 | Stick, Y Cross, Mesh, Drive × Under Press, Cover 3, Cross Dog × HS left/right × seeds 0/27 × v6/v7. | SHA-256 over serialized whole films matched both pre-edit 48-film sets. No divergence. Pass. |
| 33, 37 | Stick vs Cover 1 with v19 MIKE delay and NCB speed records reversed. Add Box edge metadata and run fit 12. | Same decisions and frames. Reordering alone gives identical film. Existing pursuit and coverage suites also pass. |
| 34 | Stick vs Under Press and Cross Dog, both HS hashes, seeds 0/27. | Under Press Y → H at 81/102 or 89/110. Cross Dog Y at 81 or RB at 82. Keeping back removes alert. Pass for mirrored permissions and timing, without requiring identical spacing. |
| 35–36 | Six pins, trace off/on/mutated, full vs headless, worker, saved calls plus replay, practice, drive, workspace, staff film. | No trace, result or release divergence where exposed. Restored film and staff captures agree. Invalid future version 9 rejected. Pass. |
| 40 | Stick vs Cover 3, left hash, seed 27. | Hot lane 0.627 on sample 118 rejected at 124, 0.446 on 125 accepted at 131. Pass incomplete. Pass for decision and execution separation. |

## Verification and performance

- Focused Node run (`tests/qb-observations.test.mjs`, `tests/qb-vision-review.test.mjs`, `tests/strict*.test.mjs`) passed 37/37. Early fixture expectations were corrected for the hot scan gate, the first pressure cue versus the later window, and fresh script IDs assigned during import. The tests now check actual delivery and the imported record through backup. The former invalid v8 control is v9.
- `npm run verify` passed 76 static checks, 582 tests, zero failures or skips, and 9,672 ordinary formation matchups. A separate v8 sweep compared headless with full film for all 124 formation calls against Cross Dog, both HS hashes, seeds 0/27. All 496 pairs matched on result and QB review. 164 used delivered strict and 332 disclosed exclusion. The paired set covered 72,086 simulated ticks per mode.
- Chromium 156 at 1440×900 and touch-emulated 390×844, and WebKit 26.5 touch emulation at 1024×768, imported all six paused reps, opened QB reads, checked the new evidence, row counts and seek times, and compared real module-worker results with full film. Six scout cards and an exported staff file were checked. Each clip rendered and scrubbed offline from the exported HTML in a browser context. This does not certify iPad Files or Safari.
- Node 24.22.3 Linux x64, `npm run bench` on a clean archive of `50ab236` and the updated checkout. Six pairs with order reversed halfway. Medians of per-run medians below. Timings are local and noisy. Default workloads never enable the adapter.

| Default workload | Before ms | After ms | Change |
| --- | ---: | ---: | ---: |
| Mesh Rail | 4.245 | 3.955 | −6.8% |
| Wing Split Zone | 2.055 | 1.960 | −4.6% |
| I Wide Zone | 2.560 | 2.610 | +2.0% |
| 32 headless reps | 48.895 | 51.335 | +5.0% |

**Experimental cost remains above the 10% investigation threshold.** The first eager prototype took 46.80 vs 32.05 ms per 16 snaps. Replaced per-tick frozen object trees with fixed private storage, ID-indexed displacement and lazy frozen views. Final headless comparison used Stick, Mesh, Flood and Y Cross × Cross Dog and Under 3–4 Press × seeds 0/27, HS left, alternating policy order. Three runs of six warm-ups and 30 measured batches per version gave the following median of medians.

| Policy | Ticks per 16 snaps | Median ms | µs/tick |
| --- | ---: | ---: | ---: |
| v7 | 2,632 | 30.53 | 11.60 |
| v8 | 2,760 | 35.65 | 12.92 |

V8 took 16.8% longer overall, about 11.3% more per tick. Some play lengths changed, including Flood vs Cross Dog at seed 0 (113 → 230 ticks). Restricting to the eight cases with equal duration, release time, target and result code, repeated three times each, gave 3,705 ticks apiece. Across 50 paired trials after ten warm-ups v7 took 40.70 ms and v8 44.85 ms (+10.2%). V8 profiling showed work in capture and pocket evaluation. Duration alone does not explain all of the cost. No unique bottleneck was established. In the mixed runs post-GC heap samples every six batches ranged 8.33–8.55 MiB and ended at 8.38–8.39 MiB. This is whole-process sampled use, not a device limit or proof of no leaks. No observation history survives the snap. The option remains experimental.

**Open checks.** No independent coaching validation or scientific calibration occurred. Validate perceived pressure near engaged linemen and check the alert timing with a coordinator. Measure the same pinned workload on a physical iPad before expanding policy access. Physical Safari navigation, offline Duo reopening from Files and the actual-size 3.5 × 2 inch Team pass wristband remain release gates. No merge or deployment. Recommended next engineering work, subject to approval, is to measure false hot triggers against matched engagements and evaluate a visible-contact rule while profiling the delayed adapter.
