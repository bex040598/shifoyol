// Umumiy yordamchilar: API, holat, marshrutlash, yozuv (lotin/kirill), ikonlar.
export const KB = window.SY_KB, ENGINE = window.SY_ENGINE, T = window.SY_TRANSLIT, REGIONS = window.SY_REGIONS.REGIONS;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const store = {
  get(k, d, s = localStorage) { try { const v = s.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v, s = localStorage) { try { v === undefined ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

export class ApiError extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
export const state = { me: null, online: null, config: null };

export async function api(path, { method = "GET", body, timeout = 8000 } = {}) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch("/api/" + path, {
      method, signal: ctrl.signal, credentials: "same-origin",
      headers: { ...(body !== undefined ? { "content-type": "application/json" } : {}), ...(method !== "GET" ? { "x-requested-with": "shifoyol" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const data = res.headers.get("content-type")?.includes("json") ? await res.json() : await res.text();
    if (!res.ok) throw new ApiError(res.status, data?.error || "error", data?.message || "Xatolik yuz berdi");
    state.online = true;
    return data;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    state.online = false;
    throw new ApiError(0, "offline", "Server bilan aloqa yoʻq. Internetni tekshiring");
  } finally { clearTimeout(t); }
}

export async function loadMe() {
  try { state.me = await api("me"); } catch (e) { state.me = null; }
  return state.me;
}

/* ---------- til va yozuv: oʻzbek (lotin), oʻzbek (kirill), rus, ingliz ----------
 * Manba matn — oʻzbek lotin. Kirill avtomatik transliteratsiya qilinadi, rus va ingliz tillari
 * lugʻatdan olinadi (/i18n/ru.js, /i18n/en.js). Lugʻatda yoʻq matn oʻzbekcha qoladi va
 * window.__i18nMiss ga yoziladi (test shu orqali qamrovni tekshiradi). */
const LANGS = ["lat", "cyr", "ru", "en"];
const HTML_LANG = { lat: "uz", cyr: "uz-Cyrl", ru: "ru", en: "en" };
const DICT = { ru: window.SY_I18N_RU || { strings: {}, patterns: [] }, en: window.SY_I18N_EN || { strings: {}, patterns: [] } };
for (const d of Object.values(DICT)) d.compiled = (d.patterns || []).map(([re, to]) => [new RegExp("^" + re + "$"), to]);
window.__i18nMiss = new Set();
let saved = store.get("sy_lang", null) || store.get("sy_script", "lat");
export let lang = LANGS.includes(saved) ? saved : "lat";
export let script = lang;
const norm = s => s.replace(/[ʻ‘’`]/g, "ʻ").replace(/ʼ/g, "ʼ");
export function t(s) {
  if (s == null) return s;
  s = String(s);
  if (lang === "lat") return s;
  if (lang === "cyr") return T.toCyr(s);
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
  if (!core || !/[A-Za-zʻʼ]/.test(core)) return s;
  const d = DICT[lang];
  let out = d.strings[core] ?? d.strings[norm(core)];
  if (out === undefined) for (const [re, to] of d.compiled) { const mm = core.match(re); if (mm) { out = core.replace(re, to.replace(/([$%])(\d)/g, (_, k, i) => k === "$" ? t(mm[i]) : mm[i])); break; } }
  if (out === undefined) { window.__i18nMiss.add(core); return s; }
  return m[1] + out + m[3];
}
export const tr = t;
export function applyScript(root = document.body) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement?.closest("[data-keep],script,style,textarea,pre.raw,pre.summary") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  let n; while ((n = w.nextNode())) {
    if (n.__uz === undefined || (n.nodeValue !== n.__uz && n.nodeValue !== n.__out)) n.__uz = n.nodeValue;
    n.__out = t(n.__uz); if (n.nodeValue !== n.__out) n.nodeValue = n.__out;
  }
  for (const el of root.querySelectorAll ? root.querySelectorAll("[placeholder],[aria-label],[title]") : []) {
    if (el.closest("[data-keep]")) continue;
    for (const a of ["placeholder", "aria-label", "title"]) if (el.hasAttribute(a)) { const k = "uz_" + a.replace("-", ""); if (!el.dataset[k]) el.dataset[k] = el.getAttribute(a); el.setAttribute(a, t(el.dataset[k])); }
  }
  if (root === document.body) document.title = t(document.__uzTitle || document.title);
}
export const applyLang = applyScript;
export function setLang(l) {
  lang = script = LANGS.includes(l) ? l : "lat"; store.set("sy_lang", lang);
  document.documentElement.lang = HTML_LANG[lang];
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  applyScript(document.body);
}
export const setScript = setLang;
export function setContrast(c) {
  if (c === "strong") document.documentElement.dataset.contrast = "strong"; else delete document.documentElement.dataset.contrast;
  store.set("sy_contrast", c);
  $$("button[data-contrast]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.contrast === c)));
}
export function setSize(n) {
  if (n === "0") delete document.documentElement.dataset.size; else document.documentElement.dataset.size = n;
  store.set("sy_size", n);
  $$("button[data-size]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.size === n)));
}

/* ---------- Tervisekassa uslubidagi sahifa banneri va hujjat sarlavhasi ---------- */
/* Mazmun sahifalari GOV.UK tartibida: non ushoqlari → sarlavha (ustida boʻlim nomi) → mundarija → matn.
   pageHero endi alohida banner chizmaydi: uning boʻlim nomi va ichki havolalari docHead ichida chiqadi. */
let heroCtx = null;
export function pageHero({ disc, tabs = [] }) { heroCtx = { disc, tabs }; return ""; }
export function docHead({ crumbs = [], title, updated }) {
  const h = heroCtx; heroCtx = null;
  const caption = h && h.disc && h.disc !== title ? `<span class="caption">${esc(h.disc)}</span>` : "";
  const inPage = (h?.tabs || []).filter(([href]) => href.startsWith("#"));
  const links = (h?.tabs || []).filter(([href]) => !href.startsWith("#"));
  const back = [...crumbs].reverse().find(([hr]) => hr)?.[0] || "/";
  return `<nav class="crumbs" aria-label="Siz shu yerdasiz"><ol><li><a href="/" data-link>Bosh panel</a></li>${crumbs.filter(([, l]) => l !== "Fuqarolar uchun").map(([hr, l]) => `<li>${hr ? `<a href="${hr}" data-link>${esc(l)}</a>` : esc(l)}</li>`).join("")}</ol></nav>
<div class="page-head"><a class="back-btn" href="${back}" data-link aria-label="Orqaga">${icon("back")}</a><div>${caption}<h1>${esc(title)}</h1></div></div>${updated ? `<p class="updated">Oxirgi yangilanish: ${esc(updated)}</p>` : ""}
${inPage.length ? `<nav class="contents" aria-label="Mundarija"><h2>Mundarija</h2><ol>${inPage.map(([hr, l]) => `<li><a href="${hr}">${esc(l)}</a></li>`).join("")}</ol></nav>` : ""}
${links.length ? `<ul class="related-inline">${links.map(([hr, l]) => `<li><a href="${hr}" data-link>${esc(l)}</a></li>`).join("")}</ul>` : ""}`;
}

export function toast(msg) {
  const t = $("#toast"); t.textContent = tr(msg); t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 5000);
}

/* ---------- marshrutlash ---------- */
let routes = [], onNavigate = () => {};
export function setRoutes(r, cb) { routes = r; onNavigate = cb; }
export function navigate(path, { replace = false } = {}) {
  if (path !== location.pathname + location.search) history[replace ? "replaceState" : "pushState"]({}, "", path);
  render();
}
export async function render() {
  const path = location.pathname;
  for (const r of routes) {
    const m = path.match(r.re);
    if (!m) continue;
    if (r.auth && !state.me) { navigate("/kirish?keyin=" + encodeURIComponent(location.pathname + location.search), { replace: true }); return; }
    if (r.role && !(state.me && r.role.includes(state.me.role))) { navigate("/kabinet", { replace: true }); return; }
    // Har bir sahifa yangi konteynerga chiziladi, shunda oldingi sahifaning hodisa tinglovchilari qolib ketmaydi
    const main = $("#main"), host = document.createElement("div");
    main.replaceChildren(host);
    document.__uzTitle = (r.title ? r.title + " — " : "") + "ShifoYoʻl"; document.title = t(document.__uzTitle);
    onNavigate(path);
    try { await r.view(host, ...m.slice(1)); } catch (e) { console.error(e); host.innerHTML = `<div class="wrap section"><h1>Xatolik</h1><p>${esc(e.message)}</p><a class="btn btn-primary" href="/" data-link>Bosh sahifa</a></div>`; }
    applyScript(main);
    if (!location.hash) window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
    return;
  }
}
document.addEventListener("click", e => {
  const a = e.target.closest("a[data-link]");
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
  e.preventDefault(); navigate(a.getAttribute("href"));
});
window.addEventListener("popstate", () => render());

/* ---------- formatlash ---------- */
export const LEVEL_COLOR = { 5: "var(--l5)", 4: "var(--l4)", 3: "var(--l3)", 2: "var(--l2)", 1: "var(--l1)" };
export const LEVEL_SHORT = { 5: "103", 4: "1–2 soat", 3: "Bugun", 2: "1–3 kun", 1: "Uyda" };
export const fmtDate = s => { if (!s) return ""; const d = new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z"); return d.toLocaleString("uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); };
export const RELATION_LABEL = { men: "Men", farzand: "Farzandim", "ota-ona": "Ota-onam", turmush: "Turmush oʻrtogʻim", "aka-uka": "Aka-uka, opa-singil", boshqa: "Boshqa" };
export const ageLabel = id => KB.AGE_GROUPS.find(a => a.id === id)?.label || "Yosh koʻrsatilmagan";
export const initials = n => String(n || "?").trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();

export function formError(form, msg) {
  let el = form.querySelector(".err[data-form-err]");
  if (!el) { el = document.createElement("p"); el.className = "err"; el.dataset.formErr = ""; el.setAttribute("role", "alert"); form.appendChild(el); }
  el.textContent = tr(msg || ""); el.hidden = !msg;
}
export async function submitting(form, fn) {
  const btn = form.querySelector("[type=submit]"); if (btn) btn.disabled = true;
  formError(form, "");
  try { await fn(); } catch (e) { formError(form, e.message); } finally { if (btn) btn.disabled = false; }
}

/* ---------- ikonlar (chiziqli, 24px) ---------- */
const P = {
  check: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/><path d="M8.5 12h2l1.2-2.5 1.6 5 1.2-2.5h1"/>',
  pin: '<path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  pill: '<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-30 12 12)"/><path d="M9.5 7.7l4.9 8.6"/>',
  family: '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M2.5 20c.5-4 3-6 5.5-6s5 2 5.5 6M13.5 20c.4-3 2-4.6 3.5-4.6s3.1 1.6 3.5 4.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  home: '<path d="M4 11l8-6.5 8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  alert: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  phone: '<path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A16 16 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  steth: '<path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M10 13v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="11" r="2"/>',
  hospital: '<path d="M4 21V6l8-3 8 3v15z"/><path d="M12 8v6M9 11h6M10 21v-4h4v4"/>',
  scale: '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
};
export const icon = (name, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ""}</svg>`;
