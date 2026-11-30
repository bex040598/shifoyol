// Bemor murojaatlari: har kim yuborishi mumkin (kirgan boʻlsa hisobiga bogʻlanadi). Hamshira/administrator koʻradi va javob beradi.
const express = require("express");
const rateLimit = require("express-rate-limit");
const S = require("../security.js");
const REG = require("../../shared/regions.js");
const { HttpError, bad, str } = require("../lib.js");

const KINDS = ["shikoyat", "taklif", "savol", "xato"];
const STATUSES = ["yangi", "korib_chiqilmoqda", "javob_berildi", "yopildi"];

function createAppeals(ctx, auth) {
  const { db, cipher, cfg } = ctx;
  const r = express.Router();
  const limit = rateLimit({ windowMs: 60 * 60e3, limit: cfg.prod ? 10 : 1000, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "rate_limited", message: "Juda koʻp murojaat. Bir soatdan keyin qayta urinib koʻring" } });

  r.post("/appeals", limit, (req, res) => {
    const b = req.body || {};
    if (!KINDS.includes(b.kind)) throw bad("invalid_kind", "Murojaat turini tanlang");
    const name = str(b.name, 80, { required: true, name: "Ism" });
    const phone = b.phone ? S.normalizePhone(b.phone) : null;
    if (b.phone && !phone) throw bad("invalid_phone", "Telefon raqami notoʻgʻri");
    const email = str(b.email, 120, { name: "Email" });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad("invalid_email", "Email notoʻgʻri");
    if (!phone && !email && !req.user) throw bad("contact_required", "Javob olish uchun telefon yoki email kiriting");
    const institution = str(b.institution, 160, { name: "Muassasa" });
    const message = str(b.message, 3000, { required: true, name: "Murojaat matni" });
    if (message.length < 20) throw bad("too_short", "Murojaatni batafsilroq yozing (kamida 20 belgi)");
    if (b.consent !== true) throw bad("consent_required", "Shaxsiy maʼlumotlarni qayta ishlashga rozilik bering");
    const region = b.region && REG.valid(b.region) ? b.region : null;
    const id = S.uuid();
    db.prepare("INSERT INTO appeals (id, user_id, kind, region, data_enc) VALUES (?, ?, ?, ?, ?)")
      .run(id, req.user?.id || null, b.kind, region, cipher.encrypt({ name, phone, email, institution, message }));
    auth.audit(req.user?.id || null, "appeal_created", { id, kind: b.kind });
    res.status(201).json({ id, number: id.slice(0, 8).toUpperCase() });
  });

  r.get("/me/appeals", auth.requireUser, (req, res) => {
    res.json(db.prepare("SELECT * FROM appeals WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id).map(a => ({
      id: a.id, number: a.id.slice(0, 8).toUpperCase(), kind: a.kind, status: a.status, createdAt: a.created_at, updatedAt: a.updated_at,
      message: cipher.decrypt(a.data_enc).message, answer: cipher.decrypt(a.answer_enc)?.text || null
    })));
  });

  const staff = auth.requireRole("nurse", "admin");
  r.get("/admin/appeals", staff, (req, res) => {
    const st = STATUSES.includes(req.query.status) ? req.query.status : null;
    res.json(db.prepare(`SELECT * FROM appeals ${st ? "WHERE status = ?" : ""} ORDER BY created_at DESC LIMIT 200`).all(...(st ? [st] : [])).map(a => ({
      id: a.id, number: a.id.slice(0, 8).toUpperCase(), kind: a.kind, status: a.status, region: a.region, createdAt: a.created_at, registered: Boolean(a.user_id),
      ...cipher.decrypt(a.data_enc), answer: cipher.decrypt(a.answer_enc)?.text || null
    })));
  });
  r.patch("/admin/appeals/:id", staff, (req, res) => {
    const a = db.prepare("SELECT id FROM appeals WHERE id = ?").get(String(req.params.id));
    if (!a) throw new HttpError(404, "not_found", "Murojaat topilmadi");
    if (!STATUSES.includes(req.body?.status)) throw bad("invalid_status", "Holat notoʻgʻri");
    const answer = str(req.body?.answer, 3000, { name: "Javob" });
    db.prepare("UPDATE appeals SET status = ?, answer_enc = COALESCE(?, answer_enc), updated_at = datetime('now') WHERE id = ?").run(req.body.status, answer ? cipher.encrypt({ text: answer, by: req.user.id }) : null, a.id);
    auth.audit(req.user.id, "appeal_updated", { id: a.id, status: req.body.status });
    res.json({ ok: true });
  });
  return r;
}
module.exports = { createAppeals, KINDS, STATUSES };
