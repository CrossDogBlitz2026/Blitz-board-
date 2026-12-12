# BB-FI-07A · Offensive formation inspection

[Supplied handoff](handoffs/BB-FI-07A-CODEX.md) · [Strength and space pins](../examples/formation-structure-review.json) · [Walkthrough](../../README.md#inspect-a-formation) · [Extension tests](../../tests/formation-structure.test.mjs)

## Complete handoff · 2026-12-12

The full [v1.0.0 specification](handoffs/BB-FI-07A-CODEX.md) supersedes the excerpt at `9704c5f`. That checkpoint was the local and remote starting point for this extension on `codex/practice-period-packs`. It already included BB-FI-26A, BB-FI-05A, the first eight review pins, 549 passing tests and 75 asset checks. The earlier baseline and measurements are retained below. No standalone 01A or 01B implementation was verified.

**What changed.** The existing report now shows measured width, depth, spacing, backfield, modeled gaps, line status, player instructions and motion stages. It labels current interpretation and original film versions separately. Previously a request without a resolved motion sample could present the starting lineup as the snap. It now reports the missing stage. Invalid samples do not change the drawing. Inspection is on demand and read-only.

**What the checks mean.** Two right-side receivers plus two on the left can produce a tied pass count, a left coverage key, a right run-front key and a right slide with WILL declared. None overrides the others. In `coverage.js`, `formationRead` uses the hash for a tied count. In `motion.js`, `matchReceiver` prefers right on ties for `strong3`. Current `bookJob` can call it for explicit match keys. With five skill slots a tie cannot include a No. 3. An explicit SS lock had no third target on 2×2 and resolved to H on 3×1. The implementation difference is real. No incorrect active reassignment was reproduced. A synthetic six-receiver input to the helper only characterizes its convention. No gameplay correction is warranted by these tests.

**Surface and timing.** `runFitPlan` supplies numeric gaps and front strength. With two comparable extensions, a difference through 0.15 yd goes to the receiver-role count, right on equality. An off-line TE can extend the planner surface. The board's y ≥ −0.71 line test and optional outside eligibility evidence stay separate. When no evidence is supplied, legal eligibility is unknown. Off-line support, offensive line order and the existing board warning are descriptive. The inspector withholds gap output for a nonstandard line or multiple TE extensions on one side. It has no tackle-over assignment model.

QB labels use descriptive bins for current templates. A QB through 2 yd depth reads under center. With aligned backs behind him through a QB depth of 4.25 yd the next bin is pistol. Otherwise the deeper look reads shotgun. A possible H-back is an off-line FB near a tackle within 2.9 yd laterally and under 4 yd deep, after the wing check. These and the possible stack label are display assumptions. Use the actual yardages for staff terms such as reduced or nasty splits. No universal cutoffs, automatic advantage, penalty, legal ruling or prediction is implied.

The motion planner supplies start at −duration, start of set at −hold if held, and resolved endpoints. Recorded frame zero takes priority at snap. The authored destination and adjustment descriptions are coach information. Net displacement is measured separately. The report adds no observations to player code. A held defense may show a different check with zero net movement. There is no post-snap recognition, trajectory or leverage grading here.

## Coach review · [Strength and space](../examples/formation-structure-review.json)

Import under **Practice → Script settings and sharing → Import script**. Choose **Open on field**. Use **Tools → Formation**, expand the details, then close and tap **Next rep**. Run H when ready and return to Formation in Film. The report stays at the snap. Compare Coverage or Run fits for the actual assignments. All eight snaps use HS first-and-10, own 35, seed 27, coverage 18, run fit 11, blocking 8, play 6. Defense is Poach except E. Splits below are in yards from C.

| Pin | What to look for and what the code reported |
| --- | --- |
| A · Doubles right hash, 11 | Two per side. Coverage left, front right, half-slide right, WILL declared. |
| B · Trips Right, left hash, 11 | Field side Z/Y/H at 28.41/14.38/6.75. Width 21.66. Poach active. Auto slide left. |
| C · Same call, right hash | Boundary Z/Y/H at 15.19/10.72/6.75. Width 8.44. Same check. |
| D · Empty right, left hash, 00 | W in slot RB is a WR. Two opposite three. Poach falls back to Quarters. |
| E · Empty Bunch right, left hash, 00 | Box activates on a 5.55 yd span despite the two opposite. |
| F · Wing Split Zone, left hash, 11 | RT 4.9, Y 6.3. Right C at 5.6, D at 7.4. |
| G · Same call, Y split to 12.5 | C at 6, no D. Surface tied, front still right by receiver roles. |
| H · Doubles, left hash, 11 | H sets at right numbers. From 2×2 to 3×1. MIKE fixed, RCB moves 0.88 yd right. |

## Acceptance record

[Original tests](../../tests/formation-inspection.test.mjs) and [extension tests](../../tests/formation-structure.test.mjs) cover the following 36 scenarios in grouped assertions. Each row gives the expected constraint and observed outcome. All use current planner interpretations 18/11/8/6. Film versions are separate in case 34. Unless specified, direct controls use the stock middle alignment, C at 0, first-and-10 own 30, 11 personnel and a snap snapshot. Hash pairs use HS C at ±80/9. Coordinates are yards, negative y behind the line. Names A–H refer to the new pins except where marked original. Pure geometry checks consume no random numbers.

| # | Controlled case | Expected and observed, including prohibited changes | Status |
| --- | --- | --- | --- |
| 1 | A | 2×2, deep RB remains unnumbered. | Pass |
| 2 | H, start to snap | 2×2 → 3×1 with the same 11 personnel. | Pass |
| 3 | Original B, RB sets at −11 on right hash | Empty left X/RB/H, no conversion to 00. | Pass |
| 4 | D | W is No. 2 right in tactical slot RB, no back inferred. | Pass |
| 5 | D and Special control | Neither strict Trips check triggers against 3×2. | Pass |
| 6 | E | Empty Bunch permits the installed Box check. | Pass |
| 7 | Bunch Spot vs Box, x = 8/11/21 | 13 yd span falls back to Quarters. | Pass |
| 8 | Same, outer x = 15.24/15.25/15.26 | Box yes/yes/no, inclusive 7.25. | Pass |
| 9 | At 7.25, H goes to y = −4 | Stagger increases without changing the check. | Pass |
| 10 | H and Z at 15.25, original G X/H | Equal splits flagged. H then Z by existing order. Removing depth stagger removes the stack label only. | Pass |
| 11 | Doubles, RB at x = 0, 3 and 5.99 vs 6 deep | Center and deep offsets under 6 excluded, 6 included. | Pass |
| 12 | H at 1.99/2/2.01 split, RB at x = 3 and y = −3.11/−3.10/−3.09 | H out/in/in, RB out/out/in. | Pass |
| 13 | Doubles, HS left and right | Nominal 17.78/35.56 and reverse, engine width 53.30 retained. | Pass |
| 14 | Doubles HS middle | Balanced space, tied count, coverage right. | Pass |
| 15 | HS right, seed 0 frame, C moved +0.3 | Discrepancy shown. Ball and saved C unchanged. | Pass |
| 16 | HS right, Y 1.6 outside LT, H/X 7/11 right | Trips to boundary right, surface and front left to field. | Pass |
| 17 | Same hash before change, SS locks strong3 | 2×2 key left, helper right, no No. 3 target. After change H resolves. | Pass |
| 18 | F | Actual C between RT/Y, D outside. | Pass |
| 19 | G | Detaching Y removes D, shifts C without changing count. | Pass |
| 20 | Ace 12, H/Y both sides, tackle offsets 2.89/2.90/2.91, y = −2.81/−2.80/−2.79/−0.35 | Only ≤2.90 and y > −2.80 extend. All 24 samples match the plan. | Pass |
| 21 | Same at y = −2.79 near tackle | Wing can extend modeled surface, stays off line. | Pass |
| 22 | Stock Ace 12 | Both TEs extend. Gap checks use the actual left and right tackles. | Pass |
| 23 | Ace Z off/on line, external Y evidence | Eligible/ineligible/unknown kept separate, identical surface. | Pass |
| 24 | Ace LT moved 2 beyond RT | Unsupported, no invented gaps or ID changes. | Pass |
| 25 | Pistol Read, I Insert 21, Ace 12, Doubles | Pistol singleback, I under center, under-center singleback and offset left shotgun remain distinct. | Pass |
| 26 | Same players, X label, block flag, route and call type changed | Raw geometry unchanged. | Pass |
| 27 | A vs B/C | Declared WILL and right slide vs auto WILL and left slide, independent from pass count. | Pass |
| 28 | H initial, set, snap | Count and Poach change on observed shift. No snap inferred from the plan alone. | Pass |
| 29 | H jet to +18.5 vs Cover 1 and Box, seed 27 | NCB travels or RCB bumps. Hold suppresses movement. Fixed zone stays. No set fabricated. | Pass |
| 30 | Bunch, Empty, Empty Bunch on both hashes | Splits equal resolved coordinates. No second remap or path mutation. | Pass |
| 31 | Run-edge pin A, changed staff call and profile names, seeds 0/27 | Same geometry, frames, events, result and replay metadata. | Pass |
| 32 | H with invalid IDs, stage, coordinates, missing center or corrupt motion/frame | Unavailable, unchanged input. | Pass |
| 33 | Trips Stick, FS lock right2, MIKE B left, WILL drawn to (−3,2) | All three retained and reported. | Pass |
| 34 | Man observation 16/17, Rip hook 18, athlete 19, pursuit 12, strict QB 7, seeds 0/27 | Original versions labeled separately. Frames, events, replay options and results unchanged. | Pass |
| 35 | A–H, seed 27, with and without inspection | Saved-call restore, practice bytes, staff film, full film, headless result and worker summaries agree. | Pass |
| 36 | H across formation and F/G, repeated batches | Distribution and surface respond to position changes. Storage and processing observations below. | Pass |

## Verification and cost

- `node --test tests/formation-{inspection,structure}.test.mjs` passed 24/24. One development fixture initially omitted the required empty drive field. Supplying `drive: null` fixed the test without relaxing backup validation.
- `npm run verify` passed 75 static assets, 563 tests, zero failed or skipped and 9,672 standard matchups across 124 × 78 calls. No changes to the engine, IDs, saved formats, offline dependencies, version gates or random keys.
- Chromium 156 at 1440×900 and touch-emulated 390×844, plus WebKit 26.5 touch emulation at 1024×768, opened the editor and all eight new pins. All detail panels fit. Opening and closing preserved storage and paused reps. B/H after seeking to 1 s matched pre-snap inspection without moving the playhead. Actual module worker results matched the full films on these pins.
- Node 24.22.3 Linux x64, `npm run bench` against a clean archive of `9704c5f`. Six runs per checkout, first three pairs baseline first and next three reversed. Median of reported medians in ms follows. Split Zone was +17.8% after three pairs, +8.8% after six. A directory comparison confirmed identical benchmarked simulation files and no inspector import. No sustained change above the proposed 10% investigation threshold. These timings do not establish a device performance limit.

| Workload | Before | After | Change |
| --- | ---: | ---: | ---: |
| Mesh Rail | 4.320 | 4.590 | +6.2% |
| Split Zone | 2.335 | 2.540 | +8.8% |
| Wide Zone | 3.135 | 2.970 | −5.3% |
| 32 headless snaps | 57.795 | 53.280 | −7.8% |

After 30 warm-up batches, 500 batches of eight precomputed film reports measured 0.108 ms median and 0.206 ms p95 per report, excluding DOM. Maximum serialized sample size was 26,791 bytes. Post-GC heap snapshots every 800 reports were 9.41, 9.44, 9.46, 9.46 and 9.46 MB. This finite sample supports bounded operation, without proving a universal memory bound. The implementation keeps no cross-report history and samples at most three stages per request.

**Outstanding.** No proposed software case deferred. Independent football review, physical iPad Safari, reopening Duo offline from Files and measuring the 3.5 × 2 inch Team pass wristband at actual size remain open. No new unbalanced-line logic, eligibility adjudication, advantage scoring or assignment changes. Next, ask an independent high-school coordinator to grade the two hash looks, Empty fallbacks and TE/wing convention. Capture any disagreement with the exact pin, alignment and installed rule before considering a separately authorized versioned change.

## First checkpoint · 9704c5f

This section retains the earlier implementation and its original eight examples. The complete handoff above supersedes the preliminary scope.

On 2026-12-12 the clean local and remote development branch `codex/practice-period-packs` pointed to `66a70b811affa4bf247b302c65aa29b2d4a3af61`. The checkout included BB-FI-26A and BB-FI-05A. No separate 01A or 01B handoff or implementation record was found. The baseline passed 539 tests and 73 asset checks. Application 0.27.0 retains coverage 18/19, run fit 11/12, blocking 8 and play 6/7 with the same opt-ins.

**Tools → Formation** opens a report for the current drawing or selected film. Opening it pauses playback and keeps the current time. The report is always about the snap. It reuses the prepared board, or the selected recording’s frame zero and motion, without running another simulation. The report cannot change play data, install checks, reroute players or set a protection point. The only changes under dist are the board command, markup, styles and two inspector modules. No save format, RNG, simulation entry point, worker or version gate changed.

## Reading the report

| Question | Evidence and limits |
| --- | --- |
| Who is on the field? | Personnel and the starting template come from setup. The receiver rows show the marker label, stable slot if different, and recorded football position. A slot never identifies a physical athlete. There is no offensive roster lookup. |
| Who counts? | Use the existing coverage read from motion.js and coverage.js. Count receiver/back roles at least 2 yd from C. A back also needs less than 3.1 yd depth or at least 6 yd width. No planned route or release test. The first checkpoint required five split slots for Empty. The completed inspector checks for a remaining conventional back independently. A covered or illegal alignment can still be counted. The existing formation warning remains separate. |
| What do the numbers mean? | Count each side outside-in, retaining the reader’s order for exact ties. Distribution gives the larger number first, with the side named. Gaps are lateral differences in that order. No new match key is assigned to No. 4. Counts alone do not establish legal receiving eligibility. |
| What is close spacing? | Three on a side spanning at most 7.25 yd matches the installed bunch geometry. A possible stack uses ≤1 yd horizontal separation and ≥1 yd depth difference as an explicit display assumption. It can overlap other groupings. A label cannot trigger a defensive adjustment. |
| Which side is strong? | Passing count and coverage tie-break are separate. On a tie, coverage keys left on the right hash and right otherwise. The run surface compares TE extensions beyond each tackle using the current 2.9 yd lateral and less than 2.8 yd depth window. Within 0.15 yd the front uses receiver roles, with ties going right. The front key comes from runFitPlan. A tied surface can still yield a front key. |
| Where is the space? | At the snap the ball starts at C. The strip uses that x, not the hash label or screen size. Nominal width is 160 ft. HS left hash gives 17.78 / 35.56 yd nominal versus 17.76 / 35.54 in the engine. Right reverses the two, middle is balanced. |
| What about the back and protection? | Back alignment is independent of the passing count. The protection planner provides the weighted visible front load, automatic or declared reference and slide. A called side takes precedence over the point. Man has no slide. Run calls show run blocking. There is no global coach-strength field. |
| Did defenders adjust? | The coverage text describes the schematic check. Motion compares the earliest pre-snap positions and the snap by defender ID, showing net displacement only. Positions use the selected replay when available. A held look can have a new receiver distribution with no displacement. This does not certify the exchange, leverage or the full path. The readout applies current descriptive conventions to older film. |

### [Original review pins](../examples/formation-review.json)

All use first-and-10 at own 35, HS, seed 27, Box coverage, coverage 18, run fit 11, blocking 8 and play 6. Import the script under **Practice → Script settings and sharing**, choose **Open on field**, then open **Tools → Formation** before running each snap. Use **Next rep** to compare.

| Pin | Expected and observed |
| --- | --- |
| A · Doubles, right hash | 11 personnel, 2×2 tie, coverage left, front right, right slide, declared WILL. |
| B · Same call, RB sets left | 11 retained. Left order X/RB/H. Empty 3×2 left with the same protection. |
| C · Empty, left hash | 00 personnel. W is a WR in slot RB, second from the right sideline. |
| D · H sets right | 4×1 right. Fourth receiver is numbered without adding a coverage rule. |
| E · Bunch, right hash | Right receivers span 5.45 yd on the short side. Box check applies. |
| F · Wing, left hash | Y extends the left surface while the field is right. |
| G · Custom Doubles, middle | X and H have zero lateral gap and 1.1 yd depth separation. Possible stack. |
| H · Empty Bunch shifts left | Right bunch becomes left bunch. NCB moves 8.25 yd left. In the v7 comparison NCB does not make that adjustment. A held defense stays put. |

### First checkpoint verification

- Focused Node suite passed 10/10. Includes all five personnel groups and all 124 formation-specific calls on both HS hashes, 248 checks against existing numbering and front plans. Negative controls include identical lateral splits without depth separation, a moved center with unchanged hash label and a held motion response.
- Practice serialization, all eight pins’ frames, events, results, replay options and scout snap assignments matched before and after inspection. Full `npm run verify` passed 75 asset checks, 549 tests with zero failures or skips and 9,672 standard formation matchups.
- Chromium 156 at 1440×900 and 390×844, plus touch-emulated WebKit 26.5 at 1024×768, opened the editor and all eight pins. The dialog fit each width, storage stayed unchanged, staged reps stayed paused, and B/H matched at pre-snap and after seeking to 1 s without moving the playhead. These are browser checks only.
- Node 24.22.3 Linux x64. The first single-run benchmark varied, particularly Wide Zone (2.46 → 3.85 ms). Repeated `npm run bench` three times per checkout in alternating order against a clean archive of the base. Median of reported medians in ms for Mesh Rail was 5.13 → 3.86, Split Zone 2.73 → 1.90, Wide Zone 3.38 → 2.50 and 32 headless reps 49.65 → 51.10. The benchmark uses identical engine files and never imports the inspector. Variation does not demonstrate a speedup. Separately, 100 batches of eight precomputed pin reports after ten warm-ups took a median 0.038 ms per report excluding DOM rendering.
