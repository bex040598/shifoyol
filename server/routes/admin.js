/*
 * Hamshira / administrator paneli.
 * Sindromik kuzatuv: har bir tuman va alomat uchun bugungi murojaatlar soni oldingi 14 kunlik
 * oʻrtacha + 2 standart ogʻish (Puasson boʻyicha kamida √oʻrtacha; chegara kamida 3 ta) bilan solishtiriladi (ECDC/WHO amaliyotidagi oddiy chegaraviy usul).
 */
const express = require("express");
const KB = require("../../shared/kb.js");
const S = require("../security.js");
const { bad, HttpError } = require("../lib.js");

function detectSignals(rows, today) {
  // rows: [{day, district, complaint, n}]
  const groups = new Map();
  for (const r of rows) { const k = `${r.district || "—"}|${r.complaint || "favqulodda"}`; if (!groups.has(k)) groups.set(k, new Map()); groups.get(k).set(r.day, r.n); }
  const out = [];
  for (const [k, byDay] of groups) {
    const now = byDay.get(today) || 0;
    if (now < 3) continue;
    const past = [];
    for (let i = 1; i <= 14; i++) { const d = new Date(Date.parse(today) - i * 864e5).toISOString().slice(0, 10); past.push(byDay.get(d) || 0); }
    const mean = past.reduce((a, b) => a + b, 0) / past.length;
    // Puasson taxmini: kunlik sonlar oʻzgarmas boʻlsa ham standart ogʻish √oʻrtacha dan kichik olinmaydi
    const sd = Math.max(Math.sqrt(past.reduce((a, b) => a + (b - mean) ** 2, 0) / past.length), Math.sqrt(mean));
    const threshold = Math.max(3, mean + 2 * sd);
    if (now >= threshold) { const [district, complaint] = k.split("|"); out.push({ district, complaint, today: now, baseline: Math.round(mean * 10) / 10, threshold: Math.round(threshold * 10) / 10 }); }
  }
  return out.sort((a, b) => b.today / (b.baseline || 1) - a.today / (a.baseline || 1));
}

function createAdmin(ctx, auth) {
  const { db } = ctx;
  const r = express.Router();
  r.use(auth.requireRole("nurse", "admin"));

  r.get("/summary", (req, res) => {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 14, 1), 365);
    const region = typeof req.query.region === "string" && req.query.region ? req.query.region : null;
    const where = "created_at >= datetime('now', ?)" + (region ? " AND region = ?" : "");
    const args = [`-${days} days`, ...(region ? [region] : [])];
    const q = sql => db.prepare(sql.replace("$W", where)).all(...args);
    const today = new Date().toISOString().slice(0, 10);
    const signalRows = db.prepare("SELECT date(created_at) day, district, complaint, COUNT(*) n FROM events WHERE created_at >= datetime('now', '-15 days')" + (region ? " AND region = ?" : "") + " GROUP BY day, district, complaint").all(...(region ? [region] : []));
    res.json({
      days, region,
      total: q("SELECT COUNT(*) n FROM events WHERE $W")[0].n,
      byComplaint: q("SELECT complaint, COUNT(*) n FROM events WHERE $W GROUP BY complaint ORDER BY n DESC"),
      byLevel: q("SELECT level, COUNT(*) n FROM events WHERE $W GROUP BY level ORDER BY level DESC"),
      byAge: q("SELECT age, COUNT(*) n FROM events WHERE $W GROUP BY age ORDER BY n DESC"),
      byDistrict: q("SELECT COALESCE(district, region, 'Koʻrsatilmagan') district, COUNT(*) n, SUM(level >= 4) urgent FROM events WHERE $W GROUP BY 1 ORDER BY n DESC LIMIT 20"),
      byDay: q("SELECT date(created_at) day, COUNT(*) n, SUM(level = 5) emergency FROM events WHERE $W GROUP BY day ORDER BY day"),
      byChannel: q("SELECT channel, COUNT(*) n FROM events WHERE $W GROUP BY channel"),
      signals: detectSignals(signalRows, today),
      feedback: db.prepare("SELECT COUNT(*) n, COALESCE(SUM(helpful), 0) helpful FROM feedback WHERE created_at >= datetime('now', ?)").get(`-${days} days`),
      followups: db.prepare("SELECT followup_outcome outcome, COUNT(*) n FROM assessments WHERE followup_outcome IS NOT NULL AND created_at >= datetime('now', ?) GROUP BY 1").all(`-${days} days`),
      appeals: db.prepare("SELECT status, COUNT(*) n FROM appeals GROUP BY status").all(),
      users: req.user.role === "admin" ? db.prepare("SELECT COUNT(*) n, SUM(verified_via = 'oneid') oneid FROM users").get() : null
    });
  });

  // Faqat administrator: foydalanuvchiga hamshira rolini berish
  r.post("/roles", auth.requireRole("admin"), (req, res) => {
    const phone = S.normalizePhone(req.body?.phone);
    if (!phone || !["user", "nurse", "admin"].includes(req.body?.role)) throw bad("invalid", "Telefon yoki rol notoʻgʻri");
    const u = db.prepare("SELECT id FROM users WHERE phone = ?").get(phone);
    if (!u) throw new HttpError(404, "not_found", "Foydalanuvchi topilmadi");
    db.prepare("UPDATE users SET role = ? WHERE id = ?").run(req.body.role, u.id);
    auth.audit(req.user.id, "role_change", { target: u.id, role: req.body.role });
    res.json({ ok: true });
  });

  return r;
}

module.exports = { createAdmin, detectSignals };
