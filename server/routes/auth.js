// Roʻyxatdan oʻtish (telefon + SMS kod + parol), kirish, parolni tiklash, OneID, sessiyalar.
const express = require("express");
const rateLimit = require("express-rate-limit");
const S = require("../security.js");
const { HttpError, bad, str } = require("../lib.js");

const CONSENT_VERSION = "2026-11-28";
const SESSION_COOKIE = "sy_sid";
const OTP_TTL_MIN = 5, OTP_MAX_ATTEMPTS = 5, LOCK_AFTER = 5, LOCK_MIN = 15;

function parseCookies(header) {
  const out = {};
  for (const part of String(header || "").split(";")) { const i = part.indexOf("="); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); }
  return out;
}

function createAuth(ctx) {
  const { db, cfg, cipher, sms, oneid } = ctx;
  const audit = (userId, action, meta) => db.prepare("INSERT INTO audit (user_id, action, meta) VALUES (?, ?, ?)").run(userId, action, meta ? JSON.stringify(meta) : null);
  const cookieOpts = req => ({ httpOnly: true, sameSite: "lax", secure: cfg.prod || req.secure, path: "/" });

  function startSession(req, res, userId) {
    const raw = S.token(32);
    const expires = new Date(Date.now() + cfg.sessionDays * 864e5).toISOString();
    db.prepare("INSERT INTO sessions (id_hash, user_id, expires_at, user_agent) VALUES (?, ?, ?, ?)").run(S.sha256(raw), userId, expires, String(req.get("user-agent") || "").slice(0, 200));
    db.prepare("UPDATE users SET last_login_at = datetime('now'), failed_logins = 0, locked_until = NULL WHERE id = ?").run(userId);
    res.cookie(SESSION_COOKIE, raw, { ...cookieOpts(req), maxAge: cfg.sessionDays * 864e5 });
  }

  // Har bir soʻrovda sessiyani tekshiradi
  function sessionMiddleware(req, res, next) {
    req.cookies = parseCookies(req.headers.cookie);
    const raw = req.cookies[SESSION_COOKIE];
    if (raw) {
      const h = S.sha256(raw);
      const s = db.prepare("SELECT s.*, u.display_name, u.role, u.phone, u.verified_via FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?").get(h);
      if (s && new Date(s.expires_at) > new Date()) {
        req.user = { id: s.user_id, name: s.display_name, role: s.role, phone: s.phone, verifiedVia: s.verified_via, sessionHash: h };
        if (Date.now() - new Date(s.last_seen_at + "Z").getTime() > 5 * 60e3) db.prepare("UPDATE sessions SET last_seen_at = datetime('now') WHERE id_hash = ?").run(h);
      } else if (s) db.prepare("DELETE FROM sessions WHERE id_hash = ?").run(h);
    }
    next();
  }
  const requireUser = (req, res, next) => (req.user ? next() : next(new HttpError(401, "unauthorized", "Avval tizimga kiring")));
  const requireRole = (...roles) => (req, res, next) => (req.user && roles.includes(req.user.role) ? next() : next(new HttpError(req.user ? 403 : 401, "forbidden", "Ruxsat yoʻq")));

  function createUser({ phone, passwordHash, name, verifiedVia, oneidIndex, consents, profile }) {
    const id = S.uuid();
    const role = phone && cfg.adminPhones.includes(phone) ? "admin" : "user";
    db.transaction(() => {
      db.prepare("INSERT INTO users (id, phone, password_hash, display_name, role, verified_via, oneid_index) VALUES (?, ?, ?, ?, ?, ?, ?)").run(id, phone, passwordHash, name, role, verifiedVia, oneidIndex || null);
      if (consents) for (const [kind, granted] of Object.entries(consents)) db.prepare("INSERT INTO consents (user_id, kind, version, granted) VALUES (?, ?, ?, ?)").run(id, kind, CONSENT_VERSION, granted ? 1 : 0);
      db.prepare("INSERT INTO profiles (id, user_id, relation, name, birth_date, sex, health_enc) VALUES (?, ?, 'men', ?, ?, ?, ?)").run(S.uuid(), id, profile?.name || name, profile?.birthDate || null, profile?.sex || null, cipher.encrypt({ pregnant: false, chronic: [] }));
    })();
    audit(id, "register", { via: verifiedVia });
    return id;
  }

  async function issueOtp(phone, purpose, payload) {
    const recent = db.prepare("SELECT COUNT(*) n FROM otp WHERE phone = ? AND created_at >= datetime('now', '-10 minutes')").get(phone).n;
    if (recent >= 3) throw new HttpError(429, "otp_limit", "Juda koʻp urinish. 10 daqiqadan keyin qayta urinib koʻring");
    const code = S.otpCode(), id = S.uuid();
    db.prepare("INSERT INTO otp (id, phone, purpose, code_hash, payload_enc, expires_at) VALUES (?, ?, ?, ?, ?, datetime('now', ?))")
      .run(id, phone, purpose, S.sha256(id + code), payload ? cipher.encrypt(payload) : null, `+${OTP_TTL_MIN} minutes`);
    await sms.send(phone, `ShifoYo'l tasdiqlash kodi: ${code}. Kodni hech kimga aytmang.`);
    return { otpId: id, expiresIn: OTP_TTL_MIN * 60, ...(cfg.demoOtp ? { demoCode: code } : {}) };
  }

  function consumeOtp(otpId, code, purpose) {
    const row = db.prepare("SELECT * FROM otp WHERE id = ? AND purpose = ?").get(String(otpId || ""), purpose);
    if (!row || row.consumed_at || new Date(row.expires_at + "Z") < new Date()) throw bad("otp_expired", "Kod eskirgan. Yangi kod soʻrang");
    if (row.attempts >= OTP_MAX_ATTEMPTS) throw bad("otp_locked", "Urinishlar tugadi. Yangi kod soʻrang");
    if (!/^\d{6}$/.test(String(code || "")) || S.sha256(row.id + code) !== row.code_hash) {
      db.prepare("UPDATE otp SET attempts = attempts + 1 WHERE id = ?").run(row.id);
      throw bad("otp_wrong", `Kod notoʻgʻri. Qolgan urinishlar: ${OTP_MAX_ATTEMPTS - row.attempts - 1}`);
    }
    db.prepare("UPDATE otp SET consumed_at = datetime('now') WHERE id = ?").run(row.id);
    return { phone: row.phone, payload: cipher.decrypt(row.payload_enc) };
  }

  const r = express.Router();
  const strict = rateLimit({ windowMs: 15 * 60e3, limit: cfg.prod ? 30 : 1000, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "rate_limited", message: "Juda koʻp urinish, keyinroq qayta urinib koʻring" } });

  r.get("/config", (req, res) => res.json({ oneid: oneid.mode, demoOtp: cfg.demoOtp, consentVersion: CONSENT_VERSION }));

  r.post("/register/start", strict, async (req, res, next) => {
    try {
      const b = req.body || {};
      const phone = S.normalizePhone(b.phone);
      if (!phone) throw bad("invalid_phone", "Telefon raqami notoʻgʻri. Masalan: +998 90 123 45 67");
      const name = str(b.name, 60, { required: true, name: "Ism" });
      const pp = S.passwordProblem(b.password); if (pp) throw bad("weak_password", pp);
      const c = b.consents || {};
      if (c.terms !== true || c.health !== true) throw bad("consent_required", "Foydalanish shartlari va sogʻliq maʼlumotlariga rozilik majburiy");
      if (db.prepare("SELECT 1 FROM users WHERE phone = ?").get(phone)) throw new HttpError(409, "phone_taken", "Bu raqam roʻyxatdan oʻtgan. Kiring yoki parolni tiklang");
      res.json(await issueOtp(phone, "register", { passwordHash: S.hashPassword(b.password), name, consents: { terms: true, health_data: true, statistics: c.statistics === true } }));
    } catch (e) { next(e); }
  });

  r.post("/register/verify", strict, (req, res, next) => {
    try {
      const { phone, payload } = consumeOtp(req.body?.otpId, req.body?.code, "register");
      if (db.prepare("SELECT 1 FROM users WHERE phone = ?").get(phone)) throw new HttpError(409, "phone_taken", "Bu raqam roʻyxatdan oʻtgan");
      const id = createUser({ phone, passwordHash: payload.passwordHash, name: payload.name, verifiedVia: "sms", consents: payload.consents });
      startSession(req, res, id);
      res.status(201).json({ ok: true });
    } catch (e) { next(e); }
  });

  r.post("/login", strict, (req, res, next) => {
    try {
      const phone = S.normalizePhone(req.body?.phone);
      const password = String(req.body?.password || "");
      const u = phone && db.prepare("SELECT * FROM users WHERE phone = ?").get(phone);
      if (u?.locked_until && new Date(u.locked_until + "Z") > new Date()) throw new HttpError(429, "locked", `Juda koʻp notoʻgʻri urinish. ${LOCK_MIN} daqiqadan keyin qayta urinib koʻring yoki parolni tiklang`);
      if (!u || !S.verifyPassword(password, u.password_hash)) {
        if (u) {
          const f = u.failed_logins + 1;
          db.prepare("UPDATE users SET failed_logins = ?, locked_until = CASE WHEN ? >= ? THEN datetime('now', ?) ELSE NULL END WHERE id = ?").run(f, f, LOCK_AFTER, `+${LOCK_MIN} minutes`, u.id);
          audit(u.id, "login_failed", null);
        }
        throw new HttpError(401, "bad_credentials", "Telefon raqami yoki parol notoʻgʻri");
      }
      startSession(req, res, u.id);
      audit(u.id, "login", { via: "password" });
      res.json({ ok: true });
    } catch (e) { next(e); }
  });

  r.post("/logout", (req, res) => {
    if (req.user) db.prepare("DELETE FROM sessions WHERE id_hash = ?").run(req.user.sessionHash);
    res.clearCookie(SESSION_COOKIE, { path: "/" });
    res.json({ ok: true });
  });

  r.post("/reset/start", strict, async (req, res, next) => {
    try {
      const phone = S.normalizePhone(req.body?.phone);
      if (!phone) throw bad("invalid_phone", "Telefon raqami notoʻgʻri");
      const u = db.prepare("SELECT id FROM users WHERE phone = ?").get(phone);
      // Raqam mavjudligini oshkor qilmaslik uchun javob bir xil koʻrinishda
      if (!u) return res.json({ otpId: S.uuid(), expiresIn: OTP_TTL_MIN * 60 });
      res.json(await issueOtp(phone, "reset", null));
    } catch (e) { next(e); }
  });

  r.post("/reset/verify", strict, (req, res, next) => {
    try {
      const pp = S.passwordProblem(req.body?.password); if (pp) throw bad("weak_password", pp);
      const { phone } = consumeOtp(req.body?.otpId, req.body?.code, "reset");
      const u = db.prepare("SELECT id FROM users WHERE phone = ?").get(phone);
      if (!u) throw bad("otp_expired", "Kod eskirgan");
      db.prepare("UPDATE users SET password_hash = ?, failed_logins = 0, locked_until = NULL WHERE id = ?").run(S.hashPassword(req.body.password), u.id);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(u.id);
      audit(u.id, "password_reset", null);
      startSession(req, res, u.id);
      res.json({ ok: true });
    } catch (e) { next(e); }
  });

  // ---------- OneID ----------
  const redirectUri = req => (cfg.publicUrl || `${req.protocol}://${req.get("host")}`) + "/api/auth/oneid/callback";
  r.get("/oneid/start", (req, res) => {
    if (oneid.mode === "off") return res.redirect("/kirish?xato=oneid_off");
    const state = S.token(16);
    res.cookie("sy_oneid", state, { ...cookieOpts(req), maxAge: 10 * 60e3 });
    res.redirect(oneid.authorizeUrl({ redirectUri: redirectUri(req), state }));
  });

  r.get("/oneid/mock", (req, res) => {
    if (oneid.mode !== "mock") return res.status(404).end();
    const state = String(req.query.state || "").replace(/[^A-Za-z0-9_-]/g, "");
    res.type("html").send(`<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OneID (demo)</title><link rel="stylesheet" href="/css/site.css"></head>
<body class="oneid-mock"><main class="auth-card"><p class="badge-demo">DEMO — bu haqiqiy OneID emas</p><h1>OneID orqali kirish</h1>
<p class="muted">Haqiqiy integratsiyada bu yerda id.egov.uz sahifasi ochiladi va siz Mobile-ID, ERI yoki login-parol bilan kirasiz. OneID ShifoYoʻl'ga faqat ism, tugʻilgan sana va jinsni beradi.</p>
<form method="get" action="/api/auth/oneid/callback"><input type="hidden" name="state" value="${state}">
<label class="field"><span>Jins</span><select name="sex"><option value="m">Erkak</option><option value="f">Ayol</option></select></label>
<label class="field"><span>Tugʻilgan yil</span><input name="year" inputmode="numeric" pattern="\\d{4}" value="1985" required></label>
<button class="btn btn-primary btn-block" type="submit">Davom etish</button></form></main></body></html>`);
  });

  r.get("/oneid/callback", async (req, res) => {
    try {
      const state = String(req.query.state || "");
      if (!state || state !== req.cookies.sy_oneid) throw new Error("state");
      res.clearCookie("sy_oneid", { path: "/" });
      let code = String(req.query.code || "");
      if (oneid.mode === "mock" && !code) code = `mock-${S.token(6).toLowerCase().replace(/[^a-z0-9]/g, "a")}-${req.query.sex === "f" ? "f" : "m"}-${String(req.query.year || "1985").replace(/\D/g, "").slice(0, 4)}`;
      const info = await oneid.identify({ code, redirectUri: redirectUri(req) });
      const idx = cipher.blindIndex(info.pin);
      let u = db.prepare("SELECT id FROM users WHERE oneid_index = ?").get(idx);
      let isNew = false;
      if (!u) {
        const phone = info.phone && S.normalizePhone(info.phone);
        const phoneFree = phone && !db.prepare("SELECT 1 FROM users WHERE phone = ?").get(phone);
        const name = [info.firstName, info.lastName].filter(Boolean).join(" ") || "Foydalanuvchi";
        u = { id: createUser({ phone: phoneFree ? phone : null, passwordHash: null, name, verifiedVia: "oneid", oneidIndex: idx, profile: { name: info.firstName || name, birthDate: info.birthDate, sex: info.sex } }) };
        isNew = true;
      }
      startSession(req, res, u.id);
      audit(u.id, "login", { via: "oneid" });
      res.redirect(isNew ? "/kabinet?yangi=1" : "/kabinet");
    } catch (e) {
      res.redirect("/kirish?xato=oneid");
    }
  });

  return { router: r, sessionMiddleware, requireUser, requireRole, audit, CONSENT_VERSION, startSession };
}

module.exports = { createAuth, parseCookies, SESSION_COOKIE };
