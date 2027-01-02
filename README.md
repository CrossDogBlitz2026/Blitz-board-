# Blitz Board

Blitz Board is an American football play design and simulation app for coaches. Draw offensive and defensive assignments, test a call against a front, review the snap, and turn a matchup into a practice install. The current handoff starts from the existing Site history and ships as a buildless application.

## Run locally

Requirements are Git and Node.js 24 LTS with npm. The verified runtime is recorded in [.node-version](.node-version). The app serves its checked-in files directly with `npm start`. Excel and PDF imports load bundled readers in the browser. [SheetJS CE 0.20.3 source package](https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz) · [SheetJS license](dist/sheetjs-0.20.3.LICENSE.txt) · [PDF.js 6.5.438 source package](https://www.npmjs.com/package/pdfjs-dist/v/6.5.438) · [PDF.js license](dist/pdfjs-6.5.438.LICENSE.txt)

From the repository root:

~~~bash
npm start
~~~

Open http://127.0.0.1:4173/ in a modern browser. The development server binds to loopback and serves dist/. Use the BLITZ_BOARD_PORT environment variable if port 4173 is occupied. Use Ctrl+C to stop the server. Opening index.html directly as a file does not provide the HTTP origin expected by browser modules and workers.

## Verify a change

| Command | Purpose |
| --- | --- |
| npm run check | Verify static assets, module references and revisions, element IDs and JavaScript syntax. |
| npm test | Check assignment behavior, saved replay compatibility, the local HTTP server, workers’ shared analysis logic and coaching data workflows. |
| node --test tests/back-coverage.test.mjs | Run a focused regression file. Use the file for the mechanic under development. |
| npm run test:matrix | Exercise every current formation-specific offensive call against every installed defensive call, using seeded reps and HS/NFL hashes. |
| npm run verify | Run all static checks, unit/integration tests and the formation matrix. |
| npm run bench | Measure headless engine time with film and 32-rep summary batches. See the audit for the measurement scope. |

GitHub Actions runs npm run verify on main and pull requests. Its configuration is in [.github/workflows/checks.yml](.github/workflows/checks.yml). GitHub execution begins when the repository is transferred to an enabled GitHub project.

## Open in Codex and transfer to GitHub

For the Git bundle, run the commands below with the downloaded file in the current directory. This preserves the existing commit history. The ZIP can also be extracted and opened directly as a working folder in Codex.

~~~bash
git clone Blitz-Board.bundle blitz-board
cd blitz-board
npm run verify
npm start
~~~

To transfer the cloned history, create an empty private repository in your GitHub account or organization. Then use its URL in these commands.

~~~bash
git remote set-url origin https://github.com/YOUR_ORG/YOUR_REPOSITORY.git
git push -u origin main
~~~

Open the local repository folder in Codex, or connect the new GitHub repository in Codex. The root [AGENTS.md](AGENTS.md) is the starting instruction file. Ask for one named regression or roadmap milestone at a time to keep context and test scope small.

## Use the field workspace

Choose the two calls above the field, then use **Defense** or **Offense** to choose which side to edit. **Draw**, **Move**, and **Points** stay above the field, with playback below it.

Tap the selected player’s assignment, **Setup**, or **Film** to open the corresponding inspector. On wide screens, close the inspector to reclaim field width. **Focus** gives the field more room. **Tools** holds zoom, pan, undo and redo, path visibility, snap grid, run fits, and offensive line review. Practice and Game Plan sit below the field.

On passing looks, **Defense** shows every called zone landmark in blue and links each man defender to their receiver with a dotted line. The selected assignment is brighter. In film, the blue outlines show the called landmarks, and the dotted lines follow the recorded matchups as they develop. Use **Tools → Show paths** to see both sides, isolate one player, or hide the assignments.

Try **Mesh** against **Cover 1 Robber** under **General concepts**. The corners connect to X and Z, the nickel to H, Mike to Y, and Will to RB. The two safeties show the deep post and the middle hook.

To see a safety hand off an inside vertical, import the pinned Trips Poach rep from **Practice → Script settings and sharing → Import script**. Tap **Watch** and open **Coverage → Film events** to jump to the exchange. [Pinned practice file](docs/examples/trips-poach-practice.json) · [Both-hash exchange matrix](docs/TRIPS_BUNCH_COVERAGE.md)

## Inspect a formation

Choose **Tools → Formation** from the field on a drawing or replay. The report shows the alignment at the snap, even when you pause later in the play. It lists split distances in yards, numbers from the sideline inward, shows field and boundary space and separates the passing count, run surface and protection. Expand **How the board counts** for the conventions. The starting template may describe a different shape from the one produced by motion.

In **Practice → Script settings and sharing → Import script**, select [Strength and space](docs/examples/formation-structure-review.json). Choose **Open on field**, then **Tools → Formation**. Close the report and tap **Next rep** to compare paused snaps. Use **Run play** when ready.

- Start with A. Doubles is tied, coverage keys left, the front keys right and the right slide keeps WILL as its point.
- Compare B and C under **Receiver spacing and depth**. Trips Right spans 21.66 yards to the field and 8.44 to the boundary.
- Compare D and E. Read **Coverage check** for the difference between Empty against Poach and Empty Bunch against Box.
- Compare F and G under **Blocking surface and gaps**. Moving Y changes C and removes D on the right.
- In H, open **Planner keys, assignments and motion** to compare the start, set and snap. Run the shift and watch the right corner adjust while MIKE holds his spot.

The [original eight pins](docs/examples/formation-review.json) include an 11-personnel back splitting out to Empty, 4×1, a stack and a bunch changing sides. See the [engineering checks and interpretation limits](docs/football-intelligence/BB-FI-07A.md).

## Compare run-edge profiles

1. In **Practice → Script settings and sharing → Import script**, choose [the six pinned reps](docs/examples/run-edge-review.json). Select **Open on field**. Each rep waits for **Run**.
2. Open **Run review → Assignments** for the saved profile, revision, edge rule and defensive jobs. Use **Film events** to jump to contact. Step a frame at a time around the exchange. Use **Next rep** for the next setup.
3. Compare A and B at 1.23–1.38 seconds. Against Counter, the right end boxes the pulling guard in A and wrong-arms him in B. In B the corner starts with force and the safety replaces him. Both plays gain one yard.
4. Compare C and D at 0.57 seconds. In C the end holds width and the QB gives. In D the end squeezes the dive and Mike scrapes for the keeper. Follow Mike at 1.10 seconds.
5. E installs Spill with an explicit force job for the end. Compare him with B. F is an earlier Box revision of the same Scout profile. Compare F with A. All six use seed 27 and first-and-10 at the offense’s 30.

To install a rule on your own editable board, open **Run review** (on a pass, **Coverage → Run fits**), then **Assignments → Run-edge profiles**. Choose a sample or use **New profile**. **Save and preview** saves only the library entry. Read the proposed changes, preserved settings and warnings. Select the replacement button to apply or **Cancel** to leave the board alone. **Tools → Undo** reverses the board change. Changing **Edge rule** manually detaches the profile.

Custom profiles live in this browser. Back them up through **Playbook → Backup and restore**. Sharing a practice script includes installed snapshots and teaching notes. Staff HTML shows each selected profile and the recorded film. Keep private notes out of material you share. [Engineering checks](docs/football-intelligence/BB-FI-26A.md)

## Compare Mike on Y

Import [Mike on Y · Speed and observation](docs/examples/man-profile-review.json) through **Practice → Script settings and sharing → Import script**. Choose **Open on field**, then **Run**. Four Verticals faces Cover 1 on the left high school hash, first-and-10 at the offense’s 35. All six reps use seed 27.

1. Watch M follow Y. Pause the first rep at **1.00 s**. On reps 2–6 tap **Coverage** after the snap and choose the **1.00 s** event to jump to the same instant. Use **Next rep** between plays. Keep the pins intact.
2. Compare reps **1 and 2**. The normal snap and the neutral synthetic profile should look identical.
3. Compare **3 and 4**. Both see the same earlier position of Y. Watch how far Mike can travel toward the same aim with a faster or slower movement budget.
4. Compare **5 and 6**. Both have the original speed. Mike receives a more recent view of Y in rep 5. His aiming point changes before he gets there.

The cue on each rep and the Coverage bookmark give horizontal yards from field center and depth from the line of scrimmage. Right and downfield are positive. Staff exports show the cues and playback. These controls apply only to the pinned man assignment. Their values are synthetic. [Model and verification](docs/football-intelligence/BB-FI-05A.md)

## Review Rip/Liz hook exchanges

Import [Who carries H?](docs/examples/rip-hook-review.json) under **Practice → Script settings and sharing → Import script**. Choose **Open on field**, then **Run**. After the rep, tap **Coverage** and select a timed event. Use **−1 frame** and **+1 frame** to compare responsibility with actual position. **Next rep** loads the next look. Keep the pins for an exact comparison.

All six use Empty Mesh against Rip/Liz, first-and-10 at the offense’s 35, seed 27. For each pair, Mike (M) starts on H on the left high school hash. Will (W) starts on H on the right. Find that first hook at 0.55 s and check the other hook at 0.88 s.

| Reps | What to watch |
| --- | --- |
| 1–2 · Help arrives | At 1.47 s the opposite hook has leverage. The link moves with the assignment. The first hook works back toward his landmark. |
| 3–4 · Help too deep | Freeze at the same 1.47 s. The opposite hook is still too deep. The first hook stays with H through the throw. |
| 5–6 · Help occupied | The helper walls F. At 1.80 s H leaves the first hook’s carry range. Neither hook owns H. Check how close both defenders still are before judging the window. |

The **Coverage** link at release highlights the helper’s actual job on F. The saved slot ID for F in this personnel group is Y. The [engineering record](docs/football-intelligence/BB-FI-06A.md) gives the timing, limits and controls.

## Review the Mesh crossing window

Save [Mesh · Read the crossing window](docs/examples/mesh-choice-review.json) to Files. In this build use **Practice → Script settings and sharing → Import script → Open on field**. Choose **Run play**, finish the rep and open **Film → QB reads**. **Show decision on field** jumps to the QB decision. Scrub to compare the moments below. **Next rep** loads a paused snap.

- **A and B** use the same right hash, safety pressure, read order and seed. In A, H keeps crossing. In B, H clears Y at 2.33 s, decides to settle at 2.43 s and starts braking. The QB recognizes the change at 2.57 s. Compare H at **2.93 s**, about five yards deep. Both throws are incomplete.
- **C and D** use the left hash. At **2.15 s** look for the nickel following H in C and Will near the stop in D. H keeps running in both. The trail is evidence of pursuit, regardless of the called coverage.
- **E** moves H to third in the progression. At **2.38 s** the QB has insufficient evidence and advances. **F** shows an authorized hot throw to RB at **1.80 s**. H keeps the fixed cross after release.

Only the experimental v9 pins install this choice on supported stock Mesh. Keep the pins intact. A drawing alone still uses the default hybrid reads. [Model limits and evidence](docs/football-intelligence/BB-FI-09A.md)

## Review QB vision

The [six pinned examples](docs/examples/qb-vision-review.json) compare the original strict QB and an experimental six-tick delivery delay. This is a replay option. New drawings still use hybrid reads.

1. Use **Practice → Script settings and sharing → Import script**. Choose **Open on field**, then **Run play**. At the end open **Film → QB reads**. Tap **Show decision on field**. Use **Next rep** for each comparison.
2. Compare A and B against Cross Dog. Pressure appears at tick 75, becomes available at 81 in B, and the next permitted read at 82 sends the ball to RB. In C, compare SS at the snap and 1.27 s with B. He rotates down from the same starting look.
3. In D scrub to **1.48 s**. Y has projected space but DT is in the lane. In E the QB receives pressure evidence and is sacked before any receiver scan. In F check the second read at **1.83 s** before grading the incomplete pass.

The report separates perceived threats from physical pressure. At 60 ticks per second, six ticks are 0.10 s. This is a synthetic timing control. The [engineering record](docs/football-intelligence/BB-FI-08A.md) explains the limits of these estimates.

## Read the lane with MIKE

Download [Read the lane · Z out and bend](docs/examples/corner-lane-review.json). Choose **Practice → Script settings and sharing → Import script → Open on field**. Keep the eight replay pins. Use **Next rep** to stage each play and **Run play** when ready.

1. Start on **rep 6**. Z is first in the progression on the right hash. Find the right corner on Z and MIKE on Y. Run to the end and open **Film → QB reads**. Look for **lane closed (MIKE)**. The quarterback saw movement from 1.03 s and made the decision at 1.13 s.
2. Compare **rep 7**. MIKE rushes on Double A. Find the deep-half safety and check the lane again. On **rep 8** the safety has Y in Cover 0.
3. Return to **rep 2** for the Cover 1 comparison on the opposite hash. Compare the release space on the two sides. **Reps 1 and 5** end the route on the out instead of bending back inside.

These are customized Stick routes under the existing strict QB v8. The [offline corner experiment](docs/football-intelligence/BB-FI-03A.md#matched-early-reads-and-corner-grading) is separate. A defender in the throwing lane can affect the read without taking ownership of the intended receiver.

## Can the safety get there?

Import [six safety comparisons](docs/examples/corner-safety-review.json) through **Practice → Script settings and sharing → Import script**. Choose **Open on field**. These Double A examples keep the right corner on Z. Find the strong safety before each snap.

- **Reps 1 and 4** show the stock deep half on opposite hashes.
- **Reps 2 and 5** give the safety the same outside landmark. Pause at **1.03 s**. Which safety has reached the area where Z will bend?
- **Rep 3** repeats rep 2 with a wider safety alignment. **Rep 6** sends the safety inside from the same start as rep 5.

Finish the play and open **Film → QB reads**. Check Z at **1.13 s**. The QB passes over Z in reps 3 and 5. The corner keeps his man assignment in all six. The shorter window is a model estimate. These drawn paths are controlled examples, not automatic coverage adjustments.

### Same throw, different finish

Import [two late-safety reps](docs/examples/late-safety-review.json) separately. Run A and B and pause each at **1.13 s**. Compare the safety’s start and the QB’s release to Z. Predict whether the safety can reach the ball before resuming. At **2.43 s**, compare the finish. The same pass is caught by Z in A and intercepted by SS in B. This pair was selected to illustrate the contrast, not to estimate interception rates.

## Corner support through contact

Save [Corner support · Who is blocking?](docs/examples/corner-contact-review.json). Choose **Practice → Script settings and sharing → Import script → Open on field**.

1. Stage **rep 8** with **Next rep**. Run Buck Sweep and open **Film**. Tap **LG picked up Right CB** to pause at **2.25 s**.
2. Advance to **2.53 s**. Find the running back inside LG and the right corner outside LG. Which defender can reach the runner? Resume and check who makes the stop.
3. Compare **rep 7** on the other hash. In **reps 1–6**, identify the ball carrier before deciding whether the corner should leave Z. The end of a block alone does not confirm a give.

These are stock engine pins. The [offline timing study](docs/football-intelligence/BB-FI-03A.md#corner-release-and-contact-timing) separately compares a proposed movement read with the actual blocks in those films.

## Keep Z through misdirection

Import [six counter and screen reps](docs/examples/corner-reset-review.json) through **Practice → Script settings and sharing → Import script → Open on field**. Run each rep and scrub Film.

- **1–2** At 0.73 s the back passes close to the QB. Track the ball. At 1.27 s compare Y and the right corner across hashes.
- **3–4** Compare the incomplete and completed RB screens. When would you let the corner leave Z?
- **5–6** Pause at 1.48 s and follow the middle screen through the line.

The [timing table](docs/football-intelligence/BB-FI-03A.md#counter-and-screen-reassessment) shows a proposed read separately from stock playback.

## Compare hybrid and strict QB reads

Save the [six-rep QB review](docs/examples/strict-qb-review.json) to Files. In this build, use **Practice → Script settings and sharing → Import script → Open on field**. Run each rep to the end, open **Film → QB reads**, then tap **Show decision on field**. Open **Film → Play breakdown** to jump to a rejected read. The first pin runs normal hybrid play v6. The other five explicitly select experimental play v7. Leave the pins intact. Unpinned plays and new comparisons use hybrid.

| Rep | What to watch |
| --- | --- |
| 1–2 | Y Cross against Cover 3. Both release at 1.88 s. Hybrid takes the clearer RB. Strict takes viable first read Y and the throw falls incomplete. Compare the choice separately from the catch. |
| 3 | Stick. Y is covered at 1.28 s. Watch H become the next evaluated read at 1.63 s. |
| 4 | Stick against Cross Dog. At 1.28 s Mike triggers the authorized RB answer behind five-man protection. |
| 5–6 | Drive. On third-and-5 the QB projects room after the catch for H. On fourth-and-10 he rejects H at 1.58 s and takes X at 1.93 s. |

Strict rows show the window when each route was checked. Hybrid rows show the final scan. The pilot estimates defender closing from movement and uses a simplified pressure read. Both are modeling choices. [Policy scope, assumptions and tests](docs/football-intelligence/BB-FI-04A.md)

## Review QB hot answers

Save the six-rep script to Files. In **Practice → Script settings and sharing → Import script**, select the file and tap **Open on field**. All reps start first-and-10 at the offense’s 30-yard line. [QB hot answer script](docs/examples/qb-hot-coach-review.json)

- Run **rep 1** and open **Film → QB reads**. The QB takes Y at **1.17 s**. RB has separation, and the table shows a defender in his throwing lane. On the right hash in **rep 4**, the QB can take RB at **1.12 s**.
- Run **reps 2 and 5** against Cross Dog. In **Film → Play breakdown**, tap **QB saw Right end come free** at **1.37 s** to see the rusher. The QB waits for H at **1.48 s**.
- Run **reps 3 and 6** with RB helping against the same Cross Dog call. Film shows **RB picked up Mike** at **0.87 s**. The right tackle has the end when you scrub to **1.37 s**, and the QB releases from the progression at **1.97 s** on the left or **2.20 s** on the right.

Grade the rusher, the throwing lane and the QB’s timing separately from whether the pass is completed. Independent coach grades are pending. [Hot-read regressions](tests/qb-hot.test.mjs)

## Review third-down decisions

Import the six-rep script through **Practice → Script settings and sharing → Import script**, then tap **Open on field**. Each rep runs Four Verticals against Cross Dog at the offense’s 30-yard line. The play, defense and seed stay paired while the distance changes. [Third-down review script](docs/examples/third-down-coach-review.json)

- On **third-and-5**, run rep 1 and open **Film → QB reads**. The QB throws to RB at **1.37 s** with room to reach the marker after the catch.
- On **third-and-10**, run rep 2 and compare the table. RB is short of the marker and the QB throws to Y beyond it.
- On **third-and-28**, run rep 3. In **Film → Play breakdown**, compare the first hot scan at **1.37 s** with the release at **1.60 s**. The QB checks down as the end closes. Reps 4–6 repeat the three distances on the right hash.

Grade each decision with the projected catch point, available lane and pressure timing. Independent coach grades are pending. [Third-down regressions](tests/qb-third-down.test.mjs)

## Review Inside Zone Glance

Choose **Offensive play → Gun Trips Right → Inside Zone Glance RPO** and **Defensive call → General concepts → Cover 3**. Set the left high school hash, first-and-10 at your 35. In **Tools → O-line**, check which linebacker the line leaves for the QB. Run the play and tap the **0.60 s** decision in **Film → Play breakdown**.

For a controlled comparison, save the [six-rep Glance script](docs/examples/glance-rpo-coach-review.json). Use **Practice → Script settings and sharing → Import script**, pick the file and tap **Open on field**. Each rep waits for **Run play**. Use **Next rep** to see the next alignment.

| Reps | Watch the backside linebacker at the mesh | QB decision |
| --- | --- | --- |
| 1 and 4 | Will on the left hash and Mike on the right hash fit downhill. | Pull and throw behind him to X or Z at 0.73 s. |
| 2 and 5 | The same linebacker gains depth under the route. | Give inside zone to the back. |
| 3 and 6 | The linebacker fits again, but the corner plays tight man coverage. | Give. Tap the decision in Film to see the corner and receiver linked. |

Reps 4–6 mirror the first three from Gun Trips Left. All six use seed 27. Grade the unblocked defender, the throwing window and the QB's choice before looking at the gain. Independent coach review is pending. [Glance regression tests](tests/rpo-glance.test.mjs)

## Review the Zone Read Bubble

Import the six-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Each rep starts first-and-10 from the offense’s 35-yard line. The first three show Gun Trips Right on the left high school hash. Reps 4–6 mirror the reads from Gun Trips Left on the right hash. [Zone Read Bubble practice script](docs/examples/zone-read-bubble-coach-review.json)

- In **rep 1**, run the play and open **Film → Play breakdown**. Jump to the give at **0.60 s**. The edge stays outside and RB takes the inside run.
- In **rep 2**, the edge squeezes the back. The apex stays wide and the QB keeps. Jump to the keep at **0.60 s**, then step forward to follow the QB.
- In **rep 3**, the apex steps down as well. Jump from the pull at **0.60 s** to the bubble release at **0.73 s**. Watch the ball travel behind the line to the slot. The blocking plan and scout card name both read defenders.

The rep changes the defensive fit to isolate each read. Evaluate the observed movement and the QB’s decision separately from the gain. Independent coach grades are pending. [Zone Read Bubble regressions](tests/rpo-zone-read.test.mjs)

## Review delayed pressure pickups

Import the six-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. All six reps use Four Verticals, a set shift and the same six rushers from a custom 3–4 Under look. [Delayed pressure practice script](docs/examples/late-pressure-coach-review.json)

- In **rep 1**, run five-man half slide. Open **Film → Play breakdown** and jump to the front reset at **−1.00 s** and the hot read on Mike at **1.33 s**.
- In **rep 2**, the back takes Mike. Tap **LT took Left end so LG could pick up Will** at **0.95 s**, then **LG picked up Will** at **1.78 s**. The center takes Will at **1.97 s** as the QB gets ready to throw.
- In **rep 3**, the same six blockers use single blocks. Watch Will come free. Reps 4–6 repeat the three protections on the right high school hash.

Compare who has each rush before and after the exchange. Grade the timing and who is in position separately from the outcome. Independent coach grades are pending. [Delayed-pressure regressions](tests/late-pressure.test.mjs)

## Review full-slide protection

Import the six-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. The first three reps slide right from the left high school hash. Reps 4–6 slide left from the right hash. [Full-slide practice script](docs/examples/full-slide-coach-review.json)

- Run **rep 1** and open **Film → Play breakdown**. Jump to the back's scan at **0.50 s** and his pickup of the backside end at **0.92 s**.
- Run **reps 2 and 3** against the same alignment. In rep 2, the end rushes and RB stays on that side while the QB sees the free inside threat. In rep 3, the end drops and RB steps across for DT, meeting him at **1.23 s**. On the right hash in rep 6, the back picks up NT at **1.28 s**.

You can also open **Tools → O-line** and tap the same scan and pickup events to highlight the back's assignment. Independent coach grades are pending. [Full-slide regressions](tests/full-slide.test.mjs)

## Review Duo double teams

Import the eight-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Run the rep you want to watch, then open **Film → Play breakdown** or **Tools → O-line**. Reps 1–4 start on the left high school hash. Reps 5–8 start on the right. [Duo practice script](docs/examples/duo-coach-review.json)

- **Reps 1 and 5, Even Over.** The left guard controls the nose tackle while the center climbs to Mike at **0.38 s** and makes contact at **0.57 s**.
- **Reps 2, 3, 6 and 7, Odd.** Compare the nose double against a stock fit and a linebacker who crosses the center's face. In rep 7, the right guard takes over the nose and the center picks up Mike at **0.53 s**.
- **Reps 4 and 8, Tite.** Mike moves sideways at **0.70 s**. The right guard stays on the double through those steps, climbs at **0.72 s** and contacts Mike at **0.93 s**.

Grade the remaining blocker's leverage, the climber's path and when he makes contact. The eight snaps are modeled examples awaiting independent coach grades. [Duo regressions](tests/duo-blocking.test.mjs)

## Review Counter timing

Import the six-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Run the rep and tap **Run review** beneath the field. Tap a timed event to jump to that frame. Reps 1–3 use the left high school hash. Reps 4–6 repeat the looks on the right. [Counter practice script](docs/examples/counter-coach-review.json)

- **Reps 1 and 4, Odd.** The tackle turns up at **1.77 s**. The back accelerates behind both pullers and crosses at **2.03 s**.
- **Reps 2 and 5, Even Over.** Will ties up the tackle short of the wrap at **1.82 s**. The back moves on at **2.47 s** and crosses at **2.68 s** with the wrap still short.
- **Reps 3 and 6, 3–4 Under.** The guard is tied up short of his kick-out at **1.22 s**. He reaches the lane while still engaged at **2.47 s**. The back is tackled short of the line.

Grade each puller's location and the back's decision from the timed frames. Independent coach grades are pending. [Counter regressions](tests/counter-timing.test.mjs)

## Review box and spill on Counter

Import the four-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. The offense, Tampa 2 defense and seed are paired on each high school hash. Run a rep and tap **Run review** under the field to jump to its fit events. [Counter Box and Spill script](docs/examples/counter-spill-coach-review.json)

- **Reps 1 and 3, Box.** At **1.33 s**, the right end keeps his outside shoulder free against the kicking guard. Follow the back as he cuts inside.
- **Reps 2 and 4, Spill.** The right end wrong-arms at **1.20 s**. The safety replaces on force at **1.32 s** as the back bounces. The left-hash corner is wide. The right-hash corner is blocked. Watch Will stay in the backside Left B gap through the bounce.

Compare the safety's path with the corner's position and the back's lane. Independent coach grades are pending. [Box and Spill regressions](tests/counter-spill.test.mjs)

## Review the scrape exchange

Import the six-rep script with **Practice → Script settings and sharing → Import script** and tap **Open on field**. Run each rep and open **Run review** beneath the field. Reps 1–3 are on the left high school hash. Reps 4–6 are on the right. [Read Option scrape script](docs/examples/read-option-scrape-coach-review.json)

- **Reps 1 and 4, Keep.** The end squeezes the dive and the QB keeps at **0.57 s**. Mike scrapes across above the guard, turns down at **1.10 s** and makes first contact with the QB.
- **Reps 2 and 5, Give.** The same end starts wider. The QB gives at **0.57 s**. Mike holds through the mesh and folds back at **0.77 s** as the back separates.
- **Reps 3 and 6, Pistol Keep.** After the mesh, follow the QB to the edge along his drawn route while the back sells the dive.

Grade the exchange separately from the result of the snap. Independent coach grades are pending. [Read Option regressions](tests/scrape-exchange.test.mjs)

## Review run fits against jet motion

Import the six-rep script with **Practice → Script settings and sharing → Import script**, then tap **Open on field**. Reps 1–3 start on the left high school hash. Reps 4–6 repeat the looks on the right hash. [Jet motion run-fit script](docs/examples/jet-run-fits-coach-review.json)

- **Reps 1 and 4, GT Counter Left with an adjustment.** Watch H jet right and the perimeter bump while Will and Mike stay in the box. In **Run review**, jump to the right guard pulling left at **0.28 s** and then to the back bending left at **1.57 s**. Will fits the Right B cutback and the strong safety owns right force.
- **Reps 2 and 5, GT Counter Left with a hold.** Compare the same look with the defense holding its pre-snap alignment. Follow the same guard read and backside fit.
- **Reps 3 and 6, Duo.** Scrub to **1.40 s** to see Will in the Left B cutback and the right end holding force. Scrub to **1.80 s** to see them pursue once the runner clears those fits.

Independent coach grades are pending. [Jet motion regressions](tests/jet-run-fits.test.mjs)

## Review lead blocks against delayed pressure

Import the six-rep script with **Practice → Script settings and sharing → Import script**, then tap **Open on field**. Reps 1–3 use the left high school hash. Reps 4–6 use the right. [Delayed run-fit script](docs/examples/delayed-run-fits-coach-review.json)

- **Reps 1 and 4, Wing Power.** In **Run review**, jump to the right end reading the pull and breaking to Right C at **0.27 s**. In **Film**, the right tackle takes him at **0.28 s**. The pulling guard reaches the lane at **1.45 s**, ahead of the back.
- **Reps 2 and 5, Fullback Insert Zone.** Mike fills Right A on the guard steps. At **0.83 s**, the fullback is tied up short of his turn. The back keeps pressing the track and moves on at **1.50 s** with the lead block still short.
- **Reps 3 and 6, Fullback Insert Zone with a tighter track.** The fullback gets to the turn and takes Mike at **0.77 s**. The back crosses after the block at **1.55 s**.

Independent coach grades are pending. [Delayed run-fit regressions](tests/delayed-run-fits.test.mjs)

## Review a tackle-end stunt

Import the four-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Reps 1–2 start on the left high school hash. Reps 3–4 repeat the looks on the right. [Stunt pickup script](docs/examples/stunt-pickup-coach-review.json)

- **Reps 1 and 3, automatic half slide.** After running the rep, open **Tools → O-line**. At **0.68 s**, the left tackle takes the nose and the left guard sets for the looping end. The dotted link marks the guard's assignment. Jump to **0.70 s** to see the pickup.
- **Reps 2 and 4, drawn tackle set.** The left tackle keeps the wider set. In **Film**, jump to the center taking the looping end at **1.03 s**.

Independent coach grades are pending. [Stunt pickup regressions](tests/stunt-pickup.test.mjs)

## Review RB check-release

Import the four-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Both looks use Play-action Yankee against the same Tampa 2 alignment with **RB check-release**. Reps 1–2 use the left high school hash. Reps 3–4 use the right. [Check-release script](docs/examples/check-release-coach-review.json)

- **Reps 1 and 3, safety rushes.** In **Tools → O-line**, jump to **1.13 s** to see the back hold his check for the safety already coming downhill. At **2.27 s**, the back picks him up and stays in.
- **Reps 2 and 4, safety drops.** In **Film**, jump to **1.13 s** to see the back release with the lane clear. Follow him into the outlet and watch the QB find him underneath.

Independent coach grades are pending. [Check-release regressions](tests/check-release.test.mjs)

## Review green dog after check-release

Import the six-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Run Four Verticals from Gun Doubles against a 3–4 Odd front. Reps 1–3 start on the left high school hash at the offense's 30-yard line. Reps 4–6 use the right. [Green-dog review script](docs/examples/green-dog-coach-review.json)

- **Reps 1 and 4, green dog with late pressure.** Let the rep finish, open **Film → Play breakdown** and tap the back's hold at **1.13 s**. He takes Mike at **1.67 s** on the left or **1.48 s** on the right. The rush outside linebacker joins at **1.78 s** or **1.60 s**, respectively, after the block has held for at least 0.10 s.
- **Reps 2 and 5, Mike drops.** Tap the RB's release at **1.13 s**. The linebacker travels with the back into the outlet.
- **Reps 3 and 6, Man on RB.** The back takes Mike again. The linebacker stays with the back through the pickup.

The contact window is a teaching-model timing. Independent coach grades are pending. [Green-dog regressions](tests/green-dog-check.test.mjs)

## Review edge man coverage on a tight end

Import **Edge man coverage · TE chip and release** through **Practice → Script settings and sharing → Import script** and tap **Open on field**. The eight pinned Wing TE Chip Sail reps use both high school hashes from the offense's 30-yard line. An older rush path remains on the defender assigned to Y. [Edge man review script](docs/examples/edge-tight-end-coach-review.json)

- **Reps 1 and 5, 4–3 end.** Run the rep and open **Coverage → Film events**. Tap the man key at the snap, Y's chip on Sam at **0.07 s** and Y's release at **0.47 s**. Follow the end on Y through the contact.
- **Reps 3 and 7, 3–4 outside linebacker.** The linebacker carries Y while Y chips the end. Watch the same cue times.
- **Reps 2, 4, 6 and 8, immediate release.** Compare the same man defender at **0.82 s** when Y has had more time to climb the seam.

Grade the man defender's first steps and leverage through the release separately from the result. Independent coach grades are pending. [Edge man regressions](tests/edge-tight-end.test.mjs)

## Review run fits against two tight ends

Import the four-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Both tight ends are attached in Singleback Ace. Reps 1–2 use the left high school hash. Reps 3–4 use the right. [Two-tight-end review script](docs/examples/two-te-run-fits-coach-review.json)

- **Reps 1 and 3, Wide Zone vs. 4–3 Under Box.** After running the rep, open **Run review**. The left end and Sam own the Left and Right D edges. Jump to the safety's Left C alley and to Will's Left A cutback at **0.22 s**.
- **Reps 2 and 4, Counter Left vs. 3–4 Under Spill.** In **Run review**, jump to Jack's wrong-arm at **1.38 s**. SS is outside Jack on Left D force, Sam owns Right D, and Mike holds the Right B cutback with the ball still behind the line. The map shows Left C open with this call.

Independent coach grades are pending. [Run-fit regressions](tests/two-te-run-fits.test.mjs)

## Review the turn from run fit to pursuit

Import the four-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Reps 1–2 use the left high school hash. Reps 3–4 repeat the looks on the right. [Run pursuit script](docs/examples/run-pursuit-coach-review.json)

- **Reps 1 and 3, Pin-and-Pull Left vs. 4–3 Over Box.** Pause and scrub to **1.80 s**. The back is wide behind the line and Mike is home in the Right A cutback. In **Run review**, jump to Mike leaving the fit at **2.08 s** on the left hash or **2.37 s** on the right. Step forward to see him accelerate across the formation.
- **Reps 2 and 4, Toss Crack vs. 4–3 Over Spill.** In **Run review**, jump to **1.83 s** to see the safety take a pursuit angle as the back gets outside his fit. Scrub to **2.00 s** to see Will still in the Left B cutback.

Grade when each defender leaves his fit and how he builds speed separately from the gain. Independent coach grades are pending. [Pursuit regressions](tests/run-pursuit.test.mjs)

## Review force after a block shed

Import the six-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Each rep is Toss Crack against the same 4–3 Over Tampa 2 call. Reps 1–3 use the left high school hash. Reps 4–6 repeat the looks on the right. [Force recovery script](docs/examples/force-recovery-coach-review.json)

- **Reps 1 and 4, back turns up behind the line.** In **Run review**, jump to the right end shedding H and working back outside at **1.83 s**. At **2.23 s**, his outside shoulder is back in position. At **2.28 s**, he pursues as the runner comes within reach.
- **Reps 2 and 5, back keeps stretching.** At **1.83 s**, the same end sheds H and takes a pursuit angle. The runner is already gaining width too quickly for the end to reset force.
- **Reps 3 and 6, free edge.** H releases without blocking the end. Jump to the end's pursuit at **1.58 s** to compare his first steps with the blocked rep.

Check the end's outside shoulder and timing separately from the tackle result. Independent coach grades are pending. [Force recovery regressions](tests/force-recovery.test.mjs)

## Review alley support on the perimeter

Import the six-rep script through **Practice → Script settings and sharing → Import script** and tap **Open on field**. Each rep runs Toss Sweep Right against 4–2–5 Over Tampa 2 at the offense's 30-yard line. Reps 1–3 use the left high school hash. Reps 4–6 repeat the looks on the right. [Alley support script](docs/examples/perimeter-force-coach-review.json)

- **Reps 1 and 4, nickel replaces force.** In **Run review**, jump to the nickel widening at **1.32 s** and setting the edge at **2.02 s**. RT still has the end, and Will holds Left B. In rep 4, Y picks up the nickel and takes him out of the fit at **2.05 s**.
- **Reps 2 and 5, help starts deep.** Scrub to **1.32 s**. Both alley defenders are too far from the force point to get there before the runner.
- **Reps 3 and 6, runner cuts inside.** Jump to the nickel widening at **1.28 s**. At **1.57 s**, the back plants and the nickel returns to the alley.

Grade the replacement's outside leverage and arrival separately from the tackle. Independent coach grades are pending. [Perimeter force regressions](tests/perimeter-force.test.mjs)

## Compare pursuit and force recovery

Import [seven pinned reps](docs/examples/pursuit-motion-review.json) through **Practice → Script settings and sharing → Import script** in a build that supports run-fit v12. Tap **Open on field**, play and pause, then use **Run review** and the frame buttons. Keep the pins to retain the experiment. Ordinary snaps and unpinned reps still use v11.

- **1–2** Watch N as the back cuts inside at 1.57 s. In the original film N reverses immediately. In the experiment his assignment changes immediately and his first step left comes at 1.80 s.
- **3–4** Compare the same cut at equal top speed. N first moves left at 1.73 s with quicker acceleration and braking and at 1.88 s with slower acceleration and braking.
- **5–6** At 1.83 s RE sheds H. Watch outside leverage return at 2.25 s when the back turns up. In the wide rep the shoulder is 4.91 yards away with only 0.52 s left. Follow the pursuit angle.
- **7** At 1.32 s N starts replacing RE. Check the outside shoulder at 2.02 s, when N actually earns force. Grade the defender's path and leverage independently of the gain.

The cue on each card gives the aim and lateral velocity. Staff clips sample every three frames. Use pinned board film for exact steps. These timings are modeled and await coach review. [Engineering record](docs/football-intelligence/BB-FI-02A.md)

## Coach walkthrough

1. On offense, choose Gun Wing Left and Split Zone. On defense, choose 3–4 Under and Sam Fire Zone.
2. Open **Tools → Run fits**, check the shaded nose and edge assignments, and run the play. Pause for one-frame steps or select an event in Film to jump to it.
3. In **Film**, choose **Pin to practice**. Select or name a script and add a coaching cue. **Pin to script** returns to the script. **Pin and preview cards** goes straight to Staff install.
4. Choose **Download staff file** for a standalone HTML file with the replay and cue, or **Print or save PDF** for scout cards.

In **Staff install**, choose a **Practice period** when your script has multiple periods. Scout cards, call sheets and QB wristbands use that selection. Downloaded staff files and call sheets include the selected reps. Rep numbers follow the full script so staff can refer to the same call.

At practice, open **Staff install → Field view** to show one scout card at a time. Use **Previous**, **Next**, or the card picker to move through the selected cards. **All cards** returns to that set. Field view also works in the downloaded staff file when opened in a browser.

Use the synthetic Week 7 script to check the iPad handoff, offline replay and actual-size wristband print. [Device checklist and fixture](docs/STAFF_PACK_VALIDATION.md)

Use **Game plan** to save an opponent’s repeatable looks and compare two defensive calls with the same rep seeds. Open either film from **Look-by-look** and pin it to the same script to include both clips. To start with three pinned examples, choose **Practice → Load demo install**.

If a saved offense becomes unavailable, choose **Replace scout call** in the scout chart. Pick a run or pass call that matches the charted type. The replacement applies throughout the plan. Looks with the same call, down, distance, ball spot and hash combine their snap counts. **Undo** restores the previous chart.

[Private hosted Blitz Board](https://blitz-board-football-plays.zmalakzaygmail-com.chatgpt.site)

## Run the Inside Zone Bubble RPO

Choose **Gun Trips Right → Inside Zone Bubble RPO**. In **Setup → Situation**, use **Own 35**, **1st and 10**, and the **High school** hash profile. Run it against **Cover 3** to see the give and **Nickel Overload** to see the pull for a bubble throw. Both are in **General concepts** on defense. Repeat from the other hash.

After the rep, open **Film** and tap the RPO decision to locate the read defender. The event names the cue that led to the decision. The release and catch or incompletion appear as separate events.

## Reuse a weekly practice script

In **Practice**, select a previous install and choose **Duplicate script**. Name the new install and choose **Create copy**. The copy carries the rep order, coaching cues, diagrams, wristband codes and pinned film. Use the script picker to switch between installs.

To prepare for a different opponent, pick a **Scout defense for this copy** and apply it to a practice period or all linked reps. Set a period in **Edit practice rep** or bring it in from the import file. The review counts the matchup changes and any replay pins that the copy will clear. The original script retains its exact film. Use **Create & preview cards** to check the new scout cards.

The board’s **Practice** button opens the selected script. Choose **Open on field** to bring up the first linked rep at pre-snap. **Previous** and **Next rep** load the adjacent linked drawing. Tap **Run play** when ready. **Reset** returns to the current rep’s starting formation, and **Script** opens its list of reps. Use **Watch** on a row to play it immediately.

## Import a practice script

Open **Practice → Script settings and sharing** to download the CSV template or import a CSV, Excel `.xlsx` workbook, PDF, or photo. For Excel, select the worksheet. Map columns and review the source rows, then import the selected rows as a new script. **Call** is the only required column. Use the first populated row for spreadsheet headers and up to 64 reps per script.

Enter ball spots as `Own 35`, `Opp 35`, or yards from your own goal line. Use **Edit row** to fix values or link a stock or saved matchup. A printable call can be linked later from **Edit → Manage this rep → Link current board matchup**. Staff install includes printable calls and shows diagrams for linked reps. The field controls step through linked matchups in script order.

In import review, choose **Defense for blank looks** to set one scout defense for rows without an opponent look. To link a staff call name that repeats, use **Edit row** to choose its playbook call, then **Apply to matching rows**. The option appears for included, unlinked rows with the same call, formation, and opponent look. Choose **Import & preview cards** to open the new script’s scout cards. Use the same Staff install to print the call sheet or QB wristbands.

Excel uses the displayed cell values, so a wristband code formatted as `07` keeps its leading zero. Worksheet row numbers appear in review with gaps for blank rows.

For PDFs, use a table with left-aligned headers and one line per rep. Include a **Call** or **Play** header and repeat the same headers on each practice page. Use up to 24 pages and 6 MB. Review shows page and row references and lists skipped pages. [Sample practice PDF](tests/fixtures/practice-script.pdf)

For scans, use an upright photo of a printed English practice table or an image-only page in a PDF. Photos can be JPEG, PNG, WebP, or HEIC/HEIF when the browser can open it. Use up to 6 MB per file. The reader runs on the device and flags uncertain text. Choose **Edit row → View source image** to compare the original with the extracted values before importing. [Sample practice photo](tests/fixtures/practice-photo.jpg) · [Sample scanned PDF](tests/fixtures/practice-scanned.pdf)

The scan reader loads the bundled Tesseract worker, WebAssembly core and English model only when needed. [Tesseract.js 7.0.0](https://www.npmjs.com/package/tesseract.js/v/7.0.0) · [Worker license](dist/tesseract-js-7.0.0.LICENSE.txt) · [Tesseract core 7.0.0](https://www.npmjs.com/package/tesseract.js-core/v/7.0.0) · [Core license](dist/tesseract-core-7.0.0.LICENSE.txt) · [English model 4.1.0](https://github.com/tesseract-ocr/tessdata_fast/tree/4.1.0) · [Model license](dist/tesseract-eng-4.1.0/LICENSE.txt)

## Print QB wristbands

Assign a **Wristband code** in **Edit practice rep** or include it on import. Open **Staff install** and choose **QB wristbands**. Set the insert width and height for your wrist coach, then use **Print or save PDF** at actual size. The preview uses 3.5 by 2 inches to start and adds inserts as calls fill the space.

Repeated reps can share a code for the same call. The preview identifies conflicting codes by rep number. The same codes appear on the call sheet and scout cards.

## Group a coaching call sheet

In **Staff install**, choose **Call sheet only** and group by script order, down and distance, field position, or practice period. Each row shows its original rep number, QB code, situation, call, and coaching cue. **Download call sheet** saves the same sections as a standalone HTML file. Use **Print or save PDF** for a paper copy.

**Backed up** starts at your own 10. **Red zone** starts at the opponent 20, and **Goal line** starts at the opponent 5. Rows with missing down, distance, field position, or period stay on the sheet in the applicable unspecified section.

## Organize saved plays for the week

Enter tags such as `Week 6, Red zone` when saving a play. Use **Playbook → Manage** to tag an existing offense, defense, or matchup. Use the same week or opponent tag across the calls you want together.

In **Playbook**, choose **Filter by tag**. The Offense, Defense and Matchups tabs and the text search narrow that view. The search also matches tag text. Both backup formats carry the tags with each saved play.

## Data during a move

The Git handoff contains application source, synthetic examples, tests and historical commits. The app’s coaching records live in browser storage, scoped to the site and browser profile.

On the browser that has the work, open **Playbook → Backup and restore → Download workspace backup**. The JSON carries the current board, drive with recorded snaps, drawing grid, saved plays, practice scripts and game plans. **Download playbook backup** saves the library in the original format for sharing or import on an older Blitz Board.

On the destination browser, choose **Restore from file** and review the new entries. Select **Replace this browser’s board, drive and drawing grid** to bring over the workspace, then choose **Apply restore**. With the box clear, the restore only adds missing library IDs. If the backup has an empty drive, selecting the box clears the destination drive. Existing entries with matching IDs keep their content. Undo and redo history belong to the current tab.

## Deploy

Run npm run verify from a clean commit. The deployable site is the contents of dist/ and its entry point is index.html. Serve the directory over HTTPS from a static host with correct JavaScript and CSS MIME types. The OCR reader fetches the English model as a gzip asset. No server build, database provisioning or account integration is required for the current private app.

The existing ChatGPT Site is configured by [.openai/hosting.json](.openai/hosting.json). For that Site, open the configured source checkout with the Sites source workflow, verify and package the matching commit, then save and deploy privately to its existing audience. Use Sites version history to roll back a release and retain the published commit and test totals. For an independent host, publish dist/ as the static directory and keep the existing Site’s identity separate from that deployment.

The current model is a coaching tool with configurable rules and probabilistic results. Refer to the engine audit before using its outputs as prediction, player evaluation or live-game advice.

## Repository guide

| Document | Use |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Working rules and decisions for Codex. |
| [ROADMAP.md](ROADMAP.md) | Ten milestones, dependencies, acceptance and test gates. |
| [FOOTBALL_ENGINE.md](FOOTBALL_ENGINE.md) | Football rules, execution model, evidence and compatibility. |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | Prioritized bugs, limitations and next slices. |
| [CHANGELOG.md](CHANGELOG.md) | Shipped and verified changes. |
| [Technical architecture](docs/ARCHITECTURE.md) | Module guide, data contracts and deployment boundaries. |
| [Technical audit](docs/TECHNICAL_AUDIT.md) | Findings, evidence and verification record. |
| [Commercial plan](docs/COMMERCIAL_PLAN.md) | Buyer, competitive review, pilot, pricing and cost assumptions. |
