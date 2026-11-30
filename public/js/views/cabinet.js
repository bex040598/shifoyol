// Shaxsiy kabinet: bosh sahifa, tekshiruvlar, oila aʼzolari, dorilar, sozlamalar.
import { $, $$, esc, api, state, store, loadMe, navigate, icon, KB, REGIONS, LEVEL_COLOR, LEVEL_SHORT, fmtDate, RELATION_LABEL, ageLabel, initials, applyScript, toast, submitting, formError, tr, script, T } from "../core.js";

const OUTCOMES = [["yaxshilandi", "Oʻzimni yaxshi his qilyapman"], ["shifokorga_bordi", "Shifokorga bordim"], ["tez_yordam", "Tez yordam chaqirdim"], ["yomonlashdi", "Ahvolim yomonlashdi"], ["bormadi", "Hali hech qayerga bormadim"]];
const OUT_LABEL = Object.fromEntries(OUTCOMES);

export function shell(host, active, inner) {
  const me = state.me;
  const links = [["", "home", "Bosh sahifa"], ["tekshiruvlar", "clock", "Tekshiruvlar"], ["oila", "family", "Oila aʼzolari"], ["dorilar", "pill", "Dorilar"], ["murojaatlar", "doc", "Murojaatlarim"], ["sozlamalar", "gear", "Sozlamalar"],
    ...(["nurse", "admin"].includes(me.role) ? [["panel", "chart", "Hamshira paneli"]] : [])];
  host.innerHTML = `<div class="wrap cab"><nav class="side" aria-label="Kabinet">
<div class="who"><b>${esc(me.name)}</b><small>${esc(me.phone || "OneID orqali")} ${me.verifiedVia === "oneid" ? "· tasdiqlangan" : ""}</small></div>
${links.map(([p, ic, l]) => `<a href="/kabinet${p ? "/" + p : ""}" data-link ${active === p ? 'aria-current="page"' : ""}>${icon(ic)}${esc(l)}</a>`).join("")}
<a href="/tekshiruv" data-link>${icon("check")}Yangi tekshiruv</a></nav>
<section class="panel" id="panel">${inner || ""}</section></div>`;
  return $("#panel", host);
}

function consentGate(host) {
  const panel = shell(host, "", `<div class="box" style="max-width:640px"><h1 style="font-size:28px">Davom etish uchun rozilik bering</h1>
<p class="muted">OneID orqali kirdingiz. Xizmatdan foydalanishdan oldin shartlar bilan tanishing.</p>
<form id="cf"><label class="check"><input type="checkbox" id="c1"><span><b>Majburiy.</b> <a href="/shartlar" target="_blank">Foydalanish shartlari</a>: ShifoYoʻl tashxis qoʻymaydi, favqulodda holatda 103 ga qoʻngʻiroq qilish kerak.</span></label>
<label class="check"><input type="checkbox" id="c2"><span><b>Majburiy.</b> Sogʻligʻim haqidagi maʼlumotlar <a href="/maxfiylik" target="_blank">maxfiylik siyosatiga</a> muvofiq shifrlangan holda saqlanishiga roziman.</span></label>
<label class="check"><input type="checkbox" id="c3"><span>Ixtiyoriy. Anonim statistika uchun roziman.</span></label>
<button class="btn btn-primary btn-lg" type="submit">Tasdiqlash</button></form></div>`);
  $("#cf", panel).addEventListener("submit", e => {
    e.preventDefault();
    submitting(e.target, async () => {
      if (!$("#c1", panel).checked || !$("#c2", panel).checked) throw new Error("Ikkala majburiy rozilikni belgilang");
      await api("me/consents", { method: "POST", body: { terms: true, health: true, statistics: $("#c3", panel).checked } });
      await loadMe(); navigate("/kabinet", { replace: true });
    });
  });
}

const levelDot = l => `<span class="dot" style="background:${LEVEL_COLOR[l]}" title="${esc(LEVEL_SHORT[l])}"></span>`;
const assessRow = a => `<li class="row-item">${levelDot(a.level)}<div class="grow"><a href="/kabinet/tekshiruvlar/${a.id}" data-link><b>${esc(a.complaint)}</b></a><small>${esc(a.profileName || "")} · ${esc(fmtDate(a.createdAt))} · ${esc(a.title)}</small></div>${a.followupNeeded ? `<span class="badge-demo">Javob kutilmoqda</span>` : a.followupOutcome ? `<small>${esc(OUT_LABEL[a.followupOutcome] || "")}</small>` : ""}</li>`;

