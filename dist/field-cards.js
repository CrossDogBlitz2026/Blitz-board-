// Keep the field controls self-contained so staff files can embed them.
export function mountFieldCards(root) {
  const launch = root.querySelector("[data-open-field-cards]");
  const stage = root.querySelector("[data-field-card-stage]");
  const document = root.ownerDocument;
  const controls = document.createElement("nav");
  controls.className = "field-card-controls practice-screen-only";
  controls.setAttribute("aria-label", "Scout card navigation");
  controls.hidden = true;
  controls.innerHTML = '<button class="button outline" type="button" data-card-prev>Previous</button>'
    + '<div class="field-card-position"><output aria-live="polite"></output><select aria-label="Jump to scout card"></select></div>'
    + '<button class="button primary" type="button" data-card-next>Next</button>'
    + '<button class="button outline" type="button" data-card-exit>All cards</button>';
  stage.after(controls);
  const previous = controls.querySelector("[data-card-prev]");
  const next = controls.querySelector("[data-card-next]");
  const exit = controls.querySelector("[data-card-exit]");
  const progress = controls.querySelector("output");
  const picker = controls.querySelector("select");
  let cards = [];
  let index = 0;
  let lastAnchor = "";

  function showCard(target) {
    cards[index]?.removeAttribute("data-current-card");
    index = Math.max(0, Math.min(cards.length - 1, target));
    const card = cards[index];
    card.setAttribute("data-current-card", "");
    for (const clip of stage.querySelectorAll("[data-clip][open]")) {
      if (!card.contains(clip)) clip.open = false;
    }
    progress.textContent = `Card ${index + 1} of ${cards.length}`;
    picker.value = String(index);
    previous.disabled = index === 0;
    next.disabled = index === cards.length - 1;
    if (document.activeElement === next && next.disabled) previous.focus({ preventScroll: true });
    if (document.activeElement === previous && previous.disabled) next.focus({ preventScroll: true });
    stage.scrollTop = 0;
  }

  function open() {
    cards = [...stage.querySelectorAll("[data-scout-card]")];
    if (!cards.length) return;
    picker.replaceChildren(...cards.map((card, value) => {
      const option = document.createElement("option");
      option.value = String(value);
      option.textContent = card.querySelector("[data-card-title]").textContent;
      return option;
    }));
    const anchor = document.location.hash;
    if (root === document.body && lastAnchor !== anchor) {
      const linked = cards.findIndex(card => "#" + card.id === anchor);
      if (linked >= 0) index = linked;
      lastAnchor = anchor;
    }
    root.setAttribute("data-field-cards", "");
    controls.hidden = false;
    root.scrollTop = 0;
    if (root === document.body) document.scrollingElement.scrollTop = 0;
    showCard(index);
    (next.disabled ? exit : next).focus({ preventScroll: true });
  }

  function close(restoreFocus) {
    if (controls.hidden) return;
    root.removeAttribute("data-field-cards");
    cards[index]?.removeAttribute("data-current-card");
    for (const clip of stage.querySelectorAll("[data-clip][open]")) clip.open = false;
    controls.hidden = true;
    if (restoreFocus) launch.focus();
  }

  launch.hidden = !stage.querySelector("[data-scout-card]");
  launch.addEventListener("click", open);
  previous.addEventListener("click", () => showCard(index - 1));
  next.addEventListener("click", () => showCard(index + 1));
  picker.addEventListener("change", () => showCard(Number(picker.value)));
  exit.addEventListener("click", () => close(true));
  root.addEventListener("cancel", event => {
    if (controls.hidden) return;
    event.preventDefault();
    close(true);
  });
  root.addEventListener("keydown", event => {
    if (controls.hidden || event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (["ArrowLeft", "ArrowRight"].includes(event.key) && !event.altKey && !event.metaKey && !event.ctrlKey
      && !event.target.closest("select, input, textarea, [contenteditable]")) {
      event.preventDefault();
      const target = index + (event.key === "ArrowRight" ? 1 : -1);
      if (cards[target]) showCard(target);
    }
  });
  return () => {
    close(false);
    cards = [];
    index = 0;
  };
}
