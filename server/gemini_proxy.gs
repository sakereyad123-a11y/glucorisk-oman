/**
 * GlucoRisk Oman — Gemini proxy + family sharing (Google Apps Script). Keeps the API key secret, works 24/7, free.
 * Setup (5 minutes):
 *  1. script.google.com → New project → paste this file.
 *  2. Project Settings (⚙) → Script properties → Add: GEMINI_KEY = your key from aistudio.google.com
 *  3. Deploy → New deployment → type: Web app → Execute as: Me → Who has access: Anyone → Deploy → Authorize.
 *  4. Copy the Web app URL (ends with /exec) and put it in js/config.js as PROXY_URL.
 * Updating later: Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy (the URL stays the same).
 *
 * Family sharing: a patient's glucose readings are stored under a random family code (no names of real accounts,
 * no login). Anyone with the code can read them, so the code is long and random and the patient can turn it off.
 */
var ALLOWED = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash"];
function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    if (req.action) return family(req);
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

// ---- family sharing: fam_put (patient's phone) / fam_get (family member's phone) / fam_del (turn off)
function family(req) {
  var code = String(req.code || "");
  if (!/^[A-Z0-9]{10}$/.test(code)) return out(400, { error: "bad code" });
  var props = PropertiesService.getScriptProperties(), k = "FAM_" + code;
  if (req.action === "fam_get") { var v = props.getProperty(k); return v ? out(200, v) : out(404, { error: "not found" }); }
  if (req.action === "fam_del") { props.deleteProperty(k); return out(200, { ok: true }); }
  if (req.action === "fam_put") {
    var d = req.data || {}, log = (d.log || []).slice(-60).map(function (r) { return { v: Math.round(+r.v) || 0, t: +r.t || 0, ts: +r.ts || 0 }; });
    var rec = JSON.stringify({ name: String(d.name || "").slice(0, 40), log: log, updated: Date.now() });
    if (rec.length > 8500) return out(413, { error: "too large" });
    props.setProperty(k, rec);
    return out(200, { ok: true });
  }
  return out(400, { error: "bad action" });
}

function doGet() { return out(200, { ok: true, service: "GlucoRisk Gemini proxy + family" }); }
function out(status, body) {
  return ContentService.createTextOutput(JSON.stringify({ status: status, body: typeof body === "string" ? body : JSON.stringify(body) }))
    .setMimeType(ContentService.MimeType.JSON);
}
