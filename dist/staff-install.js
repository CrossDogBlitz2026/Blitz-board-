import { STEP } from "./simulation.js?rev=54";
import { gameSituation, HASH_PROFILES, hashOffset } from "./situation.js?rev=54";
import { mountFieldCards } from "./field-cards.js?rev=45";

const round = value => Math.round(value * 100) / 100;
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, mark =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[mark]);

export function captureInstallFilm(play, film) {
  const state = gameSituation(play);
  const frames = [];
  const capture = (time, frame) => frames.push([round(time),
    [...frame.offense, ...frame.defense, frame.ball].flat().map(round), frame.blocks || []]);
  if (film.motion) {
    for (let time = -film.motion.duration; time < -.01; time += .05) capture(time, film.motion.frame(time));
  }
  for (let index = 0; index < film.frames.length; index += 3) capture(index * STEP, film.frames[index]);
  if ((film.frames.length - 1) % 3 !== 0) capture(film.duration, film.frames.at(-1));
  return {
    frames, ballOn: state.ballOn, toGo: state.toGo,
    hashes: [-hashOffset("right", state.hashProfile), hashOffset("right", state.hashProfile)],
    offense: play.offense.map(player => player.label), defense: play.defense.map(player => player.label),
    result: film.result.title, note: film.result.note || "",
    events: film.events.map(event => [round(event.time), event.text])
  };
}

