/* Workflow Systems Group, v5. Plain JS, no scroll listeners.
   The hero (draw-in and cursor motion) lives in hero.js. Below the hero nothing moves on its own:
   the problem pictures are still, each service panel opens in place, and the questions use native <details>. */
const SETTINGS = {
  FORM_TO: "mvarley29@gmail.com",   // unchanged from v1/v2 (the partner's setting)
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

(function year() { const y = $("#yr"); if (y) y.textContent = new Date().getFullYear(); })();

/* ---------- Service panels: a click anywhere on a panel opens it in place; a second click closes it. One open at a time. ---------- */
(function services() {
  const btns = $$(".svc-open");
  const set = (b, on) => { b.setAttribute("aria-expanded", on ? "true" : "false"); b.closest(".panel").classList.toggle("open", on); };
  btns.forEach((b) => b.addEventListener("click", () => {
    const on = b.getAttribute("aria-expanded") !== "true";
    btns.forEach((o) => set(o, o === b && on));
  }));
})();

/* ---------- Contact form (same FormSubmit setup and validation as v2) ---------- */
(function form() {
  const f = $("#lead-form");
  if (!f) return;
  const err = $("#form-error");
  const done = $("#form-done");
  const btn = f.querySelector("button[type=submit]");
  const msg = $("#f-msg");
  const needs = $("#f-needs");

  function filled(el) {
    if (!el) return false;
    if (el.tagName === "FIELDSET") return !!el.querySelector("input:checked") || (el === needs && !!msg.value.trim());
    if (el.type === "email") return /^\S+@\S+\.\S+$/.test(el.value.trim());
    return !!el.value.trim();
  }
  function progress() {
    $$('[aria-invalid="true"]', f).forEach((el) => { if (filled(el)) el.setAttribute("aria-invalid", "false"); });
    if (!f.querySelector('[aria-invalid="true"]')) err.hidden = true;
  }
  f.addEventListener("input", progress);
  f.addEventListener("change", progress);

  f.addEventListener("keydown", (e) => {
    const t = e.target;
    if (e.key !== "Enter" || t.tagName !== "INPUT" || t.type === "checkbox") return;
    e.preventDefault();
    const order = ["f-name", "f-email", "f-phone", "f-biz"];
    const i = order.indexOf(t.id);
    const next = i >= 0 && i < order.length - 1 ? $("#" + order[i + 1]) : $("#f-needs input");
    if (next) next.focus();
  });

  function check() {
    const missing = [];
    ["f-name", "f-email", "f-needs"].forEach((id) => {
      const el = document.getElementById(id);
      const bad = !filled(el);
      el.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad) missing.push(el);
    });
    return missing;
  }

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.hidden = true;
    const missing = check();
    if (missing.length) {
      const NAMES = { "f-name": "your name", "f-email": "an email we can reply to", "f-needs": "what you need help with (tap one or add a line)" };
      const names = missing.map((el) => NAMES[el.id] || "this field");
      const list = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0];
      err.textContent = `Add ${list}, then send it again.`;
      err.hidden = false;
      const first = missing[0].tagName === "FIELDSET" ? missing[0].querySelector("input") : missing[0];
      first.focus();
      return;
    }
    if (f._honey.value) return; // bot

    btn.disabled = true;
    btn.textContent = "Sending...";
    try {
      const fd = new FormData(f);
      const data = Object.fromEntries(fd.entries());
      data.needs = fd.getAll("needs").join(", ") || "Not picked";
      const res = await fetch("https://formsubmit.co/ajax/" + SETTINGS.FORM_TO, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(res.status);
      f.hidden = true;
      done.hidden = false;
      done.focus();
    } catch (_) {
      err.textContent = "That didn't go through. Check your connection and try again in a minute.";
      err.hidden = false;
      btn.disabled = false;
      btn.textContent = "Send message";
    }
  });
})();
