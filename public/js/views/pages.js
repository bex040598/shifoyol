// Tervisekassa uslubidagi axborot sahifalari: bemor huquqlari va murojaat, shifokorlar uchun, hamkorlar uchun.
import { $, esc, api, state, KB, REGIONS, icon, pageHero, docHead, submitting, applyScript, LEVEL_COLOR, navigate } from "../core.js";

const UPDATED = "28.11.2026";

export function rights(main) {
  const me = state.me;
  main.innerHTML = pageHero({ disc: "Bemor huquqlari va murojaat", tabs: [["#kirish", "Umumiy maʼlumot"], ["#huquqlar", "Bemor huquqlari"], ["#murojaat", "Murojaat kanallari"]] }) + `
<div class="wrap doc section" style="padding-top:0">
${docHead({ crumbs: [[null, "Fuqarolar uchun"]], title: "Bemor huquqlari va murojaat qilish tartibi", updated: UPDATED })}
<section id="kirish">
<p>Oʻzbekiston Respublikasi Konstitutsiyasining 48-moddasiga koʻra, <b>har kim sogʻligʻini saqlash va malakali tibbiy xizmatdan foydalanish huquqiga ega</b>. Fuqarolar tibbiy yordamning kafolatlangan hajmini qonunda belgilangan tartibda davlat hisobidan oladi.</p>
<p>Bemorning huquqlari «Fuqarolar sogʻligʻini saqlash toʻgʻrisida»gi Qonunda (29.08.1996, 265-I-son) batafsil belgilangan. Quyida ularning qisqa bayoni va huquqingiz buzilganda qayerga murojaat qilish mumkinligi keltirilgan.</p>
<div class="notice danger"><b>Hayot xavf ostida boʻlsa</b> — shikoyat yozishni kutmang, darhol <a href="tel:103">103</a> ga qoʻngʻiroq qiling.</div>
</section>
<section id="huquqlar">
<h2>Bemorning huquqlari (Qonunning 24-moddasi)</h2>
<p>Tibbiy yordam olayotganda bemor quyidagi huquqlarga ega:</p>
<ol class="rights">
<li>Tibbiyot va xizmat koʻrsatuvchi xodimlardan hurmat va xayrixohlik koʻrish.</li>
<li>Shifokorni va davolash-profilaktika muassasasini erkin tanlash.</li>
<li>Sanitariya-gigiyena talablariga mos sharoitda tekshiruvdan oʻtish, davolanish va parvarish olish.</li>
<li>Oʻz iltimosiga koʻra boshqa mutaxassislar bilan konsilium oʻtkazish va maslahat olish.</li>
<li>Murojaat qilgani, sogʻligʻi holati, tashxis va davolash jarayonidagi maʼlumotlarning sir saqlanishi.</li>
<li>Tibbiy aralashuvga oʻz ixtiyori bilan rozilik berish yoki uni rad etish.</li>
<li>Oʻz huquq va burchlari, sogʻligʻi holati haqida maʼlumot olish hamda bu maʼlumotni olishi mumkin boʻlgan shaxslarni tanlash.</li>
<li>Ixtiyoriy tibbiy sugʻurta doirasida tibbiy va boshqa xizmatlardan foydalanish.</li>
<li>Tibbiy yordam paytida sogʻligʻiga zarar yetkazilsa, zararning qonunda belgilangan tartibda qoplanishi.</li>
<li>Huquqini himoya qilish uchun advokat yoki boshqa qonuniy vakilni jalb qilish.</li>
</ol>
<h2>Maʼlumot olish huquqi (25-modda)</h2>
<p>Har bir fuqaro sogʻligʻi holati, tashxis, davolash usullari, ularning xavfi va natijalari haqida maʼlumot olish, shuningdek tibbiy hujjatlardan koʻchirma olish huquqiga ega. Tibbiy hujjatlardagi maʼlumotlar shifokorlik siri hisoblanadi.</p>
<p class="small">ShifoYoʻl ham shu tamoyilga amal qiladi: kabinetingizdagi barcha maʼlumotlarni yuklab olishingiz va hisobni oʻchirishingiz mumkin (<a href="/maxfiylik" data-link>maxfiylik siyosati</a>).</p>
</section>
<section id="murojaat">
<h2>Huquqingiz buzilsa: murojaat kanallari</h2>
<p>Qonunga koʻra, huquqlari buzilgan bemor yoki uning qonuniy vakili muassasa rahbariga, yuqori turuvchi organga yoki sudga shikoyat qilishi mumkin. Odatda quyidagi tartibda murojaat qilish tavsiya etiladi:</p>
<div class="channels">
<div class="channel"><b>1. Muassasa rahbari</b>Poliklinika yoki shifoxonaning bosh shifokoriga yozma yoki ogʻzaki murojaat. Koʻp masalalar shu bosqichda hal boʻladi.</div>
<div class="channel"><b>2. Hududiy boshqarma</b>Viloyat (Qoraqalpogʻistonda — Respublika vazirligi) sogʻliqni saqlash boshqarmasi.</div>
<div class="channel"><b>3. Sogʻliqni saqlash vazirligi</b><span class="big"><a href="tel:1003">1003</a></span><br>Ishonch telefoni, kecha-kunduz. Vazirlik: <a href="tel:+998712031519">+998 71 203-15-19</a>. Onlayn: <a href="https://gov.uz/oz/ssv/feedback" target="_blank" rel="noopener">gov.uz/ssv</a></div>
<div class="channel"><b>4. Sud</b>Sogʻliqqa yetkazilgan zarar qoplanishi yoki huquq buzilishi boʻyicha — sud orqali, advokat yoki qonuniy vakil bilan.</div>
</div>
<h2>ShifoYoʻl orqali murojaat</h2>
<p>Xizmat ishi, tavsiyadagi xato yoki tibbiy yordam sifati haqida shu yerda yozishingiz mumkin. Pilot davrida murojaatlar ShifoYoʻl jamoasi va hamkor poliklinika mas'ul xodimiga keladi. <b>Rasmiy shikoyat uchun</b> yuqoridagi davlat kanallaridan foydalaning.</p>
<form id="af" class="box" novalidate style="max-width:760px">
<p class="small"><span class="required">*</span> belgisi bilan belgilangan maydonlar majburiy.</p>
<label class="field"><span>Murojaat turi <span class="required">*</span></span><select name="kind" required><option value="">Tanlang</option><option value="shikoyat">Shikoyat</option><option value="taklif">Taklif</option><option value="savol">Savol</option><option value="xato">Tavsiyada xato (shifokorlar uchun)</option></select></label>
<div class="form-grid">
<label class="field"><span>Ismingiz <span class="required">*</span></span><input name="name" maxlength="80" required autocomplete="name" value="${esc(me?.name || "")}"></label>
<label class="field"><span>Telefon</span><input name="phone" type="tel" autocomplete="tel" placeholder="+998 90 123 45 67" value="${esc(me?.phone || "")}"></label>
<label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" maxlength="120"></label>
<label class="field"><span>Viloyat</span><select name="region"><option value="">Tanlanmagan</option>${REGIONS.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join("")}</select></label>
</div>
<label class="field"><span>Muassasa (ixtiyoriy)</span><input name="institution" maxlength="160" placeholder="Masalan: Qarshi shahar 1-son oilaviy poliklinikasi"></label>
<label class="field"><span>Murojaat matni <span class="required">*</span></span><textarea name="message" maxlength="3000" required></textarea><small>3000 belgigacha. Tibbiy tashxis yoki shaxsiy hujjat raqamlarini yozmang.</small></label>
<label class="check"><input type="checkbox" name="consent" required><span>Murojaatni koʻrib chiqish uchun shaxsiy maʼlumotlarim <a href="/maxfiylik" data-link>maxfiylik siyosatiga</a> muvofiq qayta ishlanishiga roziman. <span class="required">*</span></span></label>
<button class="btn btn-primary btn-lg" type="submit">Yuborish</button>
</form>
<div id="af-done" hidden></div>
<h2>Manbalar</h2>
<ul class="small"><li><a href="https://constitution.gov.uz/en/site/intro-view?id=14" target="_blank" rel="noopener">Oʻzbekiston Respublikasi Konstitutsiyasi — tibbiy yordam huquqi</a></li>
<li><a href="https://lex.uz/docs/-26013" target="_blank" rel="noopener">«Fuqarolar sogʻligʻini saqlash toʻgʻrisida»gi Qonun, 265-I (lex.uz)</a></li>
<li><a href="https://gov.uz/oz/ssv/pages/contacts" target="_blank" rel="noopener">Sogʻliqni saqlash vazirligi — barcha raqamlar</a></li></ul>
</section></div>`;
  const f = $("#af", main);
  f.addEventListener("submit", e => {
    e.preventDefault();
    submitting(f, async () => {
      if (!f.kind.value) throw new Error("Murojaat turini tanlang");
      if (!f.consent.checked) throw new Error("Shaxsiy maʼlumotlarni qayta ishlashga rozilik bering");
      const r = await api("appeals", { method: "POST", body: { kind: f.kind.value, name: f.name.value, phone: f.phone.value || null, email: f.email.value || null, region: f.region.value || null, institution: f.institution.value || null, message: f.message.value, consent: true } });
      f.hidden = true;
      const done = $("#af-done", main); done.hidden = false;
      done.innerHTML = `<div class="notice" role="status">${icon("check")} Murojaatingiz qabul qilindi. Raqami: <b data-keep>${esc(r.number)}</b>. ${state.me ? `Javobni <a href="/kabinet/murojaatlar" data-link>kabinetingizda</a> koʻrasiz.` : "Javob siz koʻrsatgan telefon yoki email orqali beriladi."}</div>`;
      applyScript(done);
    });
  });
}

