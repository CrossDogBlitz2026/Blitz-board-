# BB-FI-04A · Strict quarterback progression

[Specification](handoffs/BB-FI-04A-CODEX.md) · [Six pinned reps](../examples/strict-qb-review.json) · [Coach walkthrough](../../README.md#compare-hybrid-and-strict-qb-reads) · [Roadmap](../../ROADMAP.md)

**Experimental, fixture-controlled.** Started 2026-12-12 on clean local and remote `codex/practice-period-packs` at `74caaf30767c90110a2c164c2bcf4e0d41da0fc8`. The baseline had 484 passing tests, including the newer [BB-FI-02A movement pilot](BB-FI-02A.md). Package 0.27.0, coverage 17, run fit 11 with explicit 12 pins, blocking 8 and play 6 remain the defaults and supported prior versions.

## What to watch

In the updated app, import the JSON via **Practice → Script settings and sharing → Import script**. Choose **Open on field** and run a rep to the end. Select **Film → QB reads → Show decision on field**. Use **Film → Play breakdown** to jump to earlier rejections. Keep the pins. In the standalone HTML, expand the film and use its event list or timeline. Staff clips sample the board every three ticks. Use the board for exact frame steps.

All six start on the left HS hash at the offense's 30 with seed 33. Review the read, release and outcome separately.

| Rep | Observation | Decision |
| --- | --- | --- |
| 1 | Y Cross vs Cover 3. Hybrid estimates 65% for Y, 97% for RB. | At 1.88 s the back wins the clear-window override. |
| 2 | Same setup and frames through release. Strict estimates 63% for Y against a 60% threshold. | At 1.88 s the QB commits to Y without checking RB. The throw falls incomplete. |
| 3 | Stick vs 3–4 Press. Y's window is tight at 1.28 s. | The next permitted scan takes H at 1.63 s. |
| 4 | Stick vs Cross Dog. Mike closes to 3.96 yd at 1.28 s. | The five-man call permits RB as a hot answer. The lane is clear. |
| 5–6 | Drive vs Double Mug. At 1.58 s H projects to 3.8 yd with room after the catch. | On third-and-5 take H. On fourth-and-10 reject H and read X beyond the marker at 1.93 s. |

## Source audit and design

| Path under dist/ | Existing behavior and boundary |
| --- | --- |
| quarterback.js · readOrder, buildReadPlan, choosePass | Authored and edited priority, seeded readiness and scans already exist. Hybrid evaluates the field and can override order early, under pressure or late. Baseline Y Cross reproduced the override. A coach tag increases first-read priority. Both are valid hybrid choices. |
| quarterback.js · scoutWindows, flightWindow, windowCoverage | Anticipation uses the QB's own called route. Hybrid estimates also consult defender kind, target, match locks, zone help, green-dog status and actual speed. Strict requests one named window at a time and passes only free defenders' current positions, velocities and a shared closing-speed assumption. It bypasses throwReaction, holdingCoverage and keyedTo in scoring. No later normal receiver is sampled to decide eligibility, threshold, timing, fallback or diagnostics. |
| simulation.js · simulate | The existing hot/late branches use the active-rush list, blocker nextThreat and an engagement's future until time. Strict pocket decisions use visible current movement, proximity and engagement instead. The world still adjudicates actual pressure statistics, sacks, tackles, escapes and throw outcomes. The QB's alert can precede the statistical pressure radius. |
| quarterback.js · releasePass, breaksOnPass and simulation.js · resolvePass | Commitment and release are distinct events on the same tick. The engine keeps its flight, placement, defender response and keyed catch/turnover rolls. As before, estimated completion feeds physical resolution. Changing a strict estimate can affect completion even for the same target. Defender access to the pass endpoint and assignment-sensitive outcome rules remain outside this pilot. |
| man-coverage.js · manLeverage | [BB-FI-03A](BB-FI-03A.md) keeps the delayed movement ring for ordinary man coverage. Older playback retains the historical blocking branch. No added reaction delay. |
| coverage.js · declare, readCoverage, matchPlayCall, commit | Existing sample cadence, filtered release velocity, priority of top defenders, locks and wheel help persist. Release filters still consult blocking/path flags. No coverage migration. |
| run-fits.js · readFitKeys and simulation.js · readBackProtection | Guard cues can precede declared flow. Existing persistence, conflict checks, fit and pursuit rules remain. A checking back needs .10 s of confirmed engagement before the green dog. A release can trigger a peel. Neither recognition system was rewritten. |
| rpo.js · observeRpo | The mesh commits once at exchange, with separate give, keep or pull execution. The play v7 selector excludes RPOs, ordinary runs, designed screens, play action, shots and custom-group calls. Unsupported plays retain their original logic and expose qbPolicy.exclusion, also shown where QB review is available. |

### Pilot contract and assumptions

- **Selection.** The explicit replay field playVersion 7 activates strict selection on conventional quick and dropback calls. playVersion 6 and older retain their original behavior. The optional feature has no global switch. Unpinning, saving only a drawing or starting a new comparison uses the normal default. A v7 practice file requires this build or newer. Drives, script storage, workspace restore and staff capture preserve the pin or rendered clip. The worker continues using ordinary unpinned settings.
- **Policy.** strict-progression.js holds an ordered index and a 60 Hz clock. Prepared, reading, unknown, exhausted, committed and terminal states suffice for this pilot. Each rejection advances once. No return to rejected receivers. Missing evidence leaves the read pending. A hot alert can interrupt a wait. Each scan requests at most two distinct candidates. A rejected hot check alone never advances a normal read. No speculative error rolls, global score, all-field desperation throw or new movement rules.
- **Timing.** Keep buildReadPlan readiness and keyed variation. The .105 s scan rounds up to seven ticks. Next eligibility is .17 s for quick response or .25 s otherwise, plus the existing keyed .085 s variation multiplier. Early scans schedule the next check without evaluating an unready normal read. Accepted cues use their delivery tick. In live play the simplified observation is available immediately. Injected tests separate cue and delivery. Pressure may authorize an early alert from .52 s. Existing pressure discard clock, 3.95 s deadline, crossing the line, escape and sack paths bound the possession.
- **Judgment.** The modeled normal thresholds are .48 aggressive, .53 quick or .59 balanced plus keyed variation. A clear window can qualify. Strict rejects lane risk ≥ .47. Closing or late decisions use .27 for aggressive or fourth down and .34 otherwise. Third down allows a short final outlet or a pressured outlet as the pocket closes. Fourth down requires projected conversion, including existing modeled room after the catch. No late ranking of unseen alternatives.
- **Hot rule.** For this pilot only, Slants, Stick and Mesh under automatic five-man half-slide can use a releasing RB outside Empty. The RB must be in the order, free, within the original hot depth/flight limits and above the .45 floor (.36 aggressive). Keeping the back in removes the authorization. The QB considers an unengaged player inside 2.65 yd or moving toward him, with an alert radius of 4.08 yd (4.7 quick) and closing radius of 2.8 yd. These are explicit coaching/model assumptions. No configurable alerts for other concepts yet.
- **Visibility.** Assume visible positions, velocity and contact across the field. Estimate a potential break inside 5.85 yd with a common .20 s model reaction and 8.2 yd/s closing-speed input. This avoids reading hidden roles and ratings. Real occlusion, field of view, human response times, calibration, opponent reads elsewhere and full cognitive or physical recovery remain open. No claim of complete causal perception.
- **Review.** Strict QB rows preserve each actually evaluated normal read or successful alert at its evaluation time. Hybrid rows still show its final scan. The optional onQBDecision callback receives detached records with IDs, permitted candidates, timing, pressure cue, window evidence, reason, advancement or commitment and terminal outcome of the decision. The final football outcome remains separate. No per-frame history is stored. There are at most five review rows.

## Scenario ledger

[Controlled policy tests](../../tests/strict-progression.test.mjs) use a one-second ready time, 1/60 s step, zero seeded variation, balanced response, Y then H then RB unless specified. Open and closed estimates are .72 and .25. [Integrated tests](../../tests/strict-qb-review.test.mjs) use seed 33, own 30 and HS hashes unless stated. Times below are engine ticks. “Same” means no decision divergence in that comparison. A cue is the first available input relevant to that assertion. Historical subsystem controls are identified separately.

| # | Result | Initial condition and first cue | Required decision, prohibited behavior and first divergence |
| --- | --- | --- | --- |
| 1 | Pass | Reps 1–2 at 113. Additional tagged Y then RB order at 113. | Untagged hybrid takes RB, strict Y at 113. Tagged hybrid and strict both take Y despite clearer second RB. No off-order strict throw. |
| 2 | Pass | Covered Y at 66 in the controlled scan. | Advance once at 66. No H access until eligible. |
| 3 | Pass | H due at 81, next scan 87. | Commit to H at 87, never at 81. Stick film advances at 77 and throws at 98. |
| 4 | Pass | H open at 59 while normal read unready. | No window requested at 59. First decision at 66. |
| 5 | Pass | Both alternatives .72 at 60. | First in order at 60. No tie-break by field ranking. |
| 6 | Pass | Switch H and Y before snap. | Controlled choice flips at 60. Stick takes H instead of rejecting Y at 77 on both hashes. |
| 7 | Pass | Y reopens after rejection at 66. | H alone sampled at 87. Same decision despite reopening. |
| 8 | Pass | Change hidden H at 60 while Y is fixed. | Same Y commitment. A getter fails if H is accessed. |
| 9 | Pass | Fixed movement at 60 with man versus blitz, same visible ID. | Same Y, pressure and review. Hidden match, coverage, kind, target, speed and later sampler traps stay untouched. |
| 10 | Pass | Missing Y at 60. | Unknown at 60, no fallback, no advance. |
| 11 | Pass | Cue 66 delivered 70. | Still unknown at 67. First throw 74, no premature read. |
| 12 | Pass | Rep 4, visible Mike and open RB at 77. | Alert takes RB at 77. No other candidate evaluated first. |
| 13 | Pass | Pressure occurs 32, delivered 40. | First possible hot throw 40, no earlier access. |
| 14 | Pass | Disable alert via back protection at snap. | No RB at 40. In Stick, Y replaces RB at 77. |
| 15 | Pass | Tight, obstructed, blocked or slow RB at 40. | Hold at 40. Covered current RB at 60 also cannot bypass the hot floor. |
| 16 | Pass | Third-and-5, H at 95, left hash. | H at 95 via room after catch, no jump to X. |
| 17 | Pass | Same early frames through 95 with third-and-10. | Reject H at 95. First X read and throw at 116. |
| 18 | Pass | Fourth-and-10, same Drive call, both hashes. | Same progression as third-and-10. No short throw or early X. |
| 19 | Pass | Fourth-and-28 Drive vs Zero. Short at 95. | Sack at 115 without invented throw. Escape response on Stick vs Cross Dog starts scramble at 80. |
| 20 | Pass | Single covered read at 60 or no eligible routes. | Exhaust at 60, no revisit at 100. Empty Drive reaches throwaway at 151. |
| 21 | Pass | Actual controlled release at 60. | No second pass at 120. |
| 22 | Pass | Repeat ticks 66 and 87. | No duplicate rejection or commitment. |
| 23 | Pass | Mutate callback data from first decision in each strict pin. | Same film digest and QB review as without diagnostics. |
| 24 | Pass | Request v7 before snap on two RPOs, RB screen, shot, action and run. | Exclusion at setup. Same events, frames, read, RPO and outcome as v6. |
| 25 | Deferred | Matched run/play-action observations. | Separate linebacker perception work. |
| 26 | Deferred | Misleading Counter flow. | No new selectable guard-first policy. |
| 27 | Deferred | Weak alternating flow then stable evidence. | No oscillation experiment in this pilot. |
| 28 | Pass, existing | Palms wheel, seed 27. Trap 43, turn 93. | v12 shades at 93 versus prior coverage, passes at 98 after help. No early release. |
| 29 | Pass, existing | Green-dog check, seed 33. Mike pickup 100. | Rush 107 after sustained pickup. Prior branch rushed at 101. |
| 30 | Deferred | Release after committed green dog. | Source peel identified. No new forced-release fixture. |
| 31 | Pass, existing | Duo Tite, seed 27. Mike still lateral at prior release 42. | Hold double at 42, RG climbs at 43, Mike pickup 56. RT retains RE. |
| 32 | Pass, existing | Pursuit pilot, seed 33. Cut at 94. | Intent turns at 94. Physical reversal at 108 versus original 94. |
| 33 | Pass | Reflected HS QB, route and defender geometry at 60, plus opposite-hash stock calls. | Same reflected choice and timing. Stick 77/98, hot 77, Drive 95/116. No assumption of identical stock geometry. |
| 34 | Pass | Archived pre-edit digests and saved suites at setup. | Same historical frames, events, duration and result. |
| 35 | Pass | Omit version for all six setups. | Same v6 digests. No implicit strict behavior. |
| 36 | Pass | Six pins through serialization, drive, backup and staff capture. | Same version, film and captured clip after restore. No policy migration. |
| 37 | Pass | Same six seeds and setups with frames disabled. | Same reads, events, result and duration. |
| 38 | Pass | Unknown version 8 at import and empty order on field. | Reject invalid import. Empty plan never invents a target and exits at 151. |
| 39 | Pass, Node only | Paired runs below. | No persistent >10% median regression in controlled pairs. Maximum five review rows. Device validation pending. |
| 40 | Pass | Y changed from .25 to .72 at 60, other inputs fixed. | Advance becomes throw at 60. Constant outputs fail. |

## Verification and timing

- Node v24.22.3, Linux x64. `node --test tests/strict*.test.mjs` passed 18/18. `npm run verify` passed 70 asset checks, 502 tests with zero failures and 9,672 standard formation matchups. Existing controls include [Palms](../../tests/palms-wheel.test.mjs), [green dog](../../tests/green-dog-check.test.mjs), [Duo](../../tests/duo-blocking.test.mjs) and [pursuit](../../tests/pursuit-review.test.mjs).
- Additional v7 sweep with seed 33, no frames, 65 quick/dropback concepts × 78 installed defensive calls × both HS hashes. All 10,140 ended with finite yardage. 28,633 trace entries checked for permission, availability, terminal state and a single commitment per actual throw. Maximum five stored review rows. These are software invariants. No independent coach graded the reps.
- Browser automation imported the six pins, opened each on the field, verified the QB summary, row count and decision jump, generated six scout cards and exported standalone HTML. Loaded the downloaded HTML contents offline, opened each film and scrubbed its canvas. Desktop Chromium 1440 px, touch-emulated Chromium 390 px and Linux WebKit 1024 px. Physical iPad Safari, actual Files reopen offline and measured wristband printing remain separate open gates.

Three alternating baseline/current pairs of `npm run bench` on the same host produced the first two columns below (median of reported medians, ms). Mesh Rail increased 24% in those short runs, with individual build medians ranging from 3.72 to 10.17 ms. To investigate, loaded both revisions in one Node process, alternating which ran first for every identical input. Used the same cases and seed formula as the standard benchmark, with 20 warmups then 200 measured pairs per case.

| Stock case | Baseline | Current | Paired baseline | Paired current | Paired change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mesh Rail | 5.21 | 6.47 | 3.435 | 3.472 | +1.1% |
| Split Zone | 2.84 | 2.18 | 1.860 | 1.935 | +4.0% |
| Wide Zone | 3.40 | 3.46 | 2.333 | 2.368 | +1.5% |
| 32 unrendered | 64.92 | 66.34 | 51.435 | 52.906 | +2.9% |

The >10% difference did not persist under the paired check. An additional policy comparison used the six review setups, each run five times per batch with frames disabled, alternating v6/v7 for six warmups and 30 measured batches. Median across three runs was 51.37 ms hybrid and 53.87 ms strict (+4.9%) for 30 reps. Simulated ticks per batch were 5,220 and 5,255. Post-GC heap samples ranged from 8.62 to 8.82 MiB. These short host checks do not establish peak memory, long-session stability or iPad performance.

**Next recommended check.** Have an independent high school coordinator grade Y Cross priority, Stick hot authorization and the two Drive decisions without seeing the outcome first. Record disagreements about the key, timing, conversion estimate or physical result separately. Keep the pilot opt-in pending that review and the existing device gates.

### Follow-up on case 25

[Shared MIKE read](BB-FI-03A.md#shared-hook-shadow-read) now compares delivered keys with the original decisions. Matched initial intents pass in shadow. The live case remains open. No QB policy changed.

### Follow-up on cases 26 and 27

[Counter shadow comparisons](BB-FI-03A.md#counter-and-counter-play-action) now exercise guard-first decisions under misleading backfield movement, alternating pulls and interrupted confirmation. These offline checks narrow the historical deferrals above. Live integration and a selectable philosophy remain open.

### Follow-up on case 30

[Post-commit release](BB-FI-06A.md#green-dog-release-after-commitment) now characterizes immediate reassignment and abrupt redirection on both hashes under a controlled late release. This completes the characterization only. The existing check keeps a back in after pickup.
