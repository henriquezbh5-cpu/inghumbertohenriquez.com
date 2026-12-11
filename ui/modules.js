/* Buttons are revealed only after the entire tab set is ready.
 * Without JavaScript every panel and its heading remains in the reading order. */
(() => {
  "use strict";

  for (const root of document.querySelectorAll("[data-pe-tabs]")) {
    const list = root.querySelector("[data-pe-tablist]");
    if (!list) continue;
    const buttons = Array.from(list.querySelectorAll("button[data-panel]"));
    const panels = buttons.map((button) =>
      document.getElementById(button.dataset.panel),
    );
    if (
      !buttons.length ||
      panels.some((panel) => !panel || !root.contains(panel))
    )
      continue;

    const activate = (selected, focus = false) => {
      buttons.forEach((button, index) => {
        const active = index === selected;
        button.setAttribute("aria-selected", String(active));
        button.tabIndex = active ? 0 : -1;
        panels[index].hidden = !active;
      });
      if (focus) buttons[selected].focus();
    };

    list.setAttribute("role", "tablist");
    buttons.forEach((button, index) => {
      const panel = panels[index];
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", panel.id);
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", button.id);
      panel.tabIndex = 0;
      button.addEventListener("click", () => activate(index));
      button.addEventListener("keydown", (event) => {
        let next;
        switch (event.key) {
          case "ArrowRight":
            next = (index + 1) % buttons.length;
            break;
          case "ArrowLeft":
            next = (index - 1 + buttons.length) % buttons.length;
            break;
          case "Home":
            next = 0;
            break;
          case "End":
            next = buttons.length - 1;
            break;
          default:
            return;
        }
        event.preventDefault();
        activate(next, true);
      });
    });
    activate(0);
    root.classList.add("pe-enhanced");
    list.hidden = false;
  }
})();
