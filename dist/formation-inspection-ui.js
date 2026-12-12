import { RUN_FRONTS, RUN_EDGES } from "./run-fits.js?rev=88";
import { inspectFormation } from "./formation-inspection.js?rev=88";

const title = word => word[0].toUpperCase() + word.slice(1);
const yards = value => Number(value.toFixed(2)) + " yd";
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
};

function receiverList(group, side) {
  const section = element("section");
  section.append(element("h3", title(side) + " · " + group.receivers.length + (group.bunch ? " · Bunch" : "")));
  for (const receiver of group.receivers) {
    const row = element("div", null, "split-row");
    const label = receiver.label === receiver.id ? receiver.id : receiver.label + " (" + receiver.id + ")";
    row.append(element("strong", "#" + receiver.number + " " + label),
      element("span", receiver.position || "—"), element("span", yards(receiver.split)));
    section.append(row);
  }
  if (!group.receivers.length) section.append(element("p", "No split receivers"));
  const gaps = group.receivers.slice(1).map(p => Number(p.gap.toFixed(2)));
  if (gaps.length) section.append(element("p", "Gaps · " + gaps.join(" / ") + " yd"));
  if (group.receivers.some(p => p.tied)) section.append(element("p", "Equal splits · numbering follows board order."));
  for (const pair of group.stacks) {
    const [front, back] = group.receivers.filter(r => pair.includes(r.id)).sort((a, b) => a.depth - b.depth);
    section.append(element("p", "Possible stack · " + back.id + " is " + yards(back.depth - front.depth) + " behind " + front.id));
  }
  return section;
}

function spaceStrip(space) {
  const strip = element("div", null, "formation-space");
  strip.style.setProperty("--ball", 100 * space.left / (space.left + space.right) + "%");
  for (const key of ["left", "right"]) {
    const role = space.field === null ? "Balanced" : key === space.field ? "Field" : "Boundary";
    const segment = element("div", null, key === space.field ? "wide-side" : "");
    segment.append(element("span", role), element("strong", yards(space[key])));
    strip.append(segment);
  }
  return strip;
}

function reportRows(snap, motion) {
  const rows = element("dl", null, "formation-facts");
  function add(name, value) {
    rows.append(element("dt", name), element("dd", value));
  }
  add("Pass strength", snap.passing === "tie" ? "Tied count · coverage key " + snap.coverageSide : title(snap.passing));
  const ends = snap.attached.map(p => p.id + " " + p.side).join(", ") || "No attached TE";
  add("Run surface", snap.surface ? title(snap.surface) + " · " + ends + " · front key " + snap.frontSide
    : snap.unsupported.join(" · ") + " · gaps unavailable");
  add("QB / backs", snap.base + " · " + snap.shape);
  add("Backfield", snap.backs.map(p => {
    const name = p.position && p.position !== p.id ? p.position + " (" + p.id + ")" : p.id;
    return name + " " + (p.split ? "split " : "") + p.side + ", " + yards(p.depth) + " deep";
  }).join(" · "));
  if (snap.unnumbered.length) add("Unnumbered", snap.unnumbered.join(", "));
  const pass = snap.protection;
  if (pass) {
    const point = pass.declared ? "declared " + pass.declared : "auto " + (pass.point || "unavailable");
    const load = pass.load === 0 ? "balanced" : pass.load < 0 ? "left" : "right";
    add("Protection", pass.scheme + (pass.direction && !pass.fixed ? " → " + pass.direction : "") + " · point " + point + " · load " + load);
  } else add("Protection", snap.run ? "Run blocking" : "Not evaluated");
  add("Coach strength", "No separate declaration");
  add("Coverage check", snap.check || "No separate check reported");
  if (motion) {
    const before = motion.before;
    add("Motion", motion.id + (motion.set ? " set" : " in motion") + " · left / right " +
      before.count.join(" / ") + " → " + snap.count.join(" / ") + (motion.response === "hold" ? " · hold called" : ""));
    const moved = motion.changes.map(({ id, dx, dy }) =>
      [id, dx && yards(Math.abs(dx)) + (dx < 0 ? " left" : " right"),
        dy && yards(Math.abs(dy)) + (dy < 0 ? " down" : " up")].filter(Boolean).join(" "));
    add("Defense vs motion", moved.join(" · ") || "No change in position through motion");
  }
  return rows;
}

const versionText = v => "Coverage " + (v.coverage ?? "?") + " · Run fit " + (v.runFit ?? "?") +
  " · Blocking " + (v.blocking ?? "?") + " · Play " + (v.play ?? "?");

function fold(name, lines) {
  const box = element("details", null, "model-note");
  box.append(element("summary", name));
  for (const line of lines.filter(Boolean)) box.append(element("p", line));
  return box;
}

function measurements(snap) {
  const lines = [];
  for (const name of ["left", "right"]) {
    const group = snap[name];
    if (!group.receivers.length) continue;
    lines.push(title(name) + " · width " + yards(group.span) + " · depth stagger " + yards(group.stagger));
    for (const p of group.receivers) {
      lines.push("#" + p.number + " " + p.id + " · " + yards(p.depth) + " deep · " + yards(p.sideline) +
        " to the nearest sideline" + (p.nearest == null ? "" : " · nearest numbered receiver on this side " + yards(p.nearest)));
    }
  }
  for (const p of snap.backs) if (p.distanceToQB != null) lines.push(p.id + " to QB · " + yards(p.distanceToQB));
  return fold("Receiver spacing and depth", lines);
}

