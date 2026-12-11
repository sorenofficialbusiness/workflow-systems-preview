/* ------------------------------------------------------------------
   SETTINGS: fill these in once, everything else is wired up.
   GA4_ID     Google Analytics 4 measurement ID, looks like "G-ABC123XYZ".
              Leave empty and no tracking code loads at all.
   FORM_TO    Where form submissions are emailed (via FormSubmit.co).
------------------------------------------------------------------- */
const SETTINGS = {
  GA4_ID: "",
  FORM_TO: "mvarley29@gmail.com",
};

/* ---------- Analytics (loads only when an ID is set) ---------- */
(function analytics() {
  if (!SETTINGS.GA4_ID) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + SETTINGS.GA4_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", SETTINGS.GA4_ID);

  // Count phone taps and email clicks as leads too.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='tel:'], a[href^='mailto:']");
    if (!a) return;
    gtag("event", a.href.startsWith("tel:") ? "click_to_call" : "click_email", { link_url: a.href });
  });
})();
function track(name, params) { if (window.gtag) window.gtag("event", name, params || {}); }

/* ---------- Shared helpers ---------- */
const STILL = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const NARROW = window.matchMedia("(max-width: 860px)");
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

// Everything that reacts to scrolling registers here and runs once per frame.
const onScroll = [];
let ticking = false;
function runScroll() {
  ticking = false;
  const vh = window.innerHeight;
  for (const fn of onScroll) fn(vh);
}
function requestScroll() { if (!ticking) { ticking = true; requestAnimationFrame(runScroll); } }
window.addEventListener("scroll", requestScroll, { passive: true });
window.addEventListener("resize", requestScroll);

