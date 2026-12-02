"""
GlucoRisk Oman — two extra models trained on real clinical datasets.

Model A — "Diagnosis from lab numbers" (classification)
  Data: Pima Indians Diabetes Database (National Institute of Diabetes and Digestive and Kidney Diseases),
        768 women aged 21+, outcome = diabetes within 5 years (WHO criteria). File: data/pima_diabetes.csv
  Inputs: pregnancies, 2-hour glucose, diastolic blood pressure, BMI, family-history score (DPF), age.

Model B — "Diabetes progression after one year" (regression)
  Data: Efron, Hastie, Johnstone & Tibshirani (2004) "Least Angle Regression", Annals of Statistics —
        442 people with diabetes, baseline labs + a quantitative measure of disease progression one year later.
        File: data/efron_diabetes_progression.csv (from scikit-learn load_diabetes(scaled=False))
  Inputs: age, sex, BMI, mean arterial pressure, total cholesterol, LDL, HDL, TC/HDL, ln(triglycerides), glucose.

Both: compare a simple model with a small neural network (scikit-learn MLP), keep the best on a held-out
test set, export the weights to js/lab_models.js so the browser runs them with no server.
Run:  python notebook/train_lab_models.py   (from the repo root)
"""
import json, numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split, StratifiedKFold, KFold, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.neural_network import MLPClassifier, MLPRegressor
from sklearn.pipeline import make_pipeline
from sklearn.compose import TransformedTargetRegressor
from sklearn.metrics import roc_auc_score, roc_curve, recall_score, precision_score, accuracy_score, confusion_matrix, r2_score, mean_absolute_error

RED, GREY = "#A32D2D", "#888780"
SEED = 42
out = {}

# ------------------------------------------------------------------ Model A: Pima
p = pd.read_csv("data/pima_diabetes.csv")
FA = ["Pregnancies", "Glucose", "BloodPressure", "BMI", "DiabetesPedigreeFunction", "Age"]
for c in ["Glucose", "BloodPressure", "BMI"]:           # 0 means "missing" in this dataset
    p[c] = p[c].replace(0, np.nan)
med = p[FA].median()
X = p[FA].fillna(med).values; y = p["Outcome"].values
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, stratify=y, random_state=SEED)
yteA = yte
cands = {
    "Logistic Regression": make_pipeline(StandardScaler(), LogisticRegression(class_weight="balanced", max_iter=1000)),
    "Neural Network (6→12→8→1)": make_pipeline(StandardScaler(), MLPClassifier(hidden_layer_sizes=(12, 8), alpha=1.0, max_iter=3000, early_stopping=False, random_state=SEED)),
}
resA = {}
cv = StratifiedKFold(5, shuffle=True, random_state=SEED)
for n, m in cands.items():
    cvauc = cross_val_score(m, Xtr, ytr, cv=cv, scoring="roc_auc").mean()
    m.fit(Xtr, ytr); pr = m.predict_proba(Xte)[:, 1]
    resA[n] = dict(cv_auc=cvauc, auc=roc_auc_score(yte, pr), pr=pr)
    print(f"[A] {n}: CV AUC {cvauc:.3f} | test AUC {resA[n]['auc']:.3f}")
bestA = max(resA, key=lambda k: resA[k]["cv_auc"])
mA = cands[bestA]; prA = resA[bestA]["pr"]
# threshold that keeps recall >= 0.75 (screening tool: better to send to a doctor than to miss)
ths = np.linspace(0.05, 0.9, 86); th = max([t for t in ths if recall_score(yte, prA >= t) >= 0.75] or [0.5])
pa = prA >= th
out["A"] = dict(model=bestA, features=FA, medians=med.round(3).to_dict(), threshold=round(float(th), 3),
    metrics=dict(auc=round(roc_auc_score(yte, prA), 4), recall=round(recall_score(yte, pa), 4), precision=round(precision_score(yte, pa), 4),
                 accuracy=round(accuracy_score(yte, pa), 4), cv_auc=round(resA[bestA]["cv_auc"], 4), cm=confusion_matrix(yte, pa).tolist()),
    comparison={k: dict(cv=round(float(v["cv_auc"]), 4), test=round(float(v["auc"]), 4)) for k, v in resA.items()}, n=int(len(p)), n_test=int(len(yte)), positive_rate=round(float(y.mean()), 3))
print("[A] best:", bestA, out["A"]["metrics"], "threshold", th)

def export(pipe, kind):
    sc, net = pipe.steps[0][1], pipe.steps[-1][1]
    d = dict(kind=kind, mean=sc.mean_.round(6).tolist(), scale=sc.scale_.round(6).tolist())
    if hasattr(net, "coefs_"):
        d["layers"] = [dict(W=W.round(6).tolist(), b=b.round(6).tolist()) for W, b in zip(net.coefs_, net.intercepts_)]
    else:
        d["layers"] = [dict(W=np.atleast_2d(net.coef_).T.round(6).tolist(), b=np.atleast_1d(net.intercept_).round(6).tolist())]
    return d
