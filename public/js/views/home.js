// Bosh sahifa, loyiha haqida, qoʻllanma, shifoxonalar, huquqiy sahifalar.
import { $, esc, icon, KB, navigate, api, state, store, toast, tr, LEVEL_COLOR, pageHero, docHead } from "../core.js";
const UPDATED = "28.11.2026";

const QUICK = [["isitma", "Isitma"], ["bosh", "Bosh ogʻrigʻi"], ["qorin", "Qorin ogʻrigʻi"], ["yotal", "Yoʻtal, shamollash"], ["kokrak", "Koʻkrak ogʻrigʻi"], ["jarohat", "Jarohat"]];

export function home(main) {
  const qIcon = { isitma: "alert", bosh: "user", qorin: "check", yotal: "mic", kokrak: "check", jarohat: "shield", nafas: "chart", ich: "pill", tomoq: "mic", teri: "doc", aylanish: "clock", siydik: "doc", bel: "user", homila: "family" };
  main.innerHTML = `<div class="wrap dash">
<section class="hero-card" aria-labelledby="h-hero">
  <div class="chip-row"><span>1–2 daqiqa</span><span>Roʻyxatdan oʻtmasdan</span><span>Internetsiz ham ishlaydi</span></div>
  <h1 id="h-hero">Qayerga va qanchalik tez borish kerakligini bilib oling</h1>
  <p class="lead">Bir necha savolga javob bering. ShifoYoʻl sizga yoki oila aʼzongizga qaysi yordam kerakligini aytadi: uyda parvarish, oilaviy shifokor, shoshilinch qabulxona yoki 103.</p>
  <form class="ask" id="ask">
    <label for="ask-text">Nima bezovta qilyapti? <span style="font-weight:400;opacity:.8">(ixtiyoriy)</span></label>
    <span class="hint">Oʻz soʻzingiz bilan yozing. Masalan: kechadan beri boshim ogʻriyapti, isitmam 38</span>
    <div class="ask-row"><textarea id="ask-text" maxlength="1000" rows="1"></textarea><button class="btn btn-start btn-lg" type="submit">Boshlash ${icon("arrow")}</button></div>
  </form>
</section>
<div class="dash-row">
  <div class="stat"><span class="k"><span class="ic">${icon("steth")}</span>Bilim bazasi</span><span class="v">14</span><span class="d">alomat, 103 ta farqlovchi savol</span></div>
  <div class="stat red"><span class="k"><span class="ic">${icon("alert")}</span>Xavfli belgilar</span><span class="v">11</span><span class="d">birinchi navbatda tekshiriladi</span></div>
  <div class="stat"><span class="k"><span class="ic">${icon("chart")}</span>Yoʻnaltirish</span><span class="v">5</span><span class="d">daraja: uyda → hozir 103</span></div>
  <div class="stat"><span class="k"><span class="ic">${icon("globe")}</span>Tillar</span><span class="v">4</span><span class="d">oʻzbek (lotin, kirill), rus, ingliz</span></div>
</div>
<div class="grid2">
  <section class="surface" aria-labelledby="h-quick">
    <div class="card-h"><h2 id="h-quick">Tez tanlash</h2><a href="/qollanma" data-link class="small">Barcha alomatlar →</a></div>
    <div class="qgrid">${KB.COMPLAINTS.slice(0, 8).map(c => `<a class="qitem" href="/tekshiruv?alomat=${c.id}" data-link><span class="ic">${icon(qIcon[c.id] || "check")}</span>${esc(c.name)}</a>`).join("")}</div>
  </section>
  <section class="emergency-box" aria-labelledby="h-em">
    <h2 id="h-em">Hayot xavf ostida boʻlsa, kutmang</h2>
    <p>Nafas qiyin boʻlsa, koʻkrakda kuchli ogʻriq, hushdan ketish, yuz qiyshayishi yoki toʻxtamaydigan qon ketish boʻlsa — hozir qoʻngʻiroq qiling.</p>
    <a class="btn" href="tel:103">${icon("phone")} 103 ga qoʻngʻiroq qilish</a>
  </section>
</div>
<div class="grid2">
  <section class="surface" aria-labelledby="h-lv">
    <div class="card-h"><h2 id="h-lv">Natija qanday boʻladi</h2><span class="status ok">${icon("shield")} Tashxis qoʻyilmaydi</span></div>
    <ul class="levels">${[5, 4, 3, 2, 1].map(l => `<li><i style="background:${LEVEL_COLOR[l]}"></i><b>${esc(KB.LEVELS[l].when)}</b><span>${esc(KB.LEVELS[l].title)}</span></li>`).join("")}</ul>
  </section>
  <section class="surface" aria-labelledby="h-svc">
    <div class="card-h"><h2 id="h-svc">Boshqa xizmatlar</h2></div>
    <div class="svc" style="grid-template-columns:1fr">
      <a href="/shifoxonalar" data-link><span class="ic">${icon("hospital")}</span><span><b>Yaqin shifoxonalar</b><span>Oilaviy poliklinika va qabulxonalar</span></span></a>
      <a href="/kabinet/oila" data-link><span class="ic">${icon("family")}</span><span><b>Oila aʼzolari profillari</b><span>Bola va keksa ota-onangiz uchun</span></span></a>
      <a href="/kabinet/dorilar" data-link><span class="ic">${icon("pill")}</span><span><b>Dori eslatmalari</b><span>Shifokor buyurgan dorilar uchun</span></span></a>
      <a href="/bemor-huquqlari" data-link><span class="ic">${icon("scale")}</span><span><b>Bemor huquqlari va murojaat</b><span>Shikoyat, taklif yoki savol yuborish</span></span></a>
    </div>
  </section>
</div>
<section class="surface" aria-labelledby="h-faq">
  <div class="card-h"><h2 id="h-faq">Koʻp soʻraladigan savollar</h2></div>
  ${[["ShifoYoʻl tashxis qoʻyadimi?", "Yoʻq. U faqat qayerga va qanchalik tez borish kerakligini koʻrsatadi. Tashxisni shifokor qoʻyadi."],
     ["Roʻyxatdan oʻtish shartmi?", "Yoʻq. Tekshiruvni darhol boshlashingiz mumkin. Roʻyxatdan oʻtsangiz, oila aʼzolari profillari, tarix va dori eslatmalari saqlanadi."],
     ["Qanday kiraman?", "OneID (id.egov.uz) orqali yoki telefon raqamingiz va parol bilan. Telefon raqami SMS kod bilan tasdiqlanadi."],
     ["Maʼlumotlarim kimga koʻrinadi?", "Faqat sizga. Hamshira panelida faqat anonim, umumlashtirilgan raqamlar koʻrinadi va faqat siz rozilik bergan boʻlsangiz."],
     ["Internet sust boʻlsa ishlaydimi?", "Ha. Tekshiruv telefoningizda hisoblanadi, sayt bir marta ochilgandan keyin internetsiz ham ishlaydi."],
     ["DMED'dan farqi nima?", "DMED — qabulga yozilish, elektron karta va retseptlar tizimi. ShifoYoʻl undan oldingi qadam: qaysi shifokorga va qanchalik tez borishni aniqlaydi, natijada DMED havolasini beradi."]]
    .map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
</section>
</div>`;
  $("#ask", main).addEventListener("submit", e => {
    e.preventDefault();
    const t = $("#ask-text", main).value.trim();
    store.set("sy_note", t || undefined, sessionStorage);
    navigate("/tekshiruv");
  });
}

