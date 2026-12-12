import { EDGE_EXAMPLES, EDGE_LIMIT, edgeLabel, previewEdge, readEdgeLibrary, readEdgeProfile } from "./edge-profile.js?rev=84";
import { RUN_EDGES } from "./run-fits.js?rev=84";

const $ = id => document.getElementById(id);
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, "0")).join("");

export function mountEdgeProfiles({ read, save, apply }) {
  const panel = $("edge-panel"), choice = $("edge-choice"), editor = $("edge-editor");
  const error = $("edge-error"), preview = $("edge-preview"), install = $("edge-apply");
  const policy = $("edge-policy"), name = $("edge-name"), note = $("edge-note");
  for (const [key, rule] of Object.entries(RUN_EDGES)) policy.add(new Option(rule.name, key));
  let library, snap, optionKey, selected, revising;

  function showChoice() {
    selected = [...EDGE_EXAMPLES, ...library].find(p => p.id === choice.value);
    const custom = library.includes(selected);
    $("edge-revise").hidden = $("edge-delete").hidden = !custom;
    $("edge-new").disabled = library.length >= EDGE_LIMIT;
    const { current, proposed, changes, preserved, warnings } = previewEdge(snap, selected, optionKey);
    const from = RUN_EDGES[current].name, to = RUN_EDGES[proposed].name;
    const installed = snap.edgeProfile;
    const same = installed && Object.keys(selected).every(key => installed[key] === selected[key]);
    const action = current !== proposed ? "Replace " + from + " with " + to
      : installed ? "Replace profile · keep " + to : "Install profile · keep " + to;
    install.textContent = same ? "Already installed" : action;
    install.disabled = Boolean(same);
    preview.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = selected.name + " · " + from + " → " + to;
    preview.append(heading);
    if (selected.note) {
      const teaching = document.createElement("p");
      teaching.textContent = selected.note;
      preview.append(teaching);
    }
    const list = document.createElement("ul");
    for (const change of changes) {
      const row = document.createElement("li");
      row.textContent = change;
      list.append(row);
    }
    if (changes.length) preview.append(list);
    const lines = [!changes.length && "No change to the projected run assignments.",
      "Front, package, player settings and offense stay the same.",
      preserved.length && "These settings can limit the rule — " + preserved.join(" · "),
      ...warnings, library.length >= EDGE_LIMIT && "Profile limit reached. Delete a custom profile to add another."];
    for (const text of lines.filter(Boolean)) {
      const line = document.createElement("p");
      line.textContent = text;
      preview.append(line);
    }
  }

  function pick(id) {
    editor.hidden = true;
    $("edge-picker").hidden = false;
    error.textContent = "";
    choice.replaceChildren(...[...EDGE_EXAMPLES, ...library].map(p =>
      new Option(edgeLabel(p) + (library.includes(p) ? " · " + p.id : ""), p.id)));
    if ([...choice.options].some(option => option.value === id)) choice.value = id;
    showChoice();
  }

  function edit(profile) {
    revising = profile;
    editor.hidden = false;
    $("edge-picker").hidden = true;
    name.value = profile?.name ?? "";
    policy.value = profile?.policy ?? selected.policy;
    note.value = profile?.note ?? "";
    name.focus();
  }

  function update(records, id) {
    const next = readEdgeLibrary(records);
    if (JSON.stringify(read()) !== JSON.stringify(library)) {
      error.textContent = "Profiles changed elsewhere. Reopen Run fits to refresh.";
    } else if (!next || !save(next)) {
      error.textContent = "Couldn’t save profiles. Check browser storage.";
    } else {
      library = next;
      pick(id);
    }
  }

  choice.onchange = showChoice;
  $("edge-new").onclick = () => edit(null);
  $("edge-revise").onclick = () => edit(selected);
  $("edge-back").onclick = () => pick(selected.id);
  $("edge-delete").onclick = () => {
    if (confirm("Delete " + selected.name + " from this browser? Installed plays and pins keep their revision.")) {
      update(library.filter(p => p.id !== selected.id));
    }
  };
  editor.onsubmit = event => {
    event.preventDefault();
    const profile = readEdgeProfile({ schema: 1, side: "defense", scope: "runEdge",
      id: revising?.id ?? "edge-" + token(), revision: token(),
      name: name.value.trim(), policy: policy.value, note: note.value.trim() });
    if (!profile) {
      error.textContent = "Enter a name and plain text without angle brackets or control characters.";
      return;
    }
    update(revising ? library.map(p => p === revising ? profile : p) : [...library, profile], profile.id);
  };
  $("edge-cancel").onclick = () => { panel.open = false; };
  install.onclick = () => apply(selected);

  return (setup, historical, atSnap, readID) => {
    const profile = setup.edgeProfile;
    $("edge-status").textContent = profile ? [edgeLabel(profile), profile.note].filter(Boolean).join(" · ") : "";
    panel.hidden = historical;
    panel.open = false;
    if (historical) return;
    library = read();
    snap = atSnap;
    optionKey = readID;
    if (!library) {
      $("edge-picker").hidden = editor.hidden = true;
      error.textContent = "Invalid stored profiles. Check your backup before editing.";
      return;
    }
    pick(profile?.id);
  };
}
