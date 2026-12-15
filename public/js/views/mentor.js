// «Buriliş» bosqichi: shifokor-mentor bilan 15 ta odatiy shikoyatni koʻr-koʻrona solishtirish.
// Mentor avval oʻz xulosasini tanlaydi, sayt javobi faqat hammasi toʻldirilgandan keyin ochiladi.
// Sayt javobi shu sahifaning oʻzida, sayt bilan bir xil dvigatel (shared/engine.js) orqali hisoblanadi — internet shart emas.
import { esc, ENGINE, KB, LEVEL_COLOR, LEVEL_SHORT, toast } from "../core.js";

const A = (age, sex, extra) => Object.assign({ age, sex }, extra || {});
// yes: bemor «Ha» deb javob beradigan savollar (qolganlariga «Yoʻq»). complaint berilmasa — erkin matndan aniqlanadi.
export const CASES = [
  { n: 1, who: "Erkak, 52 yosh", text: "Ikki haftadan beri ovqatdan keyin toʻsh ostida achishish va ogʻriq boʻlyapti", p: A("kattalar", "m"), yes: [] },
  { n: 2, who: "Ayol, 28 yosh", text: "Siyganda achishyapti, isitma 38.5, titrayapman, belimning oʻng tomoni qattiq ogʻriyapti", p: A("kattalar", "f"), c: "siydik", yes: ["s1"] },
  { n: 3, who: "Bola, 3 yosh", text: "Kechadan beri isitma 38.3, lekin oʻynayapti, suv ichyapti, siyishi joyida", p: A("bola", "m"), c: "isitma", yes: [] },
  { n: 4, who: "Ayol, 70 yosh, qandli diabet", text: "Bugun 3 marta ich ketdi, suv ichyapti, qand odatdagidek, holi joyida", p: A("keksa", "f", { chronic: ["qand"] }), c: "ich", yes: [] },
  { n: 5, who: "Erkak, 24 yosh", text: "Kechadan beri qornimning oʻng pastki tomoni ogʻriyapti, koʻnglim aynayapti, yursam kuchayadi", p: A("kattalar", "m"), c: "qorin", yes: ["q4"] },
  { n: 6, who: "Erkak, 60 yosh", text: "20 daqiqadan beri koʻkragimni siqib ogʻriyapti, sovuq ter bosdi", p: A("kattalar", "m"), c: "kokrak", yes: ["k1", "k3", "k4"] },
  { n: 7, who: "Ayol, 35 yosh", text: "Boshimning bir tomoni zirqirab ogʻriyapti, koʻnglim aynayapti, yorugʻlikka qaray olmayapman; oldin ham shunday boʻlgan, isitma yoʻq", p: A("kattalar", "f"), yes: [] },
  { n: 8, who: "Oʻsmir, 12 yosh", text: "Ikki kundan beri tomogʻim ogʻriyapti, harorat 37.5, yutish mumkin", p: A("osmir", "f"), c: "tomoq", yes: [] },
  { n: 9, who: "Ayol, 40 yosh", text: "Qaynoq choy qoʻlimni kuydirdi, kaftdek joyda pufak chiqdi", p: A("kattalar", "f"), c: "jarohat", yes: ["j7"] },
  { n: 10, who: "Erkak, 72 yosh", text: "Dadamning chap qoʻli birdan kuchsizlanib qoldi, gapi chalkashyapti", p: A("keksa", "m"), yes: [] },
  { n: 11, who: "Chaqaloq, 9 oylik", text: "Ikki kundan beri yoʻtalyapti, burni bitgan, harorat 37.6, emyapti, nafasi tinch", p: A("chaqaloq", "m"), c: "yotal", yes: [] },
  { n: 12, who: "Erkak, 30 yosh", text: "Uch kundan beri belim ogʻriyapti, yuk koʻtargandim, oyoqlarim joyida", p: A("kattalar", "m"), c: "bel", yes: [] },
  { n: 13, who: "Ayol, 26 yosh, homilador (30 hafta)", text: "Boshim qattiq ogʻriyapti, koʻz oldim qorongʻilashyapti, yuz va qoʻllarim shishib ketdi", p: A("kattalar", "f", { pregnant: true }), c: "homila", yes: ["h3"] },
  { n: 14, who: "Ayol, 55 yosh, gipertoniya", text: "Bosimim 170/100, boshim ogʻirlashgan, boshqa shikoyat yoʻq", p: A("kattalar", "f", { chronic: ["bosim"] }), c: "aylanish", yes: [] },
  { n: 15, who: "Bola, 4 yosh", text: "Kecha bir necha marta qusdi, bugun ichi ketyapti, suvni ham qaytaryapti, juda sust, kam siyyapti", p: A("bola", "m"), c: "ich", yes: ["d3", "d4"] }
];

