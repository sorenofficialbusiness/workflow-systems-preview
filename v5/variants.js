/* Review switch for v5: lets Jude pick between design options (hero, problem). Services is one design (Jude, 21 Dec).
   Query string wins, then localStorage ("wf5-picks"), then the recommended default. ?panel=off hides the pill.
   TO REMOVE after the picks: see REDESIGN-V4.md (hard-code the picks, delete the other [data-pick] blocks,
   this file, its <script> tag and the .rv-* CSS). */
(function () {
  var KEY = "wf5-picks", REV = 2; // bump REV when option letters change meaning, and list the section in RELETTERED
  var RELETTERED = { problem: true }; // a pick saved under another REV is ignored for these sections
  var SECTIONS = [
    { key: "hero", title: "Landing section (hero)", def: "1", opts: [
      ["1", "Wide lines", "Navy with a drafting grid. Loose lines pull into one system and bend away from the cursor. Text and lines sit in the header's column."],
      ["2", "Filed", "Dusty blue with a set of office folders. The same booking sits in all four, so everything is in one place. The folder under your cursor lifts its slip."],
      ["3", "Into order", "Deep teal. Loose squares on the left settle into a clean grid on the right. Your cursor straightens what it passes."],
      ["4", "Made to fit", "Soft sage and dark green. Two pieces cut for each other: your business and your system. They slide together, and ease apart a little under your cursor."]
    ] },
    { key: "problem", title: "The problem (under the hero)", def: "a", opts: [
      ["a", "Everything goes through you", "Text left. Right: you in the middle, and seven jobs (new inquiry, calendar, deposits, invoices, team schedule, spreadsheet, customer emails) each looping out from you and back."],
      ["b", "The same path as you grow", "Text left. Right: the path a booking takes, drawn at 5, 20 and 60 bookings a week. One loop you can follow becomes a tangle, so it doesn't scale."],
      ["c", "One booking's path", "Text left. Right: one booking's tangled route between six stops: inquiry, spreadsheet, calendar, group text, invoice, bank app. Kept as a spare."]
    ] }
  ];
  var DEF = {}; SECTIONS.forEach(function (s) { DEF[s.key] = s.def; });
  function valid(k, v) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].key === k) return SECTIONS[i].opts.some(function (o) { return o[0] === v; }); return false; }
  function load() {
    var p = {}, saved = {}, q = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
    if (!saved || typeof saved !== "object") saved = {};
    try { new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; }); } catch (e) {}
    if (saved.r !== REV) Object.keys(RELETTERED).forEach(function (k) { delete saved[k]; });
    SECTIONS.forEach(function (s) {
      p[s.key] = valid(s.key, q[s.key]) ? q[s.key] : valid(s.key, saved[s.key]) ? saved[s.key] : s.def;
    });
    return p;
  }
  function save(p) { var o = JSON.parse(JSON.stringify(p)); o.r = REV; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  var picks = load();
  save(picks);
  var root = document.documentElement;
  function apply() {
    SECTIONS.forEach(function (s) { root.setAttribute("data-" + s.key, picks[s.key]); });
    document.querySelectorAll("[data-pick]").forEach(function (el) {
      el.hidden = picks[el.getAttribute("data-pick")] !== el.getAttribute("data-val");
    });
    document.dispatchEvent(new Event("wf5-picks"));
  }
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  // the markup is parsed already when this script runs (it sits at the end of <body>)
  try { apply(); } catch (e) { ready(apply); }

  function queryString() { return SECTIONS.map(function (s) { return s.key + "=" + picks[s.key]; }).join("&"); }
  function summary() {
    var lines = ["Workflow Systems v5: my picks"];
    SECTIONS.forEach(function (s) {
      var name = ""; s.opts.forEach(function (o) { if (o[0] === picks[s.key]) name = o[1]; });
      lines.push(s.title + ": " + picks[s.key] + " (" + name + ")");
    });
    lines.push("Link: " + location.origin + location.pathname + "?" + queryString());
    return lines.join("\n");
  }

  ready(function () {
    var off = false;
    try { off = new URLSearchParams(location.search).get("panel") === "off"; } catch (e) {}
    if (off) return;
    var pill = document.createElement("button");
    pill.type = "button"; pill.className = "rv-pill"; pill.textContent = "Design options";
    pill.setAttribute("aria-haspopup", "dialog");
    var panel = document.createElement("div");
    panel.className = "rv-panel"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Design options");
    document.body.appendChild(pill); document.body.appendChild(panel);

    function render() {
      var h = '<h2>Design options</h2><p>Review only. Tap an option and the page changes. When you are happy, tap Copy my picks.</p>';
      SECTIONS.forEach(function (s) {
        h += '<div class="rv-sec"><h3>' + s.title + '</h3>';
        s.opts.forEach(function (o) {
          h += '<button type="button" class="rv-opt' + (picks[s.key] === o[0] ? " on" : "") + '" data-k="' + s.key + '" data-v="' + o[0] + '" aria-pressed="' + (picks[s.key] === o[0]) + '"><b>' + o[0].toUpperCase() + ": " + o[1] + (o[0] === s.def ? ' <i>(recommended)</i>' : "") + '</b><span>' + o[2] + '</span></button>';
        });
        h += "</div>";
      });
      h += '<textarea class="rv-copy" id="rv-copy" readonly hidden></textarea>';
      h += '<div class="rv-acts"><button type="button" class="go" id="rv-copybtn">Copy my picks</button><button type="button" id="rv-reset">Back to recommended</button><button type="button" id="rv-close">Close</button></div>';
      panel.innerHTML = h;
    }
    render();
    pill.addEventListener("click", function () { panel.hidden = !panel.hidden; if (!panel.hidden) panel.scrollTop = 0; });
    panel.addEventListener("click", function (e) {
      var o = e.target.closest(".rv-opt");
      if (o) {
        picks[o.dataset.k] = o.dataset.v; save(picks);
        try { history.replaceState(null, "", "?" + queryString()); } catch (er) {}
        var top = panel.scrollTop; apply(); render(); panel.scrollTop = top;
        return;
      }
      if (e.target.id === "rv-close") { panel.hidden = true; pill.focus(); }
      if (e.target.id === "rv-reset") { picks = JSON.parse(JSON.stringify(DEF)); save(picks); try { history.replaceState(null, "", "?" + queryString()); } catch (er) {} apply(); render(); }
      if (e.target.id === "rv-copybtn") {
        var txt = summary(), ta = document.getElementById("rv-copy"), btn = e.target;
        function fallback() { ta.hidden = false; ta.value = txt; ta.focus(); ta.select(); btn.textContent = "Select and copy the text below"; }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () { btn.textContent = "Copied"; ta.hidden = false; ta.value = txt; setTimeout(function () { btn.textContent = "Copy my picks"; }, 2500); }, fallback);
        } else fallback();
      }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { panel.hidden = true; pill.focus(); } });
  });
})();
