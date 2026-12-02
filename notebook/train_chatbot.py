# GlucoRisk Oman — "Noura" chatbot intent model
# Trains a text classifier (character n-gram TF-IDF + multinomial logistic regression)
# that maps a user's question (Arabic dialect, MSA or English) to one of the intents below.
# The weights are exported to js/chat_model.js and run in the browser — no server, no API key.
# Run:  python train_chatbot.py   (needs scikit-learn)
import json, re, numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score, StratifiedKFold

def norm(s):
    s = s.lower()
    s = re.sub(r"[ً-ٟـ]", "", s)
    s = re.sub(r"[أإآ]", "ا", s); s = s.replace("ة", "ه").replace("ى", "ي")
    s = re.sub(r"[^a-z0-9؀-ۿ ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

DATA = {
 "greet": ["هلا", "السلام عليكم", "مرحبا", "هلا نورة", "شلونك", "كيف حالك", "صباح الخير", "مساء الخير", "hi", "hello", "hey noura", "good morning", "اهلين", "يا هلا"],
 "thanks": ["شكرا", "مشكورة", "يعطيك العافيه", "تسلمين", "thanks", "thank you", "باي", "مع السلامه", "bye", "الله يسعدك", "ممتاز شكرا", "great thanks"],
 "about_site": ["وش هذا الموقع", "ايش هو جلوكو ريسك", "شو الموقع ذا", "وش فايدة الموقع", "what is this site", "what is glucorisk", "what does this website do", "وش تقدرين تسوين", "what can you do", "منو انتي", "who are you", "عرفيني على الموقع"],
 "tour": ["كيف استخدم الموقع", "علميني كيف استعمله", "خذيني جوله", "ابغى شرح للموقع", "وريني الموقع", "how do i use this", "show me around", "give me a tour", "tour", "انا جديد", "اول مره ادخل", "i am new here", "ساعديني ما اعرف استخدمه"],
 "calc": ["ابغى احسب خطري", "هل انا معرض للسكري", "احسب نسبة الخطر", "عندي سكري ولا لا", "ابغى اختبار السكري", "check my risk", "am i at risk of diabetes", "calculate my risk", "do i have diabetes", "ابي اعرف اذا عندي خطر", "سوي لي الاختبار", "start the test"],
 "what_dm": ["وش هو السكري", "ما هو مرض السكري", "ايش يعني سكري", "what is diabetes", "explain diabetes", "شرح السكري", "كيف يصير السكري", "how does diabetes happen", "ليش يجي السكري", "سبب السكري"],
 "types": ["الفرق بين النوع الاول والثاني", "وش النوع الاول", "النوع الثاني وش هو", "type 1 vs type 2", "difference between type 1 and type 2", "what is type 1 diabetes", "سكري النوع الاول", "انواع السكري", "types of diabetes", "سكري الحمل"],
 "symptoms": ["وش اعراض السكري", "اعراض السكر", "كيف اعرف ان عندي سكر", "عطشان وايد واروح الحمام كثير", "symptoms of diabetes", "signs of diabetes", "what are the symptoms", "تعب وعطش", "نزل وزني بدون سبب", "رؤيه مشوشه", "جروحي ما تطيب"],
 "prevent": ["كيف امنع السكري", "كيف اقلل الخطر", "وش اسوي عشان ما يجيني سكر", "how to prevent diabetes", "lower my risk", "reduce diabetes risk", "نصائح للوقايه", "الوقايه من السكري", "how can i avoid diabetes", "انزل نسبتي"],
 "food": ["وش اكل", "التمر يرفع السكر", "الرز مضر", "الكرك فيه سكر", "اكل عماني صحي", "what should i eat", "are dates bad", "is rice bad for diabetes", "diet for diabetes", "الحلوى العمانيه", "كم تمره اكل", "food tips", "اكل صحي"],
 "exercise": ["الرياضه", "كم امشي", "المشي يفيد", "exercise", "how much should i walk", "does walking help", "تمارين للسكري", "نشاط بدني", "workout for diabetes", "الجيم"],
 "ramadan": ["رمضان", "الصيام والسكري", "اقدر اصوم", "fasting in ramadan", "can i fast with diabetes", "نصائح رمضان", "السحور والفطور", "ramadan tips"],
 "hypo": ["سكري نازل", "هبوط السكر", "وش اسوي اذا نزل السكر", "السكر عندي 60", "low blood sugar", "hypoglycemia", "what to do if sugar is low", "رجفه وعرق وجوع", "قاعدة 15", "15 15 rule", "my sugar is low", "حاس بدوخه والسكر نازل"],
 "hyper": ["سكري مرتفع", "السكر عندي 300", "ارتفاع السكر وش اسوي", "high blood sugar", "hyperglycemia", "what to do if sugar is high", "سكري عالي", "my sugar is high", "السكر طالع"],
 "ranges": ["كم المعدل الطبيعي للسكر", "السكر الطبيعي كم", "normal sugar level", "what is normal blood sugar", "كم لازم يكون السكر صايم", "normal range glucose", "السكر بعد الاكل كم", "fasting glucose normal", "ارقام السكر"],
 "a1c": ["وش هو التراكمي", "السكر التراكمي", "hba1c", "what is a1c", "a1c meaning", "فحص التراكمي", "كم التراكمي الطبيعي", "glycated hemoglobin"],
 "strip": ["كيف اقرا شريط البول", "قارئ الشريط", "شريط البول", "urine strip", "how to read urine strip", "read my strip", "ليش الشريط سلبي", "why is my strip negative", "صورت الشريط", "العتبه الكلويه"],
 "meds": ["هل الدواء يرفع السكر", "ابغى افحص دواء", "البنادول يأثر على السكر", "check a medicine", "does this medicine affect sugar", "فاحص الادويه", "دوا الكورتيزون", "medicine checker", "ادويه السكر", "can i take panadol"],
 "log": ["ابغى اسجل قراءتي", "سجل السكر", "كيف اسجل القراءه", "log my reading", "record my glucose", "جهاز السكر", "glucometer", "وين اكتب القراءه", "track my sugar"],
 "model": ["كيف يشتغل الذكاء الاصطناعي", "وش النموذج", "كم دقة النموذج", "how does the ai work", "how accurate is it", "neural network", "الشبكه العصبيه", "how was the model trained", "مين درب النموذج", "auc", "هل النتيجه دقيقه"],
 "privacy": ["هل تحفظون بياناتي", "خصوصيه", "وين تروح معلوماتي", "privacy", "do you save my data", "is my data safe", "تشاركون معلوماتي", "my information"],
 "insulin": ["وش هو الانسولين", "الانسولين", "what is insulin", "insulin", "ابر الانسولين", "insulin injections", "ليش ياخذون انسولين"],
 "pancreas": ["البنكرياس", "خلايا بيتا", "خلايا الفا", "الجلوكاجون", "pancreas", "beta cells", "alpha cells", "glucagon", "وش وظيفة البنكرياس"],
 "kids": ["سكري الاطفال", "ولدي عنده سكر", "الاطفال والسكري", "diabetes in children", "my child has diabetes", "kids diabetes", "بنتي عطشانه وايد", "هل الموقع للاطفال", "can kids use this"],
 "emergency": ["اغماء", "ما يرد علي", "فاقد الوعي", "الم في الصدر", "صعوبه في التنفس", "قيء مستمر وعطش", "chest pain", "fainted", "unconscious", "can't breathe", "emergency", "حالة طوارئ", "تشنج", "seizure", "ريحة فمه مثل الفواكه"],
 "my_result": ["اشرحي نتيجتي", "وش معنى نتيجتي", "ليش نسبتي عاليه", "explain my result", "why is my risk high", "what does my result mean", "نتيجتي", "my score"],
 "my_reading": ["قراءتي الاخيره", "وش رايك في قراءتي", "سكري اليوم كيف", "my last reading", "how is my sugar today", "is my reading ok", "قراءتي طبيعيه"],
 "doctor": ["متى اروح الطبيب", "لازم اراجع دكتور", "when should i see a doctor", "do i need a doctor", "وين افحص", "where can i get tested", "المركز الصحي", "health center"],
 "team": ["منو سوى الموقع", "مين الفريق", "who made this", "who built this site", "الطلاب", "team"],
}

MORE = {
 "greet": ["هاي", "مرحبا نوره", "السلام", "hi there", "hello noura", "هلا والله", "good evening", "مساء النور"],
 "thanks": ["شكرا لك", "thank you so much", "مشكوره نوره", "thx", "يعطيك الف عافيه", "see you", "الله يعافيك", "ok thanks"],
 "about_site": ["وش هو الموقع", "عن الموقع", "شنو هذا", "tell me about this site", "what is this", "ايش الموقع هذا", "وش تسوي نوره", "what are you"],
 "tour": ["كيف استعمل الموقع", "شرحي لي الموقع", "جوله في الموقع", "help me use the site", "how does this website work", "انا طفل كيف استخدمه", "ما فهمت الموقع", "guide me"],
 "calc": ["احسب خطري", "ابغى اعرف خطري", "اختبار الخطر", "risk test", "take the test", "هل بيجيني سكري", "will i get diabetes", "ابي احسب"],
 "what_dm": ["السكري وش هو", "تعريف السكري", "مرض السكر", "diabetes meaning", "what is diabetes mellitus", "وش معنى السكري", "define diabetes", "السكر مرض ايش"],
 "types": ["النوع الاول", "النوع الثاني", "type 2 diabetes", "type 1", "سكري نوع ثاني", "what is type 2", "وش الفرق بين الانواع", "kinds of diabetes"],
 "symptoms": ["اعراض", "علامات السكري", "عندي عطش كثير", "i pee a lot", "always thirsty", "symptoms", "كثرة التبول", "تعب دايم"],
 "prevent": ["وقايه", "كيف ابعد السكري", "اقلل خطري", "prevention", "prevent type 2", "how to lower risk", "ابي انزل الخطر", "tips to avoid diabetes"],
 "food": ["الاكل", "التمر", "الرز", "الكرك", "dates", "rice", "karak tea", "what to eat", "ايش اكل", "is karak bad", "الحلويات"],
 "exercise": ["امشي", "رياضه", "walking", "sport", "كم دقيقه رياضه", "physical activity", "تمرين", "exercise tips"],
 "ramadan": ["الصيام", "صيام", "fasting", "ramadan fasting", "هل الصيام خطر", "رمضان والسكر", "iftar", "suhoor"],
 "hypo": ["هبوط", "نازل السكر", "سكر منخفض", "low sugar", "hypo", "sugar dropped", "عندي هبوط", "sugar 55"],
 "hyper": ["ارتفاع", "سكر عالي", "مرتفع", "high sugar", "sugar is 280", "sugar too high", "عندي ارتفاع", "السكر 250"],
 "ranges": ["الطبيعي", "كم الطبيعي", "المعدل الطبيعي", "normal level", "normal values", "normal range", "كم السكر الطبيعي بعد الاكل", "target range"],
 "a1c": ["تراكمي", "التراكمي كم", "a1c", "hemoglobin a1c", "فحص السكر التراكمي", "a1c normal", "a1c test", "وش يعني تراكمي"],
 "strip": ["شريط", "الشريط", "strip", "dipstick", "urine test", "فحص البول", "قراءة الشريط", "glucose in urine"],
 "meds": ["دواء", "ادويه", "الدواء", "medicine", "drug", "medication", "حبوب", "pills sugar"],
 "log": ["سجل", "قراءه", "اسجل", "log", "record", "reading log", "اسجل السكر", "glucose log"],
 "model": ["الذكاء الاصطناعي", "النموذج", "ai", "model", "accuracy", "دقة", "كيف تحسبون", "how do you calculate"],
 "privacy": ["بياناتي", "معلوماتي", "data", "safe", "هل احد يشوف بياناتي", "privacy policy", "تحفظون", "stored"],
 "insulin": ["انسولين", "هرمون الانسولين", "insulin hormone", "insulin shots", "وش يسوي الانسولين", "what does insulin do", "insulin pen", "ابره"],
 "pancreas": ["بنكرياس", "بيتا", "الفا", "beta", "alpha", "islets", "جزر لانغرهانس", "langerhans"],
 "kids": ["طفل", "اطفال", "child", "children", "kids", "ولدي", "بنتي", "صغير عنده سكر"],
 "emergency": ["طوارئ", "اسعاف", "ambulance", "help urgent", "غيبوبه", "coma", "not breathing", "دايخ وطاح", "collapsed"],
 "my_result": ["النتيجه", "result", "نسبتي", "my risk", "وش يعني مؤشري", "my index", "explain result", "ليش طلعت لي"],
 "my_reading": ["قراءتي", "my reading", "سكري الحين", "my sugar now", "اخر قراءه", "last reading", "قراءة اليوم", "today reading"],
 "doctor": ["دكتور", "طبيب", "doctor", "clinic", "مستشفى", "hospital", "see a doctor", "وين اروح"],
 "team": ["الفريق", "مين سواه", "who are the students", "made by", "المطورين", "developers", "الجامعه", "university"],
}
for k, v in MORE.items(): DATA[k] = DATA[k] + v
# AUGMENT: add common phrasings around each original sentence (people often start with these)
ORIG = sum(len(v) for v in DATA.values())
PRE_AR = ["ممكن تقولي ", "ابي اعرف ", "سؤال ", "لو سمحت "]
PRE_EN = ["can you tell me ", "i want to know ", "please "]
X, y = [], []
for k, v in DATA.items():
    for t in v:
        X.append(norm(t)); y.append(k)
        ar = any("\u0600" <= ch <= "\u06ff" for ch in t)
        for pre in (PRE_AR if ar else PRE_EN): X.append(norm(pre + t)); y.append(k)
print("original sentences:", ORIG, "| after augmentation:", len(X))
vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True, min_df=1)
Xv = vec.fit_transform(X)
clf = LogisticRegression(max_iter=4000, C=30)
# honest CV: evaluate on ORIGINAL sentences only (augmented copies of a test sentence never leak into training)
Xo = [];yo = []
for k, v in DATA.items():
    for t in v: Xo.append(norm(t)); yo.append(k)
