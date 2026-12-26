# Talaba: Andijon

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

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `app/main.py` | Hisoblar, natijalar, admin API, sahifalar |
| `app/coop.py` | Jamoa, birga o‘ynash, missiya hisobi (WebSocket) |
| `app/missions.py` | Hamkorlik missiyalari ro‘yxati |
| `app/friends.py` | Do‘stlik so‘rovlari |
| `app/security.py`, `app/db.py`, `app/config.py` | Parol va sessiya, baza, sozlamalar |
| `static/day.js` | Talaba hayoti: dars jadvali, savollar, voqealar |
| `static/world.js`, `campus.js`, `rooms.js`, `map.js` | Eski kampus, yangi kampus, xonalar, xarita |
| `data/talaba.db` | Baza. Zaxira: `sqlite3 data/talaba.db ".backup nusxa.db"` |

Tekshiruv: `venv/bin/python tests/test_server.py` (alohida vaqtinchalik baza bilan ishlaydi).
