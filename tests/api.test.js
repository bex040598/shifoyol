const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { load } = require("../server/config.js");
const { openDb } = require("../server/db.js");
const { createApp } = require("../server/app.js");
const { detectSignals } = require("../server/routes/admin.js");
const S = require("../server/security.js");

const H = { "x-requested-with": "shifoyol" };
const quiet = { info() {}, error() {} };
function mk(env = {}, opts = {}) {
  const cfg = load({ NODE_ENV: "test", VAR_DIR: "/tmp/sy-test", DEMO_OTP: "1", ADMIN_PHONES: "+998900000001", RATE_LIMIT: "100000", ...env });
  const db = openDb(":memory:");
  return { db, cfg, app: createApp({ cfg, db, log: quiet, ...opts }) };
}
async function registered(app, phone = "+998901234567", { stats = true, password = "Xavfsiz2026" } = {}) {
  const ag = request.agent(app);
  const s = await ag.post("/api/auth/register/start").set(H).send({ phone, password, name: "Test Foydalanuvchi", consents: { terms: true, health: true, statistics: stats } }).expect(200);
  await ag.post("/api/auth/register/verify").set(H).send({ otpId: s.body.otpId, code: s.body.demoCode }).expect(201);
  const me = (await ag.get("/api/me").expect(200)).body;
  return { ag, me, pid: me.profiles[0].id };
}

test("xavfsizlik: parol xeshi, shifrlash, telefon, parol siyosati", () => {
  const h = S.hashPassword("Xavfsiz2026");
  assert.ok(h.startsWith("scrypt$")); assert.ok(S.verifyPassword("Xavfsiz2026", h)); assert.ok(!S.verifyPassword("xato", h));
  const c = S.makeCipher(Buffer.alloc(32, 7));
  const enc = c.encrypt({ a: "qand" });
  assert.ok(!enc.includes("qand")); assert.deepEqual(c.decrypt(enc), { a: "qand" });
  assert.throws(() => S.makeCipher(Buffer.alloc(32, 8)).decrypt(enc), "boshqa kalit bilan ochilmaydi");
  assert.equal(S.normalizePhone("90 123 45 67"), "+998901234567");
  assert.equal(S.normalizePhone("+998 (90) 123-45-67"), "+998901234567");
  assert.equal(S.normalizePhone("12345"), null);
  assert.ok(S.passwordProblem("1234567")); assert.ok(S.passwordProblem("12345678")); assert.ok(S.passwordProblem("aaaaaaaaa")); assert.equal(S.passwordProblem("Qashqadaryo2026"), null);
});

test("ishlab chiqarishda DATA_KEY majburiy", () => {
  assert.throws(() => load({ NODE_ENV: "production" }), /DATA_KEY/);
  assert.throws(() => load({ NODE_ENV: "production", DATA_KEY: "qisqa" }), /qisqa/);
  assert.equal(load({ NODE_ENV: "production", DATA_KEY: "x".repeat(40) }).dataKey.length, 32);
  const cfg = load({ NODE_ENV: "production", DATA_KEY: Buffer.alloc(32, 1).toString("base64") });
  assert.equal(cfg.demoOtp, false, "ishlab chiqarishda demo kod oʻchiq"); assert.equal(cfg.oneid.mock, false);
});

