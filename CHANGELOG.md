# Changelog

## Unreleased

- Added [six counter and screen pins](README.md#keep-z-through-misdirection) and an offline trace for uncertain, cancelled and renewed backfield attention.
- Added [eight pinned corner-support reps](README.md#corner-support-through-contact) and a separate contact timeline for Z blocks, guard pickups and delayed run recognition.
- Pinned [a same-throw comparison](README.md#same-throw-different-finish) with two safety alignments and checked the ball flight through the last frame before arrival.
- Added [six safety arrival comparisons](README.md#can-the-safety-get-there) for the same corner lock on both HS hashes.
- Added [eight pinned throwing-lane reps](README.md#read-the-lane-with-mike) across both high-school hashes and a path-only MIKE control.
- Added [scheduled quick and balanced QB checks](docs/football-intelligence/BB-FI-03A.md#scheduled-first-reads-and-seventh-rep) and a seventh grading rep to distinguish ordinary timing from forced probes.
- Added [matched early QB scans and six offline corner grading reps](docs/football-intelligence/BB-FI-03A.md#matched-early-reads-and-corner-grading) with local grade export.
- Compared [wide-side braking room and cushion](docs/football-intelligence/BB-FI-03A.md#braking-room-on-the-wide-out) across inward bends, ordinary outs and isolated QB reads offline.
- Tested [angled double moves and wide-side inside leverage](docs/football-intelligence/BB-FI-03A.md#angled-double-moves-and-wide-side-leverage) in the offline corner drill.
- Extended the [corner recovery drill](docs/football-intelligence/BB-FI-03A.md#three-second-corner-recovery) to three seconds and tested a delayed upfield response on both hashes.
- Tested [boundary stops, strict QB windows and late restarts](docs/football-intelligence/BB-FI-03A.md#boundary-stop-and-restart) offline. Live calls and saved film are unchanged.
- Compared [matched stop, out and slant releases](docs/football-intelligence/BB-FI-03A.md#matched-short-breaks) on both HS hashes.
- Tested a [revised inside close](docs/football-intelligence/BB-FI-03A.md#closing-on-visible-breaks) on delivered movement. This remains an offline drill.

- Separated position, velocity and delivery timing in the [corner pursuit comparison](docs/football-intelligence/BB-FI-03A.md#corner-controls).
- Tested an [optional inside technique](docs/football-intelligence/BB-FI-03A.md#patient-inside-technique) that avoids closing downhill before observing Z. No change to live gameplay or film.

- Rechecked [corner pursuit from the snap](docs/football-intelligence/BB-FI-03A.md#corner-release). The earlier fast-run results depend on the starting conditions. Live behavior is unchanged.

- Compared [corner pursuit angles](docs/football-intelligence/BB-FI-03A.md#corner-angle) against matched straight runs and cutbacks offline. No live movement change.

- Traced [right force and corner support](docs/football-intelligence/BB-FI-03A.md#outside-support) in two Inside Zone reps and compared unobstructed pursuit offline. No live assignment changes.

- Compared [deep support reach](docs/football-intelligence/BB-FI-03A.md#support-reach) on both hashes with the existing pursuit model. The offline drill distinguishes landmark arrival from proximity to the runner.

- Revised the [offline safety drill](docs/football-intelligence/BB-FI-03A.md#delayed-fake-and-two-seams) to protect two seams during a fake behind the line. No live film changes.

- Tested an [offline free safety read](docs/football-intelligence/BB-FI-03A.md#bubble-post-shadow) against matched gives and bubble pulls on both hashes. Live film remains unchanged.

- Reproduced premature secondary movement against Inside Zone Bubble on both hashes. Added [eight practice reps](docs/examples/bubble-first-step.json) for comparison. Live behavior remains unchanged.

- Added [six delayed screen review reps](docs/examples/screen-timing.json) and tested Cover 1 reactions to back movement and guard release on both hashes.

- Added [12 tight end pickup reps](docs/examples/te-pickup-review.json) and checked when ends and linebackers react to Y releasing from a chip.

- Prevented an early peel in the offline [matched second pickup drill](docs/football-intelligence/BB-FI-06A.md#second-pickup-versus-flat-release). The edge waits for the back to clear a possible pickup before committing.
- Compared [visible green-dog release and recovery](docs/football-intelligence/BB-FI-06A.md#visible-green-dog-recovery) with a second pickup and measured turning under the existing pursuit limits. Offline only.
- Characterized [green-dog release after commitment](docs/football-intelligence/BB-FI-06A.md#green-dog-release-after-commitment) under a forced late release on both hashes. No gameplay change.
- Compared [Counter and matched play action](docs/football-intelligence/BB-FI-03A.md#counter-and-counter-play-action) with a provisional guard-first shade. Offline hook review now covers six calls.
- Added an [offline QB keeper comparison](docs/football-intelligence/BB-FI-03A.md#qb-keeper-comparison) with interrupted possession, rollout and pocket drift controls. Extended the film review to 90 ticks.
- Added a [shadow hook drop](docs/football-intelligence/BB-FI-03A.md#pass-set-comparison) from visible guard sets and QB retreat, with a matched draw control and a reproducible 256-film comparison.
- Compared a [shared linebacker read](docs/football-intelligence/BB-FI-03A.md#shared-hook-shadow-read) with live goals and synchronized contact on both hashes. Offline experiment only.
- Reproduced [premature MIKE decisions](docs/football-intelligence/BB-FI-03A.md#mike-first-step-comparison) with matched markers on both hashes. Test-only characterization, gameplay unchanged.
- Indexed nine football intelligence handoffs, scoped evidence and unresolved tests in the [master audit](docs/football-intelligence/MASTER-AUDIT.md). No gameplay change.
- Added a [Mesh regression](docs/football-intelligence/BB-FI-09A.md#recheck-after-the-qb-pressure-follow-up) for a missed braking observation. The quarterback waits for fresh movement evidence before projecting H’s stop.

- Verified delayed QB pressure with an interrupted defender track in the [Drive sack example](docs/football-intelligence/BB-FI-08A.md#recheck-after-the-mesh-pilot).

- Added [six Mesh review reps](README.md#review-the-mesh-crossing-window). On experimental play v9 only, H can settle in a clear corridor. Film separates H’s decision from the QB’s recognition and the result. Stock Mesh stays fixed.

- Added [six QB vision reps](README.md#review-qb-vision) and opt-in play v8. Film separates delivered pressure and lane evidence from actual pressure, release and result. QB reads also opens after a v8 sack before any receiver scan. Hybrid v6 and strict v7 remain available.

- Expanded [Tools → Formation](README.md#inspect-a-formation) with spacing and depth, backfield shape, TE attachment and gap landmarks, planner keys, sampled motion changes and original film versions. Added [eight comparison reps](docs/examples/formation-structure-review.json). Unresolved motion no longer appears as a snap.

- Added [Tools → Formation](README.md#inspect-a-formation) to compare the snap alignment with the called personnel and template, review receiver splits, and distinguish coverage, run and protection choices. Eight pinned examples include an 11-personnel back moving out to Empty.

- Added [reusable run-edge profiles](README.md#compare-run-edge-profiles) with a preview, explicit replacement, teaching notes and protected replay revisions. Six pinned snaps show Box, Spill, Scrape and an individual force override.

- Added [six synthetic Mike-on-Y comparisons](README.md#compare-mike-on-y). Explicit coverage v19 pins keep individual man-coverage speed and observation delay separate. Coverage shows the delivered position, intended leverage and actual movement at one second. Default v18 and archived film keep their prior rules.
- Fixed order-dependent Rip/Liz hook assignments and handoffs to a defender with the check switched off. Coverage v18 shows why the first hook stayed, when the carry ended and when the same defenders legitimately exchanged again. [Six pinned reps](README.md#review-ripliz-hook-exchanges)
- Added [experimental strict QB reads](README.md#compare-hybrid-and-strict-qb-reads) to explicit play v7 pins. Quick-game and dropback reps show the actual sequence and timing, including an installed RB alert. Normal snaps, older film, RPOs and screens retain their prior rules.
- Added an opt-in run-fit v12 experiment for force recovery and unblocked pursuit. A nickel folding back to the alley carries momentum across the assignment change. Force forecasts now use the same movement limits in the pilot. Default and archived snaps keep their previous models. [Seven-rep review](README.md#compare-pursuit-and-force-recovery)
- Fixed ordinary man coverage reacting early to a receiver's hidden blocking assignment. Coverage v17 adds delayed tracking for the stay-in, with an optional engineering trace and six pinned comparison reps. [BB-FI-03A](docs/football-intelligence/BB-FI-03A.md)

- Selecting a Film event now shows both position labels when the matchup markers overlap. A tight corner covering X displays as CB → X. On small screens the label looks for open space above or below the pair.
- Added Inside Zone Glance RPO in both Gun Trips formations. The QB reads the backside linebacker and checks the passing lane at the mesh and again before release. The line holds its climb while the throw is live. Film identifies the key and shows the defender closing the route. Six practice reps cover both high school hashes. Six saved play v5 Zone Read Bubble replays keep their original film.
- An explicit green dog keeps the outside linebacker on a checking back until the back has held a block for at least 0.10 s. Film names the rusher the back picked up. Added six review reps across both high school hashes and preserved coverage v15 film.
- Defensive ends and outside linebackers assigned to a tight end read his chip and release from the snap when an older rush path remains on the play. Film links the defender to the tight end at the snap and release. Added eight review reps across both high school hashes and preserved coverage v14 film.
- Rip/Liz keeps the post over both inside routes when fast No. 3 turns upfield and the seam defender is still closing. Film shows both links and the wheel handoff when the seam defender can hold depth. Added six review reps on both high school hashes and preserved coverage v13 film.
- Trips Special reads No. 3's turn upfield after the out. The safety carries No. 2 and shades the wheel until the nickel has leverage. Added six review reps across both high school hashes and preserved coverage v12 film.
- Palms reads the turn upfield after a short out. The trap corner angles over the wheel and the safety shades it while carrying No. 1 until the corner has leverage. Added six review reps on both high school hashes.
- Alley help can set replacement force on a pitch or wide zone when the primary defender is blocked and the helper can reach the edge. Run review shows the rotation, arrival and any return to the alley. Added six Toss Sweep reps across both high school hashes.
- A force defender who sheds a block can widen to recover his outside shoulder before pursuing. Run review shows the shed, recovered leverage and pursuit cue. Six Toss Crack reps cover both high school hashes and preserve the prior saved film.
- The backside linebacker holds his cutback while the back presses wide behind the line. Force and cutback defenders accelerate into pursuit, and Run review shows why they leave the fit. Added four high school hash reps and kept saved run-fit v8 film compatible.
- Against two attached tight ends, Under fronts align the weak safety for his alley or force assignment. Run review shows his landmark and any open gap. Added four high school hash reps and preserved run-fit v7 film.
- A checking back holds for a reachable rusher coming downhill and releases when his lane clears. Film records the threat, pickup or release. Added paired safety rush and drop reps on both high school hashes.
- A free lineman can step into contact before taking a stunt penetrator. O-line review shows when the released blocker sets for the looper and when he makes contact.
- Run blockers can now take a delayed blitzer when he steps into his fit. Lead timing checks whether the blocker actually reaches the turn after delayed contact. Added Wing Power and Fullback Insert Zone review reps on both high school hashes.
- Jet motion on a run lets the perimeter adjust while box defenders hold their gap and cutback fits. Added paired GT Counter and Duo examples for both high school hashes and preserved saved run-fit v6 film.
- On Read Option, the scrape linebacker stays above the front before turning downhill. He holds the QB edge through the mesh and folds after a confirmed give. The quarterback follows his drawn path on a keep. Added paired reps on both high school hashes.
- On a Counter bounce after a wrong-arm, an available alley defender can take outside leverage when the called force defender is out of reach or tied up. Added paired Box and Spill reps on both high school hashes.
- Counter timing uses the guard’s and tackle’s positions at their turns. Run review shows when either puller gets tied up, when the lane becomes ready, and whether the back crosses before the missing block arrives.
- Duo keeps the double team together until a blocker has leverage and his partner can reach the linebacker from his side. Film shows which lineman stays on the down defender, who climbs, and when contact occurs. Added an eight-rep review on both high school hashes.
- In full slide, the back reads the backside edge first and can help on an uncovered inside rush when that side clears. Added both-hash scan and pickup examples in Film.
- An attached helper can take over a pass-protection double so the lineman can meet a delayed rusher. Film shows the handoff and the actual pickup. Added a six-rep review on both high school hashes.
- Added Zone Read Bubble RPO in Gun Trips Right and Left. Film shows the edge and apex reads, the QB can give, keep or throw, and the ball follows the bubble pass. Staff cards and batch review show the two keys and three decisions.
- On third down the QB favors a viable conversion and checks down when the catch can reach the marker or time runs out. Film explains the choice. Added paired distance reviews on both high school hashes.
- QB hot reads account for defenders in the throwing lane. Film identifies the rusher who triggered the read. Added paired five- and six-man protection reps on both high school hashes and preserved existing pinned film.
- Cover 0 sets automatic man defenders inside their assigned receivers. Its 3–4 Under front can reset after a shift while man defenders stay with their keys. Added an Empty review of Cover 0, post help and the front reset on both high school hashes.
- Cover 3 Match hook defenders retain a shallow crosser through the overlap until the receiving hook is free and in range. Film marks the hold and the handoff. Added a four-rep Empty Mesh review on both high school hashes.
- Trips Poach reads No. 3's late wheel from its turn upfield. The trips safety caps the established seam while the called backside helper gets in position. Added a four-rep review on both high school hashes.
- Kept stock Empty and Empty Bunch distinct on both high school hashes. In Box and Special, automatic underneath defenders can adjust toward the new check during the one-second set. Added a mirrored review with a hold-the-look control.
- Bunch Box checks the underneath defender's lane and leverage before locking an extra vertical. Stock Bunch retains its receiver splits on either high school hash. Added a six-rep review for coverage v7 and kept the original pins compatible.
- Practice scripts open and step between reps at the starting formation, with defenders in their replay alignment. Reset returns to the current rep and keeps the script controls within reach.
- Added eight pinned Trips Poach and Bunch Box replays for independent coach review. Each stock rep has a helper-lock control on the same high school hash.
- Consolidated development priorities and competitor evidence. Added a reproducible iPad and paper validation checklist for practice-period staff packs.
- Staff install can print or share one practice period with its original rep numbers, scout cards, call sheet and QB wristbands.
- Duplicate a practice script with a new scout defense for one period or all linked reps, then preview the cards for the new week.
- Field view shows one scout card at a time in Staff install and in downloaded staff files. Coaches can step through the script or jump to any card.
- Practice import can fill empty opponent looks with a shared defense, link repeated call names together, and open scout cards directly from review.
- Coverage v6 is available alongside the expanded board and coaching tools. Trips Poach, Rip/Liz and Bunch Box safeties maintain the inside cap until the assigned teammate has leverage. Film marks the handoff and restores the current assignments when playback moves. [Exchange matrix and pinned practice rep](docs/TRIPS_BUNCH_COVERAGE.md)
- Show all called zone landmarks and man assignments in the Defense view. Film follows recorded coverage matches, and close matchups have a receiver label.
- Expanded the field with compact call selectors, an on-demand inspector, and a Tools menu for the secondary field controls. Playback stays beside the field.
- Duplicate a weekly practice script with its cues, wristband codes and exact pinned film. The board’s Practice button returns to the selected script.
- Replace an unavailable offense across a Game Plan. Matching situations combine counts and Undo restores the previous chart.
- Tag saved plays by week, opponent, or situation. Filter the Playbook by tag and carry tags in playbook and workspace backups.
- Pin exact film to a chosen practice script, add a coaching cue, and open the printable staff cards directly from Film.
- Practice imports CSV scripts with column mapping, line-by-line review, and links to stock and saved matchups. Call-only rows print in Staff install and can be linked to the board later.
- Excel `.xlsx` workbooks use the same review. Coaches can choose a worksheet, see original row numbers, and retain edits while switching sheets before import.
- Practice imports tables from PDFs with selectable text. Review shows each extracted call's page and row and flags skipped pages.
- Practice reads photos and image-only PDF pages with on-device OCR. Coaches can compare extracted calls with the original image and fix uncertain values before importing.
- Workspace backups carry the current board, drive, replay metadata and drawing grid with the playbook. Restore previews the library additions and requires a choice before replacing the current workspace.
- Gun Trips Right includes Inside Zone Bubble RPO. The quarterback reads the trips-side apex during the mesh and either gives or pulls for a bubble throw. Film marks the key, decision and release.
- Staff Install prints QB wristband inserts at an adjustable size. The rep editor can assign call codes, and review flags a code used for different calls.
- Call sheets group reps by down and distance, field position, or practice period, with the same grouping and QB codes in print and offline HTML.
- Practice files preserve source cues, planned rep counts, and wristband codes such as `07`. Existing pinned practice files still import.

## v27 — Codex handoff and assignment discipline

- Prepared project instructions, local setup and release checks, architecture and engine docs, technical audit, prioritized issues, commercial plan and ten-stage roadmap.
- Added a dependency-free Node development server, structural checks, matchup matrix, headless benchmark and GitHub Actions verification workflow.
- Coverage v5 tracks the receiver’s observed movement after contact with formation-relative inside leverage. Film can show declared man assignments. Back-specific and green-dog rules retain their own paths.
- Run-fit v4 lets a delayed blitzer follow his assigned run fit once he sees a valid run key or the mesh has settled. Pass play rush delay remains part of the pressure call.
- Added previous/next frame controls when film is paused and exact frame stepping with timeline arrow keys.
- Drive entries preserve the actual replay tuple. Added fixed v26 replay fixtures and new regressions for man leverage, chip release, delayed blitzer fit and film controls.

## v26 — Formation play libraries

- Reorganized stock calls around formations and defensive fronts. Added 119 offensive installs and 78 defensive installs across 18 formations and 12 fronts.
- Added Singleback Ace, I Formation Right, the strength-based 3–4 Under front with 20 calls, and a Bear library. Installed calls load the right front, jobs and personnel.
- Added coaching reference links for documented NFL and college concepts. Grouped Game Plan choices and matched Series options by formation.

## v25 — Staff handoff and situation fixes

- Added Practice demo install, exact replay pinning, standalone staff HTML, scout cards, print support and one-file Playbook backup.
- Improved fourth-down hot reads and removed the early field-edge cutoff on long live-ball gains.

## Earlier shipped work

- Built the two-sided board, ball movement, film, editable calls, paths, alignment and replay.
- Expanded personnel and packages, route libraries, defensive jobs, pre-snap motion, season references, situational drives and comparisons.
- Added pass protection, pressure timing, hot and check releases, coverage reads, press, chip, chuck, run fits, puller timing, combos and guard keys.
- Added Playbook, practice scripts, scout cards, Game Plan, workers for analysis and touch/desktop board layouts. The Git history contains all 26 pre-handoff source commits.
