/*
 * Home page enhancements.
 * - Technology map: the filter itself is CSS (radio buttons + :has()). This file adds the
 *   count announced to assistive technology, mirrors the choice in a data attribute for
 *   engines without :has(), and moves a light across the map, one technology at a time,
 *   with the primary tool returning between groups.
 * - Diagrams and the three-step rail play their flow once, the first time they are seen.
 * Motion follows the site contract: it stops with prefers-reduced-motion, with the stored
 * pause (window.hhMotion, event hh:motion), when the tab is hidden and when off screen.
 * Without the shared motion script there is no pause control, so nothing moves on its own.
 * The page is complete without this file.
 */
(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const motionAllowed = () =>
    Boolean(window.hhMotion) &&
    !window.hhMotion.paused &&
    !reduced.matches &&
    !document.hidden;

  const stack = document.getElementById("stackMap");
  if (stack) {
    const LEAD_MS = 5200;
    const TILE_MS = 2800;
    const GROUP = 4;

    const status = document.getElementById("stackStatus");
    const map = stack.querySelector(".layers");
    const layers = [...stack.querySelectorAll(".layer")];
    const tiles = [...stack.querySelectorAll(".tech")];
    const lead = stack.querySelector(".tech-lead");

    let order = [];
    let position = 0;
    let timer = 0;
    let seen = false;
    let held = false;

    const choice = () =>
      stack.querySelector('input[name="stack-layer"]:checked')?.value ?? "all";
    const shown = (layer) => choice() === "all" || layer.dataset.layer === choice();
    const light = (tile) =>
      tiles.forEach((item) => item.classList.toggle("is-lit", item === tile));

    const announce = (changed) => {
      stack.dataset.filter = choice();
      let count = 0;
      for (const layer of layers) {
        if (!shown(layer)) continue;
        count += layer.querySelectorAll(".tech").length;
        if (changed) {
          // Restart the short entrance so the eye lands on what the filter kept.
          layer.classList.remove("is-entering");
          void layer.offsetWidth;
          layer.classList.add("is-entering");
        }
      }
      if (status?.dataset.template)
        status.textContent = status.dataset.template
          .replace("{shown}", String(count))
          .replace("{total}", String(tiles.length));
    };

    // The primary tool opens the round and returns after every group of four.
    const plan = () => {
      const leadShown = Boolean(lead) && shown(lead.closest(".layer"));
      const others = tiles.filter(
        (tile) => tile !== lead && shown(tile.closest(".layer")),
      );
      order = leadShown ? [lead] : [];
      others.forEach((tile, index) => {
        order.push(tile);
        if (leadShown && (index + 1) % GROUP === 0 && index < others.length - 1)
          order.push(lead);
      });
      position = 0;
    };

    const run = () => {
      clearTimeout(timer);
      const allowed = seen && motionAllowed();
      stack.classList.toggle("is-live", allowed);
      if (!allowed || held || order.length < 2) {
        light(null);
        return;
      }
      light(order[position]);
      timer = setTimeout(
        () => {
          position = (position + 1) % order.length;
          run();
        },
        order[position] === lead ? LEAD_MS : TILE_MS,
      );
    };

    stack.addEventListener("change", (event) => {
      if (!(event.target instanceof HTMLInputElement)) return;
      if (event.target.name !== "stack-layer") return;
      announce(true);
      plan();
      run();
    });

    // The visitor's own pointer takes over the light while it is on the map.
    if (map && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      map.addEventListener("pointerenter", () => {
        held = true;
        run();
      });
      map.addEventListener("pointerleave", () => {
        held = false;
        run();
      });
    }

    // The map is taller than a phone screen: it counts as seen when any part of it is in
    // the middle of the viewport, whatever its height.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          seen = entries[entries.length - 1].isIntersecting;
          run();
        },
        { rootMargin: "-10% 0px" },
      ).observe(stack);
    }
    document.addEventListener("visibilitychange", run);
    window.addEventListener("hh:motion", run);
    reduced.addEventListener("change", run);

    announce(false);
    plan();
    run();
  }

  // Played once, when the element reaches the middle band of the viewport (a band, not a
  // share of the element, so tall diagrams on short screens are reached too).
  const runners = document.querySelectorAll("[data-run-once]");
  if (runners.length && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-live");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "-25% 0px" },
    );
    runners.forEach((node) => observer.observe(node));
  }
})();
