# Trips and Bunch coverage exchanges

The tests mirror the formation on the left and right high school hashes at the offense’s 30-yard line on first-and-10. Stock film uses seed 27. Receiver numbers reflect the snap alignment, with No. 1 widest on the side of the formation. The matrix uses synthetic plays for coach review.

## Review the Bunch Box correction

Import **Bunch Box · High school hash review** from **Practice → Script settings and sharing → Import script**. Tap **Open on field**. **Next rep** stages the drawing and **Run play** starts its film. [Six-rep Bunch review script](examples/bunch-box-hash-review.json)

- **Rep 1** revisits the left-hash Bunch Switch against stock Box. In the original rep 3 at about 1.47 s, the Mike locked Y from about 15 yards away laterally. Coverage v7 checks the defender’s hook or flat lane and whether the defender can take the receiver. On the same saved setup with the new rule, the Mike keeps his hook and the nearby nickel carries Y.
- **Reps 4 and 6** put stock Bunch on the short side and wide side of the same right high school hash. The ball is about 17.8 yards from the nearby sideline and 35.6 from the far one. The three stock bunch receivers keep their 5.45-yard spread in both drawings. Reps 1 and 3 mirror the comparison on the left hash.
- **Reps 2 and 5** retain the corner lock controls. Track the safety when the otherwise available helper has a different job.

Existing practice pins keep the exact setup and coverage version that were saved. The original eight-rep review and its film checkpoints are below.

## Review Empty motion

Import **Empty Bunch · Motion review** through **Practice → Script settings and sharing → Import script**, then tap **Open on field**. Empty Bunch Switch starts on the wide side of each high school hash at the offense’s 30-yard line. W motions to the boundary numbers and sets for one second, creating the new bunch with the two boundary receivers. All four reps use seed 27 and coverage v8. [Four-rep Empty motion script](examples/empty-motion-coach-review.json)

- **Reps 1 and 3** use **Adjust to motion**. Run the rep to the end, open **Film → Play breakdown** and tap the underneath adjustment at **−1.00 s**. Then tap **Snap** at **0.00 s**. Look for the nickel, Mike and Will moving toward their new positions during the set. The nickel still has ground to cover at the snap.
- **Reps 2 and 4** use **Hold the pre-snap look**. Follow the same motion and compare the defenders at the snap. The offense has the same new release distribution, and the defense holds its starting spots until the snap.

Check the timing, leverage and jobs against the team's own motion rules. The fixture measures how the model applies the called check. Independent coach grades are pending. [Empty and motion regression tests](../tests/empty-motion.test.mjs)

## Review the late wheel

Import **Trips Poach · Late wheel review** through **Practice → Script settings and sharing → Import script**, then tap **Open on field**. The two pairs mirror field-side Trips from the offense’s 30-yard line, first-and-10. No. 2 runs the inside seam while No. 3 breaks out and turns upfield. Each rep uses seed 27 and coverage v9. [Four-rep late wheel script](examples/poach-wheel-coach-review.json)

- **Reps 1 and 3** give the backside safety the Poach assignment. Run the rep and open **Coverage → Film events**. Jump to the helper's **Poach No. 3 after the wheel turned up** event. The trips safety is still over the seam. Tap the handoff around **1.97 s** to see the helper in position on the wheel and the trips safety carrying the seam.
- **Reps 2 and 4** give the same helper the single receiver in man. The trips safety stays above the seam and shades the wheel while the helper plays his separate assignment.

The automated tests include the same early out continuing flat. Record when you would free the trips safety under your call's rules and how much leverage you require from the helper. Independent coach grades are pending. [Coverage regression tests](../tests/trips-bunch-coverage.test.mjs)

## Review the hook handoff

Import **Rip/Liz · Mesh hook handoff** through **Practice → Script settings and sharing → Import script**, then tap **Open on field**. Each rep runs Empty Mesh Return against Cover 3 Match on a high school hash at the offense’s 30-yard line. The same H route crosses at about four yards of depth. All four reps use seed 27 and coverage v10. [Four-rep hook handoff script](examples/rip-crossing-coach-review.json)

- **Reps 1 and 3** draw the receiving hook shallower and closer to the middle. Run the play and open **Coverage → Film events**. Jump to **stayed with crosser H** at **0.88 s**, then **passed the crosser H** at **1.47 s**. Check the new defender's position when the link changes.
- **Reps 2 and 4** use stock spacing. The first hook stays with H while the other hook is too far away and then takes another receiver. In the earlier model H switched hooks at **1.13 s** while the receiving hook was about **7.9 yards** away laterally.

The model uses 3.8 yards of lateral reach and 3.6 yards of depth for a hook handoff. The receiving hook must be unblocked and free of another route. Check those conditions against your call and grade the transfer separately from the pass result. [Crossing-route regression tests](../tests/rip-crossing.test.mjs)

## Review Cover 0

Import **Empty verticals · Cover 0 and post help** through **Practice → Script settings and sharing → Import script**, then tap **Open on field**. All six reps use Empty Four Verticals at the offense’s 30-yard line, first-and-10, seed 27 and coverage v11. [Six-rep Cover 0 script](examples/cover-zero-coach-review.json)

