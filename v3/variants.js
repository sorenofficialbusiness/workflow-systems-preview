/* Review switch for v3: lets Jude pick between design options.
   Query string wins, then localStorage ("wf3-picks"), then the recommended default. ?panel=off hides the pill.
   TO REMOVE after the picks: see REDESIGN-V3.md (hard-code the picks, delete the other [data-pick] blocks,
   this file, its <script> tag and the .rv-* CSS). */
(function () {
  var KEY = "wf3-picks";
  var SECTIONS = [
    { key: "problem", title: "The problem (under the hero)", def: "a", opts: [
      ["a", "One phone, tap to flip", "A centred phone. Tap it: scattered notifications become one calm list. One sentence."],
      ["b", "Three spreadsheets into one", "Three messy copies of a client sheet. Tap: they become one clean table. The old site's spreadsheets sentence."],
      ["c", "Words only", "The old site's key sentence, large and centred. No picture."]
    ] },
    { key: "services", title: "Services", def: "i1", opts: [
      ["i1", "Interactive: one sheet, full-screen examples", "Three services side by side. \"See an example\" fills the screen, one step at a time."],
      ["i2", "Interactive: before / with a system", "Each service has a switch that shows the before and the after."],
      ["i3", "Interactive: one big stage with Next", "One service at a time; Next steps through its example, then the next service."],
      ["s1", "Static: large numbered rows", "Editorial rows, number, name, text. No interaction."],
      ["s2", "Static: three columns with line drawings", "Line drawings in the hero's style above each service."],
      ["s3", "Static: dark band, three tall panels", "The services on a dark navy band."]
    ] },
    { key: "questions", title: "Questions", def: "1", opts: [
      ["1", "Two columns, one open at a time", "Questions on the left; the chosen answer on the right."],
      ["2", "Quiet cards", "All five answers visible on soft cards."]
    ] },
    { key: "font", title: "Fonts", def: "2", opts: [
      ["2", "Fraunces and Source Sans", "Warm serif headings, plain text. Jude's pick from v2."],
      ["v1", "Archivo (v1's original)", "The partner's wide headings."]
    ] }
  ];
  var DEF = {}; SECTIONS.forEach(function (s) { DEF[s.key] = s.def; });
  function valid(k, v) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].key === k) return SECTIONS[i].opts.some(function (o) { return o[0] === v; }); return false; }
  function load() {
    var p = {}, saved = {}, q = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
    try { new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; }); } catch (e) {}
    SECTIONS.forEach(function (s) {
      p[s.key] = valid(s.key, q[s.key]) ? q[s.key] : valid(s.key, saved[s.key]) ? saved[s.key] : s.def;
    });
    return p;
  }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
  var picks = load();
  save(picks);
  var fontLinks = {
    "2": "family=Fraunces:opsz,wght@9..144,400..700&family=Source+Sans+3:wght@400;500;600;700",
    "v1": "family=Archivo:wdth,wght@62..125,400..900"
  };
  var root = document.documentElement;
  function apply() {
    SECTIONS.forEach(function (s) { root.setAttribute("data-" + s.key, picks[s.key]); });
    var link = document.getElementById("font-link");
    var href = "https://fonts.googleapis.com/css2?" + fontLinks[picks.font] + "&display=swap";
    if (link && link.href !== href) link.href = href;
    document.querySelectorAll("[data-pick]").forEach(function (el) {
      el.hidden = picks[el.getAttribute("data-pick")] !== el.getAttribute("data-val");
    });
    document.dispatchEvent(new Event("wf3-picks"));
  }
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  // the markup is parsed already when this script runs (it sits at the end of <body>)
  try { apply(); } catch (e) { ready(apply); }

  function queryString() { return SECTIONS.map(function (s) { return s.key + "=" + picks[s.key]; }).join("&"); }
  function summary() {
    var lines = ["Workflow Systems v3: my picks"];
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
