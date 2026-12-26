"""Ochkolar, reyting va yutuqlar.

Natijalar o'yinchining brauzeridan keladi, shuning uchun har bir tur uchun 24 soatlik chegara bor:
kimdir so'rovni soxtalashtirsa ham, reytingda cheksiz ochko yig'a olmaydi. Jamoa missiyalarini serverning o'zi hisoblaydi.
"""
import json
import re
import time
from collections import Counter, defaultdict

from . import db

DAY_MS = 86_400_000
# game.js dagi missiya nomlari (g) bilan bir xil bo'lishi shart: tests/test_server.py tekshiradi
SOLO = {
    "Darsga ulgur", "Damasda taksi", "Yangi yil sovg‘alari", "Yangi kampusga yo‘l", "Kampus fotografi",
    "Stadionda bir aylana", "Fakultetlar futboli", "Halqa poygasi", "Issiq osh", "Ochilish kechasi",
    "Yo‘qolgan guvohnomalar", "Tungi qorovul", "Shahar kuryeri",
}
DAILY = {"day": 10, "week": 2, "exam": 2, "coop": 10}  # 24 soatda ko'pi bilan nechta natija ochko beradi


def number(value, low=0, high=100) -> int:
    if type(value) not in (int, float):
        return 0
    return int(max(low, min(high, value)))


