const $ = id => document.getElementById(id);

export function mountBoardShell() {
  const workspace = $("workspace");
  const tabs = $("inspector-tabs");
  const selection = $("field-selection");
  const waypoints = $("point-tools");
  const workflows = $("board-workflows");
  const wide = matchMedia("(min-width: 1160px)");
  const panes = Array.from(tabs.querySelectorAll("button"), tab => ({
    tab, pane: $(tab.getAttribute("aria-controls"))
  }));
  let active = "assignment-panel";
  let docked;

  function selectPane(id) {
    if (!docked || !panes.some(({ pane }) => pane.id === id)) return false;
    active = id;
    for (const { tab, pane } of panes) {
      const selected = pane.id === active;
      pane.toggleAttribute("open", selected);
      tab.setAttribute("aria-pressed", String(selected));
    }
    return true;
  }

  function syncInspector() {
    const next = wide.matches && !workspace.classList.contains("field-expanded");
    if (next === docked) return;
    docked = next;
    workspace.toggleAttribute("data-docked", docked);
    if (docked) selection.removeAttribute("aria-haspopup");
    else selection.setAttribute("aria-haspopup", "dialog");
    $(docked ? "inspector-tabs-slot" : "inspector-inline").append(tabs);
    $(docked ? "waypoints-slot" : "waypoints-inline").append(waypoints);
    $(docked ? "workflows-slot" : "workflows-inline").append(workflows);
    for (const { tab, pane } of panes) {
      if (docked && pane.open) {
        active = pane.id;
        pane.close();
      } else if (!docked) {
        pane.removeAttribute("open");
        tab.removeAttribute("aria-pressed");
      }
      pane.toggleAttribute("data-docked", docked);
      if (docked) {
        pane.setAttribute("role", "region");
        tab.removeAttribute("aria-haspopup");
      } else {
        pane.removeAttribute("role");
        tab.setAttribute("aria-haspopup", "dialog");
      }
    }
    selectPane(active);
  }

  const view = $("field-view");
  document.addEventListener("pointerdown", event => {
    if (view.open && !view.contains(event.target)) view.open = false;
  });
  view.addEventListener("focusout", event => {
    if (event.relatedTarget && !view.contains(event.relatedTarget)) view.open = false;
  });
  view.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !view.open) return;
    event.preventDefault();
    view.open = false;
    $("field-view-trigger").focus();
  });
  const expand = $("expand-field");
  expand.addEventListener("click", () => {
    const focused = workspace.classList.toggle("field-expanded");
    const label = focused ? "Exit field focus" : "Focus field";
    expand.setAttribute("aria-pressed", String(focused));
    expand.setAttribute("aria-label", label);
    expand.title = label;
    expand.querySelector(".expand-label").textContent = focused ? "Exit focus" : "Focus";
    syncInspector();
  });

  wide.addEventListener("change", syncInspector);
  syncInspector();

  return {
    open(id) {
      view.open = false;
      const dialog = $(id);
      for (const current of document.querySelectorAll("dialog[open]:not([data-docked])")) {
        if (current !== dialog) current.close();
      }
      if (!selectPane(id) && !dialog.open) dialog.showModal();
    },
    selectPane,
    closeModal(id) {
      const dialog = $(id);
      if (dialog.open && !dialog.hasAttribute("data-docked")) dialog.close();
    }
  };
}