test("roʻyxatdan oʻtish: validatsiya, rozilik, SMS kod, takroriy raqam", async () => {
  const { app, db } = mk();
  const ag = request.agent(app);
  const base = { phone: "+998901234567", password: "Xavfsiz2026", name: "Ali", consents: { terms: true, health: true } };
  await ag.post("/api/auth/register/start").send(base).expect(403); // CSRF sarlavhasisiz
  assert.equal((await ag.post("/api/auth/register/start").set(H).send({ ...base, phone: "123" }).expect(400)).body.error, "invalid_phone");
  assert.equal((await ag.post("/api/auth/register/start").set(H).send({ ...base, password: "12345678" }).expect(400)).body.error, "weak_password");
  assert.equal((await ag.post("/api/auth/register/start").set(H).send({ ...base, consents: { terms: true } }).expect(400)).body.error, "consent_required");
  const s = await ag.post("/api/auth/register/start").set(H).send(base).expect(200);
  assert.match(s.body.demoCode, /^\d{6}$/);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM users").get().n, 0, "kod tasdiqlanmaguncha foydalanuvchi yaratilmaydi");
  const wrong = s.body.demoCode === "000000" ? "111111" : "000000";
  assert.match((await ag.post("/api/auth/register/verify").set(H).send({ otpId: s.body.otpId, code: wrong }).expect(400)).body.message, /Qolgan urinishlar: 4/);
  await ag.post("/api/auth/register/verify").set(H).send({ otpId: s.body.otpId, code: s.body.demoCode }).expect(201);
  await ag.post("/api/auth/register/verify").set(H).send({ otpId: s.body.otpId, code: s.body.demoCode }).expect(400); // kod ikki marta ishlamaydi
  const me = (await ag.get("/api/me").expect(200)).body;
  assert.equal(me.profiles.length, 1); assert.equal(me.profiles[0].relation, "men"); assert.equal(me.needsConsent, false);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM consents").get().n, 3);
  assert.equal((await request(app).post("/api/auth/register/start").set(H).send(base).expect(409)).body.error, "phone_taken");
});

test("SMS kod: 5 ta notoʻgʻri urinishdan keyin bloklanadi, 10 daqiqada 3 tadan ortiq yuborilmaydi", async () => {
  const { app } = mk();
  const body = { phone: "+998907777777", password: "Xavfsiz2026", name: "Ali", consents: { terms: true, health: true } };
  const s = await request(app).post("/api/auth/register/start").set(H).send(body).expect(200);
  const wrong = s.body.demoCode === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) await request(app).post("/api/auth/register/verify").set(H).send({ otpId: s.body.otpId, code: wrong }).expect(400);
  assert.equal((await request(app).post("/api/auth/register/verify").set(H).send({ otpId: s.body.otpId, code: s.body.demoCode }).expect(400)).body.error, "otp_locked");
  await request(app).post("/api/auth/register/start").set(H).send(body).expect(200);
  await request(app).post("/api/auth/register/start").set(H).send(body).expect(200);
  assert.equal((await request(app).post("/api/auth/register/start").set(H).send(body).expect(429)).body.error, "otp_limit");
});

test("kirish, chiqish, 5 ta xato urinishda bloklash, cookie xususiyatlari", async () => {
  const { app } = mk();
  await registered(app, "+998901111111");
  const ag = request.agent(app);
  assert.equal((await ag.post("/api/auth/login").set(H).send({ phone: "+998909999999", password: "x" }).expect(401)).body.error, "bad_credentials");
  const ok = await ag.post("/api/auth/login").set(H).send({ phone: "90 111 11 11", password: "Xavfsiz2026" }).expect(200);
  const cookie = ok.headers["set-cookie"][0];
  assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Lax/);
  await ag.get("/api/me").expect(200);
  await ag.post("/api/auth/logout").set(H).expect(200);
  await ag.get("/api/me").expect(401);
  for (let i = 0; i < 5; i++) await request(app).post("/api/auth/login").set(H).send({ phone: "+998901111111", password: "notogri123" }).expect(401);
  assert.equal((await request(app).post("/api/auth/login").set(H).send({ phone: "+998901111111", password: "Xavfsiz2026" }).expect(429)).body.error, "locked");
});

test("parolni tiklash: raqam mavjudligini oshkor qilmaydi, eski sessiyalarni yopadi", async () => {
  const { app } = mk();
  const { ag } = await registered(app, "+998902222222");
  const none = await request(app).post("/api/auth/reset/start").set(H).send({ phone: "+998903333333" }).expect(200);
  assert.ok(none.body.otpId); assert.equal(none.body.demoCode, undefined);
  const r = await request(app).post("/api/auth/reset/start").set(H).send({ phone: "+998902222222" }).expect(200);
  const ag2 = request.agent(app);
  await ag2.post("/api/auth/reset/verify").set(H).send({ otpId: r.body.otpId, code: r.body.demoCode, password: "123" }).expect(400);
  await ag2.post("/api/auth/reset/verify").set(H).send({ otpId: r.body.otpId, code: r.body.demoCode, password: "YangiParol2026" }).expect(200);
  await ag.get("/api/me").expect(401); // eski sessiya yopildi
  await ag2.get("/api/me").expect(200);
  await request(app).post("/api/auth/login").set(H).send({ phone: "+998902222222", password: "YangiParol2026" }).expect(200);
});

