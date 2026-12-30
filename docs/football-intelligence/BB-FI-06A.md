# BB-FI-06A · Rip/Liz hook exchanges

[Owner specification](handoffs/BB-FI-06A-CODEX.md) · [Six pinned reps](../examples/rip-hook-review.json) · [Walkthrough](../../README.md#review-ripliz-hook-exchanges) · [Roadmap](../../ROADMAP.md)

**Implemented and software-tested. Independent football review pending.** On 2026-12-12 the clean local and remote branch `codex/practice-period-packs` both pointed to `44e551030a17bc891058a3f7b30a80940b2ea027`. That checkout passed 502 tests and included [BB-FI-04A](BB-FI-04A.md), beyond the supplied 484-test baseline. App 0.27.0 uses blocking 8, run fit 11 with opt-in 12, hybrid play 6 with opt-in strict 7. New snaps use coverage 18. Version 17 and earlier keep their previous allocation and Film events.

## What changed on the field

Empty Mesh, Rip/Liz, first-and-10 at own 35, seed 27. Import the six pins under **Practice → Script settings and sharing → Import script**. Choose **Open on field**, run a rep, then tap a timed **Coverage** event. Step a frame either way. For each pair, Mike starts on H on the left high school hash and Will starts on H on the right. F is the displayed label of slot Y. These are controlled looks with fixed helper landmarks. The last pair also changes F's alignment and route.

| Reps | Key frames at 60 Hz | Read the play |
| --- | --- | --- |
| 1–2 | 33, 53, 88 | At 0.55 s the first hook walls H. At 0.88 s the helper is too far. At 1.47 s the helper is free, about 3.23 yards across and 1.61 deeper. The first hook releases and works home. |
| 3–4 | 53, 88, 93, 98 | Same H route. The helper is 12 yards deep at the landmark. At 1.47 s he is still out of range. He turns to F at tick 93. On the next read the carry sees him occupied. No transfer before release of the ball at 1.75 s. |
| 5–6 | 33, 53, 108 | The helper already has F. At 1.80 s he is close enough to H but still occupied. H is 13.71 yards from the first hook’s landmark laterally. The carry ends and the Film event shows the helper on F. Neither hook owns H. Both are still within roughly 3.2 yards of H in the left example. That is a gap in assignments. It does not prove a viable throw. |

The exported staff film samples every third tick. Use the in-app pins for exact responsibility links. Judge the key, ownership and leverage before watching the result.

## Investigation and rule

- **Working behavior.** In the original checkout both hashes kept H through the overlap with distant help and transferred him at tick 88 with reachable help. No early release was reproduced in these stock-rule examples. All six pinned frame sequences remain identical. Changes to normal event wording are intentional.
- **Confirmed allocation defect.** In v17, the first wall in the array won an overlap even when the other landmark scored better. Equal receiver scores inherited track insertion order. Identical physical samples produced different assignments at tick 30. In v18, carries and transfers have priority. Remaining Rip/Liz wall candidates use the existing landmark score across eligible pairs, then stable defender and receiver IDs. Each wall and threat can win once within this step. This does not enforce exclusive ownership on deep caps, brackets or ordinary man coverage.
- **Confirmed override defect.** With Will's match check set to off, his zone was still a wall. V17 let Mike transfer H to him at tick 90. V18 requires two opposite installed Rip/Liz wall jobs. A man assignment, incompatible check, match lock, block, prior occupation, reservation or insufficient leverage prevents an automatic transfer. Ordinary zone attention after the carry expires remains possible.
- **Confirmed reporting defect.** A turn back and another crossing produced three actual transfers and only two notes. The old recordPass set used the same three IDs for the entire snap. V18 reports explicit hook decisions, retaining one last state key per hook. A later return creates a fresh event. A fresh zone focus alone no longer creates a handoff note for an installed hook.
- **Coaching assumption.** Automatic acceptance and commitment share a read. Both hooks are assumed to see the same current track, contact, alignment and already established distribution under their shared check. A same-cycle reservation prevents duplicate ownership. It cannot establish physical readiness. The engine represents that shared distribution through prior focus and installed match locks. It does not model sight lines, calls, noise, differing interpretations or delayed teammate messages. Same-tick transfer was not itself a reproduced defect. The selector never samples the future opponent path. Upstream route eligibility still uses path presence, blocking, chip and hold flags. Different nonempty route endpoints were tested by changing the final landmark while holding delivered movement fixed. Full perception isolation remains unverified.

### Current dependencies

| Source | Decision boundary and preserved behavior |
| --- | --- |
| [coverage.js](../../dist/coverage.js) | startCoverage builds installed jobs once. readCoverage starts after 0.12 s and samples at intervals of at least 0.073 s, normally five ticks. declare smooths measured velocity. matchPlayCall and commit take priority, including the seam push. Legacy cap reads remain separate. |
| [coverage-reads.js](../../dist/coverage-reads.js) | readZoneAssignments builds current threats. assignWalls and planHooks use prior assignments and a tick-local decisions map before recordRead changes focus. readPoach and readWheelHelp retain their own in-phase and vertical tests. recordPass remains in use for other calls and old pins. |
| [simulation.js](../../dist/simulation.js) and [situation.js](../../dist/situation.js) | HOOK_EXCHANGE_VERSION gates the policy. Reads follow current receiver motion and snap contact, before defender travel. No hook resolution after throw, scramble or loop termination. The existing travel step executes intent with seeded effective speed. The pilot applies no displacement and consumes no rolls. |
| [man-coverage.js](../../dist/man-coverage.js) | [V17 ordinary man](BB-FI-03A.md) still uses its delayed position ring. The zone pilot imposes no second reaction delay. |
| [protection.js](../../dist/protection.js) and [run-blocking.js](../../dist/run-blocking.js) | passOff, sortTwists and scanForHelp retain slide, owner, contact and proximity gates. Duo plans, calledClimber, shoulder control, climb timing and stay calls remain separate. |
| [run-fits.js](../../dist/run-fits.js) and [motion.js](../../dist/motion.js) | readSpillSupport, readPerimeterSupport, scrapeExchangeGoal and [v12 pursuit](BB-FI-02A.md) retain their own control, readiness and recovery rules. Set motion can reset automatic checks. Fixed, drawn and held responses stay separate. No new communication service. |

**Geometry.** All thresholds are existing model assumptions in yards and seconds. A crossing track has absolute lateral speed at least 2.25 and at least 0.68 times positive vertical speed. The prior route must be at most 11.8 deep. At more than 5.7 lateral yards from home and signed offset × lateral velocity above 1.8 the hook looks for a transfer. The projected x uses 0.33 seconds of measured velocity capped at ±3.1 yards. It must be less than 4.6 from the receiving landmark and closer than the current offset. Physical reach uses the current receiver position within 3.8 laterally and 3.6 vertically, with no block. This rectangle does not guarantee subsequent movement or a breakup. If help fails, an inward crossing at depth at least 1.9 stays eligible through 13.2 lateral yards. The pursuit goal extends at most 10.75 from home during the wait. A settled receiver returns to normal wall scoring.

**Trace.** Pass an optional `onHookExchange` callback to `simulate`. Each change has a snap-local source, recipient, receiver and decision-tick ID, scheme and version, observed and available ticks, state, reason, before/after responsibilities, observed position and velocity, range flags, actor positions and intended goals. The proposed direction is always source to recipient for the named receiver. Nulls indicate no observation, no compatible hook or no new wall goal. Retained, committed, released and unknown are outcomes of the read. Movement and play outcome come from subsequent frames. No staged message queue, hidden acknowledgment, probability or extra timer. Array payloads are copied. Only state transitions generate reports. No callback history enters the engine or the replay schema.

## Verification ledger

[New tests](../../tests/rip-hook-exchange.test.mjs) · [existing Rip/Liz controls](../../tests/rip-crossing.test.mjs). Each tick below is the first available decision sample unless a separate time is shown. Direct fixtures use the left look, Mike at (5, 5), Will at (−5, 5), landmarks (±8, 8), speeds 7.65 and 7.5 yd/s. H starts at (5, 4) moving left at 6 yd/s at tick 30 and reaches (−2.5, 4) at 90 unless varied. These samples test intent only. Positions stay fixed until physical execution in the integrated tests. No RNG is involved in the isolated reads. “Preserved” denotes existing regression coverage rerun in verify. It does not claim a new paired experiment. Unlisted divergence means no difference was expected or found in the compared decisions.

| Case | Status | Available evidence, expected movement or decision, forbidden result and first difference |
| --- | --- | --- |
| 1 | Pass | Free Will, tick 90. Take H once and send Mike home. No remote pickup. Integrated pairs 1–2 commit at 88. |
| 2 | Pass | Will at (−15, 8) at 90. Mike still aims at H. No transfer. Deep pins first differ from ready in ownership at 88. |
| 3 | Pass | Will blocked at 90 and 95. Mike carries instead of the free-control transfer at 90. |
| 4 | Pass | Will has RB at x −9 from 30. Preserve him at 90. In pins 5–6 F remains his key even in range at 108. |
| 5 | Pass | Explicit man on RB from setup or installed match lock at 90. No switch to H. Match-off also retains H with Mike where v17 transferred at 90. |
| 6 | Pass | Remove H’s track at 90. Unknown cue with null observation tick. No invented transfer or extrapolation beyond the missing sample. |
| 7 | Pass | Called endpoints −16 and +12. Same samples, goals and reports through tick 100. No anticipation of either endpoint. |
| 8 | Pass within scan model | Last scan 95 at x −1.35. New x −1.85 presented at 99. No read until 100, then take H. Independent delayed message delivery deferred. |
| 9 | Pass | At 90 H stops at x 0.5. Mike keeps ordinary focus. No crossing transfer. |
| 10 | Pass | Will owns H at 90. Velocity reverses at 100. He stays on H until the return overlap at 150. No early reversal of ownership. |
| 11 | Pass | H and RB have equal crossing tracks. Mike selects H at 30, Will gets H at 90. No double assignment to Will. V17 selected RB when reversed. |
| 12 | Pass | Reverse tracks and defenders independently. At 30, drawn landmarks ±3 and settled H at x 1 favor Mike in either order. V17 could give Will the job. |
| 13 | Pass | Repeat the tick 90 sample at 95. No second transfer, event or reversal. |
| 14 | Pass | At 210 Mike passes H to Will again. Both versions change responsibility. Only v18 records all three decisions at 90, 150 and 210. |
| 15 | Deferred | No interval between reservation and commitment. Block present at the decision is covered by 3. |
| 16 | Pass | Both outside reach at 90. Mike’s x goal stops at −2.75, his actual x remains 5. No teleport or implied successful coverage. |
| 17 | Pass | At 120 x −5.5 exceeds the carry limit. Mike releases without transfer. At 108 in reps 5–6 only the actual helper–F link is highlighted. |
| 18 | Pass | Remove only the block at 100. First change from the repeated unavailable sample at 95 is a committed transfer. |
| 19–20 | Deferred | Locked-man exclusion passed in 5. Banjo and its same-direction or vertical fallback are outside this pilot. |
| 21 | Partial | [Box](../../tests/trips-bunch-coverage.test.mjs) kept the inside cap on switch verticals until corner help. A dedicated late Box wheel pair is deferred. |
| 22 | Preserved | Same file, Trips verticals on both hashes. Opposite safety locked on No. 1, No. 3 at 3 yards at 0.45 s and 6.7 at 0.85 s. No false handoff. Wheel split also holds 0.45 s after the split cue. |
| 23 | Partial | [Green dog](../../tests/green-dog-check.test.mjs), both hashes. When Mike drops the edge stays on the releasing back. Confirmed pickup delays rush by at least 0.10 s. Separate post-commit peel test deferred. |
| 24 | Preserved | [Empty motion](../../tests/empty-motion.test.mjs), seed 27. Set RB shift updates Box at −1 s with a speed-limited nickel. Hold, live and fixed controls prevent an automatic full reset. |
| 25 | Preserved | [T/E](../../tests/stunt-pickup.test.mjs), Verts vs Cover 3, seed 33. LG retains NT when LT is distant. Trade only within 1.35 yards in the preceding frame. LG takes the loop later. A drawn set prevents the trade. |
| 26 | Preserved | [Duo](../../tests/duo-blocking.test.mjs), pinned Even, Odd and Tite. Keep the double when Mike scrapes. Release on the downhill fit after the older premature climb time. Preserve shoulder control and the down defender. |
| 27 | Partial | [Perimeter force](../../tests/perimeter-force.test.mjs), seed 33. Free SS on Toss Crack holds force with no replacement. Blocked end on Toss allows nickel to widen before establishment. Separate pending-help versus still-effective original pair deferred. |
| 28 | Preserved | Same Toss fixtures. The inside plant returns help to the alley within 0.40 s of widening. A later Y block removes established help at the loss event. No permanent force credit. |
| 29 | Preserved | [Scrape](../../tests/scrape-exchange.test.mjs), mirrored Even Over. Clear the guard and meet the keeper after the read. On the give fold only after separation, after 0.60 s. No automatic role swap at mesh. |
| 30 | Pass | Each pair swaps Mike and Will on opposite HS hashes. Same decision states at 53 and 88, 98 or 108 respectively. No requirement for identical coordinates across different athletes. |
| 31 | Pass | SHA-256 of frames, events, result and duration for all six v17 films matches 44e5510. Archived versions, [ordinary man](../../tests/man-observation.test.mjs), [v11/v12](../../tests/pursuit-review.test.mjs) and [strict QB](../../tests/strict-qb-review.test.mjs) ran in verify. |
| 32 | Pass | All six, seed 27. Trace off/on film hashes match. Mutating callback arrays in batch does not change decisions, events, duration or outcomes. |
| 33 | Pass within worker API | Same six. Full vs unrendered traces and results agree. Analysis job and actual browser worker results match film. The worker emits summaries only, so no direct worker-internal trace claim. |
| 34 | Pass | Six pinned scripts round-trip through export/import, drive and workspace backup. Restored digests and staff captures match. Existing saved-play suite passed. |
| 35 | Partial | Import rejects an invented defender ID. All six logs end before the throw. No staged messages exist to replay. Arbitrary malformed internal actors and deliberate post-terminal injections deferred. |
| 36 | Pass on test host | See timing and state bounds below. Long-session and physical device performance remain open. |

## Test runs and limits

- Node v24.22.3 on Linux x64. Focused `node --test tests/rip-{hook-exchange,crossing,wheel}.test.mjs tests/man-observation.test.mjs` passed 31/31. An initial new assertion used base speed, ignoring existing seeded variation. It was corrected to use the effective player speed. No movement code changed.
- `npm run verify` checked 70 static assets, passed 509 tests with zero failures or skips and validated 9,672 formation matchups. An additional experimental run-fit 12 sweep of 48 runs × 78 installed defenses × two HS hashes at seed 33 produced finite yards and spots in 7,488 cases.
- Compared all 124 formation calls against ripLiz and under34RipLiz on both HS hashes at seed 27. Zero frame differences in 496 v17/v18 pairs. Seven observed commits all had current recipient reach and a single receiving hook. Maximum six trace events per snap in this sweep. The behavior differences require the controlled conflict and override fixtures.
- Browser automation exercised import of one six-rep script, Coverage seeks, actual module worker results, six scout cards, staff HTML download and offline playback from exported content. Chromium 156 at 1440×900 and touch-emulated 390×844, WebKit 26.5 at touch-emulated 1024×768. All six timelines sought to 1.20 s with painted canvases. Physical iPad Safari, reopening from Files offline and measuring a 3.5 × 2 inch Team pass insert at actual size are still release gates.

### Performance

Three sets of separate-process `npm run bench` medians flagged both run cases above the proposed 10% investigation threshold. These cases do not use Rip/Liz. Wall time varied across processes, including a 7.20 ms Wide Zone sample in a later standalone run. Rechecked the final code and clean baseline in one process, alternating which version ran first at identical seeds, 20 warmups and 200 measured samples per case. The slowdown did not reproduce under paired measurement.

| Case | Initial median of three runs, baseline → pilot, ms | Final paired medians, ms | Paired change |
| --- | --- | --- | --- |
| Mesh Rail | 4.60 → 4.09 | 3.396 → 3.518 | +3.6% |
| Split Zone | 1.95 → 2.28 | 1.618 → 1.434 | −11.4% |
| Wide Zone | 2.55 → 2.96 | 1.936 → 1.908 | −1.5% |
| 32 unrendered reps | 52.54 → 50.43 | 45.225 → 45.393 | +0.4% |

The direct pilot benchmark alternated coverage 17 and 18 on the six pins repeated five times without frames, 4,775 ticks per batch. Three runs of six warmups and 30 measured batches gave a median of medians of 44.00 → 43.86 ms (−0.3%). Post-GC heap samples were 8.36–8.52 MiB. This measures short host runs, with no claim of peak memory or iPad performance.

**Next recommended task.** Ask an independent high school coordinator to grade the original hook, first moment of playable help and release limit on the six reps before seeing the outcome. If the grade disagrees, separate a leverage problem from an incorrect assignment. Keep the device gates open. No merge, deployment or new chapter is part of this milestone.

## Green-dog release after commitment

At 829c82b on codex/practice-period-packs, [the existing pins](../examples/green-dog-coach-review.json) test pickup and early release. For the new [paired experiment](../../tests/green-dog-peel.test.mjs), run `node --test tests/green-dog*.test.mjs`. Use Four Verticals against the 3–4, check protection, rush OLB in DT slot assigned to RB, both HS hashes, seed 33. The drill uses the setups from reps 1 and 4 with current defaults (coverage 18, run fits 11, blocking 8, play 6). Practice imports retain their original coverage 16 and play 5 pins.

**Stock path.** The ordinary pickup sets tookBlock. The [check](../../dist/simulation.js#L1467) closes instead of releasing when a blocker later loses contact. On the left, Mike pickup and rush begin at ticks 100 and 107. On the right they begin at 89 and 96. Treat each hash as its own pair. The edge waits for the minimum .10 s confirmation. Stock instrumented film equals untouched simulation on both hashes. No post-pickup release occurred in these calls.

**Controlled intervention.** A private Node module copy expires the same block at tick 108 or 109 before the protection read. One back remains a blocker. The other changes to the existing route sampler from the actual release point with no immediate displacement. No changes to the defender read, contact resolver, movement or QB deadline. Both films match stock through the prior frame. At the read, the recorded positions, velocities, blocker links and ball match across branches. Loss of contact alone leaves the rush active. On release the [reader](../../dist/simulation.js#L1031) sees the private blocking flag, restores DT → RB and changes goal and movement that same tick. The first distinct RB movement arrives one tick later. Exactly one rush and one peel event occur. This isolates a causal risk under forced release. It does not demonstrate a reachable stock check bug.

**Physical execution.** At tick 109 the left edge changes vertical velocity from −7.94 to +7.23 yd/s and the right from −7.94 to +7.93. The ordinary travel step respects distance but has no redirection budget. RB separation grows from 4.31 to 4.42 yards left and 1.43 to 1.56 right. At 112 it is 4.49 and 1.92. These are center distances, not coverage grades. The back-man landmark can protect depth. Neither the assignment link nor distance establishes successful leverage. No tackle or completion requirement.

**Scope.** 04A #30 now has a reproducible characterization. 06A #23 remains partial for live applicability. 03A #17 still needs a delivered release cue. Next compare a shadow peel based on visible back movement and sustained disengagement against a stationary back and a new pickup. Assess redirection independently before authorizing a new live protection choice. No change to installed check rules, archived film or physical release gates.

**Verification.** 18 focused checks passed including ten new cases. npm run verify passed with 655 tests, no failures or skips, 77 static assets and 9,672 formation matchups. No runtime change or independent coach validation.

## Visible green-dog recovery

At d5fdbdd on codex/practice-period-packs, the [offline recovery drill](../../scripts/green-dog-shadow.mjs) now compares the late-release intervention above with continued protection. See [tests](../../tests/green-dog-peel.test.mjs). Reproduce with `node --test tests/green-dog*.test.mjs`. No application, practice pin, stock check closure or replay version changed.

**Scope and assumptions.** One already committed rush OLB (DT slot) keyed to RB. Start from recorded position, realized velocity, rush target and speed at tick 108, before forced disengagement at 109. Only detached QB and RB coordinates and visible RB contact are delivered, with zero or six ticks of delay. Contact is modeled as visible based on the observed block pairing. No access to the back's protection flag, planned route, expiry or future possession. Missing observations are explicit. One or seven slots plus a prior point, anchor and saturated count bound memory.

**Decision.** While free of contact, require at least two consecutive predominantly outward intervals at 2 yd/s or more and at least 0.25 yd of net widening from the start of that sequence. Movement toward the center, a slow step, missing information or another pickup resets confirmation. A confirmed peel restores the back responsibility once, even if later evidence goes missing. Aim 0.42 yd inside and 0.72 yd above the delivered back marker, borrowing existing back-man offsets. No prediction of the future route. These settings describe a flat-release experiment, not universal key techniques. A back moving laterally to a new pickup can still fool it.

**Execution.** Reuse BB-FI-02A stepPursuit, default pursuitLimits, 60 Hz and situation field bounds. Preserve current velocity across the decision. This is an isolated free-space projection against recorded tracks. No feedback into contact, QB choices or ball flight. The caller must end at edge contact, scramble, throw or dead ball. Ownership, direction and separation are measured separately.

| Comparison | Observed result |
|---|---|
| Synthetic mirrored tracks | Back starts moving at tick 20. Equal decisions and positions against stationary control through 20 + delay, peel at 21 or 27. Actual motion is still toward the pocket then, reversing later within the 65-tick drill. Hidden flag and returned trace mutations have no effect. |
| Missing sample, renewed pickup, invalid point, slow drift | No premature peel. Fresh displacement is required after interruption. |
| Left HS hash, seed 33 | QB throws at 113 before sufficient release movement. No peel through 112 at either lag. |
| Right HS hash, seed 33 | Release cue at 115, peel at 115 or 121. At 126 the rusher is still traveling toward the QB end at 2.14 or 4.75 yd/s. RB separation 1.73 or 2.10 yd. Stop before throw at 127. |
| Continued protection | Neither hash peels. Right-side renewed contact at 111 is delivered at 111 or 117. |

**Remaining limits.** Live defensive logic still sees the private flag in the forced intervention. No automatic live peel change is authorized by these examples. Crossing the formation, vertical release, changing targets after a peel, concealment and short-lived lateral protection slides require more evidence. Keep independent coach, iPad Safari, offline Files and measured print checks open.

**Verification.** 24 focused checks passed. npm run verify passed with 661 tests, no failures or skips, 77 assets and 9,672 matchups. No runtime performance or physical device claim.

## Second pickup versus flat release

At 4f5fd57 on codex/practice-period-packs the [offline reader](../../scripts/green-dog-shadow.mjs) treated widening as final once movement cleared 0.25 yd. A back stepping laterally 0.125 yd per tick from tick 20 qualified at 21, then picked up another block at 24. The edge had already peeled. With six ticks of delivery delay those events arrived at 27 and 30. The old read never reconsidered that premature peel.

**Change.** Before committing, check visible teammates at or farther outside than the back within 1.35 yd, borrowing the protection contact distance as an uncalibrated proximity assumption. This is a possible pickup only. No rush flags, protection intentions or future paths enter the read. One boolean or unknown joins the same delayed sample as movement and contact. The list contains up to ten visible positions excluding the reader. An explicit empty list means a clear view. Missing or malformed views interrupt confirmation. Contact resets pending movement, while uninterrupted widening past a teammate can use the accumulated evidence. Already committed peels and movement budgets remain unchanged.

**Controlled comparison.** Run `node --test tests/green-dog*.test.mjs`. The [paired fixtures](../../tests/green-dog-peel.test.mjs) mirror both directions with the edge at (±1, 0) rushing at 8 yd/s toward the QB. A teammate stands at (±1.6, −0.875). From (±1, −2), both backs widen to ±1.5 by tick 23. At 24 one stays there in contact, the other passes the teammate at ±1.625 without contact. Despite differing hidden flags and teammate order, decisions, velocity and positions agree through 23 or 29. At 24 or 30 the edge keeps rushing on pickup and begins braking toward coverage on clearance. With a clear view and no teammate in the way the first peel remains 21 or 27. Tests also cover invalid samples, re-confirmation, the reach boundary and a defender behind the back. The existing two-hash intervention now supplies all ten teammate positions. Its recognition and timing checks still pass.

**Limits.** Controlled slides use synthetic coordinates, not a new stock protection call. Static proximity can hold a genuine release too long or miss a second blocker approaching from outside the radius. No occlusion, post-peel transfer or live change. The live check closes on pickup and the forced-release flag dependency remains. Keep both 03A #17 and 06A #23 partial pending wider evidence and independent review.

**Verification.** All 30 focused checks passed. npm run verify passed with 667 tests, zero failures or skips, 77 assets and 9,672 matchups. No runtime change or independent coaching validation.
