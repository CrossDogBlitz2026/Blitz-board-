import { validEdgeSetup, edgeLabel } from "./edge-profile.js?rev=88";
import { DEFENSIVE_CALLS, OFFENSIVE_CALLS, PERSONNEL, FORMATIONS, canUseProtection, makeDefense, protectionJob } from "./simulation.js?rev=88";
import { RUN_EDGES, RUN_FRONTS } from "./run-fits.js?rev=88";
import { applyHash, gameSituation } from "./situation.js?rev=88";
import { motionPlayers } from "./motion.js?rev=88";
import { DEFENSE_PACKAGES, defensePackageID } from "./defense-personnel.js?rev=26";

export const CALL_KINDS = {
  offense: "Offense",
  defense: "Defense",
  matchup: "Matchup"
};

export function validMatchup(play) {
  return Boolean(play && Object.hasOwn(OFFENSIVE_CALLS, play.offenseCall) && Object.hasOwn(DEFENSIVE_CALLS, play.defenseCall)
    && validEdgeSetup(play) && Array.isArray(play.offense) && play.offense.length === 11
    && Array.isArray(play.defense) && play.defense.length === 11);
}

export function readCallTags(values) {
  if (!Array.isArray(values)) return [];
  const tags = new Map();
  for (const value of values) {
    if (typeof value !== "string") continue;
    const tag = value.normalize().trim().replace(/\s+/g, " ");
    const key = tag.toLowerCase();
    if (tag && !tag.includes(",") && !tags.has(key)) tags.set(key, tag);
  }
  return [...tags.values()];
}

export function readCallLibrary(saved) {
  if (!Array.isArray(saved)) return [];
  return saved.flatMap(entry => {
    if (!entry || typeof entry.id !== "string" || !entry.id || typeof entry.name !== "string" || !entry.name.trim() || !validMatchup(entry.play)) return [];
    const kind = Object.hasOwn(CALL_KINDS, entry.kind) ? entry.kind : "matchup";
    const { tags, ...call } = entry;
    const validTags = readCallTags(tags);
    return [{ ...call, kind, ...(validTags.length ? { tags: validTags } : {}) }];
  });
}

export function callNameKey(name = "") {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function callName(play, side) {
  const calls = side === "offense" ? OFFENSIVE_CALLS : DEFENSIVE_CALLS;
  const name = play?.[side + "Label"]?.name;
  return (typeof name === "string" && name) || calls[play?.[side + "Call"]]?.name || "";
}

export function matchupName(play) {
  return callName(play, "offense") + " vs. " + callName(play, "defense");
}

export function describeCall(entry) {
  const play = entry.play;
  if (entry.kind === "offense") {
    const chips = play.offense.filter(p => p.chipTarget && p.kind === "route" && p.path.length).map(p => p.label);
    return [OFFENSIVE_CALLS[play.offenseCall].name, FORMATIONS[play.formation]?.name, PERSONNEL[play.personnel]?.name,
      chips.length && chips.join(", ") + " chip & release"].filter(Boolean).join(" · ");
  }
  if (entry.kind === "defense") {
    const chucks = play.defense.filter(p => p.chuckTarget && p.kind === "blitz").map(p => p.label);
    const press = play.defense.some(p => p.pressTechnique && ["man", "zone"].includes(p.kind));
    return [DEFENSE_PACKAGES[defensePackageID(play)].name, DEFENSIVE_CALLS[play.defenseCall].name,
      RUN_FRONTS[play.runFront]?.name, play.edgeProfile ? edgeLabel(play.edgeProfile) : RUN_EDGES[play.runEdge]?.name, press && "Press alignment",
      chucks.length && chucks.join(", ") + " chuck & rush"].filter(Boolean).join(" · ");
  }
  return matchupName(play) + (play.edgeProfile ? " · " + edgeLabel(play.edgeProfile) : "");
}

export function restoreSavedDefense(setup) {
  if (setup.edgeProfile || setup.customDefense || !["quarters", "cover6", "cover1"].includes(setup.defenseCall)) return setup;
  const current = setup.defense.some(player => player.coverageSlot || player.zoneTechnique);
  return current ? setup : { ...setup, defense: makeDefense(setup.defenseCall, setup.hash, setup.hashProfile, setup) };
}

export function bookMatchup(editor, entry) {
  if (!validEdgeSetup(entry.play)) throw new TypeError("Invalid saved edge profile.");
  const source = structuredClone(entry.kind === "defense" ? restoreSavedDefense(entry.play) : entry.play);
  if (entry.kind === "matchup") return source;
  const { hash, hashProfile } = gameSituation(editor);
  applyHash(source, hash, hashProfile);

  const identity = { id: entry.id, name: entry.name };
  if (entry.kind === "defense") {
    const { defense, defenseCall, defensePackage, customDefense, runFront, runEdge } = source;
    const { edgeProfile, ...rest } = editor;
    return { ...rest, ...(source.edgeProfile && { edgeProfile: source.edgeProfile }), defense, defenseCall, defensePackage, customDefense, runFront, runEdge, defenseLabel: identity };
  }

  const { offense, offenseCall, customOffense, personnel, formation, protection, protectionPoint, qbRead, qbProgression, qbResponse,
    runTempo, runComboRule, runComboTag, passHelp, motion } = source;
  const next = { ...editor, offense, offenseCall, customOffense, personnel, formation, protection, protectionPoint, qbRead, qbProgression, qbResponse,
    runTempo, runComboRule, runComboTag, passHelp, motion,
    offenseLabel: identity };
  if (!canUseProtection(next, next.protection)) next.protection = "five";
  if (next.motion?.player && !motionPlayers(next).some(p => p.id === next.motion.player)) next.motion = null;
  const read = next.offense.find(player => player.id === next.qbRead);
  if (next.qbRead !== "auto" && (!read || read.kind !== "route" || !read.path.length || protectionJob(next, read.id) === "block")) next.qbRead = "auto";
  return next;
}
