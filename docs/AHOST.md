# aHOST serveriga o‘rnatish

Loyiha ikki xil serverda ishlaydi, kod bir xil:

| | Oddiy hosting (cPanel) | VDS |
|---|---|---|
| Ishga tushirish | Setup Python App | nginx + systemd |
| Birga o‘ynash | HTTP so‘rovlar, kechikish ~0,2–0,5 s | WebSocket, kechikish ~0,05 s |
| Bir vaqtda onlayn (o‘z kompyuterimizda sinalgan) | 60 tagacha; hostingning protsessor va jarayon chegarasi buni kamaytirishi mumkin | 150 tagacha |
| Kimga mos | Birinchi sinov, kichik guruh | Ommaga e’lon qilish |

aHOST saytidagi ma’lumot (2026-yil dekabr): hostingda cPanel, Apache 2.4, Python 3.13 gacha, MariaDB 11.4, PostgreSQL 16.3; Python hamma tarifda bor. Loyihaga ~200 MB joy va ~8 200 ta fayl kerak, shuning uchun **Micro** (1 GB joy, 1 GB xotira) yoki kattarog‘ini oling. Ommaga e’lon qilish uchun **VDS Cloud 50** (2 GB xotira, 1 yadro) yoki kattarog‘i ma’qul. Narx va shartlarni buyurtmadan oldin [ahost.uz/hosting](https://www.ahost.uz/hosting) va [ahost.uz/vds](https://www.ahost.uz/vds) da tekshiring.

## A. Oddiy hosting (cPanel)

LOGIN o‘rniga cPanel loginingizni, `oyin.uz` o‘rniga domeningizni yozing.

1. **SSL.** cPanel → *SSL/TLS Status* → *Run AutoSSL*. HTTPS’siz o‘yinga kirib bo‘lmaydi.
2. **Fayllar.** Loyihani `/home/LOGIN/asti` papkasiga joylang: *Git Version Control* → *Create* yoki zip qilib *File Manager* orqali. U `public_html` **ichida bo‘lmasin**.
3. **Ilova.** *Setup Python App* → *Create Application*:
   - Python version: 3.13 (yoki 3.10 dan yuqorisi)
   - Application root: `asti`
   - Application URL: domeningiz
   - Application startup file: `passenger_wsgi.py`
   - Application Entry point: `application`
4. **Baza** (ixtiyoriy). Hech narsa qilmasangiz, SQLite ishlaydi, kichik guruhga yetadi. Ko‘proq o‘yinchi uchun *MySQL Databases* da baza va foydalanuvchi oching, *ALL PRIVILEGES* bering.
5. **Sozlama.** `asti` papkasida `.env.example` dan `.env` nusxa oling va to‘ldiring:
   ```
   DOMAIN=oyin.uz
   ADMIN_PASSWORD=kamida-10-belgi
   STATIC_ROOT=/home/LOGIN/public_html/static
   DB_ENGINE=mysql
   DB_NAME=LOGIN_asti
   DB_USER=LOGIN_asti
   DB_PASSWORD=...
   ```
   Domen papkasi boshqa bo‘lsa (cPanel → *Domains* → *Document Root*), `STATIC_ROOT` ga o‘shani yozing.
6. **Tayyorlash.** *Setup Python App* sahifasidagi `source ...` buyrug‘ini Terminal’ga qo‘ying, keyin:
   ```
   pip install -r requirements.txt
   python manage.py tayyorla
   ```
7. *Setup Python App* → **Restart**. O‘yin: `https://oyin.uz`, admin: `https://oyin.uz/admin/`

Yangilash: yangi fayllarni joylang (`git pull`) va 6-qadamni takrorlang. Ilova o‘zi qayta ishga tushadi.

## B. VDS (Ubuntu)

aHOST VDS sotib olinganda operatsion tizimni bir marta bepul o‘rnatib beradi: Ubuntu 24.04 so‘rang.

```
sudo apt install -y python3-venv nginx certbot python3-certbot-nginx git
sudo useradd -r asti
sudo git clone -b Studio-Abdujalil-Media https://github.com/ChirmashevAbdujalil/astigta.git /opt/asti
cd /opt/asti
sudo python3 -m venv venv
sudo venv/bin/pip install -r requirements.txt
sudo cp .env.example .env
sudo nano .env          # DOMAIN, ADMIN_PASSWORD, TRUST_PROXY=1
sudo chown -R asti /opt/asti
sudo chmod 600 .env
sudo -u asti venv/bin/python manage.py tayyorla
sudo cp deploy/asti.service /etc/systemd/system/
sudo systemctl enable --now asti
sudo cp deploy/nginx.conf /etc/nginx/sites-available/asti    # ichida domenni almashtiring
sudo ln -s /etc/nginx/sites-available/asti /etc/nginx/sites-enabled/
sudo certbot --nginx -d oyin.uz
sudo sed -i 's/listen 443 ssl;/listen 443 ssl http2;/' /etc/nginx/sites-available/asti && sudo nginx -t && sudo systemctl reload nginx   # yuzdan ortiq fayl bitta ulanishda keladi, telefonda tezroq ochiladi
```

Yangilash:

```
cd /opt/asti && sudo -u asti git pull && sudo venv/bin/pip install -r requirements.txt
sudo -u asti venv/bin/python manage.py tayyorla && sudo systemctl restart asti
```

`run.py` bitta jarayonda ishlaydi, sonini oshirmang.

## Ishlamasa

| Belgi | Sabab |
|---|---|
| `Bad Request (400)` | `.env` dagi `DOMAIN` saytdagi domenga mos emas |
| Kirgandan keyin yana kirish so‘raydi yoki sahifa aylanib qoladi | HTTPS yoqilmagan. VDS’da `TRUST_PROXY=1` ham kerak |
| O‘yin «Yuklanmoqda…» da turadi | `python manage.py tayyorla` ishga tushirilmagan yoki `STATIC_ROOT` noto‘g‘ri |
| `500` yoki boshqa xato | `asti/data/xatolar.log` oxirini o‘qing |

## Zaxira nusxa

SQLite: `sqlite3 data/asti.sqlite3 ".backup nusxa.db"`. MySQL: cPanel → *Backup* yoki *phpMyAdmin* → *Export*. `.env` va `data/secret.key` ni ham saqlang.