/* ---------- Headlines rise word by word; blocks fade up ---------- */
(function reveal() {
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  $$("main h1, main h2").forEach((h) => {
    if (h.children.length) return;
    h.innerHTML = h.textContent.trim().split(/\s+/)
      .map((w, i) => `<span class="w"><span style="--i:${i}">${esc(w)}</span></span>`).join(" ");
  });
  const hero = $(".hero");
  requestAnimationFrame(() => requestAnimationFrame(() => hero && hero.classList.add("in")));

  const targets = $$("main h2, .rv");
  if (!("IntersectionObserver" in window)) { targets.forEach((t) => t.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
  targets.forEach((t) => io.observe(t));
})();

/* ---------- Header: rule, reading progress, dock ---------- */
(function chrome() {
  const bar = $(".bar");
  const prog = $("#progress");
  onScroll.push(() => {
    bar.classList.toggle("scrolled", window.scrollY > 8);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.setProperty("--p", max > 0 ? (window.scrollY / max).toFixed(4) : 0);
  });

  // Hide the dock while the form itself is on screen: one focus at a time.
  const dock = $(".dock");
  const start = $("#start");
  if (dock && start && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => dock.classList.toggle("hide", e.isIntersecting), { threshold: 0.15 }).observe(start);
  }
  const yr = $("#yr");
  if (yr) yr.textContent = new Date().getFullYear();
})();

/* ---------- Hero: the tangle becomes a system, then keeps flowing ---------- */
(function flow() {
  const svg = $("#flow");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const W = 600, H = 520, LINES = 9, PTS = 9, LIVE = 4;

  // Seeded random so the tangle looks the same on every visit.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const el = (name, attrs) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  const lines = [];
  for (let i = 0; i < LINES; i++) {
    const startY = 50 + (i * (H - 100)) / (LINES - 1);
    const endY = H / 2 - ((LINES - 1) * 7) / 2 + i * 7;      // tight bundle on the right
    const order = [], mess = [], push = [];
    for (let j = 0; j < PTS; j++) {
      const t = j / (PTS - 1);
      const x = 10 + t * (W - 20);
      const y = lerp(startY, endY, ease(Math.min(1, t * 1.15)));
      order.push([x, y]);
      push.push([0, 0]);
    }
    // Loose: each tool runs off on its own, a slow wander that frays apart toward the right.
    const ph = rnd() * Math.PI * 2, fq = 1.1 + rnd() * 0.9, amp = 10 + rnd() * 14;
    for (let j = 0; j < PTS; j++) {
      const t = j / (PTS - 1);
      const y = startY + (startY - H / 2) * 0.16 * t + Math.sin(ph + t * Math.PI * fq) * amp * t;
      mess.push([order[j][0], clamp(y, 12, H - 12)]);
    }
    const p = el("path", i === LIVE ? { class: "live" } : {});
    svg.appendChild(p);
    lines.push({ p, order, mess, push, u: rnd(), speed: i === LIVE ? 0.11 : 0.04 + rnd() * 0.04 });
  }
  svg.appendChild(lines[LIVE].p);   // green line on top

  const endY = lines[LIVE].order[PTS - 1][1];
  const bundleTop = lines[0].order[PTS - 1][1];
  const endLbl = el("text", { x: W - 10, y: bundleTop - 56, "text-anchor": "end", class: "end-lbl" });
  endLbl.textContent = "ONE SYSTEM";
  const ring = el("circle", { class: "ring", r: 8, cx: W - 10, cy: endY });
  const node = el("circle", { class: "node", r: 8, cx: W - 10, cy: endY });
  node.style.opacity = "0";
  node.style.transition = "opacity .5s ease";
  svg.append(endLbl, ring);

  // Name a few of the streams that come in, so the picture reads: these all land in one place.
  const SRC = { 0: "Intake", 2: "Scheduling", 6: "Payments", 8: "Email" };
  for (const k in SRC) {
    const t = el("text", { x: 10, y: lines[k].order[0][1] - 11, class: "src-lbl" });
    t.textContent = SRC[k];
    svg.appendChild(t);
    lines[k].lbl = t;
  }

  // Each arrival makes the system node pulse, and lights up the stream it came from.
  let lastPing = 0;
  function arrive(L) {
    const now = performance.now();
    if (now - lastPing > 450) {
      lastPing = now;
      ring.classList.remove("ping");
      void ring.getBBox();
      ring.classList.add("ping");
    }
    if (L.lbl) {
      L.lbl.classList.add("hit");
      clearTimeout(L.hitT);
      L.hitT = setTimeout(() => L.lbl.classList.remove("hit"), 900);
    }
  }

  // One small "job" per line travels toward the system once it's in order.
  const packets = lines.map((L, i) => {
    const c = el("circle", { class: i === LIVE ? "pk g" : "pk", r: i === LIVE ? 5 : 3.6 });
    c.style.opacity = "0";
    svg.appendChild(c);
    return c;
  });
  svg.appendChild(node);

  // Catmull-Rom spline through the points, as cubic Beziers.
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
  // Opening: each tool draws in as its own loose thread, top to bottom.
  // Then the system appears on the right and pulls every loose end in like a drawstring,
  // outer threads first, the green one last.
  function drawIntro(t) {
    lines.forEach((L, i) => {
      const k = ease(clamp((t - i * 0.03) / 0.36));
      const c = ease(clamp((t - 0.46 - (LIVE - Math.abs(i - LIVE)) * 0.03) / 0.42));
      L.p.setAttribute("d", d(L.mess.map((m, j) => [lerp(m[0], L.order[j][0], c), lerp(m[1], L.order[j][1], c)])));
      if (k < 1) {
        const len = L.p.getTotalLength();
        L.p.style.strokeDasharray = `${len} ${len + 2}`;
        L.p.style.strokeDashoffset = (len * (1 - k)).toFixed(1);
        L.drawn = false;
      } else if (!L.drawn) {
        L.p.style.strokeDasharray = ""; L.p.style.strokeDashoffset = ""; L.drawn = true;
      }
      if (L.lbl) L.lbl.classList.toggle("on", k > 0.02);
    });
    node.style.opacity = t > 0.44 ? "1" : "0";
  }

  if (STILL) { drawIntro(1); node.style.opacity = "1"; svg.classList.add("done"); return; }

  // Pointer: the lines bend away from the cursor, then spring back into order.
  const P = { x: 0, y: 0, on: false };
  svg.addEventListener("pointermove", (e) => {
    const m = svg.getScreenCTM();
    if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    P.x = pt.x; P.y = pt.y; P.on = true;
  });
  svg.addEventListener("pointerleave", () => { P.on = false; });

  function drawLive(dt) {
    const R = 90;
    lines.forEach((L, i) => {
      const pts = L.order.map((o, j) => {
        let tx = 0, ty = 0;
        if (P.on && j > 0) {
          const dx = o[0] - P.x, dy = o[1] - P.y;
          const f = Math.exp(-(dx * dx + dy * dy) / (2 * R * R));
          ty = (dy === 0 ? 1 : Math.sign(dy)) * f * 46;
          tx = Math.sign(dx) * f * 10;
        }
        const pp = L.push[j];
        pp[0] += (tx - pp[0]) * 0.12;
        pp[1] += (ty - pp[1]) * 0.12;
        return [o[0] + pp[0], o[1] + pp[1]];
      });
      L.p.setAttribute("d", d(pts));
      const nu = L.u + L.speed * dt;
      if (nu >= 1) arrive(L);
      L.u = nu % 1;
      const len = L.p.getTotalLength();
      const q = L.p.getPointAtLength(L.u * len);
      const c = packets[i];
      c.setAttribute("cx", q.x.toFixed(1));
      c.setAttribute("cy", q.y.toFixed(1));
      c.style.opacity = (Math.min(1, L.u * 8, (1 - L.u) * 40) * liveK).toFixed(2);
    });
    liveK = Math.min(1, liveK + dt / 1.2);   // jobs fade in gently once the system is in place
  }
  let liveK = 0;

  const DELAY = 450, DUR = 3400;
  let t0 = null, last = 0, phase = "intro", visible = true, raf = 0;
  drawIntro(0);
  function frame(ts) {
    raf = 0;
    if (t0 === null) { t0 = ts; last = ts; }
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    if (phase === "intro") {
      const t = clamp((ts - t0 - DELAY) / DUR);
      drawIntro(t);
      if (t >= 1) { phase = "live"; svg.classList.add("done"); arrive(lines[LIVE]); }
    } else {
      drawLive(dt);
    }
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(svg);
  }
  document.addEventListener("visibilitychange", kick);
  kick();
})();

/* ---------- Problem: the phone fills up as you scroll, then gets sorted ---------- */
(function overload() {
  const sc = $("#overload");
  if (!sc) return;
  const stage = $(".stage", sc);
  const wrap = $("#device-wrap"), dev = $("#device"), screen = $(".screen", sc);
  const pings = $$(".ping", sc);
  const stacks = {};
  $$(".stack", sc).forEach((s) => { stacks[s.dataset.g] = s; });
  const items = $$("#symptoms li");
  const clock = $("#clock"), day = $("#day"), more = $("#more"), batt = $("#batt"), pct = $("#batt-pct");
  // The day runs dawn to night, then the next morning after the system is in.
  const TIMES = ["6:40", "11:15", "4:30", "9:47", "7:00"];
  const DAYS = ["Tuesday", "Tuesday", "Tuesday", "Tuesday", "Wednesday · nothing needs you"];
  const BATT = [96, 71, 38, 9, 100];
  const MORE = [0, 0, 6, 19, 0];
  let cur = -1;

  // Position of an element inside the screen, ignoring the 3D tilt.
  const pos = (el) => { let x = 0, y = 0; for (let n = el; n && n !== screen; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; };

  // Every notification on screen flies into the stack for the system that handles it.
  function gather() {
    let i = 0;
    pings.forEach((li) => {
      if (!li.classList.contains("in")) return;
      const [x, y] = pos(li), [tx, ty] = pos(stacks[li.dataset.g]);
      li.style.transition = STILL ? "none" : `transform .8s var(--inout) ${i * 50}ms, opacity .3s ${i * 50 + 520}ms`;
      li.style.transform = `translate(${tx - x}px, ${ty - y}px) scale(.9)`;
      li.style.opacity = "0";
      i++;
    });
  }
  function release() { pings.forEach((li) => { li.style.transition = ""; li.style.transform = ""; li.style.opacity = ""; }); }

  function apply(s) {
    if (s === cur) return;
    const prev = cur;
    cur = s;
    wrap.dataset.s = s;
    if (s === 4) gather();
    else {
      release();
      pings.forEach((li) => li.classList.toggle("in", +li.dataset.s <= s));
      if (s > prev && prev >= 0 && !STILL) { dev.classList.remove("buzz"); void dev.offsetWidth; dev.classList.add("buzz"); }
    }
    items.forEach((li, i) => {
      li.classList.toggle("on", i === s);
      li.classList.toggle("past", s === 4 && i < 4);
    });
    clock.textContent = TIMES[s];
    day.textContent = DAYS[s];
    batt.style.width = BATT[s] + "%";
    pct.textContent = BATT[s] + "%";
    wrap.classList.toggle("low", BATT[s] < 20);
    showMore();
  }

  // Only whole notifications show: any that would be cut off at the bottom fold into the "+N more" count.
  const list = pings[0] && pings[0].parentElement;
  function showMore() {
    let hidden = 0;
    if (cur < 4 && list) {
      const room = list.clientHeight;
      let y = 0;
      pings.forEach((li) => {
        li.classList.remove("cut");
        if (!li.classList.contains("in")) return;
        const card = li.firstElementChild.firstElementChild || li.firstElementChild;
        const h = card.offsetHeight + parseFloat(getComputedStyle(card).marginBottom || 0);
        if (y + h > room + 1) { li.classList.add("cut"); hidden++; } else y += h;
      });
    }
    const n = cur < 4 ? MORE[cur] + hidden : 0;
    more.textContent = n ? `+${n} more notifications` : "";
    more.classList.toggle("on", n > 0);
  }
  window.addEventListener("resize", showMore);

  // One busy morning, then (once, on its own) about two seconds of the system sorting it out.
  // Nothing is tied to scroll position: it plays when the phone is on screen. Tap the phone to see it again.
  apply(1);
  let played = false, wait = 0;
  const play = () => { if (played) return; played = true; apply(4); };
  if (STILL || !("IntersectionObserver" in window)) { apply(4); played = true; }
  else {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !played) { clearTimeout(wait); wait = setTimeout(play, 900); }
      else if (!e.isIntersecting) clearTimeout(wait);
    }, { threshold: 0.55 }).observe(dev);
  }
  wrap.addEventListener("click", () => {
    if (!played) return play();
    apply(1);
    setTimeout(() => apply(4), 700);
  });
})();

