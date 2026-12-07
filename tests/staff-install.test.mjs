import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { createPlay, simulate } from "../dist/simulation.js";
import { applyDriveSnap, applyHash, gameSituation, newDrive, PLAY_VERSION } from "../dist/situation.js";
import { fieldToScreen, fieldViewport } from "../dist/board-viewport.js";
import { changePracticeRep, demoInstall, importPractice, makePracticeRep, makeScript,
  serializePractice, setupPracticeRep } from "../dist/practice.js";
import { scoutAssignments } from "../dist/scout-card.js";
import { captureInstallFilm, renderCallSheetInstall, renderStaffInstall } from "../dist/staff-install.js";
import { mergePlaybookBackup, restoreLibraryStorage, serializePlaybookBackup } from "../dist/playbook-backup.js";

test("fourth-down hot reads choose the available conversion window in the audited matchup", () => {
  const play = createPlay("verts", "zero");
  Object.assign(play, { down: 4, toGo: 10, ballOn: 49 });
  const seed = 922480359;
  const current = simulate(play, { seed });
  const legacy = simulate(play, { seed, playVersion: 0 });
  assert.equal(current.pass.id, "Z");
  assert.ok(current.pass.targetPoint[1] > 10);
  assert.match(current.reads.reason, /Fourth-down conversion/);
  assert.equal(legacy.pass.id, "RB");
  assert.equal(legacy.result.yards, 3);
  const entry = applyDriveSnap(newDrive(play), play, current.result, seed).drive.entries[0];
  assert.equal(entry.playVersion, PLAY_VERSION);
  assert.deepEqual(simulate(entry.setup, { seed, playVersion: entry.playVersion }).frames, current.frames);
});

test("runners can finish beyond the drawing area and the camera keeps the ball visible", () => {
  const play = createPlay("verts", "cover3");
  const seed = 2654435761;
  const modern = simulate(play, { seed });
  const previous = simulate(play, { seed, playVersion: 0 });
  assert.ok(modern.result.yards > 31);
  assert.equal(previous.result.yards, 30);
  const ball = modern.frames.at(-1).ball;
  const view = fieldViewport(700, 450, gameSituation(play), 1, null, ball[1]);
  const y = fieldToScreen(view, ball)[1];
  assert.ok(y >= view.insetY && y < view.height - view.insetY);
});

test("an exported practice script preserves the exact seed and full setup after importing", () => {
  const script = makeScript("Friday");
  const play = createPlay("duo", "cover3");
  applyHash(play, "right", "nfl");
  const before = simulate(play, { seed: 4517, playVersion: 0 });
  script.reps.push(makePracticeRep(play, "Duo", "Climb on the fit.", before.replay));
  const imported = importPractice(JSON.parse(serializePractice(script)));
  const rep = imported.reps[0];
  assert.equal(rep.replay.seed, 4517);
  assert.equal(rep.replay.playVersion, 0);
  assert.deepEqual(setupPracticeRep(imported, rep), play);
  assert.deepEqual(simulate(setupPracticeRep(imported, rep), rep.replay).frames, before.frames);
  assert.ok(changePracticeRep(rep, { cue: "Check the linebacker." }).replay);
  assert.equal(changePracticeRep(rep, { hash: "left" }).replay, undefined);
});

