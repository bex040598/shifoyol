// Shaxsiy kabinet: profil (oila aʼzolari), tekshiruvlar tarixi, dorilar, sozlamalar, eksport va oʻchirish.
const express = require("express");
const S = require("../security.js");
const ENGINE = require("../../shared/engine.js");
const FHIR = require("../fhir.js");
const { HttpError, bad, str, cleanProfileInput, engineProfile, ageGroup } = require("../lib.js");

const OUTCOMES = ["yaxshilandi", "shifokorga_bordi", "tez_yordam", "yomonlashdi", "bormadi"];
const MAX_PROFILES = 10;

function createAccount(ctx, auth) {
  const { db, cipher } = ctx;
  const r = express.Router();
  r.use(["/me", "/profiles", "/assessments", "/meds"], auth.requireUser);

  const profileOut = p => ({ id: p.id, relation: p.relation, name: p.name, birthDate: p.birth_date, sex: p.sex, region: p.region, district: p.district, ageGroup: ageGroup(p.birth_date), health: cipher.decrypt(p.health_enc) || {}, updatedAt: p.updated_at });
  const getProfile = (req, id) => { const p = db.prepare("SELECT * FROM profiles WHERE id = ? AND user_id = ?").get(String(id), req.user.id); if (!p) throw new HttpError(404, "not_found", "Profil topilmadi"); return p; };
  const consents = uid => {
    const rows = db.prepare("SELECT kind, granted, version, created_at FROM consents WHERE user_id = ? ORDER BY id").all(uid);
    const last = {}; rows.forEach(c => (last[c.kind] = c));
    return last;
  };

  // ---------- men ----------
  r.get("/me", (req, res) => {
    const u = db.prepare("SELECT id, phone, display_name, role, verified_via, created_at, password_hash IS NOT NULL has_password FROM users WHERE id = ?").get(req.user.id);
    const c = consents(req.user.id);
    const due = db.prepare("SELECT COUNT(*) n FROM assessments WHERE user_id = ? AND followup_due <= datetime('now') AND followup_outcome IS NULL").get(req.user.id).n;
    res.json({
      id: u.id, phone: u.phone, name: u.display_name, role: u.role, verifiedVia: u.verified_via, hasPassword: Boolean(u.has_password), createdAt: u.created_at,
      consents: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { granted: Boolean(v.granted), version: v.version, at: v.created_at }])),
      needsConsent: !(c.terms?.granted && c.health_data?.granted && c.terms.version === auth.CONSENT_VERSION),
      profiles: db.prepare("SELECT * FROM profiles WHERE user_id = ? ORDER BY relation != 'men', created_at").all(req.user.id).map(profileOut),
      followupsDue: due
    });
  });

  r.patch("/me", (req, res) => {
    const name = str(req.body?.name, 60, { required: true, name: "Ism" });
    db.prepare("UPDATE users SET display_name = ? WHERE id = ?").run(name, req.user.id);
    res.json({ ok: true });
  });

  r.post("/me/consents", (req, res) => {
    const b = req.body || {};
    if (b.terms !== true || b.health !== true) throw bad("consent_required", "Xizmatdan foydalanish uchun ikkala rozilik majburiy");
    const ins = db.prepare("INSERT INTO consents (user_id, kind, version, granted) VALUES (?, ?, ?, ?)");
    db.transaction(() => { ins.run(req.user.id, "terms", auth.CONSENT_VERSION, 1); ins.run(req.user.id, "health_data", auth.CONSENT_VERSION, 1); ins.run(req.user.id, "statistics", auth.CONSENT_VERSION, b.statistics === true ? 1 : 0); })();
    auth.audit(req.user.id, "consent", { statistics: b.statistics === true });
    res.json({ ok: true });
  });

  r.post("/me/password", (req, res) => {
    const u = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user.id);
    if (u.password_hash && !S.verifyPassword(String(req.body?.current || ""), u.password_hash)) throw bad("bad_password", "Joriy parol notoʻgʻri");
    const pp = S.passwordProblem(req.body?.next); if (pp) throw bad("weak_password", pp);
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(S.hashPassword(req.body.next), req.user.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ? AND id_hash != ?").run(req.user.id, req.user.sessionHash);
    auth.audit(req.user.id, "password_change", null);
    res.json({ ok: true });
  });

  r.get("/me/sessions", (req, res) => {
    res.json(db.prepare("SELECT id_hash, created_at, last_seen_at, user_agent FROM sessions WHERE user_id = ? ORDER BY last_seen_at DESC").all(req.user.id)
      .map(s => ({ current: s.id_hash === req.user.sessionHash, createdAt: s.created_at, lastSeenAt: s.last_seen_at, device: s.user_agent })));
  });
  r.post("/me/sessions/revoke-others", (req, res) => {
    const n = db.prepare("DELETE FROM sessions WHERE user_id = ? AND id_hash != ?").run(req.user.id, req.user.sessionHash).changes;
    auth.audit(req.user.id, "sessions_revoked", { n });
    res.json({ ok: true, revoked: n });
  });

  r.get("/me/export", (req, res) => {
    const uid = req.user.id;
    const user = db.prepare("SELECT phone, display_name, role, verified_via, created_at FROM users WHERE id = ?").get(uid);
    const profiles = db.prepare("SELECT * FROM profiles WHERE user_id = ?").all(uid);
    const assessments = db.prepare("SELECT * FROM assessments WHERE user_id = ? ORDER BY created_at").all(uid);
    const fhir = [];
    profiles.forEach(p => fhir.push(FHIR.patient(p)));
    assessments.forEach(a => fhir.push(...FHIR.assessmentResources(a, cipher.decrypt(a.data_enc), profiles.find(p => p.id === a.profile_id))));
    auth.audit(uid, "export", null);
    res.setHeader("content-disposition", `attachment; filename="shifoyol-maʼlumotlarim.json"`.replace("maʼ", "ma"));
    res.json({
      exportedAt: new Date().toISOString(), user,
      consents: db.prepare("SELECT kind, version, granted, created_at FROM consents WHERE user_id = ?").all(uid),
      profiles: profiles.map(profileOut),
      assessments: assessments.map(a => ({ id: a.id, createdAt: a.created_at, profileId: a.profile_id, level: a.level, followup: a.followup_outcome, ...cipher.decrypt(a.data_enc) })),
      medications: db.prepare("SELECT * FROM meds WHERE user_id = ?").all(uid).map(m => ({ id: m.id, profileId: m.profile_id, times: JSON.parse(m.times), active: Boolean(m.active), ...cipher.decrypt(m.data_enc) })),
      fhirBundle: FHIR.bundle(fhir)
    });
  });

  r.delete("/me", (req, res) => {
    const u = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user.id);
    if (u.password_hash ? !S.verifyPassword(String(req.body?.password || ""), u.password_hash) : req.body?.confirm !== "OCHIRISH") throw bad("confirm_required", u.password_hash ? "Parol notoʻgʻri" : "Tasdiqlash uchun OCHIRISH soʻzini yozing");
    db.prepare("DELETE FROM users WHERE id = ?").run(req.user.id);
    db.prepare("INSERT INTO audit (user_id, action) VALUES (NULL, 'account_deleted')").run();
    res.clearCookie("sy_sid", { path: "/" });
    res.json({ ok: true });
  });

  // ---------- profillar ----------
  r.get("/profiles", (req, res) => res.json(db.prepare("SELECT * FROM profiles WHERE user_id = ? ORDER BY relation != 'men', created_at").all(req.user.id).map(profileOut)));
  r.get("/profiles/:id", (req, res) => res.json(profileOut(getProfile(req, req.params.id))));
  r.post("/profiles", (req, res) => {
    const n = db.prepare("SELECT COUNT(*) n FROM profiles WHERE user_id = ?").get(req.user.id).n;
    if (n >= MAX_PROFILES) throw bad("too_many", `Eng koʻpi ${MAX_PROFILES} ta profil`);
    const p = cleanProfileInput(req.body || {});
    if (p.relation === "men") throw bad("invalid_relation", "«Men» profili allaqachon mavjud");
    const id = S.uuid();
    db.prepare("INSERT INTO profiles (id, user_id, relation, name, birth_date, sex, region, district, health_enc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(id, req.user.id, p.relation, p.name, p.birthDate, p.sex, p.region, p.district, cipher.encrypt(p.health));
    res.status(201).json(profileOut(getProfile(req, id)));
  });
  r.put("/profiles/:id", (req, res) => {
    const cur = getProfile(req, req.params.id);
    const p = cleanProfileInput({ ...req.body, relation: cur.relation === "men" ? "men" : req.body?.relation });
    db.prepare("UPDATE profiles SET relation = ?, name = ?, birth_date = ?, sex = ?, region = ?, district = ?, health_enc = ?, updated_at = datetime('now') WHERE id = ?")
      .run(p.relation, p.name, p.birthDate, p.sex, p.region, p.district, cipher.encrypt(p.health), cur.id);
    res.json(profileOut(getProfile(req, cur.id)));
  });
  r.delete("/profiles/:id", (req, res) => {
    const p = getProfile(req, req.params.id);
    if (p.relation === "men") throw bad("cannot_delete_self", "Asosiy profilni oʻchirib boʻlmaydi");
    db.prepare("DELETE FROM profiles WHERE id = ?").run(p.id);
    res.json({ ok: true });
  });

  // ---------- tekshiruvlar ----------
  // Natijani mijoz yubormaydi: server javoblar asosida dvigatelni qayta ishga tushirib, natijani oʻzi hisoblaydi
  r.post("/assessments", (req, res) => {
    const b = req.body || {};
    const p = getProfile(req, b.profileId);
    const health = cipher.decrypt(p.health_enc) || {};
    const input = {
      profile: engineProfile(p, health), complaint: typeof b.complaint === "string" ? b.complaint : null,
      answers: b.answers && typeof b.answers === "object" && !Array.isArray(b.answers) ? b.answers : {},
      emergency: Array.isArray(b.emergency) ? b.emergency.slice(0, 5) : [], note: str(b.note, 1000, { name: "Izoh" })
    };
    const result = ENGINE.evaluate(input);
    if (!result.done) throw bad("incomplete", "Tekshiruv yakunlanmagan");
    const summary = ENGINE.summary({ ...input, profileName: p.name }, result);
    const id = S.uuid();
    const hours = result.level === 1 ? 48 : 24;
    db.prepare("INSERT INTO assessments (id, user_id, profile_id, complaint, level, data_enc, followup_due) VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))")
      .run(id, req.user.id, p.id, result.complaint?.id || null, result.level, cipher.encrypt({ input, result, summary }), `+${hours} hours`);
    const stats = db.prepare("SELECT granted FROM consents WHERE user_id = ? AND kind = 'statistics' ORDER BY id DESC LIMIT 1").get(req.user.id);
    if (stats?.granted) db.prepare("INSERT INTO events (complaint, level, age, region, district, channel) VALUES (?, ?, ?, ?, ?, 'kabinet')").run(result.complaint?.id || null, result.level, input.profile.age, p.region, p.district);
    res.status(201).json({ id, result, summary, profile: { id: p.id, name: p.name } });
  });

  r.get("/assessments", (req, res) => {
    const rows = db.prepare(`SELECT a.*, p.name profile_name FROM assessments a LEFT JOIN profiles p ON p.id = a.profile_id WHERE a.user_id = ? ${req.query.profileId ? "AND a.profile_id = ?" : ""} ORDER BY a.created_at DESC LIMIT 200`)
      .all(...[req.user.id, req.query.profileId].filter(Boolean));
    res.json(rows.map(a => {
      const d = cipher.decrypt(a.data_enc);
      return { id: a.id, createdAt: a.created_at, profileId: a.profile_id, profileName: a.profile_name, level: a.level, title: d.result.title, complaint: d.result.complaint?.name || "Favqulodda belgi",
        followupDue: a.followup_outcome ? null : a.followup_due, followupOutcome: a.followup_outcome, followupNeeded: !a.followup_outcome && new Date(a.followup_due + "Z") <= new Date() };
    }));
  });

  const getAssessment = req => { const a = db.prepare("SELECT a.*, p.name profile_name FROM assessments a LEFT JOIN profiles p ON p.id = a.profile_id WHERE a.id = ? AND a.user_id = ?").get(String(req.params.id), req.user.id); if (!a) throw new HttpError(404, "not_found", "Tekshiruv topilmadi"); return a; };
  r.get("/assessments/:id", (req, res) => {
    const a = getAssessment(req), d = cipher.decrypt(a.data_enc);
    res.json({ id: a.id, createdAt: a.created_at, profileId: a.profile_id, profileName: a.profile_name, level: a.level, ...d, followupOutcome: a.followup_outcome, followupAt: a.followup_at });
  });
  r.post("/assessments/:id/followup", (req, res) => {
    const a = getAssessment(req);
    if (!OUTCOMES.includes(req.body?.outcome)) throw bad("invalid_outcome", "Javob notoʻgʻri");
    db.prepare("UPDATE assessments SET followup_outcome = ?, followup_at = datetime('now') WHERE id = ?").run(req.body.outcome, a.id);
    res.json({ ok: true });
  });
  r.delete("/assessments/:id", (req, res) => { const a = getAssessment(req); db.prepare("DELETE FROM assessments WHERE id = ?").run(a.id); res.json({ ok: true }); });
  r.get("/assessments/:id/fhir", (req, res) => {
    const a = getAssessment(req), d = cipher.decrypt(a.data_enc);
    const p = a.profile_id && db.prepare("SELECT * FROM profiles WHERE id = ?").get(a.profile_id);
    res.type("application/fhir+json").send(JSON.stringify(FHIR.bundle([...(p ? [FHIR.patient(p)] : []), ...FHIR.assessmentResources(a, d, p)]), null, 2));
  });

  // ---------- dorilar ----------
  const medOut = m => ({ id: m.id, profileId: m.profile_id, times: JSON.parse(m.times), active: Boolean(m.active), createdAt: m.created_at, ...cipher.decrypt(m.data_enc) });
  const cleanMed = b => {
    const times = Array.isArray(b.times) ? [...new Set(b.times)] : [];
    if (!times.length || times.length > 6 || !times.every(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) throw bad("invalid_times", "Vaqtlar notoʻgʻri (1–6 ta, SS:DD)");
    return { name: str(b.name, 80, { required: true, name: "Dori nomi" }), dose: str(b.dose, 60, { name: "Doza" }), note: str(b.note, 200, { name: "Izoh" }), times: times.sort() };
  };
  const getMed = req => { const m = db.prepare("SELECT * FROM meds WHERE id = ? AND user_id = ?").get(String(req.params.id), req.user.id); if (!m) throw new HttpError(404, "not_found", "Topilmadi"); return m; };
  r.get("/meds", (req, res) => res.json(db.prepare("SELECT * FROM meds WHERE user_id = ? ORDER BY created_at").all(req.user.id).map(medOut)));
  r.post("/meds", (req, res) => {
    const m = cleanMed(req.body || {}); const p = getProfile(req, req.body?.profileId); const id = S.uuid();
    db.prepare("INSERT INTO meds (id, user_id, profile_id, data_enc, times) VALUES (?, ?, ?, ?, ?)").run(id, req.user.id, p.id, cipher.encrypt({ name: m.name, dose: m.dose, note: m.note }), JSON.stringify(m.times));
    res.status(201).json(medOut(db.prepare("SELECT * FROM meds WHERE id = ?").get(id)));
  });
  r.put("/meds/:id", (req, res) => {
    const cur = getMed(req), m = cleanMed(req.body || {});
    db.prepare("UPDATE meds SET data_enc = ?, times = ?, active = ? WHERE id = ?").run(cipher.encrypt({ name: m.name, dose: m.dose, note: m.note }), JSON.stringify(m.times), req.body?.active === false ? 0 : 1, cur.id);
    res.json(medOut(db.prepare("SELECT * FROM meds WHERE id = ?").get(cur.id)));
  });
  r.delete("/meds/:id", (req, res) => { const m = getMed(req); db.prepare("DELETE FROM meds WHERE id = ?").run(m.id); res.json({ ok: true }); });
  r.get("/meds/:id/calendar.ics", (req, res) => {
    const m = medOut(getMed(req));
    const d = new Date(), z = n => String(n).padStart(2, "0"), day = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`;
    const esc = s => String(s || "").replace(/[\\;,]/g, c => "\\" + c).replace(/\n/g, " ");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ShifoYol//UZ", "CALSCALE:GREGORIAN"];
    m.times.forEach((t, i) => lines.push("BEGIN:VEVENT", `UID:${m.id}-${i}@shifoyol`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T${t.replace(":", "")}00`, "DURATION:PT5M", "RRULE:FREQ=DAILY", `SUMMARY:${esc("Dori: " + m.name + (m.dose ? " " + m.dose : ""))}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Dori ichish vaqti", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"));
    lines.push("END:VCALENDAR");
    res.type("text/calendar").setHeader("content-disposition", 'attachment; filename="shifoyol-dori.ics"');
    res.send(lines.join("\r\n"));
  });

  return r;
}

module.exports = { createAccount, OUTCOMES };
