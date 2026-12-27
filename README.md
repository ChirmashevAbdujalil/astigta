# ASTI CITY GAME

Brauzerda o‘ynaladigan 3D o‘yin. Server Python’da (FastAPI, WebSocket, SQLite). `static/` ichidagi 3D qism JavaScript’da, chunki u talabaning brauzerida ishlaydi.

## Kompyuterda sinab ko‘rish

Python 3.10 yoki yangiroq kerak.

```
python3 -m venv venv
venv/bin/pip install -r requirements.txt
INSECURE_HTTP=1 venv/bin/python run.py
```

Windows’da: `venv\Scripts\pip`, `venv\Scripts\python`, `INSECURE_HTTP=1` ni esa `.env` fayliga yozing.

O‘yin: http://localhost:3000, admin panel: http://localhost:3000/admin. Admin paroli birinchi ishga tushirishda konsolga bir marta yoziladi.

## Serverga o‘rnatish (Ubuntu, nginx)

1. Loyihani `/opt/talaba-andijon` ga joylang va foydalanuvchi oching: `sudo useradd -r talaba`
2. Shu papkada: `python3 -m venv venv && venv/bin/pip install -r requirements.txt`
3. `cp .env.example .env`, ichida `ADMIN_PASSWORD` ni yozing, so‘ng `chmod 600 .env`
4. `sudo chown -R talaba /opt/talaba-andijon`
5. `deploy/talaba.service` ni `/etc/systemd/system/` ga nusxalang: `sudo systemctl enable --now talaba`
6. `deploy/nginx.conf` da domenni almashtirib yoqing, keyin HTTPS: `sudo certbot --nginx -d DOMEN`

**HTTPS shart**: usiz kirish cookie’si saqlanmaydi. **Bitta jarayon**: `workers` ni oshirmang, jamoalar holati xotirada turadi.

Docker: `docker build -t talaba .`, so‘ng `docker run -d -p 127.0.0.1:3000:3000 -v talaba-data:/data --env-file .env -e HOST=0.0.0.0 talaba`

## Yangilash

```
cd /opt/talaba-andijon && sudo -u talaba git pull && sudo systemctl restart talaba
```

Baza ustunlari o‘zi yangilanadi. Oldin zaxira nusxa oling. Yangilanishgacha bajarilgan natijalarga ochko berilmaydi, reyting noldan boshlanadi.

## Ochkolar

| Natija | Ochko | 24 soatda ko‘pi bilan |
|---|---|---|
| Yakka missiya | 20 (faqat birinchi marta) | har biri bir marta |
| O‘quv kuni | 10 | 10 ta |
| O‘quv haftasi | hafta bali (0–100) | 2 ta |
| Sessiya | balning yarmi (0–50) | 2 ta |
| Do‘stlar bilan missiya | 15, futbol yoki poygada yutsa 20 | 10 ta |

Guruh va fakultet ochkosi eng yaxshi 10 a’zosining yig‘indisi. Yakka natijalar brauzerdan keladi: chegaralar soxtalashtirishni cheklaydi, lekin butunlay yo‘qotmaydi. Sovrinli tanlov o‘tkazsangiz, g‘oliblarni admin panelda tekshiring.

## Telefonda

O‘yin yonbosh ekranda o‘ynaladi. Android’da o‘yin boshlanganda to‘liq ekran yonboshga qulflanadi, iPhone’da telefonni qo‘lda burish kerak.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `app/main.py` | Hisoblar, natijalar, admin API, sahifalar |
| `app/coop.py` | Jamoa, birga o‘ynash, missiya hisobi (WebSocket) |
| `app/world.py` | Umumiy shahar: onlayn o‘yinchilar bir-birini ko‘radi |
| `app/missions.py` | Hamkorlik missiyalari ro‘yxati |
| `app/scoring.py` | Ochkolar, kunlik chegaralar, reyting, yutuqlar, qahramon profili |
| `app/friends.py` | Do‘stlik so‘rovlari |
| `app/security.py`, `app/db.py`, `app/config.py` | Parol va sessiya, baza, sozlamalar |
| `static/day.js` | Talaba hayoti: dars jadvali, savollar, voqealar |
| `static/friends.js` | Do‘stlar, boshqa o‘yinchilar, taklif va jamoa |
| `static/people.js`, `static/people/` | Odamlar: tana, kiyim, soch, yurish, yugurish, o‘tirish |
| `static/obraz.js` | Jins va obraz tanlash (ro‘yxatdan o‘tishda) |
| `static/mat.js`, `static/gfx.js` | Sirtlar ko‘rinishi, yorug‘lik va grafika darajalari |
| `tools/people.py` | `static/people/` fayllarini yasaydi. O‘yinni ishga tushirishga kerak emas |
| `static/shop.js` | Do‘kon: kiyim, sumka, mashina va narxlar |
| `static/panels.js` | Menyu, reyting, yutuqlar, grafika, telefonda yonbosh ekran |
| `static/city.js`, `static/city/` | Haqiqiy Andijon viloyati: 16 tuman va shahar, ko‘chalar, uylar, daraxtlar, qatnov, yo‘l topish. O‘yinchi atrofi 2,5 km li bo‘laklarda yuklanadi |
| `tools/city.py` | `static/city/` fayllarini OpenStreetMap ma’lumotidan yasaydi. O‘yinni ishga tushirishga kerak emas |
| `static/world.js`, `campus.js`, `rooms.js`, `map.js` | Eski kampus, yangi kampus, xonalar, xarita |
| `data/talaba.db` | Baza. Zaxira: `sqlite3 data/talaba.db ".backup nusxa.db"` |

Viloyat xaritasi: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) va [Microsoft ML Buildings](https://github.com/microsoft/GlobalMLBuildingFootprints), ODbL litsenziyasi, [Overture Maps](https://overturemaps.org) orqali olingan. O‘yindagi shu yozuv (xarita burchagida va menyuda) turishi shart. `static/city/` ichidagi fayllar ham ODbL bo‘yicha tarqatiladi.

Nima haqiqiy, nima taxminiy:

- Ko‘chalar, suv, chegaralar, joy nomlari haqiqiy (OpenStreetMap). OSM’da egasining ismi yozilgan xususiy uylar o‘yinga olinmagan.
- 400 mingga yaqin binoning chizmasi haqiqiy, balandligi va bezagi taxminiy: OSM’da ular deyarli yo‘q.
- Asaka, Shahrixon, Baliqchi, Marhamat, Ulug‘nor, Bo‘ston, Izboskan, Oltinko‘l tumanlarida uylar OSM’ga deyarli chizilmagan, Andijon, Jalaquduq tumanlari va Xonobodda esa ba’zi joylari yo‘q. Shunday joylarda ko‘chalar bo‘ylab 540 mingga yaqin hovli taxminan qo‘yilgan.
- Yer tekis: tog‘ va adirlar balandligi yo‘q.
- Institutning ikki kampusi qo‘lda yasalgan, ularning o‘rnidagi OSM binolari olib tashlangan; yangi kampus o‘rni o‘yin uchun tanlangan. Hudud institut ko‘chasiga moslab burilgan: o‘yin xaritasining tepasi haqiqiy shimolga to‘g‘ri kelmaydi.

Odam modellari, kiyim va sochlar MakeHuman va uning hamjamiyati e’lon qilgan CC0 (erkin foydalaniladigan) ma’lumotlardan yasalgan. Manbalar `tools/people.py` boshida yozilgan.

Tekshiruv: `venv/bin/python tests/test_server.py` (alohida vaqtinchalik baza bilan ishlaydi).
