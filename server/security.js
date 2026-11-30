// Parollar (scrypt), tasodifiy tokenlar, sogʻliq maʼlumotlarini shifrlash (AES-256-GCM).
const crypto = require("crypto");

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${salt.toString("base64")}$${hash.toString("base64")}`;
}
function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith("scrypt$")) { crypto.scryptSync(password, "x", 64); return false; } // vaqt boʻyicha farqni yashirish
  const [, n, salt, hash] = stored.split("$");
  const expected = Buffer.from(hash, "base64");
  const got = crypto.scryptSync(password, Buffer.from(salt, "base64"), expected.length, { N: parseInt(n, 10), r: SCRYPT.r, p: SCRYPT.p });
  return crypto.timingSafeEqual(expected, got);
}

const token = (bytes = 32) => crypto.randomBytes(bytes).toString("base64url");
const sha256 = s => crypto.createHash("sha256").update(String(s)).digest("hex");
const uuid = () => crypto.randomUUID();
const otpCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

function makeCipher(key) {
  return {
    encrypt(obj) {
      if (obj === null || obj === undefined) return null;
      const iv = crypto.randomBytes(12);
      const c = crypto.createCipheriv("aes-256-gcm", key, iv);
      const data = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
      return "v1." + Buffer.concat([iv, c.getAuthTag(), data]).toString("base64");
    },
    decrypt(str) {
      if (!str) return null;
      const buf = Buffer.from(str.slice(3), "base64");
      const d = crypto.createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
      d.setAuthTag(buf.subarray(12, 28));
      return JSON.parse(Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8"));
    },
    // Qidiruv/takrorlanmaslik uchun qaytarib boʻlmaydigan kalitli xesh (masalan, OneID PINFL)
    blindIndex: s => crypto.createHmac("sha256", key).update("bi:" + s).digest("hex")
  };
}

// Oʻzbekiston telefon raqami: +998XXXXXXXXX
function normalizePhone(input) {
  const d = String(input || "").replace(/\D/g, "");
  const n = d.length === 9 ? "998" + d : d;
  return /^998\d{9}$/.test(n) ? "+" + n : null;
}

// Parol siyosati (NIST SP 800-63B): kamida 8 belgi, keng tarqalgan parollar taqiqlangan
const COMMON = new Set(["12345678", "123456789", "1234567890", "password", "qwertyui", "qwerty123", "11111111", "00000000", "parol123", "password1", "87654321", "abcd1234", "iloveyou", "uzbekistan"]);
function passwordProblem(p) {
  if (typeof p !== "string" || p.length < 8) return "Parol kamida 8 belgidan iborat boʻlishi kerak";
  if (p.length > 128) return "Parol juda uzun";
  if (COMMON.has(p.toLowerCase())) return "Bu parol juda keng tarqalgan, boshqasini tanlang";
  if (/^(.)\1+$/.test(p)) return "Parol bir xil belgilardan iborat boʻlmasin";
  return null;
}

module.exports = { hashPassword, verifyPassword, token, sha256, uuid, otpCode, makeCipher, normalizePhone, passwordProblem };
