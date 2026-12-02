// GlucoRisk Oman — settings.
// Gemini API key: create one at https://aistudio.google.com (Get API key), then RESTRICT it in
// Google Cloud Console → APIs & Services → Credentials → the key → Application restrictions → Websites:
//   https://sakereyad123-a11y.github.io/*
// so nobody can use it from another site. Leave empty to run Abdulmalik on our own trained model only.
window.GR_CONFIG = {
  GEMINI_KEY: "AQ.Ab8RN6IwP2Q7Mp4utbbQVudZrkUlJKvEFSlGQFmSV4JxIcTqRw",
  GEMINI_MODELS: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"]
};
