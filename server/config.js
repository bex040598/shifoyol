// Barcha sozlamalar muhit oʻzgaruvchilaridan olinadi. Ishlab chiqarishda (NODE_ENV=production) majburiy kalitlar tekshiriladi.
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

function load(env = process.env) {
  const prod = env.NODE_ENV === "production";
  const varDir = env.VAR_DIR || path.join(__dirname, "..", "var");
  let dataKey = env.DATA_KEY;
  if (!dataKey) {
    if (prod) throw new Error("DATA_KEY oʻrnatilmagan (32 baytli base64 kalit). Yaratish: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\"");
    // Ishlab chiqish uchun: kalit faylda saqlanadi, qayta ishga tushirganda yoʻqolmaydi
    fs.mkdirSync(varDir, { recursive: true });
    const f = path.join(varDir, "data.key");
    if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString("base64"), { mode: 0o600 });
    dataKey = fs.readFileSync(f, "utf8").trim();
  }
  // 32 baytli base64 kalit boʻlsa toʻgʻridan-toʻgʻri, aks holda (masalan, Render yaratgan tasodifiy satr) SHA-256 orqali 32 baytga keltiriladi
  let key = Buffer.from(dataKey, "base64");
  if (key.length !== 32) {
    if (dataKey.length < 32) throw new Error("DATA_KEY juda qisqa (kamida 32 belgi yoki 32 baytli base64)");
    key = crypto.createHash("sha256").update(dataKey).digest();
  }
  return {
    prod,
    port: parseInt(env.PORT, 10) || 3000,
    publicUrl: (env.PUBLIC_URL || "").replace(/\/$/, ""),
    dbFile: env.DB_FILE || path.join(varDir, "shifoyol.db"),
    dataKey: key,
    // OTP kodini ekranda koʻrsatish: faqat demo/hakaton uchun. SMS provayder ulanganda oʻchiring.
    demoOtp: env.DEMO_OTP === "1" || (!prod && env.DEMO_OTP !== "0"),
    sms: { provider: env.SMS_PROVIDER || "console", eskizEmail: env.ESKIZ_EMAIL, eskizPassword: env.ESKIZ_PASSWORD, eskizFrom: env.ESKIZ_FROM || "4546" },
    oneid: {
      clientId: env.ONEID_CLIENT_ID, clientSecret: env.ONEID_CLIENT_SECRET,
      authUrl: env.ONEID_URL || "https://sso.egov.uz/sso/oauth/Authorization.do",
      scope: env.ONEID_SCOPE || "shifoyol",
      mock: env.ONEID_MOCK === "1" || (!prod && env.ONEID_MOCK !== "0")
    },
    adminPhones: (env.ADMIN_PHONES || "").split(",").map(s => s.trim()).filter(Boolean),
    anthropic: { apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL || "claude-haiku-5-5" },
    rateLimit: parseInt(env.RATE_LIMIT, 10) || 300,
    sessionDays: 30
  };
}

module.exports = { load };