/* ---------- Steps: the line fills and each step draws itself ---------- */
(function steps() {
  const list = $("#step-list");
  if (!list) return;
  const items = $$("li", list);

  onScroll.push((vh) => {
    const r = list.getBoundingClientRect();
    const vertical = NARROW.matches;
    const p = vertical
      ? clamp((vh * 0.65 - r.top) / r.height)
      : clamp((vh * 0.8 - r.top) / (vh * 0.45));
    list.style.setProperty("--p", p.toFixed(3));
    items.forEach((li) => {
      const at = vertical ? li.offsetTop / list.clientHeight : li.offsetLeft / list.clientWidth;
      li.classList.toggle("on", p > at + 0.004);
    });
  });
})();

/* ---------- Builds: pick one and watch it work ---------- */
(function builds() {
  const list = $("#build-list"), demo = $("#demo");
  if (!list || !demo) return;
  const btns = $$("button", list);
  const scenes = $$(".scene", demo);
  const DUR = 6500;
  let idx = 0, auto = false, inView = false, timer = 0, sceneTimers = [];
  demo.style.setProperty("--dur", DUR + "ms");
  list.style.setProperty("--dur", DUR + "ms");

  const later = (ms, fn) => { if (STILL) fn(); else sceneTimers.push(setTimeout(fn, ms)); };

  const SCRIPTS = {
    email(scene) {
      const box = $(".inbox", scene);
      const mails = $$(".mail", scene), grps = $$(".grp", scene);
      const rowH = mails[0].offsetHeight + 5, gH = grps[0].offsetHeight + 6;
      box.classList.remove("tagged", "grouped");
      [...mails, ...grps].forEach((n) => { n.style.transition = "none"; });
      mails.forEach((m, i) => { m.style.top = i * rowH + "px"; });
      grps.forEach((g) => { g.style.top = "0px"; });
      void box.offsetWidth;
      [...mails, ...grps].forEach((n) => { n.style.transition = ""; });
      later(900, () => box.classList.add("tagged"));
      later(1900, () => {
        box.classList.add("grouped");
        let y = 0;
        ["b", "c", "s"].forEach((g) => {
          grps.find((n) => n.dataset.g === g).style.top = y + "px";
          y += gH;
          mails.filter((m) => m.dataset.g === g).forEach((m) => { m.style.top = y + "px"; y += rowH; });
          y += 4;
        });
      });
    },
    track(scene) {
      const chips = $$(".chips span", scene), tiles = $$(".tiles span", scene);
      const set = (k) => {
        chips.forEach((c) => c.classList.toggle("on", c.dataset.k === k));
        tiles.forEach((t) => {
          t.classList.toggle("off", k !== "all" && t.dataset.k !== k);
          t.classList.toggle("hit", k !== "all" && t.dataset.k === k);
        });
      };
      set("all");
      if (STILL) return;
      ["t", "a", "v", "all"].forEach((k, i) => later(700 + i * 1300, () => set(k)));
    },
  };

  function show(i) {
    idx = i;
    sceneTimers.forEach(clearTimeout); sceneTimers = [];
    clearTimeout(timer);
    btns.forEach((b, j) => {
      const on = j === i;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on);
      b.classList.remove("auto");
    });
    if (auto) { void btns[i].offsetWidth; btns[i].classList.add("auto"); }
    const name = btns[i].dataset.scene;
    const title = $("#demo-title");
    if (title) title.textContent = $("strong", btns[i]).textContent.replace(/^./, (c) => c.toUpperCase());
    scenes.forEach((s) => {
      const on = s.dataset.scene === name;
      s.classList.toggle("on", on);
      s.classList.remove("play");
      if (on) {
        void s.offsetWidth;
        s.classList.add("play");
        if (SCRIPTS[name]) SCRIPTS[name](s);
      }
    });
    if (auto && inView) timer = setTimeout(() => show((idx + 1) % btns.length), DUR);
  }

  btns.forEach((b, i) => b.addEventListener("click", () => {
    auto = false;
    show(i);
    track("view_build", { build: b.dataset.scene });
  }));

  show(0);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      const was = inView;
      inView = e.isIntersecting;
      if (inView && !was) show(idx);
      if (!inView) { clearTimeout(timer); sceneTimers.forEach(clearTimeout); }
    }, { threshold: 0.35 }).observe(demo);
  }
})();

