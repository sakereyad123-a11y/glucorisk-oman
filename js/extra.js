/* GlucoRisk Oman — (1) lab-report reader with Gemini vision, (2) low-sugar emergency guide. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  // Current language (0 Arabic, 1 English).
  function L() { return window.GR ? window.GR.L() : 0; }
  // Pick Arabic or English from an [ar, en] pair.
  function t(a) { return a[L()]; }
  // Escape text before putting it into HTML.
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ================= 1. LAB REPORT READER ================= */
  var PROMPT = "You are reading a photo of a medical laboratory report for a diabetes awareness website in Oman. " +
    "Extract every test result you can clearly read that relates to diabetes or metabolic health (e.g. HbA1c, fasting glucose, random glucose, 2-hour OGTT, cholesterol total, LDL, HDL, triglycerides, creatinine, eGFR, urine glucose, urine albumin). " +
    "Use ADA 2026 thresholds for glucose tests: fasting glucose normal <100 mg/dL (5.6 mmol/L), prediabetes 100-125, diabetes >=126; HbA1c normal <5.7%, prediabetes 5.7-6.4, diabetes >=6.5; 2-h OGTT normal <140, prediabetes 140-199, diabetes >=200. For other tests use the reference range printed on the report. " +
    "Do NOT guess values you cannot read. Ignore names, ID numbers and any personal data. " +
    "Return ONLY JSON: {\"readable\":true|false,\"tests\":[{\"name\":\"...\",\"value\":\"...\",\"unit\":\"...\",\"status\":\"normal|borderline|high|low|unknown\",\"ar\":\"one short sentence in simple Omani Arabic explaining what it means\",\"en\":\"same in English\"}],\"summary_ar\":\"2-3 short sentences in simple Omani Arabic\",\"summary_en\":\"same in English\",\"see_doctor\":true|false,\"hba1c\":number|null,\"fasting_mgdl\":number|null,\"chol_total\":number|null,\"ldl\":number|null,\"hdl\":number|null,\"tg\":number|null,\"lipid_unit\":\"mg/dL\"|\"mmol/L\"|null}. " +
    "Never diagnose; say results should be discussed with a doctor. If the image is not a lab report, set readable=false.";
  // Send a prompt (and optionally a photo) to Gemini through our proxy, try several models with timeouts, and return the JSON answer.
  function gem(b64, prompt) {
    var models = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.6-flash"], last = "";
    if (!window.GR_AI_ON()) return Promise.reject("nokey");
    function go(i) {
      if (i >= models.length) return Promise.reject("fail:" + last);
      var ctl = new AbortController(); setTimeout(function () { ctl.abort(); }, 45000);
      return window.GR_GEMINI(models[i], { contents: [{ role: "user", parts: [{ text: prompt || PROMPT }].concat(b64 ? [{ inline_data: { mime_type: "image/jpeg", data: b64 } }] : []) }],
          generationConfig: { temperature: 0, responseMimeType: "application/json", maxOutputTokens: 8192 } }, ctl.signal).then(function (r) {
        if (r.status === 401 || r.status === 403) throw "auth"; if (!r.ok) { last = r.status; return go(i + 1); }
        return r.json().then(function (j) {
          var txt = ((j.candidates || [])[0] || {}).content; txt = txt && txt.parts ? txt.parts.map(function (p) { return p.text || ""; }).join("") : "";
          var m = txt.replace(/```json|```/g, "").match(/\{[\s\S]*\}/); if (!m) { last = "nojson"; return go(i + 1); }
          var o; try { o = JSON.parse(m[0]); } catch (e) { last = "badjson"; return go(i + 1); } o.model = models[i]; return o;
        });
      }, function (e) { if (e === "auth") throw e; last = (e && e.name) || "net"; return go(i + 1); });
    }
    return go(0);
  }
  window.GR_VISION = gem; // shared by the medicine checker and the urine-strip reader
  var PILL = { normal: ["g", "طبيعي", "Normal"], borderline: ["a", "حدّي", "Borderline"], high: ["r", "مرتفع", "High"], low: ["a", "منخفض", "Low"], unknown: ["a", "؟", "?"] };
  window.renderLabs = function () {
    var el = $("#p-labs"); if (!el) return;
    el.innerHTML = '<section class="block"><div class="wrap" style="max-width:900px"><h2>📄 ' + t(["اقرأ ورقة تحليلك بالذكاء الاصطناعي", "Read your lab report with AI"]) + "</h2>" +
      "<p>" + t(["صوّر ورقة نتائج المختبر، والذكاء الاصطناعي يقرأ الأرقام ويشرحها لك بكلام بسيط، ويقول لك إذا كانت طبيعية أو تحتاج مراجعة.", "Photograph your lab results; the AI reads the numbers, explains them simply, and tells you whether they look normal or need a check-up."]) + "</p>" +
      '<div class="alert amber">🔒 ' + t(["يُنصح بتغطية اسمك قبل التصوير.", "We recommend covering your name before taking the photo."]) + "</div>" +
      '<div class="card"><label class="btn">📷 ' + t(["صوّر ورقة التحليل", "Photograph the report"]) + '<input type="file" accept="image/*" capture="environment" id="lfile" hidden></label>' +
      '<div class="preview mt"><img id="limg" style="display:none;max-width:260px;border-radius:12px;border:1px solid var(--line)"><div id="lres" style="flex:1;min-width:260px"></div></div></div>' +
      '<p class="small mt">' + t(["القراءة تقديرية وقد تخطئ. ناقش نتائجك دائماً مع طبيبك.", "The reading is an estimate and can be wrong. Always discuss your results with your doctor."]) + "</p></div></section>";
    $("#lfile").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var img = new Image();
      img.onload = function () {
        var max = 1400, sc = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement("canvas");
        cv.width = img.width * sc; cv.height = img.height * sc; cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        var data = cv.toDataURL("image/jpeg", .85); $("#limg").src = data; $("#limg").style.display = "block";
        $("#lres").innerHTML = '<span class="spinner"></span> ' + t(["الذكاء الاصطناعي يقرأ التحليل… قد ياخذ حتى دقيقة", "The AI is reading your report… this can take up to a minute"]);
        gem(data.split(",")[1]).then(show, function (e) { console.warn("lab reader:", e);
          $("#lres").innerHTML = '<div class="alert doc"><b>⚕ ' + t(["تعذّرت قراءة التحليل", "Couldn't read the report"]) + "</b>" +
            t(e === "nokey" || e === "auth" ? ["قراءة الصور غير متاحة على هذا الجهاز حالياً. أدخل الأرقام بنفسك في «احسب خطرك».", "Photo reading isn't available on this device right now. Type your numbers in the risk test."] : ["جرّب صورة أوضح في إضاءة جيدة، أو أدخل الأرقام بنفسك في «احسب خطرك». ولفهم نتائجك، اسأل طبيبك.", "Try a clearer photo in good light, or type the numbers in the risk test. Ask your doctor to explain your results."]) + '<div class="small ltr" style="margin-top:4px;opacity:.6">' + esc(String(e).slice(0, 40)) + "</div></div>";
        });
      };
      img.src = URL.createObjectURL(f);
    };
  };
  // Show the lab-report results as a table with a status for each test.
  function show(o) {
    if (!o.readable || !o.tests || !o.tests.length) {
      $("#lres").innerHTML = '<div class="alert doc"><b>⚕ ' + t(["ما قدرت أقرأ نتائج واضحة من الصورة", "I couldn't read clear results from this photo"]) + "</b>" + t(["تأكد إنها ورقة تحليل، وإن الأرقام واضحة وبدون انعكاس. وإذا ما نفع، اسأل طبيبك.", "Make sure it's a lab report with clear numbers and no glare. If it still fails, ask your doctor."]) + "</div>"; return;
    }
    var h = '<div class="tbl"><table><tr><th>' + t(["الفحص", "Test"]) + "</th><th>" + t(["النتيجة", "Result"]) + "</th><th></th></tr>" + o.tests.map(function (x) {
      var p = PILL[x.status] || PILL.unknown;
      return '<tr><td><b class="ltr">' + esc(x.name) + '</b><div class="small">' + esc(L() ? x.en : x.ar) + '</div></td><td class="ltr">' + esc(x.value) + " " + esc(x.unit) + '</td><td><span class="pill ' + p[0] + '">' + p[1 + L()] + "</span></td></tr>"; }).join("") + "</table></div>";
    h += '<div class="alert ' + (o.see_doctor ? "doc" : "green") + ' mt">' + (o.see_doctor ? "<b>⚕ " + t(["يُفضَّل مراجعة الطبيب", "We recommend seeing a doctor"]) + "</b>" : "") + esc(L() ? o.summary_en : o.summary_ar) + "</div>";
    if (o.hba1c || o.fasting_mgdl) h += '<button class="btn mt" id="luse">➜ ' + t(["استخدم نتيجتي في حاسبة الخطر", "Use my results in the risk test"]) + "</button>";
    if (o.chol_total || o.hdl || o.tg) h += ' <button class="btn ghost mt" id="lai">🔬 ' + t(["توقع حالتي بعد سنة بنموذجنا", "Predict my next year with our model"]) + "</button>";
    $("#lres").innerHTML = h;
    if ($("#lai")) $("#lai").onclick = function () { var mm = o.lipid_unit === "mmol/L", k = mm ? 38.67 : 1, r = function (v, f) { return v ? Math.round(v * f) : null; };
      window.GR_LABAI_FILL({ tc: r(o.chol_total, k), ldl: r(o.ldl, k), hdl: r(o.hdl, k), tg: r(o.tg, mm ? 88.57 : 1), fpg: o.fasting_mgdl || null }); };
    if ($("#luse")) $("#luse").onclick = function () { if (window.GR) window.GR.setLabs({ a1c: o.hba1c || "", fpg: o.fasting_mgdl || "", unit: "mg" }); location.hash = "quiz"; };
  }


  /* ================= 3. GLUCOMETER PHOTO -> glucose log ================= */
  var MPROMPT = "This is a photo of a blood glucose meter (glucometer) screen. Read the main glucose reading shown on the display. " +
    "Return ONLY JSON: {\"readable\":true|false,\"value\":number|null,\"unit\":\"mg/dL\"|\"mmol/L\"|null,\"note\":\"short reason if not readable\"}. " +
    "If the unit is not shown, infer it: values under 35 are mmol/L, otherwise mg/dL. If the screen shows LO or HI, set readable=false and note it. Do not guess digits you cannot see.";
  // Resize a photo and convert it to base64 JPEG for Gemini.
  function toB64(file, cb) { var img = new Image(); img.onload = function () { var mx = 1400, sc = Math.min(1, mx / Math.max(img.width, img.height)), cv = document.createElement("canvas");
    cv.width = img.width * sc; cv.height = img.height * sc; cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); cb(cv.toDataURL("image/jpeg", .85)); }; img.src = URL.createObjectURL(file); }
  window.addMeterButton = function () {
    var anchor = document.getElementById("ladd"); if (!anchor || document.getElementById("mfileM")) return;
    var wrap = document.createElement("div"); wrap.className = "mt";
    wrap.innerHTML = '<label class="btn ghost">📷 ' + t(["صوّر شاشة جهاز السكر", "Photograph your meter screen"]) + '<input type="file" accept="image/*" capture="environment" id="mfileM" hidden></label>' +
      '<span class="small"> ' + t(["والذكاء الاصطناعي يقرأ الرقم ويسجله لك", "and the AI reads and logs the number for you"]) + '</span><div id="mres2" class="mt"></div>';
    anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    document.getElementById("mfileM").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var out = document.getElementById("mres2");
      out.innerHTML = '<span class="spinner"></span> ' + t(["أقرأ الرقم من شاشة الجهاز…", "Reading the number from the screen…"]);
      toB64(f, function (data) {
        gem(data.split(",")[1], MPROMPT).then(function (o) {
          var v = parseFloat(o.value);
          if (!o.readable || !(v > 0)) { out.innerHTML = '<div class="alert doc"><b>⚕ ' + t(["ما قدرت أقرأ الرقم بوضوح", "I couldn't read the number clearly"]) + "</b>" + t(["صوّر الشاشة من قريب وبدون انعكاس، أو اكتب الرقم بنفسك. وإذا الجهاز يعرض LO أو HI، تعامل معها كحالة عاجلة واتصل بطبيبك.", "Photograph the screen closer without glare, or type the number. If the meter shows LO or HI, treat it as urgent and contact your doctor."]) + "</div>"; return; }
          var mmol = o.unit === "mmol/L" || v < 35;
          document.getElementById("lv").value = v; document.getElementById("lu").value = mmol ? "mmol" : "mg";
          var mg = Math.round(mmol ? v * 18 : v);
          document.getElementById("ladd").click();
          out.innerHTML = '<div class="alert green">🤖 ' + t(["قرأت من الشاشة:", "Read from the screen:"]) + ' <b class="ltr">' + v + " " + (mmol ? "mmol/L" : "mg/dL") + "</b> — " + t(["تم تسجيلها ✓", "logged ✓"]) + "</div>";
          if (mg < 70) { out.innerHTML += '<div class="alert doc"><b>🆘 ' + t(["القراءة منخفضة — أفتح لك دليل الهبوط", "Low reading — opening the low-sugar guide"]) + "</b></div>"; setTimeout(function () { location.hash = "sos"; }, 1800); }
        }, function (e) { var off = e === "auth" || e === "nokey"; out.innerHTML = '<div class="alert doc"><b>⚕ ' + t(off ? ["قراءة الصور غير متاحة على هذا الجهاز حالياً", "Photo reading isn't available on this device right now"] : ["تعذّرت القراءة", "Couldn't read it"]) + "</b>" + t(["اكتب الرقم بنفسك في الخانة فوق.", "Type the number in the box above."]) + '<div class="small ltr" style="opacity:.6">' + esc(String(e).slice(0, 40)) + "</div></div>"; });
      });
    };
  };
  /* ================= 2. LOW-SUGAR EMERGENCY ================= */
  var timer = null;
  // Read an instruction aloud on the SOS page.
  function speak(txt) { if (location.hash !== "#sos") return; try { var u = new SpeechSynthesisUtterance(txt); u.lang = L() ? "en-US" : "ar-SA"; u.rate = .95; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
  // Short alarm sound.
  function beep() { try { var c = new (window.AudioContext || window.webkitAudioContext)(); [0, .3, .6].forEach(function (d) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(c.destination); o.start(c.currentTime + d); o.stop(c.currentTime + d + .2); }); } catch (e) {} }
  // Saved family phone number for SOS.
  function fam() { try { return localStorage.getItem("gr_family") || ""; } catch (e) { return ""; } }
  window.renderSOS = function () {
    var el = $("#p-sos"); if (!el) return;
    el.innerHTML = '<section class="block"><div class="wrap" style="max-width:760px">' +
      '<h2 style="color:#A32D2D">🆘 ' + t(["سكري نازل؟ أنا معك خطوة بخطوة", "Low sugar? I'll guide you step by step"]) + "</h2>" +
      '<div class="alert doc"><b>🚑 ' + t(["إذا الشخص فاقد الوعي، أو ما يقدر يبلع، أو عنده تشنج: لا تعطه شي بالفم، واتصل بالإسعاف فوراً.", "If the person is unconscious, can't swallow, or is having a seizure: give nothing by mouth and call emergency now."]) +
      '</b><a class="btn" href="tel:9999" style="margin-top:8px">📞 ' + t(["اتصل 9999", "Call 9999"]) + "</a></div>" +
      '<div class="card mt" id="sosStep"></div>' +
      '<div class="card mt"><h3>💬 ' + t(["أرسل لأهلي", "Alert my family"]) + '</h3><div class="row" style="align-items:flex-end"><div class="q"><label class="t">' + t(["رقم أحد أهلك (يُحفظ في جهازك فقط)", "A family member's number (saved on this device only)"]) +
      '</label><input type="text" id="famNum" dir="ltr" placeholder="+968 9xxxxxxx" value="' + esc(fam()) + '"></div></div>' +
      '<button class="btn ghost" id="sendWA">🟢 WhatsApp</button> <button class="btn ghost" id="sendSMS">✉️ SMS</button><div class="small mt" id="sosLoc"></div></div>' +
      '<p class="small mt">' + t(["الإرشادات حسب قاعدة 15-15 من الجمعية الأمريكية للسكري (ADA). هذه الصفحة لا تغني عن الإسعاف أو الطبيب.", "Guidance follows the ADA 15-15 rule. This page doesn't replace emergency services or your doctor."]) + "</p></div></section>";
    step1();
    function msg(cb) {
      var base = t(["🆘 سكري نازل وأحتاج مساعدة. (رسالة من GlucoRisk Oman)", "🆘 My blood sugar is low and I need help. (sent from GlucoRisk Oman)"]);
      if (!navigator.geolocation) return cb(base);
      $("#sosLoc").innerHTML = '<span class="spinner"></span> ' + t(["أحدد موقعك…", "Getting your location…"]);
      navigator.geolocation.getCurrentPosition(function (p) { $("#sosLoc").textContent = "📍 ✓"; cb(base + " " + t(["موقعي:", "My location:"]) + " https://maps.google.com/?q=" + p.coords.latitude.toFixed(5) + "," + p.coords.longitude.toFixed(5)); },
        function () { $("#sosLoc").textContent = ""; cb(base); }, { timeout: 6000 });
    }
    function num() { var n = $("#famNum").value.replace(/[^\d+]/g, ""); try { localStorage.setItem("gr_family", n); } catch (e) {} return n; }
    $("#sendWA").onclick = function () { var n = num().replace("+", ""); msg(function (m) { location.href = "https://wa.me/" + n + "?text=" + encodeURIComponent(m); }); };
    $("#sendSMS").onclick = function () { var n = num(); msg(function (m) { location.href = "sms:" + n + "?&body=" + encodeURIComponent(m); }); };
  };
  // Replace the SOS step box content.
  function box(html) { var b = $("#sosStep"); if (b) b.innerHTML = html; }
  // SOS step 1: take 15 g of fast sugar.
  function step1(round) {
    clearInterval(timer); round = round || 1;
    var say = t(["خذ الحين 15 جرام سكر سريع: نص كوب عصير، أو ملعقة كبيرة سكر أو عسل، أو 3 إلى 4 حبات حلاوة جلوكوز.", "Take 15 grams of fast sugar now: half a cup of juice, a tablespoon of sugar or honey, or 3 to 4 glucose tablets."]);
    box("<h3>" + t(["الخطوة 1", "Step 1"]) + (round > 1 ? " · " + t(["المحاولة ", "Round "]) + round : "") + "</h3><p style=\"font-size:20px;font-weight:700\">🧃 " + say +
      '</p><button class="btn" id="took">✓ ' + t(["أخذت السكر — شغّل المؤقت", "Done — start the timer"]) + "</button>");
    speak(say);
    $("#took").onclick = function () { step2(round); };
  }
  // SOS step 2: 15-minute timer, then re-check.
  function step2(round) {
    var end = Date.now() + 15 * 60000;
    box("<h3>" + t(["الخطوة 2: انتظر 15 دقيقة", "Step 2: wait 15 minutes"]) + '</h3><div id="clock" class="ltr" style="font-size:64px;font-weight:800;color:#A32D2D;text-align:center">15:00</div><p class="center">' +
      t(["اجلس وارتاح، ولا تسوق. إذا صرت أسوأ أو تشوشت، اتصل 9999.", "Sit and rest; don't drive. If you get worse or confused, call 9999."]) + '</p><button class="lang" id="skipT">' + t(["قست قبل الوقت", "I measured early"]) + "</button>");
    speak(t(["ممتاز. اجلس وارتاح، وبنقيس بعد ربع ساعة.", "Good. Sit and rest, we'll measure again in fifteen minutes."]));
    clearInterval(timer);
    timer = setInterval(function () { var s = Math.max(0, Math.round((end - Date.now()) / 1000)), c = $("#clock"); if (!c) { clearInterval(timer); return; }
      c.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); if (!s) { clearInterval(timer); beep(); step3(round); } }, 500);
    $("#skipT").onclick = function () { clearInterval(timer); step3(round); };
  }
  // SOS step 3: sugar is back up, eat a snack.
  function step3(round) {
    var say = t(["الحين قِس السكر مرة ثانية وأدخل الرقم.", "Now measure your sugar again and enter the number."]);
    box("<h3>" + t(["الخطوة 3", "Step 3"]) + "</h3><p style=\"font-size:20px;font-weight:700\">🩸 " + say + '</p><div class="row" style="align-items:flex-end"><div class="q"><input type="number" id="again" placeholder="mg/dL"></div><div class="q"><button class="btn" id="chk">' + t(["تحقق", "Check"]) + '</button></div></div><div id="res3"></div>');
    speak(say);
    $("#chk").onclick = function () {
      var v = parseFloat($("#again").value); if (!(v > 0)) return;
      if (v < 54 || (v < 70 && round >= 3)) { $("#res3").innerHTML = '<div class="alert doc"><b>🚑 ' + t(["السكر ما زال منخفضاً جداً. اتصل بالإسعاف الحين.", "Sugar is still very low. Call emergency now."]) + '</b><a class="btn" href="tel:9999">📞 9999</a></div>'; speak(t(["اتصل بالإسعاف الحين", "Call emergency now"])); }
      else if (v < 70) { speak(t(["ما زال منخفض. نعيد مرة ثانية.", "Still low. Let's repeat."])); step1(round + 1); }
      else { var ok = t(["الحمد لله، سكرك رجع فوق 70. كل وجبة خفيفة فيها نشويات وبروتين، مثل خبز مع لبنة، إذا وجبتك الجاية بعد أكثر من ساعة. وأخبر طبيبك عن الهبوط.", "Your sugar is back above 70. Eat a small snack with carbs and protein if your next meal is over an hour away, and tell your doctor about this low."]);
        $("#res3").innerHTML = '<div class="alert green"><b>✅ ' + v + " mg/dL</b>" + ok + '</div><button class="lang" id="restart">' + t(["ابدأ من جديد", "Start again"]) + "</button>"; speak(ok); $("#restart").onclick = function () { step1(); }; }
    };
  }
})();