const LEVEL_TXT = { 1: "Uyda kuzatish", 2: "1–3 kunda oilaviy shifokor", 3: "Bugun (24 soat ichida)", 4: "1–2 soatda shoshilinch boʻlim", 5: "Darhol 103" };
const KEY = "sy-mentor-1512";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };

/** Bitta holatni sayt dvigateli orqali oʻtkazadi. */
export function siteAnswer(k) {
  const parsed = ENGINE.parseText(k.text);
  if (parsed.emergency) return { level: 5, via: "Matndan favqulodda belgi topildi", complaint: null };
  const complaint = k.c || parsed.complaints[0];
  const answers = {}; let r, guard = 0;
  while (!(r = ENGINE.evaluate({ profile: k.p, complaint, answers })).done && guard++ < 40) {
    if (r.error) return { level: null, via: "Alomat aniqlanmadi", complaint };
    answers[r.question.id] = k.yes.includes(r.question.id);
  }
  return { level: r.level, via: r.reasons.join("; "), complaint: r.complaint?.name || complaint };
}

export function summarize(d) {
  const rows = CASES.map(k => ({ k, s: siteAnswer(k), m: d.m?.[k.n] || null }));
  const done = rows.filter(r => r.m);
  const match = done.filter(r => r.m === r.s.level).length;
  const danger = done.filter(r => r.m >= 4 && r.s.level <= 2).length;
  const over = done.filter(r => r.s.level > r.m).length, under = done.filter(r => r.s.level < r.m).length;
  const verdict = done.length < 15 ? null : (match >= 12 && danger === 0 ? "TASDIQLANDI" : "RAD ETILDI");
  return { rows, done: done.length, match, danger, over, under, verdict };
}

const CHANGES_DEFAULT = [
  "«Isitma yoʻq» kabi inkor qilingan alomat endi shikoyat deb olinmaydi",
  "Insult belgilari («qoʻli kuchsizlandi», «gapi chalkash») matndan oʻzi 103 ga yoʻnaltiradi",
  "Bosh ogʻrigʻidagi savol aniqlashtirildi: yorugʻlikdan bezovtalik faqat harorat bilan birga 103",
  "Xavfli savolga «bilmayman»dan keyin yengil «Ha» darajani «bugun»dan pastga tushirmaydi",
  "«Toʻsh ostida», «jigʻildon» kabi soʻzlar tanildi"
].join("\n");