from sklearn.model_selection import StratifiedKFold as SKF
accs = []
for tr_i, te_i in SKF(3, shuffle=True, random_state=42).split(Xo, yo):
    trX, trY = [], []
    for i in tr_i:
        t = Xo[i]; trX.append(t); trY.append(yo[i]); ar = any("\u0600" <= ch <= "\u06ff" for ch in t)
        for pre in (PRE_AR if ar else PRE_EN): trX.append(norm(pre + t)); trY.append(yo[i])
    v2 = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True).fit(trX)
    m2 = LogisticRegression(max_iter=4000, C=30).fit(v2.transform(trX), trY)
    accs.append((m2.predict(v2.transform([Xo[i] for i in te_i])) == [yo[i] for i in te_i]).mean())
cv = np.array(accs)
clf.fit(Xv, y)
print(f"intents: {len(DATA)} | examples: {len(X)} | features: {len(vec.vocabulary_)} | 3-fold CV accuracy: {cv.mean():.3f}")

vocab = vec.vocabulary_
coef = clf.coef_
W = {}
for g, j in vocab.items():
    col = coef[:, j]
    nz = {i: round(float(c), 2) for i, c in enumerate(col) if abs(c) > 0.12}
    W[g] = [float(round(vec.idf_[j], 3)), nz] if nz else float(round(vec.idf_[j], 3))