function watchInstall() {
  const data = JSON.parse(document.getElementById("clips").textContent);
  const print = document.getElementById("print-install");
  print.hidden = false;
  print.addEventListener("click", () => window.print());

  for (const section of document.querySelectorAll("[data-clip]")) {
    const clip = data[Number(section.dataset.clip)];
    if (!clip?.frames.length) continue;
    const canvas = section.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    const slider = section.querySelector("input");
    const clock = section.querySelector("output");
    const play = section.querySelector(".play-clip");
    const { frames, offense, defense, ballOn, toGo, hashes } = clip;
    const length = offense.length + defense.length;
    const first = frames[0][0];
    const end = frames.at(-1)[0];
    const width = canvas.width;
    const height = canvas.height;
    const left = 24;
    const top = 20;
    const right = width - left;
    const bottom = height - top;
    const fieldWidth = right - left;
    const fieldLength = bottom - top;
    const scaleX = fieldWidth / 53.3;
    const initialFront = Math.min(31, 111 - ballOn);
    const initialBack = Math.max(-13, -ballOn - 11);
    const scaleY = fieldLength / (initialFront - initialBack);
    const x = yards => left + (yards + 26.65) * scaleX;
    let frameID = 0;
    let startAt;
    let time = first;

    function line(ax, ay, bx, by, color, size = 1) {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.lineWidth = size;
      ctx.strokeStyle = color;
      ctx.stroke();
    }

    function draw(seconds) {
      time = Math.min(end, Math.max(first, seconds));
      let low = 0;
      let high = frames.length - 1;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (frames[middle][0] <= time) low = middle;
        else high = middle - 1;
      }
      const [start, coords, blocks] = frames[low];
      const [stop, following] = frames[Math.min(low + 1, frames.length - 1)];
      const blend = stop > start ? (time - start) / (stop - start) : 0;
      const coord = index => coords[index] + (following[index] - coords[index]) * blend;
      const ball = coord(length * 2 + 1);
      const shift = Math.max(0, Math.min(ball + 4 - initialFront, 111 - ballOn - initialFront));
      const y = yards => top + (initialFront + shift - yards) * scaleY;
      ctx.fillStyle = "#14382f";
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, fieldWidth, fieldLength);
      ctx.clip();
      ctx.fillStyle = "#245347";
      ctx.fillRect(left, top, fieldWidth, fieldLength);
      ctx.font = "600 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let yard = Math.max(0, Math.ceil(ballOn + initialBack + shift)); yard <= Math.min(100, ballOn + initialFront + shift); yard++) {
        const depth = y(yard - ballOn);
        if (yard % 5 === 0) {
          line(left, depth, right, depth, yard === 0 || yard === 100 ? "#cfe5d8" : "#b4d9ca69", 1.5);
          if (yard % 10 === 0 && yard > 0 && yard < 100) {
            ctx.fillStyle = "#bcdacc";
            ctx.fillText(Math.min(yard, 100 - yard), left + 8, depth - 8);
          }
        } else {
          for (const hash of hashes) line(x(hash) - 4, depth, x(hash) + 4, depth, "#b4d9ca4a");
        }
      }
      line(left, y(0), right, y(0), "#e8f7ee", 1.5);
      if (toGo < 100 - ballOn) line(left, y(toGo), right, y(toGo), "#ffd985", 2);
      for (const [off, def] of blocks) {
        const defender = offense.length + def;
        line(x(coord(off * 2)), y(coord(off * 2 + 1)), x(coord(defender * 2)), y(coord(defender * 2 + 1)), "#ffe2a788", 2);
      }
      ctx.textAlign = "center";
      ctx.font = "700 15px system-ui, sans-serif";
      [...offense, ...defense].forEach((label, index) => {
        const ax = x(coord(index * 2));
        const ay = y(coord(index * 2 + 1));
        const onOffense = index < offense.length;
        ctx.beginPath();
        ctx.arc(ax, ay, 12, 0, Math.PI * 2);
        ctx.fillStyle = onOffense ? "#ffe1a1" : "#bce8d9";
        ctx.fill();
        ctx.fillStyle = "#13392f";
        ctx.fillText(label, ax, ay, 21);
      });
      ctx.beginPath();
      ctx.arc(x(coord(length * 2)), y(ball), 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#b56024";
      ctx.fill();
      ctx.strokeStyle = "#fff5df";
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.restore();
      slider.value = String(time);
      clock.value = time.toFixed(2) + " s";
    }

    function pause() {
      if (frameID) cancelAnimationFrame(frameID);
      frameID = 0;
      play.textContent = time >= end ? "Replay" : "Play";
    }

    function advance(stamp) {
      startAt ??= stamp - (time - first) * 1000;
      draw(first + (stamp - startAt) / 1000);
      if (time < end) frameID = requestAnimationFrame(advance);
      else pause();
    }

    slider.min = String(first);
    slider.max = String(end);
    slider.addEventListener("input", () => {
      pause();
      draw(Number(slider.value));
      pause();
    });
    play.addEventListener("click", () => {
      if (frameID) return pause();
      if (time >= end) draw(first);
      startAt = undefined;
      play.textContent = "Pause";
      frameID = requestAnimationFrame(advance);
    });
    section.addEventListener("toggle", () => section.open ? draw(time) : pause());
    for (const event of section.querySelectorAll("[data-time]")) {
      event.addEventListener("click", () => {
        draw(Number(event.dataset.time));
        pause();
      });
    }
    section.hidden = false;
  }
}