export function doctors(main) {
  main.innerHTML = pageHero({ disc: "Shifokorlar uchun", tabs: [["#xulosa", "Bemor xulosasi"], ["#darajalar", "Yoʻnaltirish darajalari"], ["#asos", "Klinik asos"]] }) + `
<div class="wrap doc section" style="padding-top:0">
${docHead({ crumbs: [[null, "Shifokorlar uchun"]], title: "Bemor xulosasi va klinik asos", updated: UPDATED })}
<p class="lead">Bemor ShifoYoʻl tekshiruvidan keyin sizga qisqa xulosa koʻrsatadi. Bu tashxis emas — bemor qanday belgilarni tasdiqlagani va qaysi darajada yoʻnaltirilgani haqidagi tuzilgan maʼlumot.</p>
<section id="xulosa"><h2>Xulosada nima bor</h2>
<ul><li>Bemor profili: yosh guruhi, jinsi, homiladorlik, surunkali kasalliklar.</li><li>Asosiy shikoyat va bemorning oʻz soʻzlari.</li><li>Har bir savolga javob: <b>+</b> bor, <b>−</b> yoʻq, <b>?</b> nomaʼlum.</li><li>Tavsiya darajasi va uning sababi (qaysi javob qarorni belgilagan).</li></ul>
<p>Roʻyxatdan oʻtgan bemorlar xulosani <b>HL7 FHIR R5</b> formatida ham yuklab oladi: <code>Patient</code>, <code>QuestionnaireResponse</code> va <code>RiskAssessment</code> resurslari. Bu Raqamli sogʻliqni saqlash platformasi bilan bir xil standart.</p></section>
<section id="darajalar"><h2>Yoʻnaltirish darajalari</h2>
<table class="data"><thead><tr><th>Daraja</th><th>Muddat</th><th>Qayerga</th></tr></thead><tbody>${[5, 4, 3, 2, 1].map(l => `<tr><td><span class="dot" style="display:inline-block;background:${LEVEL_COLOR[l]};margin-inline-end:8px"></span>${l}</td><td>${esc(KB.LEVELS[l].when)}</td><td>${esc(KB.LEVELS[l].where)}</td></tr>`).join("")}</tbody></table>
<p class="small">Shkala Infermedica'ning 5 bosqichli triaj darajalariga, savollar tartibi NHS Pathways yondashuviga (alomat guruhi → farqlovchi savollar → yoʻnaltirish) mos.</p></section>
<section id="asos"><h2>Klinik xavfsizlik qoidalari</h2>
<ol><li>Avval ${KB.EMERGENCY.length} ta hayot uchun xavfli belgi soʻraladi; bittasi boʻlsa — 103.</li>
<li>Savollar eng xavflisidan boshlanadi; birinchi «Ha» javobi darajani belgilaydi.</li>
<li>Yuqori xavfli savolga «Bilmayman» — kamida «bugun shifokorga».</li>
<li>1 yoshgacha, 65+ yosh, homiladorlik va surunkali kasallik — daraja bittaga oshiriladi.</li>
<li>Til modeli (ulangan boʻlsa) faqat erkin matnni tasniflaydi va darajani pasaytira olmaydi.</li></ol>
<div class="notice warn">Bilim bazasi versiyasi: <b data-keep>${esc(KB.VERSION)}</b> — ${KB.COMPLAINTS.length} ta alomat, ${KB.COMPLAINTS.reduce((a, c) => a + c.questions.length, 0)} ta savol. Pilotdan oldin kamida ikki shifokor tasdigʻidan oʻtadi. Xato topsangiz, <a href="/bemor-huquqlari#murojaat" data-link>«Tavsiyada xato» turidagi murojaat</a> yuboring.</div>
<p><a class="btn btn-secondary" href="/qollanma" data-link>Barcha alomatlar va savollar</a> <a class="btn btn-secondary" href="/kabinet/panel" data-link>Hamshira paneli</a></p></section></div>`;
}

