"""ASTI CITY GAME — o'yin serveri (FastAPI)."""
import asyncio
import json
import logging
import re
import secrets
import sqlite3
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.responses import FileResponse, JSONResponse
from starlette.exceptions import HTTPException
from starlette.middleware.gzip import GZipMiddleware
from starlette.staticfiles import StaticFiles

from . import config, coop, db, friends, scoring
from .coop import hub
from .security import (DUMMY_HASH, ApiError, check_password, check_password_sync, cleanup, clean_password, clean_text,
                       client_ip, close_session, current_user, hash_password, hash_password_sync, limit, open_session,
                       read_body, require_admin, require_user, to_int)

log = logging.getLogger("talaba")


def setup_admin() -> None:
    login, password = config.ADMIN_LOGIN, config.ADMIN_PASSWORD
    admin = db.one("SELECT * FROM users WHERE login=?", login)
    if admin and admin["role"] != "admin":
        sys.exit(f'"{login}" logini talabaga tegishli. ADMIN_LOGIN ga boshqa nom bering.')
    if password and len(password) < 10:
        sys.exit("ADMIN_PASSWORD kamida 10 belgi bo‘lsin.")
    if not admin:
        new, t = password or secrets.token_urlsafe(9), db.now()
        db.run("INSERT INTO users(login,pass,role,name,created,seen) VALUES(?,?,'admin','Administrator',?,?)",
               login, hash_password_sync(new), t, t)
        if not password:
            print(f"\nAdmin yaratildi. Login: {login}  Parol: {new}\n"
                  "Parol faqat shu safar ko‘rsatiladi, saqlab qo‘ying.\n", flush=True)
    elif password and not check_password_sync(password, admin["pass"]):
        db.run("UPDATE users SET pass=? WHERE id=?", hash_password_sync(password), admin["id"])
        db.run("DELETE FROM sessions WHERE uid=?", admin["id"])


async def _cleanup_loop():
    while True:
        await asyncio.sleep(600)
        try:
            cleanup()
        except sqlite3.Error:
            log.exception("Tozalashda xato")


@asynccontextmanager
async def lifespan(_app):
    setup_admin()
    tasks = [asyncio.create_task(hub.loop()), asyncio.create_task(_cleanup_loop())]
    yield
    for task in tasks:
        task.cancel()


app = FastAPI(title="ASTI CITY GAME", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)
app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=6)


@app.middleware("http")
async def headers(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Cache-Control"] = ("no-store" if path.startswith("/api/") else
                                         "public, max-age=2592000" if path.startswith("/vendor/") else
                                         "public, max-age=86400" if path.startswith("/city/") else "no-cache")
    return response


@app.exception_handler(ApiError)
async def api_error(_request, e: ApiError):
    return JSONResponse({"error": e.message}, e.code)


@app.exception_handler(HTTPException)
async def http_error(_request, e: HTTPException):
    return JSONResponse({"error": "Topilmadi." if e.status_code == 404 else "Noto‘g‘ri so‘rov."}, e.status_code)


@app.exception_handler(Exception)
async def server_error(_request, _e):
    return JSONResponse({"error": "Serverda xato. Qayta urinib ko‘ring."}, 500)


# ---------------------------------------------------------------- hisob
def public(user) -> dict:
    return {"id": user["id"], "name": user["name"], "login": user["login"], "role": user["role"],
            "grp": user["grp"], "save": json.loads(user["save"]) if user["save"] else None,
            "profile": json.loads(user["profile"]) if user["profile"] else None}


