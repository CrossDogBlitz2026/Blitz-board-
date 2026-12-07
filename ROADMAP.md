# Development roadmap

## Sequence and release gates

Use the current app as the starting point. Run local pilot installs while improving simulation credibility, file portability and touch. Shared team data follows tested records and permissions. Billing follows evidence that coaches use the weekly workflow and will pay. Security is required in the design of every shared feature, with final review before external launch.

## 1. Football simulation accuracy

- Deliverables. A coach-reviewed scenario catalog for representative high school fronts, coverage families, runs and situations. Document distinct rules for high school, college and NFL fields. Add film-derived timing distributions using licensed or coach-provided examples.
- Dependencies. Stable seeds, engine version gates and coaches who can annotate expected assignments. Keep evaluation sets independent from fixture tuning.
- Acceptance. For a proposed initial set of at least 24 plays, independent coaches sign off on positional responsibilities. Record coach disagreements and call variants. Publish observable errors and the sample size beside any modeled rates.
- Automated verification. Seeded fixtures cover field/depth boundaries, hash mirrors, two end zones, down/distance and engine replay versions. Eval scripts report timing, assignment misses and uncertainty with repeatable input.

## 2. Offensive and defensive assignment intelligence

- Deliverables. Declare quarterback and receiver keys, defensive help, and switch or override rules in a state machine. Add Trips, Bunch, Empty and motion checks, including a first true run-pass option conflict read. Show assignment, observation and decision separately in Film.
- Dependencies. Milestone 1 fixture taxonomy and imported record validation. Agree which cues a player can perceive at each phase.
- Acceptance. Coach can identify the player’s key, why it changed and what teammate took the exchange. Track inside seams until defended on both hashes. Respect manual locks, fixed alignment and run-role overrides.
- Progress. The [Trips and Bunch exchange matrix](docs/TRIPS_BUNCH_COVERAGE.md) covers both high school hashes. Coverage v6 marks the handoff in Film and retains versioned playback.
- Automated verification. Pair Palms, Poach and Rip/Liz positive and negative releases, Bunch switch cases, hold/shift motion, zero-post safety and DE/OLB man-on-back through release. Verify that the RPO give, pull and throw branches use observed leverage after the mesh rather than a forced outcome.

## 3. Blocking, coverage and run-fit mechanics

- Deliverables. Improve pressure pickup after motion, combo ownership checks, lead blocker arrival and edge pursuit. Add durable inside/outside fit labels, run-fit gaps on two tight-end surfaces and coverage help diagnostics.
- Dependencies. Shared assignment clock from milestones 1–2. Preserve recorded versions of protection and coverage rules.
- Acceptance. Free linemen help on exchangeable threats. Two blockers stay coordinated until the first can hold the DL. Backs pace behind viable kick/wrap blocks. Spill, force, alley and cutback are distinguishable even after the carrier bends.
- Automated verification. Film assertions for Duo versus Even, Odd and Tite, late overload versus 5/6/7-man protections, back check-release versus green dog, closed/open second level, jet and counter reversals, scrape exchange and delayed pressure reacting to the run.

## 4. Professional coaching tools

- Deliverables. Turn the board into a weekly workflow from opponent look to matchup, annotated clip, practice install and print pack. Add a compact player attribute editor, per-staff terms and note types, and extend the current frame-stepping controls to teaching exports where useful.
- Dependencies. Trusted practice and film records, stable athlete attribute model and coach interviews.
- Acceptance. A coach creates an opponent look, compares alternatives with matched reps, identifies a responsibility and produces an assistant-ready install during the first session. Stock and custom plays can be edited, duplicated and restored.
- Progress. Coaches can duplicate a weekly practice script and apply a new scout defense to one period or the whole copy. Field view shows scout cards in script order on a tablet or in the offline staff file.
- Automated verification. Save, duplicate, edit, annotate, pin, compare, export/import and print-layout tests. Test keyboard and touch entry points and confirm data loss protections on errors.

## 5. Playbook creation and management

- Deliverables. Add folders/tags for formations, game plans, weekly install and season. Add full-workspace export/import and versioned schema with portable search, bulk edit and preserved dependencies.
- Progress. Saved plays support portable tags and combined Playbook filters. Game Plan can replace an unavailable scout call across the chart while preserving snap counts and situations.
- Dependencies. Stable IDs and reference repairs for Game Plan and Practice. Explicit rules for conflicts and edited revisions.
- Acceptance. A coach can migrate a season across browsers, locate a previously used set and restore a copy while preserving a newer record. Broken references surface an editable path to repair.
- Automated verification. Round-trip current and legacy schema, Draft, Drive and Playbook export fixtures, quota and partial failures, duplicates, corruption, stable references and large libraries.

