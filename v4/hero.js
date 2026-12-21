/* Workflow Systems Group v4: hero motion for the four variants. Plain JS, no libraries.
   Rules (Jude): draw in or settle once on load, then move only in answer to the cursor
   (variant 1 keeps one slow green dot on the system line). 1 lines, 2 app window tilt, 3 day dial, 4 type depth. Reduced motion: the final still picture.
   Paused when the hero is off screen or the tab is hidden. A finger drag acts like the cursor (touch-action: pan-y).
   Only the visible variant runs; it re-initialises on the review switch's "wf4-picks" event. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var RM = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var clamp = function (v, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function el(name, attrs) { var n = document.createElementNS(NS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }

  // Catmull-Rom spline through the points, as cubic Beziers (v1's curve).
  function pathD(pts) {
    var s = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      s += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) +
        " " + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) +
        " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
    }
    return s;
  }

  /* A frame loop that pauses off screen and in a hidden tab. step(dt) returns true while it needs more frames. */
  function loop(root, step) {
    var raf = 0, last = 0, visible = true, alive = true, io = null;
    function frame(ts) {
      raf = 0;
      var dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
      last = ts;
      if (step(dt) && alive && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && alive && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; } kick(); });
      io.observe(root);
    }
    function onVis() { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; } kick(); }
    document.addEventListener("visibilitychange", onVis);
    return {
      kick: kick,
      stop: function () { alive = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (io) io.disconnect(); document.removeEventListener("visibilitychange", onVis); }
    };
  }

  /* The nine lines: loose threads that draw in, then get pulled into one system (v1's picture, any size).
     opts: geom(W, H, root) -> { x0, x1, startY(i), endY(i), mergeT, loose, lblX, endX, endY, node }
           bend (lines move away from the cursor), dot (one slow green dot on the system line), meet (CSS light at the join) */
  function lineArt(root, svg, opts) {
    var N = 9, LIVE = 4, SRC = { 0: "Intake", 2: "Scheduling", 6: "Payments", 8: "Email" };
    var still = RM.matches, lines = [], W = 0, H = 0, dot = null, endLbl = null, node = null;
    var P = { x: 0, y: 0, on: false };
    var phase = still ? "done" : "intro", tIntro = 0, DELAY = 0.3, DUR = 2.5, dotU = still ? 0.62 : 0.15, dotK = 0;
    var listeners = [];
    svg.classList.remove("done");

    function build() {
      var r = svg.getBoundingClientRect();
      W = Math.max(160, Math.round(r.width)); H = Math.max(120, Math.round(r.height));
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var g = opts.geom(W, H, root), seed = 7;
      var rnd = function () { return (seed = (seed * 16807) % 2147483647) / 2147483647; };
      var PTS = Math.max(9, Math.min(17, Math.round((g.x1 - g.x0) / 70)));
      lines = [];
      for (var i = 0; i < N; i++) {
        var sY = g.startY(i), eY = g.endY(i), order = [], mess = [], push = [];
        var ph = rnd() * Math.PI * 2, fq = 1.1 + rnd() * 0.9, amp = (0.025 + rnd() * 0.03) * H;
        var ph2 = rnd() * Math.PI * 2, wob = (rnd() - 0.5) * 2;
        for (var j = 0; j < PTS; j++) {
          var t = j / (PTS - 1), x = g.x0 + t * (g.x1 - g.x0);
          var k = ease(Math.min(1, t / g.mergeT));
          var y = lerp(sY, eY, k) + (g.loose ? Math.sin(ph2 + t * Math.PI * 2.2) * g.loose * wob * (1 - k) : 0);
          order.push([x, y]);
          push.push([0, 0]);
          var my = sY + (sY - H / 2) * 0.16 * t + Math.sin(ph + t * Math.PI * fq) * amp * t;
          mess.push([x, clamp(my, 10, H - 10)]);
        }
        var p = el("path", i === LIVE ? { "class": "live" } : {});
        svg.appendChild(p);
        lines.push({ p: p, order: order, mess: mess, push: push });
      }
      svg.appendChild(lines[LIVE].p); // the system line on top
      for (var key in SRC) {
        var L = lines[key], tx = el("text", { "class": "lbl", x: g.lblX, y: (L.order[0][1] - 11).toFixed(1) });
        tx.textContent = SRC[key];
        svg.appendChild(tx);
        L.lbl = tx;
      }
      endLbl = el("text", { "class": "end", x: g.endX, y: g.endLblY, "text-anchor": "end" });
      endLbl.textContent = "One system";
      svg.appendChild(endLbl);
      if (g.node) {
        var ly = lines[LIVE].order[PTS - 1];
        if (opts.dot) svg.appendChild(el("circle", { "class": "halo", cx: ly[0], cy: ly[1], r: 15 }));
        node = el("circle", { "class": "node", cx: ly[0], cy: ly[1], r: 6.5 });
        svg.appendChild(node);
      }
      if (opts.dot) { dot = el("circle", { "class": "dot", r: 5, opacity: 0 }); svg.appendChild(dot); }
      if (opts.meet) {
        var rr = root.getBoundingClientRect(), sr = svg.getBoundingClientRect();
        var mx = sr.left - rr.left + g.x0 + g.mergeT * (g.x1 - g.x0), my2 = sr.top - rr.top + lines[LIVE].order[PTS - 1][1];
        root.style.setProperty("--meet-x", Math.round(mx) + "px");
        root.style.setProperty("--meet-y", Math.round(my2) + "px");
      }
      if (phase === "intro") drawIntro(clamp((tIntro - DELAY) / DUR)); else finish();
    }

    // Opening: each thread draws in loose, top to bottom, then the system pulls them in, outer threads first.
    function drawIntro(t) {
      lines.forEach(function (L, i) {
        var k = ease(clamp((t - i * 0.03) / 0.36));
        var c = ease(clamp((t - 0.46 - (LIVE - Math.abs(i - LIVE)) * 0.03) / 0.42));
        L.p.setAttribute("d", pathD(L.mess.map(function (m, j) { return [lerp(m[0], L.order[j][0], c), lerp(m[1], L.order[j][1], c)]; })));
        if (k < 1) {
          var len = L.p.getTotalLength();
          L.p.style.strokeDasharray = len + " " + (len + 2);
          L.p.style.strokeDashoffset = (len * (1 - k)).toFixed(1);
          L.drawn = false;
        } else if (!L.drawn) { L.p.style.strokeDasharray = ""; L.p.style.strokeDashoffset = ""; L.drawn = true; }
        if (L.lbl) L.lbl.classList.toggle("on", k > 0.02);
      });
    }
    function finish() {
      lines.forEach(function (L) {
        L.p.style.strokeDasharray = ""; L.p.style.strokeDashoffset = ""; L.drawn = true;
        L.push.forEach(function (p) { p[0] = 0; p[1] = 0; });
        L.p.setAttribute("d", pathD(L.order));
        if (L.lbl) L.lbl.classList.add("on");
      });
      svg.classList.add("done");
      if (dot) { dotK = still ? 1 : dotK; placeDot(); }
    }
    function placeDot() {
      var p = lines[LIVE].p, len = p.getTotalLength(), q = p.getPointAtLength(dotU * len);
      dot.setAttribute("cx", q.x.toFixed(1)); dot.setAttribute("cy", q.y.toFixed(1));
      dot.setAttribute("opacity", (Math.min(1, dotU * 10, (1 - dotU) * 30) * dotK).toFixed(2));
    }

    // After the draw-in: bend away from the cursor, spring back. Returns true while anything still moves.
    function drawLive(dt) {
      var R = Math.max(80, Math.min(130, H * 0.2)), moving = false, k = 1 - Math.pow(0.88, dt * 60);
      lines.forEach(function (L) {
        var pts = L.order.map(function (o, j) {
          var tx = 0, ty = 0;
          if (opts.bend && P.on && j > 0) {
            var dx = o[0] - P.x, dy = o[1] - P.y, f = Math.exp(-(dx * dx + dy * dy) / (2 * R * R));
            ty = (dy === 0 ? 1 : Math.sign(dy)) * f * 46;
            tx = Math.sign(dx) * f * 10;
          }
          var pp = L.push[j];
          pp[0] += (tx - pp[0]) * k; pp[1] += (ty - pp[1]) * k;
          if (Math.abs(tx - pp[0]) > 0.05 || Math.abs(ty - pp[1]) > 0.05) moving = true;
          return [o[0] + pp[0], o[1] + pp[1]];
        });
        L.p.setAttribute("d", pathD(pts));
      });
      if (dot) {
        dotU = (dotU + 0.055 * dt) % 1;       // one slow trip along the system line, about 18 s
        dotK = Math.min(1, dotK + dt / 1.5);
        placeDot();
        return true;
      }
      if (!moving && !P.on) {            // settled: snap exactly back to the ordered picture
        lines.forEach(function (L) { L.push.forEach(function (q) { q[0] = 0; q[1] = 0; }); L.p.setAttribute("d", pathD(L.order)); });
      }
      return moving || P.on;
    }

    var lp = loop(root, function (dt) {
      if (phase === "intro") {
        tIntro += dt;
        var t = clamp((tIntro - DELAY) / DUR);
        drawIntro(t);
        if (t >= 1) { phase = "live"; finish(); }
        return true;
      }
      return drawLive(dt);
    });

    function on(target, type, fn, o) { target.addEventListener(type, fn, o); listeners.push([target, type, fn, o]); }
    if (!still && opts.bend) {
      on(root, "pointermove", function (e) {
        var r = svg.getBoundingClientRect();
        P.x = e.clientX - r.left; P.y = e.clientY - r.top; P.on = true;
        if (phase !== "intro") lp.kick();
      });
      on(root, "pointerleave", function () { P.on = false; lp.kick(); });
      on(root, "pointercancel", function () { P.on = false; lp.kick(); });
    }
    var ro = null, rT = 0;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(function () {
        clearTimeout(rT);
        rT = setTimeout(function () {
          var r = svg.getBoundingClientRect();
          if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { build(); lp.kick(); }
        }, 120);
      });
      ro.observe(svg);
    }
    build();
    if (still) { phase = "done"; finish(); lp.stop(); } else lp.kick();
    return {
      kick: lp.kick,
      stop: function () {
        lp.stop(); if (ro) ro.disconnect(); clearTimeout(rT);
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      }
    };
  }

  /* Settle once: add .is-in two frames after start so the CSS transition runs (at once with reduced motion). */
  function settle(root) {
    root.classList.remove("is-in");
    if (RM.matches) { root.classList.add("is-in"); return function () {}; }
    var r1 = 0, r2 = 0;
    r1 = requestAnimationFrame(function () { r2 = requestAnimationFrame(function () { root.classList.add("is-in"); }); });
    return function () { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }

  /* Follow the cursor gently: the pointer over `area` gives a target, a spring eases toward it, apply(cur) draws.
     target(e, rect) -> object of numbers; rest() -> the resting object. Leaving the area eases back to rest. */
  function follow(area, target, rest, apply, ease) {
    var cur = rest(), tgt = rest(), listeners = [], k0 = ease || 0.9;
    var lp = loop(area, function (dt) {
      var k = 1 - Math.pow(k0, dt * 60), moving = false;
      for (var key in tgt) {
        var d = tgt[key] - cur[key];
        if (key === "ang") d = ((d % 360) + 540) % 360 - 180;   // shortest way round
        cur[key] += d * k;
        if (Math.abs(d) > 0.01) moving = true;
      }
      if (!moving) for (var q in tgt) cur[q] = tgt[q];
      apply(cur, tgt);
      return moving;
    });
    function on(t, ty, fn) { t.addEventListener(ty, fn); listeners.push([t, ty, fn]); }
    on(area, "pointermove", function (e) { var t = target(e, area.getBoundingClientRect(), cur); if (t) { tgt = t; lp.kick(); } });
    function back() { tgt = rest(); lp.kick(); }
    on(area, "pointerleave", back);
    on(area, "pointercancel", back);
    apply(cur, tgt);
    return { kick: lp.kick, stop: function () { lp.stop(); listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2]); }); } };
  }
  function norm(e, r) { return { x: clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), y: clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) }; }

  var INIT = {
    /* 1. Wide lines: the lines end at the column's right edge (the header's Contact button), bend, one slow green dot. */
    "1": function (root) {
      var svg = root.querySelector(".hv-art");
      return lineArt(root, svg, {
        bend: true, dot: true, meet: true,
        geom: function (W, H) {
          var narrow = W < 560, x1 = W - 16, mid = H / 2;
          var spread = H - (narrow ? 70 : 120);
          return {
            x0: 2, x1: x1, mergeT: 0.82, loose: 0,
            startY: function (i) { return mid - spread / 2 + (i * spread) / 8; },
            endY: function (i) { return mid - 28 + i * 7; },
            lblX: 2, endX: W, endLblY: mid - 52, node: true
          };
        }
      });
    },
    /* 2. Today, in one system: the window settles up once, then tilts a few degrees toward the cursor;
          the "paid" notice sits nearer, so it shifts a little more. */
    "2": function (root) {
      var win = root.querySelector(".hv2-win"), note = root.querySelector(".hv2-note");
      var undo = settle(root);
      if (RM.matches) return { stop: undo };
      var f = follow(root, function (e, r) { return norm(e, r); }, function () { return { x: 0, y: 0 }; }, function (c) {
        win.style.setProperty("--rx", (-c.y * 2.2).toFixed(2) + "deg");
        win.style.setProperty("--ry", (c.x * 3.2).toFixed(2) + "deg");
        note.style.setProperty("--nx", (c.x * 16).toFixed(1) + "px");
        note.style.setProperty("--ny", (c.y * 10).toFixed(1) + "px");
      });
      return { stop: function () { undo(); f.stop(); } };
    },
    /* 3. The working day: the ring settles once; then the green dot glides round the ring toward the cursor
          and the event nearest to it lights up. Leaving: back to the top. */
    "3": function (root) {
      var svg = root.querySelector(".hv3-dial"), now = root.querySelector(".hv3-now");
      var evs = Array.prototype.slice.call(root.querySelectorAll(".hv3-evs .ev")).map(function (g) { return { g: g, a: parseFloat(g.getAttribute("data-a")) }; });
      var R = 330, undo = settle(root);
      function place(c) {
        var a = c.ang * Math.PI / 180;
        now.setAttribute("cx", (R * Math.sin(a)).toFixed(1));
        now.setAttribute("cy", (-R * Math.cos(a)).toFixed(1));
        var A = ((c.ang % 360) + 360) % 360;
        evs.forEach(function (ev) { var d = Math.abs(((ev.a - A) % 360 + 540) % 360 - 180); ev.g.classList.toggle("on", d < 16); });
      }
      if (RM.matches) { place({ ang: 0 }); return { stop: undo }; }
      var f = follow(root.querySelector(".hv3-in"), function (e, r, cur) {
        var sr = svg.getBoundingClientRect(), cx = sr.left + sr.width / 2, cy = sr.top + sr.height / 2;
        var dx = e.clientX - cx, dy = e.clientY - cy;
        if (dx * dx + dy * dy < 70 * 70) return null;        // over the middle of the words: hold still
        var t = Math.atan2(dx, -dy) * 180 / Math.PI;
        return { ang: cur.ang + (((t - cur.ang) % 360) + 540) % 360 - 180 };
      }, function () { return { ang: 0 }; }, place, 0.93);
      return { stop: function () { undo(); f.stop(); } };
    },
    /* 4. Scale: the three lines settle in once, smallest first; then they shift with the cursor by depth
          (the biggest line is nearest, so it moves most). */
    "4": function (root) {
      var lns = Array.prototype.slice.call(root.querySelectorAll(".ln")), depth = [3, 6, 10];
      var undo = settle(root);
      if (RM.matches) return { stop: undo };
      var f = follow(root, function (e, r) { return norm(e, r); }, function () { return { x: 0, y: 0 }; }, function (c) {
        lns.forEach(function (l, i) {
          l.style.setProperty("--px", (c.x * depth[i]).toFixed(1) + "px");
          l.style.setProperty("--py", (c.y * depth[i] * 0.45).toFixed(1) + "px");
        });
      });
      return { stop: function () { undo(); f.stop(); } };
    }
  };

  var current = null;
  function pick() {
    var root = document.querySelector('.hero [data-pick="hero"]:not([hidden])');
    if (current && current.root === root) return;
    if (current) { try { current.ctl.stop(); } catch (e) {} current = null; }
    if (!root) return;
    var fn = INIT[root.getAttribute("data-val")];
    if (fn) current = { root: root, ctl: fn(root) };
  }
  // Wait for the fonts so label positions and the measured sizes are final, but never longer than a moment.
  function start() {
    var go = function () { if (!start.done) { start.done = true; pick(); } };
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 400); } else go();
  }
  document.addEventListener("wf4-picks", function () { if (start.done) pick(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
