// Alomat tekshiruvi: Bemor -> Xavfli belgilar -> Alomat -> Savollar -> Natija.
import { $, $$, esc, api, state, store, KB, ENGINE, REGIONS, icon, applyScript, toast, tr, script, T, LEVEL_COLOR, ageLabel, initials, RELATION_LABEL, navigate } from "../core.js";

const STEPS = ["Bemor", "Xavfli belgilar", "Alomat", "Savollar", "Natija"];
const STEP_OF = { who: 0, emerg: 1, pick: 2, q: 3, res: 4 };

function fresh() {
  return { screen: "who", stack: [], note: store.get("sy_note", "", sessionStorage) || "", parsed: null, profileId: null,
    guest: { forWhom: null, age: null, sex: null, pregnant: false, chronic: [], region: "", district: "" },
    emergency: [], complaint: null, region: "all", answers: {}, order: [], q: null, result: null, saved: null, fb: null };
}

export async function check(main) {
  let st = fresh();
  store.set("sy_note", undefined, sessionStorage);
  const preset = new URLSearchParams(location.search).get("alomat");
  if (preset && KB.COMPLAINTS.some(c => c.id === preset)) st.preset = preset;
  if (st.note) parse(st.note).then(p => { st.parsed = p; if (p.emergency) emergencyFromText(); });
  const me = state.me;
  if (me && me.profiles.length === 1) st.profileId = me.profiles[0].id;

  function engineProfile() {
    if (st.profileId && me) {
      const p = me.profiles.find(x => x.id === st.profileId);
      const age = st.guest.age || p.ageGroup || "kattalar";
      const sex = p.sex || st.guest.sex;
      return { age, sex, pregnant: Boolean(p.health?.pregnant) && sex === "f" && (age === "osmir" || age === "kattalar"), chronic: p.health?.chronic || [] };
    }
    const g = st.guest; return { age: g.age, sex: g.sex, pregnant: g.pregnant, chronic: g.chronic };
  }
  const selectedProfile = () => me?.profiles.find(x => x.id === st.profileId);
  const whoReady = () => {
    if (st.profileId) { const p = selectedProfile(); return Boolean((p.ageGroup || st.guest.age) && (p.sex || st.guest.sex)); }
    return Boolean(st.guest.forWhom && st.guest.age && st.guest.sex);
  };

  async function parse(text) {
    try { return await api("parse", { method: "POST", body: { text } }); }
    catch (e) { const r = ENGINE.parseText(text); return { complaints: r.complaints, emergency: r.emergency, source: "local" }; }
  }
  function emergencyFromText() {
    const r = ENGINE.evaluate({ emergency: ["e_hush"] });
    r.reasons = ["Yozganingizda hayot uchun xavfli belgi bor: «" + st.note.slice(0, 120) + "»"];
    st.emergency = ["e_hush"]; finish(r);
  }

  const go = s => { st.stack.push(st.screen); st.screen = s; draw(); };
  const back = () => { st.qErr = false;
    if (st.screen === "q" && st.order.length) { delete st.answers[st.order.pop()]; next(); return; }
    st.screen = st.stack.pop() || "who"; draw();
  };

  async function next() {
    const input = { profile: engineProfile(), complaint: st.complaint, answers: st.answers, emergency: st.emergency };
    const r = ENGINE.evaluate(input);
    if (r.done) { r.summary = ENGINE.summary({ ...input, note: st.note, profileName: selectedProfile()?.name }, r); finish(r); return; }
    st.q = r; st.screen = "q"; draw();
  }

  async function finish(r) {
    st.result = r; st.screen = "res"; st.saved = null; st.fb = null;
    const input = { complaint: st.complaint, answers: st.answers, emergency: st.emergency, note: st.note || null };
    if (me && st.profileId) {
      try { const s = await api("assessments", { method: "POST", body: { profileId: st.profileId, ...input } }); st.saved = s.id; st.result = { ...s.result, summary: s.summary }; }
      catch (e) { st.saveError = e.message; }
    } else {
      api("events", { method: "POST", body: { complaint: r.complaint?.id || null, level: r.level, age: engineProfile().age, region: st.guest.region || null, district: st.guest.district || null } }).catch(() => {});
      store.set("sy_pending", { ...input, guest: st.guest, at: Date.now() }, sessionStorage);
    }
    const hist = store.get("sy_local_history", []);
    if (!st.saved) { hist.unshift({ t: Date.now(), complaint: r.complaint?.name || "Favqulodda belgi", level: r.level, title: r.title }); store.set("sy_local_history", hist.slice(0, 20)); }
    draw();
  }

  const chipRow = (items, sel, attr, cls = "") => `<div class="chips ${cls}">${items.map(i => `<button type="button" class="chip" data-${attr}="${esc(i.id)}" aria-pressed="${Array.isArray(sel) ? sel.includes(i.id) : sel === i.id}">${esc(i.label)}</button>`).join("")}</div>`;
  // GOV.UK tartibi: yuqorida «Orqaga» havolasi, sarlavha ustida bosqich nomi (stepper yoʻq)
  const backLink = () => st.screen === "who" ? `<a class="back-link" href="/" data-link>Orqaga</a>` : st.screen === "res" ? "" : `<button type="button" class="back-link" data-act="back">Orqaga</button>`;
  const caption = () => "";
  // Atlas 2.0 ariza sahifasi kabi: toʻq sarlavha, raqamli bosqichlar chizigʻi; chap menyuda bosqichlar roʻyxati
  const hero = () => {
    const i = STEP_OF[st.screen];
    const back = st.screen === "who" ? `<a class="back-btn" href="/" data-link aria-label="Orqaga">${icon("back")}</a>` : st.screen === "res" ? "" : `<button type="button" class="back-btn" data-act="back" aria-label="Orqaga">${icon("back")}</button>`;
    return `<section class="check-hero" aria-label="Tekshiruv bosqichlari"><div class="ch-top">${back}<span class="ch-title" style="font-size:20px;font-weight:700">Alomatni tekshirish</span><span class="pill">${i + 1}-bosqich, jami 5</span></div>
<ol class="stepper">${STEPS.map((x, k) => `<li class="${k < i ? "done" : k === i ? "now" : ""}"${k === i ? ' aria-current="step"' : ""}><span class="n">${k < i ? "✓" : k + 1}</span><span class="t">${esc(x)}</span>${k === i ? `<span class="s">${i === 4 ? "Tayyor" : "Jarayonda"}</span>` : ""}</li>`).join("")}</ol></section>`;
  };
  const sideSteps = () => {
    const i = STEP_OF[st.screen];
    window.__setSubnav?.("Tekshiruv bosqichlari", `<ul class="sub-steps">${STEPS.map((x, k) => `<li class="${k < i ? "done" : k === i ? "now" : ""}"><span class="n">${k < i ? "✓" : k + 1}</span>${esc(x)}</li>`).join("")}</ul>`);
  };
  const BODY = () => {
    const g = (id, shape, label, x, y) => `<g tabindex="0" role="button" aria-label="${esc(label)}" data-region="${id}">${shape.replace('class="rg"', `class="rg${st.region === id ? " sel" : ""}"`)}<text x="${x}" y="${y}" text-anchor="middle">${esc(label)}</text></g>`;
    return `<svg viewBox="0 0 200 330" role="group" aria-label="Tana xaritasi">
${g("bosh", '<circle class="rg" cx="100" cy="38" r="28"/>', "Bosh", 100, 42)}
${g("kokrak", '<path class="rg" d="M60 78h80a14 14 0 0 1 14 14v50H46V92a14 14 0 0 1 14-14z"/>', "Koʻkrak", 100, 118)}
${g("qorin", '<path class="rg" d="M46 146h108v40a24 24 0 0 1-24 24H70a24 24 0 0 1-24-24z"/>', "Qorin", 100, 182)}
${g("qol", '<path class="rg" d="M40 84 18 170l14 4 20-70zM160 84l22 86-14 4-20-70zM66 214h30v104H70zM104 214h30l-4 104h-26z"/>', "Qoʻl-oyoq", 100, 268)}</svg>`;
  };

  function draw() {
    const s = st.screen, wrapStart = `<div class="check-page"><div class="wrap check-shell">${hero()}<div class="check-col">`;
    sideSteps();
    let html = "";
    if (s === "who") {
      const g = st.guest, p = selectedProfile();
      const showPreg = (p ? p.sex || g.sex : g.sex) === "f" && ["osmir", "kattalar"].includes(p ? p.ageGroup || g.age : g.age);
      html = `<div class="card">${caption()}<h1 class="q-title">Kim uchun tekshiryapsiz?</h1>
${st.note ? `<p class="muted small">Siz yozdingiz: «${esc(st.note)}»</p>` : ""}
${me ? `<div class="profile-pick" style="margin-top:14px">${me.profiles.map(x => `<button type="button" class="pcard" data-profile="${x.id}" aria-pressed="${st.profileId === x.id}"><span class="avatar">${esc(initials(x.name))}</span><span><b>${esc(x.name)}</b><small>${esc(RELATION_LABEL[x.relation] || "")} · ${esc(ageLabel(x.ageGroup))}</small></span></button>`).join("")}
<button type="button" class="pcard" data-profile="" aria-pressed="${!st.profileId}"><span class="avatar">+</span><span><b>Boshqa odam</b><small>Profilsiz, tarixga saqlanmaydi</small></span></button></div>
${p && (!p.ageGroup || !p.sex) ? `<div class="notice warn" style="margin-top:14px">Bu profilda ${!p.ageGroup ? "tugʻilgan sana" : "jins"} koʻrsatilmagan. Shu tekshiruv uchun tanlang yoki <a href="/kabinet/oila" data-link>profilni toʻldiring</a>.</div>` : ""}`
        : `<div class="notice">Kirgan boʻlsangiz, oila aʼzolari profillari va natijalar saqlanadi. <a href="/kirish?keyin=/tekshiruv" data-link>Kirish</a></div>`}
${!p ? `<h2 class="h-s">Bemor</h2>${chipRow([{ id: "men", label: "Oʻzim uchun" }, { id: "boshqa", label: "Boshqa odam uchun" }], g.forWhom, "for")}` : ""}
${!p || !p.ageGroup ? `<h2 class="h-s">Yoshi</h2>${chipRow(KB.AGE_GROUPS, g.age, "age", "col")}` : ""}
${!p || !p.sex ? `<h2 class="h-s">Jinsi</h2>${chipRow([{ id: "f", label: "Ayol" }, { id: "m", label: "Erkak" }], g.sex, "sex")}` : ""}
${!p && showPreg ? `<h2 class="h-s">Homiladorlik</h2>${chipRow([{ id: "ha", label: "Homilador yoki ehtimoli bor" }, { id: "yoq", label: "Yoʻq" }], g.pregnant ? "ha" : "yoq", "preg")}` : ""}
${!p ? `<h2 class="h-s">Surunkali kasalliklar</h2><p class="muted small">Bir nechtasini tanlash mumkin. Boʻlmasa, oʻtkazib yuboring.</p>${chipRow(KB.CHRONIC, g.chronic, "chr", "multi col")}
<details class="more"><summary>Hudud (ixtiyoriy — tumandagi holatni kuzatish uchun)</summary>
<div class="form-grid"><label class="field"><span>Viloyat</span><select id="g-region"><option value="">Tanlanmagan</option>${REGIONS.map(r => `<option value="${r.id}" ${g.region === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select></label>
${REGIONS.find(r => r.id === g.region)?.districts.length ? `<label class="field"><span>Tuman</span><select id="g-district"><option value="">Tanlanmagan</option>${REGIONS.find(r => r.id === g.region).districts.map(d => `<option ${g.district === d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>` : ""}</div></details>` : ""}
${whoReady() ? "" : `<p class="muted small">Davom etish uchun bemor, yosh va jinsni tanlang.</p>`}
<button class="btn btn-primary" data-act="who-next" ${whoReady() ? "" : "disabled"}>Davom etish</button></div>`;
    } else if (s === "emerg") {
      html = `<div class="card">${caption()}<div class="emerg-head"><h1 class="q-title">Hozir quyidagilardan biri bormi?</h1>
<p>Bittasi boʻlsa ham bosing — boshqa savol bermaymiz, darhol yordam yoʻlini koʻrsatamiz.</p></div>
<div class="opt-list">${KB.EMERGENCY.map(e => `<button class="opt emerg" data-em="${e.id}">${icon("alert")}<span>${esc(e.text)}</span></button>`).join("")}</div>
<button class="btn btn-primary" data-act="no-em">Bularning hech biri yoʻq</button></div>`;
    } else if (s === "pick") {
      const avail = ENGINE.complaintsFor(engineProfile());
      const found = (st.parsed?.complaints || []).map(id => avail.find(c => c.id === id)).filter(Boolean);
      const shown = avail.filter(c => st.region === "all" || c.region === st.region || (st.region === "qol" && c.region === "teri"));
      html = `<div class="card">${caption()}<h1 class="q-title">Eng koʻp nima bezovta qilyapti?</h1>
<form id="pick-ask" class="ask-row" style="margin:14px 0"><textarea id="pick-text" maxlength="1000" placeholder="Oʻz soʻzingiz bilan yozing: «qornim ogʻriyapti»">${esc(st.note)}</textarea>
<button type="button" class="btn btn-secondary mic" id="mic" aria-label="Ovoz bilan aytish" hidden>${icon("mic")}</button><button class="btn btn-secondary" type="submit">Topish</button></form>
${found.length ? `<h2 class="h-s">Yozganingizdan topildi</h2><div class="opt-list">${found.map(c => `<button class="opt found" data-sym="${c.id}">${icon("check")}<span><b>${esc(c.name)}</b></span><span class="go">${icon("arrow")}</span></button>`).join("")}</div><h2 class="h-s">Yoki roʻyxatdan tanlang</h2>`
        : st.parsed && st.note ? `<div class="notice warn">Yozganingizdan aniq alomat topilmadi. Tana xaritasidan yoki roʻyxatdan tanlang.</div>` : ""}
<div class="bodymap"><div>${BODY()}</div><div>${chipRow([{ id: "all", label: "Hammasi" }, { id: "tana", label: "Butun tana" }, { id: "bel", label: "Bel" }, { id: "teri", label: "Teri" }], st.region, "region")}
<div class="opt-list">${shown.map(c => `<button class="opt" data-sym="${c.id}"><span>${esc(c.name)}</span><span class="go">${icon("arrow")}</span></button>`).join("") || `<p class="empty">Bu sohada alomat yoʻq</p>`}</div></div></div>
</div>`;
    } else if (s === "q") {
      const q = st.q;
      html = `<form class="card" id="qf" novalidate>${st.qErr ? `<div class="error-summary" role="alert" tabindex="-1"><h2>Xatolik bor</h2><a href="#a-yes">Javobni tanlang</a></div>` : ""}
<p class="q-meta"><span>${esc(q.complaint.name)}</span><span>${q.index + 1}-savol, jami ${q.total} tagacha</span></p>
<fieldset class="radios${st.qErr ? " has-error" : ""}"><legend><h1 class="q-title" id="qt" tabindex="-1">${esc(q.question.text)}</h1></legend>
${st.qErr ? `<span class="field-error">Javobni tanlang</span>` : ""}
<div class="radio"><input type="radio" name="ans" id="a-yes" value="yes"><label for="a-yes">Ha</label></div>
<div class="radio"><input type="radio" name="ans" id="a-no" value="no"><label for="a-no">Yoʻq</label></div>
<p class="radio-sep">yoki</p>
<div class="radio"><input type="radio" name="ans" id="a-unk" value="unk"><label for="a-unk">Bilmayman</label></div></fieldset>
<button class="btn btn-primary" type="submit">Davom etish</button></form>`;
    } else if (s === "res") {
      const r = st.result;
      html = `<div class="card" id="result">
<div class="result-head care r${r.level}" id="verdict" tabindex="-1"><div class="care-head"><span class="lvl">${esc(r.complaint ? r.complaint.name : "Favqulodda belgi")} · ${r.level}-daraja</span><h1>${esc(r.title)}</h1></div>
<div class="care-body"><p>${esc(r.desc)}</p>
${r.level === 5 ? `<a class="btn btn-lg" href="tel:103">${icon("phone")} 103 ga qoʻngʻiroq qilish</a>` : ""}</div></div>
<div class="scale" aria-hidden="true">${[1, 2, 3, 4, 5].map(l => `<i style="${l <= r.level ? `background:${LEVEL_COLOR[l]};opacity:${l === r.level ? 1 : .35}` : ""}${l === r.level ? ";height:14px;margin-top:-2px" : ""}"></i>`).join("")}</div>
<div class="scale-labels" aria-hidden="true"><span>Uyda</span><span>103</span></div>
<div class="facts"><div><small>Qachon</small><b>${esc(r.when)}</b></div><div><small>Qayerga</small><b>${esc(r.where)}</b></div><div><small>Mutaxassis</small><b>${esc(r.spec || "Tez yordam brigadasi")}</b></div></div>
<h2 class="h-m">Hozir nima qilish kerak</h2><ol>${[...r.now, ...r.selfCare].map(x => `<li>${esc(x)}</li>`).join("")}</ol>
<p class="small"><b>Nega shunday tavsiya:</b> ${r.reasons.map(x => /\?$/.test(x) ? "«" + esc(x) + "» savoliga «Ha» deb javob berdingiz" : esc(x)).join("; ")}.</p>
${r.level < 5 && r.safety.length ? `<div class="safety"><h2>Darhol 103 ga qoʻngʻiroq qiling, agar:</h2><ul>${r.safety.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
<div class="actions no-print">${r.level < 5 ? `<a class="btn btn-primary" href="/shifoxonalar" data-link>${icon("pin")} Yaqin shifoxona</a><a class="btn btn-secondary" href="https://dmed.uz" target="_blank" rel="noopener">${icon("link")} DMED orqali qabulga yozilish</a>` : ""}<button class="btn btn-ghost" data-act="restart">Qaytadan tekshirish</button></div>
${st.saved ? `<div class="notice" style="margin-top:18px">${icon("check", "icon")} Natija «${esc(selectedProfile()?.name || "")}» profiliga saqlandi. 24 soatdan keyin ahvolingizni soʻraymiz. <a href="/kabinet/tekshiruvlar/${st.saved}" data-link>Kabinetda ochish</a></div>`
        : me ? (st.saveError ? `<div class="notice danger">Saqlanmadi: ${esc(st.saveError)}</div>` : `<div class="notice">Bu tekshiruv profilsiz oʻtkazildi va saqlanmadi.</div>`)
        : `<div class="notice" style="margin-top:18px"><b>Natijani saqlamoqchimisiz?</b><br>Kirsangiz, bu tekshiruv kabinetingizga saqlanadi va 24 soatdan keyin ahvolingizni soʻraymiz.<span class="actions" style="margin-top:10px;display:flex"><a class="btn btn-secondary btn-sm" href="/kirish?keyin=/kabinet" data-link>Kirish</a> <a class="btn btn-ghost btn-sm" href="/royxatdan-otish?keyin=/kabinet" data-link>Roʻyxatdan oʻtish</a></span></div>`}
<h2 class="h-m">Shifokorga koʻrsatish uchun xulosa</h2>
<pre class="summary" tabindex="0" aria-label="Xulosa">${esc(r.summary || "")}</pre>
<div class="actions no-print"><button class="btn btn-secondary btn-sm" data-act="copy">Nusxa olish</button><button class="btn btn-secondary btn-sm" data-act="print">Chop etish</button>${st.saved ? `<a class="btn btn-secondary btn-sm" href="/api/assessments/${st.saved}/fhir" target="_blank">FHIR (JSON)</a>` : ""}</div>
<div class="no-print" style="margin-top:24px">${st.fb === null ? `<h2 class="h-s">Tavsiya foydali boʻldimi?</h2><div class="actions"><button class="btn btn-secondary btn-sm" data-fb="1">Ha</button><button class="btn btn-secondary btn-sm" data-fb="0">Yoʻq</button></div>` : `<p class="muted">Fikringiz uchun rahmat.</p>`}</div>
<p class="tiny muted" style="margin-top:20px">Bu tashxis emas. Bilim bazasi ${esc(r.kbVersion)}.</p></div>`;
    }
    main.innerHTML = wrapStart + html + "</div></div></div>";
    applyScript(main);
    if (s === "pick") setupMic();
    const f = $("#verdict", main) || $("#qt", main) || $("h1", main); f?.setAttribute("tabindex", "-1"); f?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function setupMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $("#mic", main);
    if (!SR || !mic) return;
    mic.hidden = false; let rec = null;
    mic.addEventListener("click", () => {
      if (rec) return rec.stop();
      try {
        rec = new SR(); rec.lang = "uz-UZ"; rec.interimResults = true;
        rec.onresult = ev => { $("#pick-text", main).value = [...ev.results].map(x => x[0].transcript).join(" "); };
        rec.onend = () => { rec = null; mic.classList.remove("on"); };
        rec.onerror = () => toast("Ovozni tanib boʻlmadi. Matn bilan yozing");
        rec.start(); mic.classList.add("on");
      } catch (e) { rec = null; toast("Mikrofon bu yerda ishlamaydi"); }
    });
  }

  main.addEventListener("submit", async e => {
    if (e.target.id === "qf") {
      e.preventDefault();
      const v = e.target.querySelector("input[name=ans]:checked")?.value;
      if (!v) { st.qErr = true; draw(); main.querySelector(".error-summary")?.focus(); return; }
      st.qErr = false; const id = st.q.question.id;
      st.answers[id] = v === "yes" ? true : v === "no" ? false : "?"; st.order.push(id); next(); return;
    }
    if (e.target.id !== "pick-ask") return;
    e.preventDefault();
    st.note = $("#pick-text", main).value.trim();
    st.parsed = st.note ? await parse(st.note) : null;
    if (st.parsed?.emergency) return emergencyFromText();
    draw();
  });
  main.addEventListener("change", e => {
    if (e.target.id === "g-region") { st.guest.region = e.target.value; st.guest.district = ""; draw(); }
    if (e.target.id === "g-district") st.guest.district = e.target.value;
  });
  main.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-region]")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
  main.addEventListener("click", async e => {
    const b = e.target.closest("button,[data-region]"); if (!b || b.disabled) return;
    const d = b.dataset, g = st.guest;
    if ("profile" in d) { st.profileId = d.profile || null; draw(); }
    else if (d.for) { g.forWhom = d.for; draw(); }
    else if (d.age) { g.age = d.age; if (!["osmir", "kattalar"].includes(d.age)) g.pregnant = false; draw(); }
    else if (d.sex) { g.sex = d.sex; if (d.sex === "m") g.pregnant = false; draw(); }
    else if (d.preg) { g.pregnant = d.preg === "ha"; draw(); }
    else if (d.chr) { g.chronic = g.chronic.includes(d.chr) ? g.chronic.filter(x => x !== d.chr) : [...g.chronic, d.chr]; draw(); }
    else if (d.region) { st.region = d.region; draw(); }
    else if (d.em) { st.emergency = [d.em]; st.complaint = null; next(); }
    else if (d.sym) { st.complaint = d.sym; st.answers = {}; st.order = []; st.emergency = []; st.stack.push("pick"); next(); }
    else if (d.fb) { st.fb = d.fb === "1"; api("feedback", { method: "POST", body: { level: st.result.level, helpful: st.fb } }).catch(() => {}); draw(); }
    else if (d.act === "who-next") {
      if (st.preset && ENGINE.complaintsFor(engineProfile()).some(c => c.id === st.preset)) { st.parsed = { complaints: [st.preset] }; }
      go("emerg");
    }
    else if (d.act === "no-em") { st.emergency = []; go("pick"); }
    else if (d.act === "back") back();
    else if (d.act === "restart") { st = fresh(); if (me && me.profiles.length === 1) st.profileId = me.profiles[0].id; draw(); }
    else if (d.act === "copy") { try { await navigator.clipboard.writeText(script === "cyr" ? T.toCyr(st.result.summary) : st.result.summary); toast("Xulosa nusxalandi"); } catch (err) { toast("Nusxa olib boʻlmadi"); } }
    else if (d.act === "print") window.print();
  });

  draw();
}