const styles = [
  ':root{color-scheme:light;--forest:#163c31;--green:#1d634f;--line:#cbdad0;--muted:#4c6357;background:#edf2ee;color:#152921;font-family:system-ui,-apple-system,sans-serif}',
  '*{box-sizing:border-box}body{margin:0}main{width:min(100% - 28px,900px);margin:0 auto 35px}h1,h2,h3,p,dl{margin:0}',
  'header{background:var(--forest);color:#f2fbf5;padding:24px 14px}header>div{width:min(100%,900px);margin:auto;display:flex;gap:12px;justify-content:space-between;align-items:start}header h1{font-size:clamp(1.6rem,4.6vw,2.5rem);letter-spacing:-.045em;line-height:1.13;margin:4px 0 10px}.brand{font-size:.83rem;font-weight:750;color:#c4f0d5}.meta,.matchup{color:var(--muted)}header .meta{color:#d5eadc}',
  'button{font:inherit;font-size:.94rem;font-weight:650;border:1px solid #abc5b5;min-height:44px;border-radius:8px;padding:7px 12px;color:var(--forest);background:#fff;cursor:pointer;white-space:nowrap}button:focus-visible,summary:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #217356;outline-offset:2px}',
  'nav{padding:13px 0 2px;display:flex;flex-wrap:wrap;gap:6px}nav a{color:var(--forest);background:#e0ede3;border:1px solid var(--line);border-radius:7px;padding:8px;text-decoration:none;font-weight:620;font-size:.91rem}',
  'article{scroll-margin:10px;margin-top:12px;background:#fff;border-radius:12px;border:1px solid var(--line);padding:13px 16px;display:grid;gap:8px}article h2{font-size:1.4rem;letter-spacing:-.018em;line-height:1.2;overflow-wrap:anywhere}article h3{font-size:1rem;color:var(--forest);margin-bottom:5px}img,canvas{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:7px}figure{margin:0}.cue{border-left:3px solid #bb812f;background:#f8f4e8;padding:8px 11px;line-height:1.45}',
  '.assignments{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}dl>div{display:grid;grid-template-columns:minmax(75px,.85fr) 1.25fr;gap:5px 9px;border-top:1px solid #e1e9e3;padding:5px 0;overflow-wrap:anywhere}dt{font-weight:650}dd{margin:0;color:var(--muted)}.result{font-weight:700;color:var(--green)}',
  'details>summary{cursor:pointer;color:var(--forest);font-weight:660;padding:7px 0}.film{border-top:1px solid var(--line)}.transport{display:flex;gap:9px;align-items:center;margin-top:6px}.transport input{flex:1 1 110px;min-width:50px;accent-color:var(--green)}output{font-variant-numeric:tabular-nums;min-width:56px}.events{padding:0;list-style:none;display:grid;gap:3px}.event-jump{width:100%;text-align:left;white-space:normal;display:grid;grid-template-columns:4.6rem minmax(0,1fr);gap:4px}.event-jump span{color:var(--muted);font-variant-numeric:tabular-nums}',
  '@media(max-width:600px){article{padding:12px}header>div{flex-wrap:wrap}.assignments{grid-template-columns:1fr}}',
  '@media print{:root,body,header{background:#fff;color:#142c24}header{padding:0 0 4mm}header .meta,.brand{color:#28473a}header h1{font-size:22pt}main,header>div{width:100%;margin:0}nav,button,.film{display:none!important}article{break-inside:avoid;border-color:#a7b6ac;box-shadow:none;margin:0 0 5mm;padding:3mm;font-size:9.5pt}article img{max-height:76mm;object-fit:contain}article h2{font-size:15pt}.assignments{grid-template-columns:repeat(2,minmax(0,1fr))}}'
].join("\n");

const callSheetStyles = [
  '.call-sheet-group{margin:12px 0;break-inside:auto}.call-sheet-group h4{margin:0 0 5px;break-after:avoid;font-size:1.1rem}',
  '.table-wrap{overflow-x:auto}.scout-sheet{width:100%;min-width:32rem;border-collapse:collapse;background:#fff;font-size:.92rem}.scout-sheet th,.scout-sheet td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;overflow-wrap:anywhere}',
  '.scout-sheet th{color:var(--forest);font-weight:700}.scout-sheet small{display:block;margin-top:3px;color:var(--muted)}.scout-sheet .call-sheet-code{font-weight:750;font-variant-numeric:tabular-nums;width:4.5em}.call-sheet-cue{white-space:pre-wrap}',
  '@media print{@page{size:letter portrait;margin:.45in}.call-sheet-group{margin:0 0 4mm}.table-wrap{overflow:visible}.scout-sheet{min-width:0;font-size:9pt}.scout-sheet thead{display:table-header-group}.scout-sheet tr{break-inside:avoid}}'
].join("\n");

