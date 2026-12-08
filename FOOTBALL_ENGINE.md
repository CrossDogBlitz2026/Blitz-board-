# Football engine

Blitz Board resolves an 11-on-11 teaching rep from a formation, two sets of calls, game situation and a seed. It distinguishes the following layers.

| Layer | Meaning | Example |
| --- | --- | --- |
| Assignment | What the coach called, including explicit drawing overrides. | The Sam owns the strong edge. The center and left guard double the nose with the Will as the linebacker key. |
| Decision and technique | How a player applies the assignment to observable movement and leverage. | The Sam widens to force the back inside. A combo blocker leaves only after the partner can keep the down lineman and the key threatens the track. |
| Outcome | What happens with the simulated speed, pressure, contact, spacing and probability in that rep. | A sound throw can fall incomplete. A breakdown can still produce a gain. |

## Field, calls and personnel

- X runs laterally across the field and Y measures yards from the line of scrimmage. Offense starts on negative Y and attacks positive Y. All geometry is in yards. Game situation sets down, distance, ball spot and hash.
- The High school hash profile uses an 8.89-yard offset from center. The NFL profile uses about 3.08 yards. The College hash profile is a backlog item. High school terminology and rules should be configurable and verified independently of an NFL example.
- Stock Gun Bunch and Empty Bunch keep the three receivers' starting splits when the ball moves between high school hashes. Stock spread Empty keeps No. 1 wide enough for its 3×2 spacing. The installed routes stay in bounds.
- The five eligible IDs are X, H, Y, Z and RB. Slots adapt to personnel. Empty uses RB as a fifth receiver. H is the fullback in 21 and a second TE in 12. Custom roster grades require a separate profile model.
- Stable defensive slot IDs survive substitutions and front changes. Three-down packages turn DT and NCB into stand-up linebackers. Existing saved player IDs are part of the replay and import contracts.
- The formation library builds stock positions, routes, progressions, puller tracks and defensive assignments. General concepts remain available. Formation variants are authored teaching versions of documented schemes.
- 3–4 Under shades the nose to strength, puts a weak 3-technique outside the guard and sets a strong end next to the tackle. The weak Jack and strong Sam set opposite edges, with weak A and strong B fit by the inside backers by default. Attached tight ends create additional interior/outside responsibilities. The overlay displays openings, including uncovered gaps this call leaves against a new surface.

## Resolution order

1. Build the chosen personnel, call and field situation. Derive front strength and secondary alignments from the actual offense. Respect fixed spots and specific assignments.
2. Run selected pre-snap motion. A set shift may reset automatic fit and pressure lanes. With an adjusting defense, Box and Special can reposition their automatic underneath defenders as the receiver gets set. Their travel is limited by player speed and time to the snap. A fixed zone spot stays put. Press/chuck/chip techniques then interact with timing near the line.
3. At 1/60-second increments, advance observed routes, evaluate coverage and run cues, coordinate blocking, and resolve the ball. A pass can progress through a throw, catch, incompletion, interception, sack or scramble. A run resolves through give/keep or its called carrier, pursuit, contact and field spot.
4. Record the film grid, assignment links, decision events, result and replay metadata. A batch can compute the decision and result without storing frames.
5. Resolve scoring, first down, next down and game situation. Counted drive snaps and practice pins retain their setup and replay versions.

## Coverage and communication

| Technique | Rule |
| --- | --- |
| Man | Key the assigned receiver. Coverage version 5 observes an actual movement history with a short position-dependent reaction delay. Default leverage shades toward the formation center, including on either hash. |
| Cover 0 | Six rushers and five named man assignments. Automatic man defenders shade inside their assigned receivers at the set. When the front resets after a shift, man defenders keep the alignment from their motion response. Fixed spots, drawn paths and press settings take precedence. |
| Man on a back | A front defender or linebacker keyed to the back takes the assignment from the snap. On run fits an explicit coaching override can give him a different run job. |
| Green dog | A man defender can join the rush only when explicitly assigned the rule and the back stays in to protect. A check-release and chip-release are distinct jobs. |
| Press, bail and chuck | Press challenges an eligible receiver near the line, bail gains depth, and a designated chuck can delay a TE release before the edge rushes. Chip is an offensive assist before a receiver releases. |
| Flat and Cloud | Hard flat drives threats outside underneath. Cloud corners protect short outside first and sink under a vertical when the flat is clear. A teammate caps the deep route. |
| Curl–flat and seam carry | Protect the intermediate curl/seam before widening to the flat. A carry can turn into a handoff when the deep defender is in position. |
| Hook wall and robber | The hook defender walls a seam or crosser and can pass it to a nearby defender. A robber sits inside to cut in-breakers. |
| Deep cap and middle pole | Stay above threats in the assigned lane. The post safety gives priority to live, uncapped inside verticals. Tampa 2 uses a middle runner between deep halves. |
| Quarters and Palms | Quarters keys the numbered releases by side. Palms reads No. 2 out or up, with the corner and safety exchanging coverage responsibilities. |
| Rip/Liz | Three deep with seam players carrying No. 2 vertical/out and support on fast No. 3. The post handles inside seams. A hook can keep a shallow crosser through the overlap and pass it to a free hook within lateral and depth range. |
| Trips Poach and Special | Poach assigns a backside safety to the trips No. 3 vertical with an appropriate backside lock. It retains the original out read when No. 3 later turns up and the backside safety picks up the wheel. The trips safety keeps the established seam capped until the helper is in phase. Special locks No. 1 and has the triangle sort the other releases. |
| Bunch Box | The underneath pair handles early in/out release and the top pair sorts verticals. An underneath defender can carry an extra vertical in his lane when close enough to play it. Uses the observed bunch spacing when choosing the check. |

