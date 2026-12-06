import assert from "node:assert/strict";
import test from "node:test";
import { readCallLibrary, readCallTags } from "../dist/call-library.js";
import { gamePlan, planChoices, prepareGamePlan, scoutLook } from "../dist/game-plan.js";
import { mergePlaybookBackup, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { createPlay } from "../dist/simulation.js";

test("saved play tags trim whitespace and deduplicate without changing the coach's spelling", () => {
  const tags = [" Week   6 ", "week 6", "Cafe\u0301", "CAFÉ", "", null, 17, "invalid, tag"];
  assert.deepEqual(readCallTags(tags), ["Week 6", "Café"]);
  const legacy = { id: "legacy", name: "Old save", kind: "matchup", play: createPlay() };
  const tagged = { ...legacy, id: "tagged", tags };
  assert.deepEqual(readCallLibrary([legacy, tagged, { ...legacy, id: "invalid", tags: "Week 6" }]), [
    legacy,
    { ...tagged, tags: ["Week 6", "Café"] },
    { ...legacy, id: "invalid" }
  ]);
});

test("both backup formats restore tags and keep a game plan linked to the saved call", () => {
  const draft = createPlay("mesh", "quarters");
  const call = { id: "weekly-mesh", name: "Tuesday Mesh", kind: "offense", tags: ["Week 6", "Third down"], play: draft };
  const plan = gamePlan("Week 6 opponent");
  const choice = planChoices(draft, [call]).offenses.find(item => item.key === "book:weekly-mesh");
  plan.looks = [scoutLook(choice, { ballOn: 35, down: 3, toGo: 6, hash: "left", snaps: 8 })];
  const library = { calls: [call], scripts: [], plans: [plan] };
  const empty = { calls: [], scripts: [], plans: [] };

  for (const workspace of [undefined, { draft, drive: null, grid: .5 }]) {
    const raw = JSON.parse(serializePlaybookBackup(library, workspace));
    const merged = mergePlaybookBackup(raw, empty);
    assert.deepEqual(merged.library.calls, [call]);
    const restored = merged.library.plans[0];
    const matchups = prepareGamePlan(draft, restored, planChoices(draft, merged.library.calls), restored.looks);
    assert.equal(matchups.rows[0].setup.a.offenseLabel.id, call.id);
    assert.equal(matchups.rows[0].setup.a.offenseLabel.name, call.name);

    const newer = { ...call, tags: ["Week 7"] };
    assert.deepEqual(mergePlaybookBackup(raw, { ...empty, calls: [newer] }).library.calls, [newer]);
  }
});