test("OneID (demo): kirish, foydalanuvchi va profil yaratiladi, rozilik soʻraladi, state tekshiriladi", async () => {
  const { app, db } = mk();
  const ag = request.agent(app);
  assert.equal((await ag.get("/api/auth/config").expect(200)).body.oneid, "mock");
  const start = await ag.get("/api/auth/oneid/start").expect(302);
  const state = new URL(start.headers.location, "http://x").searchParams.get("state");
  await ag.get("/api/auth/oneid/mock?state=" + state).expect(200);
  const bad = await request(app).get(`/api/auth/oneid/callback?state=boshqa&sex=f&year=1990`).expect(302);
  assert.match(bad.headers.location, /xato=oneid/);
  const cb = await ag.get(`/api/auth/oneid/callback?state=${state}&sex=f&year=1990`).expect(302);
  assert.equal(cb.headers.location, "/kabinet?yangi=1");
  const me = (await ag.get("/api/me").expect(200)).body;
  assert.equal(me.verifiedVia, "oneid"); assert.equal(me.needsConsent, true);
  assert.equal(me.profiles[0].sex, "f"); assert.equal(me.profiles[0].birthDate, "1990-06-15");
  assert.ok(!db.prepare("SELECT oneid_index FROM users").get().oneid_index.startsWith("DEMO"), "PINFL ochiq saqlanmaydi");
  await ag.post("/api/me/consents").set(H).send({ terms: true }).expect(400);
  await ag.post("/api/me/consents").set(H).send({ terms: true, health: true }).expect(200);
  assert.equal((await ag.get("/api/me")).body.needsConsent, false);
  const off = mk({ ONEID_MOCK: "0" });
  assert.match((await request(off.app).get("/api/auth/oneid/start").expect(302)).headers.location, /oneid_off/);
});

test("OneID (haqiqiy rejim): kod -> token -> foydalanuvchi maʼlumoti", async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    const p = new URLSearchParams(opts.body); calls.push(p.get("grant_type"));
    if (p.get("grant_type") === "one_authorization_code") return { ok: true, json: async () => ({ access_token: "tok", scope: "shifoyol" }) };
    return { ok: true, json: async () => ({ pin: "31234567890123", first_name: "Aziza", sur_name: "Karimova", gd: "2", birth_date: "1992-02-03", mob_phone_no: "998935554433" }) };
  };
  const { app } = mk({ ONEID_CLIENT_ID: "cid", ONEID_CLIENT_SECRET: "sec" }, { fetchImpl });
  const ag = request.agent(app);
  const start = await ag.get("/api/auth/oneid/start").expect(302);
  const u = new URL(start.headers.location);
  assert.equal(u.origin + u.pathname, "https://sso.egov.uz/sso/oauth/Authorization.do");
  assert.equal(u.searchParams.get("response_type"), "one_code"); assert.equal(u.searchParams.get("client_id"), "cid");
  await ag.get(`/api/auth/oneid/callback?code=abc&state=${u.searchParams.get("state")}`).expect(302);
  assert.deepEqual(calls, ["one_authorization_code", "one_access_token_identify"]);
  const me = (await ag.get("/api/me")).body;
  assert.equal(me.name, "Aziza Karimova"); assert.equal(me.phone, "+998935554433"); assert.equal(me.profiles[0].sex, "f");
});