A receiver declaring a vertical is a cue, and a match lock is an assignment decision. A deep helper can gain depth and split threats without taking a new man lock. Debug these with film targets and positions, not completion percentage alone. Current exchange logic implements a subset of team rules. Tournament-specific matching calls, switch checks and user-defined conditional rules belong in the planned assignment editor.

## Run fits and pursuit

- A gaps sit between center and guards. B gaps sit between guard and tackle. C is off the tackle, or between a tackle and attached TE. D is the edge outside an attached TE.
- An automatic fit is derived from the front, player roles, drawn rush paths and a declared edge technique. A coach can override a player’s run gap or job.
- Force keeps outside leverage to turn the back inside. Spill wrong-arms the kick-out so another player can cap the perimeter. Alley is the lane between those players. Cutback protects the backside. Scrape exchange puts the edge on the dive and a replacement linebacker on the keeper.
- Guard depth/step/pull and carrier flow shape reads. Run-fit version 4 allows a delayed blitzer to move to his called fit on a visible run key or after a settled mesh. He keeps the assigned rush delay on a dropback.
- Run-fit version 5 lets an automatic alley defender replace force when a live wrong-arm sends a Counter back outside and the assigned force defender lacks leverage or time to reach the lane. The model checks arrival using the runner's observed path and the defender's speed. A force defender already holding his outside shoulder can keep the edge through contact. Run review marks when help takes over and shows its landmark. The backside linebacker keeps the cutback until the normal pursuit cue.
- Run-fit version 6 gives the Read Option scraper a lateral track above the front before he turns downhill for the QB. At the mesh the end takes the dive and the scraper keeps the edge assignment. Once the give is confirmed and the back has separated, a free scraper can fold into pursuit. Run review marks his turn or fold. On a keep, the quarterback follows his authored path. On a give, the back can use the call's cutback landmarks when present.
- Run-fit version 7 protects the installed gap and cutback defenders from the automatic zone bump when the offense snaps a called run during jet motion. Perimeter defenders can still adjust and assigned man defenders can travel. The snap fit accounts for the actual blocking surface. After the snap the defenders read guard steps, pullers and the ball, then pursue when the runner clears their fits.
- Run-fit version 8 aligns an automatic weak curl or weak flat safety on the weak side against a tackle and attached TE on each side of an Under front. The safety can own weak C behind Box or take outside force alongside a Spill defender. Run review links to the assigned landmark and flags gaps with no defender. A set shift limits the safety's adjustment to his available time and speed. Fixed starts, drawn paths and explicit run jobs take precedence.
- Run-fit version 9 holds the backside cutback on standard runs until the runner is within reach or clears the fit depth. A free force or cutback defender accelerates and changes direction from his current velocity when he goes into pursuit. Run review records the release cue and the runner's location. The acceleration uses a modeled 0.20-second ramp from rest to full speed.
- Run-fit version 10 lets a force defender on a standard run reset the edge after shedding a block if he can reach the outside shoulder before the runner clears the fit. The forecast uses the runner's observed movement and the defender's current velocity and acceleration. Run review marks the recovery step, regained leverage and the cue that starts pursuit.
- A defender holds the fit until a real release trigger such as a cleared edge, runner past the fit, confirmed flow or a nearby tackle. Pursuit leads the ball with a bounded intercept angle. Slower reaction and intentional open fits can still produce large gains.
- Zone read models give/keep. The Gun Trips Right **Inside Zone Bubble RPO** shares one mesh and one inside-zone blocking plan. The QB reads the trips-side apex at 0.60 s. A defender stepping into the fit opens the pass only if the bubble has a viable window. The first release frame at least 0.12 s after the pull targets a point behind the line of scrimmage and ahead of the QB. A hold or covered bubble yields a give. These are teaching-model timings.
- Gun Trips Right and Left include **Zone Read Bubble RPO**. The back runs inside zone away from Trips. The line leaves the trips-side edge and apex for the QB. The edge must squeeze inside and downhill at the mesh to pull the ball. On the pull, the QB reads the apex's movement into the fit and checks the live bubble window. Width from the apex or help on the bubble leads to the keeper. Film marks the defender and the observed cue for each read. On the throw the ball follows the pass behind the line of scrimmage.

