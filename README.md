# GlucoRisk Oman 🩸 C₆H₁₂O₆

> 📚 **Resources, data, sources & code overview:** [RESOURCES.md](RESOURCES.md)


**Live site:** https://sakereyad123-a11y.github.io/glucorisk-oman/

AI-powered **type 2 diabetes risk calculator for Oman** (Arabic / English).
Half of the people with diabetes in Oman don't know they have it (IDF Diabetes Atlas, 11th ed.). GlucoRisk tells a person in one minute whether they should get a blood test.

## AI models
| Model | What it does | How it was built |
|---|---|---|
| Neural network (Keras) | Estimates diabetes risk from 14 questions, explains the top factors, and powers "What if?" | Trained by our team in Google Colab on the CDC Diabetes Health Indicators dataset (UCI #891, 253,680 adults) — see `notebook/train.ipynb` |
| Image model (Teachable Machine) | Reads the glucose pad of a urine strip (plus colour matching in CIELAB) | Trained by our team |
| Image model (Teachable Machine) | Recognises medicine boxes | Trained by our team |
| OCR (Tesseract.js) | Reads the medicine name printed on a box | Pre-trained model |
| "Abdulmalik" chatbot (text classifier) | Pixel-art nurse that understands questions in Gulf Arabic, MSA and English (29 intents) and gives a guided tour | Trained by our team: char n-gram TF-IDF + logistic regression on 526 sentences — see `notebook/train_chatbot.py` |

## Results (test set: 50,736 people never seen in training)
| Model | AUC | Recall | Precision | Accuracy |
|---|---|---|---|---|
| **Neural network (ours)** | **0.823** | **78.6%** | 30.4% | 72.0% |
| Logistic regression | 0.817 | 76.0% | 30.8% | 72.9% |
| Random forest | 0.822 | 77.1% | 30.9% | 72.8% |

The neural network in a published CDC study (PMC6795062) caught 37.8% of cases with AUC 0.795.

## Features
Risk calculator · ADA 2026 lab-result classification · symptom check · Omani lifestyle tips · interactive "how sugar is measured" page (glucose oxidase / peroxidase, kidney threshold ~180 mg/dL) · urine strip reader · medicine checker (31 medicines, with sources) · glucose-meter log with chart and hypo/hyper alerts.

**Safety:** the site tells the user to see a doctor whenever symptoms are reported, a lab result is in the diabetes range, the lab result disagrees with the model, the index is near a cut-off, inputs are outside the training range, or an image model isn't confident.

## Run
Static site — no server, no build. Open `index.html`, or host on GitHub Pages. Everything runs in the browser; answers are never sent anywhere.

## Structure
```
index.html          css/style.css
js/model.js         trained network weights + predict()
js/app.js           pages and logic       js/i18n.js   Arabic/English text
js/meds.js          medicine database     assets/      logo + training figures
models/strip/       Teachable Machine strip model
models/meds/        Teachable Machine medicine model
```

## Team
[Team names — University — College]

> Medical notice: awareness and early-estimate tool only, not a diagnosis. Trained on US data.
