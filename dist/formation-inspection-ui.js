import { inspectFormation } from "./formation-inspection.js?rev=1";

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
  add("Run surface", title(snap.surface) + " · " + ends + " · front key " + snap.frontSide);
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
  } else add("Protection", "Run blocking");
  add("Coach strength", "No separate declaration");
  if (snap.check) add("Coverage check", snap.check);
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

export function renderFormationInspection(container, setup, options) {
  const report = inspectFormation(setup, options);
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
    element("p", "Tied counts key left on the right hash and right otherwise. The front compares attached TE width, then receiver roles. A protection point sets a blocking reference."),
    element("p", "The coverage check describes the call. Movement shows changes in position from the start of motion to the snap. Neither proves a defender reached his assignment."),
    element("p", "Sideline distances use the ball at center and a nominal 53⅓ yd field. The engine uses " + yards(space.engineLeft) + " left and " + yards(space.engineRight) + " right. Slot IDs do not identify athletes."));
  container.replaceChildren(summary,
    element("p", (report.personnelName || "Personnel unknown") + " · Template " + (report.template || "unknown"), "dialog-help"),
    spaceStrip(space), element("p", "Outside-in · distance from center", "dialog-help"), groups,
    reportRows(snap, motion), key);
  if (snap.issue) summary.after(element("p", snap.issue, "coverage-check"));
}
