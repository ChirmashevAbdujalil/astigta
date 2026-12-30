# ASTI CITY GAME

Brauzerda o‘ynaladigan 3D o‘yin. Server Python’da (Django 5.2 LTS), 3D qismi JavaScript’da (`static/`), chunki u o‘yinchining brauzerida ishlaydi.

## Kompyuterda sinab ko‘rish

Python 3.10 yoki yangiroq kerak.

```
python3 -m venv venv
venv/bin/pip install -r requirements.txt
venv/bin/python manage.py migrate
venv/bin/python manage.py createsuperuser
venv/bin/python manage.py runserver
```

Windows’da `venv/bin/` o‘rniga `venv\Scripts\`. O‘yin: http://localhost:8000, admin: http://localhost:8000/admin/

## Serverga o‘rnatish

aHOST (cPanel yoki VDS) uchun qadamma-qadam: [docs/AHOST.md](docs/AHOST.md). Docker: `docker build -t asti .`, so‘ng `docker run -d -p 127.0.0.1:3000:3000 -v asti-data:/data --env-file .env -e HOST=0.0.0.0 asti`, oldiga HTTPS’li nginx qo‘ying.

O‘rnatishda ham, yangilashda ham bitta buyruq: `python manage.py tayyorla`. U bazani, statik fayllarni va admin hisobini tayyorlaydi.

## Ro‘yxatdan o‘tish

Shart: o‘yindagi ism, jins, login, parol, rozilik. Ixtiyoriy: hudud, jamoa (maktab, institut, mahalla), email. Email faqat parolni tiklash uchun va `.env` da pochta sozlansa ishlaydi. Boshqa o‘yinchilarga ism, jamoa va ochko ko‘rinadi; login, email va jins ko‘rsatilmaydi.

## O‘yinchi hamyonini to‘ldirish

Admin panel → *O‘yinchilar*. Bitta odamga: sahifasini ochib, «Hamyonni to‘ldirish». Bir nechtasiga: belgilab, *Harakat* → «Tanlanganlarning hamyonini to‘ldirish». O‘yinda turgan odamga pul darrov, qolganlarga keyingi kirishda tushadi. Kim, kimga, qancha bergani *Hamyon to‘ldirishlar* bo‘limida, uni o‘zgartirib bo‘lmaydi. Bir martalik chegara 100 000 000 so‘m.

## Xaritadan istalgan joyga

Xaritada (M) joy yoki ko‘cha nomini qidiring yoki xaritaning o‘zini bosing. Tanlangan joyga yo‘l chizig‘i, taksi yoki 50 000 so‘mga bir zumda o‘sha yerda paydo bo‘lish mumkin. Narx: `static/game.js` dagi `PAYDO`. Missiya, ish va o‘quv kuni paytida ishlamaydi.

## Ochkolar

| Natija | Ochko | 24 soatda ko‘pi bilan |
|---|---|---|
| Yakka missiya yoki kasb ishi | 20 (faqat birinchi marta) | har biri bir marta |
| O‘quv kuni | 10 | 10 ta |
| O‘quv haftasi | hafta bali (0–100) | 2 ta |
| Sessiya | balning yarmi (0–50) | 2 ta |
| Do‘stlar bilan missiya | 15, futbol, poyga yoki quvla-topda yutsa 20 | 10 ta |

Jamoa va hudud ochkosi eng yaxshi 10 a’zosining yig‘indisi. Yakka natijalar brauzerdan keladi: chegaralar soxtalashtirishni cheklaydi, lekin butunlay yo‘qotmaydi. Sovrinli tanlov o‘tkazsangiz, g‘oliblarni admin panelda tekshiring; soxta natijaning ochkosini u yerda 0 qilsa bo‘ladi.

## Telefonda

O‘yin yonbosh ekranda o‘ynaladi. Android’da o‘yin boshlanganda to‘liq ekran yonboshga qulflanadi, iPhone’da telefonni qo‘lda burish kerak.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `config/` | Sozlamalar, manzillar, `wsgi.py` (cPanel), `asgi.py` (VDS) |
| `apps/accounts/` | O‘yinchi modeli, ro‘yxatdan o‘tish, kirish, parolni tiklash, admin panel, viloyat, shahar va tuman hokimlari |
| `apps/game/` | Natijalar, ochkolar, reyting, yutuqlar |
| `apps/social/` | Do‘stlik so‘rovlari |
| `apps/live/hub.py`, `world.py`, `missions.py` | Umumiy shahar, jamoa, hamkorlik missiyalari |
| `apps/live/bridge.py` | Server bir nechta jarayonda ishlasa ham (cPanel), jonli o‘yin bitta bo‘lib qoladi |
| `apps/live/views.py`, `socket.py` | O‘yinchi bilan aloqa: HTTP yoki WebSocket |
| `apps/core/` | JSON API uchun umumiy tekshiruvlar, `tayyorla` buyrug‘i |
| `templates/` | O‘yin sahifasi va parolni tiklash sahifalari |
| `passenger_wsgi.py`, `run.py`, `deploy/` | cPanel, VDS va nginx uchun ishga tushirish fayllari |
| `static/ishlar.js` | Oddiy aholi uchun ishlar: mahalla, shahar xizmati, haydovchi, hunar, qishloq, ziyoli, sport, hokimiyat (45 ta) va umumiy yordamchilar. Yangi ish qo‘shsang, nomini `apps/game/scoring.py` dagi `JOBS` ga ham yoz |
| `static/kasblar.js` | Viloyat kasblari bo‘yicha yana 53 ta ish: Asakada avtozavod, Shahrixonda pichoqchilik, Baliqchida issiqxona, Xonobodda GES va hokazo. Ko‘pi bino ichida bajariladi |
| `static/uyish.js` | Bino ichidagi 49 ta iltimos: istalgan uy, kvartira, do‘kon yoki idoraga kirsang, egasi ish topshiradi. Nomlari `JOBS` da ham turadi |
| `static/nur.js` | Yo‘nalish nuri: haydayotganda mashina tagidan manzilgacha yo‘l bo‘ylab yonadigan chiziq. Xaritadagi belgi — ko‘k, missiya — sariq |
| `static/garaj.js` | Viloyat bo‘yicha 24 ta ishxona hovlisi (YPX bo‘limi ham): joyi, garaj binosi, kasbga mos 4 tadan mashina. Yangi ishxona uchun `JOYLAR` ga bitta yozuv qo‘sh |
| `static/ishxona.js` | Ishxonalardagi 46 ta smena. Lavozimlar: Shogird, 3 smenadan keyin Usta, 8 smenadan keyin Brigadir. Nomlari `JOBS` da ham turadi |
| `static/ypx.js` | YPX: 7 ta smena (patrul, radar, quvish, yo‘l hodisasi, kuzatib borish, maktab oldi, qidiruv), jonli mashinalar va unvonlar: Serjant, 3 smenadan Katta serjant, 6 — Leytenant, 10 — Katta leytenant, 15 — Kapitan. Nomlari `JOBS` da ham turadi |
| `static/sirena.js` | Xizmat mashinalarining sirenasi va mayoqchasi (G tugmasi): atrofdagi mashinalar chetga oladi |
| `static/shoxobcha.js` | 44 ta yoqilg‘i shaxobchasi (metan, propan, benzin; benzinda elektromobil quvvatlagichi ham): joylari, binosi, navbat yo‘lagi |
| `static/navbat.js` | Shaxobchadagi jonli navbat: mashinalar keladi, kutadi, quydiradi, ketadi; haydovchilardan navbat so‘rash va tortishuv. Mashina baki ham shu yerda (`makeBak`): faqat erkin sayrda sarflanadi, yoqilg‘i turi kuchga ta’sir qiladi |
| `static/quyish.js` | «Yoqilg‘i va navbat» bo‘limidagi 10 ta missiya. Nomlari `JOBS` da ham turadi |
| `static/kibr.js` | «Kibr ko‘cha 24/7» bo‘limidagi 8 ta kechki missiya: ofitsiant, yetkazish, taom blogeri, elektrik, qochgan mijoz, kross, yo‘qolgan telefon, festival. Nomlari `JOBS` da ham turadi |
| `static/yangi.js` | Yangi missiyalar uchun umumiy yordamchilar: hududlar ro‘yxati, poyga trassasi va raqiblar, quvish, pistirma, saqlanadigan holat (`x.esda`, profilda `esda`) |
| `static/hikoya.js` | «Andijonlik» bosh hikoyasi: 12 qism, tanlovlar va turli yakunlar |
| `static/liga.js` | Tungi poyga ligasi: 16 hududda bittadan raqib va viloyat chempionati. Sovrin mashinalari `static/shop.js` da narxi −1 |
| `static/shikast.js` | Mashina shikasti: ezilish, tutun, motor kuchi. Faqat erkin sayrda |
| `static/ustaxona.js` | Ishxona hovlilaridagi ustaxona: tuzatish, tyuning (rang, motor, disk, neon, tonirovka, raqam) va mashina buyurtmalari |
| `static/telefon.js` | Telefon (T): qo‘ng‘iroq, SMS, buyurtma, radio, taksi, selfi, obro‘, rekordlar |
| `static/radio.js` | Mashina radiosi (R): musiqa WebAudio bilan shu yerda yoziladi, tayyor fayl yo‘q |
| `static/voqea.js` | Tasodifiy voqealar (o‘g‘ri, buzilgan mashina, kelin karvoni, yo‘lovchi, hamyon) va mahalla obro‘si |
| `static/tryuk.js` | Drift (Space) va 20 ta tramplin, rekordlari `/api/rekord` da |
| `static/quvgin.js` | Ko‘chadagi istalgan mashinani minish, YPX quvg‘ini: 1–5 yulduz, to‘siq, berkinish, rang almashtirish |
| `static/izquvar.js` | Izquvar: 6 ta ish, dalil va guvohlar, aybdor har safar boshqa |
| `static/biznes.js` | O‘z biznesing: choyxona, avtomoyka, novvoyxona. Ishchi, narx, kunlik daromad |
| `static/xazina.js` | Bobur xazinasi: viloyat bo‘ylab 40 ta yashirin tanga va oxirgi sir |
| `static/otbozi.js` | Ot minish darsi, choparlik, ot poygasi, ko‘pkari |
| `static/ot.js`, `static/ot/` | Ot: 6 xil tus, qadam, yo‘rtish, chopish va chavandoz. Modelini `tools/ot.py` yasaydi |
| `static/ichki.js` | Binolarning ichi: har bir binoga kirsa bo‘ladi (eshigi to‘silgan bo‘lsa, ko‘chadan yetib boriladigan yon kirish topiladi va «KIRISH» taxtachasi qo‘yiladi), 26 xil xona (uy, kvartira, do‘kon, bank, shifoxona, sex…). Xona kirganda yasaladi, chiqqanda o‘chiriladi |
| `static/hayot.js` | Ko‘cha hayoti: gaplashib turganlar, bekatda kutayotganlar, bozor rastalari, koptok o‘ynayotgan bolalar |
| `static/mashina.js` | Mashinalar: Damas, Conecto avtobusi, Matiz, Nexia, Cobalt, Gentra, Camaro, Isuzu furgoni. Yangi model uchun `MODEL` ga o‘lchamlari va chizmasini qo‘sh |
| `static/avto.js` | Yengil mashinalar: Onix, Tracker, Malibu, Captiva, Equinox, Traverse, Tahoe, Spark, Nexia 3, BYD va Kia rusumlari. Narxi `static/shop.js` da |
| `static/ekomobil.js` | ASTI ekomobili: institut talabalari yasagan mashina, suratlari bo‘yicha. Kesimlar bo‘ylab cho‘zilgan alohida kuzov. Yonidagi institut logotipi `static/logo.webp` |
| `static/ishmashina.js` | Ish mashinalari: tez yordam va o‘t o‘chirish, samosval, beton mikser, evakuator, traktor, paxta terish mashinasi, yuklagich va boshqalar |
| `static/hokim.js` | Hokimlar ro‘yxati va faqat hokimlarga ochiladigan 11 ta missiya (nomlari `scoring.py` dagi `HOKIM` da ham bo‘lsin). Hokim admin panelda tayinlanadi, o‘yindagilar darrov ko‘radi |
| `static/day.js` | Talaba hayoti: dars jadvali, savollar, voqealar |
| `static/friends.js` | Do‘stlar, boshqa o‘yinchilar, taklif va jamoa |
| `static/people.js`, `static/people/` | Odamlar: tana, kiyim, soch, yurish, yugurish, o‘tirish |
| `static/people/h.bin`, `h.json` | Odamlarning jonli harakatlari: yurish, yugurish, suhbat, telefonda gaplashish, ta’mirlash, sug‘orish va boshqalar |
| `static/predmet.js`, `static/predmet/` | Suratga olingandek 100 dan ortiq buyum modeli (g‘ildirak, bochka, mebel, asbob, meva va h.k.) va ularni yuklash |
| `static/namuna.js` | Kech uchraydigan materiallarning shader namunalari: yuklash paytida tayyorlanadi, yo‘lda qotish bo‘lmaydi |
| `static/buyumjoy.js` | Shu buyumlar ko‘chada qayerda turishi: shaxobcha, garaj, bozor, do‘kon va uylar oldi |
| `static/obraz.js` | Jins va obraz tanlash (ro‘yxatdan o‘tishda) |
| `static/yengil.js` | Telefon uchun yengil chizish: uzoqdagi mashina, odam va binolarning mayda qismlari tashlab ketiladi, soya sodda shakldan tushadi, katta obyektlar kataklarga bo‘linadi. Tasvir aniqligi telefonning tezligiga qarab `static/game.js` da o‘zi tushib-ko‘tariladi |
| `static/mat.js`, `static/gfx.js` | Sirtlar ko‘rinishi, yorug‘lik va grafika darajalari |
| `tools/people.py` | `static/people/` fayllarini yasaydi. O‘yinni ishga tushirishga kerak emas |
| `tools/harakat.py` | Quaternius harakatlarini o‘yindagi odamlar skeletiga o‘tkazadi (`static/people/h.bin`) |
| `tools/predmet.py` | Poly Haven modellarini yengillashtirib, `static/predmet/` ga yozadi |
| `static/shop.js` | Do‘kon: kiyim, sumka, mashina va narxlar |
| `static/panels.js` | Menyu, reyting, yutuqlar, grafika, telefonda yonbosh ekran |
| `static/city.js`, `static/city/` | Haqiqiy Andijon viloyati: 16 tuman va shahar, ko‘chalar, uylar, daraxtlar, qatnov, yo‘l topish. O‘yinchi atrofi 2,5 km li bo‘laklarda yuklanadi |
| `static/bino.js` | Binolar ko‘rinishi: devor, deraza va xona ichi, balkon, darvoza, peshtaxta, tomlar |
| `tools/devorlar.py` | Devor va tomlarning 14 xil haqiqiy suratini (suvoq, g‘isht, panel, travertin, profnastil, shifer, cherepitsa va boshqalar) bitta to‘plamga yig‘adi (`static/sirt/devorlar*.webp`) |
| `tools/sirt.py` | Asfalt, bruschatka, suvoq, yer va barg teksturalarini haqiqiy suratlardan yasaydi (`static/sirt/`) |
| `tools/daraxt.py` | Daraxt, buta va gullarni Blender ichida haqiqiy barg suratlaridan yasaydi (`static/daraxt/`) |
| `tools/buyum.py` | Binolardagi konditsioner, antenna, hisoblagich, quyosh paneli kabi buyumlarni Blenderda yasaydi (`static/buyum/`), devor eskirishi teksturasini tayyorlaydi (`static/sirt/eski.webp`) |
| `tools/ichki.py` | Xona ichidagi 40 xil mebel va jihozni Blenderda yasaydi (`static/buyum/i.bin`) |
| `static/havo.js` | Ob-havo: yomg‘ir, bulut, ho‘l yo‘l. Avto rejimda vaqtga qarab hisoblanadi, hamma o‘yinchida bir xil. Menyudagi “Ob-havo” tugmasi bilan almashtiriladi |
| `static/darvoza.js` | Uylar darvozasining turi va rangi (shakllari `tools/buyum.py` da) |
| `tools/city.py` | `static/city/` fayllarini OpenStreetMap ma’lumotidan va Sentinel-2 suratidan yasaydi. O‘yinni ishga tushirishga kerak emas |
| `tools/uylar.py` | Xaritada chizilmagan uylarning o‘rnini Sentinel-2 suratidan topadi, `tools/city.py` shundan foydalanadi |
| `tools/mahalla.py` | Shu uylarni ko‘cha bo‘ylab hovli-hovli qatorga teradi, kvartal ichiga tor ko‘cha ochadi, qiyshiq chizilgan uylarni ko‘chaga to‘g‘rilaydi |
| `tools/toldir.py` | Ko‘cha bo‘yidagi bo‘sh qolgan hovlilarga uy va ikkinchi qanot qo‘yadi, tayyor `b/N.bin` fayllariga qo‘shib yozadi. `tools/city.py` dan keyin faqat bir marta yuriladi, bo‘lmasa uylar ikki marta qo‘shiladi |
| `tools/markaz.py` | Tuman markazlaridagi bosh ko‘cha o‘qi, chorrahasi va hokimiyat o‘rnini o‘lchab, `static/tumanlar.js` ga yozadi (`tools/city.py` dan keyin) |
| `static/izla.js` | Uyni topish: xatoga chidamli qidiruv (lotin va kirill), Google, Yandex, OpenStreetMap, 2GIS havolasi yoki koordinata, telefon GPS’i. “Turgan joyim” o‘yinchini haqiqiy turgan joyida bepul paydo qiladi. GPS koordinatasi bazaga yozilmaydi, lekin onlayn o‘yinda qahramonning xaritadagi joyi boshqa o‘yinchilarga ko‘rinadi, shuning uchun avval rozilik so‘raladi. GPS bo‘lmasa yoki brauzer joyni noto‘g‘ri bersa (kompyuterda ko‘p uchraydi), o‘yinchi turgan joyini xaritada o‘zi belgilaydi: kuniga 3 marta bepul. GPS faqat `https` manzilda (yoki `localhost`da) ishlaydi |
| `static/uy.js` | “Mening uyim”: o‘yinchi o‘z uyini belgilaydi, devori, darvozasi, tomi va qavatini tanlaydi. Joyi haqiqiy manzil bo‘lishi mumkin, shuning uchun admin panelga chiqarilmagan, do‘stlarga faqat egasi ruxsat bersa ko‘rinadi |
| `static/world.js`, `campus.js`, `rooms.js`, `map.js` | Eski kampus, yangi kampus, xonalar, xarita |
| `data/` | Baza (SQLite bo‘lsa), maxfiy kalit, xatolar jurnali. GitHub’ga yuklanmaydi |

Viloyat xaritasi: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) va [Microsoft ML Buildings](https://github.com/microsoft/GlobalMLBuildingFootprints), [Microsoft RoadDetections](https://github.com/microsoft/RoadDetections), ODbL litsenziyasi, [Overture Maps](https://overturemaps.org) orqali olingan. Tom va yer ranglari: Copernicus Sentinel-2 ma’lumoti (2026-yil), qayta ishlangan. O‘yindagi shu yozuv (xarita burchagida va menyuda) turishi shart. `static/city/` ichidagi fayllar ham ODbL bo‘yicha tarqatiladi.

Nima haqiqiy, nima taxminiy:

- Ko‘chalar, suv, chegaralar, joy nomlari haqiqiy (OpenStreetMap). OSM’da egasining ismi yozilgan xususiy uylar o‘yinga olinmagan.
- 400 mingga yaqin binoning chizmasi haqiqiy. Tom rangi 10 metrlik yo‘ldosh suratidan olingan: katta binoda aniq, kichik uyda hovli bilan aralash. Balandligi (OSM’da 3 mingga yaqin binodagina bor), devori va bezagi taxminiy. Mahalla uylarining ranglari, bo‘yalgan belbog‘i, darvoza turlari va gaz quvurlari Andijon mahallalarining suratlariga qarab tanlangan, lekin qaysi uyda qaysi biri turishi taxminiy.
- Asaka, Shahrixon, Baliqchi, Marhamat, Ulug‘nor, Bo‘ston, Izboskan, Oltinko‘l tumanlarida uylar hech bir ochiq xaritada deyarli chizilmagan, yana bir necha tumanda ba’zi joylari yo‘q. U yerda qancha tom borligi 10 metrli yo‘ldosh suratidan model yordamida topilgan (`tools/uylar.py`; sinov: modelga ko‘rsatilmagan Qo‘rg‘ontepada haqiqiy uylarning 72 foiziga 10 metr, 92 foiziga 25 metr ichida uy tushgan, bu qatorga terishdan oldingi hisob), 600 mingga yaqin hovli esa odatdagi mahalladek ko‘cha bo‘ylab qatorga terilgan (`tools/mahalla.py`). Shuning uchun mahallaning o‘rni va zichligi haqiqiy, alohida har bir uyning o‘rni, shakli va o‘lchami taxminiy. Yo‘li xaritada yo‘q qishloqlarga ko‘cha ikki yo‘l bilan qo‘shilgan: avval Microsoft suratdan aniqlagan yo‘llar, ular ham yetmagan joyda uylar to‘dasining shakli bo‘yicha (2200 km ga yaqin ko‘cha va 610 km tor ko‘cha, bular taxminiy). Xaritada chizilgan 386 ming uy eng yaqin ko‘chaga parallel qilib to‘g‘rilangan (masjidlarga tegilmagan, 62 mingtasi joyga sig‘ishi uchun biroz kichraygan), shuning uchun burchagi hayotdagidan farq qilishi mumkin.
- Mahalla ko‘chalarida darvozasi bor, uyi yo‘q bo‘sh hovlilarga 126 ming uy qo‘yilgan (`tools/toldir.py`): xaritada ham, suratda ham aniq o‘rni yo‘q, shuning uchun ular butunlay taxminiy, rangi va qavati yaqin atrofdagi uydan olingan. Umumiy xarita rasmida ular chizilmagan, minixaritada ko‘rinadi.
- Ko‘chalarning ko‘pi ochiq xaritalarda nomsiz (mahalla ko‘chalarining taxminan 6 foizida nom bor), shuning uchun ular faqat nomi bilan topilmaydi. OpenStreetMap’da yo‘q 590 km ko‘cha Microsoft yo‘ldosh suratidan aniqlagan ma’lumotdan qo‘shilgan, ular ham nomsiz va joyi taxminiy.
- Mahallalarning chegarasi ochiq xaritada yo‘q: o‘yin eng yaqin mahalla markazini ko‘rsatadi, u ham ko‘proq Andijon shahrida bor.
- Yer tekis: tog‘ va adirlar balandligi yo‘q (Bobur shoh ko‘chasidagi yo‘l o‘tkazgichdan tashqari).
- Institutning ikki kampusi qo‘lda yasalgan, ularning o‘rnidagi OSM binolari olib tashlangan; yangi kampus o‘rni o‘yin uchun tanlangan. Hudud institut ko‘chasiga moslab burilgan: o‘yin xaritasining tepasi haqiqiy shimolga to‘g‘ri kelmaydi.

Andijonning 17 ta taniqli joyi `static/nishon.js` da qo‘lda yasalgan: vokzal, Bobur haykali, teatr, hokimlik, Jome majmuasi (madrasa, minora, namozgoh), Devonaboy masjidi, Navoiy bog‘i darvozasi va burguti, qo‘g‘irchoq teatri, Bog‘ishamol mehmonxonasi, Jahon bozori darvozasi, Bobur arena, Motamsaro ona, muzey va shisha minora. Shakli ochiq fotosuratlarga qarab chizilgan, suratlarning o‘zi loyihaga kirmagan; asosan 2016-yilgi ko‘rinish. O‘lchamlar taxminiy. Burgut va Jahon bozori darvozasining o‘rni, Bobur arenaning tashqi ko‘rinishi ham taxminiy.

Alisher Navoiy shoh ko‘chasi (`static/xiyobon.js`) 2023-yilgi ko‘cha suratlari asosida yasalgan: gulli va panjarali ajratma, xiyobon, chinor va archalar, ikki qo‘lli chiroqlar, svetofor ramalari, bekatlar, LED bezaklar, temir yo‘l ko‘prigi, akademik litsey. Minorali uy va aylana ustuni 2016-yil suratlaridan; ko‘prik balandligi, panjara va bezaklarning aniq o‘rni taxminiy. Boshqa shoh ko‘chani qo‘shish uchun `KOCHA` ro‘yxatiga yozing.

Bobur shoh ko‘chasi: 2026-yil sentabrda ochilgan yo‘l o‘tkazgich (`static/kopr.js`), favvorali maydon va do‘konlar qatori (`static/bobur.js`), ko‘chaning sharqiy va g‘arbiy qismi (`KOCHA`). O‘tkazgich uzunligi (796 m) va eni (25,9 m) matbuotdan, o‘qi OSM’dan, ko‘rinishi 2026-yil suratlaridan; qiyaligi va ustunlar oralig‘i taxminiy. O‘yinda ikki qavatli yagona joy shu: ustidan ham, tagidan ham yurish mumkin. Do‘konlarning bezagi va lavhalari o‘ylab topilgan. Bobur haykali shu maydonda, favvoraning sharq tomonida turibdi; maydon ichidagi aniq nuqtasi taxminiy. Ko‘chaning sharqiy va g‘arbiy qismidagi daraxt, chiroq va bekatlar taxminiy.

Amir Temur shoh ko‘chasi (`static/amir.js` va `KOCHA`): 2026-yil sentabrdagi ikki havo suratiga qarab yasalgan. O‘rtasi sariq bordyurli keng asfalt, sariq bezakli chiroqlar, kafelar va do‘konlar qatori, burchakdagi supermarket, ekranli bino, Pushkin bog‘idagi charxpalak. Suratlarda vokzal atrofi ko‘ringan; ko‘chaning janubiy qismi shu ko‘rinishda taxminan davom ettirilgan. Lavhalar o‘ylab topilgan, charxpalakning aniq o‘rni va o‘lchami taxminiy.

Navruz Mall (`static/navruz.js`): maydonni uch tomondan o‘ragan korpuslar. O‘rni OpenStreetMap’dan, maydon tomoni 2021-yilgi ochilish kuni suratlaridan. Ko‘cha tomoni va burchak minoralar loyiha rasmidan, chap qatordagi ba’zi lavhalar, orqa tomon va ichkarisi taxminiy.

Boshqa taniqli joylar (`static/mashhur.js`): aeroportning eski binosi va yangi terminali, Bog‘i Boburdagi ramziy qabr, haykal, muzeylar, kema, charxpalak va osma yo‘l, Andijon davlat universiteti, chet tillari instituti, Prezident maktabi lavhasi, Shahrixon tumani belgisi, Xonoboddagi aloqa binosi, Yangi Andijon uylari. Ko‘rinishi ochiq suratlardan. Yangi terminal hali qurilmoqda, o‘yinda u bitgan holda ko‘rsatilgan. Terminal, kema, charxpalak, osma yo‘l, maktab lavhasi va Shahrixon belgisining aniq o‘rni taxminiy.

Yana o‘n uchta joy (`static/taniqli.js`): Kampirravot to‘g‘oni, Andijon shahridagi Prezident maktabi, Eski Gumbaz va Chinor masjidlari, Sayyid Muhyiddin Maxdum madrasasi, Sharda universiteti, Asakadagi UzAuto Motors ofisi, ekobog‘, Yorkent mozori darvozasi, Otaqo‘zi madrasasi, Imom ota ziyoratgohi, Mingtepa yodgorligi, Xonobod yozuvi. Ko‘rinishi ochiq suratlardan. To‘g‘onning balandligi haqiqiy (115 m), qalinligi va yonidagi tepaliklar chamalangan. Oxirgi to‘rttasi va Shardaning aniq o‘rni taxminiy, suratda ko‘rinmagan tomonlar ham taxminiy.

Asaka shahri (`static/asaka.js`): Xolid ibn Valid masjidi, UzAuto Motors zavodi kirishi va Xo‘ja Abdulloh Tug‘dor darvozasi suratiga qarab; Korzinka, Makro va Xalq banki aniq o‘rnida, tarmoqning umumiy ko‘rinishida; Globus Mall aniq o‘rnida, lekin ko‘rinishi taxminiy. Tug‘dor ziyoratgohining o‘rni ham taxminiy. `YOPIQ` ro‘yxati shu binolar ustiga tushib qolgan, xaritada yo‘q tor ko‘chalarni yashiradi. Do‘stlik kinoteatri bilan avtovokzalning o‘rni aniq, ko‘rinishi suratsiz, taxminiy.

Shahrixon (`static/shahrixon.js`): dehqon bozori, Namozgoh va Boyiston masjidlari suratiga qarab, o‘z o‘rnida; Xotira maydoni va Ahsan Apparel fabrikasining ko‘rinishi suratdan, o‘rni taxminiy. Fayldagi `qism` umumiy qurilish qismlarini beradi (zina, oyna, haykal odam, qiya tekislik).

Andijon eski shahri (`static/eskishahar.js`): Markaziy dehqon bozori (yozuvli darvoza, 86×60 metrli soyabon, rastalar), “O‘zbegim” savdo majmuasi favvorali maydoni bilan va bozor oldidagi yopiq piyodalar ko‘prigi. O‘rni, tomoni va asosiy o‘lchami OpenStreetMap’dan, old ko‘rinishi Gazeta.uz (2025) va Kun.uz (2017) suratlariga qarab; suratlarning o‘zi loyihaga kirmagan. Rastalar joylashuvi, do‘kon nomlari, binolarning orqa va yon tomoni taxminiy. Ko‘prikka chiqib bo‘lmaydi, u faqat ko‘rinish.

Eski shahar davomi (`static/arkichi.js`): Bobur uy-muzeyi (ichki hovlisi bilan), Jome masjidining ustunli uzun ayvoni, Jome maydoni (favvora, hunarmandlar rastasi, kirish darvozasi) va madrasa oldidagi xiyobon. Piyodalar ko‘prigiga zinadan chiqib, narigi tomonga o‘tish mumkin (`static/kopr.js`, `PK`). Uy-muzey ko‘rinishi, favvora, darvoza va rastalar taxminiy.

Mashrab ko‘chasi (`static/mashrab.js`): ekobog‘ yonidagi 24/7 gastronomik ko‘cha, xalq orasida “Kibr ko‘cha”. 28 ta kafe, 7 ta kiosk, velosiped yo‘li, favvorali maydon, bolalar va sport maydonchasi. Kafelar ko‘rinishi yangilik suratlariga qarab, nomlari va maydon joylashuvi taxminiy.

Boshqa tumanlar (`static/viloyatjoy.js`): Marhamatdagi globusli ustun, Bo‘ston bozori darvozasi va stelasi, Baliqchidagi Oxunbuva, Qirg‘izbobo, So‘fi ota va Uchbuloq, Jalaquduq stelasi va Qutayba ibn Muslim ziyoratgohi, ikkita Shaffof YPX maskani, Qo‘rg‘ontepadagi Ishonch do‘koni, Sultonoboddagi bog‘cha. Hammasining ko‘rinishi Wikimedia Commons’dagi ochiq suratlardan, suratlarning o‘zi loyihaga kirmagan. O‘rni geobelgidan yoki xaritadan: globusli ustun, Jalaquduq stelasi, Shaffof maskanlari, Ishonch, bog‘cha. Qolganlarining o‘rni faqat qishlog‘i bo‘yicha taxminiy. Marhamat tanki va belgisi, Yashil makon stelasi, Xonobod vokzali modeli `static/tumanjoy.js` da, bu yerda ularning xaritadagi nomi va kirishi bor.

Hamkorbankning yangi 16 qavatli binosi (`static/hamkor.js`): Yangi bozordan kelib o‘tkazgichdan tushishda o‘ng tomonda. Egma shisha yuzlari, romb panjarasi, tomdagi yashil belgisi va tungi ko‘k chiroqlari 2026-yil oktabr va noyabrda olingan ko‘cha videolaridan. Aniq o‘rni va balandligi o‘sha videolardan chamalangan; shimoliy yoni, birinchi qavati, lavhasi va maydonchasi taxminiy.

Milliy Tiklanish ko‘chasi (`KOCHA`): Amir Temur chorrahasidan Pushkin bog‘i yonidan shimolga, ikki yo‘nalishli qismining oxirigacha. O‘qi, eni va chorrahalari OpenStreetMap’dan. Yaqindan olingan surat topilmagan, shuning uchun qoplama, sariq chiziq, daraxt va chiroqlar taxminiy, bog‘ panjarasi va darvozasi o‘ylab topilgan. Navoiy ko‘chasi bilan kesishmada 2027-yilga rejalangan yo‘l o‘tkazgich hali qurilmagani uchun o‘yinda yo‘q.

Tuman markazlari (`static/tumanlar.js`, `static/hokimiyat.js`): 15 ta markazning bosh ko‘chasi va hokimiyat binosi. Ko‘cha o‘qi, eni, chorrahalari, bino o‘rni va tomoni OpenStreetMap’dan. Ko‘chaning ko‘kati, chiroq, svetofor va bekatlari, hokimiyatlarning ko‘rinishi va oldidagi maydon taxminiy. Istisnosi: Andijon shahri, Andijon, Asaka, Jalaquduq, Paxtaobod, Qo‘rg‘ontepa, Xo‘jaobod tumanlari va Xonobod hokimliklari Kun.uz va Daryo’dagi suratlarga qarab yasalgan (`static/hokimbino.js`; Xo‘jaobodning faqat kirish qismi suratda bor, qolgani taxminiy), Shahrixon hokimligi, Marhamat tumani belgisi va tank yodgorligi, Xonobod vokzali va stelasi Wikimedia Commons’dagi ochiq suratlarga qarab yasalgan (`static/tumanjoy.js`), lekin belgi, tank va stelaning aniq o‘rni taxminiy.

Asfalt, bruschatka, suvoq, g‘isht, shifer, tuproq, maysa, po‘stloq va barg suratlari: [Poly Haven](https://polyhaven.com) va [ambientCG](https://ambientcg.com), CC0 (erkin foydalaniladi). Daraxt va gullar shu suratlar asosida [Blender](https://www.blender.org) da yasalgan. Hovli devorlari, darvozalar, tapchan, o‘yingoh, buta va gulzorlar joyi taxminiy (`static/hovli.js`). Ko‘chadagi ariq, simyog‘och, bekat, o‘rindiq va belgilar joyi taxminiy.

Odam modellari, kiyim va sochlar MakeHuman va uning hamjamiyati e’lon qilgan CC0 (erkin foydalaniladigan) ma’lumotlardan yasalgan. Manbalar `tools/people.py` boshida yozilgan.

Odamlarning harakatlari: [Quaternius](https://quaternius.com) Universal Animation Library 1 va 2, CC0. Mebel, asbob, idish va boshqa buyum modellari (`static/predmet/`): [Poly Haven](https://polyhaven.com), CC0.

Tekshiruv (alohida vaqtinchalik baza bilan): `venv/bin/python tests/test_server.py vds` va `venv/bin/python tests/test_server.py hosting` (Linux yoki macOS).
