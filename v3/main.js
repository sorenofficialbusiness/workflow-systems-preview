/* Workflow Systems Group, v3. Plain JS, no scroll listeners. */
const SETTINGS = {
  FORM_TO: "mvarley29@gmail.com",   // unchanged from v1/v2 (the partner's setting)
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const STILL = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

(function year() { const y = $("#yr"); if (y) y.textContent = new Date().getFullYear(); })();

/* ---------- Hero: loose threads draw in once and pull into one system, then stay still ---------- */
(function flow() {
  const svg = $("#flow");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const W = 600, H = 520, LINES = 9, PTS = 9, LIVE = 4;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const el = (name, attrs) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  const lines = [];
  for (let i = 0; i < LINES; i++) {
    const startY = 50 + (i * (H - 100)) / (LINES - 1);
    const endY = H / 2 - ((LINES - 1) * 7) / 2 + i * 7;
    const order = [], mess = [];
    for (let j = 0; j < PTS; j++) {
      const t = j / (PTS - 1);
      order.push([10 + t * (W - 20), lerp(startY, endY, ease(Math.min(1, t * 1.15)))]);
    }
    const ph = rnd() * Math.PI * 2, fq = 1.1 + rnd() * 0.9, amp = 10 + rnd() * 14;
    for (let j = 0; j < PTS; j++) {
      const t = j / (PTS - 1);
      const y = startY + (startY - H / 2) * 0.16 * t + Math.sin(ph + t * Math.PI * fq) * amp * t;
      mess.push([order[j][0], clamp(y, 12, H - 12)]);
    }
    const p = el("path", i === LIVE ? { class: "live" } : {});
    svg.appendChild(p);
    lines.push({ p, order, mess });
  }
  svg.appendChild(lines[LIVE].p);

  const endY = lines[LIVE].order[PTS - 1][1];
  const bundleTop = lines[0].order[PTS - 1][1];
  const endLbl = el("text", { x: W - 10, y: bundleTop - 40, "text-anchor": "end", class: "end-lbl" });
  endLbl.textContent = "One system";
  const node = el("circle", { class: "node", r: 8, cx: W - 10, cy: endY });
  node.style.opacity = "0";
  node.style.transition = "opacity .5s ease";
  svg.appendChild(endLbl);
  const SRC = { 0: "Intake", 2: "Scheduling", 6: "Payments", 8: "Email" };
  for (const k in SRC) {
    const t = el("text", { x: 10, y: lines[k].order[0][1] - 12, class: "src-lbl" });
    t.textContent = SRC[k];
    svg.appendChild(t);
    lines[k].lbl = t;
  }
  svg.appendChild(node);

  function d(pts) {
    let s = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      s += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return s;
  }
  function draw(t) {
    lines.forEach((L, i) => {
      const k = ease(clamp((t - i * 0.03) / 0.36));
      const c = ease(clamp((t - 0.46 - (LIVE - Math.abs(i - LIVE)) * 0.03) / 0.42));
      L.p.setAttribute("d", d(L.mess.map((m, j) => [lerp(m[0], L.order[j][0], c), lerp(m[1], L.order[j][1], c)])));
      if (k < 1) {
        const len = L.p.getTotalLength();
        L.p.style.strokeDasharray = `${len} ${len + 2}`;
        L.p.style.strokeDashoffset = (len * (1 - k)).toFixed(1);
      } else { L.p.style.strokeDasharray = ""; L.p.style.strokeDashoffset = ""; }
      if (L.lbl) L.lbl.classList.toggle("on", k > 0.02);
    });
    node.style.opacity = t > 0.44 ? "1" : "0";
    if (t >= 1) svg.classList.add("done");
  }
  if (STILL) { draw(1); return; }
  const DELAY = 350, DUR = 3000;
  let t0 = null;
  draw(0);
  function frame(ts) {
    if (t0 === null) t0 = ts;
    const t = clamp((ts - t0 - DELAY) / DUR);
    draw(t);
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ---------- Two-state pictures (problem A and B, services I2): change only on tap ---------- */
function twoState(box, target) {
  const set = (v) => {
    target.dataset.state = v;
    $$(".seg button", box).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === v)));
    const dev = $("#pa-device", box);
    if (dev) dev.setAttribute("aria-label", v === "before" ? "Show the phone with a system" : "Show the phone without a system");
  };
  $$(".seg button", box).forEach((b) => b.addEventListener("click", () => set(b.dataset.set)));
  return set;
}
(function problem() {
  const pa = $(".pa"), phone = $("#pa-phone");
  if (pa && phone) {
    const set = twoState(pa, phone);
    $("#pa-device").addEventListener("click", () => set(phone.dataset.state === "before" ? "after" : "before"));
  }
  const pb = $(".pb"), stage = $("#pb-stage");
  if (pb && stage) {
    const setB = twoState(pb, stage);
    stage.addEventListener("click", () => setB(stage.dataset.state === "before" ? "after" : "before"));
  }
  $$(".i2-row").forEach((row) => twoState(row, row));
})();

/* ---------- Example scenes ---------- */
const EXAMPLES = {
  flow: {
    title: "Custom workflow and automation systems",
    desc: "Automated workflows, custom databases, and connections to tools like Google Sheets, CRMs and scheduling systems, built around how your business runs.",
    caps: [
      "Type a new customer’s details once.",
      "They appear in your spreadsheet.",
      "The date lands on your calendar.",
      "The invoice fills itself in. Nothing was typed twice.",
    ],
  },
  book: {
    title: "Event and booking management",
    desc: "Intake, scheduling and payment tracking for event and booking businesses, from first contact through payment collection.",
    caps: [
      "A new inquiry comes in. One card holds the whole booking.",
      "You hold the date, and the card moves along.",
      "The deposit is paid. The card shows it.",
      "Paid in full. You can see where every booking stands.",
    ],
  },
  proc: {
    title: "Business process optimization and support",
    desc: "We cut the inefficiencies and manual work out of how you run today, then keep your system running with monthly support plans.",
    caps: [
      "Booking one client by hand takes nine steps.",
      "Six of them are copying, checking and retyping. A system can do those.",
      "Three steps are left, and they are the ones that need you.",
      "A monthly support plan keeps the system running as your business changes.",
    ],
  },
};
function makeScene(key) {
  const tpl = document.getElementById("tpl-" + key);
  return tpl.content.firstElementChild.cloneNode(true);
}
function setStep(scene, n, animate) {
  scene.dataset.step = n;
  $$("[data-at]", scene).forEach((e) => {
    const at = +e.dataset.at;
    e.classList.toggle("on", n >= at);
    e.classList.toggle("cur", n === at);
  });
  $$("[data-only]", scene).forEach((e) => e.classList.toggle("on", e.dataset.only.split(" ").includes(String(n))));
  scene.style.setProperty("--i", n - 1);
  const fill = $(".sb-fill", scene);
  if (fill) fill.style.setProperty("--p", (n - 1) / 3);
  scene.classList.remove("typing");
  if (animate && n === 1 && !STILL && scene.classList.contains("sc-flow")) { void scene.offsetWidth; scene.classList.add("typing"); }
}
function renderDots(box, count, cur) {
  box.innerHTML = Array.from({ length: count }, (_, i) => `<i class="${i === cur ? "on" : ""}"></i>`).join("");
}

/* ---------- Full-screen example: one focus, Next/Back, Esc closes and returns focus ---------- */
(function fullscreen() {
  const ex = $("#ex");
  if (!ex) return;
  const stage = $("#ex-stage"), cap = $("#ex-cap"), title = $("#ex-title"), dots = $("#ex-dots");
  const back = $("#ex-back"), next = $("#ex-next"), close = $("#ex-close");
  const outside = [$(".bar"), $("main"), $(".foot")];
  let key = null, step = 1, scene = null, opener = null;

  function show(animate) {
    const E = EXAMPLES[key];
    setStep(scene, step, animate);
    cap.textContent = E.caps[step - 1];
    renderDots(dots, E.caps.length, step - 1);
    back.disabled = step === 1;
    next.textContent = step === E.caps.length ? "Done" : "Next";
  }
  function open(k, from) {
    key = k; step = 1; opener = from;
    title.textContent = EXAMPLES[k].title;
    stage.innerHTML = "";
    scene = makeScene(k);
    stage.appendChild(scene);
    ex.hidden = false;
    document.body.classList.add("ex-open");
    outside.forEach((n) => n && n.setAttribute("inert", ""));
    const pill = $(".rv-pill"); if (pill) pill.setAttribute("inert", "");
    show(true);
    next.focus();
  }
  function shut() {
    ex.hidden = true;
    document.body.classList.remove("ex-open");
    outside.forEach((n) => n && n.removeAttribute("inert"));
    const pill = $(".rv-pill"); if (pill) pill.removeAttribute("inert");
    stage.innerHTML = "";
    if (opener) opener.focus();
  }
  next.addEventListener("click", () => {
    if (step === EXAMPLES[key].caps.length) { shut(); return; }
    step++; show(true);
  });
  back.addEventListener("click", () => { if (step > 1) { step--; show(true); if (step === 1) next.focus(); } });
  close.addEventListener("click", shut);
  ex.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); shut(); return; }
    if (e.key === "ArrowRight" && step < EXAMPLES[key].caps.length) { step++; show(true); }
    if (e.key === "ArrowLeft" && step > 1) { step--; show(true); }
    if (e.key === "Tab") {
      const f = [close, back, next].filter((b) => !b.disabled);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  $$("[data-example]").forEach((b) => b.addEventListener("click", () => open(b.dataset.example, b)));
})();

