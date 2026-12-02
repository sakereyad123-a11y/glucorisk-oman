/**
 * GlucoRisk Oman — Gemini proxy (Google Apps Script). Keeps the API key secret, works 24/7, free.
 * Setup (5 minutes):
 *  1. script.google.com → New project → paste this file.
 *  2. Project Settings (⚙) → Script properties → Add: GEMINI_KEY = your key from aistudio.google.com
 *  3. Deploy → New deployment → type: Web app → Execute as: Me → Who has access: Anyone → Deploy → Authorize.
 *  4. Copy the Web app URL (ends with /exec) and put it in js/config.js as PROXY_URL.
 */
var ALLOWED = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash"];
function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    if (ALLOWED.indexOf(req.model) < 0) return out(400, { error: "model not allowed" });
    var body = JSON.stringify(req.body);
    if (body.length > 4000000) return out(413, { error: "too large" });
    var key = PropertiesService.getScriptProperties().getProperty("GEMINI_KEY");
    var r = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models/" + req.model + ":generateContent", {
      method: "post", contentType: "application/json", payload: body, muteHttpExceptions: true, headers: { "x-goog-api-key": key }
    });
    return out(r.getResponseCode(), r.getContentText());
  } catch (err) { return out(500, { error: String(err) }); }
}
function doGet() { return out(200, { ok: true, service: "GlucoRisk Gemini proxy" }); }
function out(status, body) {
  return ContentService.createTextOutput(JSON.stringify({ status: status, body: typeof body === "string" ? body : JSON.stringify(body) }))
    .setMimeType(ContentService.MimeType.JSON);
}
