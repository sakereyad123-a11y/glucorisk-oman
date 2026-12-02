// GlucoRisk Oman — settings.
// Gemini API key: create one at https://aistudio.google.com (Get API key), then RESTRICT it in
// Google Cloud Console → APIs & Services → Credentials → the key → Application restrictions → Websites:
//   https://sakereyad123-a11y.github.io/*
// so nobody can use it from another site. Leave empty to run Abdulmalik on our own trained model only.
// SAFER: keep the key OFF GitHub (Google disables keys it finds in public repos). On the demo laptop, open once:
//   https://sakereyad123-a11y.github.io/glucorisk-oman/#gkey=YOUR_KEY
// The key is saved only in that browser (the part after # is never sent to any server).
window.GR_CONFIG = {
  GEMINI_KEY: "AIzaSyCLrmbsm7P4x0auXeDakKlvEcK7I1etAV0",
  GEMINI_MODELS: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash"]
};
