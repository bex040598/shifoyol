// Umumiy yordamchi funksiyalar: validatsiya, yosh guruhi, profil -> dvigatel, xatolar.
const KB = require("../shared/kb.js");
const REG = require("../shared/regions.js");

class HttpError extends Error { constructor(status, code, message) { super(message || code); this.status = status; this.code = code; } }
const bad = (code, message) => new HttpError(400, code, message);

const str = (v, max, { required = false, name = "maydon" } = {}) => {
  if (v === undefined || v === null || v === "") { if (required) throw bad("required", `${name} kiritilishi shart`); return null; }
  if (typeof v !== "string") throw bad("invalid", `${name} notoʻgʻri`);
  const t = v.trim();
  if (required && !t) throw bad("required", `${name} kiritilishi shart`);
  if (t.length > max) throw bad("too_long", `${name} ${max} belgidan oshmasin`);
  return t || null;
};

function isoDate(v, name = "Sana") {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v))) throw bad("invalid_date", `${name} notoʻgʻri`);
  const d = new Date(v);
  if (d > new Date() || d.getUTCFullYear() < 1900) throw bad("invalid_date", `${name} notoʻgʻri`);
  return v;
}

function ageGroup(birthDate, now = new Date()) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  let years = now.getUTCFullYear() - b.getUTCFullYear();
  const m = now.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < b.getUTCDate())) years--;
  if (years < 1) return "chaqaloq";
  if (years < 5) return "bola";
  if (years < 16) return "osmir";
  if (years < 65) return "kattalar";
  return "keksa";
}

const RELATIONS = ["men", "farzand", "ota-ona", "turmush", "aka-uka", "boshqa"];
const CHRONIC_IDS = new Set(KB.CHRONIC.map(c => c.id));

function cleanHealth(h) {
  h = h && typeof h === "object" ? h : {};
  return {
    pregnant: h.pregnant === true,
    chronic: Array.isArray(h.chronic) ? [...new Set(h.chronic.filter(id => CHRONIC_IDS.has(id)))] : [],
    allergies: str(h.allergies, 300, { name: "Allergiya" }),
    medications: str(h.medications, 300, { name: "Dorilar" }),
    notes: str(h.notes, 500, { name: "Izoh" })
  };
}

function cleanProfileInput(b, { partial = false } = {}) {
  const out = {};
  if (!partial || "name" in b) out.name = str(b.name, 60, { required: true, name: "Ism" });
  if (!partial || "relation" in b) { if (!RELATIONS.includes(b.relation)) throw bad("invalid_relation", "Qarindoshlik notoʻgʻri"); out.relation = b.relation; }
  if (!partial || "birthDate" in b) out.birthDate = isoDate(b.birthDate, "Tugʻilgan sana");
  if (!partial || "sex" in b) { if (b.sex !== undefined && b.sex !== null && b.sex !== "f" && b.sex !== "m") throw bad("invalid_sex", "Jins notoʻgʻri"); out.sex = b.sex || null; }
  if (!partial || "region" in b || "district" in b) {
    const region = b.region || null, district = b.district || null;
    if (region && !REG.valid(region, district)) throw bad("invalid_region", "Hudud notoʻgʻri");
    if (!region && district) throw bad("invalid_region", "Avval viloyatni tanlang");
    out.region = region; out.district = district;
  }
  if (!partial || "health" in b) out.health = cleanHealth(b.health);
  return out;
}

// Saqlangan profil -> triaj dvigateli kutadigan profil
function engineProfile(row, health) {
  const age = ageGroup(row.birth_date);
  const preg = Boolean(health?.pregnant) && row.sex === "f" && (age === "osmir" || age === "kattalar");
  return { age: age || "kattalar", sex: row.sex || null, pregnant: preg, chronic: health?.chronic || [] };
}

module.exports = { HttpError, bad, str, isoDate, ageGroup, RELATIONS, cleanHealth, cleanProfileInput, engineProfile };
