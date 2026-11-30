// Rus va ingliz tarjimalari bilim bazasi, hududlar, shifoxonalar va server xabarlarini toʻliq qamrab olishini tekshiradi.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");
const KB = require("../shared/kb.js");

function loadDict(lang) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(`public/i18n/${lang}.js`, "utf8"), ctx);
  const d = ctx.window["SY_I18N_" + lang.toUpperCase()];
  d.compiled = d.patterns.map(([re, to]) => [new RegExp("^" + re + "$"), to]);
  return d;
}
const norm = s => s.replace(/[ʻʼ'`‘’]/g, m => (m === "ʼ" || m === "’" ? "ʼ" : "ʻ"));
function translator(d, miss) {
  const t = s => {
    const m = String(s).match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    if (!core || !/[A-Za-zʻʼ]/.test(core)) return s;
    let out = d.strings[core] ?? d.strings[norm(core)];
    if (out === undefined) for (const [re, to] of d.compiled) { const mm = core.match(re); if (mm) { out = to.replace(/([$%])(\d)/g, (_, k, i) => (k === "$" ? t(mm[i]) : mm[i])); break; } }
    if (out === undefined) { miss.add(core); return s; }
    return m[1] + out + m[3];
  };
  return t;
}

function sources() {
  const g = {}; vm.runInNewContext(fs.readFileSync("shared/regions.js", "utf8"), { window: g, module: undefined, globalThis: g });
  const REG = g.SY_REGIONS || require("../shared/regions.js");
  const kb = [];
  for (const l of Object.values(KB.LEVELS)) kb.push(l.title, l.when, l.where, l.desc, ...l.now);
  KB.EMERGENCY.forEach(e => kb.push(e.text)); KB.AGE_GROUPS.forEach(a => kb.push(a.label)); KB.CHRONIC.forEach(c => kb.push(c.label));
  KB.COMPLAINTS.forEach(c => kb.push(c.name, c.spec, ...c.questions.map(q => q.text), ...(c.selfCare || []), ...(c.safety || [])));
  (REG.REGIONS || []).forEach(r => kb.push(r.name, ...r.districts));
  for (const f of ["server/lib.js", "server/routes/auth.js", "server/routes/account.js", "server/routes/public.js", "server/routes/admin.js", "server/routes/appeals.js", "server/app.js"]) {
    const src = fs.readFileSync(f, "utf8");
    for (const m of src.matchAll(/(?:bad|HttpError)\([^"]*"[a-z_]+",\s*("[^"]*")/g)) kb.push(m[1].slice(1, -1));
    for (const m of src.matchAll(/message: "([^"]+)"/g)) kb.push(m[1]);
  }
  JSON.parse(fs.readFileSync("data/clinics.json", "utf8")).items.forEach(c => kb.push(c.name, c.type, c.addr, c.hours));
  return [...new Set(kb.filter(Boolean).map(s => String(s).trim()))];
}

for (const lang of ["ru", "en"]) {
  test(`${lang}: bilim bazasi, hududlar, shifoxonalar va server xabarlari tarjima qilingan`, () => {
    const miss = new Set(), t = translator(loadDict(lang), miss);
    const src = sources();
    assert.ok(src.length > 300, "manba roʻyxati juda qisqa: " + src.length);
    src.forEach(t);
    assert.deepStrictEqual([...miss], []);
  });
  test(`${lang}: naqshlar dinamik qatorlarni toʻgʻri tarjima qiladi`, () => {
    const miss = new Set(), t = translator(loadDict(lang), miss);
    const r = t("3-savol, jami 6 tagacha");
    assert.match(r, lang === "ru" ? /Вопрос 3/ : /Question 3 of up to 6/);
    assert.ok(!/Bosh/.test(t("Bosh ogʻrigʻi · 4-daraja")));
    assert.ok(t("Salom, Admin").endsWith("Admin"), "ism tarjima qilinmasligi kerak");
    assert.ok(!/viloyati/.test(t("Qashqadaryo viloyati")));
    assert.deepStrictEqual([...miss], []);
  });
}
