const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../shared/engine.js");
const T = require("../shared/translit.js");
const KB = E.KB;

const runAll = (complaint, profile, yes = []) => {
  const answers = {}; let r;
  while (!(r = E.evaluate({ profile, complaint, answers })).done) answers[r.question.id] = yes.includes(r.question.id);
  return r;
};

test("bilim bazasi tuzilmasi toʻgʻri", () => {
  const ids = new Set();
  for (const c of KB.COMPLAINTS) {
    assert.ok(KB.LEVELS[c.def], `${c.id}: def daraja`);
    assert.ok(c.questions.length >= 2, `${c.id}: kamida 2 savol`);
    let prev = 6;
    for (const q of c.questions) {
      assert.ok(!ids.has(q.id), `takroriy savol id: ${q.id}`); ids.add(q.id);
      assert.ok(q.level >= 1 && q.level <= 5);
      assert.ok(q.level <= prev, `${c.id}/${q.id}: savollar xavf darajasi boʻyicha kamayib borishi kerak`); prev = q.level;
      assert.ok(q.text.trim().endsWith("?"), `${q.id}: savol belgisi bilan tugashi kerak`);
    }
    assert.ok(KB.SYNONYMS[c.id]?.length, `${c.id}: sinonimlar`);
  }
});

test("har bir alomat uchun barcha 'Yoʻq' javobi standart darajani beradi", () => {
  for (const c of KB.COMPLAINTS) {
    const p = c.only ? { age: "kattalar", sex: "f", pregnant: true } : { age: "kattalar", sex: "m" };
    const r = runAll(c.id, p);
    assert.equal(r.level, c.def + (p.pregnant && c.def <= 2 ? 1 : 0), c.id);
  }
});

test("har bir savolga 'Ha' javobi oʻsha savolning darajasini beradi", () => {
  for (const c of KB.COMPLAINTS) for (const q of c.questions) {
    const p = { age: q.when?.age?.[0] || "kattalar", sex: q.when?.sex || "f", pregnant: Boolean(c.only || q.when?.pregnant) };
    const r = runAll(c.id, p, [q.id]);
    assert.equal(r.level, q.level, `${c.id}/${q.id}`);
    assert.deepEqual(r.reasons, [q.text]);
  }
});

test("favqulodda belgi har qanday holatda 103", () => {
  for (const e of KB.EMERGENCY) {
    const r = E.evaluate({ emergency: [e.id], complaint: "bosh" });
    assert.equal(r.level, 5); assert.equal(r.code, "103"); assert.equal(r.spec, null);
  }
});

test("demografik filtrlash: erkakka homiladorlik savollari berilmaydi", () => {
  const ids = E.questionsFor("qorin", { age: "kattalar", sex: "m" }).map(q => q.id);
  assert.ok(!ids.includes("q3"));
  assert.ok(E.questionsFor("qorin", { age: "kattalar", sex: "f" }).some(q => q.id === "q3"));
  assert.ok(!E.complaintsFor({ age: "kattalar", sex: "m" }).some(c => c.id === "homila"));
  assert.ok(E.complaintsFor({ age: "kattalar", sex: "f", pregnant: true }).some(c => c.id === "homila"));
  assert.equal(E.cleanProfile({ age: "keksa", sex: "f", pregnant: true }).pregnant, false, "65+ yoshda homiladorlik hisobga olinmaydi");
  assert.equal(E.cleanProfile({ age: "kattalar", sex: "m", pregnant: true }).pregnant, false);
});

test("bolalarga xos savollar faqat bolalarga", () => {
  assert.ok(E.questionsFor("isitma", { age: "chaqaloq" }).some(q => q.id === "i5"));
  assert.ok(!E.questionsFor("isitma", { age: "kattalar" }).some(q => q.id === "i5"));
});

test("xavf omili standart darajani bittaga oshiradi, lekin 3 dan yuqori emas", () => {
  assert.equal(runAll("yotal", { age: "kattalar" }).level, 1);
  assert.equal(runAll("yotal", { age: "keksa" }).level, 2);
  assert.equal(runAll("yotal", { age: "kattalar", chronic: ["qand", "yurak"] }).level, 2);
  assert.equal(runAll("kokrak", { age: "keksa" }).level, 3, "def=3 boʻlsa oshirilmaydi");
  assert.match(runAll("bosh", { age: "chaqaloq" }).reasons[0], /chaqaloq/);
});

test("xavfli savolga 'bilmayman' javobi kamida 'bugun' beradi", () => {
  const answers = {}; let r;
  while (!(r = E.evaluate({ complaint: "bosh", answers })).done) answers[r.question.id] = r.question.id === "b1" ? "?" : false;
  assert.equal(r.level, 3);
  const a2 = {}; while (!(r = E.evaluate({ complaint: "bosh", answers: a2 })).done) a2[r.question.id] = r.question.id === "b9" ? "?" : false;
  assert.equal(r.level, 1, "past darajali savolga 'bilmayman' darajani oshirmaydi");
});