test("profillar: CRUD, validatsiya, boshqa foydalanuvchi profiliga kirish yoʻq, sogʻliq maʼlumoti shifrlangan", async () => {
  const { app, db } = mk();
  const A = await registered(app, "+998904444444"), B = await registered(app, "+998905555555");
  const add = await A.ag.post("/api/profiles").set(H).send({ name: "Dilnoza", relation: "farzand", birthDate: "2022-01-10", sex: "f", region: "qashqadaryo", district: "Kitob tumani", health: { chronic: ["opka", "notogri"], allergies: "yongʻoq" } }).expect(201);
  assert.equal(add.body.ageGroup, "bola"); assert.deepEqual(add.body.health.chronic, ["opka"]);
  assert.ok(!db.prepare("SELECT health_enc FROM profiles WHERE id = ?").get(add.body.id).health_enc.includes("yong"), "allergiya shifrlangan");
  await A.ag.post("/api/profiles").set(H).send({ name: "X", relation: "men" }).expect(400);
  await A.ag.post("/api/profiles").set(H).send({ name: "X", relation: "farzand", birthDate: "2999-01-01" }).expect(400);
  await A.ag.post("/api/profiles").set(H).send({ name: "X", relation: "farzand", region: "qashqadaryo", district: "Yoʻq tuman" }).expect(400);
  await B.ag.get("/api/profiles/" + add.body.id).expect(404);
  await B.ag.delete("/api/profiles/" + add.body.id).set(H).expect(404);
  await A.ag.delete("/api/profiles/" + A.pid).set(H).expect(400);
  await A.ag.put("/api/profiles/" + add.body.id).set(H).send({ name: "Dilnoza", relation: "farzand", birthDate: "2025-12-01", sex: "f" }).expect(200);
  assert.equal((await A.ag.get("/api/profiles/" + add.body.id)).body.ageGroup, "chaqaloq");
  await A.ag.delete("/api/profiles/" + add.body.id).set(H).expect(200);
});

test("tekshiruv: server natijani oʻzi hisoblaydi, profil maʼlumoti hisobga olinadi, kuzatuv, FHIR", async () => {
  const { app, db } = mk();
  const { ag, pid } = await registered(app);
  await ag.put("/api/profiles/" + pid).set(H).send({ name: "Men", relation: "men", birthDate: "1950-01-01", sex: "m", region: "qashqadaryo", district: "Qarshi shahri", health: { chronic: ["qand"] } }).expect(200);
  await ag.post("/api/assessments").set(H).send({ profileId: pid, complaint: "yotal", answers: {} }).expect(400);
  const r = await ag.post("/api/assessments").set(H).send({ profileId: pid, complaint: "yotal", answers: { y1: false, y2: false, y4: false, y5: false, y6: false, y7: false }, level: 1, result: { level: 1 } }).expect(201);
  assert.equal(r.body.result.level, 2, "mijoz yuborgan daraja eʼtiborsiz, keksa + qand -> 2");
  assert.match(r.body.summary, /Bemor: Men/);
  const em = await ag.post("/api/assessments").set(H).send({ profileId: pid, emergency: ["e_insult"] }).expect(201);
  assert.equal(em.body.result.level, 5);
  const list = (await ag.get("/api/assessments").expect(200)).body;
  assert.equal(list.length, 2); assert.equal(list[0].followupNeeded, false);
  db.prepare("UPDATE assessments SET followup_due = datetime('now', '-1 hour')").run();
  assert.equal((await ag.get("/api/me")).body.followupsDue, 2);
  await ag.post(`/api/assessments/${r.body.id}/followup`).set(H).send({ outcome: "xato" }).expect(400);
  await ag.post(`/api/assessments/${r.body.id}/followup`).set(H).send({ outcome: "shifokorga_bordi" }).expect(200);
  const fhir = JSON.parse((await ag.get(`/api/assessments/${r.body.id}/fhir`).expect(200)).text);
  assert.equal(fhir.resourceType, "Bundle");
  assert.deepEqual(fhir.entry.map(e => e.resource.resourceType), ["Patient", "QuestionnaireResponse", "RiskAssessment"]);
  assert.equal(fhir.entry[0].resource.gender, "male");
  assert.equal(fhir.entry[2].resource.prediction[0].qualitativeRisk.coding[0].code, "2");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM events WHERE district = 'Qarshi shahri'").get().n, 2, "statistikaga rozilik bilan anonim hodisa");
  const other = await registered(app, "+998906666666");
  await other.ag.get("/api/assessments/" + r.body.id).expect(404);
});

test("statistikaga rozilik berilmasa anonim hodisa yozilmaydi", async () => {
  const { app, db } = mk();
  const { ag, pid } = await registered(app, "+998908888888", { stats: false });
  await ag.post("/api/assessments").set(H).send({ profileId: pid, emergency: ["e_hush"] }).expect(201);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM events").get().n, 0);
});