/* ---------- About: the ring turns as you pass ---------- */
/* ---------- Lead form ---------- */
(function form() {
  const f = $("#lead-form");
  if (!f) return;
  const err = $("#form-error");
  const done = $("#form-done");
  const btn = f.querySelector("button[type=submit]");
  const flow = $("#form-flow");
  const nodes = flow ? $$("span", flow) : [];
  const msg = $("#f-msg");
  const needs = $("#f-needs");
  let started = false;

  // A fieldset counts once something in it is tapped; "Your week" also counts a typed note.
  function filled(el) {
    if (!el) return false;
    if (el.tagName === "FIELDSET") return !!el.querySelector("input:checked") || (el === needs && !!msg.value.trim());
    if (el.type === "email") return /^\S+@\S+\.\S+$/.test(el.value.trim());
    return !!el.value.trim();
  }
  function progress() {
    // Clear red marks the moment a missing answer is filled in.
    $$('[aria-invalid="true"]', f).forEach((el) => { if (filled(el)) el.setAttribute("aria-invalid", "false"); });
    if (!f.querySelector('[aria-invalid="true"]')) err.hidden = true;
    let ok = 0;
    nodes.forEach((n) => {
      const good = filled(document.getElementById(n.dataset.for));
      n.classList.toggle("ok", good);
      if (good) ok++;
    });
    if (flow) {
      flow.style.setProperty("--p", (Math.max(0, ok - 1) / 3).toFixed(3));
      flow.classList.toggle("all", ok === nodes.length);
    }
  }
  f.addEventListener("input", () => {
    if (!started) { started = true; track("form_start"); }
    progress();
  });
  f.addEventListener("change", progress);

  // "Next" on the phone keyboard jumps to the next box instead of submitting early.
  f.addEventListener("keydown", (e) => {
    const t = e.target;
    if (e.key !== "Enter" || t.tagName !== "INPUT" || t.type === "radio" || t.type === "checkbox") return;
    e.preventDefault();
    const order = ["f-name", "f-email", "f-phone"];
    const i = order.indexOf(t.id);
    const next = i >= 0 && i < order.length - 1 ? $("#" + order[i + 1]) : $("#f-trade input");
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
      const NAMES = { "f-name": "your name", "f-email": "an email we can reply to", "f-needs": "what's eating your week (tap one or add a line)" };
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
      track("generate_lead", { form: "start", trade: data.trade || "unspecified" });
    } catch (_) {
      err.textContent = "That didn't go through. Check your connection and try again in a minute.";
      err.hidden = false;
      btn.disabled = false;
      btn.textContent = "Send it over";
    }
  });
})();

requestScroll();