export = {"classes": list(clf.classes_), "b": [round(float(v), 4) for v in clf.intercept_], "w": W,
          "cv_acc": round(float(cv.mean()), 3), "n_examples": len(X), "n_original": ORIG}
with open("../js/chat_model.js", "w", encoding="utf-8") as f:
    f.write("window.CHAT_MODEL = " + json.dumps(export, ensure_ascii=False, separators=(",", ":")) + ";\n")
for q in ["السكر عندي نازل وش اسوي", "is karak bad", "ابي اعرف خطري", "كم الطبيعي", "حس بالم صدر"]:
    p = clf.predict_proba(vec.transform([norm(q)]))[0]; i = p.argmax(); print(q, "->", clf.classes_[i], round(p[i], 2))

# ---- test fixtures: what scikit-learn predicts, so tests/ can check the browser version gives the same answers
import random
random.seed(1)
qs = random.sample([s for v in DATA.values() for s in v], 120) + ["السكر عندي نازل وش اسوي", "is karak bad", "ابي اعرف خطري", "كم الطبيعي", "وش اعراض السكري", "هل اقدر اصوم رمضان", "what is insulin", "مين سواكم"]
fx = [{"q": q, "intent": str(clf.classes_[clf.predict_proba(vec.transform([norm(q)]))[0].argmax()])} for q in qs]
with open("../tests/fixtures_chat.json", "w", encoding="utf-8") as f: json.dump(fx, f, ensure_ascii=False)
