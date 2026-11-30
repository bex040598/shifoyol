/*
 * OneID (id.egov.uz) — Oʻzbekiston yagona identifikatsiya tizimi bilan OAuth 2.0 integratsiyasi.
 * client_id va client_secret OneID operatori bilan tuzilgan shartnomadan keyin beriladi.
 * Parametr nomlari (one_code, one_authorization_code, one_access_token_identify) OneID integratsiya
 * yoʻriqnomasiga muvofiq; shartnoma vaqtida berilgan hujjat bilan solishtirib tekshiring.
 * ONEID_MOCK=1 boʻlsa, haqiqiy OneID oʻrniga belgilangan demo-sahifa ishlaydi.
 */
function createOneId(cfg, { fetchImpl = fetch } = {}) {
  const configured = Boolean(cfg.clientId && cfg.clientSecret);
  const mode = configured ? "live" : cfg.mock ? "mock" : "off";

  function authorizeUrl({ redirectUri, state }) {
    if (mode === "mock") return `/api/auth/oneid/mock?state=${encodeURIComponent(state)}`;
    const q = new URLSearchParams({ response_type: "one_code", client_id: cfg.clientId, redirect_uri: redirectUri, scope: cfg.scope, state });
    return `${cfg.authUrl}?${q}`;
  }

  async function post(params) {
    const r = await fetchImpl(cfg.authUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(params) });
    if (!r.ok) throw new Error("OneID javobi: " + r.status);
    return r.json();
  }

  // Kod -> access_token -> foydalanuvchi maʼlumotlari. Natija ichki koʻrinishga keltiriladi.
  async function identify({ code, redirectUri }) {
    if (mode === "mock") {
      if (!/^mock-[a-z0-9-]{4,60}$/.test(code)) throw new Error("Demo OneID kodi notoʻgʻri");
      const [, , sex, year] = code.split("-");
      return { pin: "DEMO" + code, firstName: "Demo", lastName: "Foydalanuvchi", phone: null, birthDate: `${/^\d{4}$/.test(year) ? year : "1985"}-06-15`, sex: sex === "f" ? "f" : "m" };
    }
    if (mode !== "live") throw new Error("OneID sozlanmagan");
    const tok = await post({ grant_type: "one_authorization_code", client_id: cfg.clientId, client_secret: cfg.clientSecret, code, redirect_uri: redirectUri });
    if (!tok.access_token) throw new Error("OneID: access_token olinmadi");
    const u = await post({ grant_type: "one_access_token_identify", client_id: cfg.clientId, client_secret: cfg.clientSecret, access_token: tok.access_token, scope: tok.scope || cfg.scope });
    if (!u.pin && !u.user_id) throw new Error("OneID: foydalanuvchi maʼlumoti yoʻq");
    const bd = String(u.birth_date || "");
    return {
      pin: String(u.pin || u.user_id),
      firstName: u.first_name || "", lastName: u.sur_name || "",
      phone: u.mob_phone_no || null,
      birthDate: /^\d{4}-\d{2}-\d{2}$/.test(bd) ? bd : null,
      sex: u.gd === "2" || u.gd === 2 ? "f" : u.gd ? "m" : null
    };
  }

  return { mode, authorizeUrl, identify };
}

module.exports = { createOneId };
