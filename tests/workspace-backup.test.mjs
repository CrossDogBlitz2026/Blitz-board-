import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BackupRollbackError, mergePlaybookBackup, restoreLibraryStorage, serializePlaybookBackup } from "../dist/playbook-backup.js";
import { nextSeriesSnap } from "../dist/series.js";
import { createPlay, simulate } from "../dist/simulation.js";
import { applyDriveSnap, applyHash, COVERAGE_VERSION, driveReplayOptions, newDrive } from "../dist/situation.js";

const empty = { calls: [], scripts: [], plans: [] };
const legacy = JSON.parse(readFileSync(new URL("fixtures/v26-replays.json", import.meta.url), "utf8")).cases[0];
const pack = (workspace, library = empty) => JSON.parse(serializePlaybookBackup(library, workspace));

test("a workspace carries an edited draft and exact historical drive film", () => {
  const film = simulate(legacy.setup, legacy.replay);
  const { drive } = applyDriveSnap(newDrive(legacy.setup), legacy.setup, film.result, film.replay);
  const draft = createPlay("mesh", "quarters");
  applyHash(draft, "left", "hs");
  draft.customOffense = true;
  draft.offense.find(player => player.id === "X").path = [[-17, 2], [-9, 8]];
  const workspace = { draft, drive, grid: .5 };
  const restored = mergePlaybookBackup(pack(workspace), empty);
  assert.equal(restored.added, 0);
  assert.deepEqual(restored.workspace, pack(workspace).workspace);
  const [snap] = restored.workspace.drive.entries;
  const { frames, events, result, duration } = simulate(snap.setup, driveReplayOptions(snap));
  const digest = createHash("sha256").update(JSON.stringify({ frames, events, result, duration })).digest("hex");
  assert.equal(digest, legacy.digest);
});

test("a scout drive resumes with its frozen calls, seed, and prior snaps", () => {
  const draft = createPlay("mesh", "cover3");
  const scout = { id: "scout-call", kind: "offense", name: "Weekly Duo", play: createPlay("duo", "cover3") };
  const drive = newDrive(draft, { caller: "scout", seed: 34071, scoutCalls: [scout] });
  const first = nextSeriesSnap(draft, drive);
  assert.equal(first.drive.status, "active");
  const library = { ...empty, calls: [{ ...scout, name: "Updated on destination" }] };
  const restored = mergePlaybookBackup(pack({ draft: first.editor, drive: first.drive, grid: 1 }), library);
  assert.equal(restored.library.calls[0].name, "Updated on destination");
  assert.equal(restored.workspace.drive.scoutCalls[0].name, "Weekly Duo");
  const expected = nextSeriesSnap(first.editor, first.drive);
  const resumed = nextSeriesSnap(restored.workspace.draft, restored.workspace.drive);
  assert.deepEqual(resumed.rep.replay, expected.rep.replay);
  assert.deepEqual(resumed.rep.result, expected.rep.result);
  assert.equal(resumed.drive.entries.length, 2);
});

test("playbook-only files and legacy drive rows still restore", () => {
  const draft = createPlay();
  const call = { id: "call", kind: "matchup", name: "Team period", play: draft };
  const library = { ...empty, calls: [call] };
  const saved = pack(undefined, library);
  assert.equal(saved.version, 1);
  const merged = mergePlaybookBackup(saved, empty);
  assert.deepEqual(merged.additions, { calls: 1, scripts: 0, plans: 0 });
  assert.equal(merged.workspace, undefined);

  const drive = newDrive(draft);
  delete drive.caller;
  delete drive.seed;
  const result = { title: "Run · 3 yards", yards: 3 };
  const recorded = applyDriveSnap(drive, draft, result, 17).drive;
  const replay = recorded.entries[0];
  delete replay.coverageVersion;
  delete replay.runFitVersion;
  delete replay.blockingVersion;
  delete replay.playVersion;
  recorded.entries.unshift({ ...applyDriveSnap(drive, draft, result).drive.entries[0] });
  const imported = mergePlaybookBackup(pack({ draft, drive: recorded, grid: 0 }), empty).workspace.drive;
  assert.equal(imported.entries[0].setup, undefined);
  assert.deepEqual(driveReplayOptions(imported.entries[1]), driveReplayOptions(replay));
});

test("a workspace rejects damaged board data, malformed scout calls and future replay versions", () => {
  const draft = createPlay();
  const { drive } = applyDriveSnap(newDrive(draft), draft, { title: "Run · 3 yards", yards: 3 }, 17);
  const workspace = { draft, drive, grid: 1 };
  for (const corrupt of [
    raw => { raw.workspace.draft.offense[0].path = [null]; },
    raw => { raw.workspace.draft.ballOn = "30"; },
    raw => { raw.workspace.drive.entries[0].coverageVersion = COVERAGE_VERSION + 1; },
    raw => { raw.workspace.drive.entries[0].seed = -1; },
    raw => { raw.workspace.drive.caller = "scout"; },
    raw => { raw.workspace.grid = 2; },
    raw => { delete raw.workspace.drive; },
    raw => { raw.version = 3; }
  ]) {
    const raw = pack(workspace);
    corrupt(raw);
    assert.equal(mergePlaybookBackup(raw, empty), null);
  }
  assert.equal(mergePlaybookBackup(pack({ ...workspace, drive: null }), empty).workspace.drive, null);
});

test("a late storage failure rolls back library, board and drive and leaves the file retryable", () => {
  const original = [["calls", '["prior"]'], ["draft", '{"prior":true}'], ["grid", "0"]];
  const values = new Map(original);
  let quota = true;
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      if (key === "grid" && quota) throw new Error("Quota");
      values.set(key, value);
    },
    removeItem: key => values.delete(key)
  };
  const updates = [["calls", ["prior", "incoming"]], ["draft", { next: true }], ["drive", { snaps: 2 }], ["grid", 1]];
  assert.equal(restoreLibraryStorage(storage, updates), false);
  assert.deepEqual([...values], original);
  quota = false;
  assert.equal(restoreLibraryStorage(storage, updates), true);
  assert.deepEqual([...values].sort(), updates.map(([key, value]) => [key, JSON.stringify(value)]).sort());
});

test("restore attempts each rollback even if the browser blocks one recovery write", () => {
  const values = new Map([["calls", "1"], ["draft", "2"], ["drive", "3"]]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      if (key === "grid" || key === "drive" && value === "3") throw new Error("Blocked");
      values.set(key, value);
    },
    removeItem: key => values.delete(key)
  };
  const updates = [["calls", 10], ["draft", 20], ["drive", 30], ["grid", 1]];
  assert.throws(() => restoreLibraryStorage(storage, updates), BackupRollbackError);
  assert.deepEqual([...values], [["calls", "1"], ["draft", "2"], ["drive", "30"]]);
});

test("a restore preserves a record written by another tab after the merge snapshot", () => {
  const values = new Map([["calls", "1"], ["draft", "2"]]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  const updates = [["calls", 10, "1"], ["draft", 20, "0"]];
  assert.equal(restoreLibraryStorage(storage, updates), false);
  assert.deepEqual([...values], [["calls", "1"], ["draft", "2"]]);
});
