/*
 * Klinik vinyetkalar: Semigran va boshq. (BMJ, 2015) usuli asosida tuzilgan.
 * Har bir vinyetka bemorning oʻz soʻzlari (text), profili, tasdiqlangan belgilar (yes)
 * va kutilgan yoʻnaltirish darajasi (expect) bilan beriladi.
 * Matnlar oʻzbek (lotin, kirill, tutuq belgisiz) va rus tilida aralash yozilgan.
 * DIQQAT: "expect" qiymatlari jamoa tomonidan belgilangan; pilotdan oldin kamida 2 nafar
 * shifokordan iborat panel tomonidan mustaqil ravishda tasdiqlanishi kerak.
 */
const A = (age, sex, extra) => Object.assign({ age, sex }, extra || {});
module.exports = [
  // ---------- 5: 103 ----------
  { id: 1, text: "30 daqiqadan beri koʻkragimni ezib ogʻriyapti, chap qoʻlimga oʻtyapti", p: A("kattalar", "m"), c: "kokrak", yes: ["k1", "k2"], expect: 5 },
  { id: 2, text: "Onamning yuzi qiyshaydi, gapira olmay qoldi", p: A("keksa", "f"), emergencyText: true, expect: 5 },
  { id: 3, text: "Bolamning nafasi qisilyapti, lablari koʻkardi", p: A("bola", "m"), c: "nafas", yes: ["n2", "n4"], expect: 5 },
  { id: 4, text: "Ari chaqdi, yuzim shishib ketdi, allergiya", p: A("kattalar", "f"), c: "teri", yes: ["r1"], expect: 5 },
  { id: 5, text: "Bolamning isitmasi 39, terisida toshma, stakan bilan bossam yoʻqolmayapti", p: A("bola", "f"), c: "isitma", yes: ["i1"], expect: 5 },
  { id: 6, text: "Qornim ogʻriyapti, axlatim qop-qora boʻldi", p: A("kattalar", "m"), c: "qorin", yes: ["q1"], expect: 5 },
  { id: 7, text: "Hayotimdagi eng kuchli bosh ogʻrigʻi birdan boshlandi", p: A("kattalar", "f"), c: "bosh", yes: ["b1"], expect: 5 },
  { id: 8, text: "Homiladorman, kuchli qon ketyapti", p: A("kattalar", "f", { pregnant: true }), c: "homila", yes: ["h1"], expect: 5 },
  { id: 9, text: "Yoʻtalganda koʻp qon tupuryapman", p: A("kattalar", "m"), c: "yotal", yes: ["y1"], expect: 5 },
  { id: 10, text: "Qoʻlimni kesib oldim, yara chuqur", p: A("kattalar", "m"), c: "jarohat", yes: ["j1"], expect: 5 },
  { id: 11, text: "Температура высокая, шея не сгибается", p: A("kattalar", "f"), c: "isitma", yes: ["i3"], expect: 5 },
  { id: 12, text: "Dadam hushidan ketdi, uygʻonmayapti", p: A("keksa", "m"), emergencyText: true, expect: 5 },
  { id: 13, text: "Qornim taxtadek qotib qoldi, tegsam juda ogʻriyapti", p: A("kattalar", "f"), c: "qorin", yes: ["q2"], expect: 5 },
  { id: 14, text: "Belim birdan yirtilgandek ogʻridi, qoringa oʻtyapti", p: A("keksa", "m"), c: "bel", yes: ["l1"], expect: 5 },
  { id: 15, text: "Кўкрагим оғрияпти, совуқ тер босди", p: A("kattalar", "m"), c: "kokrak", yes: ["k3"], expect: 5 },
  // ---------- 4: shoshilinch ----------
  { id: 16, text: "Qornimning oʻng pastki tomoni ogʻriyapti, yursam kuchayadi", p: A("osmir", "m"), c: "qorin", yes: ["q4"], expect: 4 },
  { id: 17, text: "Qoʻshnining iti qopib oldi", p: A("osmir", "m"), c: "jarohat", yes: ["j4"], expect: 4 },
  { id: 18, text: "Bolam yoʻtalganda it hurgandek ovoz chiqaryapti, xirillayapti", p: A("bola", "m"), c: "yotal", yes: ["y3"], expect: 4 },
  { id: 19, text: "Chaqalogʻim 2 oylik, harorati 38.2", p: A("chaqaloq", "f"), c: "isitma", yes: ["i5"], expect: 4 },
  { id: 20, text: "Astmam bor, nafasim siqilyapti, ingalyator yordam bermayapti", p: A("kattalar", "f", { chronic: ["opka"] }), c: "nafas", yes: ["n6"], expect: 4 },
  { id: 21, text: "Homiladorman, 32 hafta, chaqaloq qimirlamay qoldi", p: A("kattalar", "f", { pregnant: true }), c: "homila", yes: ["h5"], expect: 4 },
  { id: 22, text: "Boshimga urildim, endi boshim ogʻriyapti", p: A("kattalar", "m"), c: "bosh", yes: ["b4"], expect: 4 },
  { id: 23, text: "Ich ketyapti, 10 soatdan beri siymadim, juda holsizman", p: A("kattalar", "f"), c: "ich", yes: ["d3"], expect: 4 },
  { id: 24, text: "Belim ogʻriyapti, oyoqlarim uvishib, siydikni tuta olmayapman", p: A("kattalar", "m"), c: "bel", yes: ["l2"], expect: 4 },
  { id: 25, text: "Yiqilib oyogʻim sindi shekilli, bosa olmayapman", p: A("keksa", "f"), c: "jarohat", yes: ["j5"], expect: 4 },
  // ---------- 3: bugun ----------
  { id: 26, text: "Isitmam 39.5, ikki kundan beri", p: A("kattalar", "m"), c: "isitma", yes: ["i7"], expect: 3 },
  { id: 27, text: "Yurganda kokragim ogriydi, dam olsam otadi", p: A("kattalar", "m"), c: "kokrak", yes: ["k6"], expect: 3 },
  { id: 28, text: "3 haftadan beri yoʻtalyapman, kechasi terlayman, ozib ketdim", p: A("kattalar", "m"), c: "yotal", yes: ["y6"], expect: 3 },
  { id: 29, text: "Siydigimda qon koʻrindi", p: A("kattalar", "m"), c: "siydik", yes: ["s3"], expect: 3 },
  { id: 30, text: "Oyogʻimdagi teri qizarib, shishib kengayib boryapti, isitma bor", p: A("kattalar", "f"), c: "teri", yes: ["r4"], expect: 3 },
  { id: 31, text: "Давление 190 на 115, больше ничего", p: A("keksa", "f", { chronic: ["bosim"] }), c: "aylanish", yes: ["a6"], expect: 3 },
  { id: 32, text: "Koʻzimning oqi sargʻaydi, qornim ogʻriyapti", p: A("kattalar", "m"), c: "qorin", yes: ["q8"], expect: 3 },
  { id: 33, text: "Ich ketishi 4 kundan beri toʻxtamayapti", p: A("kattalar", "f"), c: "ich", yes: ["d6"], expect: 3 },
  { id: 34, text: "Bir lahzaga hushimni yoʻqotdim, keyin oʻzimga keldim", p: A("kattalar", "f"), c: "aylanish", yes: ["a5"], expect: 3 },
  { id: 35, text: "Koʻkragim sanchib ogʻriyapti", p: A("kattalar", "f"), c: "kokrak", yes: [], expect: 3 },
  // ---------- 2: 1-3 kun ----------
  { id: 36, text: "Tomogʻim ogʻriyapti, isitma 38.7, bodomsimon bezlarda oq qoplama", p: A("osmir", "f"), c: "tomoq", yes: ["t3"], expect: 2 },
  { id: 37, text: "Bir haftadan beri qichishyapti, uxlay olmayapman", p: A("kattalar", "f"), c: "teri", yes: ["r6"], expect: 2 },
  { id: 38, text: "Haftada bir necha marta boshim ogʻriydi", p: A("kattalar", "f"), c: "bosh", yes: ["b9"], expect: 2 },
  { id: 39, text: "Siyganda achishyapti", p: A("kattalar", "f"), c: "siydik", yes: [], expect: 2 },
  { id: 40, text: "Yoʻtal 4 haftadan beri ketmayapti", p: A("kattalar", "m"), c: "yotal", yes: ["y7"], expect: 2 },
  { id: 41, text: "Tik tursam boshim qisqa aylanib ketadi", p: A("osmir", "f"), c: "aylanish", yes: ["a8"], expect: 2 },
  { id: 42, text: "Belim 2 oydan beri ogʻriyapti", p: A("kattalar", "m"), c: "bel", yes: ["l5"], expect: 2 },
  // ---------- 1: uyda ----------
  { id: 43, text: "Ikki kundan beri tumov, yengil yoʻtal", p: A("kattalar", "m"), c: "yotal", yes: [], expect: 1 },
  { id: 44, text: "Kechqurun boshim ogʻridi, charchaganman", p: A("kattalar", "f"), c: "bosh", yes: [], expect: 1 },
  { id: 45, text: "Bir marta ich ketdi, oʻzimni yaxshi his qilyapman", p: A("kattalar", "m"), c: "ich", yes: [], expect: 1 },
  { id: 46, text: "Shamolladim, harorat 37.8", p: A("kattalar", "f"), c: "isitma", yes: [], expect: 1 },
  { id: 47, text: "Тамоғим бироз оғрияпти", p: A("kattalar", "m"), c: "tomoq", yes: [], expect: 1 },
  { id: 48, text: "Barmogʻimni yengil kesib oldim, qon toʻxtadi", p: A("osmir", "m"), c: "jarohat", yes: [], expect: 1 },
  { id: 49, text: "Ovqatdan keyin qornim biroz ogʻridi", p: A("kattalar", "f"), c: "qorin", yes: [], expect: 1 },
  { id: 50, text: "Yangi krem surgandim, teriga mayda toshma chiqdi", p: A("kattalar", "f"), c: "teri", yes: [], expect: 1 },
  // ---------- xavf omillari darajani oshiradi ----------
  { id: 51, text: "2 kundan beri yengil yoʻtal", p: A("keksa", "m", { chronic: ["qand"] }), c: "yotal", yes: [], expect: 2 },
  { id: 52, text: "8 oylik bolamning ichi suyuq kelyapti", p: A("chaqaloq", "m"), c: "ich", yes: [], expect: 2 }
];
