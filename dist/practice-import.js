import { bookMatchup, callNameKey } from "./call-library.js?rev=51";
import { csvHash, csvKey, csvRows, csvSpot } from "./csv.js?rev=29";
import { planChoices } from "./game-plan.js?rev=51";
import { PRACTICE_LIMIT, linkPracticeRep, validPracticePlay } from "./practice.js?rev=51";
import { FORMATIONS, OFFENSIVE_CALLS, createPlay } from "./simulation.js?rev=51";

export const PRACTICE_IMPORT_FIELDS = [
  ["title", "Call", "callname play playcall playname offense offensivecall"],
  ["period", "Period", "segment drill"],
  ["formation", "Formation", "shape"],
  ["opponent", "Opponent look", "opponent defense defensivecall look"],
  ["down", "Down", ""],
  ["toGo", "Distance", "togo yardstogo distanceyards"],
  ["ballOn", "Ball spot", "ballposition ballon yardline spot"],
  ["hash", "Hash", "hashmark"],
  ["repetitions", "Rep count", "reps repcount repetitions"],
  ["wristband", "Wristband code", "wristband qbcode callnumber number"],
  ["cue", "Coaching cue", "cue notes note coachingpoint"]
];

export const PRACTICE_CSV_TEMPLATE = PRACTICE_IMPORT_FIELDS.map(([, label]) => label).join(",") + "\r\n"
  + 'Trips Four Verticals,Team,Gun Trips Right,stock:poach,1,10,Own 35,Left,2,07,"Watch the safety, then reset."\r\n'
  + 'Goal-line check,Walk-through,,Goal-line front,4,,Opp 3,Middle,1,12,Confirm the call with the staff.\r\n';

export function readPracticeCSV(text) {
  const [header, ...rows] = csvRows(text);
  if (!rows.length) throw new Error("Choose a CSV with a header row and at least one rep.");
  const extra = rows.find(row => row.fields.slice(header.fields.length).some(Boolean));
  if (extra) throw new Error(`Line ${extra.line} has more cells than the header. Put commas inside quoted fields.`);
  return practiceImportTable(header, rows);
}

export function practiceImportTable(header, rows) {
  if (!header || !rows.length) throw new Error("Use a header row and at least one practice rep.");
  if (rows.length > PRACTICE_LIMIT) throw new Error(`A practice script holds ${PRACTICE_LIMIT} reps. Split the rows into scripts of up to ${PRACTICE_LIMIT}.`);
  const headers = header.fields.map((name, index) => name || `Column ${index + 1}`);
  return { headers, rows, columns: practiceImportColumns(headers) };
}

export function practiceImportColumns(headers) {
  const headerKeys = headers.map(csvKey);
  return Object.fromEntries(PRACTICE_IMPORT_FIELDS.map(([field, label, aliases]) => {
    const keys = [csvKey(label), ...aliases.split(" ").filter(Boolean)];
    const matches = headerKeys.flatMap((key, index) => keys.includes(key) ? [index] : []);
    return [field, matches.length === 1 ? String(matches[0]) : ""];
  }));
}

export function practiceImportFields(row, columns) {
  return Object.fromEntries(PRACTICE_IMPORT_FIELDS.map(([field]) => [field, row.fields[columns[field]] ?? ""]));
}