- **Reps 1 and 4** use stock six-man Cover 0. Check the five pre-snap man matchups in **Coverage**. FS starts inside W, the fifth receiver, and stays with him. SS takes F on the inside seam. In the archived setup, an automatic man defender started more than 22 yards laterally from his key on each hash.
- **Reps 2 and 5** use Cover 1 Robber with drawn man alignments near the same receivers. Run the play and open **Coverage → Film events**. Tap **FS capped F in the deep middle** at **0.55 s** to see the post safety take a different job against the same routes.
- **Reps 3 and 6** use 3–4 Under Cover 0 with W shifting to the boundary. Run the play to the end and open **Film → Play breakdown**. Compare **The defensive front reset its lanes after the shift** at **−1.00 s** with **Snap** at **0.00 s**. Check that Will stays near W as the front moves.

Compare the assignments and leverage against the rules you teach. The automated review covers the player positions, links and events. Independent coach grades are pending. [Cover 0 regression tests](../tests/cover-zero.test.mjs)

## Review the Palms out-and-up

Import **Palms and the late out-and-up** through **Practice → Script settings and sharing → Import script** and tap **Open on field**. These drawn Gun Doubles looks put the routes to the wide side on each high school hash from the offense's 30-yard line. No. 1 runs a go and No. 2 breaks out. All six reps use seed 27 and coverage v12. [Six-rep Palms script](examples/palms-wheel-coach-review.json)

- **Reps 1 and 4, out-and-up.** In **Coverage → Film events**, start at the trap at **0.72 s**. Jump to the safety shading the wheel while carrying No. 1 at **1.55 s** on the left or **1.47 s** on the right. The corner has outside-route leverage and the safety releases his help at **1.63 s** on the left or **2.13 s** on the right.
- **Reps 2 and 5, flat out.** The corner takes the out at **0.72 s** and the safety takes the go at **1.05 s**. Follow the slot along the flat.
- **Reps 3 and 6, corner locked on No. 1.** Jump to the same wheel shade as in reps 1 and 4. The corner keeps his called lock and the safety continues to shade the wheel.

Grade the initial trap, the safety's depth on No. 1 and the corner's arrival on the wheel separately from the pass result. Independent coach grades are pending. [Palms regression tests](../tests/palms-wheel.test.mjs)

## Review the Trips Special out-and-up

Import **Trips Special · Seam and late wheel** through **Practice → Script settings and sharing → Import script** and tap **Open on field**. The drawn Gun Trips reps mirror to the wide side from the offense's 30-yard line. No. 1 runs a go, No. 2 runs a seam and No. 3 breaks out. On the wheel reps No. 3 turns up, then widens to keep the vertical routes apart. All six use seed 27 and coverage v13. [Six-rep Trips Special script](examples/special-wheel-coach-review.json)

- **Reps 1 and 4, out-and-up.** In **Coverage → Film events**, start at the nickel's trap at **0.47 s**. The safety stays on No. 2 and shades the wheel at **1.63 s** on the left or **1.80 s** on the right. Jump to the handoff at **1.88 s** on the left or **1.97 s** on the right. The nickel is over No. 3 and the safety still has No. 2.
- **Reps 2 and 5, flat out.** Start at the same trap. No. 3 stays flat while the safety carries the seam.
- **Reps 3 and 6, nickel locked on No. 2.** Jump to the same wheel shade as in the first pair. The nickel keeps his called lock and the safety stays over No. 2 with help on the wheel.

Grade the initial trap, the safety's depth on the seam and the nickel's angle separately from the pass result. Independent coach grades are pending. [Trips Special regression tests](../tests/special-wheel.test.mjs)

## Review the Rip/Liz out-and-up

Import **Rip/Liz · Fast No. 3 turns upfield** through **Practice → Script settings and sharing → Import script** and tap **Open on field**. The six pinned Gun Trips reps mirror to the wide side from the offense's 30-yard line. The seam defender pushes with No. 3's out and the hook carries No. 2 up the seam. All six use seed 27 and coverage v14. [Six-rep Rip/Liz script](examples/rip-wheel-coach-review.json)

- **Reps 1 and 4, out-and-up.** In **Coverage → Film events**, tap the push at **0.47 s**. Jump to FS over both routes at **1.72 s** on the left or **1.88 s** on the right. The wheel hands off to SS at **1.88 s** on the left or to the nickel at **1.97 s** on the right. FS still caps No. 2 while the hook closes.
- **Reps 2 and 5, flat out.** No. 3 stays flat. Watch the same push and the post's help on the seam.
- **Reps 3 and 6, slower seam defender.** Pause at **2.13 s**. FS still has both routes while the seam defender is closing on the wheel. Only the seam defender's speed changes from reps 1 and 4.

Grade the push, the post's depth on both routes and the seam defender's arrival separately from the pass result. Independent coach grades are pending. [Rip/Liz wheel regression tests](../tests/rip-wheel.test.mjs)

## Base exchange rules

