# GlucoRisk Oman 🩸 C₆H₁₂O₆

**Live site:** https://sakereyad123-a11y.github.io/glucorisk-oman/ · **Automated tests:** https://sakereyad123-a11y.github.io/glucorisk-oman/tests/

> 📚 Sources, datasets, training data and usage tips: [RESOURCES.md](RESOURCES.md) · 📄 Technical report: [docs/GlucoRisk_Oman_Technical_Report.pdf](docs/GlucoRisk_Oman_Technical_Report.pdf) · 💻 All code in one file: [docs/GlucoRisk_Oman_Full_Code.txt](docs/GlucoRisk_Oman_Full_Code.txt)

AI-powered **type 2 diabetes awareness website for Oman** (Arabic / English).
Half of the people with diabetes in Oman don't know they have it (IDF Diabetes Atlas, 11th ed.). GlucoRisk tells a person in one minute whether they should get a blood test, and helps people who already have diabetes with their readings, lab reports and medicines.

## AI models

**Trained by our team** (training code + data in this repo, reproducible):

| Model | Data | Result on unseen test data | Code |
|---|---|---|---|
| Risk neural network (Keras, 14→32→16→1) | CDC Diabetes Health Indicators, UCI #891 — 253,680 adults | AUC 0.823 · recall 78.6% | `notebook/train.ipynb` |
| Abdulmalik chatbot (char n-gram TF-IDF + logistic regression, 29 intents) | 526 sentences we wrote (Gulf Arabic, MSA, English) → 2,402 examples | 3-fold CV accuracy 66%; unsure questions go to Gemini | `notebook/train_chatbot.py` |
| Lab AI 1 — diabetes estimate from lab numbers (logistic regression; beat a 6→12→8→1 neural network on CV) | Pima Indians Diabetes Database (NIDDK) — 768 people | AUC 0.81 · recall 76% | `notebook/train_lab_models.py` |
| Lab AI 2 — diabetes progression after one year (ridge regression; compared with a neural network) | Efron et al. 2004 — 442 patients | R² 0.45 · fast-progression AUC 0.84 | `notebook/train_lab_models.py` |

**Pre-trained services we use:** Google Gemini (vision + text, through our own secret proxy) reads lab reports, glucose-meter screens, medicine boxes and urine strips, and answers chatbot questions our model is unsure about · openFDA drug-label search · Tesseract.js OCR (offline fallback).
`models/strip` and `models/meds` are optional slots for Teachable Machine image models; they are **not trained yet**, and the site works without them.

## Features
Risk calculator with "What if?" · lab-report reader → Lab AI · medicine checker (31 reviewed medicines + FDA labels + Gemini, advice based on the latest reading) · glucose log with chart, meter-photo reading and WhatsApp sharing · **family mode** (relatives follow readings with low/high alerts) · low-sugar SOS guide (15-15 rule, timer, call 9999) · urine-strip reader · "how sugar is measured" lesson · Abdulmalik, the pixel-art nurse chatbot.

**Safety:** the site tells the user to see a doctor whenever symptoms are reported, a lab result is in the diabetes range, the result disagrees with the model, a reading is low/high, or an AI is not confident. It never tells anyone to start or stop a medicine.

## How the code fits together
```mermaid
flowchart LR
  U[User] --> UI[index.html + css]
  UI --> APP[js/app.js<br>pages, quiz, meds, log]
  UI --> EX[js/extra.js<br>lab reader, meter, SOS]
  UI --> LAI[js/labai.js<br>Lab AI page]
  UI --> FAM[js/family.js<br>family mode]
  UI --> CH[js/chat.js<br>Abdulmalik]
  APP --> M1[(js/model.js<br>Keras weights)]
  LAI --> M2[(js/lab_models.js<br>scikit-learn weights)]
  CH --> M3[(js/chat_model.js<br>chatbot weights)]
  APP --> DB[(js/meds.js<br>31 medicines)]
  APP --> FDA[openFDA API]
  EX & APP & CH --> CFG[js/config.js<br>GR_GEMINI]
  CFG --> PX[server/gemini_proxy.gs<br>Apps Script: hides key]
  FAM --> PX
  PX --> GEM[Google Gemini]
  NB[notebook/*.py, *.ipynb] -. trains & exports .-> M1 & M2 & M3
```
All models run **inside the browser** (the trained weights are exported to JavaScript), so the risk calculator, Lab AI and chatbot work without a server. Only Gemini features and family mode use the proxy.

## Tests
Open **[/tests/](https://sakereyad123-a11y.github.io/glucorisk-oman/tests/)** on the live site, or run `python tests/run_tests.py` (needs Playwright). 28 automated checks, including:
- the browser versions of the Lab AI models give **the same numbers as scikit-learn** on held-out patients, and the chatbot agrees with scikit-learn on ≥95% of questions;
- the risk network behaves sensibly (probability 0–1, rises with age and BMI);
- medicine search works in Arabic, English and with typos; every medicine has sources;
- every text exists in Arabic and English; no API key is in the code.

## Run / retrain
- Site: static, no build. Open `index.html` or host on GitHub Pages.
- Retrain: `notebook/train.ipynb` in Google Colab (downloads the CDC data); `cd notebook && python train_chatbot.py`; `python notebook/train_lab_models.py` (from the repo root). Each script exports the weights to `js/` and the test fixtures to `tests/`.
- Gemini proxy: see the setup steps at the top of `server/gemini_proxy.gs`.

## Structure
```
index.html, css/style.css
js/config.js       proxy URL + GR_GEMINI()          js/i18n.js       all Arabic/English text
js/app.js          pages: home, quiz, result, meds, log, strip, measure, about
js/extra.js        lab reader, meter reader, SOS     js/labai.js      Lab AI page
js/family.js       family mode                       js/chat.js       Abdulmalik
js/model.js, js/lab_models.js, js/chat_model.js      trained weights (generated)
js/meds.js         medicine database + sources       server/          Apps Script proxy
notebook/          training code                     data/            datasets + exported databases (CSV)
tests/             automated tests                   assets/          logo + training figures
docs/              report + full code file
```

## Team
[Team names — University — College]

> Medical notice: awareness and early-estimate tool only, not a diagnosis. Models are trained on US data and may perform differently in Oman.
