/*
 * Site chrome: mobile menu, current-section tracking, language memory and the footer entry to NOVA.
 * Progressive enhancement: without JavaScript every link is on the page. The collapsed
 * mobile menu is hidden by the class that /js-flag.js sets before first paint (so the bar
 * does not jump) and opened by this file; the two scripts ship together.
 * Visible strings come from data attributes, so the same script serves both languages.
 */
(() => {
  "use strict";

  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");

  if (toggle && links) {
    const isOpen = () => toggle.getAttribute("aria-expanded") === "true";
    const setMenu = (open, returnFocus = false) => {
      links.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute(
        "aria-label",
        open ? toggle.dataset.labelClose : toggle.dataset.labelOpen,
      );
      if (returnFocus) toggle.focus();
    };

    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      const open = !isOpen();
      setMenu(open);
      if (open) links.querySelector("a")?.focus();
    });
    links.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (!link) return;
      const wasOpen = isOpen();
      setMenu(false);
      // The link that had focus is now hidden: hand focus to the section it points to.
      if (wasOpen && link.hash) {
        const target = document.getElementById(link.hash.slice(1));
        if (target) {
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        }
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen()) setMenu(false, true);
    });
    document.addEventListener("click", (event) => {
      if (
        isOpen() &&
        !links.contains(event.target) &&
        !toggle.contains(event.target)
      )
        setMenu(false);
    });
    // The menu only exists below the desktop breakpoint; never leave it open across it.
    matchMedia("(min-width: 62rem)").addEventListener("change", () =>
      setMenu(false),
    );
  }

  // Mark the navigation link of the section being read: the last section, in document
  // order, that crosses a band near the top of the viewport (after a jump to an anchor the
  // end of the previous section can still be in the band). No section there, no mark.
  if (links && "IntersectionObserver" in window) {
    const navLinks = [...links.querySelectorAll('a[href^="#"]')];
    const sections = [...document.querySelectorAll("main > section[id]")];
    const inBand = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.add(entry.target);
          else inBand.delete(entry.target);
        }
        let current = null;
        for (const section of sections) if (inBand.has(section)) current = section;
        for (const link of navLinks) {
          if (current && link.hash === `#${current.id}`)
            link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      },
      { rootMargin: "-15% 0px -65% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
  }

  // Remember an explicit language choice, as the rest of the site does.
  document.querySelectorAll("a[data-lang]").forEach((link) => {
    link.addEventListener("click", () => {
      try {
        localStorage.setItem("website-language", link.dataset.lang);
      } catch {
        /* The link still navigates without storage. */
      }
    });
  });

  // Second entry to the assistant: the floating launcher stays as it is.
  const trigger = document.getElementById("novaTrigger");
  const status = document.getElementById("novaStatus");
  if (trigger) {
    trigger.hidden = false;
    trigger.addEventListener("click", () => {
      const launcher = document.querySelector(".nova-launch");
      if (!launcher) {
        if (status) status.textContent = trigger.dataset.unavailable ?? "";
        return;
      }
      if (launcher.getAttribute("aria-expanded") !== "true") launcher.click();
      else document.querySelector(".nova-input")?.focus();
    });
  }
})();
