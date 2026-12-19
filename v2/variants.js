/* Review switch: ONE place that lets Jude pick between design options.
   Query string wins, then localStorage, then the recommended default.
   TO REMOVE after the picks: hard-code the chosen values (see REDESIGN-V2.md), delete this file,
   its <script> tag, the non-chosen [data-hero]/[data-problem]/[data-services]/[data-steps] blocks, and the .rv-* CSS. */
(function () {
  var KEY = "wf2-picks";
  var SECTIONS = [
    { key: "hero", title: "Hero (top of page)", def: "a", opts: [
      ["a", "Calm headline and a simple picture", "Headline, one line, one button. The picture shows intake, scheduling, payments and reporting joining one system."],
      ["b", "Today versus with a system", "Headline about a business that runs smoothly. The card shows spreadsheets, workarounds and manual processes becoming one system."],
      ["c", "Contact-first", "Same headline as A. The card beside it has the email, the phone number and the form link."]
    ] },
    { key: "header", title: "Header and links", def: "a", opts: [
      ["a", "Links plus a Contact button", "Phone shows a Menu button that opens the links, email and phone."],
      ["b", "Links plus the phone number", "Phone number is always on the bar (tap to call). Menu button on phones."],
      ["c", "Always-visible section tabs", "On phones the four links sit in a strip under the logo, no menu to open. The current section is underlined."]
    ] },
    { key: "font", title: "Fonts", def: "1", opts: [
      ["1", "Figtree", "Friendly, clear, sturdy. One family for everything."],
      ["2", "Fraunces and Source Sans", "A warm serif for headings, plain sans for text. More established."],
      ["3", "Archivo", "The current site's font family, wide headings."],
      ["4", "Bricolage Grotesque and Public Sans", "Characterful headings, neutral text."]
    ] },
    { key: "problem", title: "What we do: the picture beside the text", def: "a", opts: [
      ["a", "Phone, tap to sort", "A phone with four chores (intake, scheduling, payments, reporting). One button turns them into handled."],
      ["b", "Four stuck points", "Plain list: how each area works now, and with a system. No motion."],
      ["c", "Spreadsheet pile", "Three versions of one file become one database. No motion."],
      ["cut", "Cut it", "Text only. Calmest."]
    ] },
    { key: "services", title: "Services", def: "tabs", opts: [
      ["tabs", "Tap a service, watch it work", "Three big buttons for the three real services. Each has a three-step demo with a sentence under it."],
      ["cards", "Three plain cards", "The three services as text cards. No demos."]
    ] },
    { key: "steps", title: "How it works (3 steps)", def: "off", opts: [
      ["off", "Not shown", "The services section already explains the work."],
      ["on", "Show 3 steps", "Get in touch, we design and build, we keep it running."]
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
    "1": "family=Figtree:wght@400;500;600;700;800",
    "2": "family=Fraunces:opsz,wght@9..144,500..700&family=Source+Sans+3:wght@400;500;600;700",
    "3": "family=Archivo:wdth,wght@62..125,400..900",
    "4": "family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Public+Sans:wght@400;500;600;700"
  };
  var root = document.documentElement;
  function apply() {
    root.setAttribute("data-font", picks.font);
    root.setAttribute("data-header", picks.header);
    root.setAttribute("data-problem", picks.problem);
    root.setAttribute("data-hero", picks.hero);
    var link = document.getElementById("font-link");
    if (link) link.href = "https://fonts.googleapis.com/css2?" + fontLinks[picks.font] + "&display=swap";
    [["hero", "data-hero"], ["problem", "data-problem"], ["services", "data-services"]].forEach(function (m) {
      document.querySelectorAll("[" + m[1] + "]").forEach(function (el) {
        if (el === root) return;
        var allowed = el.getAttribute(m[1]).split(" ");
        el.hidden = allowed.indexOf(picks[m[0]]) < 0;
      });
    });
    var st = document.querySelector("[data-steps]");
    if (st) st.hidden = picks.steps !== "on";
    var menu = document.getElementById("menu");
    if (menu) { menu.hidden = true; var mb = document.getElementById("menu-btn"); if (mb) mb.setAttribute("aria-expanded", "false"); }
  }
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  ready(apply);
  // the markup is parsed already when this script runs (it sits at the end of <body>)
  try { apply(); } catch (e) {}

  function queryString() { return SECTIONS.map(function (s) { return s.key + "=" + picks[s.key]; }).join("&"); }
  function summary() {
    var lines = ["Workflow Systems v2: my picks"];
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
        document.dispatchEvent(new Event("wf2-picks"));
        return;
      }
      if (e.target.id === "rv-close") panel.hidden = true;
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
