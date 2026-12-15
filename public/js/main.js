import { $, $$, esc, api, state, loadMe, setRoutes, render, navigate, setLang, lang, setContrast, setSize, store, applyScript, icon, toast, tr, KB, initials } from "./core.js";
import * as P from "./views/pages.js";
import * as H from "./views/home.js";
import * as A from "./views/auth.js";
import { check } from "./views/check.js";
import * as C from "./views/cabinet.js";
import { adminPanel } from "./views/admin.js";
import { mentor } from "./views/mentor.js";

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
  { re: /^\/mentor-tekshiruvi$/, view: mentor, title: "Mentor tekshiruvi" },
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
    ? `<a class="head-link" href="/kabinet" data-link aria-label="Shaxsiy kabinet"><span class="ava" aria-hidden="true">${esc(initials(state.me.name))}</span><span class="nm">${esc(state.me.name.split(" ")[0])}</span></a>`
    : `<a class="head-link guest" href="/kirish" data-link aria-label="Kirish">${icon("user")}<span>Kirish</span></a>`;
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
// Mobil: chap panel (rail + boʻlim menyusi) yon tortma sifatida ochiladi
const closeNav = () => { $("#nav").classList.remove("open"); document.body.classList.remove("nav-open"); $("#scrim").hidden = true; $("#menu-btn").setAttribute("aria-expanded", "false"); };
$("#menu-btn").addEventListener("click", () => {
  const open = $("#nav").classList.toggle("open"); document.body.classList.toggle("nav-open", open);
  $("#scrim").hidden = !open; $("#menu-btn").setAttribute("aria-expanded", String(open));
});
$("#scrim").addEventListener("click", closeNav);
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeNav(); $("#prefs").open = false; } });
document.addEventListener("click", e => { if (!e.target.closest("#prefs")) $("#prefs").open = false; });
$("#top-search").addEventListener("submit", e => { e.preventDefault(); const q = $("#top-q").value.trim(); navigate("/qollanma" + (q ? "?q=" + encodeURIComponent(q) : "")); });

// Boʻlim menyusi (Atlas 2.0 tuzilishi): har bir boʻlim oʻz roʻyxatiga ega
const INFO = [["/bemor-huquqlari", "Bemor huquqlari va murojaat"], ["/shifoxonalar", "Yaqin shifoxonalar"], ["/haqida", "Loyiha haqida"], ["/shifokorlar", "Shifokorlar uchun"], ["/hamkorlar", "Hamkorlar uchun"], ["/maxfiylik", "Maxfiylik siyosati"], ["/shartlar", "Foydalanish shartlari"]];
function subnavFor(path) {
  if (path.startsWith("/kabinet")) {
    const l = [["/kabinet", "Bosh sahifa"], ["/kabinet/tekshiruvlar", "Tekshiruvlar"], ["/kabinet/oila", "Oila aʼzolari"], ["/kabinet/dorilar", "Dorilar"], ["/kabinet/murojaatlar", "Murojaatlarim"], ["/kabinet/sozlamalar", "Sozlamalar"]];
    if (state.me && ["nurse", "admin"].includes(state.me.role)) l.push(["/kabinet/panel", "Hamshira paneli"]);
    return ["Shaxsiy kabinet", l];
  }
  if (path.startsWith("/qollanma")) return ["Alomatlar A–Z", [["/qollanma", "Barcha alomatlar"], ...KB.COMPLAINTS.map(c => ["/qollanma/" + c.id, c.name])]];
  if (["/kirish", "/royxatdan-otish", "/parolni-tiklash"].includes(path)) return ["Kirish", [["/kirish", "Kirish"], ["/royxatdan-otish", "Roʻyxatdan oʻtish"], ["/parolni-tiklash", "Parolni tiklash"]]];
  if (INFO.some(([h]) => h === path)) return ["Maʼlumot", INFO];
  return ["Bosh panel", [["/", "Bosh panel"], ["/tekshiruv", "Alomatni tekshirish"], ["/qollanma", "Alomatlar A–Z"], ["/shifoxonalar", "Yaqin shifoxonalar"], ["/bemor-huquqlari", "Bemor huquqlari"], ["/kabinet", "Shaxsiy kabinet"]]];
}
export function setSubnav(title, html) {
  $("#subnav-body").innerHTML = `<p class="sub-t">${esc(title)}</p>${html}`; applyScript($("#subnav-body"));
}
window.__setSubnav = setSubnav;
function drawSubnav(path) {
  if (path === "/tekshiruv") return; // tekshiruv sahifasi bosqichlarini oʻzi chizadi
  const [title, links] = subnavFor(path);
  const cur = links.map(([h]) => h).filter(h => path === h || (h !== "/" && h !== "/kabinet" && h !== "/qollanma" && path.startsWith(h + "/"))).sort((a, b) => b.length - a.length)[0];
  setSubnav(title, `<ul class="sub-list">${links.map(([h, l]) => `<li><a href="${h}" data-link${h === cur ? ' aria-current="page"' : ""}>${esc(l)}</a></li>`).join("")}</ul>`);
}

const SEC = ["/tekshiruv", "/qollanma", "/shifoxonalar", "/bemor-huquqlari", "/kabinet", "/haqida"];
setRoutes(ROUTES, path => {
  closeNav();
  const cur = path === "/" ? "/" : SEC.find(s => path === s || path.startsWith(s + "/"));
  $$("#nav a[data-sec]").forEach(a => { if (a.dataset.sec === cur) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const r = ROUTES.find(r => r.re.test(path));
  $("#page-tab-t").textContent = r && r.title ? r.title : "Bosh panel";
  drawSubnav(path);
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
