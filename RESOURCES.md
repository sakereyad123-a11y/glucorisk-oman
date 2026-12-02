# GlucoRisk Oman — المصادر والبيانات والكود | Resources, Data & Code

🔗 **الموقع المباشر / Live site:** https://sakereyad123-a11y.github.io/glucorisk-oman/
📄 **التقرير التقني / Technical report:** [docs/GlucoRisk_Oman_Technical_Report.pdf](docs/GlucoRisk_Oman_Technical_Report.pdf)
💻 **كل الكود في ملف واحد / All code in one file:** [docs/GlucoRisk_Oman_Full_Code.txt](docs/GlucoRisk_Oman_Full_Code.txt)

---

## 1. الذكاء الاصطناعي اللي دربناه | AI we trained

| النموذج / Model | بيانات التدريب / Training data | النتيجة / Result | الكود / Code |
|---|---|---|---|
| شبكة عصبية لتقدير خطر السكري (Keras, 14→32→16→1) | CDC Diabetes Health Indicators — UCI #891 (BRFSS 2015)، **253,680 بالغ** | AUC **0.823** · Recall **78.6%** · Accuracy 72% (على بيانات اختبار ما شافها النموذج) | [notebook/train.ipynb](notebook/train.ipynb) |
| عبدالملك — الممرض الذكي (TF-IDF + Logistic Regression) | **526 جملة كتبناها بأنفسنا** (عربي خليجي + فصحى + إنجليزي) في 29 موضوع، وُسّعت إلى **2,402** مثال | دقة 66% (3-fold CV)، والأسئلة الغامضة تروح لـ Gemini | [notebook/train_chatbot.py](notebook/train_chatbot.py) · [data/chatbot_training_sentences.csv](data/chatbot_training_sentences.csv) |
| 🔬 مختبر الذكاء — النموذج الأول: تقدير السكري من أرقام التحليل (Logistic Regression، تفوّق على شبكة عصبية 6→12→8→1 في المقارنة) | Pima Indians Diabetes Database (NIDDK)، **768 شخص** | AUC **0.81** · Recall **76%** · CV AUC 0.85 | [notebook/train_lab_models.py](notebook/train_lab_models.py) · [data/pima_diabetes.csv](data/pima_diabetes.csv) |
| 🔬 مختبر الذكاء — النموذج الثاني: توقع تطور السكري بعد سنة (Ridge Regression، قارنّاه بشبكة عصبية 10→8→1) | Efron et al. 2004, *Annals of Statistics* — **442 مريض سكري** تابعوهم سنة | R² **0.45** (CV 0.48) · يميّز التطور السريع بـ AUC **0.84** | [notebook/train_lab_models.py](notebook/train_lab_models.py) · [data/efron_diabetes_progression.csv](data/efron_diabetes_progression.csv) |

- رسومات التدريب: [assets/figures](assets/figures) (استكشاف البيانات، منحنيات التدريب، ROC، مصفوفة الالتباس، أهم العوامل، تدريب عبدالملك).
- الأوزان المدربة مصدّرة إلى `js/model.js` و `js/chat_model.js` وتشتغل داخل المتصفح بدون سيرفر.
- للمقارنة: دراسة CDC منشورة (PMC6795062) وصلت AUC 0.795 و Recall 37.8%.

## 2. قاعدة بيانات الأدوية | Medicine database

- **31 دواء** شائع في عُمان، كل واحد مع تأثيره على السكر (يرفع / يخفض / بدون تأثير) والمصدر: [data/medicines_database.csv](data/medicines_database.csv) (الأصل في `js/meds.js`).
- أي دواء غير موجود يُبحث عنه مباشرة في **openFDA Drug Label API** مع رابط النشرة الرسمية في **DailyMed**.
- النصيحة تتغير حسب آخر قراءة سكر في سجل المستخدم.

## 3. المصادر | Sources

**البيانات والإحصاءات**
- Pima Indians Diabetes Database (NIDDK) — Smith et al. 1988, via https://github.com/npradaschnor/Pima-Indians-Diabetes-Dataset
- Efron B, Hastie T, Johnstone I, Tibshirani R. Least Angle Regression. Annals of Statistics 2004 — https://doi.org/10.1214/009053604000000067
- CDC Diabetes Health Indicators — https://archive.ics.uci.edu/dataset/891
- IDF Diabetes Atlas — Oman — https://diabetesatlas.org/data-by-location/country/oman/
- PMC12690183 — https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183/
- PMC6795062 (CDC neural-network study) — https://pmc.ncbi.nlm.nih.gov/articles/PMC6795062/