export function about(main) {
  main.innerHTML = pageHero({ disc: "Loyiha haqida", tabs: [["#muammo", "Muammo"], ["#tajriba", "Xalqaro tajriba"], ["#xavfsizlik", "Xavfsizlik"]] }) + `<div class="wrap doc section article" style="padding-top:0">
${docHead({ title: "Loyiha haqida", updated: UPDATED })}
<p class="lead">ShifoYoʻl — Zakovat Hackaton (“Sogʻliq va farovonlik” yoʻnalishi) uchun yaratilgan tibbiy yoʻnaltirish xizmati.</p>
<h2 id="muammo">Qaysi muammoni hal qiladi</h2>
<p>Qishloqda yashovchi odam qaysi alomat bilan qaysi shifokorga borishni va xavfli belgini oddiy holatdan qanday ajratishni har doim ham bilmaydi. Natijada yo kasallik kechiktiriladi, yo odam keraksiz ravishda viloyat markaziga boradi.</p>
<h2 id="tajriba">Xalqaro tajriba</h2>
<p>Yondashuv Yevropaning milliy sogʻliq xizmatlari (Estoniya Sogʻliq sugʻurtasi jamgʻarmasi — Tervisekassa, Norvegiya — Helsenorge, Shvetsiya — 1177), Angliyaning NHS 111 online xizmati, Ada Health va Infermedica'ning 5 darajali triaj shkalasi tajribasiga asoslangan. Tekshiruv birinchi navbatda hayot uchun xavfli belgilarni soʻraydi, savollar eng xavflisidan boshlanadi.</p>
<h2 id="xavfsizlik">Klinik xavfsizlik</h2>
<ul><li>Qaror qoidalar asosida qabul qilinadi; til modeli (agar ulangan boʻlsa) faqat erkin matnni tushunishga yordam beradi va xavf darajasini pasaytira olmaydi.</li>
<li>Xavfli savolga «Bilmayman» deb javob berilsa, natija kamida «bugun shifokorga».</li>
<li>65 yoshdan katta, 1 yoshgacha, homilador va surunkali kasalligi bor bemorlarda daraja oshiriladi.</li>
<li>Bilim bazasi versiyalanadi: ${esc(KB.VERSION)}. Pilotdan oldin kamida ikki shifokor tasdigʻidan oʻtadi.</li></ul>
<h2>Texnologiya</h2>
<p>Node.js, Express, SQLite; sogʻliq maʼlumotlari AES-256-GCM bilan shifrlanadi; parollar scrypt bilan xeshlanadi; kirish OneID (OAuth 2.0) yoki SMS bilan tasdiqlangan telefon orqali; eksport HL7 FHIR R5 formatida.</p>
</div>`;
}

