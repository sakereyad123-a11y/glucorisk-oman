/* GlucoRisk Oman — "Abdulmalik" (عبدالملك), the pixel-art nurse: guided tour + chatbot.
   The chatbot runs a text-classification model we trained (notebook/train_chatbot.py):
   character n-gram TF-IDF + multinomial logistic regression, 29 intents, Arabic dialect + English. */
(function () {
  "use strict";
  var CM = window.CHAT_MODEL, $ = function (s, r) { return (r || document).querySelector(s); };
  // Current language from the page direction.
  function L() { return document.body.dir === "ltr" ? 1 : 0; }
  // Pick Arabic or English from an [ar, en] pair.
  function tr(a) { return a[L()]; }
  // Escape text before putting it into HTML.
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- pixel art (16 x 20) ---------- */
  var ART = [
    "....OOOOOOOO....", "...OWWWRRWWWO...", "...OWWRRRRWWO...", "...OWWWRRWWWO...",
    "...OHHHHHHHHO...", "..OHHSSSSSSHHO..", "..OHSSSSSSSSHO..", "..OSSESSSSESSO..",
    "..OSSSSSSSSSSO..", "..OSBSSMMSSBSO..", "...OSSSSSSSSO...", "....OOSSSSOO....",
    "...ORRRWWRRRO...", "..ORRRRGWRRRRO..", ".OSORRRRGRRROSO.", ".OSORRRRGRRROSO.",
    ".OOORRRRGGRROOO.", "....OPPPPPPO....", "....OPPOOPPO....", "....OKKO.OKKO..."];
  var PAL = { O: "#2c2c2a", H: "#3b2416", S: "#e8b48a", E: "#2c2c2a", W: "#ffffff", R: "#A32D2D", B: "#F09595", M: "#791F1F", G: "#b4b2a9", P: "#444441", K: "#2c2c2a" };
  var LEGS = {
    stand: ["....OPPPPPPO....", "....OPPOOPPO....", "....OKKO.OKKO..."],
    run1: ["....OPPPPPPO....", "...OPPO..OPPO...", "..OKKO....OKKO.."],
    run2: ["....OPPPPPPO....", ".....OPPPPO.....", ".....OKKOKKO...."] };
  var ARM_DOWN = [[13, 14, "S"], [13, 15, "S"], [14, 14, "O"], [14, 15, "O"], [14, 16, "O"], [13, 16, "O"]];
  var ARM_UP = [[13, 13, "S"], [13, 12, "O"], [14, 12, "S"], [14, 11, "S"], [15, 11, "O"], [14, 10, "S"], [15, 10, "S"], [15, 9, "S"], [14, 9, "O"], [13, 11, "O"]];
  // One pixel of the pixel-art sprite.
  function px(x, y, c, cls) { return '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" fill="' + PAL[c] + '"' + (cls ? ' class="' + cls + '"' : "") + "/>"; }
  // Draw Abdulmalik as pixel-art SVG.
  function sprite() {
    var s = '<svg class="salem-svg" viewBox="0 0 16 20" shape-rendering="crispEdges" aria-hidden="true"><g class="body">';
    ART.slice(0, 17).forEach(function (row, y) {
      row = (row + "................").slice(0, 16);
      for (var x = 0; x < 16; x++) { var c = row[x]; if (c === "." || (x >= 13 && y >= 14)) continue;
        s += px(x, y, c, c === "E" ? "eye" : c === "M" ? "mouth" : ""); }
    });
    s += '<rect class="mouth-open" x="7" y="9" width="2" height="1.6" fill="#501313"/></g>';
    s += '<g class="arm-down">' + ARM_DOWN.map(function (a) { return px(a[0], a[1], a[2]); }).join("") + "</g>";
    s += '<g class="arm-up">' + ARM_UP.map(function (a) { return px(a[0], a[1], a[2]); }).join("") + "</g>";
    Object.keys(LEGS).forEach(function (k) { s += '<g class="legs legs-' + k + '">'; LEGS[k].forEach(function (row, dy) { for (var x = 0; x < 16; x++) if (row[x] !== ".") s += px(x, 17 + dy, row[x]); }); s += "</g>"; });
    return s + "</svg>";
  }

  /* ---------- retro sound effects (generated, no audio files) ---------- */
  var SND = { on: true, ctx: null };
  try { SND.on = localStorage.getItem("gr_sound") !== "0"; } catch (e) {}
  // Create the Web Audio context once.
  function actx() { if (!SND.ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; SND.ctx = new C(); } if (SND.ctx.state === "suspended") SND.ctx.resume(); return SND.ctx; }
  // Play one retro sound-effect note.
  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!SND.on) return; var c = actx(); if (!c) return; var t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain(); o.type = type || "square"; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + .02);
  }
  var SFX = {
    blip: function () { tone(520 + Math.random() * 160, .045, "square", .035); },
    hello: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .12, "square", .045, i * .09); }); },
    pop: function () { tone(300, .08, "sine", .08, 0, 700); },
    jump: function () { tone(330, .18, "square", .045, 0, 880); },
    step: function () { tone(140, .03, "triangle", .03); },
    alert: function () { [0, .25, .5].forEach(function (d) { tone(880, .18, "sawtooth", .04, d); tone(660, .18, "sawtooth", .04, d + .12); }); },
    happy: function () { [784, 988, 1175].forEach(function (f, i) { tone(f, .1, "triangle", .06, i * .08); }); }
  };
  window.addEventListener("pointerdown", function () { if (SND.on) actx(); }, { once: true });

  /* ---------- answers ---------- */
  var GO = function (p) { return function () { location.hash = p; }; };
  var A = {
    greet: [["هلا والله! 👋 أنا عبدالملك، ممرض GlucoRisk. اسألني عن السكري، أو قل «جولة» وأوريك الموقع.", "Hi! 👋 I'm Abdulmalik, GlucoRisk's nurse. Ask me about diabetes, or say \"tour\" and I'll show you around."]],
    thanks: [["العفو! صحتك تهمني 💚 إذا احتجت شي أنا هنا.", "You're welcome! Your health matters 💚 I'm here if you need anything."]],
    about_site: [["GlucoRisk Oman يقدّر خطر إصابتك بالسكري من النوع الثاني بشبكة عصبية دربها الفريق على 253,680 شخص، وفيه قارئ لشريط البول، وفاحص أدوية، وسجل لقراءات السكر.", "GlucoRisk Oman estimates your type 2 diabetes risk with a neural network our team trained on 253,680 people, plus a urine-strip reader, a medicine checker, and a glucose log."]],
    tour: [["يلا نبدأ الجولة! 🚶", "Let's start the tour! 🚶"], function () { startTour(); }],
    calc: [["تمام! بوديك للاختبار: 14 سؤال في 3 خطوات، وتطلع نتيجتك في دقيقة.", "Sure! Taking you to the test: 14 questions in 3 steps, one minute."], GO("quiz")],
    what_dm: [["السكري يعني إن السكر (الجلوكوز) في الدم يبقى مرتفع، لأن الجسم ما يفرز أنسولين كافي أو ما يستجيب له. الأنسولين هو المفتاح اللي يدخّل السكر للخلايا.", "Diabetes means blood glucose stays high because the body doesn't make enough insulin or doesn't respond to it. Insulin is the key that lets sugar into cells."]],
    types: [["النوع الأول: المناعة تدمر خلايا بيتا، غالباً عند الأطفال، وما ينمنع. النوع الثاني: الجسم يقاوم الأنسولين، غالباً عند الكبار، ويمكن تأخيره أو منعه بالوزن والحركة — وهذا اللي يتوقعه نموذجنا.", "Type 1: the immune system destroys beta cells, usually in children, and can't be prevented. Type 2: the body resists insulin, mostly in adults, and can be delayed or prevented with weight and activity — that's what our model predicts."]],
    symptoms: [["أشهر الأعراض: عطش شديد، كثرة التبول، نزول وزن بدون سبب، تعب، تشوش الرؤية، وبطء التئام الجروح. إذا عندك أكثر من عرض، راجع المركز الصحي لفحص الدم ⚕️", "Common symptoms: extreme thirst, frequent urination, unexplained weight loss, tiredness, blurred vision, slow-healing wounds. If you have several, get a blood test at your health centre ⚕️"]],
    prevent: [["أهم 3 أشياء: نزّل 5–7% من وزنك إذا كان زايد، امشِ 150 دقيقة في الأسبوع (يعني 30 دقيقة × 5 أيام)، وقلل السكريات والرز الأبيض. جرّب «ماذا لو؟» في صفحة النتيجة وشوف الفرق بنفسك.", "Top 3: lose 5–7% of your weight if overweight, walk 150 minutes a week (30 min × 5 days), and cut sugary drinks and white rice. Try \"What if?\" on the result page to see the difference."]],
    food: [["نصايحي: 3 تمرات بدل الصحن، الرز ربع الصحن والنص خضار، الكرك بدون سكر أو بنصه، والحلوى قطعة صغيرة بعد الأكل 🍽️", "My tips: 3 dates instead of a plateful, rice a quarter of the plate and half vegetables, karak without or with half sugar, and halwa a small piece after a meal 🍽️"]],
    exercise: [["المشي 15–20 دقيقة بعد العشا يفرق كثير، لأن العضلات تسحب السكر من الدم. الهدف 150 دقيقة في الأسبوع 🚶", "A 15–20 minute walk after dinner helps a lot — active muscles pull sugar from the blood. Aim for 150 minutes a week 🚶"]],
    ramadan: [["إذا خطرك مرتفع أو عندك سكري: افحص واستشر طبيبك قبل رمضان، افطر على ماي وتمرة، لا تأخر السحور، واكسر الصيام فوراً إذا السكر نزل تحت 70 أو طلع فوق 300.", "If your risk is high or you have diabetes: see your doctor before Ramadan, break your fast with water and a date, don't skip suhoor, and break the fast right away if sugar drops under 70 or goes over 300."]],
    hypo: [["هبوط السكر (أقل من 70): طبّق قاعدة 15-15 — خذ 15 جرام سكر سريع (نص كوب عصير أو 3 ملاعق صغيرة سكر)، وأعد القياس بعد 15 دقيقة. إذا ما تحسن، أو صار في تشوش أو إغماء، اتصل بالإسعاف 9999 🚑", "Low sugar (under 70): use the 15-15 rule — take 15 g of fast sugar (half a cup of juice or 3 teaspoons of sugar) and recheck in 15 minutes. If it doesn't improve, or there's confusion or fainting, call 9999 🚑"]],
    hyper: [["إذا السكر مرتفع: اشرب ماي، وخذ أدويتك كما وصفها طبيبك (لا تزيد الجرعة بنفسك)، وأعد القياس. إذا تكرر فوق 250، أو صاحبه قيء أو عطش شديد أو نفس سريع، راجع الطبيب أو الطوارئ فوراً ⚕️", "If sugar is high: drink water, take your medicines as prescribed (don't add extra), and recheck. If it stays over 250, or comes with vomiting, severe thirst or fast breathing, see a doctor or emergency right away ⚕️"]],
    ranges: [["للشخص السليم: الصائم أقل من 100 mg/dL، وبعد الأكل بساعتين أقل من 140. ولمرضى السكري (ADA): قبل الأكل 80–130، وبعد الأكل بساعتين أقل من 180.", "Healthy: fasting under 100 mg/dL, 2 hours after a meal under 140. For people with diabetes (ADA): 80–130 before meals, under 180 two hours after."]],
    a1c: [["التراكمي (HbA1c) يقيس متوسط السكر لآخر 2–3 أشهر: أقل من 5.7% طبيعي، 5.7–6.4% مقدمات سكري، و6.5% فوق سكري.", "HbA1c shows your average sugar over 2–3 months: under 5.7% normal, 5.7–6.4% prediabetes, 6.5% or more diabetes."]],
    strip: [["شريط البول ما يتلون إلا إذا تعدى سكر الدم ~180 (العتبة الكلوية)، عشان كذا يكشف متأخر. صوّر الشريط في قارئ الشريط واضغط على مربع الجلوكوز 🧪", "A urine strip only changes once blood sugar passes ~180 (the kidney threshold), so it catches diabetes late. Photograph it in the strip reader and tap the glucose pad 🧪"], GO("strip")],
    meds: [["اكتب اسم الدواء أو صوّر علبته، وأقولك تأثيره على السكر — وإذا سجّلت قراءتك، أربطها بحالتك. بس لا توقف أو تبدأ دواء بدون طبيبك 💊", "Type a medicine or photograph its box and I'll tell you its effect on sugar — and if you've logged a reading, I'll relate it to you. Never stop or start a medicine without your doctor 💊"], GO("meds")],
    log: [["سجّل قراءة جهازك (الجلوكوميتر) ونوعها (صائم، بعد الأكل…)، وتطلع لك في رسم بياني مع تنبيهات الهبوط والارتفاع 📈", "Log your meter reading and its timing (fasting, after a meal…) and you'll see it on a chart with low/high alerts 📈"], GO("log")],
    model: [["قلب الموقع شبكة عصبية (14 ← 32 ← 16 ← 1) دربها الفريق في Colab: AUC = 0.823 وتكشف 78.6% من المصابين. وأنا نفسي نموذج ثاني: مصنّف نصوص دربوه على 526 جملة عربي وإنجليزي عشان أفهم أسئلتك 🤖", "The site's core is a neural network (14 → 32 → 16 → 1) the team trained in Colab: AUC 0.823, catching 78.6% of cases. I'm another model: a text classifier trained on 526 Arabic and English sentences so I can understand you 🤖"], GO("about")],
    privacy: [["كل شي يصير داخل جهازك: الحاسبة ما تحفظ إجاباتك ولا ترسلها، والسجل ينحفظ في متصفحك بس 🔒", "Everything happens on your device: the calculator doesn't save or send your answers, and the log stays in your browser 🔒"]],
    insulin: [["الأنسولين هرمون تفرزه خلايا بيتا في البنكرياس، يفتح الخلايا عشان يدخلها السكر فينزل في الدم. مرضى النوع الأول يحتاجونه كإبر لأن أجسامهم ما تصنعه.", "Insulin is a hormone from the pancreas' beta cells; it opens cells so sugar can enter, lowering blood sugar. People with type 1 need it as injections because their bodies don't make it."]],
    pancreas: [["في البنكرياس جزر لانغرهانس: خلايا بيتا تفرز الأنسولين (ينزّل السكر)، وخلايا ألفا تفرز الجلوكاجون (يرفعه). التوازن بينهم يخلي السكر ثابت 🔬", "The pancreas has islets of Langerhans: beta cells release insulin (lowers sugar), alpha cells release glucagon (raises it). Their balance keeps sugar steady 🔬"], GO("measure")],
    kids: [["الحاسبة للكبار (18+)، لأن سكري الأطفال غالباً النوع الأول. إذا الطفل عطشان وايد ويروح الحمام كثير ونزل وزنه، وده لطبيب الأطفال اليوم 👶 — بس تقدر تتعلم معي في صفحة «كيف يُقاس السكر؟»", "The calculator is for adults (18+) because children's diabetes is usually type 1. If a child is very thirsty, urinates a lot and loses weight, see a paediatrician today 👶 — but you can learn with me on the \"How sugar is measured\" page."]],
    emergency: [["🚨 هذي ممكن تكون حالة طارئة. اتصل بالإسعاف الحين على 9999، أو روح أقرب طوارئ. إذا الشخص واعي وسكره نازل، أعطه سكر سريع.", "🚨 This may be an emergency. Call 9999 now or go to the nearest emergency department. If the person is awake and their sugar is low, give fast sugar."]],
    doctor: [["راجع الطبيب إذا: نتيجتك متوسطة أو مرتفعة، عندك أعراض، تحليلك في نطاق السكري، أو قراءاتك تتكرر فوق 250 أو تحت 70. الفحص بسيط في أي مركز صحي ⚕️", "See a doctor if: your result is moderate or high, you have symptoms, a lab result is in the diabetes range, or readings keep going over 250 or under 70. The test is simple at any health centre ⚕️"]],
    team: [["الموقع سواه فريق من الطلاب لمسابقة العناية الصحية، وتلقاهم في صفحة «عن النموذج» 🎓", "The site was built by a student team for a healthcare competition — see the About page 🎓"], GO("about")]
  };
  // Answer built from the user's own risk result.
  function dynResult() {
    var s = window.GR_STATE;
    if (!s) return [["ما سويت الاختبار لين الحين. تبغى نبدأ؟ 14 سؤال بس.", "You haven't taken the test yet. Shall we? Only 14 questions."], GO("quiz")];
    var lv = tr({ low: ["منخفض", "low"], mid: ["متوسط", "moderate"], high: ["مرتفع", "high"] }[s.lv]);
    var f = s.factors.length ? s.factors.join(tr(["، ", ", "])) : tr(["ما فيه عامل واضح", "no clear factor"]);
    return [["مؤشرك " + Math.round(s.p) + "% — خطر " + lv + ". أكثر شي رفعه: " + f + ". جرّب «ماذا لو؟» وشوف كيف ينزل. وتذكّر: المؤشر تقدير، والقرار لفحص الدم ⚕️", "Your index is " + Math.round(s.p) + "% — " + lv + " risk. What raised it most: " + f + ". Try \"What if?\" to see it drop. Remember: it's an estimate; a blood test decides ⚕️"]];
  }
  // Answer built from the user's latest glucose reading.
  function dynReading() {
    var log = []; try { log = JSON.parse(localStorage.getItem("gr_log") || "[]"); } catch (e) {}
    if (!log.length) return [["ما سجلت أي قراءة لين الحين. سجّل قراءة جهازك وأعلق لك عليها.", "No readings yet. Log one and I'll comment on it."], GO("log")];
    var v = log.reduce(function (a, b) { return b.ts >= a.ts ? b : a; }).v;
    return v < 70 ? numAnswer(v) : v > 180 ? numAnswer(v) : [["آخر قراءة " + v + " mg/dL — في النطاق 👍 كمل على كذا.", "Your last reading is " + v + " mg/dL — in range 👍 keep it up."]];
  }
  // Answer for a glucose number typed in the chat.
  function numAnswer(v) {
    if (v < 54) return [["🚨 " + v + " هبوط شديد! خذ 15 جرام سكر سريع الحين، وإذا في تشوش أو إغماء اتصل 9999.", "🚨 " + v + " is a severe low! Take 15 g of fast sugar now; if confused or fainting, call 9999."]];
    if (v < 70) return [[v + " يعتبر هبوط. " + A.hypo[0][0], v + " is low. " + A.hypo[0][1]]];
    if (v > 250) return [[v + " مرتفع وايد. " + A.hyper[0][0], v + " is very high. " + A.hyper[0][1]]];
    if (v > 180) return [[v + " مرتفع شوي. اشرب ماي وامشِ شوي إذا تقدر، وأعد القياس. وإذا تكرر، كلّم طبيبك ⚕️", v + " is a bit high. Drink water, walk a little if you can, and recheck. If it keeps happening, talk to your doctor ⚕️"]];
    return [[v + " في النطاق الطبيعي غالباً 👍 " + A.ranges[0][0], v + " is usually in range 👍 " + A.ranges[0][1]]];
  }

  /* ---------- the trained model (must match sklearn char_wb 2–5, sublinear tf, l2) ---------- */
  function norm(s) { return String(s).toLowerCase().replace(/[ً-ٟـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^a-z0-9؀-ۿ ]/g, " ").replace(/\s+/g, " ").trim(); }
  // Character n-grams (2–5) of each word — the same features scikit-learn used in training.
  function grams(t) { var out = []; t.split(" ").forEach(function (w) { if (!w) return; w = " " + w + " ";
    for (var n = 2; n <= 5; n++) { var off = 0; out.push(w.slice(off, off + n)); while (off + n < w.length) { off++; out.push(w.slice(off, off + n)); } } }); return out; }
  // Our trained chatbot: TF-IDF + logistic regression in the browser, returns intent and confidence.
  function classify(q) {
    var cnt = {}, z = CM.b.slice(), nrm = 0, vals = {};
    grams(norm(q)).forEach(function (g) { if (CM.w[g] !== undefined) cnt[g] = (cnt[g] || 0) + 1; });
    Object.keys(cnt).forEach(function (g) { var e = CM.w[g], idf = typeof e === "number" ? e : e[0]; vals[g] = (1 + Math.log(cnt[g])) * idf; nrm += vals[g] * vals[g]; });
    nrm = Math.sqrt(nrm) || 1;
    Object.keys(vals).forEach(function (g) { var e = CM.w[g]; if (typeof e !== "number") Object.keys(e[1]).forEach(function (i) { z[+i] += e[1][i] * vals[g] / nrm; }); });
    var m = Math.max.apply(null, z), ex = z.map(function (v) { return Math.exp(v - m); }), s = ex.reduce(function (a, b) { return a + b; }, 0), i = ex.indexOf(Math.max.apply(null, ex));
    return { intent: CM.classes[i], p: ex[i] / s, known: Object.keys(cnt).length };
  }
  var EMERG = /اغماء|إغماء|غيبوب|فاقد الوعي|ما يرد|الم (في )?الصدر|ألم (في )?الصدر|ضيق (في )?التنفس|ما يتنفس|تشنج|اسعاف|إسعاف|chest pain|faint|unconscious|not breathing|can'?t breathe|seizure|ambulance|emergency/i;
  // Pick the answer: safety rule first, then number rule, then the trained model; unsure → Gemini.
  function reply(q) {
    if (EMERG.test(q)) return { a: A.emergency, why: "safety rule" };
    var num = q.match(/(\d{2,3})/), sugarWord = /سكر|قراء|reading|sugar|glucose|mg/i.test(q);
    if (num && sugarWord && +num[1] >= 20 && +num[1] <= 600) return { a: numAnswer(+num[1]), why: "number rule" };
    var c = classify(q);
    if (c.known === 0 || c.p < (window.GR_AI_ON && window.GR_AI_ON() ? 0.5 : 0.25)) return { a: null, c: c };
    var a = c.intent === "my_result" ? dynResult() : c.intent === "my_reading" ? dynReading() : A[c.intent];
    return { a: a, c: c };
  }


  window.GR_CHAT = { classify: classify, reply: reply }; // used by tests/

  /* ---------- Gemini fallback: our trained model answers what it knows; Gemini answers the rest ---------- */
  var HIST = [];
  // Short context for Gemini: site features and the user's result/reading.
  function geminiContext() {
    var c = []; if (window.GR_STATE) c.push("User's diabetes risk index from our model: " + Math.round(window.GR_STATE.p) + "% (" + window.GR_STATE.lv + "), top factors: " + window.GR_STATE.factors.join(", "));
    try { var log = JSON.parse(localStorage.getItem("gr_log") || "[]"); if (log.length) { var l = log.reduce(function (a, b) { return b.ts >= a.ts ? b : a; }); c.push("Latest glucose-meter reading: " + l.v + " mg/dL"); } } catch (e) {}
    return c.join(". ");
  }
  var SYS = "You are Abdulmalik (عبدالملك), a friendly young Omani nurse character on GlucoRisk Oman, a student-built diabetes awareness website. " +
    "Answer ONLY about diabetes, blood sugar, healthy eating (including Omani food), exercise, Ramadan fasting, and how to use this website (pages: risk test, how sugar is measured, urine strip reader, medicine checker, glucose log, about the model). " +
    "Reply in the user's language; for Arabic use simple Gulf (Omani) dialect. Keep answers under 70 words, warm and clear, suitable for elderly people and children. " +
    "Never diagnose, never give medicine doses or insulin doses, never tell someone to start or stop a medicine; tell them to ask their doctor or pharmacist for anything about their own case. " +
    "For emergencies (fainting, chest pain, breathing trouble, confusion, very low sugar not improving) tell them to call 9999 immediately. " +
    "If the question is unrelated to health or diabetes, politely say you only help with diabetes topics.";
  // key from config, or saved on this device via  #gkey=KEY  (never sent to a server, never in the repo)
  (function () { var m = location.hash.match(/gkey=([^&]+)/); if (m) { try { localStorage.setItem("gr_gkey", decodeURIComponent(m[1])); } catch (e) {} history.replaceState(null, "", location.pathname + location.search + "#home"); } })();
  // Ask Gemini through the proxy, trying several models with timeouts.
  function askGemini(q) {
    var cfg = window.GR_CONFIG || {}; if (!window.GR_AI_ON()) return Promise.reject("nokey");
    var ctx = geminiContext(), contents = HIST.slice(-6).concat([{ role: "user", parts: [{ text: (ctx ? "[Context: " + ctx + "]\n" : "") + q }] }]);
    var models = cfg.GEMINI_MODELS || ["gemini-3.8-flash"];
    function tryModel(i) {
      if (i >= models.length) return Promise.reject("fail");
      var ctl = window.AbortController ? new AbortController() : null; if (ctl) setTimeout(function () { ctl.abort(); }, 10000);
      return window.GR_GEMINI(models[i], { systemInstruction: { parts: [{ text: SYS }] }, contents: contents, generationConfig: { maxOutputTokens: 300, temperature: .4 } }, ctl ? ctl.signal : undefined).then(function (r) { if (r.status === 401 || r.status === 403) throw "auth"; if (!r.ok) return tryModel(i + 1); return r.json().then(function (j) {
        var t = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts ? j.candidates[0].content.parts.map(function (p) { return p.text || ""; }).join("").trim() : "";
        t = t.replace(/\*\*/g, "").replace(/^#+\s*/gm, ""); if (!t) throw "empty"; HIST.push({ role: "user", parts: [{ text: q }] }, { role: "model", parts: [{ text: t }] }); return { text: t, model: models[i] }; }); }, function (e) { if (e === "auth") throw e; return tryModel(i + 1); });
    }
    return tryModel(0);
  }
  /* ---------- UI ---------- */
  var CHIPS = [["احسب خطري", "Check my risk"], ["وش أعراض السكري؟", "Symptoms?"], ["السكر نازل وش أسوي؟", "My sugar is low"], ["اشرح نتيجتي", "Explain my result"], ["جولة في الموقع", "Tour"]];
  // Create the chat button, panel and pipe in the page.
  function build() {
    var el = document.createElement("div"); el.id = "salem";
    el.innerHTML = '<div class="salem-bubble" id="sBubble" hidden></div><button class="salem-btn" id="sBtn" aria-label="Abdulmalik">' + sprite() + '</button>' +
      '<div class="salem-panel" id="sPanel" hidden><div class="salem-head"><div class="salem-mini">' + sprite() + '</div><div><b>' + tr(["عبدالملك — ممرض GlucoRisk", "Abdulmalik — GlucoRisk nurse"]) + '</b><div class="small" style="color:#fff;opacity:.85">' + tr(["مساعد ذكي مدرَّب · يشتغل بدون إنترنت", "Trained assistant · works offline"]) + '</div></div><button id="sMute" aria-label="sound">' + (SND.on ? "🔊" : "🔇") + '</button><button id="sClose" aria-label="close">✕</button></div>' +
      '<div class="salem-msgs" id="sMsgs"></div><div class="salem-chips" id="sChips"></div><form class="salem-in" id="sForm"><input id="sIn" autocomplete="off" placeholder="' + tr(["اكتب سؤالك…", "Ask me something…"]) + '"><button class="btn sm">' + tr(["أرسل", "Send"]) + "</button></form></div>";
    document.body.appendChild(el);
    $("#sBtn").onclick = function () { var p = $("#sPanel"); p.hidden = !p.hidden; hideBubble(); SFX.pop(); act("jump"); if (!p.hidden) { if (!$("#sMsgs").children.length) say(A.greet[0]); $("#sIn").focus(); } };
    $("#sClose").onclick = function () { $("#sPanel").hidden = true; };
    $("#sMute").onclick = function () { SND.on = !SND.on; this.textContent = SND.on ? "🔊" : "🔇"; try { localStorage.setItem("gr_sound", SND.on ? "1" : "0"); } catch (e) {} if (SND.on) SFX.pop(); };
    initMotion();
    $("#sChips").innerHTML = CHIPS.map(function (c) { return '<button type="button">' + tr(c) + "</button>"; }).join("");
    Array.prototype.forEach.call($("#sChips").children, function (b) { b.onclick = function () { ask(b.textContent); }; });
    $("#sForm").onsubmit = function (e) { e.preventDefault(); var v = $("#sIn").value.trim(); if (v) { ask(v); $("#sIn").value = ""; } };
  }
  // Mouth animation while answering.
  function talk(ms) { var s = $("#salem"); s.classList.add("talking"); clearTimeout(talk.t); talk.t = setTimeout(function () { s.classList.remove("talking"); }, ms || 1600); }
  // Add a message bubble to the chat.
  function add(html, who) { var m = document.createElement("div"); m.className = "salem-m " + who; m.innerHTML = html; $("#sMsgs").appendChild(m); $("#sMsgs").scrollTop = 1e6; }
  // Show an answer with its source label.
  function say(pair, meta) {
    var txt = tr(pair), m = document.createElement("div"), i = 0; m.className = "salem-m bot"; $("#sMsgs").appendChild(m);
    if (/🚨/.test(txt)) { SFX.alert(); act("shake"); }
    talk(Math.min(5000, 22 * txt.length + 400));
    (function type() {
      i = Math.min(txt.length, i + 2); m.textContent = txt.slice(0, i); if (i % 4 === 0) SFX.blip(); $("#sMsgs").scrollTop = 1e6;
      if (i < txt.length) setTimeout(type, 18); else if (meta) m.innerHTML = esc(txt) + '<div class="salem-meta">' + meta + "</div>";
    })();
  }
  // Handle a user question end to end.
  function ask(q) {
    add(esc(q), "me"); var r = reply(q);
    setTimeout(function () {
      if (!r.a && window.GR_AI_ON()) {
        var wait = document.createElement("div"); wait.className = "salem-m bot"; wait.innerHTML = '<span class="spinner"></span>'; $("#sMsgs").appendChild(wait); talk(1500);
        askGemini(q).then(function (g) { wait.remove(); say([g.text, g.text], "Gemini (" + g.model + ") · " + tr(["تحقق دائماً مع طبيبك", "always check with your doctor"])); },
          function () { wait.remove(); say(["ما قدرت أوصل للمساعد الذكي الحين 🤔 جرّب تسألني بطريقة ثانية، أو اختر من الأزرار. وللأسئلة عن حالتك الخاصة اسأل طبيبك ⚕️", "I couldn't reach the smart assistant right now 🤔 Try rephrasing or pick a button. For your own case, ask your doctor ⚕️"]); });
        return;
      }
      if (!r.a) { say(["ما فهمت عليك تماماً 🤔 جرّب تسألني بطريقة ثانية، أو اختر من الأزرار تحت. وللأسئلة عن حالتك الخاصة، الأفضل تسأل طبيبك ⚕️", "I didn't quite get that 🤔 Try asking another way or pick a button below. For questions about your own case, it's best to ask your doctor ⚕️"], r.c ? "AI: " + r.c.intent + " · " + Math.round(r.c.p * 100) + "% — " + tr(["ثقة منخفضة", "low confidence"]) : ""); return; }
      say(r.a[0], r.c ? "AI: " + r.c.intent + " · " + Math.round(r.c.p * 100) + "%" : r.why);
      if (r.a[1]) setTimeout(r.a[1], 900);
    }, 350);
  }
  // Speech bubble next to Abdulmalik.
  function bubble(html, buttons) {
    var b = $("#sBubble"); b.hidden = false; b.innerHTML = html + (buttons ? '<div class="salem-bb">' + buttons + "</div>" : ""); talk(2500); placeUI();
    var n = 0; (function bl() { SFX.blip(); if (++n < 8) setTimeout(bl, 70); })(); return b;
  }
  // Hide the speech bubble.
  function hideBubble() { $("#sBubble").hidden = true; document.querySelectorAll(".tour-hl").forEach(function (e) { e.classList.remove("tour-hl"); }); }


  /* ---------- motion: runs along the bottom to stay under the mouse, jumps and waves ---------- */
  var MV = { x: 16, target: null, dir: 1, frame: 0, last: 0, running: false, busy: false };
  // Play an animation (jump, wave…).
  function act(kind) {
    var el = $("#salem"); if (!el) return; el.classList.remove(kind); void el.offsetWidth; el.classList.add(kind);
    if (kind === "jump") SFX.jump(); if (kind === "wave") { el.classList.add("waving"); setTimeout(function () { el.classList.remove("waving"); }, 1600); }
    setTimeout(function () { el.classList.remove(kind); }, 900);
  }
  // Position the chat panel next to Abdulmalik.
  function placeUI() {
    var vw = window.innerWidth, b = $("#sBubble"), p = $("#sPanel");
    if (b) b.style.left = Math.max(8, Math.min(vw - (b.offsetWidth || 300) - 8, MV.x - 20)) + "px";
    if (p) p.style.left = Math.max(8, Math.min(vw - (p.offsetWidth || 360) - 8, MV.x - 20)) + "px";
  }
  // Start Abdulmalik walking around and running from the mouse.
  function initMotion() {
    var el = $("#salem"); el.style.left = MV.x + "px"; el.style.insetInlineStart = "auto";
    var fine = window.matchMedia && window.matchMedia("(pointer:fine)").matches;
    if (fine) window.addEventListener("mousemove", function (e) { if (!warping && !e.target.closest("#nav a")) MV.target = e.clientX - 39; });
    $("#sBtn").addEventListener("mouseenter", function () { if (!MV.running) act("wave"); });
    function loop(t) {
      var panelOpen = !$("#sPanel").hidden || warping, tgt = MV.target;
      if (tgt !== null && !panelOpen) {
        tgt = Math.max(4, Math.min(window.innerWidth - 82, tgt));
        var d = tgt - MV.x, run = Math.abs(d) > 6;
        if (run) {
          MV.dir = d > 0 ? 1 : -1; MV.x += Math.sign(d) * Math.min(Math.abs(d), Math.max(5.5, Math.abs(d) / 10));
          if (t - MV.last > 110) { MV.last = t; MV.frame = 1 - MV.frame; if (MV.frame) SFX.step(); }
        }
        if (run !== MV.running) { MV.running = run; el.classList.toggle("running", run); if (!run) { MV.frame = 0; if (Math.random() < .35) act(Math.random() < .5 ? "jump" : "wave"); } }
        el.style.left = MV.x + "px"; el.dataset.frame = MV.running ? (MV.frame ? "run1" : "run2") : "stand";
        el.style.setProperty("--dir", MV.dir); placeUI();
      } else if (MV.running) { MV.running = false; el.classList.remove("running"); el.dataset.frame = "stand"; }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    setInterval(function () { if (!MV.running && $("#sPanel").hidden && document.visibilityState === "visible") act(Math.random() < .5 ? "jump" : "wave"); }, 9000);
  }

  /* ---------- page transition: Abdulmalik dives into a pixel pipe and pops back out ---------- */
  function pipeSVG() {
    var P = ["DDDDDDDDDDDDDDDD", "DLLRRRRRRRRRRRRD", "DLLRRRRRRRRRRRRD", "DDDDDDDDDDDDDDDD", ".DLRRRRRRRRRRRD.", ".DLRRRRRRRRRRRD.", ".DLRRRRRRRRRRRD.", ".DLRRRRRRRRRRRD.", ".DLRRRRRRRRRRRD.", ".DLRRRRRRRRRRRD."];
    var C = { D: "#501313", L: "#F09595", R: "#A32D2D" }, s = '<svg viewBox="0 0 16 10" shape-rendering="crispEdges">';
    P.forEach(function (row, y) { for (var x = 0; x < 16; x++) if (row[x] !== ".") s += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" fill="' + C[row[x]] + '"/>'; });
    return s + "</svg>";
  }
  var warping = false, WS = "idle", wTimers = [], leaveT = null;
  // setTimeout that can be cancelled with wclear().
  function wt(fn, ms) { wTimers.push(setTimeout(fn, ms)); }
  // Cancel pending warp-pipe timers.
  function wclear() { wTimers.forEach(clearTimeout); wTimers = []; }
  // Create the warp pipe element once.
  function ensurePipe(el) { var pipe = $("#sPipe"); if (!pipe) { pipe = document.createElement("div"); pipe.id = "sPipe"; pipe.innerHTML = pipeSVG(); el.appendChild(pipe); } }
  // Can Abdulmalik do the pipe animation now?
  function canWarp() { return $("#salem") && $("#sPanel").hidden && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function diveIn() {                       // pipe rises, he hops and slides in, then waits inside
    var el = $("#salem"); if (!canWarp() || WS === "diving" || WS === "in") return;
    wclear(); WS = "diving"; warping = true; ensurePipe(el); el.classList.remove("warp-out");
    el.classList.add("warp-pipe"); tone(196, .2, "square", .035, 0, 98);
    wt(function () { act("jump"); }, 120);
    wt(function () { el.classList.add("warp-in"); [784, 659, 523, 392, 262].forEach(function (f, i) { tone(f, .06, "square", .035, i * .05); }); }, 380);
    wt(function () { WS = "in"; }, 830);
  }
  function popOut(delay) {                  // he jumps back out of the pipe, then the pipe sinks
    var el = $("#salem"); if (!el || WS === "idle" || WS === "out") return;
    wclear(); wt(function () {
      WS = "out"; el.classList.remove("warp-in"); el.classList.add("warp-pipe", "warp-out");
      [262, 392, 523, 659, 784].forEach(function (f, i) { tone(f, .06, "square", .035, i * .05); });
      wt(function () { el.classList.remove("warp-out", "warp-pipe"); WS = "idle"; warping = false; act("wave"); }, 650);
    }, delay || 0);
  }
  function bindNavWarp() {                  // hover a menu item: dive in; leave without clicking: pop out; click: pop out on the new page
    var nav = document.getElementById("nav"); if (!nav || nav.dataset.warp) return; nav.dataset.warp = "1";
    nav.addEventListener("mouseover", function (e) {
      var a = e.target.closest && e.target.closest("a[data-p]"); if (!a) return; clearTimeout(leaveT);
      if (WS !== "idle") return;           // already in the pipe: stay frozen in place
      var r = a.getBoundingClientRect(); MV.target = r.left + r.width / 2 - 39;
      { var tries = 0; (function waitArrive() { if (Math.abs(MV.x - MV.target) < 10 || ++tries > 20) diveIn(); else setTimeout(waitArrive, 40); })(); }
    });
    nav.addEventListener("mouseleave", function () { leaveT = setTimeout(function () { popOut(); }, 220); });
  }
  window.addEventListener("hashchange", function () {
    clearTimeout(leaveT);
    if (WS === "diving" || WS === "in") { popOut(WS === "in" ? 200 : 600); return; }
    if (!canWarp()) return;                 // navigation without hovering (touch, buttons): quick dive and pop
    diveIn(); popOut(900);
  });
  document.addEventListener("DOMContentLoaded", function () { setTimeout(bindNavWarp, 100); });
  document.addEventListener("click", function (e) { if (e.target && e.target.id === "langBtn") setTimeout(bindNavWarp, 120); });

  /* ---------- entrance: Abdulmalik dances, then flies to his corner ---------- */
  function intro(done) {
    var seen = false; try { seen = sessionStorage.getItem("gr_intro") === "1"; sessionStorage.setItem("gr_intro", "1"); } catch (e) {}
    if (seen || /^#family/.test(location.hash) || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) { done(0); return; }
    var o = document.createElement("div"); o.id = "sIntro";
    o.innerHTML = '<div class="intro-stage"><div class="intro-dancer">' + sprite() + '</div><div class="intro-notes">♪ ♫ ♪</div><h1 class="ltr">GlucoRisk Oman</h1><p>' + (window.STR ? window.STR.intro_hi[L()] : "") + '</p><button class="lang" id="introSkip">' + (window.STR ? window.STR.intro_skip[L()] : "Skip") + "</button></div>";
    document.body.appendChild(o); var main = $("#salem"); if (main) main.style.visibility = "hidden";
    [523, 659, 784, 659, 523, 784, 1047].forEach(function (f, i) { tone(f, .14, "square", .04, .1 + i * .16); tone(f / 2, .14, "triangle", .03, .1 + i * .16); });
    var finished = false;
    function end() {
      if (finished) return; finished = true; var d = o.querySelector(".intro-dancer"), r = d.getBoundingClientRect(), m = $("#salem"), mr = m.getBoundingClientRect();
      d.style.transition = "transform .7s cubic-bezier(.5,-.3,.4,1.3)"; d.style.transform = "translate(" + (mr.left - r.left) + "px," + (mr.top - r.top) + "px) scale(" + (78 / r.width) + ")";
      o.classList.add("fade"); tone(880, .3, "square", .035, 0, 220);
      setTimeout(function () { o.remove(); if (m) m.style.visibility = ""; act("jump"); done(300); }, 750);
    }
    o.querySelector("#introSkip").onclick = end; o.onclick = function (e) { if (e.target === o) end(); };
    setTimeout(end, 3000);
  }
  /* ---------- guided tour ---------- */
  var STEPS = [
    [null, ["أهلاً! أنا عبدالملك 👨‍⚕️ بوريك الموقع في دقيقة.", "Hi! I'm Abdulmalik 👨‍⚕️ Let me show you the site in a minute."]],
    ["quiz", ["هنا «احسب خطرك»: 14 سؤال، والذكاء الاصطناعي يقولك خطر إصابتك بالسكري ويشرح ليش.", "\"Risk test\": 14 questions, and the AI tells you your diabetes risk and why."]],
    ["measure", ["هنا تتعلم كيف ينقاس السكر، وتحرك سكر الدم وتشوف شريط البول يتلون فوق 180.", "Here you learn how sugar is measured — move blood sugar and watch the urine strip change above 180."]],
    ["strip", ["صوّر شريط البول، وأنا أقرأ لون مربع الجلوكوز.", "Photograph a urine strip and I'll read the glucose pad."]],
    ["meds", ["اكتب اسم أي دواء أو صوّر علبته، وأقولك تأثيره على السكر.", "Type any medicine or photograph its box and I'll tell you its effect on sugar."]],
    ["log", ["سجّل قراءات جهاز السكر وشوفها في رسم بياني.", "Log your glucose-meter readings and see them on a chart."]],
    ["about", ["وهنا كيف دربنا النموذج ودقته ومصادرنا.", "And here's how we trained the model, its accuracy, and our sources."]],
    [null, ["وإذا احتجتني، اضغط عليّ واسألني أي سؤال 💬 نبدأ بالاختبار؟", "If you need me, tap me and ask anything 💬 Shall we start the test?"]]];
  // Guided tour of the site, page by page.
  function startTour(i) {
    i = i || 0; hideBubble(); $("#sPanel").hidden = true; if (location.hash !== "#home" && location.hash) location.hash = "home";
    var st = STEPS[i], last = i === STEPS.length - 1;
    if (st[0]) { var a = document.querySelector('#nav a[data-p="' + st[0] + '"]'); if (a) a.classList.add("tour-hl"); if (window.innerWidth <= 900) $("#nav").classList.add("open"); }
    var btns = (last ? '<button class="btn sm" id="tGo">' + tr(["ابدأ الاختبار", "Start the test"]) + "</button>" : '<button class="btn sm" id="tNext">' + tr(["التالي", "Next"]) + " (" + (i + 1) + "/" + STEPS.length + ")</button>") +
      ' <button class="lang" id="tSkip">' + tr(["إنهاء", "Close"]) + "</button>";
    bubble("<b>" + esc(tr(st[1])) + "</b>", btns);
    act("wave");
    if ($("#tNext")) $("#tNext").onclick = function () { startTour(i + 1); };
    if ($("#tGo")) $("#tGo").onclick = function () { hideBubble(); $("#nav").classList.remove("open"); location.hash = "quiz"; };
    $("#tSkip").onclick = function () { hideBubble(); $("#nav").classList.remove("open"); };
    try { localStorage.setItem("gr_tour", "1"); } catch (e) {}
  }
  window.SALEM = { tour: startTour, rebuild: function () { var o = $("#salem"); if (o) o.remove(); build(); } };

  document.addEventListener("DOMContentLoaded", function () {
    build();
    var seen = false; try { seen = localStorage.getItem("gr_tour") === "1"; } catch (e) {}
    intro(function (wait) { setTimeout(function () {
      if (!seen) { SFX.hello(); act("wave"); } if (!seen) bubble("<b>" + esc(tr(["هلا! أنا عبدالملك، ممرض GlucoRisk 👋 أول مرة هنا؟", "Hi! I'm Abdulmalik, GlucoRisk's nurse 👋 First time here?"])) + "</b>",
        '<button class="btn sm" id="tStart">' + tr(["خذني جولة", "Show me around"]) + '</button> <button class="lang" id="tLater">' + tr(["لاحقاً", "Later"]) + "</button>");
      if ($("#tStart")) { $("#tStart").onclick = function () { startTour(0); }; $("#tLater").onclick = function () { hideBubble(); try { localStorage.setItem("gr_tour", "1"); } catch (e) {} }; }
    }, wait ? 600 : 1400); });
    var g = document.getElementById("langBtn"); document.addEventListener("click", function (e) { if (e.target && e.target.id === "langBtn") setTimeout(window.SALEM.rebuild, 50); });
  });
})();
