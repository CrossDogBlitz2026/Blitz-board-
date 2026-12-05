import { CALL_KINDS, callName, describeCall, matchupName, readCallLibrary } from "./call-library.js?rev=21";

const $ = id => document.getElementById(id);
const saveHint = {
  offense: "Keeps the formation, routes, blocking and QB settings together.",
  defense: "Keeps the alignment, pressure, coverage and run fits together.",
  matchup: "Saves both sides and this field situation."
};

export function mountCallLibrary({ read, persist, subject, show, load, onChange, notify, makeButton }) {
  let entries = readCallLibrary(read());
  let filter = "all";
  let saveKind = "matchup";
  let saveSource = null;
  let saveCopyOnly = false;
  let saveFromBook = false;
  let defaultName = "";
  let managing = null;

  function setStatus(message = "", undo = null) {
    const status = $("book-status");
    status.replaceChildren(document.createTextNode(message));
    if (undo) status.append(makeButton("Undo", "button outline", undo));
    status.hidden = !message;
  }

  function commit(next, renamed = null) {
    if (!persist(next)) {
      notify("This browser blocked the playbook change.");
      return false;
    }
    entries = next;
    onChange(renamed);
    return true;
  }

  function render() {
    for (const button of document.querySelectorAll("[data-book-kind]")) {
      button.setAttribute("aria-pressed", String(button.dataset.bookKind === filter));
    }
    const query = $("book-search").value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = $("saved-plays");
    const shown = entries.filter(entry => {
      if (filter !== "all" && filter !== entry.kind) return false;
      const haystack = (entry.name + " " + describeCall(entry) + " " + CALL_KINDS[entry.kind]).toLowerCase();
      return query.every(word => haystack.includes(word));
    });
    list.replaceChildren();
    if (!shown.length) {
      const empty = document.createElement("p");
      empty.className = "dialog-help";
      empty.textContent = query.length ? "No saved calls match that search."
        : filter === "all" ? "Save your first play from the board." : "No " + CALL_KINDS[filter].toLowerCase() + " entries yet.";
      list.append(empty);
      return;
    }
    for (const entry of shown) {
      const row = document.createElement("div");
      row.className = "saved-play";
      const details = document.createElement("div");
      const title = document.createElement("p");
      title.className = "saved-title";
      title.textContent = entry.name;
      const description = document.createElement("p");
      description.className = "saved-description";
      description.textContent = (filter === "all" ? CALL_KINDS[entry.kind] + " · " : "") + describeCall(entry);
      details.append(title, description);

      const actions = document.createElement("div");
      actions.className = "saved-actions";
      const use = makeButton("Load " + CALL_KINDS[entry.kind].toLowerCase(), "button outline", () => {
        $("playbook-dialog").close();
        load(entry);
      });
      use.setAttribute("aria-label", use.textContent + " " + entry.name);
      const manage = makeButton("Manage", "button plain", () => openManage(entry));
      manage.setAttribute("aria-label", "Manage " + entry.name);
      actions.append(use, manage);
      row.append(details, actions);
      list.append(row);
    }
  }

  function open(kind = filter, reset = false) {
    filter = kind;
    if (reset) {
      $("book-search").value = "";
      setStatus();
    }
    render();
    show("playbook-dialog");
  }

  function updateEntry() {
    const id = saveKind === "matchup" || saveCopyOnly ? null : saveSource?.[saveKind + "Label"]?.id;
    return id ? entries.find(entry => entry.id === id && entry.kind === saveKind) : null;
  }

  function useSaveKind(kind, resetName = false) {
    const input = $("play-name");
    const replace = resetName || !input.value.trim() || input.value === defaultName;
    saveKind = kind;
    defaultName = (kind === "matchup" ? matchupName(saveSource) : callName(saveSource, kind)).slice(0, 70);
    if (replace) input.value = defaultName;
    $("save-scope").textContent = saveHint[kind];
    $("save-update").hidden = !updateEntry();
    for (const button of document.querySelectorAll("[data-save-kind]")) {
      button.setAttribute("aria-pressed", String(button.dataset.saveKind === kind));
    }
  }

  function save(setup = subject(), kind = "matchup", copyOnly = false) {
    saveCopyOnly = copyOnly;
    saveFromBook = $("playbook-dialog").open || $("book-manage-dialog").open;
    saveSource = structuredClone(setup);
    useSaveKind(kind, true);
    show("save-dialog");
    $("play-name").focus();
    $("play-name").select();
  }

  function openManage(entry) {
    managing = entry.id;
    $("book-manage-name").value = entry.name;
    $("book-manage-detail").textContent = describeCall(entry);
    $("book-split").hidden = entry.kind !== "matchup";
    show("book-manage-dialog");
  }

  for (const button of document.querySelectorAll("[data-book-kind]")) {
    button.addEventListener("click", () => open(button.dataset.bookKind));
  }
  for (const button of document.querySelectorAll("[data-save-kind]")) {
    button.addEventListener("click", () => useSaveKind(button.dataset.saveKind));
  }
  $("book-search").addEventListener("input", render);
  $("book-save").addEventListener("click", () => save(subject(), filter === "all" ? "matchup" : filter));
  $("save-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = $("play-name").value.trim();
    if (!name) {
      $("play-name").focus();
      return;
    }
    const existing = event.submitter?.id === "save-update" ? updateEntry() : null;
    const entry = { id: existing?.id || crypto.randomUUID(), kind: saveKind, name, play: saveSource };
    const next = existing ? entries.map(saved => saved.id === existing.id ? entry : saved) : [entry, ...entries];
    if (!commit(next, existing ? entry : null)) return;
    $("save-dialog").close();
    const message = (existing ? "Updated " : "Saved ") + name + ".";
    if (saveFromBook) {
      open(saveKind, true);
      setStatus(message);
    } else notify(message);
  });

  $("book-manage-back").addEventListener("click", () => open());
  $("book-manage-form").addEventListener("submit", event => {
    event.preventDefault();
    const entry = entries.find(item => item.id === managing);
    const name = $("book-manage-name").value.trim();
    if (!entry || !name) return;
    const renamed = { ...entry, name };
    if (!commit(entries.map(item => item.id === managing ? renamed : item), renamed)) return;
    setStatus(name + " saved.");
    open();
  });
  for (const side of ["offense", "defense"]) {
    $("copy-saved-" + side).addEventListener("click", () => {
      const entry = entries.find(item => item.id === managing);
      if (entry) save(entry.play, side, true);
    });
  }
  $("book-remove").addEventListener("click", () => {
    const index = entries.findIndex(entry => entry.id === managing);
    if (index < 0) return;
    const removed = entries[index];
    if (!commit(entries.filter(entry => entry.id !== managing))) return;
    setStatus(removed.name + " removed.", () => {
      const next = [...entries];
      next.splice(index, 0, removed);
      if (!commit(next)) return;
      setStatus(removed.name + " restored.");
      open();
    });
    open();
  });

  return { open, save, entries: () => entries };
}
