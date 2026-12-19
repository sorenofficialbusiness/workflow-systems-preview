/* Workflow Systems Group, v2. Plain JS. */
const SETTINGS = {
  FORM_TO: "mvarley29@gmail.com",   // unchanged from the current build (placeholder destination)
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const STILL = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Header: menu and current-section highlight ---------- */
(function header() {
  const btn = $("#menu-btn"), menu = $("#menu");
  const close = () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { close(); btn.focus(); } });
  window.addEventListener("resize", () => { if (window.innerWidth > 860) close(); });

  const links = $$("[data-spy]");
  const ids = links.map((l) => l.dataset.spy);
  function spy() {
    const y = window.scrollY + 120;
    let cur = "";
    ids.forEach((id) => { const el = document.getElementById(id); if (el && !el.hidden && el.offsetTop <= y) cur = id; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = "contact";
    links.forEach((l) => l.setAttribute("aria-current", l.dataset.spy === cur ? "true" : "false"));
  }
  window.addEventListener("scroll", spy, { passive: true });
  window.addEventListener("resize", spy);
  document.addEventListener("wf2-picks", spy);
  spy();
  const yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();
})();

/* ---------- "What we do": tap to sort the phone ---------- */
(function sort() {
  const box = $("#sort");
  if (!box) return;
  const btn = $(".sort-btn", box);
  btn.addEventListener("click", () => {
    const after = box.dataset.state !== "after";
    box.dataset.state = after ? "after" : "before";
    btn.setAttribute("aria-pressed", String(after));
  });
})();

/* ---------- Services: tabs, and the step-by-step demos ---------- */
(function services() {
  const tabs = $$(".svc-tab");
  if (!tabs.length) return;
  const demos = new Map();
  let timer = null;

  $$(".panel").forEach((panel) => {
    const d = { panel, pills: $$(".pill", panel), steps: $$(".step", panel), i: 0 };
    demos.set(panel.dataset.svc, d);
    d.pills.forEach((p, i) => p.addEventListener("click", () => { stop(); d.pending = false; go(d, i); }));
    $(".replay", panel).addEventListener("click", () => { stop(); d.pending = false; go(d, 0); play(d); });
  });

  function go(d, i) {
    d.i = i;
    d.steps.forEach((s, j) => {
      const on = j === i;
      s.classList.remove("on");
      if (on) { void s.offsetWidth; s.classList.add("on"); }
    });
    d.pills.forEach((p, j) => { p.classList.toggle("on", j === i); p.setAttribute("aria-pressed", String(j === i)); });
  }
  function stop() { clearTimeout(timer); timer = null; }
  function play(d) {
    stop();
    if (STILL) return;
    const next = () => {
      if (d.i >= d.steps.length - 1) return;
      timer = setTimeout(() => { go(d, d.i + 1); next(); }, d.i === 0 ? 4200 : 4200);
    };
    next();
  }
  function select(svc, focus) {
    stop();
    tabs.forEach((t) => {
      const on = t.dataset.svc === svc;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    demos.forEach((d, k) => { d.panel.hidden = k !== svc; });
    const d = demos.get(svc);
    d.pending = true;
    go(d, 0);
    if (io) { io.unobserve(d.stage); io.observe(d.stage); }
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t.dataset.svc, false));
    t.addEventListener("keydown", (e) => {
      const k = e.key;
      if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"].includes(k)) return;
      e.preventDefault();
      const n = k === "Home" ? 0 : k === "End" ? tabs.length - 1 : (i + (k === "ArrowDown" || k === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      select(tabs[n].dataset.svc, true);
    });
  });

  // A demo starts playing when it is on screen (and again after each tab change).
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const d = [...demos.values()].find((x) => x.stage === e.target);
      if (d && d.pending && !d.panel.hidden) { d.pending = false; go(d, 0); play(d); }
    });
  }, { threshold: 0.6 }) : null;
  demos.forEach((d) => { d.stage = $(".stage", d.panel); d.pending = true; if (io) io.observe(d.stage); });
  go(demos.get("flow"), 0);
})();

/* ---------- Contact form (same FormSubmit setup as the current build) ---------- */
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