const fieldCardStyles = [
  '[data-open-field-cards][hidden],.field-card-controls[hidden]{display:none!important}',
  '[data-open-field-cards]{margin-top:12px;color:#fff;background:var(--green);border-color:var(--green)}',
  '@media screen{',
  'body[data-field-cards]{display:flex;flex-direction:column;height:100dvh;overflow:hidden}body[data-field-cards] header{padding:10px 14px}',
  'body[data-field-cards] header h1{font-size:1.18rem;margin:0}body[data-field-cards] header .brand,body[data-field-cards] header .meta,body[data-field-cards] #print-install,body[data-field-cards] [data-open-field-cards],body[data-field-cards] .rep-index{display:none}',
  'body[data-field-cards] main{display:flex;flex-direction:column;flex:1;min-height:0;width:min(100% - 20px,1120px);margin:0 auto}',
  'body[data-field-cards] [data-field-card-stage]{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 2px 12px}',
  'body[data-field-cards] [data-scout-card]:not([data-current-card]){display:none}body[data-field-cards] article h2{font-size:clamp(1.35rem,3.1vw,2.05rem)}',
  'body[data-field-cards] article .meta,body[data-field-cards] article .matchup{font-size:1rem}body[data-field-cards] article .cue{white-space:pre-wrap}',
  'body[data-field-cards] article img{max-height:59dvh;object-fit:contain}',
  '.field-card-controls{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;grid-template-areas:"prev position next exit";align-items:center;gap:6px;background:#edf2ee;border-top:1px solid var(--line);padding:8px 0 max(8px,env(safe-area-inset-bottom))}',
  '.field-card-controls button{min-height:48px}.field-card-controls button:disabled{opacity:.45;cursor:default}.field-card-controls [data-card-prev]{grid-area:prev}.field-card-controls [data-card-next]{grid-area:next;color:#fff;background:var(--green);border-color:var(--green)}.field-card-controls [data-card-exit]{grid-area:exit}',
  '.field-card-position{grid-area:position;display:flex;align-items:center;gap:7px;min-width:0}.field-card-position output{min-width:0;white-space:nowrap;font-size:.88rem}.field-card-position select{flex:1;min-width:0;min-height:44px;border:1px solid #abc5b5;border-radius:8px;background:#fff;color:var(--forest);padding:6px;font:inherit}',
  '@media(max-width:540px){.field-card-controls{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-areas:"position position position" "prev next exit"}.field-card-controls button{padding-inline:6px}}',
  '}'
].join("\n");

export function renderCallSheetSections(groups) {
  const safe = escapeHTML;
  return groups.map(({ title, rows }) => {
    const heading = title ? `<h4>${safe(title)}</h4>` : "";
    const cells = rows.map(({ number, code, situation, name, detail, cue }) => `<tr><td>${safe(number)}</td>`
      + `<td class="call-sheet-code">${safe(code || "—")}</td><td>${safe(situation || "—")}</td>`
      + `<td>${safe(name)}${detail ? `<small>${safe(detail)}</small>` : ""}</td>`
      + `<td class="call-sheet-cue">${safe(cue || "—")}</td></tr>`).join("");
    return `<section class="call-sheet-group">${heading}<div class="table-wrap">`
      + `<table class="scout-sheet" aria-label="${safe(title || "Call sheet")}"><thead><tr>`
      + '<th scope="col">Rep</th><th scope="col">QB code</th><th scope="col">Situation</th><th scope="col">Call</th><th scope="col">Coaching cue</th>'
      + `</tr></thead><tbody>${cells}</tbody></table></div></section>`;
  }).join("");
}

function staffInstallPage(name, summary, content, scripts, { extraStyles = "", hidePrint = false } = {}) {
  const safe = escapeHTML;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>' + safe(name) + ' · Blitz Board</title><style>' + styles + extraStyles + '</style></head><body><header><div><section>'
    + '<p class="brand">BLITZ BOARD</p><h1>' + safe(name) + '</h1><p class="meta">' + safe(summary)
    + '</p></section><button id="print-install" type="button"' + (hidePrint ? ' hidden' : '') + '>Print or save PDF</button></div></header>'
    + '<main>' + content + '</main>' + scripts + '</body></html>';
}