export function guideIndex(main) {
  main.innerHTML = pageHero({ disc: "Alomatlar qoʻllanmasi" }) + `<div class="wrap doc section" style="padding-top:0">${docHead({ crumbs: [[null, "Fuqarolar uchun"]], title: "Alomatlar qoʻllanmasi", updated: UPDATED })}<p class="lead">Har bir alomat boʻyicha: qachon darhol 103 ga qoʻngʻiroq qilish, qachon shifokorga borish va uyda nima qilish mumkin.</p>
<div class="tiles">${KB.COMPLAINTS.filter(c => !c.only).map(c => `<a class="tile" href="/qollanma/${c.id}" data-link>${icon("book")}<b>${esc(c.name)}</b><span>${esc(c.spec)}</span></a>`).join("")}</div></div>`;
}

export function guideItem(main, id) {
  const c = KB.COMPLAINTS.find(x => x.id === id);
  if (!c) { main.innerHTML = `<div class="wrap section"><h1>Topilmadi</h1></div>`; return; }
  const by = l => c.questions.filter(q => q.level === l).map(q => q.text.replace(/\?$/, "").replace(/(mi|mɪ)$/, ""));
  const list = arr => `<ul>${arr.map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
  main.innerHTML = pageHero({ disc: c.name, tabs: [["/qollanma", "Barcha alomatlar"], ["/tekshiruv?alomat=" + c.id, "Tekshiruvdan oʻtish"]] }) + `<div class="wrap doc section article" style="padding-top:0">
${docHead({ crumbs: [[null, "Fuqarolar uchun"], ["/qollanma", "Alomatlar qoʻllanmasi"]], title: c.name, updated: UPDATED })}
<p class="lead">Kimga murojaat qilinadi: ${esc(c.spec)}.</p>
<div class="notice">Bu umumiy maʼlumot. Oʻzingizga mos tavsiya olish uchun <a href="/tekshiruv?alomat=${c.id}" data-link>tekshiruvdan oʻting</a>.</div>
${by(5).length ? `<div class="safety"><h3>Darhol 103 ga qoʻngʻiroq qiling, agar savolga javob «ha» boʻlsa:</h3>${list(c.questions.filter(q => q.level === 5).map(q => q.text))}</div>` : ""}
${by(4).length ? `<h2>1–2 soat ichida shoshilinch yordam kerak</h2>${list(c.questions.filter(q => q.level === 4).map(q => q.text))}` : ""}
${by(3).length ? `<h2>Bugun shifokorga murojaat qiling</h2>${list(c.questions.filter(q => q.level === 3).map(q => q.text))}` : ""}
${by(2).length ? `<h2>Yaqin kunlarda oilaviy shifokorga</h2>${list(c.questions.filter(q => q.level === 2).map(q => q.text))}` : ""}
${c.selfCare?.length ? `<h2>Uyda nima qilish mumkin</h2>${list(c.selfCare)}` : ""}
<p class="tiny muted">Bilim bazasi versiyasi ${esc(KB.VERSION)}. Klinik mazmun pilotdan oldin shifokorlar tomonidan tasdiqlanadi.</p>
<a class="btn btn-start btn-lg" href="/tekshiruv?alomat=${c.id}" data-link>Shu alomat boʻyicha tekshiruv ${icon("arrow")}</a></div>`;
}

function dist(a, b) { const R = 6371, r = d => d * Math.PI / 180, x = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
export async function clinics(main) {
  const draw = async pos => {
    let data;
    try { data = await api("clinics" + (pos ? `?lat=${pos.lat}&lng=${pos.lng}` : "")); }
    catch (e) { data = await (await fetch("/data/clinics.json")).json(); data.items = data.items.map(c => ({ ...c, distanceKm: pos ? Math.round(dist(pos, c) * 10) / 10 : null })); if (pos) data.items.sort((a, b) => a.distanceKm - b.distanceKm); }
    main.innerHTML = pageHero({ disc: "Shifoxonalar" }) + `<div class="wrap doc section" style="padding-top:0">${docHead({ crumbs: [[null, "Fuqarolar uchun"]], title: "Tibbiyot muassasalari", updated: UPDATED })}
<p class="lead">Avval oilaviy poliklinikangizga murojaat qiling. Hayot xavf ostida boʻlsa — <a href="tel:103">103</a>.</p>
<div class="actions"><button class="btn btn-primary" id="loc">${icon("pin")} ${pos ? "Joylashuvni yangilash" : "Mening joylashuvim boʻyicha saralash"}</button><a class="btn btn-secondary" href="https://www.google.com/maps/search/poliklinika" target="_blank" rel="noopener">Xaritada qidirish</a></div>
${data.sample ? `<div class="notice warn" style="margin-top:18px">Namuna roʻyxat: pilot boshlanishidan oldin tuman sogʻliqni saqlash boʻlimidan olingan haqiqiy manzil va ish vaqtlari bilan almashtiriladi.</div>` : ""}
<ul class="list box">${data.items.map(c => `<li class="row-item">${icon("pin")}<div class="grow"><b>${esc(c.name)}</b><small>${esc(c.type)} · ${esc(c.addr)} · ${esc(c.hours)}</small></div>${c.distanceKm != null ? `<span class="badge-demo" style="background:var(--band);color:var(--brand)">${c.distanceKm} km</span>` : ""}<a class="btn btn-secondary btn-sm" href="https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}" target="_blank" rel="noopener">Yoʻl</a></li>`).join("")}</ul></div>`;
    $("#loc", main).addEventListener("click", () => {
      if (!navigator.geolocation) return toast("Joylashuvni aniqlab boʻlmaydi");
      navigator.geolocation.getCurrentPosition(p => draw({ lat: p.coords.latitude, lng: p.coords.longitude }), () => toast("Joylashuvga ruxsat berilmadi"), { timeout: 8000 });
    });
    window.__applyScript?.(main);
  };
  await draw(null);
}

export function privacy(main) {
  main.innerHTML = pageHero({ disc: "Maxfiylik siyosati" }) + `<div class="wrap doc section article" style="padding-top:0">${docHead({ title: "Maxfiylik siyosati", updated: UPDATED })}
<h2>Qanday maʼlumotlar yigʻiladi</h2><ul><li>Hisob: telefon raqami yoki OneID identifikatori (qaytarib boʻlmaydigan kalitli xesh koʻrinishida), ism, parol xeshi.</li><li>Profillar: ism, tugʻilgan sana, jins, hudud, surunkali kasalliklar, allergiya va dorilar — <b>shifrlangan holda</b>.</li><li>Tekshiruvlar: javoblar, natija va xulosa — <b>shifrlangan holda</b>.</li><li>Anonim statistika (faqat roziligingiz bilan): alomat turi, daraja, yosh guruhi, tuman. Ism, telefon va IP manzil saqlanmaydi.</li></ul>
<h2>Maʼlumotlar nima uchun ishlatiladi</h2><p>Faqat sizga yoʻnaltirish berish, tarixingizni koʻrsatish va eslatmalar uchun. Reklama yoki uchinchi shaxslarga berish uchun ishlatilmaydi.</p>
<h2>Sizning huquqlaringiz</h2><p>«Shaxsga doir maʼlumotlar toʻgʻrisida»gi Qonun (OʻRQ-547) asosida siz: maʼlumotlaringizni yuklab olishingiz (JSON va HL7 FHIR), tuzatishingiz, statistikaga rozilikni qaytarib olishingiz va hisobingizni butunlay oʻchirishingiz mumkin. Bularning barchasi «Kabinet → Sozlamalar» boʻlimida.</p>
<h2>Himoya choralari</h2><ul><li>Sogʻliq maʼlumotlari AES-256-GCM bilan shifrlanadi.</li><li>Parollar scrypt bilan xeshlanadi; 5 ta notoʻgʻri urinishdan keyin kirish 15 daqiqaga bloklanadi.</li><li>Sessiya cookie fayli faqat HTTPS orqali, JavaScript'ga koʻrinmaydigan holda saqlanadi.</li><li>Barcha muhim harakatlar (kirish, eksport, oʻchirish) audit jurnaliga yoziladi.</li></ul></div>`;
}

