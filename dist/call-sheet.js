import { DOWN_DISTANCE, scopeLooks } from "./game-plan.js?rev=76";

const downGroups = DOWN_DISTANCE.flatMap(([key, title, down, min, max]) => {
  const groups = [{ key, title, match: rep => rep.down === down
    && (down === 1 || down === 4 || rep.toGo > min && rep.toGo <= max) }];
  if ((down === 2 || down === 3) && max === Infinity) {
    groups.push({ key: `${down}-unspecified`, title: `${down === 2 ? "2nd" : "3rd"} down · Distance unspecified`,
      match: rep => rep.down === down && rep.toGo == null });
  }
  return groups;
});
const downLabels = { ...Object.fromEntries(downGroups.map(({ key, title }) => [key, title])), unknown: "Down unspecified" };
const fieldLabels = { backed: "Backed up", open: "Open field", red: "Red zone", goal: "Goal line", unknown: "Field position unspecified" };
const unspecifiedPeriod = Symbol();

function fieldGroup(rep) {
  if (!Number.isFinite(rep.ballOn)) return "unknown";
  if (rep.ballOn >= 95) return "goal";
  if (scopeLooks([rep], "red").length) return "red";
  if (scopeLooks([rep], "backed").length) return "backed";
  return "open";
}

export function groupCallSheet(reps, mode = "script") {
  return groupCallSheetRows(reps.map((rep, index) => ({ rep, number: index + 1 })), mode);
}

export function groupCallSheetRows(rows, mode = "script") {
  if (!["down", "field", "period"].includes(mode)) return [{ title: "", rows }];

  const buckets = new Map();
  const labels = mode === "down" ? downLabels : fieldLabels;
  for (const row of rows) {
    const { rep } = row;
    let key;
    if (mode === "period") key = rep.details?.period || unspecifiedPeriod;
    else if (mode === "down") key = downGroups.find(group => group.match(rep))?.key || "unknown";
    else key = fieldGroup(rep);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(row);
  }

  if (mode === "period") {
    const groups = [...buckets].filter(([key]) => key !== unspecifiedPeriod).map(([title, rows]) => ({ title, rows }));
    if (buckets.has(unspecifiedPeriod)) groups.push({ title: "Period unspecified", rows: buckets.get(unspecifiedPeriod) });
    return groups;
  }
  return Object.entries(labels).filter(([key]) => buckets.has(key)).map(([key, title]) => ({ title, rows: buckets.get(key) }));
}
