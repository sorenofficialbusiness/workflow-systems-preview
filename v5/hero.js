/* Workflow Systems Group v5: hero motion. Plain JS, no libraries.
   Each variant settles once on load, then moves only in answer to the cursor (variant 1 keeps one slow green dot).
   1 lines, 2 folders, 3 squares, 4 two pieces. Reduced motion: the final still picture. Paused off screen and in a hidden tab.
   Only the visible variant runs; it re-initialises on the review switch's "wf5-picks" event. */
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
      var PTS = Math.max(13, Math.min(26, Math.round((g.x1 - g.x0) / 26)));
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
    /* 2. Filed: folders slide up once; the folder under the cursor lifts its slip. */
    "2": function (root) {
      var fos = Array.prototype.slice.call(root.querySelectorAll(".fo")), undo = settle(root);
      function up(i) { fos.forEach(function (f, n) { f.classList.toggle("up", n === i); }); }
      up(-1);
      if (RM.matches) return { stop: undo };
      function mv(e) { /* the words sit on top of the folders, so look through them */
        var hit = document.elementsFromPoint(e.clientX, e.clientY).map(function (n) { return n.closest(".fo"); }).filter(Boolean)[0];
        up(hit ? fos.indexOf(hit) : -1);
      }
      function out() { up(-1); }
      root.addEventListener("pointermove", mv); root.addEventListener("pointerleave", out);
      return { stop: function () { undo(); up(-1); root.removeEventListener("pointermove", mv); root.removeEventListener("pointerleave", out); } };
    },
    /* 3. Into order: every square has a loose pose and a home in the grid; `o` (0 to 1) is how much in order it is. */
    "3": function (root) {
      var cv = root.querySelector(".hv3-field"), cx = cv.getContext("2d"), still = RM.matches;
      var sq = [], W = 0, H = 0, S = 0, t = still ? 9 : 0, P = { x: 0, y: 0, on: false };
      function smooth(a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }
      function build() {
        var r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
        W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0);
        S = W < 700 ? 30 : 46; S = W / Math.round(W / S);
        var cols = Math.round(W / S), rows = Math.max(3, Math.floor((H - 70) / S)), x0 = (W - cols * S) / 2 + S / 2, y0 = H - rows * S - 10, seed = 11;
        var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647 * 2 - 1; };
        sq = [];
        for (var c = 0; c < cols; c++) for (var w = 0; w < rows; w++) {
          var hx = x0 + c * S, hy = y0 + w * S;
          sq.push({ x: hx, y: hy, dx: rnd() * S * 0.95, dy: rnd() * S * 0.85, a: rnd() * 1.5, rest: smooth(0.12, 0.66, hx / W), o: still ? null : 0,
            g: c === cols - 6 && w === Math.floor(rows / 2) });
        }
        sq.forEach(function (q) { if (still) q.o = q.rest; else if (t > 3) q.o = q.rest; });
      }
      function draw() {
        cx.clearRect(0, 0, W, H);
        var s = S * 0.74;
        sq.forEach(function (q) {
          var k = 1 - q.o;
          cx.save(); cx.translate(q.x + q.dx * k, q.y + q.dy * k); cx.rotate(q.a * k);
          cx.fillStyle = q.g ? "#9BD67E" : "rgba(196, 222, 226, " + (0.2 + 0.5 * q.o).toFixed(3) + ")";
          cx.fillRect(-s / 2, -s / 2, s, s); cx.restore();
        });
      }
      build(); draw();
      var lp = loop(root, function (dt) {
        t += dt; var mv = t < 3, k = 1 - Math.pow(0.93, dt * 60);
        sq.forEach(function (q) {
          var front = clamp(t * 0.75 - (1 - q.x / W) * 0.9), to = q.rest * (t < 3 ? smooth(0, 0.5, front) : 1);
          if (P.on) { var a = q.x - P.x, b = q.y - P.y; to = Math.max(to, smooth(0.12, 0.75, Math.exp(-(a * a + b * b) / 32000))); }
          var d = to - q.o; if (Math.abs(d) > 0.002) { q.o += d * k; mv = true; } else q.o = to;
        });
        draw(); return mv;
      });
      function move(e) { var r = cv.getBoundingClientRect(); P.x = e.clientX - r.left; P.y = e.clientY - r.top; P.on = true; lp.kick(); }
      function out() { P.on = false; lp.kick(); }
      var ro = "ResizeObserver" in window ? new ResizeObserver(function () { var r = cv.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { build(); draw(); lp.kick(); } }) : null;
      if (ro) ro.observe(cv);
      if (still) lp.stop(); else { root.addEventListener("pointermove", move); root.addEventListener("pointerleave", out); lp.kick(); }
      return { stop: function () { lp.stop(); if (ro) ro.disconnect(); root.removeEventListener("pointermove", move); root.removeEventListener("pointerleave", out); } };
    },
    /* 4. Made to fit: the dark piece's edge is cut to one profile; `gap` is how far it stands from the light piece. */
    "4": function (root) {
      var svg = root.querySelector(".hv4-art"), pc = svg.querySelector(".piece"), sh = svg.querySelector(".shade"), you = svg.querySelector(".t-you"), sys = svg.querySelector(".t-sys");
      var still = RM.matches, gap = still ? 0 : 150, tgt = 0, wait = still ? 0 : 0.35, W, H, tall;
      // the cut: [start, end, depth] along the edge, as fractions; negative = the dark piece reaches into the light one
      var CUT = [[0.09, 0.24, -1], [0.31, 0.40, 0.62], [0.50, 0.71, -0.66], [0.79, 0.90, 0.9]];
      function edge(at, D, L) {   // points along the edge; pos runs 0..L, off is the step sideways
        var p = [[0, 0]], f = D * 0.13;
        CUT.forEach(function (c) { var a = c[0] * L, b = c[1] * L, d = c[2] * D; p.push([a, 0], [a - f, d], [b + f, d], [b, 0]); });
        p.push([L, 0]);
        return p.map(function (q) { return tall ? [q[0], at + q[1]] : [at + q[1], q[0]]; });
      }
      function round(p, r) {      // polyline with softened corners
        var s = "M" + p[0].join(" ");
        for (var i = 1; i < p.length - 1; i++) {
          var a = p[i - 1], b = p[i], c = p[i + 1], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la / 2, lc / 2);
          s += " L" + (b[0] + (a[0] - b[0]) * k / la).toFixed(1) + " " + (b[1] + (a[1] - b[1]) * k / la).toFixed(1) + " Q" + b[0].toFixed(1) + " " + b[1].toFixed(1) + " " + (b[0] + (c[0] - b[0]) * k / lc).toFixed(1) + " " + (b[1] + (c[1] - b[1]) * k / lc).toFixed(1);
        }
        return s + " L" + p[p.length - 1].join(" ");
      }
      function size() {
        var r = svg.getBoundingClientRect(); W = r.width; H = r.height; tall = W <= 960; svg.setAttribute("viewBox", "0 0 " + W + " " + H);
        var at = tall ? H * 0.74 : W * 0.66, D = tall ? 46 : Math.min(120, W * 0.075), L = tall ? W : H;
        var close = tall ? " V" + (H + 200) + " H0 Z" : " H" + (W + 200) + " V0 Z", d = round(edge(at, D, L), 12) + close;
        pc.setAttribute("d", d); sh.setAttribute("d", d);
        if (tall) { you.setAttribute("x", W - 20); you.setAttribute("y", at - 62); sys.setAttribute("x", 20); sys.setAttribute("y", at + 96); }
        else { you.setAttribute("x", at - 26); you.setAttribute("y", H * 0.455); sys.setAttribute("x", at + 34); sys.setAttribute("y", H * 0.455); }
      }
      function put() {
        var T = function (v) { return tall ? "translate(0 " + v.toFixed(2) + ")" : "translate(" + v.toFixed(2) + " 0)"; };
        pc.setAttribute("transform", T(gap + 3)); sh.setAttribute("transform", T(0)); sys.setAttribute("transform", T(gap));
      }
      size(); put();
      var lp = loop(root, function (dt) {
        if (wait > 0) { wait -= dt; return true; }
        var d = tgt - gap; gap += d * (1 - Math.pow(0.92, dt * 60)); if (Math.abs(d) < 0.05) { gap = tgt; put(); return false; } put(); return true;
      });
      function move(e) { var r = svg.getBoundingClientRect(); tgt = tall ? 0 : 34 * Math.exp(-Math.pow((e.clientX - r.left - W * 0.66) / (W * 0.16), 2)); lp.kick(); }
      function out() { tgt = 0; lp.kick(); }
      var ro = "ResizeObserver" in window ? new ResizeObserver(function () { size(); put(); }) : null;
      if (ro) ro.observe(svg);
      if (still) lp.stop(); else { root.addEventListener("pointermove", move); root.addEventListener("pointerleave", out); lp.kick(); }
      return { stop: function () { lp.stop(); if (ro) ro.disconnect(); root.removeEventListener("pointermove", move); root.removeEventListener("pointerleave", out); } };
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
  document.addEventListener("wf5-picks", function () { if (start.done) pick(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
