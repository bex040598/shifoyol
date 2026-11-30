// Kirish, roʻyxatdan oʻtish (telefon + SMS kod), parolni tiklash. OneID — tavsiya etilgan usul.
import { $, esc, api, state, loadMe, navigate, submitting, icon, applyScript, store, formError, tr } from "../core.js";

const after = () => new URLSearchParams(location.search).get("keyin") || "/kabinet";
const safeAfter = () => { const a = after(); return a.startsWith("/") && !a.startsWith("//") ? a : "/kabinet"; };
const oneidBlock = () => state.config?.oneid === "off" ? "" : `
  <a class="btn btn-oneid btn-block btn-lg" href="/api/auth/oneid/start"><b>ID</b><span>OneID orqali kirish<br><small class="muted" style="font-weight:400">Mobile-ID, ERI yoki login (id.egov.uz)</small></span></a>
  ${state.config?.oneid === "mock" ? `<p class="tiny muted" style="margin-top:8px">Demo rejim: haqiqiy OneID kaliti olinguncha sinov sahifasi ochiladi.</p>` : ""}
  <div class="divider">yoki telefon raqami bilan</div>`;
const pwField = (id, label, auto, hint) => `<label class="field"><span>${label}</span><div class="pw"><input id="${id}" type="password" autocomplete="${auto}" required minlength="8" maxlength="128"><button type="button" class="btn btn-ghost btn-sm" data-toggle="${id}">Koʻrsatish</button></div>${hint ? `<small>${hint}</small>` : ""}</label>`;
const phoneField = `<label class="field"><span>Telefon raqami</span><input id="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+998 90 123 45 67" required></label>`;

function bindToggles(root) {
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-toggle]"); if (!b) return;
    const inp = $("#" + b.dataset.toggle, root); const show = inp.type === "password";
    inp.type = show ? "text" : "password"; b.textContent = tr(show ? "Yashirish" : "Koʻrsatish");
  });
}
// Telefonni yozish paytida formatlash: +998 90 123 45 67
function bindPhone(root) {
  const el = $("#phone", root); if (!el) return;
  el.addEventListener("input", () => {
    let d = el.value.replace(/\D/g, ""); if (d.startsWith("998")) d = d.slice(3); d = d.slice(0, 9);
    const p = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
    el.value = "+998" + (p.length ? " " + p.join(" ") : "");
  });
  el.addEventListener("focus", () => { if (!el.value) el.value = "+998 "; });
}

async function finishLogin() {
  await loadMe();
  window.__renderAccount?.();
  navigate(safeAfter(), { replace: true });
}

export async function login(main) {
  if (state.me) return navigate("/kabinet", { replace: true });
  const err = new URLSearchParams(location.search).get("xato");
  main.innerHTML = `<div class="auth-wrap"><div class="auth-card">
  <div class="tabs-switch"><a href="/kirish${location.search}" data-link aria-current="page">Kirish</a><a href="/royxatdan-otish${location.search}" data-link>Roʻyxatdan oʻtish</a></div>
  <h1 style="font-size:28px">Shaxsiy kabinetga kirish</h1>
  ${err ? `<div class="notice danger">${err === "oneid_off" ? "OneID orqali kirish hozircha sozlanmagan." : "OneID orqali kirishda xatolik. Qayta urinib koʻring."}</div>` : ""}
  ${oneidBlock()}
  <form id="f" novalidate>${phoneField}${pwField("password", "Parol", "current-password")}
    <button class="btn btn-primary btn-block btn-lg" type="submit">Kirish</button></form>
  <p class="small" style="margin-top:16px"><a href="/parolni-tiklash" data-link>Parolni unutdingizmi?</a></p>
  <p class="small muted">Tekshiruvni kirmasdan ham oʻtkazishingiz mumkin: <a href="/tekshiruv" data-link>alomatni tekshirish</a>.</p>
</div></div>`;
  bindToggles(main); bindPhone(main);
  $("#f", main).addEventListener("submit", e => {
    e.preventDefault();
    submitting(e.target, async () => { await api("auth/login", { method: "POST", body: { phone: $("#phone", main).value, password: $("#password", main).value } }); await finishLogin(); });
  });
}

function otpStep(main, { otpId, demoCode, phone, onVerify, onResend, title }) {
  main.querySelector(".auth-card").innerHTML = `
  <p><button class="btn btn-ghost btn-sm" id="back">← Orqaga</button></p>
  <h1 style="font-size:28px">${title}</h1>
  <p>${esc(phone)} raqamiga 6 xonali kod yuborildi. Kod 5 daqiqa amal qiladi.</p>
  ${demoCode ? `<div class="notice warn"><span class="badge-demo">DEMO</span> SMS provayder ulanmagan. Sinov kodi: <b data-keep>${esc(demoCode)}</b></div>` : ""}
  <form id="otp-f" novalidate><label class="field"><span>SMS kod</span><input id="code" class="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="\\d{6}" required></label>
  <div id="extra"></div>
  <button class="btn btn-primary btn-block btn-lg" type="submit">Tasdiqlash</button></form>
  <p class="small" style="margin-top:14px"><button class="btn btn-ghost btn-sm" id="resend" disabled>Kodni qayta yuborish (<span id="sec">60</span>)</button></p>`;
  applyScript(main);
  let s = 60; const tick = setInterval(() => { s--; const el = $("#sec", main); if (el) el.textContent = s; if (s <= 0) { clearInterval(tick); const b = $("#resend", main); if (b) { b.disabled = false; b.textContent = tr("Kodni qayta yuborish"); } } }, 1000);
  $("#code", main).focus();
  $("#back", main).addEventListener("click", () => { clearInterval(tick); location.reload(); });
  $("#resend", main).addEventListener("click", async () => { clearInterval(tick); try { await onResend(); } catch (e) { formError($("#otp-f", main), e.message); } });
  $("#otp-f", main).addEventListener("submit", e => { e.preventDefault(); submitting(e.target, () => onVerify($("#code", main).value.trim(), main)); });
  return { otpId };
}