export function partners(main) {
  main.innerHTML = pageHero({ disc: "Hamkorlar uchun", tabs: [["#dmed", "DMED va FHIR"], ["#oneid", "OneID"], ["#api", "API"]] }) + `
<div class="wrap doc section" style="padding-top:0">
${docHead({ crumbs: [[null, "Hamkorlar uchun"]], title: "Davlat tizimlari bilan integratsiya", updated: UPDATED })}
<p class="lead">ShifoYoʻl DMED va boshqa davlat tizimlarining oʻrnini bosmaydi — ular uchun «oldingi eshik» boʻladi: bemorni toʻgʻri darajaga yoʻnaltiradi va tuzilgan xulosani standart formatda uzatadi.</p>
<section id="dmed"><h2>DMED va Raqamli sogʻliqni saqlash platformasi</h2>
<ul><li>Xulosa HL7 FHIR R5 formatida: <code>Patient</code>, <code>QuestionnaireResponse</code>, <code>RiskAssessment</code>.</li>
<li>Platformaga ulanish OAuth 2.0 + PKCE orqali rejalashtirilgan; integratsiya platforma operatori bilan kelishuvdan keyin yoqiladi.</li>
<li>Natija sahifasida bemorga DMED orqali qabulga yozilish havolasi beriladi.</li></ul></section>
<section id="oneid"><h2>OneID (id.egov.uz)</h2>
<p>Kirish OAuth 2.0 orqali: <code>response_type=one_code</code> → <code>grant_type=one_authorization_code</code> → <code>grant_type=one_access_token_identify</code>. ShifoYoʻl faqat ism, tugʻilgan sana va jinsni oladi; PINFL ochiq saqlanmaydi (HMAC-xesh). <code>client_id</code> va <code>client_secret</code> OneID operatori bilan shartnomadan keyin beriladi.</p></section>
<section id="api"><h2>Ochiq API</h2>
<table class="data"><thead><tr><th>Manzil</th><th>Vazifasi</th></tr></thead><tbody>
<tr><td data-keep><code>POST /api/parse</code></td><td>Erkin matndan alomatni aniqlash (lotin, kirill, rus)</td></tr>
<tr><td data-keep><code>POST /api/triage</code></td><td>Javoblar boʻyicha keyingi savol yoki yoʻnaltirish</td></tr>
<tr><td data-keep><code>GET /api/clinics</code></td><td>Muassasalar, joylashuv boʻyicha saralangan</td></tr>
<tr><td data-keep><code>GET /api/assessments/:id/fhir</code></td><td>Tekshiruv natijasi FHIR R5 formatida (avtorizatsiya bilan)</td></tr>
</tbody></table>
<p class="small">Hamkorlik boʻyicha <a href="/bemor-huquqlari#murojaat" data-link>murojaat shakli</a> orqali «Taklif» turida yozing.</p></section></div>`;
}
