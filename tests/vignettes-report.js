// Vinyetkalar boʻyicha hisobot: npm run vignettes
const { report } = require("./vignettes-lib.js");
const r = report();
const pct = (a, b) => (100 * a / b).toFixed(1) + "%";
console.log(`ShifoYoʻl — klinik vinyetkalar hisoboti (${r.total} ta)\n`);
console.log(`Aniq daraja mosligi:            ${r.exact}/${r.total} (${pct(r.exact, r.total)})`);
console.log(`103 holatlarini aniqlash:       ${pct(r.emergencySensitivity, 1)}`);
console.log(`Past baholash (xavfli xato):    ${r.under.length}`);
console.log(`Ortiqcha baholash:              ${r.over.length}`);
console.log(`Erkin matndan alomatni topish:  ${r.parser.ok}/${r.parser.total} (${pct(r.parser.ok, r.parser.total)})`);
console.log(`Oʻrtacha savollar soni:         ${r.avgQuestions.toFixed(1)}\n`);
console.log("Toifa boʻyicha (Semigran 2015 dagi uch toifaga mos):");
for (const [k, c] of Object.entries(r.cats)) console.log(`  ${k.padEnd(12)} ${c.groupOk}/${c.n} toifa toʻgʻri, ${c.exact}/${c.n} aniq daraja`);
if (r.parser.misses.length) { console.log("\nMatndan topilmagan:"); r.parser.misses.forEach(m => console.log(`  #${m.v.id} «${m.v.text}» -> ${m.parsed.complaints.join(", ") || "hech narsa"} (kutilgan: ${m.v.c || "favqulodda"})`)); }
if (r.under.length) { console.log("\nPAST BAHOLANGAN:"); r.under.forEach(m => console.log(`  #${m.v.id} kutilgan ${m.v.expect}, natija ${m.level}`)); }
if (r.over.length) { console.log("\nOrtiqcha baholangan:"); r.over.forEach(m => console.log(`  #${m.v.id} kutilgan ${m.v.expect}, natija ${m.level}`)); }
