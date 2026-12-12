/*
 * Contact: reason shortcuts and background submission of the form to Formspree.
 * Without this file the form posts normally to its action URL.
 * Messages are read from data attributes on the form, so both languages share the script.
 */
(() => {
  "use strict";

  const TIMEOUT_MS = 15000;
  const form = document.getElementById("contactForm");
  if (!form) return;

  // A link such as "Proponer un rol remoto" arrives at the form with its reason chosen.
  const reason = document.getElementById("cf-tipo");
  document.querySelectorAll("[data-contact-reason]").forEach((link) => {
    link.addEventListener("click", () => {
      const wanted = link.dataset.contactReason;
      if (reason && [...reason.options].some((option) => option.value === wanted))
        reason.value = wanted;
    });
  });

  const send = document.getElementById("formSend");
  const status = document.getElementById("formStatus");
  if (!send || !status || !("fetch" in window)) return;

  const text = form.dataset;
  const idleLabel = send.textContent.trim();
  const mailto = document.querySelector('#contacto a[href^="mailto:"]')?.href;

  const report = (kind, message) => {
    status.className = `form-status is-${kind}`;
    status.textContent = message;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (send.disabled) return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    send.disabled = true;
    send.textContent = text.sending ?? idleLabel;
    form.setAttribute("aria-busy", "true");
    status.className = "form-status";
    status.textContent = "";

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Form endpoint answered ${response.status}`);
      const receipt = await response.json();
      // Formspree returns a next URL. Never navigate to a value from the response.
      const confirmed = receipt?.ok === true || typeof receipt?.next === "string";
      if (!confirmed || receipt.ok === false || receipt.error || receipt.errors?.length)
        throw new Error("Missing receipt");
      form.reset();
      report("success", text.success ?? "");
    } catch {
      // The fields keep what the visitor wrote; offer the direct channel as a way out.
      report("error", text.error ?? "");
      if (mailto && text.alternative) {
        const alternative = document.createElement("a");
        alternative.href = mailto;
        alternative.textContent = text.alternative;
        status.append(alternative, ".");
      }
    } finally {
      clearTimeout(timer);
      form.removeAttribute("aria-busy");
      send.disabled = false;
      send.textContent = idleLabel;
    }
  });
})();
