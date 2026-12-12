import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { startManReads, observeManReleases, manLeverage } from "../dist/man-coverage.js";
import { simulate, STEP } from "../dist/simulation.js";
import { importPractice, serializePractice, setupPracticeRep } from "../dist/practice.js";
import { newDrive, applyDriveSnap, driveReplayOptions } from "../dist/situation.js";
import { captureInstallFilm } from "../dist/staff-install.js";

const path = new URL("../docs/examples/man-observation-review.json", import.meta.url);
const script = importPractice(JSON.parse(readFileSync(path, "utf8")));
const firstDifference = (a, b) => a.findIndex((point, i) => point.some((v, axis) => v !== b[i][axis]));
const playerPath = (film, team, index) => film.frames.map(frame => frame[team][index]);

// Captured before migration from 20b149c with seed 27 and max protection.
for (const [hash, offset, digest] of [
  ["left", 0, "7ec6ffd97649011ab8ee2c7d89817e1519be1405123149d8e1fb745181f68321"],
  ["right", 3, "e7d6782aa3a4a922dc9bfccc9215d7bc8f62d1d424bb2c1c6e40240ed043c9b3"]
]) {
  const [old, stay, release] = script.reps.slice(offset, offset + 3);
  const play = setupPracticeRep(script, stay);
  const mike = play.defense.findIndex(p => p.id === "MIKE");
  const y = play.offense.findIndex(p => p.id === "Y");

  test(hash + " HS hash preserves v16 film and reproduces the early response", () => {
    assert.deepEqual(play, old.play);
    assert.equal(old.replay.coverageVersion, 16);
    const film = simulate(play, old.replay);
    const { frames, events, result, duration } = film;
    assert.equal(createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex"), digest);
    const other = simulate(release.play, old.replay);
    assert.equal(firstDifference(playerPath(film, "defense", mike), playerPath(other, "defense", mike)), 2);
  });

  test(hash + " HS hash delays Mike's leverage until Y's movement arrives", () => {
    assert.equal(play.hash, hash);
    assert.equal(play.hashProfile, "hs");
    assert.equal(play.defense[mike].target, "Y");
    assert.equal(play.protection, "max");
    assert.deepEqual(release.play, { ...play, protection: "back" });
    assert.deepEqual(stay.replay, release.replay);
    const [a, b] = [stay, release].map(rep => {
      const reads = [];
      const film = simulate(rep.play, { ...rep.replay, onManRead(read) {
        if (read.id === "MIKE") reads.push(read);
      } });
      assert.equal(film.coverageVersion, 17);
      assert.deepEqual(film.replay, rep.replay);
      assert.deepEqual(simulate(rep.play, { seed: 27 }).frames, film.frames);
      assert.ok(reads.slice(0, 14).every(r => r.target === "Y" && r.assignment === "man" && r.availableAt <= r.time));
      return { reads, film };
    });
    assert.equal(firstDifference(playerPath(a.film, "offense", y), playerPath(b.film, "offense", y)), 1);
    assert.deepEqual(a.reads.slice(0, 12), b.reads.slice(0, 12));
    assert.equal(firstDifference(a.reads.map(r => r.position), b.reads.map(r => r.position)), 12);
    assert.equal(firstDifference(a.reads.map(r => r.intent), b.reads.map(r => r.intent)), 12);
    assert.equal(a.reads[12].observedAt, 2 * STEP);
    assert.equal(a.reads[12].availableAt, 13 * STEP);
    assert.equal(firstDifference(playerPath(a.film, "defense", mike), playerPath(b.film, "defense", mike)), 13);
  });

  test(hash + " diagnostics, batch, practice, drive and staff clip preserve the selected rep", () => {
    const film = simulate(play, stay.replay);
    const traced = simulate(play, { ...stay.replay, onManRead(read) { read.intent.fill(999); read.position?.fill(999); } });
    assert.deepEqual(traced.frames, film.frames);
    const batch = simulate(play, { ...stay.replay, recordFrames: false });
    for (const rep of [batch, traced]) {
      assert.deepEqual(rep.result, film.result);
      assert.deepEqual(rep.events, film.events);
      assert.deepEqual(rep.reads, film.reads);
    }
    const saved = importPractice(JSON.parse(serializePractice(script))).reps[offset + 1];
    const { drive } = applyDriveSnap(newDrive(play), play, film.result, film.replay);
    const [entry] = drive.entries;
    for (const rep of [simulate(saved.play, saved.replay), simulate(entry.setup, driveReplayOptions(entry))]) {
      assert.deepEqual(rep.frames, film.frames);
      assert.deepEqual(captureInstallFilm(play, rep), captureInstallFilm(play, film));
    }
  });
}

// The observation fixture controls movement independently of route and protection metadata.
function trace({ block = false, emptyPath = false, reverse = false, change = Infinity, missing = false } = {}) {
  const target = { player: { id: "Y", path: emptyPath ? [] : [[7, 5], [3, 10]] }, pos: [7, 0], isBlocking: block };
  const defense = [["MIKE", "linebacker"], ["RCB", "corner"]].map(([id, role]) =>
    ({ pos: [7, 4], player: { id, role, kind: "man", target: "Y" } }));
  if (reverse) defense.reverse();
  const log = { MIKE: [], RCB: [] };
  const unit = startManReads(defense, new Map([["Y", target]]), STEP, { onManRead: read => log[read.id].push(read) });
  for (let tick = 1; tick <= 48; tick++) {
    target.pos = missing && tick === change ? [NaN, 0] : [tick >= change ? 6 : 7, tick / 10];
    observeManReleases(unit);
    for (const defender of defense) manLeverage(unit, defender, 0);
  }
  assert.equal(unit.tracks.get("Y").positions.length, 13);
  return log;
}

test("identical tracks ignore blocking, route length and defender order through ring wrap", () => {
  const base = trace();
  assert.deepEqual(trace({ block: true }), base);
  assert.deepEqual(trace({ emptyPath: true }), base);
  assert.deepEqual(trace({ reverse: true }), base);
});

test("an observed cut changes intent only after each role's lag, with recovery after a missing sample", () => {
  const straight = trace();
  const cut = trace({ change: 20 });
  const lost = trace({ change: 20, missing: true });
  for (const [id, tick] of [["MIKE", 31], ["RCB", 27]]) {
    assert.deepEqual(straight[id].slice(0, tick - 1), cut[id].slice(0, tick - 1));
    const read = cut[id][tick - 1];
    assert.equal(read.time, tick * STEP);
    assert.equal(read.observedAt, 20 * STEP);
    assert.equal(read.intent[0], 5.65);
    assert.equal(straight[id][tick - 1].intent[0], 6.65);
    assert.equal(read.movement[0], -1);
    assert.equal(lost[id][tick - 1].state, "unknown");
    assert.deepEqual(lost[id][tick - 1].intent, [7, 4]);
    assert.equal(lost[id][tick].previous, "unknown");
    assert.deepEqual(lost[id][tick].intent, cut[id][tick].intent);
  }
});

test("slant, go and slant-and-go share intent until the observed stem or second break diverges", () => {
  const run = path => {
    const setup = structuredClone(script.reps[2].play);
    const y = setup.offense.find(p => p.id === "Y");
    y.path = path.map(([dx, depth]) => [y.x + dx, depth]);
    const reads = [];
    const film = simulate(setup, { seed: 27, onManRead(r) { if (r.id === "MIKE") reads.push(r); } });
    return { reads, release: playerPath(film, "offense", setup.offense.indexOf(y)) };
  };
  const slant = run([[0, 1], [-2, 3], [-6, 7]]);
  const go = run([[0, 1], [0, 14]]);
  const doubleMove = run([[0, 1], [-2, 3], [-2, 14]]);
  for (const other of [go, doubleMove]) {
    const cue = firstDifference(slant.release, other.release);
    const delivered = firstDifference(slant.reads.map(r => r.position), other.reads.map(r => r.position));
    const decision = firstDifference(slant.reads.map(r => r.intent), other.reads.map(r => r.intent));
    assert.equal(cue, other === go ? 27 : 49);
    assert.equal(delivered + 1, cue + 11);
    assert.equal(decision, delivered);
    assert.equal(slant.reads[decision].observedAt, cue * STEP);
    assert.deepEqual(slant.reads.slice(0, decision), other.reads.slice(0, decision));
  }
});

test("the previous block flag alone bypassed the observation delay on an identical track", () => {
  const defender = { player: { id: "MIKE", kind: "man", role: "linebacker", target: "Y" } };
  function read(isBlocking, delayedBlocks) {
    const target = { pos: [7, 0], isBlocking };
    const unit = startManReads([defender], new Map([["Y", target]]), STEP, { delayedBlocks });
    target.pos = [7, 0.1];
    observeManReleases(unit);
    return manLeverage(unit, defender, 0);
  }
  assert.notDeepEqual(read(true, false), read(false, false));
  assert.deepEqual(read(true, true), read(false, true));
});