## Offensive line, backs and releases

- Dropback protection identifies the front, point and rush threats, then applies 5-0 man or half/full slide responsibilities. Back or tight end help depends on the selected protection. An uncovered blocker seeks a useful threat or supported assignment. Games and stunts can exchange through compatible lanes instead of sending everyone after the first threat.
- Blocking v2 lets an attached helper take over a double in slide protection when a late rusher is uncovered. The helper needs contact leverage and the released blocker needs time to set in the rush lane ahead of the QB. Film marks the handoff, the new assignment and actual contact separately. Single-block calls and drawn sets keep their assigned jobs.
- Blocking v3 gives the full-slide back the rush off the backside tackle. The line gets the first look at inside threats. The back can help against an uncovered rush across the slide after the backside is picked up or the defender shows a coverage drop. A defender still showing pressure at the line keeps the scan on that side. Film records the back's scan and his contact.
- On runs, zone, stretch and gap landmarks drive the initial step. Combination plans identify both blockers, a down lineman and the second-level key. The release rule governs who climbs and when. A forced user tag carries with saved offense. Pullers and lead blockers use kick, wrap, reach, insert or sift routes. Runner pacing responds to the turn and readiness of relevant leads. The lane resolver handles bounce, bang or bend.
- Blocking v4 lets a Duo blocker climb from his own shoulder when the double has settled, his partner can control the down lineman alone, and the assigned linebacker steps downhill or settles close enough to threaten the gap. Reach uses the linebacker's observed motion over a short window and the climber's speed. If the helper takes over, he stays on his fitted shoulder. Film shows the release and the later pickup separately. **Stay on double teams** keeps the called double.
- Blocking v5 checks the live positions of Counter's kick-out and wrap against the turns on their drawn paths. Contact short of the turn can stall a puller. Contact near the turn can count as arriving. With **Follow lead blocks**, the back presses the track as the lane develops and uses the existing time limit or spill read to move on. Run review marks the stall, the arrival, and when the runner crosses the line.
- Blocking v6 lets a run blocker account for a delayed blitzer as soon as the defender commits to his fit on a run key. A lead blocker who engages delayed pressure must physically reach his turn before he counts as ready. That position check continues if the defender sheds or the blocker takes another defender. Run review marks the defender's key, a short block and the back's response. The pass rush keeps its called delay.
- Blocking v7 lets a free adjacent lineman close on the penetrator of a stunt. The original blocker holds contact until the teammate is in range. When the released blocker sets for a still-free looper, O-line review distinguishes the new assignment from the pickup. A coach-drawn set still governs the tackle's path.
- Blocking v8 extends an RB check when an uncovered rusher is visibly closing on the protection lane and the back can meet him. If the line has an angle or the lane clears, the back releases into his drawn route. A back with no release route stays in. A green dog keys a checking back until he takes a block. Film and O-line review record the hold, pickup or release.
- The pass-block back can stay in or check and release when his responsibility clears. A named chip assist releases to the drawn route when the contact phase ends. Only eligible positions with a route and reachable target are considered for chip contact.
- Routes are authored waypoint paths with speed and acceleration approximations. Contact alters release timing and geometry. Landmark and approach logic sometimes uses fixed thresholds. Receiver option routes, route conversion by coverage and per-athlete blocking/route profiles are future work.

## QB and probability

The quarterback uses an authored or edited progression, route timing, available passing windows, pressure, outlet options and situational needs. In the fourth-down engine path, a viable route beyond the sticks has priority over a quick short outlet. Scramble and pressure decisions are modeled. Counters, action and play shell provide context for the rep.

On a hot scan, play v3 rejects obstructed throwing lanes even when the receiver has separation at the catch point. The lane test projects defenders into the path of the throw. The QB can rescan if a viable lane has yet to open. Film names and links the live rusher who triggered the hot scan. QB reads report the receiver windows at the final decision. Designed screens, RPO bubble releases and the last-chance fourth-down throw keep their own release rules.

On third down, play v4 prefers a viable conversion with a clear enough throwing lane. A fast outlet can qualify if projected separation gives the receiver room to reach the marker after the catch. The estimate uses separation at the projected catch and caps the modeled extra room at five yards. When an outlet projects short, the QB keeps reading until pressure closes or the progression reaches its outlet. Film labels the basis for the throw and resolves the result separately.

