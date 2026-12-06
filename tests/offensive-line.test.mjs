import assert from "node:assert/strict";
import test from "node:test";
import { STEP, applyStunt, createPlay, simulate } from "../dist/simulation.js";
import { bookMatchup } from "../dist/call-library.js";
import { setDefensePackage } from "../dist/defense-personnel.js";
import { applyDriveSnap, BLOCKING_VERSION, newDrive } from "../dist/situation.js";

const at = (rep, time) => rep.frames[Math.round(time / STEP)];
const events = (rep, action) => rep.events.filter(event => event.lineAction === action);

function blockLinks(play, rep, time, defender) {
  const index = play.defense.findIndex(player => player.id === defender);
  return at(rep, time).blocks.filter(([, target]) => target === index)
    .map(([offense]) => play.offense[offense].id).sort();
}

test("Duo fits both blockers, moves the down lineman and keeps ownership when one climbs", () => {
  const play = createPlay("duo", "cover3");
  const film = simulate(play);
  const exchange = events(film, "climb").find(event => event.links.some(([id, target]) => id === "C" && target === "NT"));
  assert.ok(exchange && exchange.links.some(([id, target]) => id === "LG" && target === "WILL"));
  assert.deepEqual(blockLinks(play, film, exchange.time - STEP, "NT"), ["C", "LG"]);
  assert.deepEqual(blockLinks(play, film, exchange.time + STEP, "NT"), ["C"]);
  assert.ok(events(film, "climb-fit").some(event => event.time > exchange.time && event.links[0][1] === "WILL"));

  const stay = simulate({ ...play, runComboRule: "stay" });
  const solo = simulate({ ...play, runComboRule: "solo" });
  assert.equal(events(stay, "climb").length, 0);
  assert.deepEqual(blockLinks(play, stay, exchange.time + STEP, "NT"), ["C", "LG"]);
  assert.equal(solo.runLine.combos.length, 0);
  assert.ok(at(stay, .60).defense[1][1] - at(solo, .60).defense[1][1] > .3);
  const stretch = createPlay("wideZoneLeft", "cover3");
  const wide = simulate({ ...stretch, runComboRule: "stay" });
  const wideSolo = simulate({ ...stretch, runComboRule: "solo" });
  assert.ok(at(wide, .60).defense[1][0] < at(wideSolo, .60).defense[1][0] - .5);
});

test("available combinations follow front and respect a covered line, read key and pullers", () => {
  const play = createPlay("duo", "cover3");
  const even = simulate(play).runLine.combos;
  setDefensePackage(play, "odd34");
  const odd = simulate(play).runLine.combos;
  assert.notDeepEqual(odd, even);
  assert.equal(new Set(odd.flatMap(call => [call.post, call.helper])).size, odd.length * 2);

  setDefensePackage(play, "nickel");
  const walked = ["LE", "NT", "DT", "RE", "MIKE"];
  for (const [index, id] of walked.entries()) {
    const defender = play.defense.find(player => player.id === id);
    Object.assign(defender, { x: [-4.9, -2.45, 0, 2.45, 4.9][index], y: 1.45, delay: 0, kind: "blitz", fixedAlignment: true });
  }
  assert.equal(simulate(play).runLine.combos.length, 0);

  for (const [concept, reserved] of [["read", ["DT"]], ["counterRight", ["LG", "LT"]], ["splitZone", ["Y"]]]) {
    const setup = createPlay(concept, "cover3");
    setDefensePackage(setup, "odd34");
    const { combos } = simulate(setup).runLine;
    assert.ok(combos.length > 0);
    for (const pair of combos) assert.ok([pair.post, pair.helper, pair.down].every(id => !reserved.includes(id)));
  }
});

test("a tagged combo can override the automatic pair and travel with a saved offense", () => {
  const play = createPlay("wideZoneLeft", "cover3");
  const base = simulate(play);
  const tag = base.runLine.tags.find(candidate => !base.runLine.combos.some(pair => pair.tag === candidate.tag));
  assert.ok(tag);
  play.runComboTag = tag.tag;
  play.runComboRule = "stay";
  const reused = bookMatchup(createPlay("mesh", "cover3"), { kind: "offense", id: "wide", name: "Tagged wide zone", play });
  const rep = simulate(reused);
  assert.equal(rep.runLine.rule, "stay");
  assert.equal(rep.runLine.tag, tag.tag);
  assert.equal(rep.runLine.combos[0].tag, tag.tag);
  assert.equal(events(rep, "climb").length, 0);
  const record = applyDriveSnap(newDrive(reused), reused, rep.result, rep.seed).drive.entries[0];
  assert.equal(record.blockingVersion, BLOCKING_VERSION);
  assert.deepEqual(simulate(record.setup, { blockingVersion: record.blockingVersion, seed: record.seed }).frames, rep.frames);
});

test("in slide protection, help leaves for a late inside threat and stays optional", () => {
  const play = createPlay("verts", "cover3");
  Object.assign(play.defense.find(player => player.id === "MIKE"), { x: 2.9, y: 2.05, kind: "blitz", delay: 1.18, gap: "aRight" });
  const help = simulate(play);
  const late = events(help, "peel").find(event => event.links[0][1] === "MIKE");
  assert.ok(late && late.time >= 1.18 && late.time <= 1.25);
  const assist = events(help, "help").find(event => event.links[0][0] === late.links[0][0]);
  assert.ok(assist && assist.time < late.time);
  const [helper, down] = assist.links[0];
  assert.ok(blockLinks(play, help, late.time - STEP, down).includes(helper));
  assert.ok(!blockLinks(play, help, late.time, down).includes(helper));
  assert.equal(events(simulate({ ...play, passHelp: "off" }), "help").length, 0);
});

test("the line trades a playable twist and releases the middle screen escorts on time", () => {
  const play = createPlay("verts", "cover3");
  applyStunt(play.defense, "leftTE");
  play.protection = "man";
  const rep = simulate(play);
  const swap = events(rep, "twist")[0];
  assert.ok(swap && swap.time < 1.0);
  assert.deepEqual(swap.links, [["LT", "NT"], ["LG", "LE"]]);
  assert.deepEqual(blockLinks(play, rep, swap.time, "NT"), ["LT"]);
  assert.ok(rep.events.some(e => e.text === "LG picked up Left end." && e.time >= swap.time));

  const screen = createPlay("middleScreen", "cover3");
  const release = events(simulate(screen), "screen")[0];
  assert.ok(release && release.time >= .56 && release.time < .58);
  assert.equal(events(simulate(screen, { blockingVersion: 0 }), "screen").length, 0);
});