## 6. Interface and touchscreen optimization

- Deliverables. Test drawing, pan/zoom, path editing, touch targets, frame scrub and readable overlays on real iPad Safari and mobile, plus desktop Safari/Chrome. Improve keyboard-only drawing and use high-contrast cues in addition to color.
- Progress. The field opens wide with a compact matchup row, on-demand inspector, and grouped field tools.
- Dependencies. Feature layouts from milestones 3–5. Keep the board’s primary drawing and animation area prominent.
- Acceptance. A coach can draw, change personnel and review film with touch and keyboard. No horizontal overflow at the supported layouts. Aim for a 16.7 ms frame budget during drawing on the reference iPad and record measurements for 60 fps playback.
- Automated verification. Browser behavior at 360, 768, 1024 and desktop widths, keyboard focus, reduced motion, target sizes, canvas accessible alternatives and a repeatable trace on reference hardware.

## 7. Team accounts and cloud storage

- Deliverables. Introduce team and membership identity, roles, synced records, backups and team-level exports. Establish a versioned service API and safe migration from browser storage.
- Dependencies. Milestone 5 schema and conflict decisions. Record the threat model, data policy, field allowlists and identity/provider choice before provisioning pilot users.
- Acceptance. Team A and Team B cannot read, write, enumerate or reference each other’s plays. Approved teams can switch devices, restore a backup and export records. Conflicts produce a visible resolution.
- Automated verification. Cross-team permission tests per route and record, schema migration/rollback, concurrent edit tests, revoked identity tests, backup recovery drill and load checks with synthetic teams.

## 8. Coach and player collaboration

- Deliverables. Roles for owner, coordinator, coach and player viewer. Add scoped read-only installs, explicit sharing, revocation, comments or acknowledgments, visible revision history and a teaching workflow for staff.
- Dependencies. Milestone 7 authorization and account ownership. Decide how school-approved player access handles data minimization and consent with appropriate advisors.
- Acceptance. A coordinator publishes an approved install to the right recipients and revokes access. Player-role views are limited to assigned material. Staff know which revision they are teaching.
- Automated verification. Invite acceptance, membership transitions, expired/revoked links, role isolation, race conditions, audit events and mobile receiving flow.

## 9. Subscription billing and account management

- Deliverables. Pilot-approved pricing, team invoicing/card options, entitlement states, receipt and renewal flows, cancellation and account ownership transfer. Use a payment provider’s hosted payment surfaces.
- Dependencies. Repeated paid-pilot intent, team roles, data retention policy and a documented support process.
- Acceptance. A school can buy, renew, transfer ownership or cancel. Billing status changes safely and users can obtain their records during offboarding according to policy.
- Automated verification. Provider sandbox, signed webhooks, duplicate/out-of-order delivery, renewal/failure states, entitlements, reconciliation and role-gated billing views.

## 10. Security, reliability and commercial launch

- Deliverables. Independent release review of account and team isolation, privacy and accessibility, incident response, restore drills, telemetry limits, production rollback, terms of service and sales onboarding.
- Dependencies. All preceding gates, operator ownership, coach pilot feedback, and reviewed launch requirements for intended school customers.
- Acceptance. Control owners demonstrate tested recovery, access revocation and support. Participating schools approve the operating model. Compare weekly usage and renewal intent with the pilot criteria before going public.
- Automated verification. Security verification plan, role/access regressions, Uptime and error checks, independent defensive security review, backup restores, dependency/release checks and browser/device smoke tests. [OWASP ASVS](https://owasp.org/projects/ASVS)

## Next development queue

1. Review the annotated Trips and Bunch fixtures with independent high school coaches and use their feedback to prioritize additional release combinations.
2. Validated active draft and drive transfer with rollback is complete in workspace backup v2.
3. The Gun Trips Right inside-zone bubble RPO is complete with a post-snap apex read, film cues and replay, blocking and run-fit regression tests.
4. The internal staff workflow rehearsal moved script selection and coaching cues into Film pinning and added direct access to staff cards. Run the five-minute workflow and touch test with high school coordinators on physical iPads, then revise based on observed use.
5. Prototype team schemas after the local playbook and pilot data rules are stable.
