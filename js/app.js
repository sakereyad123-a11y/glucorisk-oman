/* GlucoRisk Oman — app logic. Pure JavaScript, no server. */
(function () {
  "use strict";
  var L = 0; // 0 = Arabic, 1 = English
  try { if (localStorage.getItem("gr_lang") === "en") L = 1; } catch (e) {}
  var M = window.MODEL, $ = function (s, r) { return (r || document).querySelector(s); },
      $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function T(k) { var v = window.STR[k]; return v ? v[L] : k; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(n, d) { return Number(n).toLocaleString(L ? "en-US" : "en-US", { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); }
  var PAGES = ["home", "quiz", "labs", "labai", "sos", "measure", "strip", "meds", "log", "about"];

  /* ---------------- header & routing ---------------- */
  function renderHeader() {
    $("#nav").innerHTML = PAGES.map(function (p) { return '<a href="#' + p + '" data-p="' + p + '">' + T("nav_" + p) + "</a>"; }).join("") +
      '<button class="lang" id="langBtn">' + (L ? "عربي" : "EN") + "</button>";
    $("#langBtn").onclick = function () {
      L = 1 - L; try { localStorage.setItem("gr_lang", L ? "en" : "ar"); } catch (e) {}
      applyLang(); renderAll(); route();
    };
    $("#disc").innerHTML = "<div class='wrap'>" + T("disclaimer") + "</div>";
  }
  function applyLang() { document.documentElement.lang = L ? "en" : "ar"; document.body.dir = L ? "ltr" : "rtl"; document.title = "GlucoRisk Oman — " + T("nav_quiz"); }
  function route() {
    var h = (location.hash || "#home").slice(1); if (PAGES.indexOf(h) < 0 && h !== "result" && h !== "family") h = "home";
    if (h === "result" && !lastX) h = "quiz";
    $$(".page").forEach(function (p) { p.classList.toggle("active", p.id === "p-" + h); });
    $$("#nav a").forEach(function (a) { a.classList.toggle("on", a.dataset.p === h || (h === "result" && a.dataset.p === "quiz")); });
    $("#nav").classList.remove("open"); window.scrollTo(0, 0); observeReveal();
    if (h === "log") drawLog();
  }
  window.addEventListener("hashchange", route);

  /* ---------------- reveal-on-scroll, counters, charts ---------------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { fire(e.target); io.unobserve(e.target); } });
  }, { threshold: .2 }) : null;
  function observeReveal() { $$(".page.active .reveal:not(.in)").forEach(function (el) { io ? io.observe(el) : fire(el); }); }
  function fire(el) {
    el.classList.add("in");
    $$(".count", el).forEach(countUp);
    $$(".bar i", el).forEach(function (b) { setTimeout(function () { b.style.width = b.dataset.w + "%"; }, 200); });
    $$(".chart", el).forEach(function (c) { setTimeout(function () { c.classList.add("go"); $$("rect.b", c).forEach(function (r) { r.setAttribute("y", r.dataset.y); r.setAttribute("height", r.dataset.h); }); }, 200); });
    $$(".people svg", el).forEach(function (s, i) { if (s.dataset.hit) setTimeout(function () { s.classList.add("hit"); }, 900); });
  }
  function countUp(el) {
    var to = +el.dataset.to, d = +el.dataset.d || 0, suf = el.dataset.s || "", t0 = null, dur = 1800;
    function step(t) { if (!t0) t0 = t; var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * e, d) + suf; if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }

  /* ---------------- HOME ---------------- */
  function person(hit) { return '<svg viewBox="0 0 26 40"' + (hit ? ' data-hit="1"' : "") + '><path d="M13 0a6 6 0 1 1 0 12a6 6 0 1 1 0-12zM5 15h16a4 4 0 0 1 4 4v9h-5v12h-14v-12h-5v-9a4 4 0 0 1 4-4z"/></svg>'; }
  function barChart() {
    var W = 320, H = 220, base = 180, top = 30, max = 15, bars = [[T("adults"), 13.2, "#A32D2D"], [T("kids"), 0.4, "#F09595"]];
    var s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + T("ch_rate") + '">';
    [0, 5, 10, 15].forEach(function (g) { var y = base - (g / max) * (base - top); s += '<line x1="40" x2="' + (W - 10) + '" y1="' + y + '" y2="' + y + '" stroke="#F1EFE8"/><text x="34" y="' + (y + 4) + '" text-anchor="end" direction="ltr">' + g + "%</text>"; });
    bars.forEach(function (b, i) {
      var x = 80 + i * 130, h = Math.max(3, (b[1] / max) * (base - top)), y = base - h;
      s += '<rect class="b" x="' + x + '" width="80" rx="8" y="' + base + '" height="0" data-y="' + y + '" data-h="' + h + '" fill="' + b[2] + '"/>';
      s += '<text class="val" x="' + (x + 40) + '" y="' + (y - 8) + '" text-anchor="middle" direction="ltr">' + b[1] + "%</text>";
      s += '<text x="' + (x + 40) + '" y="' + (base + 22) + '" text-anchor="middle">' + b[0] + "</text>";
    });
    return s + "</svg>";
  }
  function lineChart() {
    var W = 320, H = 220, pts = [[2011, 138.4], [2024, 412.3], [2050, 813.4]], x0 = 50, x1 = 300, base = 180, top = 25, max = 900;
    function X(yr) { return x0 + (yr - 2011) / (2050 - 2011) * (x1 - x0); } function Y(v) { return base - v / max * (base - top); }
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + X(p[0]) + " " + Y(p[1]); }).join(" ");
    var s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + T("ch_growth") + '">';
    [0, 300, 600, 900].forEach(function (g) { s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="#F1EFE8"/><text x="' + (x0 - 6) + '" y="' + (Y(g) + 4) + '" text-anchor="end" direction="ltr">' + g + "</text>"; });
    s += '<path class="area" d="' + d + " L" + X(2050) + " " + base + " L" + X(2011) + " " + base + ' Z" fill="rgba(163,45,45,.12)"/>';
    s += '<path class="ln" d="' + d + '" fill="none" stroke="#A32D2D" stroke-width="3.5" stroke-linecap="round"/>';
    pts.forEach(function (p) { s += '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="6" fill="#A32D2D"/><text class="val" x="' + X(p[0]) + '" y="' + (Y(p[1]) - 12) + '" text-anchor="middle" direction="ltr">' + p[1] + "</text><text x=\"" + X(p[0]) + '" y="' + (base + 22) + '" text-anchor="middle" direction="ltr">' + p[0] + "</text>"; });
    return s + "</svg>";
  }
  function nnSVG() {
    var layers = [14, 32, 16, 1], W = 900, H = 330, xs = [120, 360, 600, 820], s = '<svg class="nn" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="neural network 14-32-16-1">', nodes = [];
    layers.forEach(function (n, li) { var show = Math.min(n, li === 1 ? 16 : n), gap = (H - 50) / Math.max(show, 1); nodes[li] = [];
      for (var i = 0; i < show; i++) nodes[li].push([xs[li], 25 + gap * (i + .5)]); });
    for (var li = 0; li < 3; li++) nodes[li].forEach(function (a, i) { nodes[li + 1].forEach(function (b, j) { if ((i + j) % (li === 0 ? 3 : 2) === 0)
      s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="nn-l" style="animation-delay:' + (((i * 7 + j * 3) % 20) / 10) + 's"/>'; }); });
    nodes.forEach(function (L2, li) { L2.forEach(function (p, i) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (li === 3 ? 16 : 7) + '" class="nn-n' + (li === 3 ? " out" : "") + '" style="animation-delay:' + (li * .35 + i * .03) + 's"/>'; }); });
    var names = ["HighBP", "HighChol", "CholCheck", "BMI", "Smoker", "Stroke", "Heart", "Activity", "Fruits", "Veggies", "GenHlth", "DiffWalk", "Sex", "Age"];
    nodes[0].forEach(function (p, i) { s += '<text x="' + (p[0] - 14) + '" y="' + (p[1] + 4) + '" text-anchor="end" class="nn-t" direction="ltr">' + names[i] + "</text>"; });
    s += '<text x="' + xs[3] + '" y="' + (nodes[3][0][1] + 40) + '" text-anchor="middle" class="nn-t b">' + T("ai_out") + "</text>";
    ["14", "32", "16", "1"].forEach(function (n, li) { s += '<text x="' + xs[li] + '" y="' + (H - 4) + '" text-anchor="middle" class="nn-t b" direction="ltr">' + n + "</text>"; });
    return s + "</svg>";
  }
  function renderHome() {
    var feats = [["quiz", "ti-heartbeat", "f_quiz"], ["labai", "ti-flask", "f_labai"], ["strip", "ti-test-pipe", "f_strip"], ["meds", "ti-pill", "f_meds"], ["log", "ti-chart-line", "f_log"], ["measure", "ti-flask", "f_measure"], ["about", "ti-brain", "f_about"]];
    var icons = { labai: "🔬", quiz: "❤", strip: "🧪", meds: "💊", log: "📈", measure: "⚗", about: "🧠" };
    $("#p-home").innerHTML =
      '<div class="hero"><div class="wrap hero-grid"><div class="reveal"><h1>' + T("hero_title") + '</h1><p class="lead">' + T("hero_lead") + '</p><a class="btn" href="#quiz">' + T("hero_cta") + '</a> <a class="btn ghost" href="#measure">' + T("hero_cta2") + '</a></div>' +
      '<div class="hero-img reveal" id="heroImg"><img class="logo-big" src="assets/logo.svg" alt="GlucoRisk Oman logo"></div></div></div>' +
      '<div class="wrap"><div class="stats reveal">' +
      stat(412.3, 1, " " + T("thousand"), "st_adults", 48) + stat(13.2, 1, "%", "st_prev", 13) + stat(50, 0, "%", "st_undx", 50) + stat(813.4, 1, " " + T("thousand"), "st_2050", 95) +
      '</div><div class="src">' + T("src_idf") + "</div></div>" +
      '<section class="block"><div class="wrap"><h2 class="center reveal">' + T("groups_title") + '</h2><div class="grid2">' +
      '<div class="card reveal center"><h3>' + T("adults_card") + '</h3><div class="people">' + [1, 0, 0, 0, 0, 0, 0, 0].map(person).join("") + '</div><p>' + T("adults_txt") + "</p></div>" +
      '<div class="card reveal center"><h3>' + T("kids_card") + '</h3><div style="font-size:40px;font-weight:800;color:var(--red);margin:6px 0"><span class="count ltr" data-to="6552">0</span></div><p>' + T("kids_txt") + "</p></div></div>" +
      '<div class="grid2 mt"><div class="card reveal"><h3>' + T("ch_rate") + "</h3>" + barChart() + '</div><div class="card reveal"><h3>' + T("ch_growth") + "</h3>" + lineChart() + "</div></div>" +
      '<div class="alert amber reveal mt">' + T("groups_note") + '</div><div class="src">' + T("src_idf") + "</div></div></section>" +
      '<section class="block alt"><div class="wrap"><h2 class="center reveal">' + T("features_title") + '</h2><div class="grid3">' +
      feats.map(function (f) { return '<a class="card hov link reveal" href="#' + f[0] + '"><div class="icon">' + icons[f[0]] + "</div><h3>" + T(f[2]) + "</h3><div class='small'>" + T(f[2] + "_t") + "</div></a>"; }).join("") +
      "</div></div></section>";
    function stat(n, d, s, k, w) { return '<div class="stat"><span class="n"><span class="count" data-to="' + n + '" data-d="' + d + '" data-s="' + s + '">0</span></span><div class="l">' + T(k) + '</div><div class="bar"><i data-w="' + w + '"></i></div></div>'; }
  }

  /* ---------------- QUIZ ---------------- */
  var ans = {}, step = 1, lastX = null, lastP = 0, extra = {};
  var YN2 = ["HighBP", "HighChol", "CholCheck", "Stroke", "HeartDiseaseorAttack", "DiffWalk"], YN3 = ["PhysActivity", "Fruits", "Veggies", "Smoker"];
  function yn(k) { return '<div class="q"><label class="t">' + T("q_" + k) + '</label><div class="opts" data-k="' + k + '"><button data-v="1" class="' + (ans[k] === 1 ? "sel" : "") + '">' + T("yes") + '</button><button data-v="0" class="' + (ans[k] === 0 ? "sel" : "") + '">' + T("no") + "</button></div></div>"; }
  function renderQuiz() {
    var gh = window.STR.gh[L], sym = window.STR.sym[L], h = "";
    h += '<section class="block"><div class="wrap" style="max-width:760px"><h2>' + T("quiz_title") + '</h2><p class="small">' + T("quiz_intro") + "</p>";
    h += '<div class="steps"><span class="on"></span><span class="' + (step > 1 ? "on" : "") + '"></span><span class="' + (step > 2 ? "on" : "") + '"></span></div>';
    h += '<div class="card">';
    if (step === 1) {
      h += "<h3>1. " + T("s1") + '</h3><div class="row"><div class="q"><label class="t">' + T("age") + '</label><input type="number" id="age" min="18" max="100" value="' + (ans.age || "") + '"></div>' +
        '<div class="q"><label class="t">' + T("sex") + '</label><div class="opts" data-k="Sex"><button data-v="1" class="' + (ans.Sex === 1 ? "sel" : "") + '">' + T("male") + '</button><button data-v="0" class="' + (ans.Sex === 0 ? "sel" : "") + '">' + T("female") + "</button></div></div></div>" +
        '<div class="row"><div class="q"><label class="t">' + T("height") + '</label><input type="number" id="hgt" value="' + (ans.h || "") + '"></div><div class="q"><label class="t">' + T("weight") + '</label><input type="number" id="wgt" value="' + (ans.w || "") + '"></div></div>' +
        '<div class="q"><span class="small">' + T("bmi_is") + ' </span><b id="bmiOut" class="ltr">—</b></div>';
    } else if (step === 2) {
      h += "<h3>2. " + T("s2") + "</h3>" + YN2.map(yn).join("") +
        '<div class="q"><label class="t">' + T("q_GenHlth") + '</label><div class="opts" data-k="GenHlth">' + gh.map(function (g, i) { return '<button data-v="' + (i + 1) + '" class="' + (ans.GenHlth === i + 1 ? "sel" : "") + '">' + g + "</button>"; }).join("") + "</div></div>";
    } else {
      h += "<h3>3. " + T("s3") + "</h3>" + YN3.map(yn).join("") +
        '<details class="opt"' + (extra.open ? " open" : "") + "><summary>" + T("labs_title") + '</summary><p class="small">' + T("labs_hint") + '</p><div class="row">' +
        '<div class="q"><label class="t">' + T("fpg") + '</label><input type="number" step="0.1" id="fpg" value="' + (extra.fpg || "") + '"></div>' +
        '<div class="q"><label class="t">' + T("a1c") + '</label><input type="number" step="0.1" id="a1c" value="' + (extra.a1c || "") + '"></div>' +
        '<div class="q"><label class="t">' + T("rpg") + '</label><input type="number" step="0.1" id="rpg" value="' + (extra.rpg || "") + '"></div>' +
        '<div class="q"><label class="t">' + T("unit") + '</label><select id="unit"><option value="mg"' + (extra.unit !== "mmol" ? " selected" : "") + '>mg/dL</option><option value="mmol"' + (extra.unit === "mmol" ? " selected" : "") + ">mmol/L</option></select></div></div></details>" +
        '<div class="q"><label class="t">' + T("sym_title") + '</label><div class="chk">' + sym.map(function (s, i) { return '<label><input type="checkbox" class="sym" value="' + i + '"' + ((extra.sym || []).indexOf(i) >= 0 ? " checked" : "") + ">" + s + "</label>"; }).join("") + "</div></div>";
    }
    h += '<div class="err" id="qerr"></div><div class="mt" style="display:flex;justify-content:space-between;gap:10px">' +
      (step > 1 ? '<button class="btn ghost" id="qback">' + T("back") + "</button>" : "<span></span>") +
      '<button class="btn" id="qnext">' + (step < 3 ? T("next") : T("calc")) + "</button></div></div></div></section>";
    $("#p-quiz").innerHTML = h;
    $$("#p-quiz .opts").forEach(function (o) { o.onclick = function (e) { var b = e.target.closest("button"); if (!b) return; ans[o.dataset.k] = +b.dataset.v; $$("button", o).forEach(function (x) { x.classList.toggle("sel", x === b); }); $("#qerr").textContent = ""; }; });
    if (step === 1) { ["#hgt", "#wgt", "#age"].forEach(function (s) { $(s).oninput = bmiLive; }); bmiLive(); }
    if ($("#qback")) $("#qback").onclick = function () { saveStep(); step--; renderQuiz(); };
    $("#qnext").onclick = next;
  }
  function bmiLive() { var h = +$("#hgt").value, w = +$("#wgt").value; $("#bmiOut").textContent = h > 0 && w > 0 ? (w / Math.pow(h / 100, 2)).toFixed(1) : "—"; $("#qerr").textContent = ""; }
  function saveStep() {
    if (step === 1) { ans.age = +$("#age").value; ans.h = +$("#hgt").value; ans.w = +$("#wgt").value; }
    if (step === 3) { extra = { fpg: $("#fpg").value, a1c: $("#a1c").value, rpg: $("#rpg").value, unit: $("#unit").value, open: $("details.opt").open,
      sym: $$(".sym").filter(function (c) { return c.checked; }).map(function (c) { return +c.value; }) }; }
  }
  function next() {
    saveStep(); var e = $("#qerr");
    if (step === 1) {
      if (ans.age > 0 && ans.age < 18) { e.textContent = T("e_kids"); return; }
      if (!(ans.age >= 18 && ans.age <= 100)) { e.textContent = T("e_age"); return; }
      if (ans.Sex === undefined) { e.textContent = T("e_ans"); return; }
      if (!(ans.h >= 100 && ans.h <= 230 && ans.w >= 30 && ans.w <= 250)) { e.textContent = T("e_hw"); return; }
    }
    if (step === 2 && (YN2.some(function (k) { return ans[k] === undefined; }) || !ans.GenHlth)) { e.textContent = T("e_ans"); return; }
    if (step === 3) { if (YN3.some(function (k) { return ans[k] === undefined; })) { e.textContent = T("e_ans"); return; } computeResult(); location.hash = "result"; return; }
    step++; renderQuiz(); window.scrollTo(0, 0);
  }
  function ageCat(a) { return a < 25 ? 1 : Math.min(13, Math.floor((a - 25) / 5) + 2); }
  function vec(o) {
    var bmi = o.w / Math.pow(o.h / 100, 2);
    return { HighBP: o.HighBP, HighChol: o.HighChol, CholCheck: o.CholCheck, BMI: Math.round(bmi), Smoker: o.Smoker, Stroke: o.Stroke, HeartDiseaseorAttack: o.HeartDiseaseorAttack,
      PhysActivity: o.PhysActivity, Fruits: o.Fruits, Veggies: o.Veggies, GenHlth: o.GenHlth, DiffWalk: o.DiffWalk, Sex: o.Sex, Age: ageCat(o.age) };
  }
  function P(x) { return M.predict(x) * 100; }
  function computeResult() { lastX = vec(ans); lastP = P(lastX); renderResult(); }

  /* ---------------- RESULT ---------------- */
  var HEALTHY = { HighBP: 0, HighChol: 0, Smoker: 0, Stroke: 0, HeartDiseaseorAttack: 0, PhysActivity: 1, Fruits: 1, Veggies: 1, DiffWalk: 0 };
  function level(p) { return p < 30 ? "low" : p < 60 ? "mid" : "high"; }
  function labClass() {
    var k = extra.unit === "mmol" ? 18 : 1, f = parseFloat(extra.fpg) * k, a = parseFloat(extra.a1c), r = parseFloat(extra.rpg) * k, out = [];
    if (f > 0) out.push([T("fpg"), Math.round(f) + " mg/dL", f >= 126 ? 2 : f >= 100 ? 1 : 0]);
    if (a > 0) out.push(["HbA1c", a + "%", a >= 6.5 ? 2 : a >= 5.7 ? 1 : 0]);
    if (r > 0) out.push([T("rpg"), Math.round(r) + " mg/dL", r >= 200 ? 2 : r >= 140 ? 1 : 0]);
    return out;
  }
  function gauge(p) {
    var len = Math.PI * 90, col = p < 30 ? "#3B6D11" : p < 60 ? "#BA7517" : "#A32D2D";
    return '<svg class="gauge" viewBox="0 0 220 130"><path d="M20 115 A90 90 0 0 1 200 115" fill="none" stroke="#F1EFE8" stroke-width="18" stroke-linecap="round"/>' +
      '<path class="fg" id="gfg" d="M20 115 A90 90 0 0 1 200 115" fill="none" stroke="' + col + '" stroke-width="18" stroke-linecap="round" stroke-dasharray="' + len + '" stroke-dashoffset="' + len + '"/>' +
      '<text x="110" y="100" text-anchor="middle" font-size="40" font-weight="800" fill="#2c2c2a" id="gnum" direction="ltr">0%</text><text x="110" y="124" text-anchor="middle" font-size="13" fill="#888780">' + T("risk_idx") + "</text></svg>";
  }
  function setGauge(p, animateFrom) {
    var len = Math.PI * 90, g = $("#gfg"), n = $("#gnum"); if (!g) return;
    g.style.stroke = p < 30 ? "#3B6D11" : p < 60 ? "#BA7517" : "#A32D2D";
    requestAnimationFrame(function () { g.setAttribute("stroke-dashoffset", len * (1 - p / 100)); });
    var from = animateFrom || 0, t0 = null; (function st(t) { if (!t0) t0 = t; var q = Math.min((t - t0) / 1400, 1), e = 1 - Math.pow(1 - q, 3); n.textContent = Math.round(from + (p - from) * e) + "%"; if (q < 1) requestAnimationFrame(st); })(performance.now());
  }
  function factors(x, p) {
    var list = [];
    Object.keys(HEALTHY).concat(["BMI", "GenHlth"]).forEach(function (k) {
      var y = Object.assign({}, x);
      if (k === "BMI") { if (x.BMI <= 25) return; y.BMI = 23; } else if (k === "GenHlth") { if (x.GenHlth <= 2) return; y.GenHlth = 2; } else { if (x[k] === HEALTHY[k]) return; y[k] = HEALTHY[k]; }
      var d = p - P(y); if (d > 1) list.push([k, d]);
    });
    return list.sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
  }
  function renderResult() {
    if (!lastX) return;
    var p = lastP, lv = level(p), labs = labClass(), sym = extra.sym || [], docs = [], tips = window.STR.tips[L];
    if (sym.length) docs.push(T("doc_sym"));
    var worst = labs.reduce(function (m, l) { return Math.max(m, l[2]); }, -1);
    if (worst === 2) docs.push(T("doc_lab"));
    if ((worst >= 1 && lv === "low") || (worst === 0 && lv === "high")) docs.push(T("doc_conflict"));
    if (lastX.BMI < 16 || lastX.BMI > 50) docs.push(T("doc_bmi"));
    var border = Math.abs(p - 30) < 4 || Math.abs(p - 60) < 4;
    var f = factors(lastX, p), fmax = f.length ? f[0][1] : 1;
    window.GR_STATE = { p: p, lv: lv, factors: f.map(function (z) { return T("f_" + z[0]); }) };
    var h = '<section class="block"><div class="wrap" style="max-width:900px"><h2>' + T("res_title") + '</h2><div class="grid2"><div class="card center">' + gauge(p) +
      '<div class="level lv-' + lv + '">' + T("lv_" + lv) + "</div><p>" + T("rec_" + lv) + '</p><p class="small">' + T("idx_note") + "</p></div>" +
      '<div class="card"><h3>' + T("top_f") + "</h3>" + (f.length ? f.map(function (z) { return '<div class="factor"><span>' + T("f_" + z[0]) + '</span><div><i data-w="' + Math.round(z[1] / fmax * 100) + '"></i></div><b class="ltr">+' + Math.round(z[1]) + "</b></div>"; }).join("") : "<p>" + T("top_none") + "</p>") +
      (labs.length ? "<h3 class='mt'>" + T("lab_res") + "</h3>" + labs.map(function (l) { return "<div>" + l[0] + ': <b class="ltr">' + l[1] + '</b> <span class="pill ' + ["g", "a", "r"][l[2]] + '">' + T(["lab_n", "lab_p", "lab_d"][l[2]]) + "</span></div>"; }).join("") : "") + "</div></div>";
    if (docs.length) h += '<div class="alert doc mt"><b>⚕ ' + T("doc_title") + "</b>" + docs.map(function (d) { return "<div>• " + d + "</div>"; }).join("") + "</div>";
    else if (border) h += '<div class="alert amber mt">' + T("doc_border") + "</div>";
    h += '<div class="card mt"><h3>' + T("whatif") + '</h3><p class="small">' + T("whatif_t") + '</p><div class="q"><label class="t">' + T("wi_weight") + ': <span class="ltr"><b id="wiW">' + ans.w + '</b> kg — BMI <b id="wiB">' + lastX.BMI + "</b></span></label>" +
      '<input type="range" id="wiR" min="' + Math.max(35, ans.w - 40) + '" max="' + (ans.w + 20) + '" step="1" value="' + ans.w + '"></div><div class="chk">' +
      ["PhysActivity", "Fruits", "Veggies"].map(function (k) { return '<label><input type="checkbox" class="wi" data-k="' + k + '"' + (lastX[k] ? " checked" : "") + ">" + T("q_" + k).replace("؟", "").replace("?", "") + "</label>"; }).join("") +
      '</div><div class="mt" style="font-size:18px">' + T("wi_now") + ': <b id="wiP" class="ltr" style="font-size:26px;color:var(--red)">' + Math.round(p) + "%</b> <span id=\"wiD\" class=\"ltr\"></span></div></div>";
    // (Omani-touch tips section removed at the team's request)
    h += '<div class="mt noprint"><button class="btn" onclick="window.print()">' + T("print") + '</button> <a class="btn ghost" href="#quiz" id="retake">' + T("retake") + "</a></div></div></section>";
    $("#p-result").innerHTML = h;
    setTimeout(function () { setGauge(p); $$("#p-result .factor i").forEach(function (i) { i.style.width = i.dataset.w + "%"; }); }, 150);
    $("#retake").onclick = function () { step = 1; renderQuiz(); };
    var wi = function () {
      var y = Object.assign({}, lastX), w = +$("#wiR").value; y.BMI = Math.round(w / Math.pow(ans.h / 100, 2));
      $$(".wi").forEach(function (c) { y[c.dataset.k] = c.checked ? 1 : 0; });
      var q = P(y), d = q - p; $("#wiW").textContent = w; $("#wiB").textContent = y.BMI;
      $("#wiP").textContent = Math.round(q) + "%"; $("#wiD").textContent = Math.abs(d) < 0.5 ? "" : "(" + (d > 0 ? "+" : "−") + Math.abs(Math.round(d)) + ")";
      $("#wiD").style.color = d > 0 ? "#A32D2D" : "#3B6D11";
    };
    $("#wiR").oninput = wi; $$(".wi").forEach(function (c) { c.onchange = wi; });
  }


  /* ---------------- SMART PLATE ---------------- */
  var FOODS = [ // carbs per typical portion (approx.)
    { id: "Dates", e: "🌴", n: ["تمر (3 حبات)", "Dates (3)"], c: 20, gi: "h" }, { id: "Rice", e: "🍚", n: ["رز أبيض (كوب)", "White rice (1 cup)"], c: 45, gi: "h" },
    { id: "Karak", e: "☕", n: ["كرك بسكر (كوب)", "Sweet karak (1 cup)"], c: 18, gi: "h" }, { id: "Harees", e: "🥣", n: ["هريس (كوب)", "Harees (1 cup)"], c: 30, gi: "m" },
    { id: "Halwa", e: "🍮", n: ["حلوى عمانية (قطعة)", "Omani halwa (piece)"], c: 20, gi: "h" }, { id: "Bread", e: "🫓", n: ["خبز عربي (رغيف صغير)", "Arabic bread (small)"], c: 33, gi: "h" },
    { id: "Luqaimat", e: "🍩", n: ["لقيمات (5 حبات)", "Luqaimat (5)"], c: 40, gi: "h" }, { id: "Salad", e: "🥗", n: ["سلطة خضار", "Vegetable salad"], c: 5, gi: "l" },
    { id: "Soft Drink", e: "🥤", n: ["مشروب غازي (علبة)", "Soft drink (can)"], c: 35, gi: "h" }, { id: "Fish", e: "🐟", n: ["سمك مشوي", "Grilled fish"], c: 0, gi: "l" },
    { id: "Shuwa", e: "🍖", n: ["شواء (لحم)", "Shuwa (meat)"], c: 2, gi: "l" }, { id: "Laban", e: "🥛", n: ["لبن (كوب)", "Laban (1 cup)"], c: 12, gi: "l" },
    { id: "Mango", e: "🥭", n: ["منجا (كوب)", "Mango (1 cup)"], c: 25, gi: "m" }, { id: "Juice", e: "🧃", n: ["عصير (كوب)", "Juice (1 cup)"], c: 26, gi: "h" }];
  var plate = {};
  function renderPlate() {
    $("#p-plate").innerHTML = '<section class="block"><div class="wrap" style="max-width:960px"><h2>' + T("pl_title") + "</h2><p>" + T("pl_intro") + '</p><div class="grid2"><div class="card">' +
      '<label class="btn">📷 ' + T("pl_photo") + '<input type="file" accept="image/*" capture="environment" id="pfile" hidden></label><canvas id="pcv" style="display:none;max-width:100%;border-radius:12px;margin-top:10px"></canvas><div id="pai" class="mt"></div>' +
      '<p class="small mt">' + T("pl_pick") + '</p><div class="chk" id="pfoods">' + FOODS.map(function (f) { return '<button type="button" class="lang" data-f="' + f.id + '" style="font-weight:500;padding:6px 12px">' + f.e + " " + f.n[L] + "</button>"; }).join("") + "</div></div>" +
      '<div class="card"><h3>' + T("pl_plate") + '</h3><div id="plist"></div><div id="psum"></div></div></div><p class="small mt">' + T("pl_note") + "</p></div></section>";
    $$("#pfoods button").forEach(function (b) { b.onclick = function () { addFood(b.dataset.f); }; });
    $("#pfile").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var img = new Image(), cv = $("#pcv");
      img.onload = function () {
        var w = Math.min(520, img.width), sc = w / img.width; cv.width = w; cv.height = img.height * sc; cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); cv.style.display = "block";
        $("#pai").innerHTML = '<span class="spinner"></span> ' + T("sr_ai_load");
        tmModel("food").then(function (m) {
          if (!m) { $("#pai").innerHTML = '<div class="alert amber">' + T("pl_nomodel") + "</div>"; return; }
          return tmPredict(m, cv).then(function (top) {
            var food = FOODS.filter(function (x) { return x.id === top.className; })[0], pc = Math.round(top.probability * 100);
            if (top.className === "Other" || !food) { $("#pai").innerHTML = '<div class="alert doc"><b>⚕ ' + T("pl_other") + "</b></div>"; return; }
            if (top.probability < .7) { $("#pai").innerHTML = '<div class="alert amber">' + T("pl_low") + ' <span class="small ltr">(' + esc(top.className) + " " + pc + "%)</span></div>"; return; }
            $("#pai").innerHTML = '<div class="alert green">🤖 ' + T("pl_ai") + ": <b>" + food.e + " " + food.n[L] + '</b> <span class="small ltr">' + pc + "%</span></div>"; addFood(food.id);
          });
        });
      };
      img.src = URL.createObjectURL(f);
    };
    drawPlate();
  }
  function addFood(id) { plate[id] = (plate[id] || 0) + 1; drawPlate(); }
  function drawPlate() {
    if (!$("#plist")) return; var ids = Object.keys(plate).filter(function (k) { return plate[k] > 0; });
    if (!ids.length) { $("#plist").innerHTML = '<p class="small">' + T("pl_empty") + "</p>"; $("#psum").innerHTML = ""; return; }
    var total = 0, top = null;
    $("#plist").innerHTML = ids.map(function (id) { var f = FOODS.filter(function (x) { return x.id === id; })[0], c = f.c * plate[id]; total += c; if (!top || c > top[1]) top = [id, c];
      return '<div class="factor"><span>' + f.e + " " + f.n[L] + '</span><button class="lang" data-m="' + id + '">−</button><b class="ltr">×' + plate[id] + '</b><button class="lang" data-p="' + id + '">+</button><b style="min-width:70px;text-align:end">' + c + " " + T("pl_g") + "</b></div>"; }).join("");
    $$("#plist [data-p]").forEach(function (b) { b.onclick = function () { addFood(b.dataset.p); }; });
    $$("#plist [data-m]").forEach(function (b) { b.onclick = function () { plate[b.dataset.m]--; drawPlate(); }; });
    var lv = total < 45 ? "low" : total < 75 ? "mid" : "high", col = { low: "#3B6D11", mid: "#BA7517", high: "#A32D2D" }[lv], pct = Math.min(100, total / 120 * 100), tips = [];
    if (plate.Rice && top[0] === "Rice") tips.push(T("pl_tip_rice")); if (plate["Soft Drink"] || plate.Juice) tips.push(T("pl_tip_drink")); if (plate.Dates > 1) tips.push(T("pl_tip_dates")); if (lv !== "low") tips.push(T("pl_tip_walk"));
    var log = []; try { log = JSON.parse(localStorage.getItem("gr_log") || "[]"); } catch (e) {} var last = log.length ? log.reduce(function (a, b) { return b.ts >= a.ts ? b : a; }) : null, cx = "";
    if (last && Date.now() - last.ts < 864e5) { if (last.v < 70) cx = '<div class="alert doc mt"><b>⚕ ' + last.v + ' mg/dL</b>' + T("pl_cx_low") + "</div>"; else if (last.v > 180 && lv !== "low") cx = '<div class="alert doc mt"><b>⚕ ' + last.v + ' mg/dL</b>' + T("pl_cx_high") + "</div>"; }
    $("#psum").innerHTML = '<div class="mt"><b>' + T("pl_total") + ': <span style="font-size:24px;color:' + col + '">' + total + " " + T("pl_g") + '</span></b><div class="bar" style="height:12px"><i style="width:' + pct + "%;background:" + col + '"></i></div><div style="color:' + col + ';font-weight:700;margin-top:6px">' + T("pl_lv_" + lv) + "</div></div>" +
      tips.map(function (t) { return '<div class="alert amber" style="margin:8px 0">' + t + "</div>"; }).join("") + cx;
  }
  /* ---------------- MEASURE (how sugar is measured) ---------------- */
  var REF = [ // approximate dipstick glucose pad colours (mg/dL in urine)
    { k: "Negative", lab: "neg", mg: 0, c: [70, 190, 215] }, { k: "Trace", lab: "Trace", mg: 100, c: [110, 190, 170] },
    { k: "1+", lab: "+", mg: 250, c: [120, 170, 110] }, { k: "2+", lab: "++", mg: 500, c: [125, 145, 75] },
    { k: "3+", lab: "+++", mg: 1000, c: [130, 110, 55] }, { k: "4+", lab: "++++", mg: 2000, c: [110, 75, 40] }];
  function rgb(c) { return "rgb(" + c.join(",") + ")"; }
  function refLabel(r) { return r.lab === "neg" ? T("neg") : r.lab; }
  function bloodToLevel(b) { return b < 180 ? 0 : b < 200 ? 1 : b < 250 ? 2 : b < 300 ? 3 : b < 350 ? 4 : 5; }
  function renderMeasure() {
    var h = '<section class="block"><div class="wrap" style="max-width:900px"><h2>' + T("m_title") + "</h2>" +
      '<div class="card reveal"><h3>' + T("m_pan") + "</h3><p>" + T("m_pan_t") + "</p></div>" +
      '<div class="card reveal mt"><h3>' + T("m_strip") + '</h3><div class="eq">Glucose + O₂ —(glucose oxidase)→ Gluconic acid + H₂O₂<br>H₂O₂ + chromogen —(peroxidase)→ coloured product + H₂O</div><p>' + T("m_strip_t") + "</p></div>" +
      '<div class="card reveal mt"><h3>' + T("m_try") + '</h3><div class="strip-wrap"><div style="flex:1;min-width:240px"><label class="t"><b>' + T("m_blood") + ': <span id="bv" class="ltr">100</span> mg/dL</b></label>' +
      '<input type="range" id="bs" min="70" max="400" step="5" value="100"><div class="small ltr" style="display:flex;justify-content:space-between"><span>70</span><span style="color:var(--red)">180 ▲</span><span>400</span></div>' +
      '<div class="alert mt kidney-msg" id="kmsg"></div></div><div class="urine-strip" id="ustrip">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<div class="pad" style="top:' + (14 + i * 34) + 'px;background:' + (i === 2 ? rgb(REF[0].c) : ["#f3e6c4", "#efe9d6", "", "#e9d3a8", "#d9e5c3", "#f1d9b8", "#e8e2cf"][i]) + '"' + (i === 2 ? ' id="gpad"' : "") + "></div>"; }).join("") + "</div>" +
      '<div class="chartbox" style="flex-direction:column">' + REF.map(function (r) { return '<div style="display:flex;align-items:center;gap:6px"><i style="background:' + rgb(r.c) + ';margin:0"></i><span class="ltr">' + refLabel(r) + (r.mg ? " · " + r.mg : "") + "</span></div>"; }).join("") + '</div></div><p class="small">' + T("m_demo") + '</p><div class="alert red">' + T("m_lesson") + "</div></div>" +
      '<div class="card reveal mt"><h3>' + T("m_blood_t") + "</h3><p>" + T("m_blood_tx") + "</p></div>" +
      '<div class="card reveal mt"><h3>' + T("m_ada") + '</h3><div class="tbl"><table><tr><th>' + T("test") + "</th><th>" + T("normal") + "</th><th>" + T("pre") + "</th><th>" + T("dm") + "</th></tr>" +
      "<tr><td>" + T("fpg") + ' (mg/dL)</td><td class="ltr">&lt; 100</td><td class="ltr">100–125</td><td class="ltr">≥ 126</td></tr>' +
      '<tr><td>HbA1c</td><td class="ltr">&lt; 5.7%</td><td class="ltr">5.7–6.4%</td><td class="ltr">≥ 6.5%</td></tr>' +
      "<tr><td>" + T("ogtt") + ' (mg/dL)</td><td class="ltr">&lt; 140</td><td class="ltr">140–199</td><td class="ltr">≥ 200</td></tr>' +
      "<tr><td>" + T("rand_sym") + ' (mg/dL)</td><td>—</td><td>—</td><td class="ltr">≥ 200</td></tr></table></div><p class="small">ADA Standards of Care in Diabetes — 2026, Section 2</p></div></div></section>';
    $("#p-measure").innerHTML = h;
    var upd = function () {
      var b = +$("#bs").value, lv = bloodToLevel(b), pad = $("#gpad"), m = $("#kmsg");
      $("#bv").textContent = b; pad.style.background = rgb(REF[lv].c); pad.style.transition = "background .5s";
      m.className = "alert mt kidney-msg " + (lv ? "red" : "green"); m.innerHTML = "<b>" + refLabel(REF[lv]) + "</b>" + T(lv ? "m_above" : "m_below");
    };
    $("#bs").oninput = upd; upd();
  }

  /* ---------------- Teachable Machine loader ---------------- */
  var TM = {}, tmLibs = null;
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function tmModel(name) {
    if (TM[name] !== undefined) return Promise.resolve(TM[name]);
    var base = "models/" + name + "/";
    return fetch(base + "model.json", { method: "GET" }).then(function (r) { if (!r.ok) throw 0; }).then(function () {
      tmLibs = tmLibs || loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js").then(function () { return loadScript("https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8/dist/teachablemachine-image.min.js"); });
      return tmLibs;
    }).then(function () { return window.tmImage.load(base + "model.json", base + "metadata.json"); })
      .then(function (m) { TM[name] = m; return m; }, function () { TM[name] = null; return null; });
  }
  function tmPredict(m, el) { return m.predict(el).then(function (ps) { ps.sort(function (a, b) { return b.probability - a.probability; }); return ps[0]; }); }

  /* ---------------- STRIP READER ---------------- */
  function lab(c) {
    var r = c.map(function (v) { v /= 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; });
    var x = (r[0] * .4124 + r[1] * .3576 + r[2] * .1805) / .95047, y = r[0] * .2126 + r[1] * .7152 + r[2] * .0722, z = (r[0] * .0193 + r[1] * .1192 + r[2] * .9505) / 1.08883;
    var f = function (t) { return t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  }
  function dE(a, b) { a = lab(a); b = lab(b); return Math.sqrt(Math.pow((a[0] - b[0]) * .5, 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)); }
  function renderStrip() {
    $("#p-strip").innerHTML = '<section class="block"><div class="wrap" style="max-width:900px"><h2>' + T("sr_title") + "</h2><p>" + T("sr_intro") + '</p><div class="card">' +
      '<label class="btn">📷 ' + T("sr_upload") + '<input type="file" accept="image/*" capture="environment" id="sfile" hidden></label>' +
      '<div class="preview mt"><canvas class="pick" id="scv" width="10" height="10" style="display:none"></canvas><div id="sres" style="flex:1;min-width:240px"></div></div>' +
      '<div class="chartbox mt">' + REF.map(function (r) { return '<div><i style="background:' + rgb(r.c) + '"></i><span class="ltr">' + refLabel(r) + "</span></div>"; }).join("") + '</div><p class="small center">' + T("sr_note") + "</p></div></div></section>";
    var img = new Image(), cv = $("#scv"), ctx = cv.getContext("2d");
    $("#sfile").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var u = URL.createObjectURL(f);
      img.onload = function () { var w = Math.min(520, img.width), s = w / img.width; cv.width = w; cv.height = img.height * s; ctx.drawImage(img, 0, 0, cv.width, cv.height); cv.style.display = "block"; $("#sres").innerHTML = '<div id="sgem"></div><div class="alert amber mt">' + T("sr_tap") + "</div>"; stripAI(); };
      img.src = u;
    };

    var SPROMPT = "This is a photo of a urine test strip (dipstick), possibly next to the colour chart on its bottle. Find the GLUCOSE pad and compare its colour with the glucose row of the chart if visible. " +
      "Return ONLY JSON: {\"readable\":true|false,\"level\":\"Negative|Trace|1+|2+|3+|4+\",\"mgdl\":number|null,\"confidence\":\"high|medium|low\",\"ar\":\"one short sentence in simple Omani Arabic explaining the result\",\"en\":\"same in English\",\"note\":\"short reason if not readable\"}. " +
      "Typical glucose pad colours: blue/turquoise = negative, green = trace/1+, olive/brown = 2+ to 4+. If you cannot see a strip clearly, set readable=false. Never diagnose; urine glucose only suggests a blood test.";
    function stripAI() {
      var box = $("#sgem"); if (!box) return;
      if (!(window.GR_VISION && window.GR_AI_ON && window.GR_AI_ON())) return;
      box.innerHTML = '<div class="card" style="background:var(--bg2)"><b>🤖 Gemini</b><div class="small"><span class="spinner"></span> ' + (L ? "The AI is reading the glucose pad…" : "الذكاء الاصطناعي يقرأ مربع الجلوكوز…") + "</div></div>";
      var big = document.createElement("canvas"), k = Math.min(1, 1400 / Math.max(img.width, img.height)); big.width = img.width * k; big.height = img.height * k; big.getContext("2d").drawImage(img, 0, 0, big.width, big.height);
      window.GR_VISION(big.toDataURL("image/jpeg", .85).split(",")[1], SPROMPT).then(function (o) {
        if (!o.readable) { box.innerHTML = '<div class="alert doc"><b>🤖 Gemini</b>' + (L ? "Couldn't see the strip clearly. Retake the photo in daylight, flat, with the bottle chart next to it, or tap the pad yourself below." : "ما قدرت أشوف الشريط بوضوح. صوّره في ضوء النهار وهو مستوي وجنبه جدول الألوان اللي على العلبة، أو اضغط على المربع بنفسك تحت.") + "</div>"; return; }
        var neg = /neg/i.test(o.level);
        box.innerHTML = '<div class="card" style="background:var(--bg2)"><b>🤖 Gemini</b><div style="font-size:22px;font-weight:800" class="ltr">' + esc(o.level) + (o.mgdl ? ' <span class="small">~' + esc(o.mgdl) + " mg/dL</span>" : "") + '</div><div class="small">' + (L ? "Confidence" : "الثقة") + ': <span class="ltr">' + esc(o.confidence || "?") + "</span></div><div>" + esc(L ? o.en : o.ar) + "</div></div>" +
          '<div class="alert ' + (neg ? "green" : "red") + ' mt">' + T(neg ? "sr_neg" : "sr_pos") + "</div>";
      }, function (e) { console.warn("Gemini strip:", e); box.innerHTML = ""; });
    }
    cv.onclick = function (e) {
      var r = cv.getBoundingClientRect(), x = Math.round((e.clientX - r.left) * cv.width / r.width), y = Math.round((e.clientY - r.top) * cv.height / r.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      var R = Math.max(4, Math.round(cv.width / 90)), d = ctx.getImageData(Math.max(0, x - R), Math.max(0, y - R), 2 * R + 1, 2 * R + 1).data, px = [];
      for (var i = 0; i < d.length; i += 4) { var mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); px.push([mx ? (mx - mn) / mx : 0, d[i], d[i + 1], d[i + 2]]); }
      px.sort(function (a, b) { return b[0] - a[0]; });
      var keep = px.slice(0, Math.max(5, Math.round(px.length * .35))), c = [1, 2, 3].map(function (j) { return Math.round(keep.reduce(function (s2, p2) { return s2 + p2[j]; }, 0) / keep.length); });
      ctx.strokeStyle = "#A32D2D"; ctx.lineWidth = 3; ctx.strokeRect(x - 9, y - 9, 18, 18);
      var ds = REF.map(function (rf, i) { return [i, dE(c, rf.c)]; }).sort(function (a, b) { return a[1] - b[1]; }), best = ds[0];
      var colorIdx = best[0], unsure = best[1] > 20;
      var h = '<div class="card" style="background:var(--bg2)"><b>' + T("sr_color") + '</b><div style="display:flex;align-items:center;gap:10px;margin:6px 0"><i style="width:34px;height:26px;border-radius:5px;display:inline-block;background:' + rgb(c) + '"></i>→ <i style="width:34px;height:26px;border-radius:5px;display:inline-block;background:' + rgb(REF[colorIdx].c) + '"></i> <b class="ltr" style="font-size:20px">' + refLabel(REF[colorIdx]) + '</b></div><div class="small">' + T("sr_est") + ': <span class="ltr">' + (REF[colorIdx].mg ? "~" + REF[colorIdx].mg + " mg/dL" : "0") + "</span> · ΔE <span class=\"ltr\">" + best[1].toFixed(0) + '</span></div></div><div id="sai" class="card mt" style="background:var(--bg2)"><b>' + T("sr_ai") + '</b><div class="small"><span class="spinner"></span> ' + T("sr_ai_load") + '</div></div><div id="sverdict"></div>';
      $("#sres").innerHTML = h;
      var verdict = function (aiIdx, aiProb) {
        var bad = unsure || (aiIdx !== null && (aiProb < .7 || Math.abs(aiIdx - Math.min(colorIdx, 4)) > 1));
        var v = bad ? '<div class="alert doc mt"><b>⚕ ' + T("sr_unsure") + "</b>" + T("sr_unsure_t") + "</div>" : "";
        v += '<div class="alert ' + (colorIdx ? "red" : "green") + ' mt">' + T(colorIdx ? "sr_pos" : "sr_neg") + "</div>";
        $("#sverdict").innerHTML = v;
      };
      tmModel("strip").then(function (m) {
        if (!m) { $("#sai").innerHTML = "<b>" + T("sr_ai") + '</b><div class="small">' + T("sr_ai_off") + "</div>"; verdict(null); return; }
        return tmPredict(m, cv).then(function (top) {
          var order = ["Negative", "Trace", "1+", "2+", "3+"], idx = order.indexOf(top.className);
          $("#sai").innerHTML = "<b>" + T("sr_ai") + '</b><div style="font-size:20px" class="ltr">' + esc(top.className) + '</div><div class="small">' + T("sr_conf") + ': <span class="ltr">' + Math.round(top.probability * 100) + "%</span></div>";
          verdict(idx < 0 ? null : idx, top.probability);
        });
      });
    };
  }

  /* ---------------- MEDICINE CHECKER ---------------- */
  function norm(s) { return String(s).toLowerCase().replace(/[ً-ٟـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^a-z0-9؀-ۿ+ ]/g, " ").replace(/\s+/g, " ").trim(); }
  function lev(a, b) { var m = [], i, j; for (i = 0; i <= b.length; i++) m[i] = [i]; for (j = 0; j <= a.length; j++) m[0][j] = j;
    for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (b[i - 1] === a[j - 1] ? 0 : 1)); return m[b.length][a.length]; }
  function findMed(q, strict) {
    q = norm(q); if (q.length < 3) return null; var words = q.split(" "), best = null, bestScore = 99;
    window.MEDS.forEach(function (m) {
      m.a.forEach(function (a) {
        a = norm(a); if (a.length < 3) return;
        var s = 99;
        if (q === a) s = 0; else if ((" " + q + " ").indexOf(" " + a + " ") >= 0) s = 0.5;
        else if (!strict && a.indexOf(q) === 0 && q.length >= 4) s = 1;
        else if (a.length >= 5) words.forEach(function (w) { if (w.length >= 5) { var d = lev(w, a); if (d <= (strict ? 1 : 2)) s = Math.min(s, 1 + d); } });
        if (s < bestScore) { bestScore = s; best = m; }
      });
    });
    return best;
  }
  var EFF = { raise: ["r", "🔺"], lower: ["a", "🔻"], mask: ["a", "⚠️"], mixed: ["a", "↕"], none: ["g", "✅"], caution: ["a", "⚠️"] };
  function medCard(m, how) {
    var e = EFF[m.e];
    return '<div class="card mt"><div class="small">' + (how || "") + '</div><h3>' + esc(m.n[L ? 0 : 1]) + ' <span class="small ltr">' + esc(m.n[L ? 1 : 0]) + '</span></h3><span class="pill ' + e[0] + '">' + e[1] + " " + T("eff_" + m.e) + '</span><p class="mt"><b>' + T("md_why") + "</b> " + m.t[L] + '</p><div class="small">' + T("md_src") + ": " +
      m.src.map(function (s) { var x = window.MED_SRC[s]; return x[1].charAt(0) === "#" ? esc(x[0]) : '<a href="' + x[1] + '" target="_blank" rel="noopener">' + esc(x[0]) + "</a>"; }).join(" · ") + "</div>" + glucoseContext(m.e) + '<div class="alert amber mt">' + T("md_safety") + "</div></div>";
  }

  /* ---------------- medicine advice based on the latest glucose-log reading ---------------- */
  function glucoseContext(eff, fda) {
    var log = (function () { try { return JSON.parse(localStorage.getItem("gr_log") || "[]"); } catch (e) { return memLog; } })();
    if (!log.length) return '<div class="alert mt" style="background:var(--bg2);border-color:var(--line)">📈 ' + T("cx_none") + ' <a href="#log">' + T("nav_log") + "</a></div>";
    var last = log.reduce(function (a, b) { return b.ts >= a.ts ? b : a; }), v = last.v, old = Date.now() - last.ts > 864e5;
    var st = v < 70 ? "low" : v > 180 ? "high" : "norm", e = eff === "nolabel" || eff === "none" ? "neutral" : eff === "caution" ? "raise" : eff;
    var key = e === "neutral" ? "cx_neutral" : e === "mixed" ? "cx_mixed" : (fda && e === "lower" && st !== "low") ? "cx_fda_lower" : "cx_" + st + "_" + e;
    if (!window.STR[key]) key = st === "norm" && e === "mask" ? "cx_norm_lower" : "cx_mixed";
    var cls = (st === "low" && e !== "neutral") || (st === "high" && e === "raise") ? "doc" : (st === "high" && e === "lower" && !fda) ? "green" : e === "neutral" ? "green" : "amber";
    var d = new Date(last.ts), when = d.toLocaleDateString(L ? "en-GB" : "ar-OM", { day: "numeric", month: "short" }) + " " + d.toTimeString().slice(0, 5);
    return '<div class="alert ' + cls + ' mt"><b>' + (cls === "doc" ? "⚕ " : "📈 ") + T("cx_title") + '</b><div class="small">' + T("cx_last") + ' <span class="ltr" style="font-weight:800">' + v + ' mg/dL</span> · <span class="ltr">' + when + "</span> " + (old ? T("cx_old") : "") +
      "</div><div style=\"margin-top:6px\">" + T(key) + '</div><div class="small" style="margin-top:6px"><b style="display:inline">⚕ ' + T("cx_doc") + "</b></div></div>";
  }
  function notFound(title, txt, extraHtml) { return '<div class="alert doc mt"><b>⚕ ' + T(title) + "</b>" + T(txt) + (extraHtml || "") + "</div>"; }

  /* ---------------- openFDA live label search (250K+ official labels) ---------------- */
  var FDA_FIELDS = ["boxed_warning", "warnings_and_cautions", "warnings", "precautions", "adverse_reactions", "drug_interactions", "do_not_use", "ask_doctor", "stop_use"];
  var RX = { mask: /mask\w*[^.]{0,60}hypoglyc|hypoglyc[^.]{0,60}mask/i, hypo: /hypoglyc|low blood (sugar|glucose)|decrease\w* (in )?blood (glucose|sugar)/i,
    hyper: /hyperglyc|increase\w* (in )?blood (glucose|sugar)|elevat\w* (blood )?glucose|loss of glyc\w* control|new.onset diabetes|worsen\w* (of )?(glyc|diabet)/i };
  function fdaLookup(q) {
    q = String(q).trim().replace(/["\\]/g, ""); if (!/^[a-z0-9 \-]{3,40}$/i.test(q)) return Promise.resolve(null);
    var search = 'openfda.brand_name:"' + q + '" openfda.generic_name:"' + q + '"';
    return fetch("https://api.fda.gov/drug/label.json?search=" + encodeURIComponent(search) + "&limit=1").then(function (r) {
      if (r.status === 404) return null; if (!r.ok) throw new Error("fda"); return r.json();
    }).then(function (j) {
      if (!j || !j.results || !j.results.length) return null;
      var d = j.results[0], o = d.openfda || {}, text = FDA_FIELDS.map(function (f) { return (d[f] || []).join(" "); }).join(" ");
      var sents = text.split(/(?<=[.;])\s+/), hits = { mask: [], hypo: [], hyper: [] };
      sents.forEach(function (x) { if (RX.mask.test(x)) { if (hits.mask.length < 3) hits.mask.push(x.trim()); return; } ["hypo", "hyper"].forEach(function (k) { if (RX[k].test(x) && hits[k].length < 3) hits[k].push(x.trim()); }); });
      var e = hits.hypo.length && hits.hyper.length ? "mixed" : hits.hyper.length ? "raise" : hits.hypo.length ? "lower" : hits.mask.length ? "mask" : "nolabel";
      var ex = (e === "lower" ? hits.hypo : e === "raise" ? hits.hyper : e === "mask" ? hits.mask : hits.hyper.concat(hits.hypo)).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 2).map(function (x) { return x.length > 260 ? x.slice(0, 257) + "…" : x; });
      return { brand: (o.brand_name || [q])[0], generic: (o.generic_name || [""])[0], setid: d.set_id, e: e, ex: ex };
    });
  }
  function fdaCard(f, how) {
    var e = f.e === "nolabel" ? ["g", "📄"] : EFF[f.e];
    return '<div class="card mt"><div class="small">' + (how || "") + " " + T("md_fda_src") + '</div><h3 class="ltr" style="text-align:start">' + esc(f.brand) + (f.generic ? ' <span class="small">(' + esc(f.generic) + ")</span>" : "") + '</h3><span class="pill ' + e[0] + '">' + e[1] + " " + T(f.e === "nolabel" ? "eff_nolabel" : "fda_" + f.e) + "</span>" +
      (f.ex.length ? f.ex.map(function (x) { return '<blockquote class="ltr small" style="text-align:left;border-left:3px solid var(--red-200);margin:10px 0;padding:4px 10px;color:var(--ink)">“' + esc(x) + "”</blockquote>"; }).join("") : '<p class="small">' + T("md_fda_none") + "</p>") +
      glucoseContext(f.e, true) + (f.setid ? '<a class="small" target="_blank" rel="noopener" href="https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=' + encodeURIComponent(f.setid) + '">' + T("md_label") + "</a>" : "") +
      '<div class="alert doc mt"><b>⚕ ' + T("doc_title") + "</b>" + T("md_fda_auto") + '</div><div class="alert amber">' + T("md_safety") + "</div></div>";
  }

  /* ---------------- Gemini: identify any medicine (typed name in Arabic/English, or a photo of the box) ---------------- */
  function TT(a) { return a[L]; }
  function aiOn() { return !!(window.GR_VISION && window.GR_AI_ON && window.GR_AI_ON()); }
  var MED_PROMPT = "You help a diabetes-awareness website in Oman. INPUT. Identify the medicine. " +
    "Return ONLY JSON: {\"found\":true|false,\"brand\":\"brand name as written\",\"active\":[\"active ingredient generic name in English\"],\"strength\":\"e.g. 500 mg or empty\"," +
    "\"effect\":\"raise|lower|mask|mixed|none|unknown\",\"ar\":\"2 short sentences in simple Omani Arabic: what the medicine is for and how it can affect blood sugar\",\"en\":\"same in English\"," +
    "\"tip_ar\":\"one practical safety tip for a person with diabetes, in simple Omani Arabic\",\"tip_en\":\"same in English\"}. " +
    "effect meaning: raise = can raise blood glucose (e.g. steroids, some decongestants, thiazides); lower = can lower blood glucose / cause hypoglycemia (diabetes medicines, some antibiotics); " +
    "mask = can hide symptoms of low sugar (beta-blockers); mixed = both; none = no known meaningful effect at normal doses; unknown = not sure. Base it on official drug labels. " +
    "Never give doses or tell anyone to start or stop a medicine. If it is not a medicine or you cannot read/identify the active ingredient, set found=false.";
  function aiMedCard(o, how) {
    var eff = EFF[o.effect] ? o.effect : null, e = eff ? EFF[eff] : ["a", "❔"];
    return '<div class="card mt"><div class="small">' + (how || "") + '</div><h3><span class="ltr">' + esc(o.brand || (o.active || []).join(", ")) + "</span>" +
      ((o.active || []).length ? ' <span class="small ltr">(' + esc(o.active.join(" + ")) + (o.strength ? " " + esc(o.strength) : "") + ")</span>" : "") + "</h3>" +
      '<span class="pill ' + e[0] + '">' + e[1] + " " + (eff ? T("eff_" + eff) : TT(["التأثير على السكر غير مؤكد", "Effect on sugar uncertain"])) + "</span>" +
      '<p class="mt"><b>' + T("md_why") + "</b> " + esc(L ? o.en : o.ar) + "</p>" + ((L ? o.tip_en : o.tip_ar) ? '<div class="alert amber">💡 ' + esc(L ? o.tip_en : o.tip_ar) + "</div>" : "") +
      glucoseContext(eff || "mixed", true) + '<div id="aifda"></div><div class="alert doc mt"><b>⚕ ' + T("doc_title") + "</b>" + TT(["هذا الشرح من الذكاء الاصطناعي وقد يخطئ. تأكد من الصيدلاني أو الطبيب، ولا توقف أو تغيّر أي دواء بنفسك.", "This explanation is AI-generated and can be wrong. Confirm with your pharmacist or doctor, and never stop or change a medicine yourself."]) + "</div></div>";
  }
  // b64 = photo (or null), q = typed text. onFail = what to do if Gemini is unavailable.
  function aiMed(b64, q, onFail) {
    $("#mres").innerHTML = '<div class="mt"><span class="spinner"></span> ' + TT(b64 ? ["الذكاء الاصطناعي يقرأ علبة الدواء…", "The AI is reading the medicine box…"] : ["الذكاء الاصطناعي يبحث عن الدواء…", "The AI is looking up the medicine…"]) + "</div>";
    var input = b64 ? "This is a photo of a medicine box, strip or leaflet. Read the brand name and especially the ACTIVE INGREDIENT printed on it" : "The user typed this medicine name (it may be Arabic, a brand sold in Oman/GCC, or misspelled): \"" + String(q).slice(0, 80) + "\"";
    window.GR_VISION(b64, MED_PROMPT.replace("INPUT", input)).then(function (o) {
      var tag = "🤖 Gemini" + (b64 ? TT([" قرأ من الصورة", " read from the photo"]) : "");
      if (!o || !o.found) { $("#mres").innerHTML = notFound(b64 ? "md_ocrfail" : "md_notfound", b64 ? "md_ocrfail_t" : "md_notfound_t"); return; }
      var act = (o.active || []).join(" "), local = findMed(act, true) || findMed(o.brand || "", true);
      if (local) { $("#mres").innerHTML = medCard(local, tag + ': <span class="ltr">' + esc(o.brand || "") + (act ? " (" + esc(act) + ")" : "") + "</span>"); return; }
      $("#mres").innerHTML = aiMedCard(o, tag);
      // add the official FDA label quotes under the AI explanation when we can find them
      var gname = (o.active || [])[0] || o.brand;
      if (gname) fdaLookup(gname).then(function (f) {
        if (!f || !$("#aifda")) return;
        $("#aifda").innerHTML = '<div class="small mt"><b>' + T("md_fda_src") + "</b></div>" + f.ex.map(function (x) { return '<blockquote class="ltr small" style="text-align:left;border-left:3px solid var(--red-200);margin:8px 0;padding:4px 10px;color:var(--ink)">“' + esc(x) + "”</blockquote>"; }).join("") +
          (f.setid ? '<a class="small" target="_blank" rel="noopener" href="https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=' + encodeURIComponent(f.setid) + '">' + T("md_label") + "</a>" : "");
      }, function () {});
    }, function (err) { console.warn("Gemini meds:", err); onFail(); });
  }
  function searchFDA(q, how) {
    var arabic = /[\u0600-\u06ff]/.test(q);
    if (arabic) { $("#mres").innerHTML = notFound("md_notfound", "md_notfound_t", '<div class="small mt">' + T("md_ar_hint") + "</div>"); return; }
    $("#mres").innerHTML = '<div class="mt"><span class="spinner"></span> ' + T("md_fda_load") + "</div>";
    fdaLookup(q).then(function (f) { $("#mres").innerHTML = f ? fdaCard(f, how) : notFound("md_notfound", "md_notfound_t"); },
      function () { $("#mres").innerHTML = notFound("md_notfound", "md_notfound_t", '<div class="small mt">' + T("md_fda_fail") + "</div>"); });
  }
  function renderMeds() {
    var chips = ["Panadol", "BBC", "Prednisolone", "Actifed", "Amaryl", "Inderal", "Glucophage", "Ventolin", "Lipitor", "Brufen"];
    $("#p-meds").innerHTML = '<section class="block"><div class="wrap" style="max-width:900px"><h2>' + T("md_title") + "</h2><p>" + T("md_intro") + '</p><p class="small">' + T("md_count") + '</p><div class="alert amber">' + T("md_safety") + '</div><div class="card">' +
      '<div class="row" style="align-items:flex-end"><div class="q" style="flex:2"><label class="t">' + T("md_type") + '</label><input type="text" id="mq" style="max-width:none" placeholder="Panadol, بنادول…"></div><div class="q" style="flex:0"><button class="btn" id="mgo">' + T("md_search") + "</button></div></div>" +
      '<label class="btn ghost">📷 ' + T("md_photo") + '<input type="file" accept="image/*" capture="environment" id="mfile" hidden></label>' +
      '<div class="alert amber mt" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 220 130" width="220" height="130" role="img" aria-label="' + T("md_tip_ex") + '" style="flex:none;direction:ltr">' +
        '<rect x="10" y="14" width="200" height="104" rx="8" fill="#fff" stroke="#b4b2a9" stroke-width="2"/><rect x="10" y="14" width="200" height="26" rx="8" fill="#378ADD"/><rect x="10" y="32" width="200" height="8" fill="#378ADD"/>' +
        '<text x="22" y="32" font-size="13" font-weight="700" fill="#fff" font-family="Arial">PAIN RELIEF</text><text x="22" y="58" font-size="10" fill="#5f5e5a" font-family="Arial">Tablets · 24</text>' +
        '<text x="22" y="86" font-size="16" font-weight="700" fill="#2c2c2a" font-family="Arial">Paracetamol 500 mg</text><text x="22" y="106" font-size="9" fill="#888780" font-family="Arial">Film-coated tablets</text>' +
        '<ellipse cx="96" cy="80" rx="88" ry="19" fill="none" stroke="#E24B4A" stroke-width="3" stroke-dasharray="6 3"><animate attributeName="stroke-dashoffset" from="0" to="18" dur="1s" repeatCount="indefinite"/></ellipse></svg>' +
        '<div style="flex:1;min-width:220px"><b>📸 ' + T("md_tip_t") + '</b>' + T("md_tip") + '<div class="small" style="margin-top:4px">' + T("md_tip_ex") + "</div></div></div>" +
      '<div class="mt small">' + T("md_list") + ": " + chips.map(function (c) { return '<button class="lang chip" style="margin:3px;font-weight:500">' + c + "</button>"; }).join("") + "</div>" +
      '<canvas id="mcv" style="display:none;max-width:280px;border-radius:12px;margin-top:12px"></canvas><div id="mres"></div></div></div></section>';
    var go = function () { var q = $("#mq").value.trim(), m = findMed(q); if (m) $("#mres").innerHTML = medCard(m); else if (q && aiOn()) aiMed(null, q, function () { searchFDA(q); }); else if (q) searchFDA(q); else $("#mres").innerHTML = ""; };
    $("#mgo").onclick = go; $("#mq").onkeydown = function (e) { if (e.key === "Enter") go(); };
    $$(".chip").forEach(function (b) { b.onclick = function () { $("#mq").value = b.textContent; go(); }; });
    $("#mfile").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var img = new Image(), cv = $("#mcv");
      img.onload = function () {
        var w = Math.min(640, img.width), s = w / img.width; cv.width = w; cv.height = img.height * s; cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); cv.style.display = "block";
        var offline = function () { $("#mres").innerHTML = '<div class="mt"><span class="spinner"></span> ' + T("sr_ai_load") + "</div>"; tmModel("meds").then(function (m) {
          if (!m) return null;
          return tmPredict(m, cv).then(function (top) {
            if (top.className === "Other") return { html: notFound("md_other", "md_ocrfail_t") };
            var med = window.MEDS.filter(function (x) { return x.tm === top.className; })[0], pc = Math.round(top.probability * 100);
            if (!med) return null;
            if (top.probability < .75) return { html: notFound("md_tm_low", "md_ocrfail_t", '<div class="small">' + esc(top.className) + ' — <span class="ltr">' + pc + "%</span></div>") };
            return { html: medCard(med, "🤖 " + T("md_tm") + ' (<span class="ltr">' + pc + "%</span>)") };
          });
        }).then(function (res) { if (res) { $("#mres").innerHTML = res.html; return; } runOCR(cv); }); };
        if (aiOn()) { var big = document.createElement("canvas"), k = Math.min(1, 1400 / Math.max(img.width, img.height)); big.width = img.width * k; big.height = img.height * k; big.getContext("2d").drawImage(img, 0, 0, big.width, big.height);
          aiMed(big.toDataURL("image/jpeg", .85).split(",")[1], null, offline); } else offline();
      };
      img.src = URL.createObjectURL(f);
    };
  }
  var ocrLib = null;
  function runOCR(cv) {
    $("#mres").innerHTML = '<div class="mt"><span class="spinner"></span> ' + T("md_ocr") + "</div>";
    ocrLib = ocrLib || loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
    ocrLib.then(function () { return window.Tesseract.recognize(cv, "eng"); }).then(function (r) {
      var txt = (r.data.text || "").replace(/\s+/g, " ").trim(), m = null;
      txt.split(" ").forEach(function (w) { if (!m && w.length >= 4) m = findMed(w, true); });
      if (!m && txt) m = findMed(txt, true);
      var shown = '<div class="small mt">' + T("md_read") + ' <span class="ltr">' + esc(txt.slice(0, 120) || "—") + "</span></div>";
      if (m) { $("#mres").innerHTML = shown + medCard(m, "🔤 OCR"); return; }
      var words = txt.split(" ").filter(function (w) { return /^[a-z]{5,}$/i.test(w); }).sort(function (a, b) { return b.length - a.length; }).slice(0, 4);
      (function tryNext(i) {
        if (i >= words.length) { $("#mres").innerHTML = shown + notFound("md_ocrfail", "md_ocrfail_t"); return; }
        $("#mres").innerHTML = shown + '<div class="mt"><span class="spinner"></span> ' + T("md_fda_load") + "</div>";
        fdaLookup(words[i]).then(function (f) { if (f) $("#mres").innerHTML = shown + fdaCard(f, "🔤 OCR ·"); else tryNext(i + 1); }, function () { $("#mres").innerHTML = shown + notFound("md_ocrfail", "md_fda_fail"); });
      })(0);
    }, function () { $("#mres").innerHTML = notFound("md_ocrfail", "md_offline"); });
  }

  /* ---------------- GLUCOSE LOG ---------------- */
  var store = { get: function () { try { return JSON.parse(localStorage.getItem("gr_log") || "[]"); } catch (e) { return memLog; } }, set: function (v) { memLog = v; try { localStorage.setItem("gr_log", JSON.stringify(v)); } catch (e) {} } }, memLog = [];
  function inTarget(e) { return e.t <= 1 ? e.v >= 80 && e.v <= 130 : e.t === 2 ? e.v >= 70 && e.v < 180 : e.v >= 70 && e.v <= 180; }
  function renderLog() {
    var lt = window.STR.lt[L], now = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    $("#p-log").innerHTML = '<section class="block"><div class="wrap" style="max-width:900px"><h2>' + T("lg_title") + "</h2><p>" + T("lg_intro") + '</p><div class="card"><div class="row" style="align-items:flex-end">' +
      '<div class="q"><label class="t">' + T("lg_val") + '</label><input type="number" id="lv" step="0.1"></div><div class="q"><label class="t">' + T("unit") + '</label><select id="lu"><option value="mg">mg/dL</option><option value="mmol">mmol/L</option></select></div>' +
      '<div class="q"><label class="t">' + T("lg_type") + '</label><select id="lt">' + lt.map(function (t, i) { return '<option value="' + i + '">' + t + "</option>"; }).join("") + "</select></div>" +
      '<div class="q"><label class="t">' + T("lg_time") + '</label><input type="datetime-local" id="lw" value="' + now + '"></div></div><div class="err" id="lerr"></div><button class="btn" id="ladd">+ ' + T("lg_add") + '</button><p class="small mt">' + T("lg_targets") + '</p></div><div id="lalerts"></div><div id="lsum"></div><div class="card mt" id="lchart"></div><div id="ltable"></div>' +
      '<div class="card mt noprint" style="background:#E8F6EC;border-color:#9FD8B0"><b>📲 ' + (L ? "Send my readings on WhatsApp" : "أرسل قراءاتي على واتساب") + '</b><div class="small">' + (L ? "To your doctor or a family member. The number is saved on this device so you type it only once." : "لطبيبك أو لأحد من أهلك. الرقم ينحفظ في جهازك عشان ما تكتبه كل مرة.") + "</div>" +
      '<div class="row mt" style="align-items:flex-end"><div class="q" style="flex:2"><label class="t">' + (L ? "WhatsApp number" : "رقم الواتساب") + '</label><input type="tel" id="waNum" dir="ltr" placeholder="+968 9xxxxxxx" value="' + esc(waNum()) + '"></div>' +
      '<div class="q" style="flex:0"><button class="btn" id="waSend" style="background:#25D366;border-color:#25D366">📲 ' + (L ? "Send" : "أرسل") + '</button></div></div><div class="err" id="waErr"></div></div>' +
      '<div class="mt noprint"><button class="btn ghost sm" onclick="window.print()">' + T("print") + '</button> <button class="btn ghost sm" id="lclr">' + T("lg_clear") + "</button></div></div></section>";
    $("#ladd").onclick = function () {
      var v = parseFloat($("#lv").value), k = $("#lu").value === "mmol" ? 18 : 1, mg = Math.round(v * k), err = $("#lerr"); err.textContent = ""; $("#lalerts").innerHTML = "";
      if (!(v > 0)) { err.textContent = T("lg_e"); return; }
      if (mg < 20 || mg > 600) { $("#lalerts").innerHTML = notFound("lg_odd", "lg_odd_t"); return; }
      var log = store.get(); log.push({ v: mg, t: +$("#lt").value, ts: new Date($("#lw").value || Date.now()).getTime() }); log.sort(function (a, b) { return a.ts - b.ts; });
      store.set(log); $("#lv").value = ""; drawLog(mg);
      if (window.GR_ON_LOG) window.GR_ON_LOG(log, true);
    };
    $("#lclr").onclick = function () { if (confirm(T("lg_sure"))) { store.set([]); drawLog(); if (window.GR_ON_LOG) window.GR_ON_LOG([], false); } };
    $("#waNum").onchange = function () { saveWa($("#waNum").value); };
    $("#waSend").onclick = function () {
      var n = saveWa($("#waNum").value).replace(/^\+/, "").replace(/^00/, ""); $("#waErr").textContent = "";
      if (/^[79]\d{7}$/.test(n)) n = "968" + n; // Omani number typed without country code
      if (n.length < 8) { $("#waErr").textContent = L ? "Type the WhatsApp number first." : "اكتب رقم الواتساب أول."; $("#waNum").focus(); return; }
      var log = store.get(); if (!log.length) { $("#waErr").textContent = L ? "Add a reading first." : "سجّل قراءة أول."; return; }
      location.href = "https://wa.me/" + n + "?text=" + encodeURIComponent(waText(log));
    };
  }
  function waNum() { try { return localStorage.getItem("gr_wa_log") || localStorage.getItem("gr_family") || ""; } catch (e) { return ""; } }
  function saveWa(v) { var n = String(v || "").replace(/[^\d+]/g, ""); try { if (n) localStorage.setItem("gr_wa_log", n); } catch (e) {} return n; }
  function waText(log) {
    var lt = window.STR.lt[L], last = log[log.length - 1], week = log.filter(function (e) { return e.ts > Date.now() - 7 * 864e5; }), src = week.length ? week : log;
    var avg = Math.round(src.reduce(function (a, e) { return a + e.v; }, 0) / src.length), lows = src.filter(function (e) { return e.v < 70; }).length, highs = src.filter(function (e) { return e.v > 250; }).length;
    var df = function (d) { return d.toLocaleDateString(L ? "en-GB" : "ar-OM", { day: "numeric", month: "short" }) + " " + d.toTimeString().slice(0, 5); };
    var lines = [L ? "🩸 My blood sugar readings (GlucoRisk Oman)" : "🩸 قراءات السكر حقي (GlucoRisk Oman)", "",
      (L ? "Latest: " : "آخر قراءة: ") + last.v + " mg/dL — " + lt[last.t] + " — " + df(new Date(last.ts)),
      (L ? "Average (" : "المعدل (") + (week.length ? (L ? "last 7 days" : "آخر 7 أيام") : (L ? "all" : "الكل")) + "): " + avg + " mg/dL · " + (L ? src.length + " readings" : "عدد القراءات: " + src.length),
      (L ? "Low (<70): " : "هبوط (أقل من 70): ") + lows + " · " + (L ? "Very high (>250): " : "ارتفاع شديد (أكثر من 250): ") + highs, "", L ? "Recent readings:" : "آخر القراءات:"];
    log.slice(-10).reverse().forEach(function (e) { lines.push("• " + df(new Date(e.ts)) + " — " + e.v + " mg/dL (" + lt[e.t] + ")" + (e.v < 70 ? " ⚠️" : e.v > 250 ? " 🔺" : "")); });
    lines.push("", L ? "Sent from GlucoRisk Oman: " : "أُرسلت من GlucoRisk Oman: ", "https://sakereyad123-a11y.github.io/glucorisk-oman/");
    return lines.join("\n");
  }
  function drawLog(latest) {
    if (!$("#lchart")) return;
    var log = store.get(), lt = window.STR.lt[L], al = "";
    if (latest !== undefined) {
      if (latest < 54) al += '<div class="alert doc mt"><b>⚕ ' + T("lg_severe") + "</b>" + T("lg_severe_t") + "</div>";
      else if (latest < 70) al += '<div class="alert red mt"><b>' + T("lg_hypo") + "</b>" + T("lg_hypo_t") + "</div>";
    }
    var week = log.filter(function (e) { return e.ts > Date.now() - 7 * 864e5; });
    if (week.filter(function (e) { return e.v > 250; }).length >= 2) al += '<div class="alert doc mt"><b>⚕ ' + T("lg_high") + "</b>" + T("lg_high_t") + "</div>";
    $("#lalerts").innerHTML = al;
    if (!log.length) { $("#lchart").innerHTML = '<p class="center small">' + T("lg_empty") + "</p>"; $("#lsum").innerHTML = $("#ltable").innerHTML = ""; return; }
    var avg = log.reduce(function (s, e) { return s + e.v; }, 0) / log.length, inn = log.filter(inTarget).length;
    $("#lsum").innerHTML = '<div class="stats mt" style="margin-top:14px"><div class="stat"><span class="n">' + Math.round(avg) + '</span><div class="l">' + T("lg_avg") + ' (mg/dL)</div></div><div class="stat"><span class="n">' + Math.round(inn / log.length * 100) + '%</span><div class="l">' + T("lg_in") + '</div></div><div class="stat"><span class="n">' + log.length + '</span><div class="l">' + T("lg_n") + "</div></div></div>";
    var W = 640, H = 260, x0 = 44, x1 = 620, top = 16, base = 226, mx = Math.max(300, Math.max.apply(null, log.map(function (e) { return e.v; })) + 20), mn = 40;
    var t0 = log[0].ts, t1 = log[log.length - 1].ts, span = Math.max(t1 - t0, 36e5);
    var byIdx = t1 - t0 < 6e5; function X(t, i) { return log.length === 1 ? (x0 + x1) / 2 : byIdx ? x0 + i / (log.length - 1) * (x1 - x0) : x0 + (t - t0) / span * (x1 - x0); } function Y(v) { return base - (v - mn) / (mx - mn) * (base - top); }
    var s = '<svg class="chart go" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="glucose chart"><rect x="' + x0 + '" width="' + (x1 - x0) + '" y="' + Y(180) + '" height="' + (Y(70) - Y(180)) + '" fill="#EAF3DE"/>';
    [70, 180, 250].forEach(function (g) { s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="' + (g === 250 ? "#F09595" : "#C0DD97") + '" stroke-dasharray="4 4"/><text x="' + (x0 - 6) + '" y="' + (Y(g) + 4) + '" text-anchor="end" direction="ltr">' + g + "</text>"; });
    if (log.length > 1) s += '<path class="ln" d="' + log.map(function (e, i) { return (i ? "L" : "M") + X(e.ts, i).toFixed(1) + " " + Y(e.v).toFixed(1); }).join(" ") + '" fill="none" stroke="#A32D2D" stroke-width="2.5"/>';
    log.forEach(function (e, i) { s += '<circle cx="' + X(e.ts, i).toFixed(1) + '" cy="' + Y(e.v).toFixed(1) + '" r="5.5" fill="' + (e.v < 70 ? "#E24B4A" : inTarget(e) ? "#3B6D11" : "#BA7517") + '"><title>' + e.v + " mg/dL</title></circle>"; });
    var d0 = new Date(t0), d1 = new Date(t1), df = function (d) { return d.toLocaleDateString(L ? "en-GB" : "ar-OM", { day: "numeric", month: "short" }) + " " + d.toTimeString().slice(0, 5); };
    s += '<text x="' + x0 + '" y="' + (H - 6) + '" direction="ltr">' + df(d0) + '</text><text x="' + x1 + '" y="' + (H - 6) + '" text-anchor="end" direction="ltr">' + df(d1) + "</text></svg>";
    $("#lchart").innerHTML = s;
    $("#ltable").innerHTML = '<div class="tbl mt"><table><tr><th>' + T("lg_time") + "</th><th>" + T("lg_type") + "</th><th>" + T("lg_val") + "</th><th></th></tr>" +
      log.slice().reverse().map(function (e) { return '<tr><td class="ltr">' + df(new Date(e.ts)) + "</td><td>" + lt[e.t] + '</td><td><span class="pill ' + (e.v < 70 ? "r" : inTarget(e) ? "g" : "a") + ' ltr">' + e.v + ' mg/dL</span></td><td><button class="lang" style="font-size:12px" data-ts="' + e.ts + '">' + T("lg_del") + "</button></td></tr>"; }).join("") + "</table></div>";
    $$("#ltable button").forEach(function (b) { b.onclick = function () { store.set(store.get().filter(function (e) { return String(e.ts) !== b.dataset.ts; })); drawLog(); if (window.GR_ON_LOG) window.GR_ON_LOG(store.get(), false); }; });
  }

  /* ---------------- ABOUT ---------------- */

  function labAICard() {
    var LM = window.LAB_MODELS; if (!LM) return "";
    var A = LM.A, B = LM.B, row = function (k, best, v) { return "<tr" + (k === best ? ' style="font-weight:700;background:#FCEBEB"' : "") + '><td class="ltr">' + k + (k === best ? " ✓" : "") + '</td><td class="ltr">' + v.cv.toFixed(3) + '</td><td class="ltr">' + v.test.toFixed(3) + "</td></tr>"; },
      hd = function (m) { return "<tr><th>" + T("model") + '</th><th class="ltr">CV ' + m + '</th><th class="ltr">Test ' + m + "</th></tr>"; };
    return '<div class="card reveal mt"><h3>🔬 ' + (L ? "Lab AI — two more models we trained" : "مختبر الذكاء — نموذجين إضافيين دربناهم") + "</h3><p>" +
      (L ? "Trained with scikit-learn on real published clinical data. In each one we compared a simple model with a neural network and kept the one that scored best on cross-validation (CV, on training data) before looking at the test set: on these small datasets the simpler model won by a small margin."
         : "دربناهم بمكتبة scikit-learn على بيانات طبية حقيقية منشورة. في كل واحد قارنّا نموذج بسيط مع شبكة عصبية، واخترنا الأفضل في التحقق المتقاطع (CV، على بيانات التدريب) قبل لا نشوف بيانات الاختبار، وفاز النموذج الأبسط بفرق بسيط لأن البيانات صغيرة.") + "</p>" +
      '<div class="grid2"><div><b>' + (L ? "1) Diabetes estimate from lab numbers" : "١) تقدير السكري من أرقام التحليل") + '</b><div class="small">' + (L ? "Pima (NIDDK) · " : "بيانات Pima (NIDDK) · ") + '<span class="ltr">' + A.n + "</span>" + (L ? " people · 6 inputs" : " شخص · 6 مدخلات") + "</div>" +
        '<div class="tbl mt"><table>' + hd("AUC") + Object.keys(A.comparison).map(function (k) { return row(k, A.model, A.comparison[k]); }).join("") + "</table></div>" +
        '<div class="small ltr">Recall ' + Math.round(A.metrics.recall * 100) + "% · Precision " + Math.round(A.metrics.precision * 100) + "% · CV AUC " + A.metrics.cv_auc.toFixed(2) + "</div></div>" +
      "<div><b>" + (L ? "2) Diabetes progression after one year" : "٢) توقع تطور السكري بعد سنة") + '</b><div class="small">' + (L ? "Efron et al. 2004 · " : "Efron وآخرون 2004 · ") + '<span class="ltr">' + B.n + "</span>" + (L ? " patients · 10 inputs" : " مريض · 10 مدخلات") + "</div>" +
        '<div class="tbl mt"><table>' + hd("R²") + Object.keys(B.comparison).map(function (k) { return row(k, B.model, B.comparison[k]); }).join("") + "</table></div>" +
        '<div class="small ltr">MAE ' + B.metrics.mae.toFixed(1) + " · fast-progression AUC " + B.metrics.auc_top_third.toFixed(2) + " · CV R² " + B.metrics.cv_r2.toFixed(2) + "</div></div></div>" +
      '<p class="small mt"><a href="#labai">' + (L ? "Try them →" : "جرّبهم ←") + '</a> · <span class="ltr">notebook/train_lab_models.py</span></p></div>';
  }
  function renderAbout() {
    var c = M.comparison, rows = Object.keys(c).map(function (k) { var r = c[k]; return "<tr" + (k === "Neural Network" ? ' style="font-weight:700;background:#FCEBEB"' : "") + '><td class="ltr">' + k + '</td><td class="ltr">' + r.auc.toFixed(3) + '</td><td class="ltr">' + (r.recall * 100).toFixed(1) + '%</td><td class="ltr">' + (r.precision * 100).toFixed(1) + '%</td><td class="ltr">' + (r.accuracy * 100).toFixed(1) + "%</td></tr>"; }).join("");
    var li = function (k) { return "<ul>" + window.STR[k][L].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"; };
    var figs = [["01_data_exploration", "EDA"], ["02_training_curves", "Loss / AUC per epoch"], ["03_roc_curves", "ROC"], ["04_confusion_matrix", "Confusion matrix"], ["05_feature_importance", "Feature importance"], ["06_chatbot_training", "Abdulmalik chatbot training"], ["07_lab_models", "Lab AI: diagnosis (Pima) & 1-year progression (Efron)"]];
    var gen = [["IDF Diabetes Atlas, 11th ed. — Oman", "https://diabetesatlas.org/data-by-location/country/oman/"], ["CDC Diabetes Health Indicators — UCI ML Repository #891", "https://archive.ics.uci.edu/dataset/891"],
      ["Xie Z. et al. 2019 — Building risk prediction models for type 2 diabetes using machine learning (BRFSS), PMC6795062", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6795062/"], ["ADA Standards of Care in Diabetes — 2026, Section 2 (PMC12690183)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183/"],
      ["ADA — Hypoglycemia (low blood glucose) and the 15-15 rule", "https://diabetes.org/living-with-diabetes/hypoglycemia-low-blood-glucose"], ["Google Teachable Machine", "https://teachablemachine.withgoogle.com/"], ["Tesseract.js OCR", "https://tesseract.projectnaptha.com/"], ["openFDA — Drug labeling API (U.S. Food and Drug Administration)", "https://open.fda.gov/apis/drug/label/"], ["DailyMed — official drug labels (U.S. National Library of Medicine)", "https://dailymed.nlm.nih.gov/"],
      ["Pima Indians Diabetes Database — NIDDK (Smith et al. 1988), 768 people", "https://github.com/npradaschnor/Pima-Indians-Diabetes-Dataset"], ["Efron B. et al. 2004 — Least Angle Regression, Annals of Statistics (442 diabetes patients)", "https://doi.org/10.1214/009053604000000067"]];
    var meds = Object.keys(window.MED_SRC).filter(function (k) { return k !== "none"; }).map(function (k) { return window.MED_SRC[k]; });
    $("#p-about").innerHTML = '<section class="block"><div class="wrap" style="max-width:960px"><h2>' + T("ab_title") + "</h2>" +
      '<div class="grid2"><div class="card reveal"><h3>' + T("ab_data") + "</h3><p>" + T("ab_data_t") + '</p></div><div class="card reveal"><h3>' + T("ab_net") + '</h3><p>' + T("ab_net_t") + '</p><div class="eq">14 → 32 (ReLU) → Dropout 0.2 → 16 (ReLU) → 1 (Sigmoid)</div><p class="small ltr">' + M.epochs_run + " epochs · " + M.train_seconds + "s · " + fmt(M.n_train) + " train / " + fmt(M.n_val) + " val / " + fmt(M.n_test) + " test</p></div></div>" +
      '<div class="card reveal mt"><h3>📊 ' + (L ? "The project in numbers" : "المشروع بالأرقام") + '</h3><div class="stats" style="margin-top:6px">' +
      [[253680, 0, "", ["سجل لتدريب واختبار الشبكة العصبية", "records to train and test the neural network"]],
       [window.CHAT_MODEL ? window.CHAT_MODEL.n_examples : 2402, 0, "", ["جملة لتدريب عبدالملك (" + (window.CHAT_MODEL ? window.CHAT_MODEL.n_original : 526) + " أصلية + تنويعات) في 29 موضوع", "sentences to train Abdulmalik (" + (window.CHAT_MODEL ? window.CHAT_MODEL.n_original : 526) + " original + variations) in 29 topics"]],
       [250000, 0, "+", ["نشرة دواء رسمية (FDA) + 31 دواءً راجعناها يدوياً", "official FDA drug labels + 31 hand-reviewed medicines"]],
       [14, 0, "", ["عاملاً يدخل الشبكة العصبية", "risk factors in the neural network"]],
       [4, 0, "", ["نماذج ذكاء اصطناعي دربناها بأنفسنا", "AI models we trained ourselves"]],
       [1210, 0, "", ["مريض إضافي لتدريب مختبر الذكاء (768 + 442)", "extra patients to train Lab AI (768 + 442)"]]].map(function (k) {
        return '<div class="stat"><span class="n"><span class="count" data-to="' + k[0] + '" data-d="0" data-s="' + k[2] + '">0</span></span><div class="l">' + k[3][L] + "</div></div>"; }).join("") + "</div>" +
      '<p class="small mt">' + (L ? "The lab-report reader uses an AI vision model to read any lab sheet (HbA1c, fasting glucose, OGTT, cholesterol, kidney tests…) and classifies glucose results with ADA 2026 criteria." : "قارئ التحاليل يستخدم نموذج رؤية بالذكاء الاصطناعي يقرأ أي ورقة تحليل (التراكمي، الصائم، تحمل الجلوكوز، الكوليسترول، وظائف الكلى…)، ويصنّف نتائج السكر حسب معايير ADA 2026.") + "</p></div>" +
      '<div class="card reveal mt"><h3>' + T("ab_res") + '</h3><p class="small">' + T("ab_res_t") + '</p><div class="stats" style="margin-top:6px"><div class="stat"><span class="n"><span class="count" data-to="' + M.metrics.auc + '" data-d="3">0</span></span><div class="l">AUC</div></div><div class="stat"><span class="n"><span class="count" data-to="' + (M.metrics.recall * 100).toFixed(1) + '" data-d="1" data-s="%">0</span></span><div class="l">Recall</div></div><div class="stat"><span class="n"><span class="count" data-to="' + (M.metrics.accuracy * 100).toFixed(1) + '" data-d="1" data-s="%">0</span></span><div class="l">Accuracy</div></div></div>' +
      '<div class="tbl mt"><table><tr><th>' + T("model") + "</th><th>AUC</th><th>Recall</th><th>Precision</th><th>Accuracy</th></tr>" + rows + "</table></div></div>" +
      labAICard() +
      '<div class="grid2 mt"><div class="card reveal"><h3>' + T("ab_cmp") + "</h3><p>" + T("ab_cmp_t") + '</p></div><div class="card reveal"><h3>' + T("ab_prec") + "</h3><p>" + T("ab_prec_t") + "</p></div></div>" +
      '<div class="card reveal mt"><h3>' + T("ab_imp") + "</h3><p>" + T("ab_imp_t") + "</p></div>" +
      '<h3 class="mt">' + T("ab_figs") + '</h3><div class="grid2 figs">' + figs.map(function (f) { return '<figure class="reveal" style="margin:0"><img loading="lazy" src="assets/figures/' + f[0] + '.png" alt="' + f[1] + '"><figcaption class="small center ltr">' + f[1] + "</figcaption></figure>"; }).join("") + "</div>" +
      '<div class="grid2 mt"><div class="card reveal"><h3>' + T("ab_ai") + "</h3>" + li("ab_ai_t") + '</div><div class="card reveal"><h3>⚕ ' + T("ab_safe") + "</h3>" + li("ab_safe_t") + "</div></div>" +
      '<div class="grid2 mt"><div class="card reveal"><h3>' + T("ab_lim") + "</h3>" + li("ab_lim_t") + '</div><div class="card reveal"><h3>' + T("ab_team") + "</h3><p>" + T("ab_team_t") + "</p></div></div>" +
      '<div class="card reveal mt" id="sources"><h3>' + T("ab_src") + '</h3><ol class="small ltr" style="text-align:left">' + gen.concat(meds).map(function (s) { return '<li><a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + "</a></li>"; }).join("") + "</ol></div></div></section>";
  }

  /* ---------------- boot ---------------- */
  window.GR = { T: T, L: function () { return L; }, setLabs: function (o) { extra = Object.assign(extra, o, { open: true }); step = 3; renderQuiz(); } };
  function renderAll() { renderHeader(); renderHome(); renderQuiz(); if (lastX) renderResult(); if (window.renderLabs) window.renderLabs(); if (window.renderLabAI) window.renderLabAI(); if (window.renderSOS) window.renderSOS(); renderMeasure(); renderStrip(); renderMeds(); renderLog(); if (window.addMeterButton) window.addMeterButton(); if (window.addFamilyCard) window.addFamilyCard(); if (window.renderFamily && location.hash === "#family") window.renderFamily(); renderAbout(); }
  document.addEventListener("DOMContentLoaded", function () {
    $("#menuBtn").onclick = function () { $("#nav").classList.toggle("open"); };
    applyLang(); renderAll(); route();
  });
})();
