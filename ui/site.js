/* Shared page chrome for both languages. Navigation, in-page links and the form work without JS. */
(() => {
  "use strict";

  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  const desktop = matchMedia("(min-width: 62rem)");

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
      if (!link || !isOpen()) return;
      setMenu(false);
      const target = document.getElementById(link.hash.slice(1));
      if (target) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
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
    document.addEventListener("focusin", (event) => {
      if (isOpen() && !links.contains(event.target) && event.target !== toggle)
        setMenu(false);
    });
    desktop.addEventListener("change", () => setMenu(false));
    document.documentElement.classList.add("js");
  }

  const languageLinks = [...document.querySelectorAll("a[data-lang]")];
  const navLinks = [...document.querySelectorAll(".nav-list a")];
  const sectionGroup = {
    arsenal: "enfoque",
    optimatiza: "colaboracion",
    credenciales: "trayectoria",
    "alianza-colmenero": "colaboracion",
    "preguntas-colaboracion": "contacto",
  };
  const setLocation = (id) => {
    for (const link of languageLinks) link.hash = id;
    for (const link of navLinks) {
      if (id && link.hash.slice(1) === (sectionGroup[id] || id))
        link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };
  setLocation(location.hash.slice(1));
  if ("IntersectionObserver" in window) {
    const inBand = new Set();
    const sections = [
      ...document.querySelectorAll(
        "main > section, #credenciales, #alianza-colmenero, #preguntas-colaboracion",
      ),
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.add(entry.target);
          else inBand.delete(entry.target);
        }
        const current = sections
          .filter((section) => inBand.has(section))
          .at(-1);
        if (current) setLocation(current.id);
      },
      { rootMargin: "-14% 0px -66% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
  }
  languageLinks.forEach((link) => {
    link.addEventListener("click", () => {
      try {
        localStorage.setItem("website-language", link.dataset.lang);
      } catch {
        /* Navigation remains available. */
      }
    });
  });

  // Load the existing, localized assistant when the visitor requests it.
  const trigger = document.getElementById("novaTrigger");
  if (!trigger) return;
  const status = document.getElementById("novaStatus");
  trigger.hidden = false;
  let launcher;
  const openAssistant = () => {
    if (launcher.getAttribute("aria-expanded") !== "true") launcher.click();
    else document.querySelector(".nova-input")?.focus();
  };
  trigger.addEventListener("click", () => {
    if (launcher) {
      openAssistant();
      return;
    }
    if (trigger.getAttribute("aria-busy") === "true") return;
    trigger.setAttribute("aria-busy", "true");
    const script = document.createElement("script");
    script.src = trigger.dataset.script;
    const fail = () => {
      script.remove();
      trigger.removeAttribute("aria-busy");
      status.textContent = trigger.dataset.unavailable;
    };
    script.onerror = fail;
    script.onload = () => {
      launcher = document.querySelector(".nova-launch");
      if (!launcher) {
        fail();
        return;
      }
      trigger.removeAttribute("aria-busy");
      status.textContent = "";
      launcher.hidden = true;
      const history = document.querySelector(".nova-feed");
      if (history) {
        history.tabIndex = 0;
        history.setAttribute("role", "log");
        history.setAttribute("aria-label", trigger.dataset.historyLabel);
      }
      trigger.setAttribute("aria-controls", "novaPanel");
      new MutationObserver(() => {
        const open = launcher.getAttribute("aria-expanded") === "true";
        trigger.setAttribute("aria-expanded", String(open));
        if (!open) trigger.focus();
      }).observe(launcher, {
        attributes: true,
        attributeFilter: ["aria-expanded"],
      });
      openAssistant();
    };
    document.head.appendChild(script);
  });
})();
