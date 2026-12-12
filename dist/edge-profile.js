import { RUN_EDGES, RUN_GAPS, jobText, runFitPlan, runFitSettings } from "./run-fits.js?rev=87";

const keys = ["schema", "side", "scope", "id", "revision", "name", "policy", "note"];
const plain = (s, limit) => typeof s === "string" && s.length <= limit && s === s.trim()
  && !/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s);
const policy = value => typeof value === "string" && Object.hasOwn(RUN_EDGES, value);
export const EDGE_LIMIT = 32;

// A play owns its complete snapshot. Never follow an ID into a library during playback.
export function readEdgeProfile(raw) {
  if (!raw || Object.getPrototypeOf(raw) !== Object.prototype ||
      Reflect.ownKeys(raw).some(key => !keys.includes(key) || !Object.hasOwn(Object.getOwnPropertyDescriptor(raw, key), "value")) ||
      !keys.slice(0, -1).every(key => Object.hasOwn(raw, key))) return null;
  const { schema, side, scope, id, revision, name } = raw;
  const note = Object.hasOwn(raw, "note") ? raw.note : "";
  if (schema !== 1 || side !== "defense" || scope !== "runEdge" || !policy(raw.policy)
      || typeof id !== "string" || !/^edge-[a-z0-9-]{1,48}$/.test(id)
      || typeof revision !== "string" || !/^[a-z0-9]{1,16}$/.test(revision)
      || !plain(name, 40) || !name || !plain(note, 160)) return null;
  return Object.freeze({ schema, side, scope, id, revision, name, policy: raw.policy, note });
}

export const EDGE_EXAMPLES = Object.freeze([
  ["Fence", "box", "Keep your outside shoulder free. Turn the runner back inside."],
  ["Bounce", "spill", "Wrong-arm the kick-out. Find the force player outside and the alley inside him."],
  ["Switch", "scrape", "On the read, squeeze the dive and scrape outside for the quarterback."]
].map(([name, policy, note]) => readEdgeProfile({ schema: 1, side: "defense", scope: "runEdge",
  id: "edge-" + policy, revision: "1", name, policy, note })));

export function readEdgeLibrary(records) {
  if (!Array.isArray(records) || records.length > EDGE_LIMIT) return null;
  const ids = new Set(EDGE_EXAMPLES.map(item => item.id));
  const profiles = [];
  for (const record of records) {
    const profile = readEdgeProfile(record);
    if (!profile || ids.has(profile.id)) return null;
    ids.add(profile.id);
    profiles.push(profile);
  }
  return profiles;
}

export function validEdgeSetup(play) {
  if (!play || typeof play !== "object") return false;
  if (!Object.hasOwn(play, "edgeProfile")) return !("edgeProfile" in play);
  const profile = readEdgeProfile(play.edgeProfile);
  return Boolean(profile && Object.hasOwn(play, "runEdge") && profile.policy === play.runEdge);
}

export const edgeLabel = profile => profile.name + " · rev " + profile.revision + " · " + RUN_EDGES[profile.policy].name;

export function installEdge(play, raw, { replace = false } = {}) {
  const profile = readEdgeProfile(raw);
  if (!profile || !validEdgeSetup(play) || (play.runEdge != null && !policy(play.runEdge))) {
    throw new TypeError("Invalid run-edge profile or conflicting edge setting.");
  }
  if (replace !== true && (runFitSettings(play).edge !== profile.policy || play.edgeProfile)) {
    throw new Error("Confirm replacement of the current edge setting.");
  }
  return { ...play, runEdge: profile.policy, edgeProfile: profile };
}

export function manualEdge(play, value) {
  if (!policy(value)) throw new TypeError("Invalid edge rule.");
  const { edgeProfile, ...rest } = play;
  return { ...rest, runEdge: value };
}

// Use the same at-snap position and option key as the Assignments tab.
export function previewEdge(setup, raw, readID) {
  const next = installEdge(setup, raw, { replace: true });
  const options = { prepared: true, readID };
  const before = runFitPlan(setup, options);
  const after = runFitPlan(next, options);
  const changes = [], preserved = [], warnings = [];
  for (const p of setup.defense) {
    const from = jobText(before.jobs.get(p.id)), to = jobText(after.jobs.get(p.id));
    if (from !== to) changes.push(p.id + " · " + from + " → " + to);
    const settings = [p.runRole && p.runRole !== "auto" && p.runRole, RUN_GAPS[p.runGap]?.name,
      (p.fixedAlignment ?? Boolean(p.path?.length)) && "fixed", p.rushGapOverride && "rush gap " + (p.gap || "unknown"),
      p.path?.length && "path",
      p.kind === "man" && "man on " + p.target, p.greenDog && "green dog"].filter(Boolean);
    if (settings.length) preserved.push(p.id + " " + settings.join(", "));
  }
  if (after.edge === "scrape" && ![...after.jobs.values()].some(job => job.role === "keeper")) {
    warnings.push("No exchange here. Scrape needs an eligible option read and a free linebacker.");
  }
  if (after.uncovered.length) warnings.push("Unassigned gaps — " + after.uncovered.map(id => RUN_GAPS[id].name).join(", "));
  if (after.missingForce.length) warnings.push("No force defender — " + after.missingForce.map(s => s < 0 ? "left" : "right").join(", "));
  return { current: before.edge, proposed: after.edge, changes, preserved, warnings };
}
