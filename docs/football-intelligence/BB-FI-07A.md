# BB-FI-07A · Offensive formation inspection

[Supplied handoff](handoffs/BB-FI-07A-CODEX.md) · [Eight practice pins](../examples/formation-review.json) · [Walkthrough](../../README.md#inspect-a-formation) · [Tests](../../tests/formation-inspection.test.mjs)

**Software-tested scope through “Stack” in BB-STR-003.** The received specification ends at that item. Any further requirements or acceptance matrix remain unverified. These examples are engineering checks. They have not been independently graded by a coach.

## Baseline and boundaries

On 2026-12-12 the clean local and remote development branch `codex/practice-period-packs` pointed to `66a70b811affa4bf247b302c65aa29b2d4a3af61`. The checkout included BB-FI-26A and BB-FI-05A. No separate 01A or 01B handoff or implementation record was found. The baseline passed 539 tests and 73 asset checks. Application 0.27.0 retains coverage 18/19, run fit 11/12, blocking 8 and play 6/7 with the same opt-ins.

**Tools → Formation** opens a report for the current drawing or selected film. Opening it pauses playback and keeps the current time. The report is always about the snap. It reuses the prepared board, or the selected recording’s frame zero and motion, without running another simulation. The report cannot change play data, install checks, reroute players or set a protection point. The only changes under dist are the board command, markup, styles and two inspector modules. No save format, RNG, simulation entry point, worker or version gate changed.

## Reading the report

| Question | Evidence and limits |
| --- | --- |
| Who is on the field? | Personnel and the starting template come from setup. The receiver rows show the marker label, stable slot if different, and recorded football position. A slot never identifies a physical athlete. There is no offensive roster lookup. |
| Who counts? | Use the existing coverage read from motion.js and coverage.js. Count receiver/back roles at least 2 yd from C. A back also needs less than 3.1 yd depth or at least 6 yd width. No planned route or release test. A count of five split slots is reported as Empty. A covered or illegal alignment can still be counted. The existing formation warning remains separate. |
| What do the numbers mean? | Count each side outside-in, retaining the reader’s order for exact ties. Distribution gives the larger number first, with the side named. Gaps are lateral differences in that order. No new match key is assigned to No. 4. Counts alone do not establish legal receiving eligibility. |
| What is close spacing? | Three on a side spanning at most 7.25 yd matches the installed bunch geometry. A possible stack uses ≤1 yd horizontal separation and ≥1 yd depth difference as an explicit display assumption. It can overlap other groupings. A label cannot trigger a defensive adjustment. |
| Which side is strong? | Passing count and coverage tie-break are separate. On a tie, coverage keys left on the right hash and right otherwise. The run surface compares TE extensions beyond each tackle using the current 2.9 yd lateral and less than 2.8 yd depth window. Within 0.15 yd the front uses receiver roles, with ties going right. The front key comes from runFitPlan. A tied surface can still yield a front key. |
| Where is the space? | At the snap the ball starts at C. The strip uses that x, not the hash label or screen size. Nominal width is 160 ft. HS left hash gives 17.78 / 35.56 yd nominal versus 17.76 / 35.54 in the engine. Right reverses the two, middle is balanced. |
| What about the back and protection? | Back alignment is independent of the passing count. The protection planner provides the weighted visible front load, automatic or declared reference and slide. A called side takes precedence over the point. Man has no slide. Run calls show run blocking. There is no global coach-strength field. |
| Did defenders adjust? | The coverage text describes the schematic check. Motion compares the earliest pre-snap positions and the snap by defender ID, showing net displacement only. Positions use the selected replay when available. A held look can have a new receiver distribution with no displacement. This does not certify the exchange, leverage or the full path. The readout applies current descriptive conventions to older film. |

## Review pins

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

## Verification

- Focused Node suite passed 10/10. Includes all five personnel groups and all 124 formation-specific calls on both HS hashes, 248 checks against existing numbering and front plans. Negative controls include identical lateral splits without depth separation, a moved center with unchanged hash label and a held motion response.
- Practice serialization, all eight pins’ frames, events, results, replay options and scout snap assignments matched before and after inspection. Full `npm run verify` passed 75 asset checks, 549 tests with zero failures or skips and 9,672 standard formation matchups.
- Chromium 156 at 1440×900 and 390×844, plus touch-emulated WebKit 26.5 at 1024×768, opened the editor and all eight pins. The dialog fit each width, storage stayed unchanged, staged reps stayed paused, and B/H matched at pre-snap and after seeking to 1 s without moving the playhead. These are browser checks only.
- Node 24.22.3 Linux x64. The first single-run benchmark varied, particularly Wide Zone (2.46 → 3.85 ms). Repeated `npm run bench` three times per checkout in alternating order against a clean archive of the base. Median of reported medians in ms for Mesh Rail was 5.13 → 3.86, Split Zone 2.73 → 1.90, Wide Zone 3.38 → 2.50 and 32 headless reps 49.65 → 51.10. The benchmark uses identical engine files and never imports the inspector. Variation does not demonstrate a speedup. Separately, 100 batches of eight precomputed pin reports after ten warm-ups took a median 0.038 ms per report excluding DOM rendering.
- Remaining checks include any continuation of the handoff, independent coach review of numbering and spacing, physical iPad Safari, offline Duo reopening from Files and actual-size 3.5 × 2 inch wristband measurement. Next, reconcile the stack and tied-split convention with the coordinator before considering any planner changes.
