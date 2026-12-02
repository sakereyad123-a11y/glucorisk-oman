/* GlucoRisk Oman — "Lab AI": two models we trained on real clinical datasets (notebook/train_lab_models.py)
   A) diagnosis from lab numbers (Pima, 768 people)   B) diabetes progression after one year (Efron et al. 2004, 442 patients) */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  // Current language.
  function L() { return window.GR ? window.GR.L() : 0; }
  // Pick Arabic or English.
  function t(a) { return a[L()]; }
  // Escape text before putting it into HTML.
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // forward pass of the exported model: standardise -> layers (ReLU between, sigmoid / identity at the end)
  function run(net, x) {
    var h = x.map(function (v, i) { return (v - net.mean[i]) / net.scale[i]; });
    net.layers.forEach(function (ly, li) {
      var o = ly.b.map(function (b, j) { var s = b; for (var i = 0; i < h.length; i++) s += h[i] * ly.W[i][j]; return s; });
      h = li < net.layers.length - 1 ? o.map(function (v) { return Math.max(0, v); }) : o;
    });
    return net.kind === "clf" ? 1 / (1 + Math.exp(-h[0])) : h[0];
  }
  // per-feature contribution for the (linear) best models = weight x standardised value
  function contrib(net, x) { var W = net.layers[0].W; return x.map(function (v, i) { return W[i][0] * (v - net.mean[i]) / net.scale[i]; }); }

  window.LAB_RUN = run; // used by tests/
  var pre = {}; // values passed from the lab-report reader
  window.GR_LABAI_FILL = function (o) { pre = o || {}; location.hash = "labai"; window.renderLabAI(); };

  // Read a number field (null if empty).
  function num(id) { var v = parseFloat(($("#" + id) || {}).value); return isFinite(v) ? v : null; }
  // HTML for one number input.
  function field(id, lab, ph, val, hint) {
    return '<div class="q"><label class="t">' + lab + '</label><input type="number" step="any" id="' + id + '" placeholder="' + ph + '" value="' + (val == null ? "" : esc(val)) + '">' + (hint ? '<div class="small">' + hint + "</div>" : "") + "</div>";
  }

  window.renderLabAI = function () {
    var el = $("#p-labai"), M = window.LAB_MODELS; if (!el || !M) return;
    var A = M.A, B = M.B, pa = A.metrics, pb = B.metrics;
    el.innerHTML = '<section class="block"><div class="wrap" style="max-width:900px">' +
      "<h2>🔬 " + t(["مختبر الذكاء الاصطناعي", "Lab AI"]) + "</h2>" +
      "<p>" + t(["نموذجين دربناهم بأنفسنا على بيانات مرضى حقيقية منشورة، يقرون أرقام تحاليلك: الأول يقدّر احتمال السكري، والثاني يتوقع لمرضى السكري كيف بتكون حالتهم بعد سنة.",
        "Two models we trained ourselves on real published patient data. They read your lab numbers: the first estimates the chance of diabetes, the second predicts, for people with diabetes, how their condition may change over one year."]) + "</p>" +
      '<div class="tabs" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"><button class="btn" id="tabA">🧪 ' + t(["هل عندي سكري؟", "Do I have diabetes?"]) + '</button><button class="btn ghost" id="tabB">📈 ' + t(["توقع حالتي بعد سنة", "My condition in one year"]) + "</button></div>" +

      // ---------------- A
      '<div class="card" id="boxA"><h3>' + t(["النموذج الأول: تقدير السكري من أرقام التحليل", "Model 1: diabetes estimate from lab numbers"]) + "</h3>" +
      '<div class="small">' + t(["تدرّب على ", "Trained on "]) + '<span class="ltr">' + A.n + "</span> " + t(["شخص (بيانات Pima، المعهد الوطني الأمريكي للسكري والكلى). الدقة على بيانات اختبار ما شافها: ", "people (Pima data, US National Institute of Diabetes and Digestive and Kidney Diseases). On unseen test data: "]) +
        '<b class="ltr">AUC ' + pa.auc.toFixed(2) + " · Recall " + Math.round(pa.recall * 100) + "%</b></div>" +
      '<div class="row mt">' +
        field("aG", t(["السكر بعد ساعتين (mg/dL)", "2-hour glucose (mg/dL)"]), "140", pre.ogtt, t(["من فحص تحمّل الجلوكوز، أو سكر بعد الأكل بساعتين", "From a glucose-tolerance test, or 2 hours after a meal"])) +
        field("aBMI", t(["مؤشر كتلة الجسم BMI", "BMI"]), "28", pre.bmi, t(["أو اتركه وأدخل الطول والوزن تحت", "Or leave it and enter height & weight below"])) +
        field("aH", t(["الطول (سم)", "Height (cm)"]), "165", null) + field("aW", t(["الوزن (كجم)", "Weight (kg)"]), "75", null) +
        field("aBP", t(["الضغط السفلي (الانبساطي)", "Diastolic blood pressure"]), "75", pre.dia) +
        field("aAge", t(["العمر", "Age"]), "40", pre.age) +
        field("aPreg", t(["عدد مرات الحمل (0 للرجال)", "Number of pregnancies (0 for men)"]), "0", 0) +
        '<div class="q"><label class="t">' + t(["أحد من أهلك عنده سكري؟", "Diabetes in your family?"]) + '</label><select id="aFam"><option value="0.24">' + t(["لا", "No"]) + '</option><option value="0.37">' + t(["قريب واحد", "One relative"]) + '</option><option value="0.63">' + t(["الأب أو الأم أو أكثر من قريب", "A parent, or several relatives"]) + "</option></select></div>" +
      '</div><button class="btn mt" id="goA">' + t(["احسب", "Calculate"]) + '</button><div id="outA"></div></div>' +

      // ---------------- B
      '<div class="card" id="boxB" style="display:none"><h3>' + t(["النموذج الثاني: توقع تطور السكري بعد سنة", "Model 2: diabetes progression after one year"]) + "</h3>" +
      '<div class="small">' + t(["لمرضى السكري. تدرّب على ", "For people with diabetes. Trained on "]) + '<span class="ltr">' + B.n + "</span> " + t(["مريض سكري تابعوهم سنة (Efron وآخرون، Annals of Statistics 2004). يميّز اللي حالتهم بتتطور بسرعة بدقة ", "patients followed for a year (Efron et al., Annals of Statistics 2004). It spots fast progression with "]) +
        '<b class="ltr">AUC ' + pb.auc_top_third.toFixed(2) + "</b> · <span class=\"ltr\">R² " + pb.r2.toFixed(2) + "</span></div>" +
      '<div class="q mt"><label class="t">' + t(["وحدة التحاليل", "Lab units"]) + '</label><select id="bU"><option value="mg">mg/dL</option><option value="mmol">mmol/L</option></select></div>' +
      '<div class="row">' +
        field("bTC", t(["الكوليسترول الكلي", "Total cholesterol"]), "190", pre.tc) + field("bLDL", "LDL", "115", pre.ldl) + field("bHDL", "HDL", "50", pre.hdl) +
        field("bTG", t(["الدهون الثلاثية", "Triglycerides"]), "120", pre.tg) + field("bGlu", t(["سكر صائم", "Fasting glucose"]), "100", pre.fpg) +
        field("bSys", t(["الضغط العلوي", "Systolic BP"]), "130", null) + field("bDia", t(["الضغط السفلي", "Diastolic BP"]), "80", pre.dia) +
        field("bBMI", "BMI", "28", pre.bmi) + field("bAge", t(["العمر", "Age"]), "50", pre.age) +
      '</div><button class="btn mt" id="goB">' + t(["توقّع", "Predict"]) + '</button><div id="outB"></div></div>' +

      '<div class="alert doc mt"><b>⚕ ' + t(["للتوعية فقط", "For awareness only"]) + "</b>" + t(["هذي نماذج تعليمية مدرّبة على بيانات من أمريكا، وما تشخّص. التشخيص يكون بفحص دم عند الطبيب، وأي قرار عن علاجك يكون معه.", "These are educational models trained on US data and do not diagnose. Diagnosis is by a blood test with a doctor, and any treatment decision is made with them."]) + "</div>" +
      '<p class="small">' + t(["كود التدريب: ", "Training code: "]) + '<span class="ltr">notebook/train_lab_models.py</span> · ' + t(["البيانات: ", "Data: "]) + '<span class="ltr">data/pima_diabetes.csv, data/efron_diabetes_progression.csv</span></p>' +
      '<figure style="margin:0"><img loading="lazy" src="assets/figures/07_lab_models.png" alt="training results" style="max-width:100%;border-radius:12px;border:1px solid var(--line)"></figure>' +
      "</div></section>";

    var tab = function (b) { $("#boxA").style.display = b ? "none" : ""; $("#boxB").style.display = b ? "" : "none"; $("#tabA").className = b ? "btn ghost" : "btn"; $("#tabB").className = b ? "btn" : "btn ghost"; };
    $("#tabA").onclick = function () { tab(0); }; $("#tabB").onclick = function () { tab(1); };
    if (pre.tc || pre.ldl || pre.hdl || pre.tg) tab(1);

    // ---------- model A
    $("#goA").onclick = function () {
      var bmi = num("aBMI"), h = num("aH"), w = num("aW");
      if (!bmi && h && w) bmi = w / Math.pow(h / 100, 2);
      var g = num("aG"), age = num("aAge"), med = A.medians;
      if (!g || !bmi || !age) { $("#outA").innerHTML = '<div class="err mt">' + t(["أدخل السكر والعمر والـ BMI (أو الطول والوزن).", "Enter glucose, age and BMI (or height & weight)."]) + "</div>"; return; }
      var x = [num("aPreg") || 0, g, num("aBP") || med.BloodPressure, bmi, parseFloat($("#aFam").value), age];
      var p = run(A.net, x), hi = p >= A.threshold, c = contrib(A.net, x);
      var names = [t(["الحمل", "Pregnancies"]), t(["السكر", "Glucose"]), t(["الضغط", "Blood pressure"]), "BMI", t(["الوراثة", "Family history"]), t(["العمر", "Age"])];
      var top = c.map(function (v, i) { return [names[i], v]; }).filter(function (z) { return z[1] > 0.1; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
      $("#outA").innerHTML = '<div class="alert ' + (hi ? "doc" : "green") + ' mt"><div style="font-size:30px;font-weight:800" class="ltr">' + Math.round(p * 100) + "%</div><b>" +
        (hi ? t(["احتمال مرتفع، يُنصح بفحص HbA1c عند الطبيب", "High chance, a HbA1c test with your doctor is recommended"]) : t(["احتمال منخفض", "Low chance"])) + "</b>" +
        (top.length ? '<div class="small mt">' + t(["أكثر شي رفع النسبة: ", "What raised it most: "]) + top.map(function (z) { return z[0]; }).join("، ") + "</div>" : "") +
        '<div class="small">' + t(["العتبة: ", "Threshold: "]) + '<span class="ltr">' + Math.round(A.threshold * 100) + "%</span> — " + t(["اخترناها عشان نلقط 3 من كل 4 حالات سكري.", "chosen to catch 3 of every 4 diabetes cases."]) + "</div></div>";
    };

    // ---------- model B
    $("#goB").onclick = function () {
      var mm = $("#bU").value === "mmol", k = mm ? 38.67 : 1, kt = mm ? 88.57 : 1, kg = mm ? 18 : 1;
      var tc = num("bTC"), ldl = num("bLDL"), hdl = num("bHDL"), tg = num("bTG"), glu = num("bGlu"), sys = num("bSys"), dia = num("bDia"), bmi = num("bBMI"), age = num("bAge");
      if ([tc, hdl, tg, glu, bmi, age].some(function (v) { return !v; })) { $("#outB").innerHTML = '<div class="err mt">' + t(["أدخل الكوليسترول والـ HDL والدهون الثلاثية والسكر والـ BMI والعمر.", "Enter cholesterol, HDL, triglycerides, glucose, BMI and age."]) + "</div>"; return; }
      tc *= k; hdl *= k; ldl = ldl ? ldl * k : Math.max(20, tc - hdl - tg * kt / 5); tg *= kt; glu *= kg;
      var map = sys && dia ? (sys + 2 * dia) / 3 : dia ? dia + 13 : 95;
      var sexMean = B.net.mean[1]; // the dataset does not say which code is male/female, so we keep sex neutral
      var x = [age, sexMean, bmi, map, tc, ldl, hdl, tc / hdl, Math.log(tg), glu];
      var y = Math.max(B.range[0], Math.min(B.range[1], run(B.net, x)));
      var lv = y < B.cuts[0] ? 0 : y < B.cuts[1] ? 1 : 2, c = contrib(B.net, x);
      var groups = [[t(["الوزن (BMI)", "Weight (BMI)"]), c[2]], [t(["الضغط", "Blood pressure"]), c[3]], [t(["الكوليسترول", "Cholesterol"]), c[4] + c[5] + c[6] + c[7]], [t(["الدهون الثلاثية", "Triglycerides"]), c[8]], [t(["السكر", "Glucose"]), c[9]], [t(["العمر", "Age"]), c[0]]];
      var top = groups.filter(function (z) { return z[1] > 3; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
      var labs = [["green", t(["تطوّر بطيء متوقع", "Slow progression expected"]), t(["أرقامك قريبة من اللي حالتهم استقرت خلال سنة. كمّل على نفس النظام.", "Your numbers look like people whose condition stayed stable for a year. Keep it up."])],
        ["amber", t(["تطوّر متوسط", "Moderate progression"]), t(["فيه مجال للتحسن. الأكل والمشي ونزول الوزن يفرقون كثير.", "There is room to improve. Food, walking and weight loss make a real difference."])],
        ["doc", t(["تطوّر سريع متوقع", "Fast progression expected"]), t(["أرقامك تشبه اللي حالتهم ساءت أسرع خلال سنة. راجع طبيبك قريب عشان يراجع خطتك.", "Your numbers look like people whose condition worsened faster within a year. See your doctor soon to review your plan."])]][lv];
      var pct = Math.round((y - B.range[0]) / (B.range[1] - B.range[0]) * 100);
      $("#outB").innerHTML = '<div class="alert ' + labs[0] + ' mt"><b style="font-size:20px">' + labs[1] + "</b>" +
        '<div style="position:relative;height:14px;border-radius:7px;margin:10px 0;background:linear-gradient(90deg,#C0DD97,#FAC775,#F09595);direction:ltr"><i style="position:absolute;top:-4px;left:calc(' + pct + '% - 5px);width:10px;height:22px;border-radius:4px;background:#2c2c2a"></i></div>' +
        '<div class="small ltr" style="display:flex;justify-content:space-between"><span>' + t(["بطيء", "slow"]) + "</span><span>" + t(["سريع", "fast"]) + "</span></div>" +
        "<div class=\"mt\">" + labs[2] + "</div>" + (top.length ? '<div class="small mt">' + t(["أكثر شي يرفع التوقع عندك: ", "What raises your prediction most: "]) + top.map(function (z) { return z[0]; }).join("، ") + "</div>" : "") +
        '<div class="small">' + t(["درجة التطوّر المتوقعة: ", "Predicted progression score: "]) + '<span class="ltr">' + Math.round(y) + " (" + B.range[0] + "–" + B.range[1] + ")</span></div></div>";
    };
    if (pre.tc || pre.ldl || pre.hdl || pre.tg) { $("#outB").innerHTML = '<div class="alert green mt">✓ ' + t(["نقلنا أرقام تحليلك. كمّل العمر والـ BMI والضغط، وبعدين اضغط «توقّع».", "We copied your lab numbers. Add age, BMI and blood pressure, then press Predict."]) + "</div>"; $("#bAge").focus(); }
  };
})();