test("dorilar va kalendar fayli", async () => {
  const { app } = mk();
  const { ag, pid } = await registered(app);
  await ag.post("/api/meds").set(H).send({ profileId: pid, name: "Metformin", times: ["25:00"] }).expect(400);
  await ag.post("/api/meds").set(H).send({ profileId: pid, name: "", times: ["08:00"] }).expect(400);
  const m = await ag.post("/api/meds").set(H).send({ profileId: pid, name: "Metformin", dose: "500 mg", times: ["20:00", "08:00"] }).expect(201);
  assert.deepEqual(m.body.times, ["08:00", "20:00"]);
  const ics = await ag.get(`/api/meds/${m.body.id}/calendar.ics`).expect(200);
  assert.match(ics.headers["content-type"], /text\/calendar/);
  assert.equal((ics.text.match(/BEGIN:VEVENT/g) || []).length, 2); assert.match(ics.text, /RRULE:FREQ=DAILY/);
});

test("sozlamalar: parolni oʻzgartirish, sessiyalar, eksport, hisobni oʻchirish", async () => {
  const { app, db } = mk();
  const { ag } = await registered(app);
  const ag2 = request.agent(app);
  await ag2.post("/api/auth/login").set(H).send({ phone: "+998901234567", password: "Xavfsiz2026" }).expect(200);
  assert.equal((await ag.get("/api/me/sessions")).body.length, 2);
  await ag.post("/api/me/sessions/revoke-others").set(H).expect(200);
  await ag2.get("/api/me").expect(401);
  await ag.post("/api/me/password").set(H).send({ current: "xato", next: "YangiParol2026" }).expect(400);
  await ag.post("/api/me/password").set(H).send({ current: "Xavfsiz2026", next: "YangiParol2026" }).expect(200);
  const ex = await ag.get("/api/me/export").expect(200);
  assert.match(ex.headers["content-disposition"], /attachment/);
  assert.ok(ex.body.fhirBundle && ex.body.profiles.length === 1 && ex.body.consents.length === 3);
  await ag.delete("/api/me").set(H).send({ password: "xato" }).expect(400);
  await ag.delete("/api/me").set(H).send({ password: "YangiParol2026" }).expect(200);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM users").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM profiles").get().n, 0, "profillar ham oʻchadi");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM audit WHERE action = 'account_deleted'").get().n, 1);
});

test("hamshira paneli: rollar, filtrlar, sindromik signal", async () => {
  const { app, db } = mk();
  const user = await registered(app, "+998901010101");
  await user.ag.get("/api/admin/summary").expect(403);
  await request(app).get("/api/admin/summary").expect(401);
  const admin = await registered(app, "+998900000001");
  assert.equal(admin.me.role, "admin");
  await admin.ag.post("/api/admin/roles").set(H).send({ phone: "+998901010101", role: "nurse" }).expect(200);
  await user.ag.get("/api/admin/summary").expect(200);
  await user.ag.post("/api/admin/roles").set(H).send({ phone: "+998900000001", role: "user" }).expect(403);
  const ins = db.prepare("INSERT INTO events (created_at, complaint, level, age, region, district, channel) VALUES (datetime('now', ?), 'ich', 2, 'kattalar', 'qashqadaryo', 'Koson tumani', 'mehmon')");
  for (let d = 1; d <= 14; d++) ins.run(`-${d} days`);
  for (let i = 0; i < 6; i++) ins.run("-0 days");
  const s = (await admin.ag.get("/api/admin/summary?days=14&region=qashqadaryo").expect(200)).body;
  assert.equal(s.signals.length, 1); assert.equal(s.signals[0].district, "Koson tumani"); assert.equal(s.signals[0].today, 6);
  assert.ok(s.users.n >= 2);
});

test("sindromik signal funksiyasi: kam sonli va barqaror holatda signal yoʻq", () => {
  const today = "2026-11-28";
  const day = i => new Date(Date.parse(today) - i * 864e5).toISOString().slice(0, 10);
  const base = Array.from({ length: 14 }, (_, i) => ({ day: day(i + 1), district: "A", complaint: "ich", n: 5 }));
  assert.equal(detectSignals([...base, { day: today, district: "A", complaint: "ich", n: 6 }], today).length, 0);
  assert.equal(detectSignals([...base, { day: today, district: "A", complaint: "ich", n: 12 }], today).length, 1);
  assert.equal(detectSignals([{ day: today, district: "B", complaint: "bosh", n: 2 }], today).length, 0);
});

