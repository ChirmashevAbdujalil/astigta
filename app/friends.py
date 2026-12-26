"""Do'stlik so'rovlari (HTTP)."""
from fastapi import APIRouter, Request

from . import db, scoring
from .coop import hub
from .security import ApiError, limit, read_body, require_user, to_int

router = APIRouter(prefix="/api/friends")


def pair(a: int, b: int):
    return db.one("SELECT * FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)", a, b, b, a)


def listing(uid: int) -> dict:
    data = db.rows("""SELECT f.a,f.b,f.st,u.id,u.name,u.grp FROM friends f
        JOIN users u ON u.id=CASE WHEN f.a=? THEN f.b ELSE f.a END
        WHERE f.a=? OR f.b=? ORDER BY u.name""", uid, uid, uid)

    def card(u):
        return {"id": u["id"], "name": u["name"], "grp": u["grp"]}

    return {
        "friends": [{**card(u), "online": hub.is_online(u["id"]), "busy": hub.room_of(u["id"]) is not None,
                     "street": u["id"] in hub.world.people}
                    for u in data if u["st"] == 1],
        "incoming": [card(u) for u in data if u["st"] == 0 and u["b"] == uid],
        # Rad etilgan so'rov yuborgan odamga "javob kutilmoqda" bo'lib ko'rinaveradi
        "outgoing": [card(u) for u in data if u["st"] != 1 and u["a"] == uid],
    }


def player(request: Request):
    user = require_user(request)
    if user["role"] != "user":
        raise ApiError(403, "Do‘stlar bo‘limi talaba hisobi uchun.")
    return user


def find_player(value):
    user = db.one("SELECT id,name FROM users WHERE id=? AND role='user'", to_int(value))
    if not user:
        raise ApiError(404, "O‘yinchi topilmadi.")
    return user


@router.get("")
async def friends(request: Request):
    return listing(player(request)["id"])


@router.post("/find")
async def find(request: Request):
    me = player(request)
    limit(f"find{me['id']}", 60, 60)
    text = (await read_body(request)).get("q")
    text = text.strip().lower()[:60].encode("utf-8", "ignore").decode() if isinstance(text, str) else ""
    if len(text) < 3:
        raise ApiError(400, "Kamida 3 ta harf yozing.")
    return db.rows("""SELECT id,name,grp FROM users WHERE role='user' AND id<>?
        AND (instr(login,?)=1 OR instr(lower(name),?)>0) ORDER BY name LIMIT 10""", me["id"], text, text)


@router.post("/add")
async def add(request: Request):
    me = player(request)
    limit(f"add{me['id']}", 40, 3600)
    other = find_player((await read_body(request)).get("id"))
    uid, oid = me["id"], other["id"]
    if uid == oid:
        raise ApiError(400, "O‘zingizga so‘rov yuborib bo‘lmaydi.")
    f = pair(uid, oid)
    if not f:
        db.run("INSERT INTO friends VALUES(?,?,0,?)", uid, oid, db.now())
        hub.send(oid, {"t": "friends", "new": me["name"], "id": uid})
    elif f["b"] == uid and f["st"] == 0:  # u ham so'rov yuborgan: darrov do'st bo'lishadi
        db.run("UPDATE friends SET st=1 WHERE a=? AND b=?", oid, uid)
        hub.send(oid, {"t": "friends", "ok": me["name"]})
    elif f["b"] == uid and f["st"] == 2:  # ilgari rad etgan odam endi o'zi so'rayapti
        with db.transaction():
            db.run("DELETE FROM friends WHERE a=? AND b=?", oid, uid)
            db.run("INSERT INTO friends VALUES(?,?,0,?)", uid, oid, db.now())
        hub.send(oid, {"t": "friends", "new": me["name"], "id": uid})
    return listing(uid)


@router.post("/answer")
async def answer(request: Request):
    me, body = player(request), await read_body(request)
    asker, ok = to_int(body.get("id")), body.get("ok") is True
    if not db.one("SELECT 1 FROM friends WHERE a=? AND b=? AND st=0", asker, me["id"]):
        raise ApiError(404, "So‘rov topilmadi.")
    db.run("UPDATE friends SET st=? WHERE a=? AND b=?", 1 if ok else 2, asker, me["id"])
    if ok:
        hub.send(asker, {"t": "friends", "ok": me["name"]})
        for uid in (asker, me["id"]):
            hub.award(uid, scoring.new_awards(uid))
    return listing(me["id"])


@router.post("/remove")
async def remove(request: Request):
    me = player(request)
    other = find_player((await read_body(request)).get("id"))
    f = pair(me["id"], other["id"])
    if f and (f["st"] == 1 or (f["a"] == me["id"] and f["st"] == 0)):
        db.run("DELETE FROM friends WHERE a=? AND b=?", f["a"], f["b"])
        hub.send(other["id"], {"t": "friends"})
    return listing(me["id"])
