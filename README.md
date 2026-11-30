# ShifoYoʻl

ShifoYoʻl alomatga qarab **qayerga va qanchalik tez** borish kerakligini oʻzbek tilida koʻrsatadigan veb-sayt. Har bir fuqaroning shaxsiy kabineti, oila aʼzolari profillari, tekshiruvlar tarixi va dori eslatmalari bor. Zakovat Hackaton, “Sogʻliq va farovonlik” yoʻnalishi.

## Analoglar va DMED'dan farqi

| Manba | Undan olingan gʻoya |
| --- | --- |
| Helsenorge (Norvegiya), 1177 (Shvetsiya) — milliy portallar | Tuzilma: «Nima qidiryapsiz?», xizmat plitkalari, uch asosiy harakat. Kirish davlat elektron identifikatsiyasi orqali (bizda OneID) |
| NHS 111 online (Angliya) | Birinchi ekranda favqulodda belgilar roʻyxati va «Bularning hech biri yoʻq» tugmasi. Savollar eng xavflisidan boshlanadi |
| Infermedica / Symptomate | 5 darajali triaj. Majburiy roziliklar: shartlar va sogʻliq maʼlumotlari |
| Ada Health | Bemor profili, oila aʼzolari, shifokorga beriladigan hisobot |
| Oʻzbekiston Raqamli sogʻliqni saqlash platformasi | HL7 FHIR R5 formatida eksport |

**DMED** — elektron karta, qabulga yozilish va retsept tizimi. U odam qaysi shifokorga borishni **bilganda** ishlaydi. ShifoYoʻl esa undan oldingi qadamni bajaradi:

1. Shifokor tasdiqlaydigan qoidalar asosida 5 darajali yoʻnaltirish beradi. Bu erkin AI-chat emas.
2. Ilova oʻrnatish shart emas. Sayt internet sust boʻlsa ham ishlaydi, kirill yozuvi va ovozli kiritish bor.
3. Tuman boʻyicha anonim sindromik kuzatuv olib boriladi: hamshira panelida keskin koʻpayish signali chiqadi.
4. DMED bilan integratsiya qilinadi: natijada DMED havolasi va FHIR xulosasi beriladi.

## Imkoniyatlar

- **Tekshiruv** roʻyxatdan oʻtmasdan ham ishlaydi, chunki favqulodda holatda login toʻsiq boʻlmasligi kerak. U 11 ta xavfli belgi, 14 ta alomat va 103 ta savoldan iborat. Erkin matn lotin, kirill va rus tilida tushuniladi; interfeys 4 xil yozuv/tilda, tana xaritasi bor.
- **Kirish ikki usulda:**
  - OneID (OAuth 2.0, id.egov.uz);
  - telefon raqami, SMS kod (Eskiz.uz) va parol.
- **Shaxsiy kabinet:**
  - oila aʼzolari (eng koʻpi 10 profil), yosh, jins, homiladorlik, surunkali kasalliklar, allergiya, hudud;
  - tekshiruvlar tarixi va 24 soatdan keyingi «ahvolingiz qanday?» soʻrovi;
  - dori eslatmalari va kalendar fayli (.ics).
- **Sozlamalar:**
  - parolni oʻzgartirish;
  - faol sessiyalar roʻyxati va boshqa qurilmalardan chiqish;
  - roziliklarni boshqarish;
  - maʼlumotlarni JSON va FHIR formatida yuklab olish;
  - hisobni oʻchirish.
- **Hamshira paneli** (nurse/admin rollari): kunlar, alomatlar, darajalar va tumanlar boʻyicha statistika, sindromik signallar, 24 soatdan keyingi natijalar.
- **Qoʻllanma:** har bir alomat boʻyicha «qachon 103», «qachon shifokorga» va uyda parvarish.
- **Bemor huquqlari va murojaat:** «Fuqarolar sogʻligʻini saqlash toʻgʻrisida»gi Qonunning 24–25-moddalari, murojaat kanallari (muassasa → hududiy boshqarma → vazirlik 1003 → sud) va shikoyat/taklif/savol shakli. Murojaatlar shifrlanadi; fuqaro holat va javobni «Kabinet → Murojaatlarim»da koʻradi, xodim panelda javob beradi.
- **Auditoriya boʻyicha menyu** (Estoniya Tervisekassa uslubida): fuqarolar, shifokorlar, hamkorlar.
- **Maxsus imkoniyatlar:** kuchli kontrast, uch xil shrift oʻlchami (tanlov saqlanadi), WCAG 2.1 AA (axe-core bilan tekshiriladi).
- **Til:** oʻzbek (lotin va kirill), rus, ingliz. Lugʻat `tools/i18n/*.tsv` fayllarida; `node tools/i18n/build.js` uni `public/i18n/ru.js` va `en.js` ga yigʻadi. `tests/i18n.test.js` bilim bazasi, hududlar va server xabarlari toʻliq tarjima qilinganini tekshiradi, `tools/i18n-collect.js` esa brauzerda barcha sahifalarni aylanib, tarjima qilinmagan matnlarni topadi.