@app.post("/api/register")
async def register(request: Request, response: Response):
    # Institut Wi-Fi'sida ko'p talaba bitta IP'dan kiradi, shuning uchun chegara keng
    limit(f"reg{client_ip(request)}", 200, 3600)
    b = await read_body(request)
    login = clean_text(b.get("login"), 30, "Login").lower()
    if not re.fullmatch(r"[a-z0-9_.]{3,30}", login):
        raise ApiError(400, "Login 3–30 belgi: lotin harflari, raqam, nuqta yoki pastki chiziq.")
    name = clean_text(b.get("name"), 80, "Ism va familiya", 3)
    faculty = clean_text(b.get("faculty"), 80, "Fakultet")
    group = clean_text(b.get("grp"), 30, "Guruh")
    course = to_int(b.get("course"))
    if not 1 <= course <= 6:
        raise ApiError(400, "Kursni tanlang.")
    gender = b.get("gender")
    if gender not in ("erkak", "ayol"):
        raise ApiError(400, "Qahramoning jinsini tanlang.")
    wear = b.get("wear") if isinstance(b.get("wear"), dict) else {}
    # Tanlangan obrazdagi kiyimlar sovg'a: darrov o'yinchiniki bo'ladi
    profile = scoring.clean_profile({"money": 120000, "own": [], "wear": {**wear, "jins": gender}})
    profile["own"] = sorted({v for k, v in profile["wear"].items() if k != "jins"})
    phone = clean_text(b.get("phone"), 20, "Telefon", 0)
    if phone and not re.fullmatch(r"\+?[0-9 ()-]{7,20}", phone):
        raise ApiError(400, "Telefon raqami noto‘g‘ri.")
    if b.get("agree") is not True:
        raise ApiError(400, "Rozilik belgisini qo‘ying.")
    hashed, t = await hash_password(clean_password(b.get("pass"))), db.now()
    try:
        db.run("INSERT INTO users(login,pass,name,faculty,grp,course,phone,gender,profile,created,seen)"
               " VALUES(?,?,?,?,?,?,?,?,?,?,?)",
               login, hashed, name, faculty, group, course, phone, gender, json.dumps(profile), t, t)
    except sqlite3.IntegrityError:
        raise ApiError(409, "Bu login band. Boshqasini tanlang.") from None
    user = db.one("SELECT * FROM users WHERE login=?", login)
    open_session(response, user)
    return public(user)


@app.post("/api/login")
async def login(request: Request, response: Response):
    b = await read_body(request)
    name = str(b.get("login") or "").strip().lower()[:30].encode("utf-8", "ignore").decode()
    limit(f"login{client_ip(request)}|{name}", 10, 600)
    limit(f"login|{name}", 60, 600)
    user = db.one("SELECT * FROM users WHERE login=?", name)
    ok = await check_password(str(b.get("pass") or "")[:100], user["pass"] if user else DUMMY_HASH)
    if not user or not ok:
        raise ApiError(401, "Login yoki parol noto‘g‘ri.")
    open_session(response, user)
    return public(user)


@app.post("/api/logout")
async def logout(request: Request, response: Response):
    await read_body(request)
    close_session(request, response)
    return {}


@app.get("/api/me")
async def me(request: Request):
    user = current_user(request)
    return public(user) if user else None


@app.post("/api/sync")
async def sync(request: Request):
    """O'yindan kelgan saqlash va natijalar. Bir xil id ikki marta yozilmaydi."""
    user = require_user(request)
    limit(f"sync{user['id']}", 240, 600)
    b, t = await read_body(request), db.now()
    items = b.get("items") if isinstance(b.get("items"), list) else []
    play = b.get("play") if type(b.get("play")) in (int, float) else 0
    with db.transaction():
        for item in items[:50]:
            if not isinstance(item, dict) or not isinstance(item.get("d"), dict):
                continue
            cid, kind, data = item.get("id"), item.get("k"), json.dumps(item["d"])
            if not isinstance(cid, str) or not re.fullmatch(r"[A-Za-z0-9_-]{8,40}", cid) or len(data) > 8000 \
                    or cid.startswith("co-"):  # "co-" faqat serverning o'zi yozadigan jamoa natijalari
                continue
            if kind == "save":
                db.run("UPDATE users SET save=? WHERE id=?", data, user["id"])
            elif kind == "profile":
                profile = scoring.clean_profile(item["d"])
                if profile:
                    db.run("UPDATE users SET profile=? WHERE id=?", json.dumps(profile), user["id"])
                    if profile["wear"].get("jins") in ("erkak", "ayol"):
                        db.run("UPDATE users SET gender=? WHERE id=?", profile["wear"]["jins"], user["id"])
            elif kind in ("day", "week", "mission", "exam"):
                scoring.record(user["id"], cid, kind, item["d"])
        seconds = int(max(0, min(play, 120, (t - user["ping"]) / 1000 + 5)))
        db.run("UPDATE users SET seen=?,ping=?,play=play+? WHERE id=?", t, t, seconds, user["id"])
        fresh = scoring.new_awards(user["id"]) if items and user["role"] == "user" else []
    return {"awards": fresh}