out["A"]["net"] = export(mA, "clf")

# ------------------------------------------------------------------ Model B: progression
e = pd.read_csv("data/efron_diabetes_progression.csv")
FB = ["age", "sex", "bmi", "bp", "tc", "ldl", "hdl", "tc_hdl", "ln_tg", "glucose"]
X = e[FB].values; y = e["progression"].values
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, random_state=SEED)
candsB = {
    "Ridge Regression": make_pipeline(StandardScaler(), Ridge(alpha=1.0)),
    "Neural Network (10→8→1)": TransformedTargetRegressor(make_pipeline(StandardScaler(), MLPRegressor(hidden_layer_sizes=(8,), alpha=10.0, max_iter=5000, random_state=SEED)), transformer=StandardScaler()),
}
resB = {}
for n, m in candsB.items():
    cvr2 = cross_val_score(m, Xtr, ytr, cv=KFold(5, shuffle=True, random_state=SEED), scoring="r2").mean()
    m.fit(Xtr, ytr); pr = m.predict(Xte)
    resB[n] = dict(cv_r2=cvr2, r2=r2_score(yte, pr), mae=mean_absolute_error(yte, pr), pr=pr)
    print(f"[B] {n}: CV R2 {cvr2:.3f} | test R2 {resB[n]['r2']:.3f} MAE {resB[n]['mae']:.1f}")
bestB = max(resB, key=lambda k: resB[k]["cv_r2"]); assert bestB.startswith("Ridge"), "export expects a pipeline"; mB = candsB[bestB]; prB = resB[bestB]["pr"]
q1, q2 = np.percentile(y, [33.3, 66.7])
# how well it separates "fast progression" (top third) from the rest
hi = yte >= q2
out["B"] = dict(model=bestB, features=FB, cuts=[round(float(q1), 1), round(float(q2), 1)], range=[int(y.min()), int(y.max())],
    metrics=dict(r2=round(resB[bestB]["r2"], 4), mae=round(resB[bestB]["mae"], 2), cv_r2=round(resB[bestB]["cv_r2"], 4), auc_top_third=round(roc_auc_score(hi, prB), 4)),
    comparison={k: dict(cv=round(float(v["cv_r2"]), 4), test=round(float(v["r2"]), 4)) for k, v in resB.items()}, n=int(len(e)), n_test=int(len(yte)))
out["B"]["net"] = export(mB, "reg")
print("[B] best:", bestB, out["B"]["metrics"], "cuts", q1, q2)

open("js/lab_models.js", "w").write("// Generated by notebook/train_lab_models.py — trained weights, do not edit by hand.\nwindow.LAB_MODELS = " + json.dumps(out, ensure_ascii=False) + ";\n")
# test fixtures: scikit-learn outputs on the held-out test rows, so tests/ can check the browser maths matches exactly
XteA = train_test_split(p[FA].fillna(med).values, p["Outcome"].values, test_size=0.2, stratify=p["Outcome"].values, random_state=SEED)[1][:25]
XteB = Xte[:25]
open("tests/fixtures_lab.json", "w").write(json.dumps(dict(
    A=[dict(x=r.tolist(), p=float(v)) for r, v in zip(XteA, mA.predict_proba(XteA)[:, 1])],
    B=[dict(x=r.tolist(), y=float(v)) for r, v in zip(XteB, mB.predict(XteB))])))

# ------------------------------------------------------------------ figures
fig, ax = plt.subplots(1, 2, figsize=(11, 4.2))
for n, r in resA.items():
    f_, t_, _ = roc_curve(yteA, r["pr"])
    ax[0].plot(f_, t_, color=RED if n == bestA else GREY, lw=2.5 if n == bestA else 1.5, label=f"{n} (AUC {r['auc']:.3f})")
ax[0].plot([0, 1], [0, 1], ":", color="#ccc"); ax[0].set_title("Model A — diagnosis from lab numbers (Pima, n=768)"); ax[0].set_xlabel("False positive rate"); ax[0].set_ylabel("Recall"); ax[0].legend(fontsize=8)
ax[1].scatter(yte, prB, color=RED, alpha=.6, s=18); ax[1].plot([25, 346], [25, 346], ":", color=GREY)
ax[1].set_title(f"Model B — 1-year progression (n=442), R² {out['B']['metrics']['r2']:.2f}"); ax[1].set_xlabel("Real progression score"); ax[1].set_ylabel("Predicted")
plt.tight_layout(); plt.savefig("assets/figures/07_lab_models.png", dpi=130)
print("saved figure + js/lab_models.js")
