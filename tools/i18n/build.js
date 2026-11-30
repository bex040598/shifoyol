// tools/i18n/*.tsv + quyidagi naqshlardan public/i18n/ru.js va en.js ni yasaydi.
// Ishga tushirish: node tools/i18n/build.js
// $n — guruh qayta tarjima qilinadi, %n — oʻzgarishsiz qoʻyiladi (ism, raqam, sana).
const fs = require("fs"), path = require("path");
const dir = __dirname, out = path.join(dir, "..", "..", "public", "i18n");

const PATTERNS = [
  // [naqsh, русский, English]
  ["(\\d)-bosqich, jami (\\d) · (.+)", "Шаг %1 из %2 · $3", "Step %1 of %2 · $3"],
  ["(\\d)-bosqich, jami (\\d)", "Шаг %1 из %2", "Step %1 of %2"],
  ["#([0-9A-F]{6,})", "#%1", "#%1"],
  ["Salom, (.+)", "Здравствуйте, %1", "Hello, %1"],
  ["(\\d+)-savol, jami (\\d+) tagacha", "Вопрос %1 (всего до %2)", "Question %1 of up to %2"],
  ["(.+) raqamiga 6 xonali kod yuborildi\\. Kod 5 daqiqa amal qiladi\\.", "На номер %1 отправлен 6-значный код. Код действует 5 минут.", "A 6-digit code was sent to %1. It is valid for 5 minutes."],
  ["Kod notoʻgʻri\\. Qolgan urinishlar: (\\d+)", "Неверный код. Осталось попыток: %1", "Wrong code. Attempts left: %1"],
  ["Natija «(.+)» profiliga saqlandi\\. 24 soatdan keyin ahvolingizni soʻraymiz\\.", "Результат сохранён в профиль «%1». Через 24 часа мы спросим о самочувствии.", "Saved to the “%1” profile. We will ask how you are in 24 hours."],
  ["Kimga murojaat qilinadi: (.+)\\.", "К кому обращаться: $1.", "Who to see: $1."],
  ["«(.+)» savoliga «Ha» deb javob berdingiz\\.", "Вы ответили «Да» на вопрос «$1»", "You answered “Yes” to “$1”"],
  ["Oxirgi yangilanish: (.+)", "Последнее обновление: %1", "Last updated: %1"],
  ["Oxirgi faollik: (.+)", "Последняя активность: $1", "Last active: $1"],
  ["Oxirgi (\\d+) kun", "Последние %1 дней", "Last %1 days"],
  ["Bu tashxis emas\\. Bilim bazasi (.+)\\.", "Это не диагноз. База знаний %1.", "This is not a diagnosis. Knowledge base %1."],
  ["Bilim bazasi versiyalanadi: (.+)\\. Pilotdan oldin kamida ikki shifokor tasdigʻidan oʻtadi\\.", "База знаний версионируется: %1. До пилота её утверждают не менее двух врачей.", "The knowledge base is versioned: %1. At least two doctors approve it before the pilot."],
  ["Bilim bazasi versiyasi (.+)\\. Klinik mazmun pilotdan oldin shifokorlar tomonidan tasdiqlanadi\\.", "Версия базы знаний %1. Клиническое содержание утверждается врачами до пилота.", "Knowledge base version %1. Clinical content is approved by doctors before the pilot."],
  ["Bilim bazasi (.+)", "База знаний %1", "Knowledge base %1"],
  ["versiya (.+)", "версия %1", "version %1"],
  ["Eng koʻpi (\\d+) ta profil", "Не более %1 профилей", "Up to %1 profiles"],
  ["Juda koʻp notoʻgʻri urinish\\. (\\d+) daqiqadan keyin qayta urinib koʻring yoki parolni tiklang", "Слишком много неудачных попыток. Попробуйте через %1 минут или восстановите пароль", "Too many failed attempts. Try again in %1 minutes or reset your password"],
  ["(.+) (\\d+) belgidan oshmasin", "$1: не более %2 символов", "$1: at most %2 characters"],
  ["(.+) kiritilishi shart", "Укажите: $1", "$1 is required"],
  ["(.+) notoʻgʻri", "Неверное значение: $1", "Invalid value: $1"],
  ["(.+) · (\\d)-daraja", "$1 · уровень %2", "$1 · level %2"],
  ["(.+): (.+) — ahvol qanday\\?", "%1: $2 — как самочувствие?", "%1: $2 — how are you now?"],
  ["(.+) kuni tavsiya: (.+)\\.", "Рекомендация от %1: $2.", "Advice on %1: $2."],
  ["(.+) — ShifoYoʻl", "$1 — ShifoYoʻl", "$1 — ShifoYoʻl"],
  ["(.+?) — (.+)", "$1 — $2", "$1 — $2"],
  ["(.+?) · (.+)", "$1 · $2", "$1 · $2"],
  ["(.+) viloyati", "%1 область", "%1 Region"],
  ["(.+) tumani", "%1 район", "%1 district"],
];

const strings = { ru: {}, en: {} };
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".tsv")).sort()) {
  fs.readFileSync(path.join(dir, f), "utf8").split("\n").forEach((line, i) => {
    if (!line.trim() || line.startsWith("#")) return;
    const c = line.split("\t");
    if (c.length !== 3) throw new Error(`${f}:${i + 1}: 3 ta ustun kerak (${c.length})`);
    const k = c[0].trim();
    strings.ru[k] = c[1].trim(); strings.en[k] = c[2].trim();
  });
}
for (const [re] of PATTERNS) new RegExp("^" + re + "$");
const hdr = "// Avtomatik yasalgan: tools/i18n/build.js. Qoʻlda tahrirlamang.\n";
for (const [lang, idx] of [["ru", 1], ["en", 2]]) {
  const v = "SY_I18N_" + lang.toUpperCase();
  const body = { strings: strings[lang], patterns: PATTERNS.map(p => [p[0], p[idx]]) };
  fs.writeFileSync(path.join(out, lang + ".js"), hdr + `window.${v} = ${JSON.stringify(body, null, 0)};\n`);
  console.log(lang, Object.keys(strings[lang]).length, "satr,", PATTERNS.length, "naqsh");
}