def points(uid: int, kind: str, data: dict, t: int, coop: bool = False) -> int:
    """Yangi natija uchun ochko."""
    if kind == "mission" and not coop:
        name = data.get("name")
        if not isinstance(name, str) or name not in SOLO:
            return 0
        seen = db.one("SELECT 1 FROM events WHERE uid=? AND kind='mission' AND pts>0 AND json_extract(data,'$.name')=?",
                      uid, name)
        return 0 if seen else 20
    group = "coop" if coop else kind
    where = "kind='mission' AND cid LIKE 'co-%'" if coop else "kind=?"
    args = (uid, t - DAY_MS) if coop else (uid, t - DAY_MS, kind)
    used = db.one(f"SELECT COUNT(*) n FROM events WHERE uid=? AND at>? AND pts>0 AND {where}", *args)["n"]
    if used >= DAILY.get(group, 0):
        return 0
    if coop:
        return 20 if data.get("win") else 15
    return {"day": 10, "week": number(data.get("score")), "exam": number(data.get("score")) // 2}.get(kind, 0)


def record(uid: int, cid: str, kind: str, data: dict, coop: bool = False) -> None:
    if db.one("SELECT 1 FROM events WHERE uid=? AND cid=?", uid, cid):
        return
    t = db.now()
    db.run("INSERT INTO events(uid,cid,at,kind,data,pts) VALUES(?,?,?,?,?,?)", uid, cid, t, kind,
           json.dumps(data, ensure_ascii=False).encode("utf-8", "ignore").decode(), points(uid, kind, data, t, coop))


# ---------------------------------------------------------------- reyting
_cache = {}


def week_start() -> int:
    """Shu haftaning dushanbasi, Toshkent vaqti (UTC+5)."""
    t = db.now() + 5 * 3_600_000
    days = t // DAY_MS
    return (days - (days + 3) % 7) * DAY_MS - 5 * 3_600_000  # 1970-01-01 payshanba edi


def _teams(players, field):
    """Jamoa ochkosi: eng yaxshi 10 a'zosining yig'indisi. Guruh nomi har xil yozilgan bo'lsa ham birlashtiriladi."""
    names, scores = defaultdict(Counter), defaultdict(list)
    for p in players:  # players ochko bo'yicha kamayish tartibida
        key = re.sub(r"[\W_]+", "", p[field].upper())
        if key:
            names[key][p[field]] += 1
            scores[key].append(p["p"])
    table = [{"name": names[k].most_common(1)[0][0], "p": sum(v[:10]), "n": len(v)} for k, v in scores.items()]
    return sorted(table, key=lambda x: (-x["p"], x["name"]))[:30]


def board(period: str) -> dict:
    cached = _cache.get(period)
    if cached and time.monotonic() - cached[0] < 15:
        return cached[1]
    players = db.rows("""SELECT u.id,u.name,u.grp,u.faculty,SUM(e.pts) p FROM events e JOIN users u ON u.id=e.uid
        WHERE u.role='user' AND e.at>=? GROUP BY u.id HAVING p>0 ORDER BY p DESC,MAX(e.at)""",
                      week_start() if period == "week" else 0)
    data = {"players": players, "groups": _teams(players, "grp"), "faculties": _teams(players, "faculty")}
    _cache[period] = (time.monotonic(), data)
    return data


def rating(uid: int, period: str) -> dict:
    data = board(period)
    mine = next(({"rank": i, "p": p["p"]} for i, p in enumerate(data["players"], 1) if p["id"] == uid), None)
    return {"players": [{k: p[k] for k in ("id", "name", "grp", "p")} for p in data["players"][:50]], "me": mine,
            "groups": data["groups"], "faculties": data["faculties"]}


# ---------------------------------------------------------------- yutuqlar: id, belgi, nom, izoh, o'lchov, maqsad
AWARDS = [
    ("m1", "🎒", "Birinchi qadam", "Birinchi missiyani bajar", "missions", 1),
    ("m5", "🗺️", "Kampus bilimdoni", "5 ta har xil missiyani bajar", "missions", 5),
    ("mall", "🏆", "Hammasini uddaladi", "Barcha yakka missiyalarni bajar", "missions", len(SOLO)),
    ("d1", "☀️", "Bir kunlik talaba", "Talaba hayotida bir kunni tugat", "days", 1),
    ("w1", "📅", "Hafta qahramoni", "To‘liq o‘quv haftasini tugat", "weeks", 1),
    ("best", "🌟", "A’lochi", "Haftani 82 ball yoki undan yuqori tugat", "best", 82),
    ("dav", "⏰", "Temir intizom", "Haftani 100% davomat bilan tugat", "attendance", 100),
    ("two", "🏠", "Ikki taqdir", "Yotoqxona va uydan qatnov haftalarini tugat", "types", 2),
    ("ex", "📝", "Sessiya yopildi", "Sessiyani «2»siz topshir", "exams", 1),
    ("ex5", "🎓", "Qizil diplom nomzodi", "Sessiyani 90 ball yoki undan yuqori topshir", "exam", 90),
    ("f1", "🤝", "Do‘st orttirdi", "Bitta do‘st qo‘sh", "friends", 1),
    ("f5", "🫂", "Katta davra", "5 ta do‘st qo‘sh", "friends", 5),
    ("c1", "👥", "Jamoa ruhi", "Do‘sting bilan birga missiya bajar", "coop", 1),
    ("c20", "🚀", "Ajralmas jamoa", "20 marta birga o‘yna", "coop", 20),
    ("shop", "🧢", "Didli talaba", "Do‘kondan 5 ta narsa ol", "items", 5),
]


def metrics(uid: int) -> dict:
    m = dict.fromkeys(("missions", "days", "weeks", "best", "attendance", "types", "exams", "exam", "friends", "coop",
                       "items"), 0)
    types, solo = set(), set()
    for e in db.rows("SELECT cid,kind,data FROM events WHERE uid=?", uid):
        d = json.loads(e["data"])
        if e["kind"] == "day":
            m["days"] += 1
        elif e["kind"] == "week":
            m["weeks"] += 1
            m["best"] = max(m["best"], number(d.get("score")))
            m["attendance"] = max(m["attendance"], number(d.get("davomat")))
            if d.get("type") in ("dorm", "home"):
                types.add(d["type"])
        elif e["kind"] == "exam":
            m["exams"] += d.get("ok") is True
            m["exam"] = max(m["exam"], number(d.get("score")))
        elif e["cid"].startswith("co-"):
            m["coop"] += 1
        elif isinstance(d.get("name"), str) and d["name"] in SOLO:
            solo.add(d["name"])
    m["types"], m["missions"] = len(types), len(solo)
    m["friends"] = db.one("SELECT COUNT(*) n FROM friends WHERE st=1 AND (a=? OR b=?)", uid, uid)["n"]
    profile = db.one("SELECT profile FROM users WHERE id=?", uid)["profile"]
    m["items"] = len(json.loads(profile)["own"]) if profile else 0
    return m


def new_awards(uid: int) -> list:
    """Endigina qo'lga kiritilgan yutuqlarni belgilab, nomlarini qaytaradi."""
    have, m, fresh = {r["id"] for r in db.rows("SELECT id FROM awards WHERE uid=?", uid)}, None, []
    if len(have) == len(AWARDS):
        return fresh
    m = metrics(uid)
    for aid, icon, name, _info, metric, goal in AWARDS:
        if aid not in have and m[metric] >= goal:
            db.run("INSERT OR IGNORE INTO awards VALUES(?,?,?)", uid, aid, db.now())
            fresh.append(f"{icon} {name}")
    return fresh


def awards(uid: int) -> list:
    have, m = {r["id"]: r["at"] for r in db.rows("SELECT id,at FROM awards WHERE uid=?", uid)}, metrics(uid)
    return [{"icon": icon, "name": name, "info": info, "goal": goal, "now": min(goal, m[metric]), "at": have.get(aid)}
            for aid, icon, name, info, metric, goal in AWARDS]


# ---------------------------------------------------------------- qahramon profili (hamyon, kiyimlar)
def clean_profile(d: dict):
    ident = re.compile(r"[a-z0-9_]{1,20}")
    own, wear = d.get("own"), d.get("wear")
    if type(d.get("money")) not in (int, float) or not isinstance(own, list) or not isinstance(wear, dict):
        return None
    own = sorted({x for x in own[:200] if isinstance(x, str) and ident.fullmatch(x)})[:100]
    wear = {k: v for k, v in list(wear.items())[:12]
            if ident.fullmatch(k) and isinstance(v, str) and ident.fullmatch(v)}
    return {"money": number(d["money"], 0, 10 ** 9), "own": own, "wear": wear}
