# BB-FI-26A · Coach-customizable defensive edge rules

[Owner specification](handoffs/BB-FI-26A-CODEX.md) · [Six pinned plays](../examples/run-edge-review.json) · [Walkthrough](../../README.md#compare-run-edge-profiles) · [Regression tests](../../tests/edge-profile.test.mjs)

**Software verified on 2026-12-12. Independent coaching review remains open.** Started from clean local and remote `codex/practice-period-packs` at `82696c0844d156d43c878bdcb589043951bc79f0`, with 526 passing tests. The source already included the BB-FI-05A synthetic man pilot. Application 0.27.0 and all simulation versions stay unchanged.

## What changed

- The defense book already supported stock fronts, match rules (call, off, vertical, seam, lock, first out/in), zone techniques, authored jobs and call labels. Coverage still uses `bookJob` and `coveragePlan` with existing match overrides. Defensive edge terminology is independent of Bunch Box.
- `run-fits.js` already selected compatible fronts, defaulted the edge to Box, placed explicit jobs before inferred ones, assigned option responsibilities and computed kick-out leverage. No football rule changed. The missing pieces were reusable names, preserved revisions, a conflict preview and deliberate installation.
- `edge-profile.js` and `edge-profile-ui.js` add three examples and up to 32 custom profiles. A schema 1 snapshot has a stable `edge-` ID, an opaque revision, defense side, runEdge scope, one allowlisted policy, a name up to 40 characters and a plain note up to 160. Custom edits retain the ID and generate a fresh revision using browser randomness independent of simulation. The library keeps the current revision. Installed setups retain complete detached snapshots. No student records or network dependency.
- The preview compares two existing at-snap plans. It shows changed jobs, preserved settings, missing force, open gaps and unavailable scrape exchanges. The coach can leave a vulnerability in place. An explicit replacement is required even for implicit Box. Cancel discards the proposal. Saving a library revision and applying it to the board are separate operations. Undo/redo affects the board. Changing the manual selector detaches the label.
- Existing engine constraints, replay setup and versions, player overrides and subsystem precedence still govern execution. Only the resolved edge and provenance change on installation. The profile never assigns positions, reads hidden plays, samples future paths, triggers random rolls or touches velocity. A projected job does not guarantee physical leverage.
- The validator checks known own data fields, types, bounds and policy equality before accepting a profile. It rejects unsupported versions, markup, extra keys and conflicting snapshots before the normal Box fallback. Text goes through native text nodes/options and escaped staff output. A historical setup needs no library. Revision tokens identify snapshots but do not authenticate the author of an imported file.
- `call-library.js` previously copied a fixed list of defense fields. Saved defense now brings its own snapshot or clears the old one. Offense installation keeps the current defense. Stock replacements and Run Lab alternatives drop stale provenance. Practice copies distinguish revisions. The ordinary pin and drive paths already keep the setup, so no new replay flag was needed. Both backup types merge custom IDs without overwriting existing records. Practice files include snapshots and notes, without installing a staff library. Staff HTML carries the selected name, revision, rule and recorded clips.
- Unsupported work includes custom assignments through this profile, conditional scripting, shared accounts, cloud synchronization, full revision browsing, automatic optimization, Scheme Lab and Analyze Play. See [architecture](../ARCHITECTURE.md#defensive-edge-profiles) for requirements on future declarative decisions.

## Coach review

Use **Practice → Script settings and sharing → Import script → Open on field**. Tap **Run**, then **Run review → Assignments** or **Film events**. Compare the times below, then tap **Next rep**. In the exported HTML open **Replay pinned snap** and scrub or use **Film events**. The examples use first-and-10 at own 30, HS hashes, Even Over, seed 27, coverage 18, run fit 11, blocking 8 and play 6. All are model outcomes.

| Rep and setup | Effective rule and observation | Recorded outcome |
| --- | --- | --- |
| A · Counter Right, left hash, Tampa | Fence rev 1, Box. RE boxes the pulling LG at 1.38 s. | SS first contact at 2.82 s, +1 yd |
| B · Same setup | Bounce rev 1, Spill. RE wrong-arms LG at 1.23 s. RCB has force but is too far away. SS leaves the alley to replace him at 1.35 s. | SS first contact at 2.12 s, +1 yd |
| C · Zone Read, right hash, Sky | Fence rev 1, Box. RE holds width at 0.57 s. QB gives. | Sam first contact at 1.12 s, 0 yd |
| D · Same setup | Switch rev 1, Scrape. RE takes dive. QB keeps at 0.57 s. Mike clears the dive fit at 1.10 s. | Mike first contact at 1.95 s, −2 yd |
| E · A with explicit RE force | Scout rev 2, Spill. The force override keeps RE outside against LG at 1.38 s. Compare B. | SS first contact at 2.82 s, +1 yd |
| F · Earlier Scout revision on A | Scout rev 1, Box. Same profile ID as E. Frames match A throughout. The two revisions are synthetic fixtures. | SS first contact at 2.82 s, +1 yd |

## Acceptance record

The numbered rows map to the handoff. Tests reuse A–F and the assignments above unless a change is listed. Existing assignments, versions, initial alignment and seed stay fixed within each comparison. Equality of full simulation objects covers frames, events, contact, timing and results. Worker summaries expose fewer fields. These are scoped checks, not verification of all possible plays or imported files.

| Case | Fixture and expected constraint | Observed result |
| --- | --- | --- |
| 1 | Profile-free A–F, no historical drift | Pass. Complete film SHA-256 values match the base checkout. |
| 2 | Fence vs manual Box, Counter both hashes, seeds 0 and 27 | Pass. Full films equal. |
| 3 | Bounce vs manual Spill, same controls | Pass. Full films equal. |
| 4 | Switch vs manual Scrape on keep and give setups, same controls | Pass. Full films equal. |
| 5 | A with implicit Box → Bounce, no write | Pass. Preview reports RE force → spill and RCB taking force. Editor unchanged. |
| 6 | Cancel Box → Spill, keep board and pin | Pass. Browser kept Box. Detached preview and rejection left pin A intact. |
| 7 | Implicit Box or an installed profile, no replacement consent | Pass. Resolver rejected both changes. |
| 8 | Confirm Bounce on A, no unrelated writes | Pass. Only runEdge and edgeProfile changed. |
| 9 | E and Four Verticals vs Cover 1 with LE Left A | Pass. Explicit force boxes and the explicit gap remains Left A. |
| 10 | Cover 1, fixed LE, drawn rush and B-left rush override | Pass. All settings retained. Same film as manual Spill. |
| 11 | Same, Will man on RB with green dog | Pass. Target, green dog and back key preserved. |
| 12 | B, distinct spill, force and alley | Pass. RE, RCB and SS start in those jobs. Film shows actual replacement. |
| 13 | A, maintain outside leverage | Pass. RE boxes LG. |
| 14 | Existing option give/keep fixtures on both hashes, Switch, seed 27 | Pass. RE dive and Mike QB. Give held the edge, keep triggered scrape. |
| 15 | A with all jobs deep, apply Bounce | Pass. Six gaps open and force absent. Warnings without automatic repair. |
| 16 | Change installed Spill to Box manually | Pass. Provenance removed. Browser also reported detachment after Scrape. |
| 17 | Rename Box profile, same seed | Pass. New revision and alias did not change film. |
| 18 | Two Scout aliases under different IDs | Pass. Both records retained. |
| 19 | Save Scout 1 then change source to 2 | Pass. Saved defense kept rev 1. Browser revision save also left board unchanged. |
| 20 | Delete current revision, replay detached pin | Pass. F retains original film. Browser deletion left installed revision intact. |
| 21 | Install saved B defense into Mesh | Pass. Spill snapshot followed defense and Mesh stayed. |
| 22 | Then install D offense | Pass. Zone Read arrived, Bounce stayed. |
| 23 | Profile-free saved defense, stock defense and Run Lab alternate | Pass. No stale label. |
| 24 | Six-pin practice export and reimport | Pass. All snapshots, versions and results reproduced. |
| 25 | A–F drives, backup, staff packs and special characters | Pass. Drive replays matched. Fresh workspace restored an editable profile. Ampersands and quotes escaped. |
| 26 | Invalid policy, revision, side, scope and schema | Pass. Rejected before installation. |
| 27 | 161-character note, prototype keys, inherited record, getter and overflow | Pass. Rejected without invoking getter. |
| 28 | Markup in alias or note | Pass. Rejected. Plain text aliases still supported. |
| 29 | A with Spill metadata, null or unknown schema | Pass. Engine, practice, saved library and backup refused invalid entries. |
| 30 | Reverse two records, repeat F and remove library | Pass. Full output unchanged. |
| 31 | HS left and right plus controlled reflected positions, tactical OL slots and rush lanes | Pass. End jobs preserved, leverage sides reversed. Stock runs compared against their own manual controls. |
| 32 | A–F full film, headless and module worker | Pass. Results matched, headless fit records matched, real worker returned all six results. |
| 33 | A–F v12 pursuit callback on/off | Pass. Complete simulations matched. B delivered actual samples. |
| 34 | 31 existing observation, man profile, QB, pursuit and hook pins with equivalent edge metadata | Pass. Same replay options and film across coverage 16–19, run fit 11/12 and play 6/7. Older historical regression suite passed. |
| 35 | Install Bounce on A, require a football difference | Pass. Reproduced B. Movement and kick-out events changed despite equal yardage. |
| 36 | 32 synthetic custom records, restore conflicts, timing and heap | Pass within the measured scope below. 33rd rejected and duplicate restore added zero. |

## Verification and performance

- Node v24.22.3, Linux x64. Focused suite 13 passed. Final `npm run verify` passed 73 static checks, 539 tests with zero failures or skips, and 9,672 standard matchups. Early fixture failures came from modifying a shared defensive array, expecting a pursuit callback on every snap and reflecting the line without swapping tactical left/right OL slots. Corrected the fixtures and required a real callback on B.
- Additional headless sweep at seed 33 compared 48 formation runs × 78 installed defenses × both HS hashes with run fit 12. All 7,488 pairs had finite results and identical headless output, 919,013 simulated ticks per arm.
- Browser checks used Chromium 156 at 1440×900 and 390×844 and WebKit 26.5 at 1024×768 with emulated touch at the smaller sizes. Tested preview/cancel, new profile, save, apply, revision, deletion, manual detachment, read-only pins, real module worker, six diagrams and six disconnected HTML playback seeks. Desktop also passed undo/redo and a workspace download/restore in a fresh browser context. No physical device was used.

Three alternating `npm run bench` runs per checkout are summarized by the median of run medians in milliseconds. A separate paired comparison alternated which engine ran first, with 20 warmups and 200 measured trials per side. Tick totals are summed rounded duration × 60 per arm for the paired trial.

| Workload | Bench base → current ms | Paired base → current ms | Paired change | Ticks each |
| --- | ---: | ---: | ---: | ---: |
| Mesh Rail | 4.49 → 4.00 | 2.540 → 2.468 | −2.8% | 40,745 |
| Split Zone | 2.03 → 1.97 | 1.327 → 1.450 | +9.3% | 20,405 |
| Wide Zone | 2.43 → 2.77 | 1.594 → 1.767 | +10.8% | 24,449 |
| 32 headless reps | 49.18 → 48.86 | 41.343 → 42.452 | +2.7% | 908,489 |

Wide Zone crossed the proposed 10% investigation threshold. The profile-free path performs one setup guard and no per-tick profile work. Four fresh processes per checkout in balanced order, each with 120 warmups and 500 measured seeds, produced identical result/fit/frame-count digests and 61,063 ticks per process. Median of process medians was 1.467 → 1.416 ms. The initial slowdown did not persist. Monitor variance on target hardware.

For the six pins repeated five times per batch (30 headless simulations, 4,125 ticks), 100 measured batches after six warmups gave manual → installed medians of 42.95 → 43.91 ms and p95 of 70.23 → 92.32 ms with periodic forced collection. Post-collection heap ranged from 8.12 to 8.43 MiB. Reversing order without forced collection gave 41.12 → 40.57 ms and p95 of 58.49 → 49.79 ms. Tail latency was variable. The 32-record ASCII library fixture stayed under 12 KB. These are host measurements, not a device performance guarantee.

**Deferred validation.** No numbered scenario was wholly deferred. The automated cases cover bounded examples. Physical iPad Safari navigation, opening the downloaded Duo pack from Files offline, measuring the Team pass 3.5 × 2 inch border at actual size and independent football grading remain open. Have a coordinator grade A/B force replacement, C/D option discipline and E/F precedence before extending profile scope. No merge or deployment.