| Matchup | Read and expected film | Control |
| --- | --- | --- |
| Trips Four Verticals vs. Trips Poach · Solo | The trips-side safety stays over No. 3 and can shade No. 2 while the backside safety closes. When the backside safety is over No. 3 and in reach, the trips-side safety can carry No. 2. | A backside safety who is wide, underneath, blocked or assigned to the single receiver gives no release cue. |
| Trips Sail vs. Cover 3 Match · Rip/Liz | Fast No. 3 pulls the seam defender out. The post caps No. 2 while the hook gains leverage and shades a late wheel until the seam defender can hold depth. | The post keeps helping on any inside vertical whose assigned defender is still out of position. |
| Bunch Switch Verticals vs. Bunch Box | The inside safety caps the point's live inside stem. Once the outside corner takes that route and reaches its top shoulder, the safety can take the other inside vertical. | The safety keeps the first stem when the corner has declared it from too far away. |
| Bunch Spot vs. Bunch Box | The apex takes the quick out. The inside safety caps the vertical stem. | A wider split uses the existing Quarters fallback when the bunch check is absent. |
| Trips Sail vs. Trips Special · Stubbie | An early No. 3 out goes to the apex. The safety stays over No. 2 vertical and shades a late wheel until the apex is in position. | With No. 3 straight vertical, the safety carries No. 3 and the apex reads No. 2. |
| Trips vs. Palms · 2 Read | An early No. 2 out sends the corner to No. 2 and the safety over No. 1. | With No. 2 and No. 1 vertical, the safety stays over No. 2 and the corner carries No. 1. |

The model checks that the helper has the call’s match on that receiver, is free of a block, is within 4.4 yards laterally and is at least 0.12 yards deeper. These are the board’s thresholds for an over-the-top exchange. [Regression tests](../tests/trips-bunch-coverage.test.mjs) · [Coaching references](../FOOTBALL_ENGINE.md#coaching-references)

## Run the pinned rep on iPad

1. Save the practice file to Files and open a Blitz Board build with coverage v6. [Trips Poach practice file](examples/trips-poach-practice.json)
2. Open **Practice**, expand **Script settings and sharing**, and tap **Import script**. Select the file and tap **Watch** on **Trips Four Verticals vs. Trips Poach**.
3. Open **Coverage → Film events**. Tap **SS stayed over H and Y** around **0.63 s**, then **SS passed H over the top to FS** around **1.47 s**. The first frame shows SS protecting H, the trips No. 3. At the exchange FS is over H and SS can turn to Y, the trips No. 2.

The file pins Gun Trips Right against Trips Poach · Solo on the left high school hash with seed 27 and coverage version 6. You can also select the stock calls and hash on the board and tap **Run play**.

## Review both hashes with a coach

The review script has four pairs of pinned plays. Within each pair the formation, releases, field position and seed are identical. The second rep gives the potential helper a man lock on another receiver. Every rep starts at the offense's 30-yard line on first-and-10 and uses seed 27 and coverage v6. [Eight-rep coach review script](examples/trips-bunch-coach-review.json)

1. Import the script through **Practice → Script settings and sharing → Import script**. Tap **Watch** on rep 1. Pause the film, open **Coverage → Film events**, then step through the safety's first cap and the helper's arrival. Repeat for the next rep in the pair.
2. Record what your call asks each defender to do before reading the model checkpoints below. Identify the receiver the safety protects, who can take that route, and what leverage or timing would let the safety move. Use the same questions on the other high school hash.
3. Mark each pair **matches my rule**, **call variant**, **assignment or timing error**, or **unclear**. Record the rep number, the frame time, the expected job and the job you saw. Have coaches complete their reviews independently before comparing notes. Grade the assignment and timing on the film. Record the pass result separately.

| Reps | Call | Assignment change in the second rep | Review notes |
| --- | --- | --- | --- |
| 1–2 | Left hash Trips Poach | FS locks X, the single receiver | |
| 3–4 | Left hash Bunch Box | Left CB locks H, the inside receiver | |
| 5–6 | Right hash Trips Poach | SS locks Z, the single receiver | |
| 7–8 | Right hash Bunch Box | Right CB locks Y, the inside receiver | |

<details>
<summary>Model checkpoints to compare after grading</summary>

| Stock rep | Observable film event | Same moment in the helper-lock rep |
| --- | --- | --- |
| 1 | Around 1.47 s, SS passes H to FS and carries Y. | SS stays over H while FS is locked on X. |
| 3 | Around 0.97 s, FS passes X to the left CB and caps H. | FS carries X while the left CB is locked on H. |
| 5 | Around 1.47 s, FS passes Y to SS and carries H. | FS stays over Y while SS is locked on Z. |
| 7 | Around 0.97 s, SS passes Z to the right CB and caps Y. | SS carries Z while the right CB is locked on Y. |

The import regression verifies that the two plays in each pair differ only in the helper's assignment. It checks the stock handoff and the safety's hold at the same point in the locked replay. These checkpoints describe the model's behavior. Independent coach grades are pending. [Import and film regression](../tests/trips-bunch-coverage.test.mjs)

</details>