export async function dashboard(host) {
  await loadMe();
  if (state.me.needsConsent) return consentGate(host);
  const me = state.me;
  const [list, meds] = await Promise.all([api("assessments"), api("meds")]);
  const pending = store.get("sy_pending", null, sessionStorage);
  const due = list.filter(a => a.followupNeeded);
  const welcome = store.get("sy_welcome", 0, sessionStorage) || new URLSearchParams(location.search).get("yangi");
  store.set("sy_welcome", undefined, sessionStorage);
  const today = meds.filter(m => m.active).flatMap(m => m.times.map(t => ({ t, m }))).sort((a, b) => a.t.localeCompare(b.t));
  const panel = shell(host, "", `
<div class="panel-head"><div><p class="muted" style="margin:0">Shaxsiy kabinet</p><h1>Salom, ${esc(me.name.split(" ")[0])}</h1></div></div>
${welcome ? `<div class="notice">${icon("check")} Roʻyxatdan oʻtdingiz. Endi <a href="/kabinet/oila" data-link>profilingizni toʻldiring</a>: tugʻilgan sana, jins va surunkali kasalliklar tavsiyani aniqroq qiladi.</div>` : ""}
${pending && Date.now() - pending.at < 864e5 ? `<div class="alert">${icon("alert")}<div class="grow"><b>Kirishdan oldingi tekshiruvni saqlaysizmi?</b><p class="small" style="margin:4px 0 10px">Natija tanlangan profil maʼlumotlari (yosh, jins, kasalliklar) asosida qayta hisoblanadi.</p>
<form id="pend" class="actions" style="margin:0"><select id="pend-p" style="max-width:260px">${me.profiles.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select><button class="btn btn-primary btn-sm" type="submit">Saqlash</button><button class="btn btn-ghost btn-sm" type="button" id="pend-x">Kerak emas</button></form></div></div>` : ""}
${due.map(a => `<div class="alert">${icon("clock")}<div class="grow"><b>${esc(a.profileName)}: ${esc(a.complaint)} — ahvol qanday?</b><p class="small" style="margin:4px 0 10px">${esc(fmtDate(a.createdAt))} kuni tavsiya: ${esc(a.title.toLowerCase())}.</p>
<div class="actions" style="margin:0">${OUTCOMES.map(([v, l]) => `<button class="btn btn-secondary btn-sm" data-fu="${a.id}" data-out="${v}">${esc(l)}</button>`).join("")}</div></div></div>`).join("")}
<div class="cta-band"><div><h2>Yangi tekshiruv</h2><p>Oʻzingiz yoki oila aʼzongiz uchun 1–2 daqiqada</p></div><a class="btn btn-lg" href="/tekshiruv" data-link>Boshlash ${icon("arrow")}</a></div>
<div class="grid2" style="gap:16px">
<div class="box"><div class="panel-head" style="margin-bottom:6px"><h2 style="margin:0">Oila aʼzolari</h2><a href="/kabinet/oila" data-link class="small">Boshqarish</a></div>
<ul class="list">${me.profiles.map(p => `<li class="row-item"><span class="avatar">${esc(initials(p.name))}</span><div class="grow"><b>${esc(p.name)}</b><small>${esc(RELATION_LABEL[p.relation])} · ${esc(ageLabel(p.ageGroup))}</small></div></li>`).join("")}</ul></div>
<div class="box"><div class="panel-head" style="margin-bottom:6px"><h2 style="margin:0">Bugungi dorilar</h2><a href="/kabinet/dorilar" data-link class="small">Hammasi</a></div>
${today.length ? `<ul class="list">${today.map(({ t, m }) => `<li class="row-item">${icon("pill")}<div class="grow"><b>${esc(m.name)}</b><small>${esc(m.dose || "")} · ${esc(me.profiles.find(p => p.id === m.profileId)?.name || "")}</small></div><b data-keep>${t}</b></li>`).join("")}</ul>` : `<p class="muted">Dori eslatmasi yoʻq.</p>`}</div></div>
<div class="box"><div class="panel-head" style="margin-bottom:6px"><h2 style="margin:0">Soʻnggi tekshiruvlar</h2><a href="/kabinet/tekshiruvlar" data-link class="small">Barchasi</a></div>
${list.length ? `<ul class="list">${list.slice(0, 5).map(assessRow).join("")}</ul>` : `<p class="empty">Hali tekshiruv yoʻq. <a href="/tekshiruv" data-link>Birinchisini boshlang</a>.</p>`}</div>`);
  panel.addEventListener("click", async e => {
    const b = e.target.closest("[data-fu]");
    if (b) { await api(`assessments/${b.dataset.fu}/followup`, { method: "POST", body: { outcome: b.dataset.out } }); toast(b.dataset.out === "yomonlashdi" ? "Ahvol yomonlashgan boʻlsa, qayta tekshiruvdan oʻting yoki 103 ga qoʻngʻiroq qiling" : "Rahmat, javobingiz saqlandi"); dashboard(host).then(() => applyScript(host)); }
    if (e.target.id === "pend-x") { store.set("sy_pending", undefined, sessionStorage); dashboard(host).then(() => applyScript(host)); }
  });
  $("#pend", panel)?.addEventListener("submit", e => {
    e.preventDefault();
    submitting(e.target, async () => {
      const r = await api("assessments", { method: "POST", body: { profileId: $("#pend-p", panel).value, complaint: pending.complaint, answers: pending.answers, emergency: pending.emergency, note: pending.note } });
      store.set("sy_pending", undefined, sessionStorage);
      navigate("/kabinet/tekshiruvlar/" + r.id);
    });
  });
}

// Atlas «Arizalar» roʻyxati kabi: har bir tekshiruv — raqam, holat va bosqichlar chizigʻi bilan karta
const caseCard = a => {
  const st = a.followupOutcome ? 4 : a.followupNeeded ? 3 : 2;
  const steps = ["Tekshiruv", "Natija", "Tavsiya", "24 soatdan keyin", "Yopildi"];
  return `<li class="case"><div class="case-top">${levelDot(a.level)}<span class="code">#${esc(String(a.id).slice(0, 8).toUpperCase())}</span><b>${esc(a.complaint)}</b>
<span class="status${a.followupOutcome ? " ok" : ""}">${a.followupOutcome ? esc(OUT_LABEL[a.followupOutcome] || "Yopildi") : a.followupNeeded ? "Javob kutilmoqda" : "Kuzatuvda"}</span>
<a class="btn btn-secondary btn-sm" href="/kabinet/tekshiruvlar/${a.id}" data-link>Koʻrish</a></div>
<p class="small muted" style="margin:0 0 10px">${esc(a.profileName || "")} · ${esc(fmtDate(a.createdAt))} · ${esc(a.title)}</p>
<ol class="mini-steps">${steps.map((x, k) => `<li class="${k <= st ? "done" : ""}"><span class="n">${k + 1}</span>${esc(x)}</li>`).join("")}</ol></li>`;
};

export async function history(host) {
  const list = await api("assessments" + (new URLSearchParams(location.search).get("profil") ? "?profileId=" + encodeURIComponent(new URLSearchParams(location.search).get("profil")) : ""));
  shell(host, "tekshiruvlar", `<div class="panel-head"><h1>Tekshiruvlar tarixi</h1><a class="btn btn-primary" href="/tekshiruv" data-link>Yangi tekshiruv</a></div>
${list.length ? `<ul class="list">${list.map(caseCard).join("")}</ul>` : `<div class="box"><p class="empty">Hali tekshiruv yoʻq.</p></div>`}`);
}

export async function assessment(host, id) {
  const a = await api("assessments/" + encodeURIComponent(id));
  const r = a.result;
  const panel = shell(host, "tekshiruvlar", `<p class="no-print"><a href="/kabinet/tekshiruvlar" data-link>← Tekshiruvlar</a></p>
<div class="result-head care r${r.level}"><div class="care-head"><span class="lvl">${esc(a.profileName || "")} · ${esc(fmtDate(a.createdAt))}</span><h1>${esc(r.title)}</h1></div><div class="care-body"><p>${esc(r.desc)}</p></div></div>
<div class="facts"><div><small>Alomat</small><b>${esc(r.complaint?.name || "Favqulodda belgi")}</b></div><div><small>Qachon</small><b>${esc(r.when)}</b></div><div><small>Mutaxassis</small><b>${esc(r.spec || "Tez yordam")}</b></div></div>
<div class="box"><h2>Keyingi holat</h2>${a.followupOutcome ? `<p>${esc(OUT_LABEL[a.followupOutcome])} <span class="muted small">(${esc(fmtDate(a.followupAt))})</span></p>` : `<p class="muted">Ahvolingiz qanday?</p>`}
<div class="actions no-print">${OUTCOMES.map(([v, l]) => `<button class="btn btn-sm ${a.followupOutcome === v ? "btn-primary" : "btn-secondary"}" data-out="${v}">${esc(l)}</button>`).join("")}</div></div>
${r.level < 5 && r.safety?.length ? `<div class="safety"><h3>Darhol 103 ga qoʻngʻiroq qiling, agar:</h3><ul>${r.safety.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
<div class="box"><h2>Shifokor uchun xulosa</h2><pre class="summary" tabindex="0">${esc(a.summary)}</pre>
<div class="actions no-print"><button class="btn btn-secondary btn-sm" data-act="copy">Nusxa olish</button><button class="btn btn-secondary btn-sm" data-act="print">Chop etish</button><a class="btn btn-secondary btn-sm" href="/api/assessments/${esc(a.id)}/fhir" target="_blank">FHIR (JSON)</a><button class="btn btn-danger btn-sm" data-act="del">Oʻchirish</button></div></div>`);
  panel.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.out) { await api(`assessments/${a.id}/followup`, { method: "POST", body: { outcome: b.dataset.out } }); toast("Saqlandi"); assessment(host, id).then(() => applyScript(host)); }
    if (b.dataset.act === "copy") { try { await navigator.clipboard.writeText(script === "cyr" ? T.toCyr(a.summary) : a.summary); toast("Nusxalandi"); } catch (err) { toast("Nusxa olib boʻlmadi"); } }
    if (b.dataset.act === "print") window.print();
    if (b.dataset.act === "del" && confirmBox(panel, "Bu tekshiruvni oʻchirasizmi?", async () => { await api("assessments/" + a.id, { method: "DELETE" }); navigate("/kabinet/tekshiruvlar"); }));
  });
}

// Brauzerning confirm() oʻrniga sahifadagi tasdiqlash oynasi
function confirmBox(root, text, onYes) {
  const d = document.createElement("dialog");
  d.innerHTML = `<div class="card"><h2 style="font-size:22px">${esc(text)}</h2><p class="muted">Bu amalni qaytarib boʻlmaydi.</p><div class="actions"><button class="btn btn-danger" data-y>Ha, oʻchirish</button><button class="btn btn-secondary" data-n>Bekor qilish</button></div></div>`;
  document.body.appendChild(d); applyScript(d); d.showModal();
  d.addEventListener("click", async e => { if (e.target.closest("[data-y]")) { await onYes(); d.close(); } else if (e.target.closest("[data-n]") || e.target === d) d.close(); });
  d.addEventListener("close", () => d.remove());
  return true;
}

function profileForm(p) {
  const h = p?.health || {}, reg = REGIONS.find(r => r.id === p?.region);
  return `<form id="pf" class="card" novalidate><h2 style="font-size:24px">${p ? "Profilni tahrirlash" : "Oila aʼzosini qoʻshish"}</h2>
<div class="form-grid"><label class="field"><span>Ism</span><input name="name" maxlength="60" required value="${esc(p?.name || "")}"></label>
<label class="field"><span>Kim boʻladi</span><select name="relation" ${p?.relation === "men" ? "disabled" : ""}>${Object.entries(RELATION_LABEL).filter(([k]) => p?.relation === "men" || k !== "men").map(([k, v]) => `<option value="${k}" ${p?.relation === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
<label class="field"><span>Tugʻilgan sana</span><input name="birthDate" type="date" max="${new Date().toISOString().slice(0, 10)}" value="${esc(p?.birthDate || "")}"></label>
<label class="field"><span>Jinsi</span><select name="sex"><option value="">Tanlanmagan</option><option value="f" ${p?.sex === "f" ? "selected" : ""}>Ayol</option><option value="m" ${p?.sex === "m" ? "selected" : ""}>Erkak</option></select></label>
<label class="field"><span>Viloyat</span><select name="region"><option value="">Tanlanmagan</option>${REGIONS.map(r => `<option value="${r.id}" ${p?.region === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select></label>
<label class="field" id="district-f" ${reg?.districts.length ? "" : "hidden"}><span>Tuman</span><select name="district"><option value="">Tanlanmagan</option>${(reg?.districts || []).map(d => `<option ${p?.district === d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label></div>
<label class="check" id="preg-f"><input type="checkbox" name="pregnant" ${h.pregnant ? "checked" : ""}><span>Homilador</span></label>
<span class="field" style="margin-bottom:6px"><span>Surunkali kasalliklar</span></span>
<div class="chips" style="margin-bottom:16px">${KB.CHRONIC.map(c => `<label class="chip" style="display:inline-flex;gap:8px;align-items:center"><input type="checkbox" name="chronic" value="${c.id}" ${h.chronic?.includes(c.id) ? "checked" : ""} style="width:18px;height:18px;min-height:0;accent-color:var(--brand)">${esc(c.label)}</label>`).join("")}</div>
<label class="field"><span>Allergiya</span><input name="allergies" maxlength="300" placeholder="Masalan: penitsillin, yongʻoq" value="${esc(h.allergies || "")}"></label>
<label class="field"><span>Doimiy ichadigan dorilar</span><input name="medications" maxlength="300" value="${esc(h.medications || "")}"></label>
<label class="field"><span>Izoh</span><textarea name="notes" maxlength="500">${esc(h.notes || "")}</textarea></label>
<p class="tiny muted">${icon("lock", "icon")} Sogʻliq maʼlumotlari shifrlangan holda saqlanadi va faqat sizga koʻrinadi.</p>
<div class="actions"><button class="btn btn-primary" type="submit">Saqlash</button><button class="btn btn-secondary" type="button" data-close>Bekor qilish</button>${p && p.relation !== "men" ? `<button class="btn btn-danger" type="button" data-delp="${p.id}">Profilni oʻchirish</button>` : ""}</div></form>`;
}

export async function family(host) {
  await loadMe();
  const me = state.me;
  const panel = shell(host, "oila", `<div class="panel-head"><div><h1>Oila aʼzolari</h1><p class="muted" style="margin:6px 0 0">Bola yoki keksa ota-onangiz uchun alohida profil: yosh, kasalliklar va tarix har biriga alohida saqlanadi.</p></div><button class="btn btn-primary" data-add>${icon("plus")} Qoʻshish</button></div>
<div class="box"><ul class="list">${me.profiles.map(p => `<li class="row-item"><span class="avatar">${esc(initials(p.name))}</span><div class="grow"><b>${esc(p.name)}</b><small>${esc(RELATION_LABEL[p.relation])} · ${esc(ageLabel(p.ageGroup))}${p.sex ? " · " + (p.sex === "f" ? "ayol" : "erkak") : ""}${p.health?.chronic?.length ? " · " + esc(p.health.chronic.map(id => KB.CHRONIC.find(c => c.id === id)?.label).join(", ")) : ""}</small>
${!p.birthDate || !p.sex ? `<small class="warn-text">Tugʻilgan sana va jinsni kiriting — tavsiya aniqroq boʻladi</small>` : ""}</div>
<div class="actions" style="margin:0"><a class="btn btn-secondary btn-sm" href="/kabinet/tekshiruvlar?profil=${p.id}" data-link>Tarix</a><button class="btn btn-secondary btn-sm" data-edit="${p.id}">Tahrirlash</button></div></li>`).join("")}</ul></div>
<p class="tiny muted">Eng koʻpi 10 ta profil. Boshqa odam uchun maʼlumot kiritayotganda uning (yoki vasiysining) roziligini oling.</p>`);
  const open = p => {
    const d = document.createElement("dialog"); d.innerHTML = profileForm(p); document.body.appendChild(d); applyScript(d); d.showModal();
    const f = $("#pf", d);
    const syncPreg = () => { $("#preg-f", d).hidden = f.sex.value !== "f"; };
    syncPreg(); f.sex.addEventListener("change", syncPreg);
    f.region.addEventListener("change", () => {
      const reg = REGIONS.find(r => r.id === f.region.value);
      $("#district-f", d).hidden = !reg?.districts.length;
      f.district.innerHTML = `<option value="">${tr("Tanlanmagan")}</option>` + (reg?.districts || []).map(x => `<option>${esc(x)}</option>`).join("");
    });
    d.addEventListener("click", async e => {
      if (e.target.closest("[data-close]") || e.target === d) d.close();
      const del = e.target.closest("[data-delp]");
      if (del) { d.close(); confirmBox(panel, "Profil va uning tarixini oʻchirasizmi?", async () => { await api("profiles/" + del.dataset.delp, { method: "DELETE" }); family(host).then(() => applyScript(host)); }); }
    });
    d.addEventListener("close", () => d.remove());
    f.addEventListener("submit", e => {
      e.preventDefault();
      const body = { name: f.name.value, relation: p?.relation === "men" ? "men" : f.relation.value, birthDate: f.birthDate.value || null, sex: f.sex.value || null, region: f.region.value || null, district: f.district.value || null,
        health: { pregnant: f.sex.value === "f" && f.pregnant.checked, chronic: $$("input[name=chronic]:checked", f).map(x => x.value), allergies: f.allergies.value, medications: f.medications.value, notes: f.notes.value } };
      submitting(f, async () => { await api(p ? "profiles/" + p.id : "profiles", { method: p ? "PUT" : "POST", body }); d.close(); toast("Saqlandi"); family(host).then(() => applyScript(host)); });
    });
  };
  panel.addEventListener("click", e => {
    if (e.target.closest("[data-add]")) open(null);
    const ed = e.target.closest("[data-edit]"); if (ed) open(me.profiles.find(p => p.id === ed.dataset.edit));
  });
}

export async function meds(host) {
  await loadMe();
  const me = state.me, list = await api("meds");
  const panel = shell(host, "dorilar", `<div class="panel-head"><div><h1>Dori eslatmalari</h1><p class="muted" style="margin:6px 0 0">Shifokor buyurgan dori va vaqtni kiriting. ShifoYoʻl dori tavsiya qilmaydi.</p></div></div>
<form id="mf" class="box" novalidate><h2>Yangi eslatma</h2><div class="form-grid">
<label class="field"><span>Kim uchun</span><select name="profileId">${me.profiles.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select></label>
<label class="field"><span>Dori nomi</span><input name="name" maxlength="80" required placeholder="Masalan: Metformin"></label>
<label class="field"><span>Doza</span><input name="dose" maxlength="60" placeholder="500 mg, 1 tabletka"></label>
<label class="field"><span>Vaqtlar (vergul bilan)</span><input name="times" required value="08:00, 20:00" pattern="[0-9:, ]+"><small>Masalan: 08:00, 14:00, 20:00</small></label></div>
<button class="btn btn-primary" type="submit">Qoʻshish</button></form>
<div class="box"><h2>Eslatmalar</h2>${list.length ? `<ul class="list">${list.map(m => `<li class="row-item">${icon("pill")}<div class="grow"><b>${esc(m.name)} ${esc(m.dose || "")}</b><small>${esc(me.profiles.find(p => p.id === m.profileId)?.name || "")} · har kuni <span data-keep>${m.times.join(", ")}</span></small></div>
<div class="actions" style="margin:0"><a class="btn btn-secondary btn-sm" href="/api/meds/${m.id}/calendar.ics">Kalendarga</a><button class="btn btn-danger btn-sm" data-del="${m.id}">Oʻchirish</button></div></li>`).join("")}</ul>` : `<p class="empty">Hali eslatma yoʻq.</p>`}
<p class="tiny muted" style="margin-top:12px">Sayt ochiq turganda eslatma ekranga chiqadi. Telefon yopiq boʻlsa ham eslatishi uchun «Kalendarga» tugmasi bilan telefon kalendariga qoʻshing.</p></div>`);
  $("#mf", panel).addEventListener("submit", e => {
    e.preventDefault(); const f = e.target;
    submitting(f, async () => {
      await api("meds", { method: "POST", body: { profileId: f.profileId.value, name: f.name.value, dose: f.dose.value, times: f.times.value.split(/[,\s]+/).filter(Boolean).map(t => t.padStart(5, "0")) } });
      try { if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission(); } catch (err) {}
      toast("Eslatma qoʻshildi"); window.__reloadMeds?.(); meds(host).then(() => applyScript(host));
    });
  });
  panel.addEventListener("click", e => { const b = e.target.closest("[data-del]"); if (b) confirmBox(panel, "Eslatmani oʻchirasizmi?", async () => { await api("meds/" + b.dataset.del, { method: "DELETE" }); window.__reloadMeds?.(); meds(host).then(() => applyScript(host)); }); });
}

export async function settings(host) {
  await loadMe();
  const me = state.me, sessions = await api("me/sessions");
  const panel = shell(host, "sozlamalar", `<div class="panel-head"><h1>Sozlamalar</h1></div>
<form id="nf" class="box"><h2>Ism</h2><div class="actions" style="margin:0"><input name="name" value="${esc(me.name)}" maxlength="60" style="max-width:320px" required aria-label="Ism"><button class="btn btn-secondary" type="submit">Saqlash</button></div></form>
<div class="box"><h2>Kirish usuli</h2><p>${me.verifiedVia === "oneid" ? "OneID orqali tasdiqlangan hisob." : `Telefon: <b data-keep>${esc(me.phone)}</b> (SMS bilan tasdiqlangan).`}</p>
<form id="pwf" novalidate>${me.hasPassword ? `<label class="field"><span>Joriy parol</span><input name="current" type="password" autocomplete="current-password" required></label>` : ""}
<label class="field"><span>${me.hasPassword ? "Yangi parol" : "Parol oʻrnatish"}</span><input name="next" type="password" autocomplete="new-password" minlength="8" required><small>Kamida 8 belgi. Boshqa qurilmalardagi sessiyalar yopiladi.</small></label>
<button class="btn btn-secondary" type="submit">Parolni yangilash</button></form></div>
<div class="box"><h2>Faol sessiyalar</h2><ul class="list">${sessions.map(s => `<li class="row-item">${icon("user")}<div class="grow"><b>${esc((s.device || "Nomaʼlum qurilma").slice(0, 70))}</b><small>Oxirgi faollik: ${esc(fmtDate(s.lastSeenAt))}${s.current ? " · shu qurilma" : ""}</small></div></li>`).join("")}</ul>
${sessions.length > 1 ? `<button class="btn btn-secondary btn-sm" data-act="revoke">Boshqa qurilmalardan chiqish</button>` : ""}</div>
<div class="box"><h2>Roziliklar</h2><ul class="list">${[["terms", "Foydalanish shartlari"], ["health_data", "Sogʻliq maʼlumotlarini saqlash"], ["statistics", "Anonim statistika"]].map(([k, l]) => `<li class="row-item"><div class="grow"><b>${esc(l)}</b><small>${me.consents[k] ? (me.consents[k].granted ? "Berilgan" : "Berilmagan") + " · versiya " + esc(me.consents[k].version) : "Berilmagan"}</small></div>
${k === "statistics" ? `<button class="btn btn-secondary btn-sm" data-stats="${me.consents.statistics?.granted ? 0 : 1}">${me.consents.statistics?.granted ? "Qaytarib olish" : "Rozilik berish"}</button>` : ""}</li>`).join("")}</ul></div>
<div class="box"><h2>Maʼlumotlarim</h2><p class="muted">Qonun boʻyicha siz barcha maʼlumotlaringizni yuklab olishingiz va hisobni butunlay oʻchirishingiz mumkin.</p>
<div class="actions"><a class="btn btn-secondary" href="/api/me/export">JSON + FHIR formatida yuklab olish</a><button class="btn btn-danger" data-act="delete">Hisobni oʻchirish</button></div></div>
<button class="btn btn-ghost" data-act="logout">${icon("logout")} Chiqish</button>`);
  $("#nf", panel).addEventListener("submit", e => { e.preventDefault(); submitting(e.target, async () => { await api("me", { method: "PATCH", body: { name: e.target.name.value } }); await loadMe(); window.__renderAccount?.(); toast("Saqlandi"); }); });
  $("#pwf", panel).addEventListener("submit", e => { e.preventDefault(); const f = e.target; submitting(f, async () => { await api("me/password", { method: "POST", body: { current: f.current?.value, next: f.next.value } }); f.reset(); toast("Parol yangilandi"); settings(host).then(() => applyScript(host)); }); });
  panel.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.act === "revoke") { await api("me/sessions/revoke-others", { method: "POST" }); toast("Boshqa qurilmalardan chiqildi"); settings(host).then(() => applyScript(host)); }
    if (b.dataset.stats) { await api("me/consents", { method: "POST", body: { terms: true, health: true, statistics: b.dataset.stats === "1" } }); settings(host).then(() => applyScript(host)); }
    if (b.dataset.act === "logout") { await api("auth/logout", { method: "POST" }); await loadMe(); window.__renderAccount?.(); navigate("/"); }
    if (b.dataset.act === "delete") {
      const d = document.createElement("dialog");
      d.innerHTML = `<form class="card" id="df"><h2 style="font-size:22px">Hisobni butunlay oʻchirish</h2><p>Barcha profillar, tekshiruvlar va dorilar oʻchiriladi. Bu amalni qaytarib boʻlmaydi.</p>
${me.hasPassword ? `<label class="field"><span>Parolingiz</span><input name="password" type="password" required></label>` : `<label class="field"><span>Tasdiqlash uchun OCHIRISH deb yozing</span><input name="confirm" required></label>`}
<div class="actions"><button class="btn btn-danger" type="submit">Oʻchirish</button><button class="btn btn-secondary" type="button" data-n>Bekor qilish</button></div></form>`;
      document.body.appendChild(d); applyScript(d); d.showModal();
      d.addEventListener("click", ev => { if (ev.target.closest("[data-n]") || ev.target === d) d.close(); });
      d.addEventListener("close", () => d.remove());
      $("#df", d).addEventListener("submit", ev => { ev.preventDefault(); const f = ev.target; submitting(f, async () => { await api("me", { method: "DELETE", body: { password: f.password?.value, confirm: f.confirm?.value } }); d.close(); await loadMe(); window.__renderAccount?.(); navigate("/"); toast("Hisob oʻchirildi"); }); });
    }
  });
}

const AP_KIND = { shikoyat: "Shikoyat", taklif: "Taklif", savol: "Savol", xato: "Tavsiyada xato" };
const AP_STATUS = { yangi: "Yangi", korib_chiqilmoqda: "Koʻrib chiqilmoqda", javob_berildi: "Javob berildi", yopildi: "Yopildi" };
export { AP_KIND, AP_STATUS };
export async function myAppeals(host) {
  const list = await api("me/appeals");
  shell(host, "murojaatlar", `<div class="panel-head"><h1>Murojaatlarim</h1><a class="btn btn-primary" href="/bemor-huquqlari#murojaat" data-link>Yangi murojaat</a></div>
${list.length ? list.map(a => `<div class="box"><div class="panel-head" style="margin-bottom:8px"><h2 style="margin:0;font-size:18px">${esc(AP_KIND[a.kind])} · <span data-keep>№ ${esc(a.number)}</span></h2><span class="badge-demo" style="background:var(--band);color:var(--brand)">${esc(AP_STATUS[a.status])}</span></div>
<p class="small muted">${esc(fmtDate(a.createdAt))}</p><p style="white-space:pre-wrap">${esc(a.message)}</p>${a.answer ? `<div class="notice"><b>Javob:</b><br><span style="white-space:pre-wrap">${esc(a.answer)}</span></div>` : ""}</div>`).join("")
    : `<p class="empty">Hali murojaat yoʻq. Shikoyat, taklif yoki savolingiz boʻlsa, <a href="/bemor-huquqlari#murojaat" data-link>murojaat yuboring</a>.</p>`}`);
}