function lineReport(report) {
  const { snap } = report;
  const lines = snap.skills.map(p => p.id + " · " + p.alignment + " · " + yards(p.distance) + " from " + p.tackle +
    (p.extended ? " · extends planner surface" : "") + (p.onLine ? " · on line" : " · off line"));
  lines.push("Line status uses the board’s alignment check. Legal eligibility is unverified.");
  if (snap.gaps) {
    lines.push("Front · " + RUN_FRONTS[snap.front].name + " · Edge · " + RUN_EDGES[snap.edge].name,
      "Gap landmarks from C, in yards");
    for (const side of ["Left", "Right"]) {
      lines.push(side + " · " + ["a", "b", "c", "d"].filter(key => key + side in snap.gaps)
        .map(key => key.toUpperCase() + " " + Number(Math.abs(snap.gaps[key + side] - snap.space.center).toFixed(2))).join(" · "));
    }
    lines.push("A sits between center and guard, B between guard and tackle. An attached TE moves C inside him and adds D outside.");
  } else lines.push("The normal front planner assumes five ordered line landmarks. No gap assignments shown.");
  return fold("Blocking surface and gaps", lines);
}

function plannerReport(report) {
  const { snap, motion, assignments, versions, recorded } = report;
  const lines = ["Current inspection · " + versionText(versions), recorded && "Film versions · " + versionText(recorded),
    report.defense, snap.passing === "tie" && "Coverage keys " + snap.coverageSide +
      ". The strong No. 3 helper breaks ties right. Neither side has a third receiver.",
    snap.protection && "Protection load uses defenders within 14.5 yd of C and at most 7.5 yd deep · " +
      (snap.protection.visible.join(", ") || "none") + ". This is a weighted alignment read, not a rush count."];
  if (motion) {
    lines.push("Planned destination · " + (report.planned?.spot || "unknown"),
      "Start · " + motion.before.count.join(" left / ") + " right",
      report.set ? "Start of set · " + report.set.count.join(" left / ") + " right" : "No separate set sample",
      "Snap · " + snap.count.join(" left / ") + " right", ...motion.calls);
  }
  if (!motion && report.planned) lines.push("Planned destination · " + report.planned.spot + " · motion samples unavailable");
  if (assignments.length) lines.push("Existing player instructions", ...assignments.map(a => a.id + " · " + a.settings.join(", ")));
  return fold("Planner keys, assignments and motion", lines);
}

export function renderFormationInspection(container, setup, options) {
  const report = inspectFormation(setup, options);
  if (!report.snap) {
    container.replaceChildren(element("p", report.reason || "Snap alignment unavailable.", "coverage-check"));
    return;
  }
  const { snap, motion } = report;
  const { space } = snap;
  const hash = (report.hashProfile === "hs" ? "HS" : "NFL") + " · " + (report.hash === "middle" ? "middle" : report.hash + " hash");
  const headline = (snap.empty ? "Empty · " : "") + snap.distribution + (snap.passing === "tie" ? "" : " " + snap.passing);
  const summary = element("div", null, "formation-summary");
  summary.append(element("strong", headline), element("span", hash));
  const groups = element("div", null, "formation-groups");
  groups.append(receiverList(snap.left, "left"), receiverList(snap.right, "right"));
  const key = element("details", null, "model-note");
  key.append(element("summary", "How the board counts"),
    element("p", "Numbers run outside-in, using Coverage order. A receiver needs a 2 yd split from center. A back also needs to be less than 3.1 yd deep or at least 6 yd wide. Equal splits keep the board order."),
    element("p", "Bunch marks three on a side spanning at most 7.25 yd. Possible stack marks a pair within 1 yd laterally and at least 1 yd apart in depth. These labels describe spacing."),
    element("p", "The run planner extends to a TE up to 2.9 yd outside the tackle and less than 2.8 yd deep, even off the line. It uses a 0.15 yd tolerance. These are model conventions."),
    element("p", "Empty means no conventional back remains in the backfield. It does not identify a pass or a particular protection."),
    element("p", "Tied counts key left on the right hash and right otherwise. The front compares attached TE width, then receiver roles. A protection point sets a blocking reference."),
    element("p", "The coverage check describes the call. Movement shows changes in position from the start of motion to the snap. Neither proves a defender reached his assignment."),
    element("p", "Field and boundary use the snap ball (C if no ball sample) and a nominal 53⅓ yd field. The engine uses " + yards(space.engineLeft) + " left and " + yards(space.engineRight) + " right. Slot IDs do not identify athletes."));
  container.replaceChildren(summary,
    element("p", (report.personnelName || "Personnel unknown") + " · Template " + (report.template || "unknown"), "dialog-help"),
    spaceStrip(space), element("p", "Outside-in · distance from center", "dialog-help"), groups,
    reportRows(snap, motion), measurements(snap), lineReport(report), plannerReport(report), key);
  if (report.recorded) summary.after(element("p", "Current inspection of film · " + versionText(report.recorded), "dialog-help"));
  if (!snap.standard) summary.after(element("p", "Other distribution · counts only", "dialog-help"));
  if (space.discrepancy) summary.after(element("p", "Alignment differs from the declared spot. From midfield · hash " +
    yards(space.declaredX) + " · center " + yards(space.center) + " · ball " + yards(space.ballX), "coverage-check"));
  if (snap.issue) summary.after(element("p", snap.issue, "coverage-check"));
}