@app.get("/api/rating")
async def rating(request: Request):
    user = require_user(request)
    return scoring.rating(user["id"], "week" if request.query_params.get("period") == "week" else "all")


@app.get("/api/awards")
async def awards(request: Request):
    return scoring.awards(require_user(request)["id"])


# ---------------------------------------------------------------- admin
LIST = """SELECT u.id,u.login,u.name,u.faculty,u.grp,u.course,u.gender,u.phone,u.created,u.seen,u.play,u.save,u.profile,
 (SELECT COALESCE(SUM(pts),0) FROM events e WHERE e.uid=u.id) points,
 (SELECT COUNT(*) FROM events e WHERE e.uid=u.id AND kind='day') days,
 (SELECT COUNT(*) FROM events e WHERE e.uid=u.id AND kind='week') weeks,
 (SELECT COUNT(DISTINCT json_extract(data,'$.name')) FROM events e WHERE e.uid=u.id AND kind='mission') missions,
 (SELECT data FROM events e WHERE e.uid=u.id AND kind='week' ORDER BY at DESC,rowid DESC LIMIT 1) last
 FROM users u WHERE role='user'"""


def unpack(row) -> dict:
    return {**row, "save": json.loads(row["save"]) if row["save"] else None,
            "last": json.loads(row["last"]) if row["last"] else None,
            "profile": json.loads(row["profile"]) if row["profile"] else None}


def find_student(value):
    user = db.one("SELECT id,login FROM users WHERE id=? AND role='user'", to_int(value))
    if not user:
        raise ApiError(404, "Talaba topilmadi.")
    return user


@app.get("/api/admin/users")
async def admin_users(request: Request):
    require_admin(request)
    return [unpack(r) for r in db.rows(LIST + " ORDER BY u.seen DESC")]


@app.get("/api/admin/user")
async def admin_user(request: Request):
    require_admin(request)
    uid = find_student(request.query_params.get("id"))["id"]
    events = db.rows("SELECT at,kind,data FROM events WHERE uid=? ORDER BY at DESC,rowid DESC LIMIT 500", uid)
    return {**unpack(db.one(LIST + " AND u.id=?", uid)),
            "friends": [f["name"] for f in friends.listing(uid)["friends"]],
            "awards": [f'{a["icon"]} {a["name"]}' for a in scoring.awards(uid) if a["at"]],
            "events": [{**e, "data": json.loads(e["data"])} for e in events]}


@app.post("/api/admin/reset")
async def admin_reset(request: Request):
    require_admin(request)
    user = find_student((await read_body(request)).get("id"))
    password = secrets.token_urlsafe(8)
    db.run("UPDATE users SET pass=? WHERE id=?", await hash_password(password), user["id"])
    db.run("DELETE FROM sessions WHERE uid=?", user["id"])
    hub.kick(user["id"])
    return {"login": user["login"], "pass": password}


@app.post("/api/admin/delete")
async def admin_delete(request: Request):
    require_admin(request)
    user = find_student((await read_body(request)).get("id"))
    hub.kick(user["id"])
    db.run("DELETE FROM users WHERE id=?", user["id"])
    return {}


# ---------------------------------------------------------------- sahifalar
app.include_router(friends.router)
app.include_router(coop.router)


@app.get("/admin")
async def admin_page():
    return FileResponse(config.STATIC / "admin.html")


app.mount("/", StaticFiles(directory=config.STATIC, html=True))
