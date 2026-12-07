import assert from "node:assert/strict";
import test from "node:test";
import { groupCallSheet, groupCallSheetRows } from "../dist/call-sheet.js";
import { renderCallSheetInstall, renderCallSheetSections } from "../dist/staff-install.js";

const rep = (down, toGo, ballOn, period) => ({ down, toGo, ballOn, details: { period } });
const summarize = groups => groups.map(({ title, rows }) => [title, rows.map(row => row.number)]);

test("down and distance uses the scouting ranges and keeps missing fields visible", () => {
  const groups = groupCallSheet([
    rep(3, 7), rep(1, null), rep(2, null), rep(3, 8), rep(2, 6), rep(null, null),
    rep(2, 3), rep(2, 6.1), rep(4, null), rep(3, null), rep(3, 3), rep(3, 6)
  ], "down");
  assert.deepEqual(summarize(groups), [
    ["1st down", [2]], ["2nd & short", [7]], ["2nd & medium", [5]], ["2nd & long", [8]],
    ["2nd down · Distance unspecified", [3]], ["3rd & short", [11]], ["3rd & medium", [12]],
    ["3rd & long", [1, 4]], ["3rd down · Distance unspecified", [10]], ["4th down", [9]], ["Down unspecified", [6]]
  ]);
});

test("field position separates the backed-up, open field, red zone, and goal-line calls", () => {
  const spots = [null, 80, 95, 10, 94.9, 10.1, 79.9, 99.95];
  const groups = groupCallSheet(spots.map(spot => rep(null, null, spot)), "field");
  assert.deepEqual(summarize(groups), [
    ["Backed up", [4]], ["Open field", [6, 7]], ["Red zone", [2, 5]], ["Goal line", [3, 8]], ["Field position unspecified", [1]]
  ]);
});

test("period grouping retains first appearance and original rep numbers", () => {
  const reps = [rep(1, 10, 35, "Team"), rep(2, 5, 80), rep(3, 1, 88, "Red zone"), rep(4, 2, 93, "Team")];
  assert.deepEqual(summarize(groupCallSheet(reps, "period")), [["Team", [1, 4]], ["Red zone", [3]], ["Period unspecified", [2]]]);
  assert.deepEqual(summarize(groupCallSheet(reps)), [["", [1, 2, 3, 4]]]);
  assert.deepEqual(groupCallSheet([], "field"), []);
});

test("a selected period keeps full-script rep numbers when grouped by situation", () => {
  const reps = [rep(3, 8, 35, "Team"), rep(2, 5, 80, "Red zone"), rep(1, 10, 35, "Team")];
  const [{ rows }] = groupCallSheet(reps, "period");
  assert.deepEqual(summarize(groupCallSheetRows(rows)), [["", [1, 3]]]);
  assert.deepEqual(summarize(groupCallSheetRows(rows, "down")), [["1st down", [3]], ["3rd & long", [1]]]);
});

test("the standalone call sheet shares the preview sections and preserves printable text", () => {
  const groups = [{ title: "Red zone <team>", rows: [{ number: 4, code: "07", situation: "Opp 8 · 2nd & goal",
    name: "Cobra <check>", detail: "Wing & Odd", cue: "Check the press.\nReset with the guard." }] }];
  const sections = renderCallSheetSections(groups);
  const standalone = renderCallSheetInstall({ name: "Friday & Saturday", hashProfile: "hs" }, groups);
  assert.ok(standalone.includes(sections));
  assert.ok(standalone.includes("Friday &amp; Saturday"));
  assert.ok(standalone.includes("High school hashes"));
  assert.ok(sections.includes("Red zone &lt;team&gt;") && sections.includes("Cobra &lt;check&gt;"));
  assert.ok(sections.includes('class="call-sheet-code">07</td>') && sections.includes("Wing &amp; Odd"));
  assert.ok(sections.includes("Check the press.\nReset with the guard."));
  assert.ok(standalone.includes("Print or save PDF"));
  assert.ok(!standalone.includes("http://") && !standalone.includes("https://"));
});
