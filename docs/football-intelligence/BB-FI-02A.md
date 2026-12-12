# BB-FI-02A · Pursuit and force recovery

[Original specification](handoffs/BB-FI-02A-CODEX.md) · [Seven pinned reps](../examples/pursuit-motion-review.json) · [Coach walkthrough](../../README.md#compare-pursuit-and-force-recovery) · [Roadmap](../../ROADMAP.md)

**Experimental.** On 2026-12-12 the clean local and remote branch `codex/practice-period-packs` started at `35a05eaccc993e0f972c87f1a1e30b2c336333c8`. This included BB-FI-03A after the supplied baseline. Package 0.27.0, coverage 17, stock run fit 11, blocking 8, play 6. The baseline checkout passed 469 Node tests. No dependencies, new service, schema migration or new random draws.

## What changed on film

On a cut inside, the nickel correctly gives up replacement force at 1.567 s. Version 11 immediately reverses him. Version 12 preserves his movement toward the sideline as he brakes. The decision time stays fixed on both HS hashes.

Use the JSON in **Practice → Script settings and sharing → Import script → Open on field** in this build. Run and pause each rep. In **Run review** select the cut, shed, missed shoulder or replacement event and step through Film. The event marker shows the recorded event point, which can be the player's position. The card cues describe the aim and velocity at the selected instant. The standalone staff export samples at 20 Hz and rounds positions. Use board Film for 60 Hz checks.

| Reps | Coach check |
| --- | --- |
| 1–2 | Gun Doubles Toss Sweep vs 4–2–5 Tampa, own 30, first and 10, left HS hash, seed 33. Follow N at 1.55–1.80 s. After the cut he aims into the alley about 0.38 yd left and 0.48 yd deeper. Original lateral velocity changes from +7.75 to −5.01 yd/s in one frame. Experimental velocity changes from +7.74 to +7.27. First left step at 1.80 s. |
| 3–4 | Identical cut and top speed. Quick and gradual acceleration/braking move the first left step to 1.73 and 1.88 s respectively. |
| 5–6 | Toss Crack vs 4–3 Over Tampa 2. RE sheds H at 1.83 s with +0.59 yd/s lateral velocity. The turn-up allows him to recover outside leverage at 2.25 s. On the stretch he needs 4.91 yd in 0.52 s and cannot get there even at top speed. Select the missed-shoulder cue to locate that target. |
| 7 | N starts widening behind a blocked RE at 1.32 s. Check his actual position outside the lane at 2.02 s when the engine credits replacement force. Will still owns the cutback. |

Grade assignment timing, plant, width, shoulder and recovery separately from gain. Keep the replay pins. Unpinning opts out. Builds predating the pilot reject v12 replay imports. The exported standalone film needs no app update.

## Source audit and boundary

| Path | Evidence and treatment |
| --- | --- |
| dist/simulation.js · makeSampler, travel | Piecewise routes use an exponential .09 s launch. Waypoints can change direction abruptly and endpoints hold. Generic travel limits displacement alone. Receiver breaks, QB readiness, authored geometry, motion and standard travel were left intact. |
| dist/run-fits.js · readPerimeterSupport, readFitGoal and dist/simulation.js · simulate | Returning an active helper to the alley clears the replacement flag. The next step used generic travel. Reproduced on tick 94 with both hashes. In v12 a participant keeps bounded movement after his target changes. The assignment still comes from the existing fit rules. Contact owns every blocked tick. A marked force shed resumes from the measured velocity. |
| dist/run-fits.js · advanceRunPursuit, canReachForcePoint | v11 already bounded vector changes at speed divided by .20 s. The scalar forecast discarded transverse speed. From (0,0) at (0,8) yd/s, cap 8, goal (2.3,0), the old estimate allowed 2.4 yd in .4 s. The actual old step finished at (1.721,.445), .731 yd away. v12 rejects that deadline and reaches the target tolerance in .60 s. |
| dist/run-fits.js · recoverForce, readPerimeterSupport, inPositionForForce | Project the shoulder from current runner position/velocity and fit geometry. Test a free approach, rank eligible helpers by simulated arrival, and retain the original physical leverage checks. A one-time missed recovery event carries the projected point, time left and distance. A forecast alone grants no credit. Existing blocked, gap, drawn-path, automatic-role and cutback checks remain. |
| dist/defense-personnel.js · DEFENDER_TYPES | Unchanged NT 5.8, S 8.2 and CB 8.45 yd/s, including the existing seeded speed adjustment in makeAthlete. No recognition or discipline multiplier. |
| dist/situation.js, practice.js, playbook-backup.js | Explicit experimental runFitVersion 12 accepted for pinned practice and drives. Default stays 11. Existing setup, version fields, seed, IDs, legacy paths, drive and staff capture carry the comparison. v12 excludes pass, read option, RPO and historical short-field execution. |

### Physical model and assumptions

- dist/pursuit-motion.js accepts position, measured velocity, a single desired point, physical bounds, contact status, limits and a step. Intent carries the permitted observation. No route sampler, future carrier path, DOM, RNG or hidden play object enters the step. Existing reads and the bounded open-field lead in pursuitPoint are unchanged. The lead is an aim, with no promise of interception.
- One free pursuit technique approaches and settles. Velocity direction is separate from body facing. Acceleration, braking and turn limits in yd/s² share one elliptical budget in the player's travel frame. Braking uses the sum of post-step velocities at 1/60 s. End-zone and sideline correction is separate from ordinary movement. The live field extends 9.9 yd beyond each goal with x bounded by ±26.65 yd.
- The standard profile divides effective speed by .20 s for propulsion and .24 s for braking. Optional defender pursuitProfile values quick and gradual use .16/.16 s and .26/.32 s respectively. Turn uses speed divided by .24 s for all three. The helper accepts independent limits. Profiles are fixture settings, with no production ratings UI. All values are modeling assumptions.
- Forecasts step the same integrator toward a fixed point with the current velocity. Reach means within .10 yd by the last whole tick in the available window. At most 63 ticks cover the existing 1.05 s maximum. A changing lane or new block can invalidate the forecast. One scratch state is reused during a projection. The existing broader live leverage test includes a 1.12 yd radius and lateral and depth checks.
- Optional simulate option onPursuit receives detached id, time, from, previous velocity, goal, limits, position, velocity, speed, desired and actual directions, limiting reason and settled status. No trace is stored per frame. A zero vector means no travel direction. Full body orientation, balance, specialized footwork, pre-snap velocity transfer, collision physics and traffic remain outside this pilot.

## Acceptance evidence

[Physical fixtures](../../tests/pursuit-motion.test.mjs) and [replay fixtures](../../tests/pursuit-review.test.mjs) group the numbered criteria into 15 tests. Pass is limited to the stated software fixture. Measurements below are independent of football calibration.

| # | Status | Evidence or limit |
| --- | --- | --- |
| 1 | Pass | First step from rest at 24 yd/s² gives .4 yd/s. |
| 2 | Pass | 75 diagonal steps reach and respect the 8 yd/s cap. |
| 3 | Pass | First velocity (.24,.32) aims at (18,24). |
| 4 | Pass | At tick 10, 24 yd/s² advances farther than 12. |
| 5 | Pass | 6 yd/s with braking 12 stops on tick 30. |
| 6 | Pass | Same discrete stop covers 1.45 yd. |
| 7 | Pass | 8 yd/s stops farther than 6 with equal braking. |
| 8 | Pass | Halving braking increases stopping distance. |
| 9 | Pass | 180° target retains +7.8 yd/s on first step. |
| 10 | Pass | 90° turn builds lateral speed within the combined budget. |
| 11 | Pass | 45° retains more forward speed than 90°. |
| 12 | Pass | Diagonal launch and turns share one vector budget. |
| 13 | Pass | Intent changes on tick 94 while N continues outward. |
| 14 | Pass | Repeated fixed goal remains settled through tick 180. |
| 15 | Pass | Rest has finite zero direction. Body facing is deferred. |
| 16 | Pass | Off-axis approach settles with bounded steps. |
| 17 | Pass | Lowering cap from 8 to 3 gives 7.8 on the first braking step. |
| 18 | Pass | Missing goal, invalid position, velocity, limits, bounds and step give finite fallback. |
| 19 | Pass | Reflected positions agree across 180 ticks. Separate film checks cover both HS hashes. |
| 20 | Pass | Blocked helper adds no displacement. RE position track matches pre-shed film. |
| 21 | Pass | First free step inherits measured contact motion and stays below one quarter of top speed. |
| 22 | Pass | Four Verticals film, including route positions, agrees across versions. |
| 23 | Pass | Drawn cut, keeper film and explicit alley holds retained. |
| 24 | Pass | Safety substituted at nickel on both hashes still moving outward at the cut, reverses at tick 108. |
| 25 | Pass | Toward target reaches tolerance in 20 ticks versus 26 from rest. |
| 26 | Pass | Crosswise needs 36 ticks and away needs 47. One tick less fails each forecast. |
| 27 | Pass | Turn-up rep restores outside shoulder on tick 135. |
| 28 | Pass | Wide rep produces a miss and pursuit without a speed boost. |
| 29 | Pass | Rep 7 credit follows actual arrival. No credit on the cut inside. |
| 30 | Pass | Will remains in left B at depth 1.32. |
| 31 | Pass | Counter box and wrong-arm differ. RE spills and SS replaces. |
| 32 | Pass | Scrape review film matches across versions. |
| 33 | Pass | Kick-out, wrap and back release timestamps match. |
| 34 | Pass | Bubble and Glance controls retain film and decision events. |
| 35 | Pass | Seed 12 stretch runner and pursuing RE both clear 31 yd. |
| 36 | Pass | Both pre-edit v11 film digests, archived suite, pinned scripts and restored drives pass. |
| 37 | Pass | Repeat simulations agree for all seven seed-33 pins. |
| 38 | Pass | Mutating trace copies leaves film digest unchanged. |
| 39 | Pass | All seven unrendered runs agree on events, duration and outcome. |
| 40 | Deferred acceptance | Node time and memory sampled. Experimental batch exceeds the 10% investigation threshold. Physical iPad budget still unverified. |

## Verification and performance

- Node v24.22.3 Linux x64. Targeted tests passed 15/15. npm run verify passed 69 asset checks, 484 tests and 9,672 standard matchups. An additional v12 sweep ran 48 formation runs × 78 installed defenses × both HS hashes at seed 33 without frames. All 7,488 yielded finite yardage. All 184,016 traced movement steps had finite output and respected the combined upper bound. No boundary correction occurred in that sweep. The unit fixture exercises it separately.
- Browser automation imported all seven pins, checked the opposite directions of N between 1.55 and 1.60 s, jumped to the 1.83 s miss, generated seven scout cards, exported HTML, then loaded its contents offline and scrubbed each canvas. Chromium at 1440 and touch-emulated 390 px, Linux WebKit at touch-emulated 1024 px. No hardware Safari, Files reopen, paper or independent coach test.
- npm run bench ran three alternating baseline/current pairs on the same host. Median of the three reported medians in ms follows. These are stock v11 timings. Host variation is substantial.

| Case | 35a05ea | Pilot build, defaults |
| --- | ---: | ---: |
| Mesh Rail | 4.05 | 3.97 |
| Split Zone | 2.18 | 2.08 |
| Wide Zone | 3.24 | 2.74 |
| 32 unrendered | 50.24 | 49.96 |

The first focused timing showed an approximately 23% batch increase. Per-play isolation found the wide Toss Crack ran 4.05 s in v12 versus 2.30 in v11. The other five durations were unchanged. We removed per-projection-tick trace allocations and added early rejection for impossible distances.

Reproduce with `node --expose-gc scripts/benchmark-pursuit.mjs`. Each run alternates versions for six warmups and 30 measured batches of five repeats of reps 2–7. Across three runs the median batch rose **43.45 → 49.84 ms (+14.7%)**, while simulated ticks rose **3,790 → 4,315 (+13.9%)**. Median cost per simulated tick was **11.46 → 11.55 μs**. Sampled post-GC heap ranged from 8.09 to 8.40 MiB with no sustained increase in this short check. This does not measure peak memory or long-session behavior. Keep the pilot opt-in. The next recommended check is to grade the longer stretch path and recovery with a coach, then repeat the timing and offline walkthrough on a physical iPad before considering a default change.
