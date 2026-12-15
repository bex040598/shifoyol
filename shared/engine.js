/*
 * ShifoYoʻl triaj dvigateli. Server (Node.js) va brauzerda bir xil ishlaydi,
 * shuning uchun internet yoʻq boʻlsa ham ilova bir xil natija beradi.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./kb.js"));
  else root.SY_ENGINE = factory(root.SY_KB);
})(typeof self !== "undefined" ? self : this, function (KB) {
  const CYR = { "а":"a","б":"b","в":"v","г":"g","д":"d","е":"e","ё":"yo","ж":"j","з":"z","и":"i","й":"y","к":"k","л":"l","м":"m","н":"n","о":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ф":"f","х":"x","ц":"ts","ч":"ch","ш":"sh","щ":"sh","ъ":"","ы":"i","ь":"","э":"e","ю":"yu","я":"ya","ў":"o","қ":"q","ғ":"g","ҳ":"h" };

  /** Matnni solishtirish uchun yagona koʻrinishga keltiradi: kirill -> lotin, tutuq belgilari olib tashlanadi. */
  function normalize(text) {
    return " " + String(text || "").toLowerCase()
      .replace(/[Ѐ-ӿ]/g, c => (c in CYR ? CYR[c] : c))
      .replace(/[ʻʼ'‘’`´]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ").trim() + " ";
  }

  /*
   * Iborani gapdan qidiradi: har bir soʻz soʻz boshi sifatida (qoʻshimchalar bilan) topilishi,
   * soʻzlar tartibi saqlanishi va ular orasida 2 tadan ortiq soʻz boʻlmasligi kerak.
   * Masalan "bosh ogri" iborasi "boshim qattiq ogʻriyapti" gapiga mos keladi.
   * Qaytaradi: birinchi soʻzning indeksi yoki -1.
   */
  // Oʻzbek tilida qoʻshimcha qoʻshilganda oxirgi k/q undoshi g ga oʻtadi: koʻkrak -> koʻkragim, tomoq -> tomogʻim
  const stemMatch = (token, part) => token.startsWith(part) || (/[kq]$/.test(part) && part.length > 3 && token.startsWith(part.slice(0, -1) + "g"));
  function findPhrase(tokens, phrase) {
    const parts = normalize(phrase).trim().split(" ");
    for (let i = 0; i < tokens.length; i++) {
      if (!stemMatch(tokens[i], parts[0])) continue;
      let pos = i, ok = true;
      for (let k = 1; k < parts.length && ok; k++) {
        let found = -1;
        for (let j = pos + 1; j <= Math.min(pos + 3, tokens.length - 1); j++) if (stemMatch(tokens[j], parts[k])) { found = j; break; }
        if (found < 0) ok = false; else pos = found;
      }
      if (ok) return i;
    }
    return -1;
  }

  /** Erkin matndan (masalan "boshim qattiq ogʻriyapti, isitmam bor") alomatlarni topadi. */
  function parseText(text) {
    const t = normalize(text);
    const tokens = t.trim().split(" ").filter(Boolean);
    const emergency = KB.EMERGENCY_WORDS.some(w => findPhrase(tokens, w) >= 0);
    // Inkor: "isitma yoʻq", "temperatury net" — inkor qilingan alomat shikoyat deb olinmaydi.
    // Favqulodda belgilar esa yuqorida toʻliq matndan tekshiriladi (xavfsizlik uchun).
    const NEG = ["yoq", "emas", "net", "nety"];
    const ctokens = tokens.filter((w, i) => !NEG.includes(tokens[i + 1]) && !(NEG.includes(tokens[i + 2]) && /^(u|ham|umuman|hech)$/.test(tokens[i + 1] || "")));
    const scores = [];
    for (const [id, words] of Object.entries(KB.SYNONYMS)) {
      const found = words.map(w => ({ w, at: findPhrase(ctokens, w) })).filter(x => x.at >= 0);
      if (found.length) scores.push({ id, score: found.length, hits: found.map(x => x.w), pos: Math.min(...found.map(x => x.at)) });
    }
    // "bosh aylanishi" va "bosh ogʻrigʻi" bir-biriga oʻxshaydi: aniqrogʻini qoldiramiz
    const ids = scores.map(s => s.id);
    if (ids.includes("aylanish") && ids.includes("bosh") && findPhrase(ctokens, "bosh ogri") < 0 && findPhrase(ctokens, "golov bol") < 0 && !(findPhrase(ctokens, "boshim") >= 0 && findPhrase(ctokens, "ogri") >= 0 && findPhrase(ctokens, "aylan") < 0 && findPhrase(ctokens, "bosim") < 0)) scores.splice(scores.findIndex(s => s.id === "bosh"), 1);
    scores.sort((a, b) => b.score - a.score || a.pos - b.pos);
    return { emergency, complaints: scores.map(s => s.id), matches: scores, normalized: t.trim() };
  }

  function matchesWhen(when, p) {
    if (!when) return true;
    if (when.age && !when.age.includes(p.age)) return false;
    if (when.sex && when.sex !== p.sex) return false;
    if (when.pregnant === true && !p.pregnant) return false;
    return true;
  }

  function complaintsFor(profile) {
    const p = cleanProfile(profile);
    return KB.COMPLAINTS.filter(c => matchesWhen(c.only, p));
  }

  function questionsFor(complaintId, profile) {
    const c = KB.COMPLAINTS.find(x => x.id === complaintId);
    if (!c) return [];
    const p = cleanProfile(profile);
    return c.questions.filter(q => matchesWhen(q.when, p));
  }

  function cleanProfile(p) {
    p = p || {};
    const age = KB.AGE_GROUPS.some(a => a.id === p.age) ? p.age : "kattalar";
    const sex = p.sex === "f" || p.sex === "m" ? p.sex : null;
    const pregnant = sex === "f" && (age === "osmir" || age === "kattalar") && p.pregnant === true;
    const chronic = Array.isArray(p.chronic) ? p.chronic.filter(id => KB.CHRONIC.some(c => c.id === id)) : [];
    return { age, sex, pregnant, chronic };
  }

  function result(level, ctx, reasons) {
    const L = KB.LEVELS[level];
    const c = ctx.complaint;
    return {
      done: true, level, code: L.code, title: L.title, desc: L.desc, when: L.when, where: L.where, now: L.now,
      complaint: c ? { id: c.id, name: c.name } : null,
      spec: c && level < 5 ? c.spec : null,
      reasons,
      selfCare: level <= 2 && c ? (c.selfCare || []) : [],
      safety: c ? (c.safety || []) : [],
      kbVersion: KB.VERSION
    };
  }

  /**
   * Bitta qadam: profil, tanlangan alomat va hozirgacha berilgan javoblar asosida
   * keyingi savolni yoki yakuniy natijani qaytaradi.
   * answers: { savolId: true | false | "?" }  ("?" = bilmayman)
   */
  function evaluate(input) {
    input = input || {};
    const profile = cleanProfile(input.profile);
    const emergency = Array.isArray(input.emergency) ? input.emergency.filter(id => KB.EMERGENCY.some(e => e.id === id)) : [];
    if (emergency.length) {
      const e = KB.EMERGENCY.find(x => x.id === emergency[0]);
      return result(5, {}, [e.text]);
    }
    const complaint = KB.COMPLAINTS.find(c => c.id === input.complaint && matchesWhen(c.only, profile));
    if (!complaint) return { done: false, error: "complaint_required" };
    const answers = input.answers && typeof input.answers === "object" ? input.answers : {};
    const qs = questionsFor(complaint.id, profile);
    const unknownSerious = [];
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i], a = answers[q.id];
      if (a === true) {
        // Oldingi xavfli savolga "bilmayman" deyilgan boʻlsa, keyingi yengilroq "Ha" darajani pasaytirib yubormasligi kerak
        if (unknownSerious.length && q.level < 3) return result(3, { complaint }, [q.text, "Ayrim xavfli belgilarni aniqlab boʻlmadi: shifokor koʻrgani maʼqul"]);
        return result(q.level, { complaint }, [q.text]);
      }
      if (a === undefined) return { done: false, question: { id: q.id, text: q.text }, index: i, total: qs.length, complaint: { id: complaint.id, name: complaint.name } };
      if (a === "?" && q.level >= 4) unknownSerious.push(q.text);
    }
    let level = complaint.def;
    const reasons = [];
    const risk = [];
    if (profile.age === "chaqaloq") risk.push("1 yoshgacha chaqaloq");
    if (profile.age === "keksa") risk.push("65 yoshdan katta");
    if (profile.pregnant) risk.push("homiladorlik");
    profile.chronic.forEach(id => risk.push(KB.CHRONIC.find(c => c.id === id).label.toLowerCase()));
    if (level <= 2 && risk.length) { level += 1; reasons.push("Xavf omili: " + risk.join(", ")); }
    if (unknownSerious.length && level < 3) { level = 3; reasons.push("Ayrim xavfli belgilarni aniqlab boʻlmadi: shifokor koʻrgani maʼqul"); }
    if (!reasons.length) reasons.push("Xavfli belgilar aniqlanmadi");
    return result(level, { complaint }, reasons);
  }

  /** Shifokorga koʻrsatish uchun qisqa xulosa matni. */
  function summary(input, res) {
    const p = cleanProfile(input.profile);
    const age = KB.AGE_GROUPS.find(a => a.id === p.age).label;
    const lines = ["ShifoYoʻl — alomatlar xulosasi", "Sana: " + new Date().toLocaleString("uz-UZ"),
      ...(input.profileName ? ["Bemor: " + String(input.profileName).slice(0, 60)] : []),
      "Yosh: " + age + (p.sex ? ", jinsi: " + (p.sex === "f" ? "ayol" : "erkak") : "") + (p.pregnant ? ", homilador" : ""),
      p.chronic.length ? "Surunkali kasalliklar: " + p.chronic.map(id => KB.CHRONIC.find(c => c.id === id).label).join(", ") : "Surunkali kasallik koʻrsatilmagan"];
    if (res.complaint) {
      lines.push("Asosiy shikoyat: " + res.complaint.name);
      const qs = questionsFor(res.complaint.id, p);
      const ans = input.answers || {};
      const yes = qs.filter(q => ans[q.id] === true).map(q => "  + " + q.text);
      const no = qs.filter(q => ans[q.id] === false).map(q => "  − " + q.text);
      const unk = qs.filter(q => ans[q.id] === "?").map(q => "  ? " + q.text);
      if (yes.length) lines.push("Bor:", ...yes);
      if (no.length) lines.push("Yoʻq:", ...no);
      if (unk.length) lines.push("Nomaʼlum:", ...unk);
    }
    if (input.note) lines.push("Bemor soʻzlari: " + String(input.note).slice(0, 300));
    lines.push("Tavsiya: " + res.title + " (" + res.when + ")", "Bu tashxis emas, faqat yoʻnaltirish.");
    return lines.join("\n");
  }

  return { normalize, findPhrase, parseText, complaintsFor, questionsFor, evaluate, summary, cleanProfile, KB };
});
