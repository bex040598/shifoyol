const engine = require("../shared/engine.js");
const VIGNETTES = require("./vignettes.js");

/** Bemorni simulyatsiya qiladi: "yes" roʻyxatidagi savollarga Ha, qolganlariga Yoʻq. */
function runVignette(v) {
  const parsed = engine.parseText(v.text);
  if (v.emergencyText) return { v, parsed, level: parsed.emergency ? 5 : null, parsedOk: parsed.emergency, asked: 0 };
  const answers = {};
  let r, asked = 0;
  while (!(r = engine.evaluate({ profile: v.p, complaint: v.c, answers })).done) {
    if (r.error) throw new Error(`Vinyetka ${v.id}: ${r.error}`);
    answers[r.question.id] = v.yes.includes(r.question.id);
    asked++;
  }
  return { v, parsed, level: r.level, parsedOk: parsed.complaints.includes(v.c), asked };
}

function report() {
  const rows = VIGNETTES.map(runVignette);
  const group = l => (l >= 4 ? "shoshilinch" : l >= 2 ? "shifokor" : "uyda");
  const cats = {};
  for (const r of rows) {
    const g = group(r.v.expect);
    cats[g] = cats[g] || { n: 0, exact: 0, groupOk: 0 };
    cats[g].n++; if (r.level === r.v.expect) cats[g].exact++; if (r.level !== null && group(r.level) === g) cats[g].groupOk++;
  }
  const em = rows.filter(r => r.v.expect === 5);
  return {
    rows,
    total: rows.length,
    exact: rows.filter(r => r.level === r.v.expect).length,
    under: rows.filter(r => r.level === null || r.level < r.v.expect),
    over: rows.filter(r => r.level > r.v.expect),
    emergencySensitivity: em.filter(r => r.level === 5).length / em.length,
    parser: { ok: rows.filter(r => r.parsedOk).length, total: rows.length, misses: rows.filter(r => !r.parsedOk) },
    avgQuestions: rows.reduce((a, r) => a + r.asked, 0) / rows.length,
    cats
  };
}

module.exports = { VIGNETTES, runVignette, report };
