// GlucoRisk Oman — settings.
// Gemini API key: create one at https://aistudio.google.com (Get API key), then RESTRICT it in
// Google Cloud Console → APIs & Services → Credentials → the key → Application restrictions → Websites:
//   https://sakereyad123-a11y.github.io/*
// so nobody can use it from another site. Leave empty to run Abdulmalik on our own trained model only.
// SAFER: keep the key OFF GitHub (Google disables keys it finds in public repos). On the demo laptop, open once:
//   https://sakereyad123-a11y.github.io/glucorisk-oman/#gkey=YOUR_KEY
// The key is saved only in that browser (the part after # is never sent to any server).
window.GR_CONFIG = {
  // Recommended: a Google Apps Script proxy (server/gemini_proxy.gs) keeps the key secret. Paste its /exec URL here.
  PROXY_URL: "https://script.google.com/macros/s/AKfycbxn9szzcMfYNy2OMZy89d1MmihzGfHEawc3xMXLwdtBRT4HAAhJ3e2R--e9Gg-tjG6u/exec",
  GEMINI_KEY: "",
  GEMINI_MODELS: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash"]
};

// One function for every Gemini call: through the proxy if set (key stays secret), otherwise directly with a key.
window.GR_GEMINI = function (model, body, signal) {
  var C = window.GR_CONFIG || {};
  if (C.PROXY_URL) return fetch(C.PROXY_URL, { method: "POST", signal: signal, body: JSON.stringify({ model: model, body: body }) })
    .then(function (r) { return r.json(); }).then(function (o) { return { ok: o.status === 200, status: o.status, json: function () { return Promise.resolve(JSON.parse(o.body)); } }; });
  var k = C.GEMINI_KEY; try { k = k || localStorage.getItem("gr_gkey") || ""; } catch (e) {}
  return fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", { signal: signal, method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": k }, body: JSON.stringify(body) });
};
window.GR_AI_ON = function () { var C = window.GR_CONFIG || {}; if (C.PROXY_URL || C.GEMINI_KEY) return true; try { return !!localStorage.getItem("gr_gkey"); } catch (e) { return false; } };
