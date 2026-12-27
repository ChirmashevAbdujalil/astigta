# aHOST serveriga o‘rnatish

Loyiha ikki xil serverda ishlaydi, kod bir xil:

| | Oddiy hosting (cPanel) | VDS |
|---|---|---|
| Ishga tushirish | Setup Python App | nginx + systemd |
| Birga o‘ynash | HTTP so‘rovlar, kechikish ~0,2–0,5 s | WebSocket, kechikish ~0,05 s |
| Bir vaqtda onlayn | 20 tagacha sinalgan | 100 tagacha sinalgan |
| Kimga mos | Birinchi sinov, kichik guruh | Ommaga e’lon qilish |

Hostingda bir vaqtdagi jarayonlar soni tarif bilan cheklangan. O‘yinchi ko‘paysa, VDS’ga o‘ting.

## A. Oddiy hosting (cPanel)

Tarifda **Python 3.10 yoki yangirog‘i** va **SSH yoki Terminal** bo‘lsin. LOGIN o‘rniga cPanel loginingizni, `oyin.uz` o‘rniga domeningizni yozing.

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

Kamida 1 yadro va 1 GB xotira.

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