function readRep(fields) {
  const values = Object.fromEntries(PRACTICE_IMPORT_FIELDS.map(([field]) => [field, fields[field]?.trim() ?? ""]));
  const { title, cue, period, formation, opponent, wristband } = values;
  const errors = [];
  if (!title) errors.push("Enter a call name.");
  for (const [field, label] of PRACTICE_IMPORT_FIELDS) {
    if (values[field].length > (field === "cue" ? 240 : 70)) errors.push(`${label} is too long.`);
  }
  const down = values.down ? Number(values.down.replace(/^(\d)(?:st|nd|rd|th)(?:\s+down)?$/i, "$1")) : null;
  const toGo = values.toGo ? Number(values.toGo) : null;
  const ballOn = values.ballOn ? csvSpot(values.ballOn) : null;
  const hash = values.hash ? csvHash(values.hash) : null;
  const repetitions = values.repetitions ? Number(values.repetitions) : null;
  if (down !== null && ![1, 2, 3, 4].includes(down)) errors.push("Use a down from 1 through 4.");
  if (ballOn !== null && !(ballOn >= .05 && ballOn <= 99.95)) errors.push("Use a ball spot between the goal lines, such as Own 35 or Opp 35.");
  if (toGo !== null && !(toGo >= .05 && toGo <= 100 - (ballOn ?? .05) + .001)) errors.push("Use a distance that fits before the goal line.");
  if (hash !== null && !["left", "middle", "right"].includes(hash)) errors.push("Use Left, Middle, or Right for the hash.");
  if (repetitions !== null && (!Number.isSafeInteger(repetitions) || repetitions < 1)) errors.push("Use a positive whole rep count.");
  const details = Object.fromEntries(Object.entries({ period, formation, opponent, wristband, repetitions }).filter(([, value]) => value));
  return { rep: { title, cue, down, toGo, ballOn, hash, play: null, ...(Object.keys(details).length ? { details } : {}) }, errors };
}

export function practiceImportChoices(board, entries) {
  const saved = entries.filter(entry => validPracticePlay(entry.play));
  const { offenses, defenses } = planChoices(board, saved);
  const matchups = saved.filter(entry => entry.kind === "matchup")
    .map(entry => ({ key: "book:" + entry.id, name: entry.name, entry }));
  return { offenses, defenses: defenses.filter(choice => choice.key !== "board"), matchups };
}

export function practiceImportMatchKey({ title = "", formation = "", opponent = "" }) {
  return JSON.stringify([title, formation, opponent].map(callNameKey));
}

function callChoice(choices, raw = "", selected, formation) {
  if (selected) return choices.find(choice => choice.key === selected);
  const name = callNameKey(raw);
  if (!name) return;
  const explicit = choices.find(choice => name === callNameKey(choice.key));
  if (explicit) return explicit;
  const formationKey = callNameKey(formation);
  const matches = choices.filter(choice => {
    const names = [choice.name, choice.id, choice.group && `${choice.name} · ${choice.group}`];
    if (!names.some(label => label && callNameKey(label) === name)) return false;
    if (!formationKey) return true;
    const id = choice.entry?.play.formation || OFFENSIVE_CALLS[choice.id]?.formation;
    return id && [id, FORMATIONS[id]?.name].some(label => label && callNameKey(label) === formationKey);
  });
  return matches.length === 1 ? matches[0] : undefined;
}

function importedMatchup(fields, selection, choices, defaultDefense) {
  if (selection.matchup === "text") return null;
  if (selection.matchup || !fields.opponent && !selection.offense && !selection.defense) {
    const saved = callChoice(choices.matchups, fields.title, selection.matchup);
    if (saved) return { play: saved.entry.play, link: { matchup: saved.key, offense: "", defense: "" } };
    if (selection.matchup) return null;
  }
  const offense = callChoice(choices.offenses, fields.title, selection.offense, fields.formation);
  const defense = callChoice(choices.defenses, fields.opponent, selection.defense || (!fields.opponent ? defaultDefense : ""));
  if (!offense || !defense) return null;
  let play = createPlay(offense.id ?? offense.entry.play.offenseCall, defense.id ?? defense.entry.play.defenseCall);
  if (offense.entry) play = bookMatchup(play, offense.entry);
  if (defense.entry) play = bookMatchup(play, defense.entry);
  return { play, link: { matchup: "", offense: offense.key, defense: defense.key } };
}

export function reviewPracticeRep(fields, selection, choices, defaultDefense = "") {
  const { rep, errors } = readRep(fields);
  if (errors.length) return { rep: null, errors };
  const matchup = importedMatchup({ title: rep.title, ...rep.details }, selection, choices, defaultDefense);
  if (!matchup) return { rep, errors };
  const linked = linkPracticeRep(rep, matchup.play);
  return linked ? { rep: linked, errors, link: matchup.link }
    : { rep: null, errors: ["Choose a ball spot and distance that fit the linked matchup."] };
}