/* ---------- I3: one stage, Next steps through each example, then the next service ---------- */
(function stage3() {
  const root = $("#i3");
  if (!root) return;
  const order = ["flow", "book", "proc"];
  const vis = $("#i3-vis"), cap = $("#i3-cap"), dots = $("#i3-dots");
  const back = $("#i3-back"), next = $("#i3-next");
  let s = 0, step = 1, scene = null, sceneKey = null;
  function show(animate) {
    const key = order[s], E = EXAMPLES[key];
    if (sceneKey !== key) { vis.innerHTML = ""; scene = makeScene(key); vis.appendChild(scene); sceneKey = key; }
    $("#i3-count").textContent = `Service ${s + 1} of 3`;
    $("#i3-title").textContent = E.title;
    $("#i3-desc").textContent = E.desc;
    setStep(scene, step, animate);
    cap.textContent = E.caps[step - 1];
    renderDots(dots, E.caps.length, step - 1);
    back.disabled = s === 0 && step === 1;
    const last = step === E.caps.length;
    next.textContent = last ? (s === 2 ? "Start again" : "Next service") : "Next";
  }
  next.addEventListener("click", () => {
    const n = EXAMPLES[order[s]].caps.length;
    if (step < n) step++;
    else { s = (s + 1) % 3; step = 1; }
    show(true);
  });
  back.addEventListener("click", () => {
    if (step > 1) step--;
    else if (s > 0) { s--; step = EXAMPLES[order[s]].caps.length; }
    show(true);
    if (back.disabled) next.focus();
  });
  show(false);
})();

/* ---------- Questions 1: one open at a time (tabs) ---------- */
(function questions() {
  const list = $(".q1-list");
  if (!list) return;
  const tabs = $$("[role=tab]", list);
  function select(t, focus) {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute("aria-selected", String(on));
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) t.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      const k = e.key;
      if (k === "ArrowDown" || k === "ArrowRight") { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); }
      if (k === "ArrowUp" || k === "ArrowLeft") { e.preventDefault(); select(tabs[(i - 1 + tabs.length) % tabs.length], true); }
      if (k === "Home") { e.preventDefault(); select(tabs[0], true); }
      if (k === "End") { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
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
