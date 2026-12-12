# BB-FI-05A · Individual athlete profiles in ordinary man coverage

[Original specification](handoffs/BB-FI-05A-CODEX.md) · [Six pinned reps](../examples/man-profile-review.json) · [Coach walkthrough](../../README.md#compare-mike-on-y) · [Roadmap](../../ROADMAP.md)

**Experimental and software-tested. No athlete calibration or independent coaching validation.** On 2026-12-12 the clean local and remote branch `codex/practice-period-packs` started at `27472fc05901d799bbc6f74af659423034effd7d`. That checkout passed 509 tests. It already included [BB-FI-06A](BB-FI-06A.md), beyond the research baseline. Package 0.27.0 keeps coverage 18, run fit 11, blocking 8 and hybrid play 6 as defaults. Experimental pursuit 12 and strict play 7 remain available. Only explicit coverage 19 snapshots enable this pilot.

## Six-play review

In the updated board use **Practice → Script settings and sharing → Import script**. Select the JSON linked above, **Open on field**, then **Run**. Watch M follow Y. Pause the baseline at 1.00 s. On the five experimental pins select **Coverage → 1.00 s** after the snap to jump to the observed read. Step the film to separate the goal from movement. The standalone staff film includes the same cues and a scrubber. It samples every third tick.

Four Verticals against Cover 1, left HS hash, first-and-10 at own 35, seed 27. All six calls and assignments are identical. At tick 60, x is yards right of field center, y is depth downfield from the line of scrimmage. The budget is the seeded ordinary-man speed before arrival limits. Time is the earlier sample delivered at 1.00 s.

| Rep | Factor | Delay | Budget yd/s | Y sample time and location | Mike’s aim | Mike’s position |
| --- | ---: | ---: | ---: | --- | --- | --- |
| 1 · Original v18 | 1 | 11 | 7.29 | 0.82 s (1.54, 3.82) | (1.19, 4.47) | (0.26, 3.29) |
| 2 · Neutral | 1 | inherited 11 | 7.29 | 0.82 s (1.54, 3.82) | (1.19, 4.47) | (0.26, 3.29) |
| 3 · Faster | 1.15 | 11 | 8.38 | 0.82 s (1.54, 3.82) | (1.19, 4.47) | (0.87, 3.60) |
| 4 · Slower | 0.85 | 11 | 6.19 | 0.82 s (1.54, 3.82) | (1.19, 4.47) | (−0.53, 3.17) |
| 5 · Earlier view | 1 | 7 | 7.29 | 0.88 s (1.51, 4.32) | (1.16, 4.97) | (0.26, 3.67) |
| 6 · Later view | 1 | 18 | 7.29 | 0.70 s (1.61, 2.95) | (1.26, 3.60) | (0.25, 2.63) |

Compare 3–4 for different execution toward one goal. Compare 5–6 for different goals under the same travel limit. The modeled observation delay represents delivery of position information. A faster athlete gains no earlier observation. These values cannot grade a real player.

## Source audit and implementation

| Component under dist/ | Finding and decision |
| --- | --- |
| [defense-personnel.js](../../dist/defense-personnel.js) and [simulation.js](../../dist/simulation.js) | Existing position types include NT 5.8 and CB 8.45 yd/s with different anchors. Mike’s saved base here is 7.65. makeOffense can repurpose the RB slot as a receiver. Tactical slots and athlete IDs serve different purposes. makeAthlete keeps role and slot keys, speed × (1 + variation × .104) and anchor + variation × .47. Seed zero gives zero variation. Otherwise the envelopes are approximately ±5.2% and ±0.235. No new rolls. |
| [man-profile.js](../../dist/man-profile.js) | manExperiment binds schema 1 synthetic snapshots to defense slots. Every row has an anonymous sim- ID with 1–8 digits, positive safe integer revision, side, scope, source, resolvedSpeed and resolvedDelay. Alias is optional and restricted to 1–3 uppercase letters followed by 1–4 digits. Identical aliases are allowed. Supplied traits are synthetic. Absence records inheritance from the pinned setup and role. Unique slots and athlete IDs, at most 11 entries. Unknown fields, raw measurements, invalid ranges, stale resolved values and unsupported versions fail validation. No external profile references. |
| [man-coverage.js](../../dist/man-coverage.js) | [BB-FI-03A](BB-FI-03A.md) already had a shared receiver history. Allocate max(11, eligible delays) + 2 at 60 Hz, at most 32 points per tracked receiver. Initial samples hold snap alignment. Each defender reads its own lag and can inspect the prior displacement. Invalid positions yield unknown and hold. Only archived coverage 5–16 retains the blocking shortcut. |
| [simulation.js](../../dist/simulation.js) | Read the selected lag instead of adding it to the original 11/7 ticks. Resolve ability from the saved speed and factor. Apply the factor once to the seeded actor speed only when the executed goal is the actual ordinary-man goal. Keep the existing burst ramp and arrival clamp. Never mutate player.speed, the global actor speed or the defense assignment. |
| [quarterback.js](../../dist/quarterback.js) | Hybrid window scoring uses defender speed for estimated closure. [Strict play 7](BB-FI-04A.md) uses an 8.2 yd/s estimate. Neither reads these profiles. Positions and velocities can change downstream reads. A right-hash control changes throw timing once movement changes. Existing hybrid knowledge assumptions and pass-break targeting remain outside this pilot. |
| [run-fits.js](../../dist/run-fits.js) and [series.js](../../dist/series.js) | Force reach, pursuit ramps, [experimental v12 movement](BB-FI-02A.md) and contact continue to consume the original speed. Series simulates separate snaps with no athlete workload ledger. |
| [situation.js](../../dist/situation.js), [practice.js](../../dist/practice.js), [playbook-backup.js](../../dist/playbook-backup.js) | V19 and replay.manProfiles are required together. Frozen snapshots are rebuilt and checked against the original saved play, never a live athlete record. Pin and drive copies preserve version, revision, explicit settings, inherited values and seed. An ordinary saved drawing has no experiment. Editing a situation or drawing releases its pin as before. Older clients that only accept v18 cannot import v19 pins. |
| [analysis-jobs.js](../../dist/analysis-jobs.js), [staff-install.js](../../dist/staff-install.js), [board.js](../../dist/board.js) | Optional replays parallel the worker setups. The batch chooses seeds. Normal comparisons stay unprofiled. The Coverage dialog adds review bookmarks from manReview, leaving gameplay events unchanged. Staff export captures already simulated positions, labels, cues and results. The exported clips omit anonymous athlete IDs, aliases and profile metadata. |

**Precedence.** Only an ordinary receiver assignment in a supported pass is eligible. Runs, RPOs, screens, other assignments, press or chuck settings, green dogs, special back keys, edge-on-TE rules and drawn steps keep their existing logic. A press setting or path excludes the whole binding even after the press or path ends. Blocking, chip contact and its existing recovery interval, scramble, ball break, catch pursuit and returns take precedence during the snap. The review lists static exclusions and up to 16 state transitions per binding with a truncation flag, plus a one-second sample if active. The optional onManStep callback sends detached evidence per eligible actor step, including ID, slot, target, revision, budget, speed, lag, observation and delivery ticks, decision tick, desired goal, movement endpoints and limitation. No trace array is kept by default. A state transition does not reset the actor.

~~~js
const options = manExperiment(play, [
  { slot: "MIKE", athleteId: "sim-01", revision: 2, speedFactor: 1.15, delayTicks: 7 }
]);
const film = simulate(play, { ...options, seed: 27 });
~~~

The speed factor accepts 0.75–1.25. The delay accepts integer ticks 1–30. These engineering bounds are synthetic. Future measurements need separate raw value, units, method, date, position, uncertainty and mapping version. No overall score, 40-time conversion, strength-to-skill mapping, cognitive error rolls, real roster, automatic substitution, whole-player speed override or new position ratings were introduced. Acceleration, braking, balance, technique, experience and consistency remain distinct future controls.

## Acceptance evidence

[Profile tests](../../tests/man-profile.test.mjs) · [Earlier observation tests](../../tests/man-observation.test.mjs) · [Historical film](../../tests/replay-compatibility.test.mjs). Pass refers to the specified software control. Deferred rows were not exercised.

The integrated fixtures use the six-play setup above on both high school hashes with seeds 0 and 27. For controlled perception, Y starts at (5, 0), gains 0.1 yards per tick, and begins a lateral change of 0.1 yards per tick at tick 20. Mike and Nickel both start at (3, 6) and key Y. Those 160-tick tests isolate intent, with no locomotion or RNG. Comparisons below give the first relevant divergence or specify when no change was permitted.

| Cases | Result | Input, expectation and observed boundary |
| --- | --- | --- |
| 1–2 | Pass | Without a profile and at 1.00× inherited delay, SHA-256 over frames, events, result and duration equals all four pre-change films. No different frame or QB read. |
| 3 | Pass | 0.85× vs 1.15×, same 11-tick feed. Different displacement on tick 1, identical delivered reads and goals through 90. Exact seeded first-step budget checked. |
| 4 | Pass | The turn at 20 first affects the read at 27 vs 38. No earlier break. The stock integrated release first changes visibly on tick 2, so 7 vs 18 first differ at 9. |
| 5 | Pass | Both factors crossed with both delays. Equal factor keeps the same seeded budget. With either factor the shorter lag changes aim and position at tick 9 in stock film. |
| 6–7 | Pass | One Y history, Nickel at 7, Mike at 18 or 30. Mike sees the turn at 38 or 50. The 32-point ring retains preceding displacement across five rotations without a future sample. |
| 8 | Pass | Omitted lag inherits 11 for Mike. Omitted factor inherits 1. Explicit traits remain distinguishable in the pin. |
| 9 | Pass | Invalid x at 20 produces an unknown read and holds (3, 6) only at 27 or 38. The next valid point resumes tracking without fabricating displacement. |
| 10, 21 | Pass | Same observed motion with a hidden blocking flag and a different authored endpoint gives identical 160-tick read histories. No early private cue. |
| 11–13, 15 | Pass | Two distinct athletes share an alias. Swapping row order preserves resolution. Changing ID and alias preserves the film. Seed 0 yields Mike’s base 7.65 yd/s and seed 27 gives 7.28548 before factors. The first-step limit follows the existing key. |
| 14, 16–17 | Pass | Duplicate identity or slot, unknown slot, empty/oversized arrays, long alias, invalid numbers, schema, revision, source, scope or tampered resolution rejected before playback. A v19 replay missing profiles and an older replay carrying them are invalid. |
| 18–19 | Pass | Drawn path, press, chuck, green dog, back key and spy excluded at setup. No profile steps and no film change against each unprofiled control. |
| 20 | Pass for pass break | Right hash, seed 27, 0.85× and 18 ticks. Profile active through 155, pass break at 156, pursuit at 206. Original seeded speed resumes at 156. A separate induced mid-route contact pair is deferred. |
| 22 | Pass | After changing the source from revision 1 at 0.85×/18 to revision 2 at 1.15×/7, old pin retains revision 1 and identical digest. The new film differs. |
| 23 | Preserved | Earlier suites reran v16 Mike stay-in and release and older archived coverage, including their original early blocking response. No retroactive timing fix. |
| 24–25 | Pass | Six practice pins round-trip through JSON, counted drives and workspace backup. Tampered delay fails restore. Restored film and staff clips match. Saved matchup alone uses v18. No athlete ID in staff film. |
| 26–27 | Pass | Full vs headless decision traces, QB reads, event timing and outcomes agree. Mutating callback coordinates has no effect. Worker summaries match. The right-hash positive control releases at 139 baseline vs 125 faster, as in full film. Workers do not return internal traces. |
| 28 | Pass | Both hashes preserve the same causal timing and first physical differences. Differing later windows are permitted. |
| 29 | Limited pass | Sprint times and method fields rejected. No measured-input subsystem or timing-method reconciliation was tested. |
| 30–32 | Deferred | No continuous workload, rotation or once-only charging model. |
| 33 | Pass | Independent worker batches with seed order 27, 0, 27 reproduce both 27 summaries exactly and agree with isolated 0. No accumulating condition. |
| 34–37 | Deferred | No fatigue penalty, recovery curve, engagement cost or mutable baseline. |
| 38 | Preserved | Existing Rip/Liz, match, man, pursuit, strict QB, RPO, protection and run-blocking suites passed. |
| 39 | Pass on test host | Long-delay wrap and host timings below. Long-session and physical iPad resource limits are unverified. |
| 40 | Pass | The actual turn changes intent at 27/38 and the movement factor changes execution at 1. Constant-output implementations fail. |

## Verification and performance

Node v24.22.3, Linux x64. Focused man-profile and man-observation tests passed 27/27. npm run verify checked 71 assets, passed 526 tests with no failures or skips and validated 9,672 formation matchups. An additional comparison against the archived starting checkout covered 124 formation calls vs Cover 1 × both HS hashes × seeds 0 and 27. All 496 neutral-profile pairs matched over 78,924 ticks, including frames, events, result, duration and QB review. The binding was eligible in 264 and excluded in 232 run, option or screen cases.

Browser automation imported all six pins, checked one-second bookmarks, actual module worker results, six printable scout cards, HTML download, and offline scrub of all six embedded films with painted canvases. Chromium 156 at 1440×900 and touch-emulated 390×844, WebKit 26.5 at touch-emulated 1024×768. A separate Chromium worker control reproduced the two distinct right-hash throw ticks. No physical device or paper test.

Three alternating checkout runs of npm run bench produced the standalone medians below. The 32-rep case rose 11.7%, triggering a second comparison with the baseline and candidate in the same process, alternating order per seed, 20 warmups and 200 measured samples. Both executed equal tick totals. The increase above 10% did not repeat.

| Case | Standalone ms, prior → pilot | Paired ms, prior → pilot | Paired change | Measured ticks per version |
| --- | --- | --- | ---: | ---: |
| Mesh Rail | 4.53 → 3.90 | 3.640 → 3.508 | −3.6% | 40,745 |
| Split Zone | 2.07 → 2.02 | 1.454 → 1.464 | +0.7% | 20,405 |
| Wide Zone | 2.79 → 2.93 | 1.813 → 1.826 | +0.7% | 24,449 |
| 32 unrendered reps | 52.04 → 58.15 | 43.430 → 45.007 | +3.6% | 908,489 |

Direct profile benchmark, six pins repeated five times without frames, 6,660 ticks per batch. Three runs each used six warmups and 30 measured batches with rotated order. Median of medians was 53.48 ms unprofiled, 55.63 ms for the review set (+4.0%) and 55.61 ms with all delays at 30 (+4.0%). Sampled post-GC heap was 8.28–8.47 MiB. These short host checks do not establish peak memory, athlete realism or an iPad release standard.

## Future workload contract and next check

No workload is charged. A future explicitly continuous session should key participation by physical athlete and unique snap ID across positions and substitutions. Count live time, travel, acceleration, braking, engagement duration and contact separately. A stationary lineman may still exert substantial effort. Charge a completed snap once. Replay, export, retries, independent repetitions and comparison seeds must not charge it again. Resting athletes accrue no live work. Require supplied elapsed recovery or mark it unknown. CPU time, playback speed and game clock cannot establish recovery. Keep temporary condition and any cognitive effects separate from baseline. No physiological constants or medical, injury, heat-safety or readiness judgments.

**Recommended next task.** Have an independent high school coach review the six one-second clips blind to the labels and judge delivered leverage and travel separately. Record disagreements before expanding traits. Physical iPad Safari navigation, offline reopening of the downloaded Duo pack from Files and measuring a 3.5 × 2 inch Team pass insert printed at actual size remain outstanding.
