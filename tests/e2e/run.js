// End-to-end: haqiqiy server + Chromium. Ishga tushirish: npm run test:e2e  (PW_CHROMIUM bilan brauzer yoʻlini berish mumkin)
const { chromium } = require("playwright");
const { AxeBuilder } = require("@axe-core/playwright");
const path = require("path");
const fs = require("fs");
const { load } = require("../../server/config.js");
const { openDb } = require("../../server/db.js");
const { createApp } = require("../../server/app.js");

const SHOTS = path.join(__dirname, "shots");
fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0;
const check = (name, ok, extra = "") => { console.log((ok ? "  ✓ " : "  ✗ ") + name + (extra ? " — " + extra : "")); if (!ok) failed++; };

(async () => {
  const cfg = load({ NODE_ENV: "test", VAR_DIR: "/tmp/sy-e2e", DEMO_OTP: "1", ADMIN_PHONES: "+998900000001", RATE_LIMIT: "100000" });
  const db = openDb(":memory:");
  const server = createApp({ cfg, db, log: { info() {}, error: console.error } }).listen(0);
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const errors = [];
  async function page(viewport = { width: 1280, height: 860 }) {
    const ctx = await browser.newContext({ viewport, locale: "uz-UZ" });
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push("JS: " + e.message));
    p.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push("console: " + m.text()); });
    p.on("response", r => { if (r.status() >= 500) errors.push(r.status() + " " + r.url()); });
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    return p;
  }
  const shot = (p, n, full = true) => p.screenshot({ path: path.join(SHOTS, n + ".png"), fullPage: full });
  const vis = (p, sel, t = 5000) => p.waitForSelector(sel, { timeout: t }).then(() => true).catch(() => false);
  async function answer(p, a) {
    const before = await p.textContent("#qt");
    await p.check(`#a-${a}`, { force: true }); await p.click("#qf button[type=submit]");
    await p.waitForFunction(b => document.querySelector("#verdict") || document.querySelector("#qt")?.textContent !== b, before);
  }
  async function allNo(p) { while (await p.$("#qt")) await answer(p, "no"); }
  async function register(p, phone, name = "Bexzod") {
    await p.goto(base + "/royxatdan-otish");
    await p.fill("#name", name); await p.fill("#phone", phone); await p.fill("#password", "Xavfsiz2026");
    await p.check("#c-terms"); await p.check("#c-health"); await p.check("#c-stats");
    await p.click("form#f button[type=submit]");
    await p.waitForSelector("#code");
    const code = (await p.textContent(".notice b")).trim();
    await p.fill("#code", code); await p.click("#otp-f button[type=submit]");
    await p.waitForURL("**/kabinet");
  }

  console.log("1. Mehmon: bosh sahifadan tekshiruv, natija, anonim statistika");
  let p = await page();
  await p.goto(base + "/");
  await shot(p, "01-home-desktop");
  await p.fill("#ask-text", "Kechadan beri qornim ogʻriyapti, oʻng tomonda");
  await p.click("#ask button[type=submit]");
  await p.waitForURL("**/tekshiruv");
  await p.click("text=Oʻzim uchun"); await p.click("text=16–64 yosh"); await p.click("button[data-sex=m]");
  await shot(p, "02-check-who");
  await p.click("[data-act=who-next]");
  check("favqulodda belgilar sahifasi (NHS 111 uslubi)", await vis(p, ".opt.emerg"));
  check("bosqichlar chizigʻi (Atlas uslubi)", (await p.textContent(".check-hero .pill")).includes("2-bosqich") && (await p.$$(".stepper li.done")).length === 1);
  check("11 ta favqulodda belgi", (await p.$$(".opt.emerg")).length === 11);
  await shot(p, "03-check-emergency");
  await p.click("[data-act=no-em]");
  check("matndan «Qorin ogʻrigʻi» topildi", await vis(p, "button.found[data-sym=qorin]"));
  await shot(p, "04-check-pick");
  await p.click("button.found[data-sym=qorin]"); await p.waitForSelector("#qt");
  check("erkakka homiladorlik savoli berilmadi", !(await p.textContent("#qt")).includes("Homiladorlik"));
  await shot(p, "05-check-question", false);
  await answer(p, "no"); await answer(p, "no");
  const b1 = await p.textContent("#qt"); await p.click("[data-act=back]"); await p.waitForFunction(b => document.querySelector("#qt").textContent !== b, b1);
  check("orqaga tugmasi ishlaydi", (await p.textContent("#qt")) !== b1);
  await answer(p, "no"); await answer(p, "yes");
  check("natija: 4-daraja (shoshilinch)", await vis(p, ".result-head.r4"));
  check("mehmonga «natijani saqlash» taklifi", await vis(p, "text=Natijani saqlamoqchimisiz?"));
  check("DMED havolasi bor", await vis(p, "a[href='https://dmed.uz']"));
  await shot(p, "06-check-result-guest");
  check("anonim hodisa yozildi", db.prepare("SELECT COUNT(*) n FROM events WHERE channel = 'mehmon'").get().n === 1);

  console.log("2. Roʻyxatdan oʻtish va mehmon natijasini profilga saqlash");
  await p.click("text=Roʻyxatdan oʻtish");
  await p.fill("#name", "Bexzod"); await p.fill("#phone", "901234567"); await p.fill("#password", "12345678");
  await p.check("#c-terms"); await p.check("#c-health"); await p.check("#c-stats");
  await p.click("form#f button[type=submit]");
  check("zaif parol rad etildi", await vis(p, "text=juda keng tarqalgan"));
  await p.fill("#password", "Xavfsiz2026"); await p.click("form#f button[type=submit]");
  await p.waitForSelector("#code");
  check("telefon formatlandi", (await p.textContent(".auth-card")).includes("+998 90 123 45 67"));
  await shot(p, "07-register-otp", false);
  await p.fill("#code", "000000"); await p.click("#otp-f button[type=submit]");
  check("notoʻgʻri kod xabari", await vis(p, "text=Kod notoʻgʻri"));
  await p.fill("#code", (await p.textContent(".notice b")).trim()); await p.click("#otp-f button[type=submit]");
  await p.waitForURL("**/kabinet");
  check("kabinetda kutilayotgan natija taklifi", await vis(p, "#pend"));
  await shot(p, "08-dashboard-pending");
  await p.click("#pend button[type=submit]"); await p.waitForURL("**/kabinet/tekshiruvlar/**");
  check("mehmon natijasi profilga saqlandi", await vis(p, ".result-head"));

  console.log("3. Oila aʼzosi: bola profili, unga tekshiruv, tarix");
  await p.goto(base + "/kabinet/oila"); await p.click("[data-add]");
  await p.fill("#pf input[name=name]", "Dilnoza"); await p.selectOption("#pf select[name=relation]", "farzand");
  await p.fill("#pf input[name=birthDate]", "2023-05-01"); await p.selectOption("#pf select[name=sex]", "f");
  await p.selectOption("#pf select[name=region]", "qashqadaryo"); await p.selectOption("#pf select[name=district]", "Kitob tumani");
  await shot(p, "09-profile-dialog", false);
  await p.click("#pf button[type=submit]");
  check("bola profili qoʻshildi", await vis(p, ".row-item:has-text('Dilnoza')"));
  await p.goto(base + "/tekshiruv?alomat=yotal");
  await p.click("[data-profile]:has-text('Dilnoza')");
  await p.click("[data-act=who-next]"); await p.click("[data-act=no-em]");
  await p.click("button.found[data-sym=yotal]"); await p.waitForSelector("#qt");
  await answer(p, "no"); await answer(p, "no");
  check("bolaga xos savol (xirillash) berildi", (await p.textContent("#qt")).includes("it hurishi"));
  await answer(p, "yes");
  check("natija saqlandi", await vis(p, "text=profiliga saqlandi"));
  await shot(p, "10-result-saved");
  await p.goto(base + "/kabinet/tekshiruvlar");
  await vis(p, ".case"); const hc = (await p.$$(".case")).length; check("tarixda 2 ta tekshiruv", hc === 2, hc + " ta");
  check("bolaning tumani statistikaga tushdi", db.prepare("SELECT COUNT(*) n FROM events WHERE district = 'Kitob tumani'").get().n === 1);

  console.log("4. Dorilar, sozlamalar, kirill yozuvi, chiqish va qayta kirish");
  await p.goto(base + "/kabinet/dorilar");
  await p.fill("#mf input[name=name]", "Metformin"); await p.fill("#mf input[name=dose]", "500 mg"); await p.fill("#mf input[name=times]", "8:00, 20:00");
  await p.click("#mf button[type=submit]");
  check("dori eslatmasi qoʻshildi", await vis(p, ".row-item:has-text('Metformin')"));
  check("kalendar havolasi", await vis(p, "a[href$='calendar.ics']"));
  await p.goto(base + "/kabinet");
  check("bosh sahifada bugungi dorilar", await vis(p, "text=Metformin"));
  await shot(p, "11-dashboard");
  await p.click("[data-lang=cyr]");
  check("kirill yozuvi", (await p.textContent("h1")).includes("Салом"));
  await shot(p, "12-dashboard-cyrillic", false);
  await p.click("[data-lang=ru]");
  check("rus tili: kabinet", (await p.textContent("h1")).includes("Здравствуйте") && (await p.textContent("#nav")).includes("Симптомы"));
  await p.click("[data-lang=en]");
  check("ingliz tili: kabinet", (await p.textContent("h1")).includes("Hello") && (await p.textContent("#nav")).includes("Symptoms A to Z"));
  await p.goto(base + "/tekshiruv?alomat=bosh");
  check("ingliz tili: tekshiruv sahifasi", await vis(p, "text=Who is this check for?"));
  check("til sahifalar orasida saqlanadi", (await p.getAttribute("html", "lang")) === "en");
  await shot(p, "12b-check-english", false);
  await p.click("[data-lang=lat]");
  check("lotinga qaytdi", await vis(p, "text=Kim uchun tekshiryapsiz?"));
  console.log("4b. Maxsus imkoniyatlar: kontrast va shrift");
  await p.click("#prefs summary");
  await p.click("[data-contrast=strong]");
  check("kuchli kontrast yoqildi", (await p.getAttribute("html", "data-contrast")) === "strong");
  if (!(await p.$eval("#prefs", d => d.open))) await p.click("#prefs summary");
  await p.click("[data-size='2']");
  check("katta shrift yoqildi", (await p.getAttribute("html", "data-size")) === "2");
  await p.reload();
  check("sozlamalar qayta yuklashda saqlanadi", (await p.getAttribute("html", "data-contrast")) === "strong" && (await p.getAttribute("html", "data-size")) === "2");
  await shot(p, "12c-contrast-large", false);
  await p.click("#prefs summary"); await p.click("[data-contrast=normal]"); await p.click("[data-size='0']");
  console.log("4c. Bemor huquqlari va murojaat");
  await p.goto(base + "/bemor-huquqlari");
  await vis(p, ".rights li"); check("huquqlar roʻyxati (24-modda, 10 band)", (await p.$$(".rights li")).length === 10);
  await p.selectOption("#af select[name=kind]", "shikoyat");
  await p.fill("#af textarea[name=message]", "qisqa");
  await p.check("#af input[name=consent]");
  await p.click("#af button[type=submit]");
  check("qisqa murojaat rad etildi", await vis(p, "text=kamida 20 belgi"));
  await p.fill("#af textarea[name=message]", "Poliklinikada navbat juda uzun, qabulga yozilish tartibi tushuntirilmadi.");
  await p.click("#af button[type=submit]");
  check("murojaat qabul qilindi", await vis(p, "text=Murojaatingiz qabul qilindi"));
  await shot(p, "12d-rights");
  await p.goto(base + "/kabinet/murojaatlar");
  check("murojaat kabinetda koʻrinadi", await vis(p, "text=Poliklinikada navbat"));
  await p.goto(base + "/kabinet/sozlamalar"); await shot(p, "13-settings");
  await p.click("[data-act=logout]"); await p.waitForURL(base + "/");
  await p.goto(base + "/kabinet"); await p.waitForURL("**/kirish?keyin=**");
  check("chiqqandan keyin kabinet yopiq", true);
  await p.fill("#phone", "901234567"); await p.fill("#password", "notogri99"); await p.click("form#f button[type=submit]");
  check("notoʻgʻri parol xabari", await vis(p, "text=parol notoʻgʻri"));
  await p.fill("#password", "Xavfsiz2026"); await p.click("form#f button[type=submit]");
  await p.waitForURL("**/kabinet");
  check("qayta kirish va avvalgi sahifaga qaytish", true);

  console.log("5. OneID (demo) orqali kirish va rozilik");
  const o = await page();
  await o.goto(base + "/kirish");
  await shot(o, "14-login", false);
  await o.click("a[href='/api/auth/oneid/start']");
  await o.waitForSelector("text=DEMO");
  await o.selectOption("select[name=sex]", "f"); await o.fill("input[name=year]", "1975");
  await o.click("button[type=submit]");
  await o.waitForURL("**/kabinet?yangi=1");
  check("OneID foydalanuvchisidan rozilik soʻraldi", await vis(o, "#cf"));
  await o.check("#c1"); await o.check("#c2"); await o.click("#cf button[type=submit]");
  check("kabinet ochildi", await vis(o, "text=Salom, Demo"));

  console.log("6. Hamshira paneli");
  const a = await page();
  await register(a, "900000001", "Admin");
  await a.goto(base + "/kabinet/panel");
  check("panel ochildi", await vis(a, ".kpis"));
  const total = parseInt(await a.textContent(".kpis b"), 10);
  check("statistika koʻrinadi", total >= 3, total + " ta");
  await shot(a, "15-nurse-panel");
  await a.click("#appeals summary").catch(() => {});
  const apf = await a.$("form.ap-f");
  check("panelda murojaat bor", !!apf);
  if (apf) {
    await a.selectOption("form.ap-f select[name=status]", "javob_berildi");
    await a.fill("form.ap-f textarea[name=answer]", "Rahmat, navbat tizimi boʻyicha poliklinika bilan gaplashdik.");
    await a.click("form.ap-f button[type=submit]"); await a.waitForTimeout(400);
  }
  await p.goto(base + "/kabinet/murojaatlar");
  check("fuqaro javobni koʻradi", await vis(p, "text=navbat tizimi boʻyicha"));
  await p.goto(base + "/kabinet/panel"); await p.waitForURL("**/kabinet");
  check("oddiy foydalanuvchiga panel yopiq", !(await p.$(".kpis")));

  console.log("7. Mobil koʻrinish va oflayn rejim");
  const m = await page({ width: 390, height: 844 });
  await m.goto(base + "/"); await shot(m, "16-home-mobile");
  await m.click("#menu-btn"); check("mobil menyu ochiladi", await vis(m, "#nav.open"));
  await m.route("**/api/**", r => r.abort());
  await m.goto(base + "/tekshiruv?alomat=isitma");
  await m.click("text=Boshqa odam uchun"); await m.click("text=1 yoshgacha"); await m.click("button[data-sex=m]");
  await m.click("[data-act=who-next]"); await m.click("[data-act=no-em]");
  await m.click("button.found[data-sym=isitma]"); await m.waitForSelector("#qt");
  for (let i = 0; i < 4; i++) await answer(m, "no");
  check("oflayn: chaqaloq savoli berildi", (await m.textContent("#qt")).includes("3 oylikdan kichik"));
  await answer(m, "yes");
  check("oflayn: chaqaloqda isitma -> shoshilinch", await vis(m, ".result-head.r4"));
  await shot(m, "17-result-mobile-offline");

  console.log("8. Qulaylik: WCAG 2.1 AA (axe-core)");
  const x = await page({ width: 390, height: 844 });
  const pages = [["bosh sahifa", "/"], ["kirish", "/kirish"], ["roʻyxatdan oʻtish", "/royxatdan-otish"], ["qoʻllanma", "/qollanma/bosh"], ["shifoxonalar", "/shifoxonalar"], ["maxfiylik", "/maxfiylik"], ["bemor huquqlari", "/bemor-huquqlari"], ["shifokorlar", "/shifokorlar"], ["hamkorlar", "/hamkorlar"], ["haqida", "/haqida"]];
  for (const [n, u] of pages) {
    await x.goto(base + u); await x.waitForTimeout(150);
    const r = await new AxeBuilder({ page: x }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    check(`axe: ${n}`, r.violations.length === 0, r.violations.map(v => `${v.id}: ${v.nodes[0]?.target}`).join(" | "));
  }
  await x.goto(base + "/tekshiruv"); await x.click("text=Oʻzim uchun"); await x.click("text=16–64 yosh"); await x.click("button[data-sex=f]");
  for (const [n, act] of [["tekshiruv: bemor", null], ["tekshiruv: favqulodda", "[data-act=who-next]"], ["tekshiruv: alomat", "[data-act=no-em]"], ["tekshiruv: savol", "button[data-sym=bosh]"], ["tekshiruv: savol (xato)", "#qf button[type=submit]"], ["tekshiruv: natija", "#a-yes"]]) {
    if (act === "#a-yes") { await x.check(act, { force: true }); await x.click("#qf button[type=submit]"); await x.waitForTimeout(150); }
    else if (act) { await x.click(act); await x.waitForTimeout(150); }
    const r = await new AxeBuilder({ page: x }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    check(`axe: ${n}`, r.violations.length === 0, r.violations.map(v => `${v.id}: ${v.nodes[0]?.target}`).join(" | "));
  }
  await p.goto(base + "/kabinet");
  for (const [n, u] of [["kabinet", "/kabinet"], ["oila", "/kabinet/oila"], ["dorilar", "/kabinet/dorilar"], ["murojaatlar", "/kabinet/murojaatlar"], ["sozlamalar", "/kabinet/sozlamalar"]]) {
    await p.goto(base + u); await p.waitForTimeout(200);
    const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    check(`axe: ${n}`, r.violations.length === 0, r.violations.map(v => `${v.id}: ${v.nodes[0]?.target}`).join(" | "));
  }

  for (const [n, setup] of [["kuchli kontrast", "[data-contrast=strong]"], ["rus tili", "[data-lang=ru]"], ["ingliz tili", "[data-lang=en]"]]) {
    await x.goto(base + "/"); if (setup.includes("contrast")) await x.click("#prefs summary"); await x.click(setup).catch(async () => { await x.click("#menu-btn"); await x.click(setup); }); await x.waitForTimeout(150);
    const r = await new AxeBuilder({ page: x }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    check(`axe: bosh sahifa (${n})`, r.violations.length === 0, r.violations.map(v => `${v.id}: ${v.nodes[0]?.target}`).join(" | "));
    if (n === "kuchli kontrast") { await x.click("#prefs summary").catch(() => {}); await x.click("[data-contrast=normal]").catch(() => {}); }
  }
  check("brauzerda JavaScript va server xatolari yoʻq", errors.length === 0, errors.slice(0, 4).join(" | "));
  await browser.close(); server.close(); db.close();
  console.log(failed ? `\n${failed} ta tekshiruv muvaffaqiyatsiz` : "\nBarcha E2E tekshiruvlar oʻtdi");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