export async function register(main) {
  if (state.me) return navigate("/kabinet", { replace: true });
  main.innerHTML = `<div class="auth-wrap"><div class="auth-card">
  <div class="tabs-switch"><a href="/kirish${location.search}" data-link>Kirish</a><a href="/royxatdan-otish${location.search}" data-link aria-current="page">Roʻyxatdan oʻtish</a></div>
  <h1 style="font-size:28px">Roʻyxatdan oʻtish</h1>
  <p class="muted">Kabinetda oila aʼzolari profillari, tekshiruvlar tarixi va dori eslatmalari saqlanadi.</p>
  ${oneidBlock()}
  <form id="f" novalidate>
    <label class="field"><span>Ismingiz</span><input id="name" autocomplete="given-name" maxlength="60" required></label>
    ${phoneField}
    ${pwField("password", "Parol", "new-password", "Kamida 8 belgi. Oddiy parollardan (12345678) foydalanmang.")}
    <label class="check"><input type="checkbox" id="c-terms" required><span><b>Majburiy.</b> <a href="/shartlar" target="_blank">Foydalanish shartlari</a> bilan tanishdim: ShifoYoʻl tashxis qoʻymaydi va favqulodda holatda 103 ga qoʻngʻiroq qilish kerak.</span></label>
    <label class="check"><input type="checkbox" id="c-health" required><span><b>Majburiy.</b> Sogʻligʻim haqidagi maʼlumotlar yoʻnaltirish berish uchun <a href="/maxfiylik" target="_blank">maxfiylik siyosatiga</a> muvofiq shifrlangan holda saqlanishiga roziman.</span></label>
    <label class="check"><input type="checkbox" id="c-stats"><span>Ixtiyoriy. Anonim statistika (alomat turi, tuman) tumandagi kasalliklar tarqalishini kuzatish uchun ishlatilishiga roziman.</span></label>
    <button class="btn btn-primary btn-block btn-lg" type="submit">SMS kod olish</button>
  </form></div></div>`;
  bindToggles(main); bindPhone(main);
  $("#f", main).addEventListener("submit", e => {
    e.preventDefault();
    const body = { name: $("#name", main).value, phone: $("#phone", main).value, password: $("#password", main).value, consents: { terms: $("#c-terms", main).checked, health: $("#c-health", main).checked, statistics: $("#c-stats", main).checked } };
    submitting(e.target, async () => {
      if (!body.consents.terms || !body.consents.health) throw new Error("Davom etish uchun ikkita majburiy rozilikni belgilang");
      let r = await api("auth/register/start", { method: "POST", body });
      const ctx = { otpId: r.otpId };
      otpStep(main, {
        ...r, phone: body.phone, title: "Telefon raqamini tasdiqlang",
        onResend: async () => { const n = await api("auth/register/start", { method: "POST", body }); ctx.otpId = n.otpId; register(main); },
        onVerify: async code => { await api("auth/register/verify", { method: "POST", body: { otpId: ctx.otpId, code } }); store.set("sy_welcome", 1, sessionStorage); await finishLogin(); }
      });
    });
  });
}

export async function reset(main) {
  main.innerHTML = `<div class="auth-wrap"><div class="auth-card">
  <h1 style="font-size:28px">Parolni tiklash</h1>
  <p class="muted">Roʻyxatdan oʻtgan telefon raqamingizga SMS kod yuboramiz.</p>
  <form id="f" novalidate>${phoneField}<button class="btn btn-primary btn-block btn-lg" type="submit">Kod olish</button></form>
  <p class="small" style="margin-top:16px"><a href="/kirish" data-link>← Kirish sahifasiga qaytish</a></p></div></div>`;
  bindPhone(main);
  $("#f", main).addEventListener("submit", e => {
    e.preventDefault();
    const phone = $("#phone", main).value;
    submitting(e.target, async () => {
      const r = await api("auth/reset/start", { method: "POST", body: { phone } });
      otpStep(main, {
        ...r, phone, title: "Yangi parol oʻrnatish",
        onResend: async () => reset(main),
        onVerify: async (code, m) => {
          const pw = $("#newpw", m).value;
          await api("auth/reset/verify", { method: "POST", body: { otpId: r.otpId, code, password: pw } });
          await finishLogin();
        }
      });
      $("#extra", main).innerHTML = pwField("newpw", "Yangi parol", "new-password", "Kamida 8 belgi");
      applyScript($("#extra", main)); bindToggles(main);
    });
  });
}
