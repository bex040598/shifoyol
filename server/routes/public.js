// Ochiq API: tekshiruvni roʻyxatdan oʻtmasdan ham oʻtkazish mumkin (favqulodda holatda login toʻsiq boʻlmasligi kerak).
const express = require("express");
const path = require("path");
const fs = require("fs");
const ENGINE = require("../../shared/engine.js");
const REG = require("../../shared/regions.js");
const { llmParse } = require("../llm.js");
const { bad } = require("../lib.js");
const KB = ENGINE.KB;
const LEVELS = new Set([1, 2, 3, 4, 5]);

function haversineKm(a, b) {
  const R = 6371, rad = d => d * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function createPublic(ctx) {
  const { db, cfg } = ctx;
  const clinics = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "data", "clinics.json"), "utf8"));
  const r = express.Router();

  r.get("/health", (req, res) => res.json({ ok: true, kb: KB.VERSION, llm: Boolean(cfg.anthropic.apiKey) }));
  r.get("/regions", (req, res) => res.json(REG.REGIONS));

  r.post("/parse", async (req, res, next) => {
    try {
      const text = typeof req.body?.text === "string" ? req.body.text.slice(0, 1000) : "";
      if (!text.trim()) throw bad("text_required", "Matn kiriting");
      const rules = ENGINE.parseText(text);
      const ai = await llmParse(text, { ...cfg.anthropic, fetchImpl: ctx.fetchImpl });
      res.json({ complaints: [...new Set([...(ai?.complaints || []), ...rules.complaints])], emergency: rules.emergency || Boolean(ai?.emergency), source: ai ? "llm+rules" : "rules" });
    } catch (e) { next(e); }
  });

  r.post("/triage", (req, res) => {
    const b = req.body || {};
    if (b.answers && (typeof b.answers !== "object" || Array.isArray(b.answers))) throw bad("bad_answers", "Javoblar notoʻgʻri");
    const out = ENGINE.evaluate(b);
    if (out.error) throw bad(out.error, "Alomat tanlanmagan");
    if (out.done) out.summary = ENGINE.summary(b, out);
    res.json(out);
  });

  r.get("/clinics", (req, res) => {
    const lat = parseFloat(req.query.lat), lng = parseFloat(req.query.lng);
    const has = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const list = clinics.items.map(c => ({ ...c, distanceKm: has ? Math.round(haversineKm({ lat, lng }, c) * 10) / 10 : null }));
    if (has) list.sort((a, b) => a.distanceKm - b.distanceKm);
    res.json({ sample: clinics.sample, items: list });
  });

  // Mehmon (roʻyxatdan oʻtmagan) tekshiruvlari uchun anonim statistika
  r.post("/events", (req, res) => {
    const { complaint, level, age, region, district } = req.body || {};
    if (!LEVELS.has(level)) throw bad("bad_level", "Daraja notoʻgʻri");
    if (!(complaint === null || KB.COMPLAINTS.some(c => c.id === complaint))) throw bad("bad_complaint", "Alomat notoʻgʻri");
    const reg = region && REG.valid(region, district) ? region : null;
    db.prepare("INSERT INTO events (complaint, level, age, region, district, channel) VALUES (?, ?, ?, ?, ?, 'mehmon')")
      .run(complaint, level, KB.AGE_GROUPS.some(a => a.id === age) ? age : null, reg, reg && district ? district : null);
    res.status(201).json({ ok: true });
  });

  r.post("/feedback", (req, res) => {
    const { level, helpful, comment } = req.body || {};
    if (typeof helpful !== "boolean") throw bad("helpful_required", "Baho kiritilmagan");
    db.prepare("INSERT INTO feedback (level, helpful, comment) VALUES (?, ?, ?)").run(LEVELS.has(level) ? level : null, helpful ? 1 : 0, typeof comment === "string" ? comment.slice(0, 500) : null);
    res.status(201).json({ ok: true });
  });

  return r;
}

module.exports = { createPublic, haversineKm };