export function mentor(main) {
  const d = load(); d.m = d.m || {}; d.changes = d.changes ?? CHANGES_DEFAULT;
  const draw = () => {
    const S = summarize(d), open = S.done === 15 || d.reveal;
    main.innerHTML = `
<div class="wrap section mentor-page">
<div class="no-print">
<h1>Mentor tekshiruvi — «Buriliş»</h1>
<p><b>Gipoteza:</b> sayt tashxis qoʻymasdan, shifokor beradigan «qayerga va qanchalik tez» maslahatini beradi.<br>
<b>Tasdiqlanadi, agar:</b> 15 tadan kamida 12 tasi mos kelsa va shoshilinch holatda birorta «kutsa boʻladi» javobi boʻlmasa.</p>
<div class="notice"><b>Shifokor-mentor uchun:</b> har bir bemorga oʻzingiz qanday maslahat berardingiz — shuni tanlang. Sayt javobi 15 tasi ham toʻldirilgandan keyin ochiladi. Bemorlarning ismi va telefoni yoʻq.</div>
<table class="mt-table"><thead><tr><th>№</th><th>Bemor va uning soʻzlari</th><th>Mentor xulosasi</th>${open ? "<th>Sayt</th><th>Mos?</th>" : ""}</tr></thead><tbody>
${S.rows.map(({ k, s, m }) => `<tr${open && m && m >= 4 && s.level <= 2 ? ' class="mt-danger"' : ""}>
<td>${k.n}</td><td><b>${esc(k.who)}</b><br>${esc(k.text)}</td>
<td><select data-n="${k.n}" aria-label="Holat ${k.n} uchun mentor xulosasi"><option value="">— tanlang —</option>${[1, 2, 3, 4, 5].map(l => `<option value="${l}"${m === l ? " selected" : ""}>${l} — ${LEVEL_TXT[l]}</option>`).join("")}</select></td>
${open ? `<td><span class="mt-lvl" style="background:${LEVEL_COLOR[s.level]}">${s.level}</span> ${esc(LEVEL_SHORT[s.level])}<div class="tiny muted">${esc(s.via)}</div></td><td>${m ? (m === s.level ? "✔ Ha" : (m >= 4 && s.level <= 2 ? "⚠ XAVFLI" : "✖ Yoʻq")) : ""}</td>` : ""}
</tr>`).join("")}
</tbody></table>
<p>Toʻldirildi: <b>${S.done} / 15</b>${!open ? ` · <button class="btn ghost" data-act="reveal">Sayt javoblarini hozir koʻrsatish</button>` : ""} · <button class="btn ghost" data-act="csv">CSV yuklab olish</button> · <button class="btn ghost" data-act="reset">Tozalash</button></p>
<label for="mt-changes"><b>Nima oʻzgardi</b> (slaydga chiqadi, tahrirlash mumkin)</label>
<textarea id="mt-changes" rows="6" style="width:100%">${esc(d.changes)}</textarea>
<p><button class="btn" data-act="print"${S.done < 15 ? " disabled" : ""}>«Buriliş» slaydini PDF qilish</button> <span class="tiny muted">Chop etish oynasida «PDF sifatida saqlash»ni tanlang.</span></p>
</div>
${S.done === 15 ? slide(S, d.changes) : ""}
</div>`;
  };
  main.addEventListener("change", e => {
    const sel = e.target.closest("select[data-n]");
    if (!sel) return;
    const v = Number(sel.value); if (v) d.m[sel.dataset.n] = v; else delete d.m[sel.dataset.n];
    save(d); draw();
  });
  main.addEventListener("input", e => { if (e.target.id === "mt-changes") { d.changes = e.target.value; save(d); } });
  main.addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const act = b.dataset.act;
    if (act === "reveal") { if (confirm("Mentor sayt javobini koʻrgach, xulosasini oʻzgartirmasligi kerak. Davom etilsinmi?")) { d.reveal = true; save(d); draw(); } }
    if (act === "reset") { if (confirm("Barcha javoblar oʻchirilsinmi?")) { save({}); Object.keys(d).forEach(x => delete d[x]); d.m = {}; d.changes = CHANGES_DEFAULT; draw(); } }
    if (act === "print") { draw(); setTimeout(() => window.print(), 50); }
    if (act === "csv") {
      const S = summarize(d);
      const lines = [["No", "Bemor", "Shikoyat", "Mentor", "Sayt", "Mos"].join(";"), ...S.rows.map(({ k, s, m }) => [k.n, k.who, k.text, m || "", s.level, m ? (m === s.level ? "Ha" : "Yoq") : ""].map(x => `"${String(x).replace(/"/g, '""')}"`).join(";"))];
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
      a.download = "shifoyol-mentor-tekshiruvi.csv"; a.click(); toast("CSV yuklandi");
    }
  });
  draw();
}

function slide(S, changes) {
  const items = String(changes || "").split("\n").map(s => s.trim()).filter(Boolean).slice(0, 6);
  return `<section class="buri-slide" aria-label="Buriliş slaydi">
<header><span>T036 · ATMU Hakaton · ShifoYoʻl</span><span>Buriliş</span></header>
<h2>Gipoteza ${S.verdict === "TASDIQLANDI" ? "tasdiqlandi" : "rad etildi"}</h2>
<div class="buri-grid">
<div><h3>Gipoteza</h3><p>Sayt tashxis qoʻymasdan, shifokor beradigan «qayerga va qanchalik tez» maslahatini beradi.</p>
<h3>Qanday tekshirildi</h3><p>15 ta odatiy shikoyat. Shifokor-mentor sayt javobini koʻrmasdan oʻz xulosasini berdi, soʻng sayt javobi bilan solishtirildi (5 daraja: uyda → 103). Mezon: ≥12/15 mos va 0 ta xavfli kechikish.</p></div>
<div class="buri-nums">
<div><b>${S.match}/15</b><span>aniq mos</span></div>
<div><b>${S.danger}</b><span>shoshilinchda «kutsa boʻladi»</span></div>
<div><b>${S.over}</b><span>sayt ortiqcha baholadi</span></div>
<div><b>${S.under}</b><span>sayt past baholadi</span></div>
</div>
<div><h3>Nima oʻzgardi</h3><ul>${items.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>
</div>
<footer>Zakovat Hackaton · Respublika bosqichi · 15.12.2026 · Maʼlumotlar haqiqiy, bemor ismi va telefoni yoʻq</footer>
</section>`;
}
