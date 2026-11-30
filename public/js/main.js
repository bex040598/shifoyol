import { $, $$, esc, api, state, loadMe, setRoutes, render, navigate, setLang, lang, setContrast, setSize, store, applyScript, icon, toast, tr, KB } from "./core.js";
import * as P from "./views/pages.js";
import * as H from "./views/home.js";
import * as A from "./views/auth.js";
import { check } from "./views/check.js";
import * as C from "./views/cabinet.js";
import { adminPanel } from "./views/admin.js";

const ROUTES = [
  { re: /^\/$/, view: H.home },
  { re: /^\/tekshiruv$/, view: check, title: "Alomatni tekshirish" },
  { re: /^\/kirish$/, view: A.login, title: "Kirish" },
  { re: /^\/royxatdan-otish$/, view: A.register, title: "Roʻyxatdan oʻtish" },
  { re: /^\/parolni-tiklash$/, view: A.reset, title: "Parolni tiklash" },
  { re: /^\/shifoxonalar$/, view: H.clinics, title: "Shifoxonalar" },
  { re: /^\/qollanma$/, view: H.guideIndex, title: "Alomatlar qoʻllanmasi" },
  { re: /^\/qollanma\/([a-z]+)$/, view: H.guideItem, title: "Qoʻllanma" },
  { re: /^\/haqida$/, view: H.about, title: "Loyiha haqida" },
  { re: /^\/bemor-huquqlari$/, view: P.rights, title: "Bemor huquqlari va murojaat" },
  { re: /^\/shifokorlar$/, view: P.doctors, title: "Shifokorlar uchun" },
  { re: /^\/hamkorlar$/, view: P.partners, title: "Hamkorlar uchun" },
  { re: /^\/maxfiylik$/, view: H.privacy, title: "Maxfiylik siyosati" },
  { re: /^\/shartlar$/, view: H.terms, title: "Foydalanish shartlari" },
  { re: /^\/kabinet$/, view: C.dashboard, auth: true, title: "Kabinet" },
  { re: /^\/kabinet\/tekshiruvlar$/, view: C.history, auth: true, title: "Tekshiruvlar" },
  { re: /^\/kabinet\/tekshiruvlar\/([\w-]+)$/, view: C.assessment, auth: true, title: "Tekshiruv natijasi" },
  { re: /^\/kabinet\/oila$/, view: C.family, auth: true, title: "Oila aʼzolari" },
  { re: /^\/kabinet\/dorilar$/, view: C.meds, auth: true, title: "Dorilar" },
  { re: /^\/kabinet\/murojaatlar$/, view: C.myAppeals, auth: true, title: "Murojaatlarim" },
  { re: /^\/kabinet\/sozlamalar$/, view: C.settings, auth: true, title: "Sozlamalar" },
  { re: /^\/kabinet\/panel$/, view: adminPanel, auth: true, role: ["nurse", "admin"], title: "Hamshira paneli" },
  { re: /.*/, view: H.notFound, title: "Topilmadi" }
];

function renderAccount() {
  const slot = $("#account-slot");
  slot.innerHTML = state.me
    ? `<a class="head-link" href="/kabinet" data-link>${icon("user")}<span>${esc(state.me.name.split(" ")[0])}</span></a>`
    : `<a class="head-link" href="/kirish" data-link>${icon("user")}<span>Kirish</span></a>`;
  applyScript(slot);
}
window.__renderAccount = renderAccount;
window.__applyScript = applyScript;

// Dori eslatmalari: sayt ochiq turganda vaqti kelganda bildirishnoma
let medList = [];
window.__reloadMeds = async () => { medList = state.me ? await api("meds").catch(() => []) : []; };
setInterval(() => {
  if (!medList.length) return;
  const n = new Date(), z = x => String(x).padStart(2, "0"), now = `${z(n.getHours())}:${z(n.getMinutes())}`, key = "sy_med_" + n.toDateString();
  const done = JSON.parse(sessionStorage.getItem(key) || "[]");
  medList.filter(m => m.active && m.times.includes(now) && !done.includes(m.id + now)).forEach(m => {
    done.push(m.id + now); sessionStorage.setItem(key, JSON.stringify(done));
    toast(`Dori ichish vaqti: ${m.name} ${m.dose || ""}`);
    try { navigator.vibrate?.([300, 150, 300]); } catch (e) {}
    try { if (Notification.permission === "granted") navigator.serviceWorker?.ready.then(r => r.showNotification("ShifoYoʻl", { body: tr(`Dori ichish vaqti: ${m.name} ${m.dose || ""}`), icon: "/icons/icon-192.png", tag: m.id + now })); } catch (e) {}
  });
}, 20000);

$$("[data-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
$$("[data-contrast]").forEach(b => b.addEventListener("click", () => setContrast(b.dataset.contrast)));
$$("[data-size]").forEach(b => b.addEventListener("click", () => setSize(b.dataset.size)));
setContrast(store.get("sy_contrast", "normal")); setSize(String(store.get("sy_size", "0")));
$("#menu-btn").addEventListener("click", e => { const nav = $("#nav"); const open = nav.classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", String(open)); });

// Xizmat menyusi: joriy boʻlim belgilanadi; mobil qurilmada «Menyu» tugmasi bilan ochiladi
const SECTION = p => ["/tekshiruv", "/qollanma", "/shifoxonalar", "/bemor-huquqlari", "/kabinet"].find(s => p === s || p.startsWith(s + "/") || (s === "/kabinet" && p.startsWith("/kabinet")));
setRoutes(ROUTES, path => {
  $("#nav").classList.remove("open"); $("#menu-btn").setAttribute("aria-expanded", "false");
  const cur = SECTION(path);
  $$("#nav a").forEach(a => { if (a.getAttribute("href") === cur) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
});

(async () => {
  try { state.config = await api("auth/config"); } catch (e) { state.config = { oneid: "off" }; }
  await loadMe();
  renderAccount();
  window.__reloadMeds();
  $("#build-info").textContent = `Bilim bazasi ${KB.VERSION}`;
  await render();
  setLang(lang);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {});
})();