test("notoʻgʻri kiritmalar xavfsiz qayta ishlanadi", () => {
  assert.equal(E.evaluate({}).error, "complaint_required");
  assert.equal(E.evaluate({ complaint: "yoq_narsa" }).error, "complaint_required");
  assert.equal(E.evaluate({ complaint: "homila", profile: { sex: "m" } }).error, "complaint_required");
  assert.equal(E.evaluate({ complaint: "bosh", emergency: ["boshqa"] }).done, false, "nomaʼlum favqulodda id eʼtiborsiz");
  const r = E.evaluate({ complaint: "bosh", profile: { age: "<script>", chronic: ["x", "qand"] }, answers: null });
  assert.equal(r.done, false);
  assert.deepEqual(E.cleanProfile({ chronic: ["x", "qand"] }).chronic, ["qand"]);
});

test("erkin matn tahlili: lotin, kirill, tutuq belgisiz, rus tili", () => {
  const cases = [
    ["Boshim qattiq ogʻriyapti", "bosh"], ["Бошим оғрияпти", "bosh"], ["boshim ogriyapti", "bosh"], ["у меня болит голова", "bosh"],
    ["Qornim ogʻriyapti", "qorin"], ["Кўкрагим оғрияпти", "kokrak"], ["yuragim sanchyapti", "kokrak"], ["нафасим қисиляпти", "nafas"],
    ["кашель три дня", "yotal"], ["Тамоғим оғрияпти", "tomoq"], ["ponos i rvota", "ich"], ["давление высокое", "aylanish"],
    ["siyganda achishyapti", "siydik"], ["belim ogʻriyapti", "bel"], ["toshma chiqdi", "teri"], ["it qopib oldi", "jarohat"],
    ["homiladorman", "homila"], ["harorati 39", "isitma"]
  ];
  for (const [text, id] of cases) assert.ok(E.parseText(text).complaints.includes(id), `«${text}» -> ${id}, topildi: ${E.parseText(text).complaints}`);
  assert.deepEqual(E.parseText("bosh aylanyapti").complaints, ["aylanish"], "bosh aylanishi bosh ogʻrigʻi emas");
  assert.deepEqual(E.parseText("salom, qandaysiz").complaints, []);
  assert.equal(E.parseText("").complaints.length, 0);
});

test("favqulodda soʻzlar erkin matnda aniqlanadi", () => {
  for (const t of ["Dadam hushidan ketdi", "nafas olmayapti", "talvasa boʻldi", "insult boʻldi shekilli", "yashagim kelmayapti", "он потерял сознание"])
    assert.ok(E.parseText(t).emergency, t);
  for (const t of ["boshim ogʻriyapti", "isitmam bor", "hushim joyida"]) assert.ok(!E.parseText(t).emergency, t);
});

test("xulosa matni javoblarni toʻgʻri aks ettiradi", () => {
  const input = { profile: { age: "kattalar", sex: "f", chronic: ["qand"] }, complaint: "bosh", answers: { b1: false, b2: "?", b3: true }, note: "kechadan beri" };
  const r = E.evaluate(input), s = E.summary(input, r);
  assert.match(s, /Asosiy shikoyat: Bosh ogʻrigʻi/);
  assert.match(s, /\+ Harorat koʻtarilgan va shu bilan birga ensa/);
  assert.match(s, /− Bu hayotingizdagi/);
  assert.match(s, /\? Yuz qiyshayishi/);
  assert.match(s, /Qandli diabet/);
  assert.match(s, /Bemor soʻzlari: kechadan beri/);
});

test("lotin -> kirill transliteratsiya", () => {
  assert.equal(T.toCyr("Bugun shifokorga boring"), "Бугун шифокорга боринг");
  assert.equal(T.toCyr("Qoʻngʻiroq qiling"), "Қўнғироқ қилинг");
  assert.equal(T.toCyr("ertaga, maʼlumot, yoʻtal, choy"), "эртага, маълумот, йўтал, чой");
  assert.equal(T.toCyr("103 ga, MVP va https://example.com"), "103 га, MVP ва https://example.com");
});

test("15.12 tekshiruvidan: inkor, toʻsh, insult belgilari", () => {
  assert.deepEqual(E.parseText("Boshimning bir tomoni zirqirab ogʻriyapti, isitma yoʻq").complaints, ["bosh"]);
  assert.equal(E.parseText("Ovqatdan keyin toʻsh ostida achishish").complaints[0], "kokrak");
  assert.equal(E.parseText("Jigʻildonim qaynayapti").complaints[0], "qorin");
  for (const t of ["Dadamning chap qoʻli birdan kuchsizlanib qoldi", "gapi chalkashib qoldi", "tili aylanmay qoldi"]) assert.equal(E.parseText(t).emergency, true, t);
  assert.equal(E.parseText("Boshim aylanyapti").complaints[0], "aylanish");
});

test("xavfli savolga 'bilmayman', keyin yengil belgiga 'Ha' — daraja 'bugun'dan pasaymaydi", () => {
  const r = E.evaluate({ profile: { age: "kattalar", sex: "m" }, complaint: "kokrak", answers: { k1: "?", k2: false, k3: false, k4: false, k5: false, k6: false, k7: false, k8: true } });
  assert.equal(r.level, 3);
  const r2 = E.evaluate({ profile: { age: "kattalar", sex: "m" }, complaint: "kokrak", answers: { k1: "?", k2: true } });
  assert.equal(r2.level, 5, "keyingi xavfli belgiga 'Ha' boʻlsa, 103 saqlanadi");
});
