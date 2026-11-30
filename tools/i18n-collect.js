// Tarjima qilinmagan matnlarni yigʻadi: sayt rus tilida ochiladi va lugʻatda yoʻq har bir matn window.__i18nMiss ga tushadi.
// Ishlatish: node tools/i18n-collect.js [ru|en] > /tmp/miss.json
const { chromium } = require("playwright");
const { load } = require("../server/config.js");
const { openDb } = require("../server/db.js");
const { createApp } = require("../server/app.js");
const KB = require("../shared/kb.js");
const REG = require("../shared/regions.js");
const fs = require("fs");
const LANG = process.argv[2] || "ru";
(async () => {
  const cfg = load({ NODE_ENV: "test", VAR_DIR: "/tmp/sy-i18n", DEMO_OTP: "1", ADMIN_PHONES: "+998900000001", RATE_LIMIT: "100000" });
  const db = openDb(":memory:");
  const server = createApp({ cfg, db, log: { info() {}, error() {} } }).listen(0);
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(l => { try { localStorage.setItem("sy_lang", JSON.stringify(l)); } catch (e) {} }, LANG);
  const p = await ctx.newPage();
  await p.route(/fonts\./, r => r.abort());
  const miss = new Set();
  const grab = async () => { (await p.evaluate(() => [...window.__i18nMiss])).forEach(x => miss.add(x)); };
  const go = async u => { await p.goto(base + u); await p.waitForLoadState("networkidle"); await p.waitForTimeout(300); await grab(); };
  for (const u of ["/", "/kirish", "/royxatdan-otish", "/parolni-tiklash", "/shifoxonalar", "/qollanma", "/haqida", "/maxfiylik", "/shartlar", "/bemor-huquqlari", "/shifokorlar", "/hamkorlar", "/yoq-sahifa", ...KB.COMPLAINTS.map(c => "/qollanma/" + c.id)]) await go(u);
  // Mehmon tekshiruvi
  await go("/tekshiruv");
  for (const sel of ["[data-for=men]", "[data-age=kattalar]", "[data-sex=f]"]) { await p.click(sel); await p.waitForSelector(sel + "[aria-pressed=true]"); }
  await grab();
  await p.click("[data-act=who-next]"); await grab(); await p.click("[data-act=no-em]"); await grab();
  await p.fill("#pick-text", "boshim"); await p.click("#pick-ask button[type=submit]"); await p.waitForTimeout(200); await grab();
  await p.fill("#pick-text", "salom"); await p.click("#pick-ask button[type=submit]"); await p.waitForTimeout(200); await grab();
  await p.click("button[data-sym=bosh]"); await p.waitForSelector("#qt"); await grab();
  await p.click("#qf button[type=submit]"); await grab(); await p.check("#a-yes", { force: true }); await p.click("#qf button[type=submit]"); await p.waitForSelector("#verdict"); await grab();
  await p.click("[data-fb='1']"); await grab();
  // Roʻyxatdan oʻtish va kabinet
  await go("/royxatdan-otish");
  await p.fill("#name", "Admin"); await p.fill("#phone", "900000001"); await p.fill("#password", "12345678");
  await p.check("#c-terms"); await p.check("#c-health"); await p.click("form#f button[type=submit]"); await p.waitForTimeout(300); await grab();
  await p.fill("#password", "Xavfsiz2026"); await p.click("form#f button[type=submit]"); await p.waitForSelector("#code"); await grab();
  await p.fill("#code", "000000"); await p.click("#otp-f button[type=submit]"); await p.waitForTimeout(300); await grab();
  await p.fill("#code", (await p.textContent(".notice b")).trim()); await p.click("#otp-f button[type=submit]"); await p.waitForURL("**/kabinet"); await p.waitForTimeout(300); await grab();
  await go("/kabinet/oila"); await p.click("[data-add]"); await p.waitForTimeout(200); await grab();
  await p.fill("#pf input[name=name]", "Bola"); await p.selectOption("#pf select[name=sex]", "f"); await p.selectOption("#pf select[name=region]", "qashqadaryo"); await grab();
  await p.click("#pf button[type=submit]"); await p.waitForTimeout(300); await grab();
  await go("/tekshiruv"); await p.click("[data-profile]"); await grab(); await p.click("[data-profile='']"); await grab();
  await p.click("[data-profile]"); await p.waitForTimeout(150); await grab();
  if (await p.$("[data-age=kattalar]")) await p.click("[data-age=kattalar]"); if (await p.$("[data-sex=m]")) await p.click("[data-sex=m]");
  await p.click("[data-act=who-next]"); await p.click("[data-act=no-em]"); await p.click("button[data-sym=yotal]"); await p.waitForSelector("#qt");
  while (await p.$("#qt")) { const t = await p.textContent("#qt"); await p.check("#a-no", { force: true }); await p.click("#qf button[type=submit]"); await p.waitForFunction(b => document.querySelector("#verdict") || document.querySelector("#qt")?.textContent !== b, t); }
  await p.waitForTimeout(300); await grab();
  for (const u of ["/kabinet", "/kabinet/tekshiruvlar", "/kabinet/dorilar", "/kabinet/sozlamalar", "/kabinet/murojaatlar", "/kabinet/panel"]) await go(u);
  const id = (await p.$eval("a[href^='/kabinet/tekshiruvlar/']", a => a.getAttribute("href")).catch(() => null)) || null;
  await go("/kabinet"); const href = await p.$eval("a[href^='/kabinet/tekshiruvlar/']", a => a.getAttribute("href")); await go(href);
  await go("/kabinet/dorilar"); await p.fill("#mf input[name=name]", "X"); await p.fill("#mf input[name=times]", "08:00"); await p.click("#mf button[type=submit]"); await p.waitForTimeout(300); await grab();
  await go("/bemor-huquqlari"); await p.selectOption("#af select[name=kind]", "savol"); await p.fill("#af textarea[name=message]", "Bu sinov murojaati, yigirma belgidan uzun."); await p.check("#af input[name=consent]"); await p.click("#af button[type=submit]"); await p.waitForTimeout(400); await grab();
  await go("/kabinet/murojaatlar"); await go("/kabinet/panel"); await p.click("#appeals summary").catch(() => {}); await grab();
  await go("/kabinet/sozlamalar"); await p.click("[data-act=delete]"); await p.waitForTimeout(200); await grab();
  // Bilim bazasi, hududlar va server xabarlari (sahifada koʻrinmasligi mumkin boʻlganlar)
  const kb = [];
  for (const l of Object.values(KB.LEVELS)) kb.push(l.title, l.when, l.where, l.desc, ...l.now);
  KB.EMERGENCY.forEach(e => kb.push(e.text)); KB.AGE_GROUPS.forEach(a => kb.push(a.label)); KB.CHRONIC.forEach(c => kb.push(c.label));
  KB.COMPLAINTS.forEach(c => kb.push(c.name, c.spec, ...c.questions.map(q => q.text), ...(c.selfCare || []), ...(c.safety || [])));
  REG.REGIONS.forEach(r => kb.push(r.name, ...r.districts));
  const srv = [];
  for (const f of ["server/lib.js", "server/routes/auth.js", "server/routes/account.js", "server/routes/public.js", "server/routes/admin.js", "server/routes/appeals.js", "server/app.js"]) {
    const src = fs.readFileSync(f, "utf8");
    for (const m of src.matchAll(/(?:bad|HttpError)\([^"]*"[a-z_]+",\s*(`[^`]*`|"[^"]*")/g)) srv.push(m[1].slice(1, -1));
    for (const m of src.matchAll(/message: "([^"]+)"/g)) srv.push(m[1]);
  }
  const clinics = JSON.parse(fs.readFileSync("data/clinics.json", "utf8")).items.flatMap(c => [c.name, c.type, c.addr, c.hours]);
  await browser.close(); server.close();
  const uniq = arr => [...new Set(arr.map(s => String(s).trim()).filter(s => s && /[A-Za-zʻʼ]/.test(s)))];
  console.log(JSON.stringify({ page: uniq([...miss]).sort(), kb: uniq(kb), server: uniq(srv), clinics: uniq(clinics) }, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
