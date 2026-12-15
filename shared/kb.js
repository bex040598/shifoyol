/*
 * ShifoYoʻl bilim bazasi (knowledge base).
 * Tuzilma NHS Pathways yondashuviga oʻxshaydi: alomat guruhi -> eng xavflisidan boshlab
 * tartiblangan farqlovchi savollar -> birinchi "Ha" javobi yoʻnaltirish darajasini belgilaydi.
 * Darajalar Infermedica'ning 5 bosqichli triaj shkalasiga mos:
 *   5 = 103 (tez yordam), 4 = shoshilinch (1-2 soat ichida qabulxona),
 *   3 = bugun (24 soat ichida shifokor), 2 = navbatdagi qabul (1-3 kun), 1 = uyda parvarish.
 * DIQQAT: klinik mazmun prototip. Pilotdan oldin shifokor tomonidan tasdiqlanishi shart.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SY_KB = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const LEVELS = {
    5: { code: "103", title: "Hozir 103 ga qoʻngʻiroq qiling", when: "Darhol", where: "Tez tibbiy yordam (103)",
      desc: "Bu belgilar hayot uchun xavfli holatga oʻxshaydi. Kutmang va oʻzingiz mashina haydab bormang.",
      now: ["103 raqamiga qoʻngʻiroq qiling va manzilni aniq ayting.", "Bemorni yolgʻiz qoldirmang, eshikni ochib qoʻying.", "Bemor ichayotgan dorilarni tayyorlab qoʻying."] },
    4: { code: "shoshilinch", title: "1–2 soat ichida shoshilinch yordam oling", when: "1–2 soat ichida", where: "Tuman tibbiyot birlashmasi qabulxonasi (shoshilinch boʻlim)",
      desc: "Holat shoshilinch koʻrikni talab qiladi, lekin hozircha 103 shart emas. Yetib borish imkoni boʻlmasa, 103 ga qoʻngʻiroq qiling.",
      now: ["Yaqin kishi bilan qabulxonaga boring.", "Pasport va ichayotgan dorilaringizni oling.", "Yoʻlda ahvol yomonlashsa, 103 ga qoʻngʻiroq qiling."] },
    3: { code: "bugun", title: "Bugun shifokorga murojaat qiling", when: "24 soat ichida", where: "Oilaviy poliklinika yoki tuman qabulxonasi",
      desc: "Shifokor bugun yoki eng kechi ertaga koʻrishi kerak.",
      now: ["Oilaviy poliklinikaga qoʻngʻiroq qilib, bugungi qabulga yoziling.", "Alomat qachon boshlanganini va harorat, bosim raqamlarini yozib boring."] },
    2: { code: "navbat", title: "Navbatdagi qabulga yoziling", when: "1–3 kun ichida", where: "Oilaviy shifokor",
      desc: "Holat shoshilinch emas, lekin shifokor koʻrigi kerak.",
      now: ["Oilaviy shifokoringizga yaqin kunlar uchun yoziling.", "Alomatlar kundaligini yuriting: qachon, qancha davom etdi, nima yengillatdi."] },
    1: { code: "uyda", title: "Uyda parvarish yetarli boʻlishi mumkin", when: "Kuzatib boring", where: "Uyda",
      desc: "Odatda bunday alomatlar bir necha kunda oʻtib ketadi. Quyidagi belgilardan biri paydo boʻlsa, qayta tekshiring.",
      now: ["Dam oling va koʻp suyuqlik iching.", "Dori faqat shifokor yoki farmatsevt maslahati bilan."] }
  };

  // Har qanday alomatda birinchi soʻraladigan hayot uchun xavfli belgilar
  const EMERGENCY = [
    { id: "e_hush", text: "Hushdan ketdi yoki uygʻotib boʻlmayapti" },
    { id: "e_nafas", text: "Nafas olmayapti yoki juda qiyin nafas olyapti" },
    { id: "e_qon", text: "Bosib turganda ham toʻxtamaydigan kuchli qon ketishi" },
    { id: "e_talvasa", text: "Talvasa (tutqanoq) boʻldi" },
    { id: "e_insult", text: "Yuz qiyshaydi, gap buzildi yoki qoʻl-oyoq bir tomonda kuchsizlandi" },
    { id: "e_kokrak", text: "Kuchli, ezuvchi koʻkrak ogʻrigʻi" },
    { id: "e_allergiya", text: "Yuz, lab yoki til shishib, nafas qisyapti" },
    { id: "e_chalkash", text: "Toʻsatdan hushi chalkashdi: ismini yoki yoshini ayta olmayapti" },
    { id: "e_jarohat", text: "Avtohalokat, balanddan yiqilish yoki boshqa ogʻir jarohat" },
    { id: "e_tolgoq", text: "Tugʻruq boshlandi: qogʻonoq suvi ketdi, toʻlgʻoq tez-tez, chaqaloq tugʻilmoqda" },
    { id: "e_zarar", text: "Oʻziga yoki boshqalarga zarar yetkazish xavfi bor" }
  ];

  const AGE_GROUPS = [
    { id: "chaqaloq", label: "1 yoshgacha" },
    { id: "bola", label: "1–4 yosh" },
    { id: "osmir", label: "5–15 yosh" },
    { id: "kattalar", label: "16–64 yosh" },
    { id: "keksa", label: "65 va undan katta" }
  ];

  const CHRONIC = [
    { id: "qand", label: "Qandli diabet" },
    { id: "yurak", label: "Yurak kasalligi" },
    { id: "bosim", label: "Yuqori qon bosimi" },
    { id: "opka", label: "Astma yoki surunkali oʻpka kasalligi" },
    { id: "buyrak", label: "Buyrak kasalligi" },
    { id: "immun", label: "Immuniteti pasaygan (kimyoterapiya, gormon dorilar)" }
  ];

  // when: { age: [guruhlar], sex: "f"|"m", pregnant: true|false }
  const C = (id, name, region, spec, def, questions, extra) => Object.assign({ id, name, region, spec, def, questions }, extra || {});
  const Q = (id, level, text, when) => ({ id, level, text, when: when || null });
  const ADULT = ["osmir", "kattalar", "keksa"];
  const KIDS = ["chaqaloq", "bola", "osmir"];

  const COMPLAINTS = [
    C("kokrak", "Koʻkrak ogʻrigʻi", "kokrak", "Oilaviy shifokor, keyin kardiolog", 3, [
      Q("k1", 5, "Ogʻriq ezuvchi, siquvchi yoki koʻkrakka ogʻir yuk bosgandek boʻlyaptimi?"),
      Q("k2", 5, "Ogʻriq chap qoʻl, jagʻ, boʻyin yoki kurakka tarqalyaptimi?"),
      Q("k3", 5, "Sovuq ter, nafas qisishi, koʻngil aynishi yoki kuchli holsizlik bilan birgami?"),
      Q("k4", 5, "Ogʻriq 15 daqiqadan beri oʻtmayaptimi?"),
      Q("k5", 4, "Nafas olganda ogʻriq kuchayadimi va yaqinda operatsiya, uzoq yoʻl yoki bir oyoq shishishi boʻlganmi?"),
      Q("k6", 3, "Ogʻriq yurganda yoki zinapoyaga chiqqanda paydo boʻlib, dam olganda oʻtadimi?"),
      Q("k7", 3, "Isitma va yoʻtal bilan birga, nafas olganda sanchiyaptimi?"),
      Q("k8", 2, "Ogʻriq bir nuqtada, bosganda yoki gavdani burganda kuchayadimi?")
    ], { selfCare: ["Ogʻir jismoniy ish qilmang."], safety: ["Ogʻriq ezuvchi boʻlib qolsa yoki qoʻl, jagʻga tarqalsa", "Nafas qisishi yoki sovuq ter paydo boʻlsa"] }),

    C("nafas", "Nafas qisishi", "kokrak", "Oilaviy shifokor, keyin pulmonolog", 3, [
      Q("n1", 5, "Gapirishga ham nafas yetmayaptimi (jumlani oxirigacha ayta olmaysizmi)?"),
      Q("n2", 5, "Lab, til yoki tirnoqlar koʻkarib ketdimi?"),
      Q("n3", 5, "Hush chalkashyaptimi yoki bemorni uygʻotish qiyinmi?"),
      Q("n4", 5, "Nafas olganda qovurgʻalar orasi ichiga tortilyaptimi?", { age: KIDS }),
      Q("n5", 5, "Toʻsatdan boshlandi va koʻkrak ogʻrigʻi bilan birgami?"),
      Q("n6", 4, "Astma yoki surunkali oʻpka kasalligi bor va odatiy ingalyator yordam bermayaptimi?"),
      Q("n7", 3, "Isitma va balgʻamli yoʻtal bilan birgami?"),
      Q("n8", 3, "Oyoqlar shishib, yotganda nafas qisishi kuchayadimi?"),
      Q("n9", 2, "Nafas qisishi faqat jismoniy zoʻriqishda, bir necha haftadan beri sekin kuchayib kelyaptimi?")
    ], { safety: ["Gapirish qiyinlashsa yoki lablar koʻkarsa", "Hush chalkashsa"] }),

    C("bosh", "Bosh ogʻrigʻi", "bosh", "Oilaviy shifokor, kerak boʻlsa nevrolog", 1, [
      Q("b1", 5, "Bu hayotingizdagi eng kuchli, bir necha soniyada boshlangan ogʻriqmi?"),
      Q("b2", 5, "Yuz qiyshayishi, gapning buzilishi, qoʻl yoki oyoqda kuchsizlik bormi?"),
      Q("b3", 5, "Harorat koʻtarilgan va shu bilan birga ensa qotib qoldimi yoki yorugʻlikka qaray olmayapsizmi?"),
      Q("b4", 4, "Boshga zarba tushgandan keyin boshlandimi?"),
      Q("b5", 4, "Koʻrish toʻsatdan buzildimi yoki bir koʻz qattiq ogʻriyaptimi?"),
      Q("b6", 4, "Kuchli bosh ogʻrigʻi bilan birga koʻz oldi qorongʻilashdimi yoki yuz-qoʻl shishdimi?", { pregnant: true }),
      Q("b7", 3, "Qon bosimingiz 180/110 yoki undan yuqorimi?"),
      Q("b8", 3, "Ogʻriq bir necha kundan beri har kuni kuchayib, ertalab qusish bilan kechyaptimi?"),
      Q("b9", 2, "Bosh ogʻrigʻi haftada bir necha marta takrorlanyaptimi?")
    ], { selfCare: ["Qorongʻi, tinch xonada dam oling.", "Suv iching, ovqatni oʻtkazib yubormang.", "Ekranga qarash vaqtini kamaytiring."], safety: ["Ogʻriq toʻsatdan juda kuchayib ketsa", "Isitma va ensa qotishi qoʻshilsa", "Yuz, qoʻl yoki gapda oʻzgarish boʻlsa"] }),

    C("isitma", "Isitma", "tana", "Oilaviy shifokor (bolalarda pediatr)", 1, [
      Q("i1", 5, "Teridagi toshma stakan bilan bosganda yoʻqolmayaptimi?"),
      Q("i2", 5, "Hush chalkashyaptimi, uygʻotish qiyinmi yoki talvasa boʻldimi?"),
      Q("i3", 5, "Ensa qotib qoldimi yoki yorugʻlikdan bezovta boʻlyaptimi?"),
      Q("i4", 5, "Nafas olish juda qiyinmi?"),
      Q("i5", 4, "Chaqaloq 3 oylikdan kichik va harorat 38 °C yoki undan yuqorimi?", { age: ["chaqaloq"] }),
      Q("i6", 4, "Bola suyuqlik ichmayapti, 12 soatdan beri siymayapti yoki juda sustmi?", { age: KIDS }),
      Q("i7", 3, "Harorat 39 °C yoki undan yuqorimi?"),
      Q("i8", 3, "Isitma 3 kundan beri tushmayaptimi?"),
      Q("i9", 3, "Yaqinda bezgak tarqalgan mamlakatga borganmisiz?"),
      Q("i10", 3, "Siyganda achishish yoki belning bir tomonida ogʻriq bormi?")
    ], { selfCare: ["Koʻp suyuqlik iching, yengil kiyining.", "Haroratni har 4–6 soatda oʻlchab yozib boring.", "Isitma tushiruvchi dorini yosh va vaznga mos dozada, yoʻriqnomaga koʻra bering."], safety: ["Bosganda yoʻqolmaydigan toshma chiqsa", "Ensa qotsa yoki hush chalkashsa", "Bola suyuqlik ichmay qolsa"] }),

    C("qorin", "Qorin ogʻrigʻi", "qorin", "Oilaviy shifokor, kerak boʻlsa jarroh", 1, [
      Q("q1", 5, "Qon qusyapsizmi yoki axlat qora, qatronsimonmi?"),
      Q("q2", 5, "Qorin taxtadek qattiq va unga tegish juda ogʻriqlimi?"),
      Q("q3", 5, "Homiladorlik ehtimoli bor va qorinning pastida kuchli ogʻriq yoki qon ketish bormi?", { sex: "f", age: ["osmir", "kattalar"] }),
      Q("q4", 4, "Ogʻriq oʻng pastki qismda boʻlib, kuchayib boryapti yoki yurganda kuchayadimi?"),
      Q("q5", 4, "Qayt qilish toʻxtamayapti, ich kelmay, gaz ham chiqmayaptimi?"),
      Q("q6", 4, "Ogʻriq juda kuchli va 2 soatdan beri oʻtmayaptimi?"),
      Q("q7", 3, "Ogʻriq isitma bilan birgami?"),
      Q("q8", 3, "Teri yoki koʻz oqi sargʻaydimi?"),
      Q("q9", 2, "Ogʻriq ovqatdan keyin takrorlanadimi yoki bir necha haftadan beri bormi?")
    ], { selfCare: ["Yengil ovqat yeng, yogʻli va achchiq ovqatdan saqlaning.", "Ozroq-ozroq suv iching."], safety: ["Ogʻriq kuchayib, bir joyga (ayniqsa oʻng pastga) toʻplansa", "Qon qusish yoki qora axlat boʻlsa", "Isitma qoʻshilsa"] }),

    C("yotal", "Yoʻtal, shamollash", "kokrak", "Oilaviy shifokor, kerak boʻlsa pulmonolog yoki ftiziatr", 1, [
      Q("y1", 5, "Koʻp miqdorda (bir qoshiqdan koʻp) qon tupuryapsizmi?"),
      Q("y2", 5, "Kuchli nafas qisishi yoki lablar koʻkarishi bormi?"),
      Q("y3", 4, "Yoʻtalganda «it hurishi»ga oʻxshash ovoz chiqadi va tinch turganda ham xirillayaptimi?", { age: KIDS }),
      Q("y4", 3, "Balgʻamda qon izlari bormi?"),
      Q("y5", 3, "Isitma 3 kundan beri bormi yoki nafas olganda koʻkrak sanchiyaptimi?"),
      Q("y6", 3, "Yoʻtal 3 haftadan koʻp, kechasi terlash yoki ozib ketish bilan kechyaptimi?"),
      Q("y7", 2, "Yoʻtal 3 haftadan koʻp davom etyaptimi?")
    ], { selfCare: ["Iliq suyuqlik, asal (1 yoshdan katta bolalar va kattalarga) yordam beradi.", "Xonani shamollatib turing, chekmang."], safety: ["Nafas qisishi paydo boʻlsa", "Qon tupursa", "Isitma 3 kundan oshsa"] }),

    C("tomoq", "Tomoq ogʻrigʻi", "bosh", "Oilaviy shifokor, kerak boʻlsa LOR", 1, [
      Q("t1", 5, "Nafas olish yoki soʻlak yutish juda qiyin, ogʻizdan soʻlak oqyaptimi?"),
      Q("t2", 4, "Ogʻiz ochish qiyin va tomoqning bir tomonida kuchli shish bormi?"),
      Q("t3", 2, "Harorat 38.5 °C dan yuqori va bodomsimon bezlarda oq-yiringli qoplama bormi?"),
      Q("t4", 2, "Tomoq ogʻrigʻi 1 haftadan koʻp davom etyaptimi?")
    ], { selfCare: ["Iliq tuzli suv bilan chayqang.", "Iliq ichimliklar iching."], safety: ["Yutish yoki nafas olish qiyinlashsa", "Ogʻiz ochilmay qolsa"] }),

    C("ich", "Ich ketishi, qayt qilish", "qorin", "Oilaviy shifokor, kerak boʻlsa infeksionist", 1, [
      Q("d1", 5, "Qusuqda yoki axlatda koʻp qon bormi?"),
      Q("d2", 5, "Qayt qilish bilan birga ensa qotishi yoki kuchli bosh ogʻrigʻi bormi?"),
      Q("d3", 4, "Kuchli chanqoq, 8 soatdan beri siymaslik, koʻz choʻkishi yoki kuchli holsizlik bormi?"),
      Q("d4", 4, "Bola suyuqlikni ham qusib tashlayaptimi va juda sustmi?", { age: KIDS }),
      Q("d5", 3, "Axlatda ozroq qon yoki shilliq bormi?"),
      Q("d6", 3, "Ich ketishi 3 kundan, qayt qilish 1 kundan beri toʻxtamayaptimi?"),
      Q("d7", 3, "Qandli diabet bor va qand darajasi beqarormi?")
    ], { selfCare: ["Tuz-suv eritmasini (masalan, dorixonadagi regidratatsiya kukuni) ozroq-ozroq, tez-tez iching.", "Qoʻlni sovun bilan yuving, oila aʼzolariga alohida sochiq bering."], safety: ["Siydik kamayib ketsa", "Axlatda qon paydo boʻlsa", "Bola sust boʻlib qolsa"] }),

    C("aylanish", "Bosh aylanishi, qon bosimi, hushdan ketish", "bosh", "Oilaviy shifokor, kerak boʻlsa kardiolog yoki nevrolog", 2, [
      Q("a1", 5, "Hushdan ketdi va hali toʻliq oʻziga kelmadimi?"),
      Q("a2", 5, "Yuz qiyshayishi, gap buzilishi yoki bir tomonda kuchsizlik bormi?"),
      Q("a3", 5, "Koʻkrak ogʻrigʻi yoki juda tez, notekis yurak urishi bilan birgami?"),
      Q("a4", 4, "Qon bosimi 180/120 dan yuqori va bosh ogʻrigʻi yoki koʻrish buzilishi bormi?"),
      Q("a5", 3, "Qisqa vaqt hushdan ketib, keyin oʻziga keldimi?"),
      Q("a6", 3, "Qon bosimi 180/110 dan yuqori, lekin boshqa belgi yoʻqmi?"),
      Q("a7", 3, "Atrof aylanib, qusish bilan birga yura olmayapsizmi?"),
      Q("a8", 2, "Tik turganda qisqa bosh aylanishi boʻlib, tez oʻtib ketadimi?")
    ], { selfCare: ["Oʻtirib yoki yotib dam oling, keskin turmang.", "Qon bosimini oʻlchab yozib boring."], safety: ["Hushdan ketsa", "Yuz, qoʻl yoki gapda oʻzgarish boʻlsa", "Koʻkrak ogʻrisa"] }),

    C("siydik", "Siyganda ogʻriq yoki achishish", "qorin", "Oilaviy shifokor, kerak boʻlsa urolog yoki ginekolog", 2, [
      Q("s1", 4, "Belning bir tomonida kuchli ogʻriq, isitma va titroq bormi?"),
      Q("s2", 4, "Umuman siya olmayapsizmi va qorin pastida ogʻriq bormi?"),
      Q("s3", 3, "Siydikda qon bormi?"),
      Q("s4", 3, "Homiladormisiz?", { sex: "f", age: ["osmir", "kattalar"] }),
      Q("s5", 3, "Isitma bilan birgami?")
    ], { selfCare: ["Koʻproq suv iching.", "Siydikni uzoq ushlab turmang."], safety: ["Belda ogʻriq va titroq paydo boʻlsa", "Siya olmay qolsangiz"] }),

    C("bel", "Bel ogʻrigʻi", "bel", "Oilaviy shifokor, kerak boʻlsa nevrolog yoki travmatolog", 1, [
      Q("l1", 5, "Ogʻriq toʻsatdan, yirtilgandek boshlanib, qorin yoki koʻkrakka ham oʻtyaptimi?"),
      Q("l2", 4, "Oyoqlarda toʻsatdan kuchsizlik, chot sohasida uvishish yoki siydik, ichni tuta olmaslik bormi?"),
      Q("l3", 3, "Yiqilish yoki zarbadan keyin boshlandimi?"),
      Q("l4", 3, "Isitma bilan birgami yoki sababsiz ozib ketish bormi?"),
      Q("l5", 2, "Ogʻriq 6 haftadan koʻp davom etyaptimi?")
    ], { selfCare: ["Yotib qolmang: yengil harakat tiklanishni tezlashtiradi.", "Ogʻir yuk koʻtarmang, iliq kompress qiling."], safety: ["Oyoqlarda kuchsizlik yoki uvishish paydo boʻlsa", "Siydik yoki ichni tuta olmasangiz"] }),

    C("teri", "Toshma, qichishish, allergiya", "teri", "Oilaviy shifokor, kerak boʻlsa dermatolog yoki allergolog", 1, [
      Q("r1", 5, "Lab, til yoki yuz shishib, nafas olish qiyinlashdimi?"),
      Q("r2", 5, "Toshma stakan bilan bosganda yoʻqolmaydi va isitma bormi?"),
      Q("r3", 4, "Terida koʻp pufaklar bor va ogʻiz yoki koʻz shilliq qavati ham zararlandimi?"),
      Q("r4", 3, "Teri qizarib, shishib, tez kengayib boryapti va isitma bormi?"),
      Q("r5", 3, "Yangi dori ichgandan keyin toshma chiqdimi?"),
      Q("r6", 2, "Qichishish bir necha kundan beri, uyquga xalaqit beryaptimi?")
    ], { selfCare: ["Yangi kosmetika, kir yuvish vositasi yoki ovqatni toʻxtatib koʻring.", "Teri qashlamang, sovuq kompress qiling."], safety: ["Yuz yoki til shishsa", "Toshma bosganda yoʻqolmasa va isitma boʻlsa"] }),

    C("jarohat", "Jarohat, kuyish, hayvon tishlashi", "qol", "Travmatolog yoki jarroh", 1, [
      Q("j1", 5, "Bosib turganda ham qon ketishi toʻxtamayaptimi?"),
      Q("j2", 5, "Boshga zarbadan keyin hushdan ketdi, talvasa boʻldi yoki qayta-qayta qusyaptimi?"),
      Q("j3", 5, "Kuyish katta maydonda (bemor kaftidan 10 baravar katta) yoki yuz, nafas yoʻllari kuyganmi?"),
      Q("j4", 4, "It, mushuk yoki boshqa hayvon tishladimi yoki tirnadimi?"),
      Q("j5", 4, "Suyak singanga oʻxshaydimi (shakli oʻzgargan, tayanib boʻlmaydi)?"),
      Q("j6", 4, "Yara chuqur, chetlari ochilib turibdi yoki ichida begona jism bormi?"),
      Q("j7", 3, "Kuyish kaftdan katta yoki pufak paydo boʻldimi?"),
      Q("j8", 3, "Yara qizarib, yiringlab, shishib boryaptimi?"),
      Q("j9", 3, "Zanglagan narsa kirdi va oxirgi qoqshol emlashi 10 yildan oldin boʻlganmi?")
    ], { selfCare: ["Yarani oqar toza suv bilan yuving, toza bint bilan bosib turing.", "Kuyishni 20 daqiqa sovuq (muzli emas) oqar suvga tuting."], safety: ["Yara qizarib, yiringlasa yoki isitma chiqsa", "Barmoqlar uvishsa yoki rangi oʻzgarsa"] }),

    C("homila", "Homiladorlik paytida bezovtalik", "qorin", "Homiladorlikni kuzatayotgan akusher-ginekolog", 2, [
      Q("h1", 5, "Kuchli qon ketishi yoki qorinda kuchli, doimiy ogʻriq bormi?"),
      Q("h2", 5, "Talvasa boʻldimi?"),
      Q("h3", 4, "Kuchli bosh ogʻrigʻi, koʻz oldi qorongʻilashishi yoki yuz-qoʻl toʻsatdan shishdimi?"),
      Q("h4", 4, "Qogʻonoq suvi ketdimi?"),
      Q("h5", 4, "Bolaning harakati odatdagidan kamaydi yoki sezilmayaptimi (24 haftadan keyin)?"),
      Q("h6", 3, "Siyganda achishish yoki isitma bormi?"),
      Q("h7", 3, "Kuniga koʻp marta qayt qilyapsiz va ovqat, suv ushlanmayaptimi?")
    ], { only: { pregnant: true }, selfCare: ["Dam oling, suyuqlik iching."], safety: ["Qon ketsa yoki qogʻonoq suvi ketsa", "Bola harakati kamaysa", "Kuchli bosh ogʻrigʻi va shish paydo boʻlsa"] })
  ];

  // Erkin matndan alomatni topish uchun sinonimlar (lotin, kirill->lotin, rus tilida keng tarqalgan soʻzlar)
  const SYNONYMS = {
    kokrak: ["kokrak", "yurak ogri", "yuragim", "yurak sanch", "tosh ogri", "tosh ost", "toshim ogri", "toshimda", "grudi", "grud", "serdce", "serdts"],
    nafas: ["nafas", "dim siq", "hansira", "bogil", "odishk", "dyshat", "zadyx", "zadykh"],
    bosh: ["bosh ogri", "boshim", "boshimning", "migren", "golova bol", "bolit golov", "golovnaya bol", "bosh yorilay", "bosh lov"],
    isitma: ["isitma", "harorat", "temperatur", "qizdir", "titrayap", "titroq", "issigim"],
    qorin: ["qorin", "oshqozon", "jigildon", "zarda", "izjog", "kekir", "jivot", "zhivot", "qornim", "ichak ogri", "kindik"],
    yotal: ["yotal", "shamolla", "tumov", "burun", "kashel", "prostud", "balgam"],
    tomoq: ["tomoq", "tamoq", "gorlo", "yutin", "angina", "bodomsimon"],
    ich: ["ich ket", "ichi suyuq", "ich suyuq", "axlat suyuq", "qayt", "qus", "kongil ayn", "ponos", "rvot", "toshnit", "diarey", "zaharlan"],
    aylanish: ["bosh aylan", "boshim aylan", "bosim", "davlen", "hushdan", "hushim", "golovokrujen", "obmorok", "gipertoni"],
    siydik: ["siydik", "siyganda", "siyish", "mochi", "pochk", "buyrak", "sistit"],
    bel: ["bel ogri", "belim", "orqa ogri", "spin", "poyasnits", "umurtqa", "grija", "churra"],
    teri: ["toshma", "teri", "terim", "qichi", "allergi", "syp", "zud", "krapivnits", "dog"],
    jarohat: ["jarohat", "kesil", "kesib", "kesdi", "kuydi", "kuyish", "kuyib", "yiqil", "sindi", "singan", "tishla", "it qop", "travm", "ozhog", "perelom", "zarba", "urildi", "yara"],
    homila: ["homilador", "qogonoq", "beremen", "tolgoq", "chaqaloq qimirla"]
  };
  const EMERGENCY_WORDS = ["hushdan ketdi", "hushidan ketdi", "uygonmayapti", "nafas olmayapti", "nafas ololmayapti", "qon toxtamayapti", "talvasa", "tutqanoq", "insult", "falaj", "yuzi qiyshay", "yuzim qiyshay", "qoli kuchsiz", "qolim kuchsiz", "oyogi kuchsiz", "oyogim kuchsiz", "qoli ishlamay", "gapi chalkash", "gapi buzil", "gapira olmay", "tili aylanmay", "tili tutil", "perekosilo", "onemela ruka", "ne mozhet govorit", "oʻzimni oʻldir", "ozimni oldir", "yashagim kelmayapti", "suitsid", "ne dyshit", "poteryal soznan"];

  return { LEVELS, EMERGENCY, AGE_GROUPS, CHRONIC, COMPLAINTS, SYNONYMS, EMERGENCY_WORDS, VERSION: "2026.12.15" };
});