export function terms(main) {
  main.innerHTML = pageHero({ disc: "Foydalanish shartlari" }) + `<div class="wrap doc section article" style="padding-top:0">${docHead({ title: "Foydalanish shartlari", updated: UPDATED })}
<div class="notice danger"><b>Bu tashxis emas.</b> ShifoYoʻl tibbiy maslahat yoki shifokor koʻrigi oʻrnini bosmaydi. Hayot xavf ostida boʻlsa, ilovani kutmasdan 103 ga qoʻngʻiroq qiling.</div>
<h2>Xizmat nima qiladi</h2><p>Siz kiritgan javoblar asosida qayerga va qanchalik tez murojaat qilishni tavsiya qiladi. Natija sizning javoblaringizga bogʻliq; javoblar toʻliq va toʻgʻri boʻlishi kerak.</p>
<h2>Cheklovlar</h2><ul><li>Xizmat sinov (MVP) bosqichida. Klinik mazmun shifokorlar tomonidan tasdiqlanmoqda.</li><li>Dori dozalari va davolash buyurilmaydi.</li><li>Shifoxonalar roʻyxati namuna boʻlishi mumkin — har doim qoʻngʻiroq qilib aniqlang.</li></ul>
<h2>Foydalanuvchi majburiyatlari</h2><p>Boshqa odam uchun tekshiruv oʻtkazganda uning roziligini oling. Hisob maʼlumotlaringizni hech kimga bermang.</p></div>`;
}

export function notFound(main) {
  main.innerHTML = `<div class="wrap"><h1>Sahifa topilmadi</h1><p>Manzil notoʻgʻri yoki sahifa koʻchirilgan.</p><p>Manzilni yozgan boʻlsangiz, toʻgʻriligini tekshiring.</p><p><a href="/" data-link>Bosh sahifaga qaytish</a></p></div>`;
}