export function renderCallSheetInstall(script, groups) {
  const count = groups.reduce((total, group) => total + group.rows.length, 0);
  const summary = count + (count === 1 ? " practice rep" : " practice reps") + " · " + HASH_PROFILES[script.hashProfile].name + " hashes";
  const print = '<script>document.getElementById("print-install").addEventListener("click", () => window.print());</script>';
  return staffInstallPage(script.name, summary, renderCallSheetSections(groups), print, { extraStyles: callSheetStyles });
}

export function renderStaffInstall(script, cards) {
  const safe = escapeHTML;
  const numbered = cards.map((card, index) => ({
    ...card, number: Number.isInteger(card.number) && card.number > 0 ? card.number : index + 1
  }));
  const navigation = numbered.map(({ number, title }) => '<a href="#rep-' + number + '">' + number + '. ' + safe(title) + '</a>').join("");
  const reps = numbered.map((card, index) => {
    const { number } = card;
    const assignments = card.assignments.map(([label, rows]) => '<section><h3>' + safe(label) + '</h3><dl>'
      + rows.map(([player, assignment]) => '<div><dt>' + safe(player) + '</dt><dd>' + safe(assignment) + '</dd></div>').join("")
      + '</dl></section>').join("");
    const events = card.clip?.events.map(([at, note]) => '<li><button class="event-jump" type="button" data-time="' + Number(at)
      + '"><span>' + Number(at).toFixed(2) + ' s</span>' + safe(note) + '</button></li>').join("") || "";
    const replay = card.clip ? '<p class="result">Pinned film · ' + safe(card.clip.result) + '</p><p class="meta">' + safe(card.clip.note)
      + '</p><details class="film" data-clip="' + index + '" hidden><summary>Replay pinned snap</summary>'
      + '<canvas width="840" height="455" role="img" aria-label="Replay field for ' + safe(card.title) + '"></canvas>'
      + '<div class="transport"><button type="button" class="play-clip">Play</button><input type="range" step="0.01" aria-label="Replay timeline">'
      + '<output>0.00 s</output></div><details><summary>Film events</summary><ul class="events">' + events + '</ul></details></details>' : "";
    const diagram = card.diagram?.startsWith("data:image/png;base64,")
      ? '<figure><img src="' + safe(card.diagram) + '" alt="Scout diagram for ' + safe(card.title) + '"></figure>' : "";
    return '<article id="rep-' + number + '" data-scout-card><h2 data-card-title>' + number + '. ' + safe(card.title) + '</h2><p class="meta">' + safe(card.meta) + '</p>'
      + '<p class="matchup">' + safe(card.matchup) + '</p>' + (card.cue ? '<p class="cue">' + safe(card.cue) + '</p>' : "")
      + diagram + (assignments ? '<div class="assignments">' + assignments + '</div>' : "") + replay + '</article>';
  }).join("");
  const clips = JSON.stringify(cards.map(card => card.clip || null)).replace(/</g, "\\u003c");
  const count = cards.length;
  const pinned = cards.filter(card => card.clip).length;
  const summary = count + (count === 1 ? ' practice rep' : ' practice reps') + ' · ' + pinned + (pinned === 1 ? ' pinned replay' : ' pinned replays');
  const content = '<button type="button" data-open-field-cards hidden>Field view</button><nav class="rep-index" aria-label="Practice reps">'
    + navigation + '</nav><div data-field-card-stage>' + reps + '</div>';
  const scripts = '<script type="application/json" id="clips">' + clips + '</script><script>(' + watchInstall.toString() + ')();('
    + mountFieldCards.toString() + ')(document.body);</script>';
  return staffInstallPage(script.name, summary, content, scripts, { extraStyles: fieldCardStyles, hidePrint: true });
}
