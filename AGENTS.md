# Blitz Board development instructions

## Product and audience

Blitz Board is an 11-on-11 American football play designer, matchup simulator and practice preparation tool. Build for high school head coaches and coordinators first, with a path to college staffs. The owner intends to sell annual team licenses. A weekly workflow should go from an opponent look to diagnosed assignments, film and a staff-ready install.

Continue the existing app. The checked-in HTML, CSS and ES modules in dist/ are authored source. Preserve field-first design, equal-size markers, explicit offensive and defensive editing, phone and iPad controls, the play libraries, saved content, shareable staff files, film and simulation mechanics. Add changes through normal entry points. Keep the private hosted audience unless the owner explicitly changes it.

## Start here

- Read [README.md](README.md) for setup and the transfer path.
- Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing state, modules, storage or UI architecture.
- Read [FOOTBALL_ENGINE.md](FOOTBALL_ENGINE.md) for the rules and vocabulary of the area being changed.
- Check [KNOWN_ISSUES.md](KNOWN_ISSUES.md) and [ROADMAP.md](ROADMAP.md) before selecting work. Update [CHANGELOG.md](CHANGELOG.md) with completed changes.
- Read [docs/TECHNICAL_AUDIT.md](docs/TECHNICAL_AUDIT.md) for findings and reproduced cases. Consult [docs/COMMERCIAL_PLAN.md](docs/COMMERCIAL_PLAN.md) for pilot and pricing hypotheses.

## Prior decisions to preserve

| Area | Requirements |
| --- | --- |
| Board | Coaches draw both sides, move formation spots, edit waypoints, use optional grid and zoom, and review a large, clean field. Preserve undo, redo, pin, reset and touch interactions. |
| Personnel | Keep five eligible slots with meaningful position labels, including 10, 11, 12, 21 and 00 personnel. Preserve Empty’s fifth receiver and defender substitutions such as DE at DT and safety at OLB. |
| Libraries | Keep each offensive formation and defensive front as a browsable group. 3–4 Under is a real strength-based front with its own 20 calls. Offense includes Trips, Bunch, Wing, Pistol, Empty, Ace and I. Keep older general calls, saved IDs and source links. |
| Defense | Support man, zones, match and pressure from the same fronts. Safeties protect uncapped inside verticals and release threats only when help can take them. A DE or OLB assigned to a back keys him at the snap. Green dog requires an explicit setting and a back who stays in. |
| Run game | Keep inside, outside and gap schemes distinct. Pullers must reach their turns before the back runs through them. Defenders read pull/step keys, hold force and cutback, spill or scrape as called, and pursue when the runner clears the fit. Keep the Run fits overlay. |
| Protection | Model front-aware 5-0, half/full slides, the point, backs and TE help. Use combinations against actual fronts and linebackers, task uncovered blockers and pass off stunts. Keep chip-and-release and defensive chuck-and-rush separate. |
| QB | Use authored progressions, live leverage, pocket pressure, checkdowns, scramble decisions, situation and seeded outcomes. Prioritize a viable conversion on fourth down. Replay should explain the read and distinguish a sound choice from the result. |
| Coaching | Preserve comparisons, situational and random series, saved scouting calls, Game Plan, print-friendly cards, practice scripts, portable staff film, exact pins, and Playbook backup. Make the beginner path direct and keep advanced controls near the relevant player or review. |
| Evidence | Base scheme ideas on documented football examples and coaching material. Use original play implementations. Identify historical benchmark seasons and distinguish modeled rates from observed data. Keep school and pro field rules explicit. |

## Simulation rules

- Preserve the difference between a called assignment, a player’s decision from visible cues, and the result drawn from the seeded model.
- Stable player and stock call IDs are contracts in saves, scripts and drive entries. When editing a preset, support older saved drawings and assignments.
- Simulate from an explicit setup and seed. Keep DOM and browser storage out of engine modules. Never introduce unseeded randomness into the engine.
- A behavior change that can alter a recorded replay needs a compatible version gate in situation.js. Preserve the old branch and its seed. Replay pins and drives carry coverage, run-fit, blocking and play versions.
- Coach-drawn paths, fixed alignments, explicit run jobs and personnel substitutions take precedence where the UI says they do. Check automatic reads against manual overrides.
- New football work should include situation, formation, field position, assignment, expected observable behavior and a negative control. Add a regression test for each bug fix.

## Working and verifying

1. Pick one high-priority, testable slice. Use a short code search and relevant docs before reopening an audit. Keep the rest of the flow usable.
2. Run a targeted Node test during the edit. Use npm run verify before release. Use npm run bench for timing-sensitive changes.
3. Inspect affected app flows in a browser at phone and desktop widths. Use real iPad Safari for the touch release gate. A narrow desktop iframe is a layout check.
4. Track related asset revisions consistently. Keep source test fixtures synthetic, bounded and stable.
5. Summarize what was tested and what remains. Full commercial launch requires separate validation of accounts, school data handling, billing, accessibility and reliability.

## Current priorities

1. Validate assignments with coaches using small, sourced fixture packs for Trips, Bunch, pressure, RPO conflicts and puller/run-fit timing.
2. Keep improving coverage exchange decisions, protection between releases and repeatable run fits. See [KNOWN_ISSUES.md](KNOWN_ISSUES.md).
3. Harden workspace portability, import validation and scoped playbook organization before introducing shared cloud state.
4. Prove weekly usage in a high school pilot before expanding accounts, reporting, compliance or billing scope.

## Data and access

The app currently stores coaching data in the browser. Save or export important work before changing hosts or browsers. Keep customer plays, rosters, session material and billing information out of source, fixtures and telemetry. Keep credentials out of Git. Treat a staff HTML export as a portable copy of the chosen install. Team sharing, account provisioning and commercial billing require explicit product authorization and their own acceptance gates.