**الأدوية والسكر**
- openFDA Drug Label API — https://open.fda.gov/apis/drug/label/
- DailyMed (NIH) — https://dailymed.nlm.nih.gov/
- ADA Standards of Care — https://professional.diabetes.org/standards-of-care
- MedlinePlus — https://medlineplus.gov/ency/article/000310.htm
- Mount Sinai — drug-induced hypoglycemia — https://www.mountsinai.org/health-library/diseases-conditions/drug-induced-hypoglycemia
- RxFiles — hypoglycemic drug interactions — https://www.rxfiles.ca/rxfiles/uploads/documents/diabetes-QandA-Hypoglycemic-DIs.pdf
- WebMD — https://www.webmd.com/diabetes/medicines-blood-sugar-spike
- GoodRx — https://www.goodrx.com/conditions/diabetes/drugs-that-raise-blood-sugar
- MDedge — https://mdedge.com/fedprac/article/267627/diabetes/top-5-medications-can-increase-blood-glucose-levels
- UMEM Educational Pearls — https://www.medschool.umaryland.edu/em/cme/umem-educational-pearls/?id=3601
- Worst Pills — https://www.worstpills.org/newsletters/view/1734
- HealthLinkBC — https://healthlinkbc.ca/node/80
- BBC Spray (product info) — https://www.alsultanpharmacy.com/products/bbc-spray-25-ml

**انخفاض السكر (SOS 15-15)**
- American Diabetes Association — https://diabetes.org/living-with-diabetes/hypoglycemia-low-blood-glucose

**الأدوات**
- TensorFlow / Keras, scikit-learn, Google Colab
- Google Gemini (عبر بروكسي Apps Script يخفي المفتاح — `server/gemini_proxy.gs`)
- Tesseract.js OCR, Teachable Machine, TensorFlow.js
- صور: Unsplash

## 4. نبذة عن الكود | Code overview

| الملف | الوظيفة |
|---|---|
| `index.html` | هيكل كل الصفحات |
| `css/style.css` | التصميم (أحمر/أبيض، عربي/إنجليزي) |
| `js/config.js` | إعدادات Gemini والبروكسي |
| `js/i18n.js` | كل النصوص بالعربي والإنجليزي |
| `js/model.js` | الشبكة العصبية المدربة |
| `js/app.js` | الاختبار، النتيجة، "ماذا لو؟"، فاحص الأدوية، السجل، صفحة عن المشروع |
| `js/extra.js` | قارئ التحاليل، قارئ جهاز السكر، دليل SOS |
| `js/lab_models.js` + `js/labai.js` | مختبر الذكاء: النموذجين المدربين + الصفحة |
| `js/family.js` | وضع العائلة: متابعة قراءات المريض مع تنبيه الهبوط والارتفاع |
| `js/chat_model.js` + `js/chat.js` | عبدالملك: النموذج المدرب + الشخصية والحركات |
| `server/gemini_proxy.gs` | بروكسي سري يحمي مفتاح Gemini، ويحفظ قراءات وضع العائلة |

## 5. نصائح الاستخدام | Usage tips

- 📸 **صوّر بوضوح**: إضاءة جيدة، بدون انعكاس، والصورة مستقيمة وقريبة.
- 💊 **المادة الفعالة لازم تكون واضحة** في صورة علبة الدواء (مثل Paracetamol 500 mg)، مب بس اسم الماركة.
- 🔒 **غطِّ اسمك** قبل تصوير ورقة التحاليل.
- 🩸 في قارئ الجهاز: خلّ الرقم كامل ظاهر على الشاشة.
- 📝 سجّل قراءاتك أول بأول عشان نصائح الأدوية تكون حسب آخر قراءة.
- 🚨 إذا السكر أقل من 70: افتح صفحة SOS واتبع قاعدة 15-15، وفي الطوارئ اتصل **9999**.
- ⚠️ الموقع للتوعية فقط ولا يغني عن الطبيب.
