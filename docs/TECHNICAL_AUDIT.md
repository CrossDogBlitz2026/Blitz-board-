# Technical audit

Review date is December 6, 2026. The baseline is deployed version 26, source commit d27bb91. The review examined the available project conversation and relevant earlier Blitz Board work, the full current source tree and the retained Git history. It exercised fixed snap scenarios, the cross-formation matrix, historical replay fixtures and normal browser workflows. The table separates reproduced findings from design limitations.

## Assessment

| Area | Finding in the baseline | Action or release implication |
| --- | --- | --- |
| Application architecture | Native modules give the football engine clean test entry points. The board controller combines UI, input, drawing, data, film and comparisons, which raises regression risk. | Preserve the boundary with the engine. Split controller responsibilities incrementally and run parity checks along the way. |
| Code quality and delivery | Static assets deploy directly. v26 had no root development entry point, dependency declaration, asset/DOM consistency check or CI definition. | Added Node commands, static asset checks, versioned replay fixtures, a full formation matrix and GitHub Actions verification. |
| Simulation accuracy | Calls, player decisions and outcome probability are represented, with known historical aggregate inputs. The engine knows stock run/pass intent up front. Contact, acceleration and delayed reactions use tuned thresholds. | Build annotated independent film fixtures and implement one true conflict-based RPO before claiming full NFL, college or high school realism. |
| Defensive decisions | Ordinary man could read a nominal sampled position instead of the previously observed receiver position. Inside shade used the field’s absolute midpoint, producing the wrong side on a displaced slot. | Reproduced using a reduced slot on the far side of the field midpoint but inside an HS hash. Coverage v5 now keeps a short history of live releases and shades toward the center of the formation. |
| Gap responsibility | A delayed rusher stayed frozen until the scheduled rush time even when the offense showed a guard key. The ignored fit could matter on the edge. | Reproduced with a .90-second end delay against Stretch Right. Run-fit v4 responds to the key and honors a force job. A pass fixture confirms the same end retains his delay on the dropback. |
| Coverage and exchanges | Match and cap rules include live branch reads, inside vertical priority and release only to reachable help. The primary receiver branch classification is mostly sticky, so late wheel/return combinations are a risk. | Keep the reported post safety and RB-key fixtures. Expand to independent two-threat vertical, wheel and reverse-motion controls. |
| Offensive decisions | The QB uses progression/readiness and a situational policy. Routes are authored, and catch, pressure and run reactions still use generic grades. | Compare selection quality on mirrored pressure/situational fixtures. Add protection-specific read keys and option-route transitions separately from tuning catch likelihood. |
| Blocking and pass rush | Front-aware combos, option read exclusions, slides, help, stunts and puller timing exist. There is no complete biomechanics model or broad coach-signed abuse-case set for custom fronts. | Add ownership and pickup tests covering injuries/substitution as personnel profiles, late rushers, overloads, both 21/12 surfaces and weak-side redirects. Focus on the O-line goal, not only the final gain. |
| Replay isolation | Historical film retained versions in several paths. The drive recorder populated the then-current versions rather than accepting the film’s tuple. | Drive entries now retain the actual tuple. Four serialized v26 fixtures compare positions, events and results against recorded digests. |
| Animation and performance | A single snap generates film on the main UI thread. Worker batches omit frames and the fallback yields. Pointer drawing is coalesced and overview turf is cached. Very large film sets, browser memory and physical touch latency remain unmeasured. | Added exact frame stepping and reproducible benchmarks. Profile mobile draw-to-paint and long runs/script export, then move single-snap generation if trace data warrants it. |
| UI and usability | Separate player, setup and Film panes help keep the field open. Native dialogs, touch input and labeled buttons exist. Canvas assignment editing and overlays need keyboard-only and assistive technology review. | Retain functional drawing and readable layouts. Measure actual touch behavior at pitch zoom. Add text alternatives for selection, assignment and visible coverage. |
| Persistence and exports | Browser-local keys and portable JSON/HTML enable single-coach use. Different entry paths check shapes differently. Long libraries can hit quota. Staff HTML is a static downloaded copy. | Track unified schema/limits, full-workspace export, rollback and conflicts. For team sharing use checked roles and revocable access. |
| Scalability and commercial readiness | Static serving scales readily for individual sessions. Sharing by file has a clear staff demo. Team membership, cloud sync, monetization, observability and school-data policy need distinct service work. | Use a staff-coaches pilot with agreed data boundaries before adding team accounts or billing. Make weekly repeat use the launch evidence. |

## Reproduced cases

| Case | Observable difference | Test |
| --- | --- | --- |
| HS hash man leverage | With the ball on either hash and the slot three yards toward the middle, v26 puts the Mike on the wrong side of the slot in the first .30 seconds. v27 shades toward the formation center. | tests/assignment-discipline.test.mjs |
| Receiver held by contact | The tracker reads a bounded history of the held/displaced target. The chip integration test verifies the Mike stays keyed during the chip and follows after release. | tests/assignment-discipline.test.mjs |
| Stretch Right against delayed edge | Both versions hold before the cue. At .50 seconds the previous end is still at 1.75 yards of depth. The current end has filled to roughly .70 yards while holding outside leverage. | tests/assignment-discipline.test.mjs |
| Prior film compatibility | Four fixed v26 board snapshots retain the same seed, frames, events and result when replayed under the saved versions. | tests/replay-compatibility.test.mjs |
| Coach-reported recurring issues | Tests cover middle safety priorities, DE/OLB on RB, O-line combos, run-fit pursuit and scrape, match exchanges, formation strength and motion. | [Regression map](../KNOWN_ISSUES.md#previously-reported-problems-with-regression-coverage) |

## Measured baseline for development

One warm Node 24.22.3 Linux x64 benchmark run sampled 40 trials per case after eight warmups. These are development measurements for engine work with no DOM or canvas rendering.

| Case | Median | 95th percentile |
| --- | ---: | ---: |
| Mesh Rail vs Cover 1 Press with film | 3.81 ms | 12.34 ms |
| Wing Split Zone vs Sam Fire with film | 1.45 ms | 2.53 ms |
| I Formation Wide Zone vs 4–3 Under with film | 1.45 ms | 2.36 ms |
| Batch of 32 unrendered reps across the three cases | 40.62 ms | 57.58 ms |

Use npm run bench to repeat locally. Measure tap-to-paint, long tasks, memory, drag frames and responsive playback separately on physical devices. Run a mobile smoke test when the board, animation controls, dialogs or input changes.

## Browser verification

The handoff ran a complete snap in a desktop Chrome browser. Frame stepping backed the snap up from 2.47 seconds to 2.45 seconds, then the timeline arrow returned it to 2.47 seconds. At 360- and 753-pixel content widths the film controls occupied their own row, with 44-pixel-high frame buttons and no document overflow. The demo practice install opened with three pinned replays and three staff cards. Game Plan completed 24 matched pairs over 12 charted snaps using the tested calls. Physical iPad Safari, full accessibility review and participating-coach field validation remain release gates.

## Shipping standard

- Local checks require a clean checkout, npm run verify, and UI smoke for the touched workflow. The automated suite probes the dependency-free HTTP server as well as the source.
- Ship reportable version metadata with the exact source and seed used by historical film. Keep the full legal-formation and native-defense matrix repeatable as the stock library grows.
- External validation requires independent coach grading, real-device touch checks, school-data policies, shared tenant authorization and production reliability drills. Those are distinct from the owner-private release.
- Run the pilot from files and controlled, approved access. Prioritize the documented film export and repeatable weekly install over account complexity until a staff demonstrates sustained need.
