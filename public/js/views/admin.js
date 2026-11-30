// Hamshira paneli: anonim statistika va tumanlar boʻyicha sindromik kuzatuv.
import { $, esc, api, state, KB, REGIONS, LEVEL_COLOR, LEVEL_SHORT, applyScript, toast, submitting } from "../core.js";
import { shell, AP_KIND, AP_STATUS } from "./cabinet.js";

const NAME = id => id === null ? "Favqulodda belgi" : KB.COMPLAINTS.find(c => c.id === id)?.name || id;
const AGE = id => KB.AGE_GROUPS.find(a => a.id === id)?.label || "Koʻrsatilmagan";
const CH = { mehmon: "Roʻyxatdan oʻtmagan", kabinet: "Kabinet orqali" };
const bars = (rows, label, color) => { const max = Math.max(1, ...rows.map(r => r.n)); return rows.map(r => `<div class="bar"><span>${esc(label(r))}</span><i style="width:${(r.n / max * 100).toFixed(1)}%;${color ? "background:" + color(r) : ""}"></i><span>${r.n}</span></div>`).join("") || `<p class="muted">Maʼlumot yoʻq</p>`; };

export async function adminPanel(host) {
  const params = new URLSearchParams(location.search);
  const days = params.get("kun") || "14", region = params.get("hudud") || "";
  const [d, appeals] = await Promise.all([api(`admin/summary?days=${days}${region ? "&region=" + region : ""}`), api("admin/appeals")]);
  const em = d.byLevel.find(l => l.level === 5)?.n || 0, urgent = d.byLevel.filter(l => l.level >= 4).reduce((a, b) => a + b.n, 0);
  const fb = d.feedback.n ? Math.round(100 * d.feedback.helpful / d.feedback.n) + "%" : "—";
  const panel = shell(host, "panel", `<div class="panel-head"><div><h1>Hamshira paneli</h1><p class="muted" style="margin:6px 0 0">Anonim, umumlashtirilgan maʼlumot. Ism va telefon koʻrinmaydi.</p></div>
<form id="flt" class="actions" style="margin:0"><select name="hudud" style="max-width:240px"><option value="">Barcha hududlar</option>${REGIONS.map(r => `<option value="${r.id}" ${region === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select>
<select name="kun" style="max-width:160px">${[7, 14, 30, 90].map(n => `<option value="${n}" ${String(n) === days ? "selected" : ""}>Oxirgi ${n} kun</option>`).join("")}</select></form></div>
${d.signals.length ? d.signals.map(s => `<div class="alert" style="background:#fdecef">⚠<div><b>Signal: ${esc(s.district)} — ${esc(NAME(s.complaint === "favqulodda" ? null : s.complaint))}</b><p class="small" style="margin:4px 0 0">Bugun ${s.today} ta murojaat; oldingi 14 kunda oʻrtacha ${s.baseline}, chegara ${s.threshold}. Tuman SES va poliklinika bilan bogʻlaning.</p></div></div>`).join("")
    : `<div class="notice">Bugun hech bir tumanda odatdagidan keskin koʻp murojaat kuzatilmadi.</div>`}
<div class="kpis"><div><small>Jami murojaat</small><b>${d.total}</b></div><div><small>103 ga yoʻnaltirilgan</small><b style="color:var(--red)">${em}</b></div><div><small>Shoshilinch (4–5)</small><b>${urgent}</b></div><div><small>Foydali deb baholangan</small><b>${fb}</b></div></div>
<div class="box"><h2>Kunlar boʻyicha</h2><div class="fig"><svg id="line" role="img" aria-label="Kunlik murojaatlar"></svg></div><p class="tiny muted">Qizil nuqta — shu kuni 103 ga yoʻnaltirilgan murojaat boʻlgan.</p></div>
<div class="grid2" style="gap:16px"><div class="box"><h2>Shikoyatlar</h2>${bars(d.byComplaint, r => NAME(r.complaint))}</div>
<div class="box"><h2>Yoʻnaltirish darajasi</h2>${bars([...d.byLevel].sort((a, b) => b.level - a.level), r => LEVEL_SHORT[r.level], r => LEVEL_COLOR[r.level])}</div>
<div class="box"><h2>Tumanlar</h2><table class="data"><thead><tr><th>Tuman</th><th class="num">Jami</th><th class="num">Shoshilinch</th></tr></thead><tbody>${d.byDistrict.map(r => `<tr><td>${esc(REGIONS.find(x => x.id === r.district)?.name || r.district)}</td><td class="num">${r.n}</td><td class="num">${r.urgent}</td></tr>`).join("") || `<tr><td colspan="3" class="muted">Maʼlumot yoʻq</td></tr>`}</tbody></table></div>
<div class="box"><h2>Yosh guruhlari</h2>${bars(d.byAge, r => AGE(r.age))}<h2 style="margin-top:20px">Kanal</h2>${bars(d.byChannel, r => CH[r.channel] || r.channel)}</div></div>
<div class="box"><h2>24 soatdan keyingi natija</h2>${bars(d.followups, r => ({ yaxshilandi: "Yaxshilandi", shifokorga_bordi: "Shifokorga bordi", tez_yordam: "Tez yordam chaqirdi", yomonlashdi: "Yomonlashdi", bormadi: "Hech qayerga bormadi" })[r.outcome] || r.outcome)}</div>
<div class="box" id="appeals"><h2>Murojaatlar</h2>${appeals.length ? appeals.map(a => `<details class="faq"><summary>${esc(AP_KIND[a.kind])} · <span data-keep>№ ${esc(a.number)}</span> — ${esc(AP_STATUS[a.status])}</summary>
<p class="small">${esc(a.name)}${a.phone ? " · " + esc(a.phone) : ""}${a.email ? " · " + esc(a.email) : ""}${a.institution ? " · " + esc(a.institution) : ""}</p><p style="white-space:pre-wrap;color:var(--text)">${esc(a.message)}</p>
<form class="ap-f" data-id="${esc(a.id)}"><label class="field"><span>Javob</span><textarea name="answer" maxlength="3000">${esc(a.answer || "")}</textarea></label>
<div class="actions"><select name="status" aria-label="Holat">${Object.entries(AP_STATUS).map(([k, v]) => `<option value="${k}" ${a.status === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select><button class="btn btn-primary btn-sm" type="submit">Saqlash</button></div></form></details>`).join("") : `<p class="muted">Murojaat yoʻq</p>`}</div>
${d.users ? `<div class="box"><h2>Foydalanuvchilar</h2><p>Jami: <b>${d.users.n}</b>, shundan OneID orqali: <b>${d.users.oneid || 0}</b></p>
<form id="rf" class="actions"><input name="phone" placeholder="+998 90 123 45 67" style="max-width:220px" required><select name="role" style="max-width:180px"><option value="nurse">Hamshira</option><option value="admin">Administrator</option><option value="user">Oddiy foydalanuvchi</option></select><button class="btn btn-secondary" type="submit">Rolni oʻzgartirish</button></form></div>` : ""}`);
  $("#flt", panel).addEventListener("change", e => { const f = e.currentTarget; history.replaceState({}, "", `/kabinet/panel?kun=${f.kun.value}${f.hudud.value ? "&hudud=" + f.hudud.value : ""}`); adminPanel(host).then(() => applyScript(host)); });
  $("#rf", panel)?.addEventListener("submit", e => { e.preventDefault(); const f = e.target; submitting(f, async () => { await api("admin/roles", { method: "POST", body: { phone: f.phone.value, role: f.role.value } }); toast("Rol oʻzgartirildi"); f.reset(); }); });
  panel.addEventListener("submit", e => {
    const f = e.target.closest(".ap-f"); if (!f) return; e.preventDefault();
    submitting(f, async () => { await api("admin/appeals/" + f.dataset.id, { method: "PATCH", body: { status: f.status.value, answer: f.answer.value || null } }); toast("Saqlandi"); });
  });
  const svg = $("#line", panel);
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight, pad = { l: 34, r: 12, t: 12, b: 26 }, rows = d.byDay;
    if (!W) return;
    if (!rows.length) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">Maʼlumot yoʻq</text>`; return; }
    const max = Math.max(1, ...rows.map(r => r.n)), x = i => pad.l + (W - pad.l - pad.r) * (rows.length === 1 ? .5 : i / (rows.length - 1)), y = v => H - pad.b - (H - pad.t - pad.b) * v / max;
    const ticks = [...new Set([0, Math.round(max / 2), max])].map(v => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="#d6e0e4"/><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("");
    const step = Math.max(1, Math.ceil(rows.length / (W < 520 ? 4 : 8)));
    const xl = rows.map((r, i) => i % step === 0 || i === rows.length - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(r.day.slice(5))}</text>` : "").join("");
    const area = `<path d="M${x(0)},${y(0)} ${rows.map((r, i) => `L${x(i)},${y(r.n)}`).join(" ")} L${x(rows.length - 1)},${y(0)}Z" fill="#0b5b6b" opacity=".08"/>`;
    const line = `<polyline points="${rows.map((r, i) => `${x(i)},${y(r.n)}`).join(" ")}" fill="none" stroke="#0b5b6b" stroke-width="2.5" stroke-linejoin="round"/>`;
    const dots = rows.map((r, i) => r.emergency ? `<circle cx="${x(i)}" cy="${y(r.n)}" r="5" fill="#c8102e"><title>${r.emergency} ta 103</title></circle>` : "").join("");
    svg.innerHTML = ticks + xl + area + line + dots;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg);
}
