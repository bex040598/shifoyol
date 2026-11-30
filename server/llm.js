// Ixtiyoriy: erkin matnni tushunish uchun til modeli. ANTHROPIC_API_KEY boʻlmasa ishlatilmaydi.
// Model faqat roʻyxatdagi alomat kodlarini qaytara oladi; triaj qarorini hech qachon model qabul qilmaydi.
const KB = require("../shared/kb.js");

async function llmParse(text, { apiKey, model, fetchImpl = fetch, timeoutMs = 6000 } = {}) {
  if (!apiKey) return null;
  const ids = KB.COMPLAINTS.map(c => `${c.id}: ${c.name}`).join("\n");
  const system = "Siz tibbiy shikoyatlarni tasniflovchisiz. Foydalanuvchi matni oʻzbek (lotin yoki kirill), rus yoki aralash tilda boʻlishi mumkin. " +
    "Faqat JSON qaytaring: {\"complaints\": [kodlar, eng muhimi birinchi], \"emergency\": true|false}. " +
    "emergency faqat matnda hushdan ketish, nafas olmaslik, kuchli qon ketishi, talvasa, insult belgilari, kuchli koʻkrak ogʻrigʻi yoki oʻziga zarar yetkazish niyati boʻlsa true. " +
    "Tashxis qoʻymang, maslahat bermang. Ruxsat etilgan kodlar:\n" + ids;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: 200, system, messages: [{ role: "user", content: String(text).slice(0, 1000) }] })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = (data.content || []).map(b => b.text || "").join("");
    const json = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
    const valid = new Set(KB.COMPLAINTS.map(c => c.id));
    return { complaints: (json.complaints || []).filter(id => valid.has(id)).slice(0, 3), emergency: json.emergency === true };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { llmParse };
