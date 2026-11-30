// SMS yuborish. "console" — ishlab chiqish uchun (kod server jurnaliga yoziladi), "eskiz" — Eskiz.uz orqali.
function createSms(cfg, { fetchImpl = fetch, log = console } = {}) {
  let eskizToken = null;
  async function eskizAuth() {
    const body = new URLSearchParams({ email: cfg.eskizEmail, password: cfg.eskizPassword });
    const r = await fetchImpl("https://notify.eskiz.uz/api/auth/login", { method: "POST", body });
    if (!r.ok) throw new Error("Eskiz: autentifikatsiya xatosi " + r.status);
    eskizToken = (await r.json()).data.token;
  }
  return {
    provider: cfg.provider,
    async send(phone, text) {
      if (cfg.provider === "eskiz") {
        if (!eskizToken) await eskizAuth();
        const body = new URLSearchParams({ mobile_phone: phone.replace("+", ""), message: text, from: cfg.eskizFrom });
        let r = await fetchImpl("https://notify.eskiz.uz/api/message/sms/send", { method: "POST", headers: { authorization: "Bearer " + eskizToken }, body });
        if (r.status === 401) { await eskizAuth(); r = await fetchImpl("https://notify.eskiz.uz/api/message/sms/send", { method: "POST", headers: { authorization: "Bearer " + eskizToken }, body }); }
        if (!r.ok) throw new Error("Eskiz: SMS yuborilmadi " + r.status);
        return;
      }
      log.info(`[SMS → ${phone}] ${text}`);
    }
  };
}
module.exports = { createSms };