test("staff file includes real combo assignments, frozen film, and readable text", () => {
  const demo = demoInstall();
  const plays = demo.reps.slice(0, 2).map(rep => setupPracticeRep(demo, rep));
  const sheets = plays.map((play, index) => scoutAssignments(play, demo.reps[index].replay));
  assert.notDeepEqual(sheets[0].blocks, sheets[1].blocks);
  for (const [index, sheet] of sheets.entries()) {
    const film = simulate(plays[index], demo.reps[index].replay);
    assert.deepEqual(sheet.pairs.map(pair => [pair.post.id, pair.helper.id, pair.down.id]),
      film.runLine.combos.map(pair => [pair.post, pair.helper, pair.down]));
  }
  const film = simulate(plays[0], demo.reps[0].replay);
  const clip = captureInstallFilm(plays[0], film);
  assert.equal(clip.result, film.result.title);
  const ball = film.frames.at(-1).ball.map(position => Math.round(position * 100) / 100);
  assert.deepEqual(clip.frames.at(-1)[1].slice(-2), ball);
  clip.events.push([0, "<tackle> & climb"]);
  const html = renderStaffInstall({ name: "Run <fit>" }, [{
    title: demo.reps[0].title, meta: "1st & 10", cue: "Read the Mike", matchup: "Duo vs Cover 3",
    assignments: [["Offensive line and reads", sheets[0].blocks]], clip
  }]);
  assert.ok(html.includes("Run &lt;fit&gt;") && html.includes("Double NT"));
  const recorded = html.match(/<script type="application\/json" id="clips">([\s\S]+?)<\/script>/)[1];
  assert.ok(!recorded.includes("<tackle>"));
  assert.deepEqual(JSON.parse(recorded)[0].events.at(-1), [0, "<tackle> & climb"]);
  assert.ok(!html.includes("http://") && !html.includes("https://"));
  const script = html.match(/<script>([\s\S]+?)<\/script>/)[1];
  assert.ok(new vm.Script(script));
});

test("staff files keep every card in script order, including ones without a drawing", () => {
  const script = makeScript("Tuesday team");
  const cards = [
    { title: "Duo", meta: "Own 35 · QB 07", matchup: "Duo vs Cover 3", assignments: [], diagram: "data:image/png;base64,AA==" },
    { title: "Personnel <check>", meta: "4th & 1 · QB 08", matchup: "Printable call", assignments: [], cue: "Confirm the front." }
  ];
  const html = renderStaffInstall(script, cards);
  assert.match(html, /data-open-field-cards hidden>Field view/);
  assert.match(html, /data-field-card-stage.*<article id="rep-1" data-scout-card>/);
  assert.deepEqual([...html.matchAll(/<h2 data-card-title>(.*?)<\/h2>/g)].map(match => match[1]),
    ["1. Duo", "2. Personnel &lt;check&gt;"]);
  assert.match(html, /Confirm the front\./);
  assert.equal(html.match(/<figure>/g).length, 1);
  assert.doesNotMatch(renderCallSheetInstall(script, []), /data-open-field-cards|Scout card navigation/);
});

test("a period staff file keeps original rep links and addresses clips in packet order", () => {
  const clip = { result: "Gain", events: [] };
  const html = renderStaffInstall(makeScript("Team pass"), [
    { number: 2, title: "Cross", assignments: [] },
    { number: 5, title: "Mesh", assignments: [], clip }
  ]);
  assert.deepEqual([...html.matchAll(/href="#rep-(\d+)"/g)].map(match => match[1]), ["2", "5"]);
  assert.match(html, /id="rep-5" data-scout-card><h2 data-card-title>5\. Mesh<\/h2>/);
  assert.match(html, /class="film" data-clip="1"/);
  const clips = html.match(/<script type="application\/json" id="clips">(.*?)<\/script>/)[1];
  assert.deepEqual(JSON.parse(clips), [null, clip]);
});

test("backup restore adds missing records, retains existing calls and rolls back a quota failure", () => {
  const play = createPlay("duo", "cover3");
  const have = { id: "call", name: "Staff update", kind: "offense", play };
  const current = { calls: [have], scripts: [], plans: [] };
  const incoming = { calls: [{ ...have, name: "Original" }], scripts: [demoInstall()], plans: [] };
  const raw = JSON.parse(serializePlaybookBackup(incoming));
  const merged = mergePlaybookBackup(raw, current);
  assert.equal(merged.added, 1);
  assert.equal(merged.library.calls[0].name, "Staff update");
  assert.equal(mergePlaybookBackup(raw, merged.library).added, 0);
  raw.calls[0].play.offense = [];
  assert.equal(mergePlaybookBackup(raw, current), null);

  const state = new Map([["one", '"saved"']]);
  const storage = {
    getItem: key => state.get(key) ?? null,
    setItem(key, value) {
      if (key === "quota") throw new Error("Quota");
      state.set(key, value);
    },
    removeItem: key => state.delete(key)
  };
  assert.equal(restoreLibraryStorage(storage, [["one", "new"], ["another", "new"], ["quota", "new"]]), false);
  assert.deepEqual([...state], [["one", '"saved"']]);
});