## Xavfsizlik

| Talab | Amalga oshirilishi |
| --- | --- |
| Parollar | scrypt (N=16384), NIST SP 800-63B boʻyicha kamida 8 belgi, keng tarqalgan parollar taqiqlangan |
| Bruteforce | 5 ta notoʻgʻri urinishdan keyin 15 daqiqaga blok. SMS kod: 5 urinish, 10 daqiqada 3 tadan ortiq yuborilmaydi |
| Sessiya | Tasodifiy 256-bitli token, bazada SHA-256 xeshi, cookie `HttpOnly`, `SameSite=Lax`, `Secure` |
| CSRF | Oʻzgartiruvchi soʻrovlar `X-Requested-With: shifoyol` sarlavhasini talab qiladi |
| Sogʻliq maʼlumotlari | AES-256-GCM bilan shifrlanadi (profillar, tekshiruvlar, dorilar) |
| OneID PINFL | Ochiq saqlanmaydi, faqat HMAC-xesh koʻrinishida |
| Sarlavhalar | Helmet: CSP (`script-src 'self'`, `frame-ancestors 'none'`), HSTS |
| Audit | Kirish, eksport, parol, rol va oʻchirish harakatlari jurnalga yoziladi |
| Server tekshiruvi | Mijoz yuborgan natija eʼtiborga olinmaydi, server javoblar asosida qayta hisoblaydi |

## Ishga tushirish

```bash
npm install
npm start            # http://localhost:3000 (ishlab chiqarishda DEMO_OTP va demo-OneID avtomatik yoqiladi)
npm test             # 30 ta unit, API, xavfsizlik va vinyetka testi
npm run test:e2e     # brauzerda 50 ta tekshiruv + WCAG 2.1 AA
npm run vignettes    # klinik vinyetkalar hisoboti
npm run key          # DATA_KEY yaratish
```

| Muhit oʻzgaruvchisi | Vazifasi |
| --- | --- |
| `NODE_ENV=production` | Ishlab chiqarish rejimi (DATA_KEY majburiy) |
| `DATA_KEY` | Shifrlash kaliti (32 baytli base64 yoki kamida 32 belgili satr) |
| `DB_FILE` | SQLite fayli |
| `ADMIN_PHONES` | Administrator boʻladigan telefonlar, vergul bilan |
| `DEMO_OTP=1` | SMS kodni ekranda koʻrsatish (faqat demo uchun!) |
| `SMS_PROVIDER=eskiz`, `ESKIZ_EMAIL`, `ESKIZ_PASSWORD`, `ESKIZ_FROM` | Haqiqiy SMS |
| `ONEID_CLIENT_ID`, `ONEID_CLIENT_SECRET`, `ONEID_SCOPE`, `PUBLIC_URL` | Haqiqiy OneID |
| `ONEID_MOCK=1` | Demo-OneID |
| `ANTHROPIC_API_KEY` | Ixtiyoriy: erkin matnni til modeli bilan tushunish (qarorga taʼsir qilmaydi) |

## Render'ga joylash

1. Loyihani GitHub'ga yuklang.
2. https://dashboard.render.com saytida **New → Blueprint** ni tanlang va repozitoriyni ulang. `render.yaml` hamma sozlamani oʻzi belgilaydi.
3. `ADMIN_PHONES` maydoniga oʻz raqamingizni yozing, masalan `+998901234567`. Shu raqam bilan roʻyxatdan oʻtsangiz, hamshira paneli ochiladi.
4. Bepul tarifda disk vaqtinchalik, shuning uchun qayta deploy qilinganda foydalanuvchilar oʻchadi. Pilot uchun **Disk** qoʻshing (`DB_FILE=/var/data/shifoyol.db`) yoki pullik tarifga oʻting.

## Haqiqiy ishga tushirishdan oldin

- [ ] OneID operatori bilan shartnoma tuzib, `client_id` va `client_secret` oling. `one_code`, `one_authorization_code` va `one_access_token_identify` parametrlarini berilgan hujjat bilan solishtiring.
- [ ] Eskiz.uz akkauntini oching va SMS shablonini tasdiqlating. Keyin `DEMO_OTP` ni oʻchiring.
- [ ] Klinik mazmunni (`shared/kb.js`) kamida ikki shifokor tasdiqlasin. Vinyetkalarni ular mustaqil yozsin.
- [ ] Shaxsga doir maʼlumotlar bazasini davlat reyestrida roʻyxatdan oʻtkazing (OʻRQ-547).
- [ ] `data/clinics.json` faylini haqiqiy muassasalar bilan almashtiring.
