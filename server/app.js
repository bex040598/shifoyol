const path = require("path");
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { makeCipher } = require("./security.js");
const { createSms } = require("./sms.js");
const { createOneId } = require("./oneid.js");
const { createAuth } = require("./routes/auth.js");
const { createAccount } = require("./routes/account.js");
const { createPublic } = require("./routes/public.js");
const { createAdmin } = require("./routes/admin.js");
const { createAppeals } = require("./routes/appeals.js");
const { HttpError } = require("./lib.js");

const ROOT = path.join(__dirname, "..");

function createApp({ cfg, db, fetchImpl, log = console }) {
  const ctx = { cfg, db, cipher: makeCipher(cfg.dataKey), sms: createSms(cfg.sms, { fetchImpl, log }), oneid: createOneId(cfg.oneid, { fetchImpl }), fetchImpl };
  const auth = createAuth(ctx);
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        "default-src": ["'self'"], "script-src": ["'self'"],
        "style-src": ["'self'", "https://fonts.googleapis.com"], "style-src-attr": ["'unsafe-inline'"],
        "font-src": ["'self'", "https://fonts.gstatic.com"], "img-src": ["'self'", "data:"],
        "connect-src": ["'self'", "https://fonts.googleapis.com", "https://fonts.gstatic.com"], "worker-src": ["'self'"], "manifest-src": ["'self'"],
        "form-action": ["'self'", "https://sso.egov.uz"], "frame-ancestors": ["'none'"],
        "upgrade-insecure-requests": cfg.prod ? [] : null
      }
    },
    crossOriginEmbedderPolicy: false,
    hsts: cfg.prod ? undefined : false
  }));
  app.use(express.json({ limit: "32kb" }));
  app.use(auth.sessionMiddleware);

  // CSRF himoyasi: oʻzgartiruvchi API soʻrovlari maxsus sarlavha bilan kelishi shart (boshqa saytdagi forma uni qoʻya olmaydi)
  app.use("/api", (req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    if (req.get("x-requested-with") !== "shifoyol") return next(new HttpError(403, "csrf", "Soʻrov rad etildi"));
    next();
  });
  app.use("/api", rateLimit({ windowMs: 60_000, limit: cfg.rateLimit, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "rate_limited", message: "Juda koʻp soʻrov" } }));

  app.use("/api", createPublic(ctx));
  app.use("/api/auth", auth.router);
  app.use("/api", createAppeals(ctx, auth));
  app.use("/api/admin", createAdmin(ctx, auth));
  app.use("/api", createAccount(ctx, auth));
  app.use("/api", (req, res) => res.status(404).json({ error: "not_found", message: "Topilmadi" }));

  // Triaj dvigateli har doim yangisi boʻlishi kerak: brauzer ETag orqali tekshiradi (max-age 0)
  app.use("/shared", express.static(path.join(ROOT, "shared"), { maxAge: 0 }));
  app.use("/data", express.static(path.join(ROOT, "data"), { maxAge: "1h" }));
  app.use(express.static(path.join(ROOT, "public"), { setHeaders: (res, f) => { if (/sw\.js$|\.html$/.test(f)) res.setHeader("Cache-Control", "no-cache"); } }));
  // Bir sahifali ilova: kengaytmasiz manzillar index.html ga yoʻnaltiriladi
  app.get(/^\/(?!api\/)[^.]*$/, (req, res) => res.setHeader("Cache-Control", "no-cache").sendFile(path.join(ROOT, "public", "index.html")));

  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "bad_json", message: "Notoʻgʻri JSON" });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "too_large", message: "Soʻrov juda katta" });
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.code, message: err.message });
    log.error(err);
    res.status(500).json({ error: "server_error", message: "Serverda xatolik. Keyinroq qayta urinib koʻring" });
  });
  return app;
}

module.exports = { createApp };