The engine uses a deterministic random stream by seed and decision key with platform-specific checks for recorded film. Completion chance is a heuristic using air distance, separation, pressure and field margin. The aggregate NFL inputs are from 2022–2025 regular-season team tables. They are a reference baseline for the model. Blitz Board’s pressure measure is based on proximity with a 2.5-second quick-pressure cutoff. NFL Next Gen Stats uses a tracking-based model with different calculation rules. [NFL Next Gen Stats pressure methodology](https://www.nfl.com/news/next-gen-stats-introduction-to-pressure-probability)

## Version contracts and tests

| Mechanic version | Current | Replay consequence |
| --- | --- | --- |
| Coverage | 11 | Version 5 adds live man tracking. Versions 6–10 retain the match handoffs, Box leverage, set-motion alignment, late Poach wheel and Rip/Liz crosser rules. Version 11 derives Cover 0 man alignment from the assigned receiver and keeps it through the front reset. |
| Run fit | 10 | Version 3 retains the preceding motion, flow and fit rules. Version 4 permits assignment reads to override a delayed blitz on a declared run. Version 5 lets a reachable alley defender replace unavailable force after a Counter spill. Version 6 adds the scraper's edge path, release after the give and the QB's authored keeper path. Version 7 protects gap and cutback fits against the automatic jet bump. Version 8 aligns weak safety support against two attached tight ends in Under fronts. Version 9 updates backside release and force and cutback pursuit. Version 10 adds a reachable outside reset after a block shed. |
| Blocking | 8 | Version 1 activates front-aware role and combo behavior. Version 2 adds the supported handoff for a delayed rush. Version 3 gives the full-slide back priority on the backside edge. Version 4 accounts for leverage and reach on Duo climbs. Version 5 checks puller positions on Counter. Version 6 reads early run fitters and checks lead arrival after delayed pressure. Version 7 times the free lineman's stunt pickup. Version 8 keeps a checking back available against visible late pressure. |
| Play | 5 | Version 1 carries fourth-down read behavior and full-field live-ball continuation. Version 2 adds Inside Zone Bubble's give or pull. Version 3 checks throwing lanes during hot reads. Version 4 prioritizes viable third-down conversions. Version 5 adds the two-key Zone Read Bubble and draws the ball through the bubble pass. |

The replay stores the exact configuration, including legacy flags. Capture a fixed seed and a serialized setup before a football change. In tests, assert the expected job, match link, event, position or leverage at a meaningful point. Use a result assertion when the situational result is the case under test. Keep tests for both mirrored hashes, different personnel and historical film. Figures such as high school reaction delays or team-level outcomes need field validation.

The Trips and Bunch matrix pairs each positive exchange with a control that holds the safety on the route. [Exchange matrix and pinned practice rep](docs/TRIPS_BUNCH_COVERAGE.md)

## Coaching references

- Press and leverage, with release cues and inside position. [USA Football on training the eyes of a defender](https://blogs.usafootball.com/blog/952/training-the-eyes-of-a-defensive-back-in-press-coverage)
- Force and cutback, with job-based run defense drills. [USA Football on force and cutback](https://blogs.usafootball.com/blog/866/use-these-drills-to-apply-force-and-cutback-rules-to-fit-any-defense)
- Combo footwork, linebacker keys and the climb. [USA Football on zone combinations](https://blogs.usafootball.com/blog/1344/answering-the-5-most-common-questions-in-zone-combinations)
- Pairing inside zone with a post-snap bubble read. [USA Football on Doug Patterson’s approach](https://blogs.usafootball.com/blog/3078/breaking-down-doug-patterson-s-repo-play)
- Coverage examples for inside release help and poach checks. [MatchQuarters on Poach](https://www.matchquarters.com/p/three-coverages-to-carry-this-fall) · [MatchQuarters on Rip/Liz](https://www.matchquarters.com/p/packers-match-3-skinny-steal)
- College split field Palms and pressure reference examples. [TCU-style split coverage](https://xsosfootball.com/understanding-tcus-4-2-5-defense/) · [Dave Aranda’s replacement pressures](https://www.matchquarters.com/p/aranda-creeper-manual-simulated-pressures)
- Documented passing and rushing concepts. [Philadelphia’s Mesh and Drive film](https://www.philadelphiaeagles.com/news/eagle-eye-the-frank-reich-effect) · [Oklahoma’s GT Counter](https://www.latimes.com/00000182-dffb-ddea-a1c7-dfff30100000-123) · [College Y-Cross](https://scoutingacademy.com/itp-glossary-y-cross/)
