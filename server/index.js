const { load } = require("./config.js");
const { openDb } = require("./db.js");
const { createApp } = require("./app.js");

const cfg = load();
const db = openDb(cfg.dbFile);
const app = createApp({ cfg, db });

// Muddati oʻtgan sessiya va kodlarni tozalash
const cleanup = () => {
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
  db.prepare("DELETE FROM otp WHERE created_at < datetime('now', '-1 day')").run();
};
cleanup(); setInterval(cleanup, 3600e3).unref();

const server = app.listen(cfg.port, () => {
  console.log(`ShifoYoʻl: http://localhost:${cfg.port}`);
  if (cfg.demoOtp) console.log("DIQQAT: DEMO_OTP yoqilgan — SMS kodi javobda koʻrsatiladi. Ishlab chiqarishda oʻchiring.");
  console.log("OneID rejimi:", app.locals.oneidMode || (cfg.oneid.clientId ? "live" : cfg.oneid.mock ? "mock" : "off"));
});
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.close(() => { db.close(); process.exit(0); }));