test("ochiq API: mehmon tekshiruvi, matn tahlili, hodisa, klinikalar, xavfsizlik sarlavhalari, SPA", async () => {
  const { app } = mk();
  assert.deepEqual((await request(app).post("/api/parse").set(H).send({ text: "Qornim ogʻriyapti" }).expect(200)).body.complaints, ["qorin"]);
  assert.equal((await request(app).post("/api/triage").set(H).send({ complaint: "kokrak", answers: { k1: true } }).expect(200)).body.level, 5);
  await request(app).post("/api/events").set(H).send({ complaint: "bosh", level: 3, region: "qashqadaryo", district: "Kitob tumani" }).expect(201);
  await request(app).post("/api/events").set(H).send({ complaint: "x", level: 3 }).expect(400);
  const near = (await request(app).get("/api/clinics?lat=38.93&lng=65.70").expect(200)).body.items.map(c => c.distanceKm);
  assert.deepEqual(near, [...near].sort((a, b) => a - b));
  const home = await request(app).get("/kabinet/oila").expect(200);
  assert.match(home.headers["content-type"], /html/); assert.match(home.text, /ShifoYoʻl/);
  assert.match(home.headers["content-security-policy"], /script-src 'self'/); assert.match(home.headers["content-security-policy"], /frame-ancestors 'none'/);
  await request(app).get("/api/yoq").expect(404);
  await request(app).post("/api/triage").set(H).set("content-type", "application/json").send("{buzuq").expect(400);
});

test("murojaatlar: tekshiruv, shifrlash, fuqaro va xodim oqimi", async () => {
  const { app, db } = mk();
  const guest = request(app);
  const ok = { kind: "shikoyat", name: "Mehmon", phone: "90 111 22 33", message: "Qabulxonada navbat tartibi tushuntirilmadi.", consent: true };
  assert.equal((await guest.post("/api/appeals").set(H).send({ ...ok, kind: "boshqa" }).expect(400)).body.error, "invalid_kind");
  assert.equal((await guest.post("/api/appeals").set(H).send({ ...ok, message: "qisqa" }).expect(400)).body.error, "too_short");
  assert.equal((await guest.post("/api/appeals").set(H).send({ ...ok, consent: false }).expect(400)).body.error, "consent_required");
  assert.equal((await guest.post("/api/appeals").set(H).send({ ...ok, phone: "" }).expect(400)).body.error, "contact_required");
  await guest.post("/api/appeals").send(ok).expect(403);
  const g = (await guest.post("/api/appeals").set(H).send(ok).expect(201)).body;
  assert.match(g.number, /^[0-9A-F]{8}$/);
  const raw = db.prepare("SELECT data_enc FROM appeals WHERE id = ?").get(g.id).data_enc;
  assert.ok(!raw.includes("navbat") && !raw.includes("901112233"), "matn va telefon shifrlangan");

  const u = await registered(app, "+998901234567");
  await u.ag.post("/api/appeals").set(H).send({ kind: "taklif", name: "Test", message: "Rus tilidagi qoʻllanmani ham qoʻshsangiz yaxshi boʻlardi.", consent: true }).expect(201);
  const mine = (await u.ag.get("/api/me/appeals").expect(200)).body;
  assert.equal(mine.length, 1, "faqat oʻz murojaatlari"); assert.equal(mine[0].status, "yangi");
  await u.ag.get("/api/admin/appeals").expect(403);
  await guest.get("/api/me/appeals").expect(401);

  const a = await registered(app, "+998900000001");
  const list = (await a.ag.get("/api/admin/appeals").expect(200)).body;
  const items = list.items || list;
  assert.equal(items.length, 2);
  await a.ag.patch("/api/admin/appeals/" + mine[0].id).set(H).send({ status: "nomaʼlum" }).expect(400);
  await a.ag.patch("/api/admin/appeals/yoq").set(H).send({ status: "yopildi" }).expect(404);
  await a.ag.patch("/api/admin/appeals/" + mine[0].id).set(H).send({ status: "javob_berildi", answer: "Rahmat, rejaga qoʻshdik." }).expect(200);
  const after = (await u.ag.get("/api/me/appeals").expect(200)).body[0];
  assert.equal(after.status, "javob_berildi"); assert.equal(after.answer, "Rahmat, rejaga qoʻshdik.");
});
