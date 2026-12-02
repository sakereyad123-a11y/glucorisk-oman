/* GlucoRisk Oman — Family mode: a son or daughter follows a parent's glucose readings from their own phone
   and gets an alert when a reading is low (<70) or very high (>300).
   Readings are stored under a random 10-character family code through our Apps Script (server/gemini_proxy.gs). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  // Current language.
  function L() { return window.GR ? window.GR.L() : 0; }
  // Pick Arabic or English.
  function t(a) { return a[L()]; }
  // Escape text before putting it into HTML.
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // localStorage get / set / remove in one helper.
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ""; if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return ""; } }
  var SITE = "https://sakereyad123-a11y.github.io/glucorisk-oman/";

  // Call the family endpoints of our Apps Script proxy.
  function api(action, extra) {
    var C = window.GR_CONFIG || {}; if (!C.PROXY_URL) return Promise.reject("noproxy");
    return fetch(C.PROXY_URL, { method: "POST", body: JSON.stringify(Object.assign({ action: action }, extra)) })
      .then(function (r) { return r.json(); }).then(function (o) {
        if (o.status === 200) return JSON.parse(o.body);
        if (o.status === 404) throw "notfound";
        if (o.status === 400 && /model not allowed/.test(o.body)) throw "oldproxy"; // proxy not updated yet
        throw "err" + o.status;
      });
  }
  // Random 10-character family code (secure random).
  function newCode() { var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "", r = new Uint32Array(10); crypto.getRandomValues(r); for (var i = 0; i < 10; i++) s += a[r[i] % a.length]; return s; }
  // Readings saved on this device.
  function readLog() { try { return JSON.parse(localStorage.getItem("gr_log") || "[]"); } catch (e) { return []; } }
  // Date and time in the user's language.
  function fmtT(ts) { var d = new Date(ts); return d.toLocaleDateString(L() ? "en-GB" : "ar-OM", { day: "numeric", month: "short" }) + " " + d.toTimeString().slice(0, 5); }
  // '5 min ago' style time.
  function ago(ts) { var m = Math.round((Date.now() - ts) / 60000); if (m < 1) return t(["الحين", "just now"]); if (m < 60) return t(["قبل ", ""]) + m + t([" دقيقة", " min ago"]); var h = Math.round(m / 60); if (h < 48) return t(["قبل ", ""]) + h + t([" ساعة", " h ago"]); return fmtT(ts); }
  // Friendly error message.
  function errText(e) { return e === "oldproxy" ? t(["وضع العائلة يحتاج تحديث سيرفر الموقع (Apps Script) مرة وحدة.", "Family mode needs a one-time update of the site's server (Apps Script)."]) : e === "noproxy" ? t(["وضع العائلة يحتاج اتصال بسيرفر الموقع.", "Family mode needs the site's server."]) : t(["ما قدرنا نوصل للسيرفر. تأكد من الإنترنت.", "Couldn't reach the server. Check your internet."]); }

  /* ================= patient side (inside the glucose log) ================= */
  function push() {
    var code = ls("gr_fam_code"); if (!code) return Promise.resolve();
    return api("fam_put", { code: code, data: { name: ls("gr_fam_name"), log: readLog() } }).then(function () { ls("gr_fam_sync", String(Date.now())); var s = $("#famSync"); if (s) s.textContent = t(["✓ آخر مزامنة: ", "✓ Last sync: "]) + ago(Date.now()); },
      function (e) { var s = $("#famSync"); if (s) s.textContent = "⚠ " + errText(e); });
  }
  window.GR_ON_LOG = function (log, added) {
    push(); if (!added) return;
    var code = ls("gr_fam_code"), last = log.length ? log[log.length - 1] : null;
    if (!code || !last || !(last.v < 70 || last.v > 300) || Date.now() - last.ts > 3 * 36e5) return;
    // urgent reading: offer to alert the family on WhatsApp straight away
    setTimeout(function () {
      var box = $("#lalerts"), n = (ls("gr_wa_log") || ls("gr_family")).replace(/[^\d]/g, ""); if (!box) return;
      if (/^[79]\d{7}$/.test(n)) n = "968" + n;
      var msg = (last.v < 70 ? t(["🚨 سكري نازل: ", "🚨 Low sugar: "]) : t(["🚨 سكري مرتفع جداً: ", "🚨 Very high sugar: "])) + last.v + " mg/dL — " + fmtT(last.ts) + "\n" + t(["تابع قراءاتي هنا: ", "Follow my readings here: "]) + SITE + "#family=" + code;
      box.innerHTML += '<div class="alert doc mt"><b>👨‍👩‍👧 ' + t(["نبّه أهلك", "Alert your family"]) + "</b>" + t(["أهلك المتابعين بيشوفون التنبيه في صفحة العائلة. تبي ترسل لهم واتساب بعد؟", "Family members following you will see the alert on their family page. Send them a WhatsApp too?"]) +
        '<div class="mt"><a class="btn" style="background:#25D366;border-color:#25D366" target="_blank" rel="noopener" href="https://wa.me/' + n + "?text=" + encodeURIComponent(msg) + '">📲 ' + t(["نبّههم على واتساب", "Alert them on WhatsApp"]) + "</a></div></div>";
    }, 300);
  };

  window.addFamilyCard = function () {
    var anchor = $("#waSend"); if (!anchor || $("#famCard")) return;
    var card = anchor.closest(".card"), wrap = document.createElement("div");
    wrap.id = "famCard"; wrap.className = "card mt noprint"; wrap.style.cssText = "background:#EEF3FB;border-color:#B5C8E8";
    card.parentNode.insertBefore(wrap, card.nextSibling); drawCard();
  };
  // Family-mode card on the glucose log (turn on / share link / stop).
  function drawCard() {
    var w = $("#famCard"); if (!w) return; var code = ls("gr_fam_code");
    if (!code) {
      w.innerHTML = "<b>👨‍👩‍👧 " + t(["وضع العائلة", "Family mode"]) + '</b><div class="small">' + t(["خلّ ولدك أو بنتك يتابعون قراءاتك من جوالهم، ويوصلهم تنبيه لو نزل السكر تحت 70 أو ارتفع فوق 300.", "Let your son or daughter follow your readings from their phone, with an alert if sugar drops below 70 or goes above 300."]) + "</div>" +
        '<div class="row mt" style="align-items:flex-end"><div class="q" style="flex:2"><label class="t">' + t(["اسمك كما يشوفه أهلك", "Your name as your family sees it"]) + '</label><input type="text" id="famName" maxlength="40" placeholder="' + t(["مثلاً: الوالد", "e.g. Dad"]) + '"></div>' +
        '<div class="q" style="flex:0"><button class="btn" id="famOn">' + t(["فعّل", "Turn on"]) + '</button></div></div><div class="err" id="famErr"></div>';
      $("#famOn").onclick = function () {
        var nm = $("#famName").value.trim(); if (!nm) { $("#famErr").textContent = t(["اكتب اسمك أول.", "Type your name first."]); return; }
        var c = newCode(); $("#famErr").textContent = t(["لحظة…", "One moment…"]);
        api("fam_put", { code: c, data: { name: nm, log: readLog() } }).then(function () { ls("gr_fam_code", c); ls("gr_fam_name", nm); ls("gr_fam_sync", String(Date.now())); drawCard(); },
          function (e) { $("#famErr").textContent = errText(e); });
      };
      return;
    }
    var link = SITE + "#family=" + code, n = (ls("gr_wa_log") || ls("gr_family")).replace(/[^\d]/g, ""); if (/^[79]\d{7}$/.test(n)) n = "968" + n;
    var msg = t(["تابع قراءات السكر حقي على GlucoRisk Oman، ويوصلك تنبيه لو صار عندي هبوط أو ارتفاع شديد:\n", "Follow my blood sugar readings on GlucoRisk Oman, with an alert if I go very low or very high:\n"]) + link;
    var sync = +ls("gr_fam_sync");
    w.innerHTML = "<b>👨‍👩‍👧 " + t(["وضع العائلة مفعّل", "Family mode is on"]) + " — " + esc(ls("gr_fam_name")) + '</b><div class="small" id="famSync">' + (sync ? t(["✓ آخر مزامنة: ", "✓ Last sync: "]) + ago(sync) : "") + "</div>" +
      '<div class="small mt">' + t(["أرسل هالرابط لأهلك. أي أحد عنده الرابط يقدر يشوف قراءاتك، فلا تنشره.", "Send this link to your family. Anyone with the link can see your readings, so don't post it publicly."]) + "</div>" +
      '<div class="ltr small" style="background:#fff;border:1px dashed #B5C8E8;border-radius:8px;padding:6px 10px;margin:6px 0;word-break:break-all">' + esc(link) + "</div>" +
      '<a class="btn" style="background:#25D366;border-color:#25D366" target="_blank" rel="noopener" href="https://wa.me/' + n + "?text=" + encodeURIComponent(msg) + '">📲 ' + t(["أرسل الرابط على واتساب", "Send the link on WhatsApp"]) + "</a> " +
      '<button class="btn ghost sm" id="famCopy">' + t(["انسخ الرابط", "Copy link"]) + '</button> <button class="btn ghost sm" id="famOff">' + t(["أوقف المشاركة", "Stop sharing"]) + "</button>";
    $("#famCopy").onclick = function () { try { navigator.clipboard.writeText(link); this.textContent = "✓"; } catch (e) {} };
    $("#famOff").onclick = function () {
      if (!confirm(t(["توقف المشاركة؟ الرابط القديم بيوقف يشتغل عند أهلك.", "Stop sharing? The old link will stop working for your family."]))) return;
      api("fam_del", { code: code }).then(null, function () {}); ls("gr_fam_code", null); drawCard();
    };
  }

  /* ================= family-member side: #family ================= */
  var timer = null, lastAlertTs = 0;
  // Alarm sound for urgent readings.
  function beep() { try { var c = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(function (d) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .2; o.connect(g); g.connect(c.destination); o.start(c.currentTime + d); o.stop(c.currentTime + d + .22); }); } catch (e) {} }
  // Browser notification for urgent readings.
  function notify(title, body) { try { if (window.Notification && Notification.permission === "granted") new Notification(title, { body: body, icon: "assets/logo.svg" }); } catch (e) {} }
  // Small SVG chart of the last readings.
  function chart(log) {
    if (log.length < 2) return "";
    var W = 640, H = 200, x0 = 40, x1 = 625, top = 12, base = 175, mx = Math.max(300, Math.max.apply(null, log.map(function (e) { return e.v; })) + 20), mn = 40;
    var X = function (i) { return x0 + i / (log.length - 1) * (x1 - x0); }, Y = function (v) { return base - (v - mn) / (mx - mn) * (base - top); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" style="width:100%;direction:ltr">';
    [70, 180, 300].forEach(function (g) { s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="' + (g === 180 ? "#C0DD97" : "#F09595") + '" stroke-dasharray="4 4"/><text x="' + (x0 - 6) + '" y="' + (Y(g) + 4) + '" text-anchor="end" font-size="11" fill="#888">' + g + "</text>"; });
    s += '<path d="' + log.map(function (e, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(e.v).toFixed(1); }).join(" ") + '" fill="none" stroke="#A32D2D" stroke-width="2.5"/>';
    log.forEach(function (e, i) { s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(e.v).toFixed(1) + '" r="4.5" fill="' + (e.v < 70 ? "#E24B4A" : e.v > 250 ? "#BA7517" : "#3B6D11") + '"/>'; });
    return s + "</svg>";
  }
  // Fetch the relative's readings and show alerts (every 30 s).
  function poll() {
    var code = ls("gr_follow"), el = $("#p-family"); if (!el || !code) return;
    api("fam_get", { code: code }).then(function (d) {
      var log = d.log || [], last = log[log.length - 1], lt = (window.STR && window.STR.lt) ? window.STR.lt[L()] : [];
      if (!last) { $("#famBody").innerHTML = '<div class="alert amber">' + t(["ما فيه قراءات للحين.", "No readings yet."]) + "</div>"; return; }
      var low = last.v < 70, high = last.v > 300, fresh = Date.now() - last.ts < 6 * 36e5, urgent = (low || high) && fresh;
      var week = log.filter(function (e) { return e.ts > Date.now() - 7 * 864e5; }), avg = week.length ? Math.round(week.reduce(function (a, e) { return a + e.v; }, 0) / week.length) : null;
      $("#famBody").innerHTML =
        (urgent ? '<div class="alert doc" style="font-size:18px;animation:pulse 1s infinite"><b>🚨 ' + (low ? t(["السكر نازل!", "Sugar is LOW!"]) : t(["السكر مرتفع جداً!", "Sugar is VERY HIGH!"])) + "</b>" +
          (low ? t(["اتصل فيه الحين وتأكد إنه أخذ 15 جرام سكر سريع (نص كوب عصير). إذا ما يرد أو مب واعي، اتصل بالإسعاف 9999.", "Call now and make sure they take 15 g of fast sugar (half a cup of juice). If they don't answer or aren't alert, call 9999."])
               : t(["اتصل فيه وتأكد إنه بخير ويشرب ماي. إذا عنده تعب أو ترجيع أو دوخة، ودّوه الطوارئ.", "Call and check they're OK and drinking water. If tired, vomiting or confused, go to the emergency department."])) + "</div>" : "") +
        '<div class="card" style="text-align:center"><div class="small">' + t(["آخر قراءة", "Latest reading"]) + '</div><div class="ltr" style="font-size:54px;font-weight:800;color:' + (low ? "#E24B4A" : last.v > 180 ? "#BA7517" : "#3B6D11") + '">' + last.v + ' <span style="font-size:18px">mg/dL</span></div>' +
        '<div class="small">' + esc(lt[last.t] || "") + " · " + ago(last.ts) + "</div>" + (avg ? '<div class="small mt">' + t(["معدل آخر 7 أيام: ", "7-day average: "]) + '<b class="ltr">' + avg + " mg/dL</b> · " + week.length + t([" قراءة", " readings"]) + "</div>" : "") + "</div>" +
        (log.length > 1 ? '<div class="card mt">' + chart(log.slice(-20)) + "</div>" : "") +
        '<div class="small center mt">' + t(["يتحدث تلقائياً كل 30 ثانية · آخر تحديث من المريض: ", "Refreshes every 30 s · patient last synced: "]) + ago(d.updated) + "</div>";
      $("#famTitle").textContent = "👨‍👩‍👧 " + (d.name || t(["قريبك", "Your relative"]));
      if (urgent && last.ts !== lastAlertTs) { lastAlertTs = last.ts; beep(); notify("GlucoRisk 🚨 " + (d.name || ""), (low ? t(["السكر نازل: ", "Low sugar: "]) : t(["السكر مرتفع جداً: ", "Very high: "])) + last.v + " mg/dL"); }
    }, function (e) {
      $("#famBody").innerHTML = '<div class="alert doc">' + (e === "notfound" ? t(["هالرابط موقوف أو غلط. اطلب من قريبك رابط جديد.", "This link was turned off or is wrong. Ask your relative for a new link."]) : errText(e)) + "</div>";
    });
  }
  window.renderFamily = function () {
    var el = $("#p-family"); if (!el) return;
    el.innerHTML = '<section class="block"><div class="wrap" style="max-width:700px"><h2 id="famTitle">👨‍👩‍👧 ' + t(["متابعة العائلة", "Family follow"]) + "</h2>" +
      "<p>" + t(["تشوف هنا قراءات السكر لقريبك أول بأول، ويطلع لك تنبيه بصوت لو نزل تحت 70 أو ارتفع فوق 300. خلّ الصفحة مفتوحة أو ارجع لها من نفس الرابط.", "See your relative's glucose readings as they come in, with a sound alert below 70 or above 300. Keep this page open or come back with the same link."]) + "</p>" +
      (window.Notification && Notification.permission === "default" ? '<button class="btn ghost sm" id="famNotif">🔔 ' + t(["فعّل التنبيهات", "Turn on notifications"]) + "</button>" : "") +
      '<div id="famBody" class="mt">' + (ls("gr_follow") ? '<span class="spinner"></span>' : '<div class="alert amber">' + t(["افتح الصفحة من الرابط اللي أرسله لك قريبك.", "Open this page from the link your relative sent you."]) + "</div>") + "</div>" +
      '<div class="alert amber mt small">' + t(["هذي متابعة للتوعية، مب جهاز طبي. في الطوارئ اتصل 9999.", "This is an awareness tool, not a medical device. In an emergency call 9999."]) + "</div></div></section>";
    if ($("#famNotif")) $("#famNotif").onclick = function () { Notification.requestPermission().then(function () { $("#famNotif").remove(); }); };
  };
  // Open the family page from a #family=CODE link.
  function onHash() {
    var m = location.hash.match(/^#family=([A-Z0-9]{10})$/);
    if (m) { ls("gr_follow", m[1]); history.replaceState(null, "", "#family"); window.dispatchEvent(new HashChangeEvent("hashchange")); return; }
    clearInterval(timer);
    if (location.hash === "#family") { window.renderFamily(); poll(); timer = setInterval(poll, 30000); }
  }
  window.addEventListener("hashchange", function () { setTimeout(onHash, 0); });
  document.addEventListener("DOMContentLoaded", function () { setTimeout(onHash, 50); });
})();
