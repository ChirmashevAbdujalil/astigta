"""Serverni vaqtinchalik baza bilan ishga tushirib, asosiy holatlarni tekshiradi."""
import asyncio
import json
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import time
import uuid
import urllib.error
import urllib.request
from pathlib import Path

import websockets

ROOT, PORT = Path(__file__).resolve().parent.parent, 3981
URL, failed = f"http://127.0.0.1:{PORT}", []


def ok(name, value):
    print("ok  " if value else "XATO", name)
    if not value:
        failed.append(name)


def call(path, body=None, cookie="", raw=None, ctype="application/json"):
    data = raw if raw is not None else json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(URL + path, data, {"content-type": ctype, "cookie": cookie})
    try:
        with urllib.request.urlopen(r, timeout=20) as x:
            return x.status, json.loads(x.read()), (x.headers.get("set-cookie") or "").split(";")[0]
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read()), ""


def register(login, **extra):
    return call("/api/register", {"name": "Test " + login, "faculty": "F", "grp": "G", "course": 1, "login": login, "gender": "ayol",
                                  "pass": "parol-1234", "agree": True, **extra})


class Player:
    def __init__(self, uid, cookie):
        self.uid, self.cookie, self.seen = uid, cookie, []

    async def open(self):
        self.ws = await websockets.connect(f"ws://127.0.0.1:{PORT}/ws", origin=URL, additional_headers={"cookie": self.cookie})
        self.task = asyncio.create_task(self.read())
        return self

    async def read(self):
        try:
            async for m in self.ws:
                self.seen.append(json.loads(m))
        except websockets.ConnectionClosed:
            pass

    async def send(self, **m):
        await self.ws.send(json.dumps(m))

    async def wait(self, kind, seconds=4, where=lambda m: True):
        end = time.time() + seconds
        while time.time() < end:
            for m in self.seen:
                if m["t"] == kind and where(m):
                    return m
            await asyncio.sleep(0.03)
        return None


async def team():
    P = []
    for i in range(5):
        _, u, c = await asyncio.to_thread(register, f"jamoa{i}")
        P.append(await Player(u["id"], c).open())
    host = P[0]
    for p in P[1:]:
        call("/api/friends/add", {"id": p.uid}, host.cookie)
        call("/api/friends/answer", {"id": host.uid, "ok": True}, p.cookie)
    for i, p in enumerate(P[1:], 1):
        await host.send(t="invite", to=p.uid)
        if i < 4:
            await p.wait("invite")
            await p.send(t="accept", id=host.uid)
            await host.wait("room", where=lambda m, i=i: len(m.get("m", [])) == i + 1)
    ok("jamoada 4 kishi, 5-chisi kirmaydi", await host.wait("note", where=lambda m: "ko‘pi bilan 4" in m["m"]))
    # begona odam taklif qabul qilolmaydi
    await P[4].send(t="accept", id=host.uid)
    ok("taklifsiz kirib bo'lmaydi", await P[4].wait("note", where=lambda m: "eskirgan" in m["m"]))
    T = P[:4]
    for bad in ('[', '[]', '{"t":[]}', '{"t":"start","k":[]}', '{"t":"start","k":"__init__"}', '{"t":"p","p":[NaN,1,1,1,1,1]}',
                '{"t":"p","p":[1e999,1,1,1,1,1]}', '{"t":"say","i":true}', '{"t":"invite","to":{}}', '[' * 900):
        await T[1].ws.send(bad)
    for key in ("estafeta", "chiroq", "hashar", "dars"):
        for p in T:
            p.seen.clear()
        await host.send(t="start", k=key)
        for _ in range(160):
            for p in T:
                m = next((m for m in reversed(p.seen) if m["t"] == "mis"), None)
                if m:
                    q = m["q"] or (m["items"][T.index(p) % len(m["items"])] if m["items"] else None)
                    if q:
                        await p.send(t="p", p=[*q, 0, 0, -1, -1])
            if any(m["t"] == "end" for m in host.seen):
                break
            await asyncio.sleep(0.06)
        ends = [await p.wait("end", 1) for p in T]
        ok(f"4 kishi bilan missiya: {key}", all(e and e["ok"] for e in ends))
    # 2 ga 2 futbol: to'pni server hisoblaydi; juft raqamlilar (0, 2) sharqdagi darvozaga uradi
    for p in T:
        p.seen.clear()
    await host.send(t="start", k="futbol")
    begin = [await p.wait("begin") for p in T]
    ok("futbolda hamma o'z yarmida boshlaydi", [b["sp"][0] < 430 for b in begin] == [True, False, True, False])
    for p in T[1:]:
        await p.send(t="p", p=[430, -174, 0, 0, -1, -1])
    for _ in range(500):
        ball = next((m["b"] for m in reversed(host.seen) if m["t"] == "ball"), None)
        if ball:
            await host.send(t="p", p=[ball[0] - 0.8, ball[1], 0, 8, -1, -1])
        if any(m["t"] == "end" for m in host.seen):
            break
        await asyncio.sleep(0.04)
    ends = [await p.wait("end", 1) for p in T]
    ok("futbol: 3 golgacha, g'olib jamoa to'liq mukofot oladi",
       [bool(e and e["win"]) for e in ends] == [True, False, True, False] and ends[0]["pay"] > ends[1]["pay"])
    for p in T:
        p.seen.clear()
    await host.send(t="start", k="poyga")
    begin = [await p.wait("begin") for p in T]
    ok("poygada har kimga alohida mashina", len({b["drive"] for b in begin}) == 4)
    await T[1].send(t="p", p=[560, 33, 0, 0, -1, -1])  # piyoda: hisobga o'tmasligi kerak
    for _ in range(80):
        for i, p in enumerate(T[:2]):
            m = next((m for m in reversed(p.seen) if m["t"] == "mis"), None)
            if m and m["q"] and (i == 0 or _ % 2):
                await p.send(t="p", p=[*m["q"], 0, 20, begin[i]["drive"], -1])
        if all(any(m["t"] == "note" and f"{n}-o‘rin" in m["m"] for m in host.seen) for n in (1, 2)):
            break
        await asyncio.sleep(0.12)
    for i in (2, 3):
        await T[i].send(t="p", p=[560, 33, 0, 0, begin[i]["drive"], -1])
    ends = [await p.wait("end", 25) for p in T]
    ok("poyga: birinchi kelgan yutadi, qolganlarga 20 soniya beriladi",
       [bool(e and e["win"]) for e in ends] == [True, False, False, False])
    admin = call("/api/login", {"login": "admin", "pass": "test-parol-123"})[2]
    points = {u["login"]: u["points"] for u in call("/api/admin/users", cookie=admin)[1]}
    ok("jamoa missiyalari ochko beradi", (points["jamoa0"], points["jamoa1"], points["jamoa2"]) == (100, 90, 95) and "Jamoa ruhi" in str(call("/api/awards", cookie=host.cookie)[1]))
    # uzilib qayta ulanish
    for p in T:
        p.seen.clear()
    await T[1].ws.close()
    await asyncio.sleep(0.3)
    await host.send(t="start", k="dars")
    ok("aloqasi uzilgan do'st bilan boshlanmaydi", await host.wait("note", where=lambda m: "uzilgan" in m["m"]))
    await T[1].open()
    ok("qayta ulanganda jamoada qoladi", await T[1].wait("room", where=lambda m: len(m.get("m", [])) == 4))
    second = await Player(T[2].uid, T[2].cookie).open()
    await asyncio.sleep(0.4)
    ok("ikkinchi oyna eskisini yopadi", T[2].ws.close_code == 4001 and await second.wait("room"))
    for p in (T[1], T[3], second):
        await p.send(t="leave")
    ok("yolg'iz qolsa jamoa tugaydi", await host.wait("room", where=lambda m: m["id"] is None))
    for p in P:
        await p.ws.close()
    await second.ws.close()


def city_files():
    # viloyat fayllari: bor, butun va keshlanadi
    def get(path):
        with urllib.request.urlopen(URL + "/city/" + path, timeout=20) as x:
            return x.read(), x.headers["cache-control"]
    data, keep = get("yollar.bin")
    _, roads, points, nodes = (int.from_bytes(data[i:i + 4], "little") for i in range(0, 16, 4))
    ok("ko'chalar grafigi butun", len(data) == 16 + roads * 18 + points * 4 and roads > 90000 and nodes > 50000 and "max-age" in keep)
    info = json.loads(get("viloyat.json")[0])
    ok("16 tuman va joylar bor", len(info["tumanlar"]) == 16 and len(info["joylar"]) > 1500 and len(info["chegara"]) > 500)
    ok("shaxsiy uylar yozilmagan", not [p[0] for p in info["joylar"] if re.search(r"xon[ao]don|ovich\b|ovna\b", p[0], re.I)])
    folder = Path(__file__).resolve().parent.parent / "static" / "city" / "b"
    wrong, houses = [], 0
    for c, _ in info["bolaklar"]:
        data = (folder / f"{c}.bin").read_bytes()
        n, trees, ponds, corners = (int.from_bytes(data[i:i + 4], "little") for i in range(0, 16, 4))
        houses += n
        if data[16 + n * 14 + trees * 6 + ponds * 2 + corners * 4:][:4] != b"RIFF":
            wrong.append(c)
    ok("hamma bo'laklar butun", not wrong and houses > 1000000 and get(f"b/{info['bolaklar'][0][0]}.bin")[0][:4])


async def city():
    """Umumiy shahar: notanishlar bir-birini ko'radi, yonma-yon tursa birga o'ynaydi."""
    P = []
    for i in range(3):
        _, u, c = await asyncio.to_thread(register, f"shahar{i}", wear={"kiyim": "bluzka"})
        P.append(await Player(u["id"], c).open())
    a, b, far = P

    async def stand(places):
        for p, (x, z) in zip(P, places):
            await p.send(t="p", p=[x, z, 0, 0, -1, -1])
        await asyncio.sleep(0.5)

    await stand([(0, 50), (30, 50), (430, 0)])
    who = await a.wait("who")
    ok("yaqindagi o'yinchi ismi va kiyimi bilan ko'rinadi",
       who and [(m["id"], m["name"], m["look"].get("kiyim")) for m in who["m"]] == [(b.uid, "Test shahar1", "bluzka")])
    ok("uzoqdagi o'yinchi faqat xaritada", await a.wait("w", where=lambda m: [r[0] for r in m["L"]] == [b.uid]) and
       await a.wait("all", where=lambda m: {r[0] for r in m["L"]} >= {a.uid, b.uid, far.uid}))
    await a.send(t="invite", to=b.uid)
    ok("notanishni uzoqdan chaqirib bo'lmaydi", await a.wait("note", where=lambda m: "yoniga" in m["m"]))
    await stand([(0, 50), (3, 50), (430, 0)])
    await a.send(t="say", i=6)
    ok("salom yaqindagiga eshitiladi", await b.wait("say") and not any(m["t"] == "say" for m in far.seen))
    ok("o'yin ichida do'stlik so'rovi", call("/api/friends/add", {"id": b.uid}, a.cookie)[0] == 200 and
       await b.wait("friends", where=lambda m: m.get("new")))
    await a.send(t="invite", to=b.uid)
    ok("yonidagini chaqirish", await b.wait("invite"))
    await b.send(t="accept", id=a.uid)
    room = await b.wait("room", where=lambda m: m["id"])
    ok("jamoa chaqirgan odamning yonida yig'iladi", room and room["at"] == [a.uid, 0, 50])
    await a.send(t="invite", to=far.uid)
    await a.send(t="start", k="dars")
    ok("notanishlar birga missiya boshlaydi", await b.wait("begin"))
    await b.send(t="away")
    await asyncio.sleep(0.2)
    far.seen.clear()
    ok("menyuga chiqqan odam xaritadan yo'qoladi",
       await far.wait("all", where=lambda m: b.uid not in {r[0] for r in m["L"]}))
    for p in P:
        await p.ws.close()


async def access():
    async def refused(**kw):
        try:
            await websockets.connect(f"ws://127.0.0.1:{PORT}/ws", **kw)
        except websockets.InvalidStatus as e:
            return e.response.status_code == 403
        return False
    _, _, c = register("begona")
    ok("WebSocket hisobsiz yopiq", await refused(origin=URL))
    ok("WebSocket begona saytdan yopiq", await refused(origin="http://evil.uz", additional_headers={"cookie": c}))


async def load():
    users = await asyncio.gather(*(asyncio.to_thread(register, f"yuk{i}") for i in range(100)))
    ok("100 kishi birdaniga ro'yxatdan o'tdi", all(u[0] == 200 for u in users))
    P = await asyncio.gather(*(Player(u[1]["id"], u[2]).open() for u in users))
    for i in range(0, 100, 2):
        await asyncio.to_thread(call, "/api/friends/add", {"id": P[i + 1].uid}, P[i].cookie)
        await asyncio.to_thread(call, "/api/friends/answer", {"id": P[i].uid, "ok": True}, P[i + 1].cookie)
        await P[i].send(t="invite", to=P[i + 1].uid)
        await P[i + 1].wait("invite")
        await P[i + 1].send(t="accept", id=P[i].uid)
    await asyncio.gather(*(p.wait("room") for p in P))
    for i in range(0, 100, 2):
        await P[i].send(t="start", k="dars")
    delays = []
    for k in range(40):
        for p in P:
            p.seen.clear()
        t = time.perf_counter()
        await asyncio.gather(*(p.send(t="p", p=[k, 0, 0, 0, -1, -1]) for p in P))
        await asyncio.gather(*(p.wait("p", where=lambda m, k=k: m["p"][0] == k) for p in P))
        delays.append(time.perf_counter() - t)
        await asyncio.sleep(max(0, 0.1 - delays[-1]))
    delays.sort()
    print(f"     100 o'yinchi, 50 jamoa: o'rtacha kechikish {delays[20] * 1000:.0f} ms, eng yomoni {delays[-1] * 1000:.0f} ms")
    await asyncio.sleep(0.5)
    ok("100 kishilik shaharda har kimga eng yaqin 24 kishi ko'rinadi",
       all(any(m["t"] == "w" and len(m["L"]) == 24 for m in p.seen) for p in P))
    ok("100 o'yinchida kechikish 300 ms dan kam", delays[-2] < 0.3)
    await asyncio.gather(*(p.ws.close() for p in P))


def http():
    _, u, c = register("ali_1")
    for name, kw in {"nan": b'{"q":NaN}', "cheksiz": b'{"items":[{"id":"abcdefgh","k":"week","d":{"score":1e999}}]}', "massiv": b"[]", "chala": b"{", "chuqur": b"[" * 60000}.items():
        ok("buzuq JSON: " + name, call("/api/sync", raw=kw, cookie=c)[0] == 400)
    ok("katta so'rov", call("/api/sync", raw=b'"' + b"a" * 70000 + b'"', cookie=c)[0] == 413)
    ok("JSON bo'lmagan so'rov", call("/api/logout", raw=b"a=1", cookie=c, ctype="text/plain")[0] == 415)
    ok("noto'g'ri belgilar", call("/api/friends/find", {"q": "\ud800abc"}, c)[0] == 200 and
       call("/api/login", {"login": "\ud800", "pass": "\ud800"})[0] == 401 and register("sur1", name="Ali \ud800 V")[0] == 200)
    for bad in (10 ** 40, -1, None, [], {}, "1 OR 1=1", True):
        if call("/api/friends/add", {"id": bad}, c)[0] != 404:
            ok(f"noto'g'ri id {bad!r}", False)
    ok("o'ziga so'rov yo'q", call("/api/friends/add", {"id": u["id"]}, c)[0] == 400)
    ok("SQL belgilar", call("/api/friends/find", {"q": "%' OR 1=1--"}, c)[1] == [])
    ok("jinssiz ro'yxatdan o'tib bo'lmaydi", register("jinssiz", gender=None)[0] == 400 and
       register("jinssiz", gender="boshqa")[0] == 400)
    _, z, zc = register("obraz_1", gender="ayol", wear={"kiyim": "libos", "shirt": "atlas", "jins": "erkak", "X!": "y", "hat": 5})
    ok("obraz profilga yoziladi", z["profile"]["wear"] == {"kiyim": "libos", "shirt": "atlas", "jins": "ayol"} and
       z["profile"]["own"] == ["atlas", "libos"] and z["profile"]["money"] == 120000)
    call("/api/sync", {"items": [{"id": "obrazid01", "k": "profile", "d": {"money": 1, "own": [], "wear": {"jins": "erkak"}}}]}, zc)
    _, v, d = register("vali_1")
    call("/api/friends/add", {"id": v["id"]}, c)
    call("/api/friends/answer", {"id": u["id"], "ok": False}, d)
    call("/api/friends/add", {"id": v["id"]}, c)
    ok("rad etilgan so'rov qayta bezovta qilmaydi", call("/api/friends", cookie=d)[1]["incoming"] == [])
    call("/api/friends/add", {"id": u["id"]}, d)
    ok("rad etgan odam o'zi so'rasa bo'ladi", len(call("/api/friends", cookie=c)[1]["incoming"]) == 1)
    ok("qidiruvda shaxsiy ma'lumot yo'q", set(call("/api/friends/find", {"q": "vali_1"}, c)[1][0]) == {"id", "name", "grp"})
    ok("vaqtni soxtalashtirib bo'lmaydi", call("/api/sync", {"items": [], "play": 1e9}, c)[0] == 200)
    a = call("/api/login", {"login": "admin", "pass": "test-parol-123"})[2]
    users = call("/api/admin/users", cookie=a)[1]
    ok("admin ro'yxati", {x["login"] for x in users} >= {"ali_1", "vali_1"} and all("pass" not in x for x in users))
    ok("admin jinsni ko'radi", {x["login"]: x["gender"] for x in users}.items() >= {"ali_1": "ayol", "obraz_1": "erkak"}.items())
    ok("o'yin vaqti cheklangan", next(x for x in users if x["login"] == "ali_1")["play"] <= 120)


def scores():
    sys.path.insert(0, str(ROOT))
    from app.scoring import SOLO
    game = (ROOT / "static/game.js").read_text(encoding="utf-8")
    ok("missiya nomlari o'yin va serverda bir xil", all(f"g:'{name}'" in game for name in SOLO) and len(SOLO) == 13)
    _, u, c = register("reyting", grp="K-21")
    _, _, d = register("reyting2", grp="k 21")

    def sync(cookie, *items):
        return call("/api/sync", {"items": [{"id": f"id-{uuid.uuid4()}", "k": k, "d": v} for k, v in items]}, cookie)[1]

    def score(cookie, period="all"):
        return (call(f"/api/rating?period={period}", cookie=cookie)[1]["me"] or {"p": 0})["p"]
    got = sync(c, ("mission", {"name": "Issiq osh"}), ("mission", {"name": "Issiq osh"}), ("mission", {"name": "soxta"}),
               ("mission", {"name": ["Issiq osh"]}), ("week", {"score": 90, "davomat": 100, "type": "dorm"}),
               ("week", {"score": 1e9}), ("week", {"score": 100}), ("exam", {"score": 92, "ok": True, "marks": [5, 5, 4]}))
    ok("yutuqlar darhol qaytadi", {"🎒 Birinchi qadam", "🌟 A’lochi", "🎓 Qizil diplom nomzodi"} <= set(got["awards"]))
    ok("ikkinchi marta qaytmaydi", sync(c, ("day", {}))["awards"] == ["☀️ Bir kunlik talaba"])
    forged = call("/api/sync", {"items": [{"id": "co-soxta-123", "k": "mission", "d": {"win": True}}]}, c)
    ok("jamoa natijasini soxtalashtirib bo'lmaydi", forged[0] == 200 and
       not any(a["at"] for a in call("/api/awards", cookie=c)[1] if a["name"] == "Jamoa ruhi"))
    sync(d, *[("day", {})] * 30)
    time.sleep(0.1)
    ok("ochkolar va kunlik chegara", score(c) == 20 + 90 + 100 + 46 + 10 and score(d, "week") == 100)
    table = call("/api/rating", cookie=c)[1]
    ok("har xil yozilgan guruh nomi birlashadi", [g["p"] for g in table["groups"] if g["n"] == 2] == [366])
    ok("reytingda shaxsiy ma'lumot yo'q", set(table["players"][0]) == {"id", "name", "grp", "p"})
    ok("reyting faqat kirganlarga", call("/api/rating")[0] == 401 and call("/api/awards")[0] == 401)
    sync(c, ("profile", {"money": 5000, "own": ["atlas", "<b>", 5], "wear": {"shirt": "atlas", "hat": ["x"], "A B": "x"}}))
    ok("profil tozalanadi", call("/api/me", cookie=c)[1]["profile"] == {"money": 5000, "own": ["atlas"], "wear": {"shirt": "atlas"}})
    for bad in ({}, {"money": "5", "own": [], "wear": {}}, {"money": True, "own": [], "wear": {}}, {"money": 1, "own": {}, "wear": []}):
        sync(c, ("profile", bad))
    ok("buzuq profil saqlanmaydi", call("/api/me", cookie=c)[1]["profile"]["money"] == 5000)


def migration():
    """Avvalgi versiya bazasi yangi kod bilan ochilishi kerak."""
    with tempfile.TemporaryDirectory() as tmp:
        old = sqlite3.connect(Path(tmp) / "talaba.db")
        old.executescript("""CREATE TABLE users(id INTEGER PRIMARY KEY, login TEXT, name TEXT, role TEXT, save TEXT);
            CREATE TABLE events(uid INTEGER, cid TEXT, at INTEGER, kind TEXT, data TEXT, PRIMARY KEY(uid,cid));
            INSERT INTO users VALUES(1,'eski','Eski','user',NULL);""")
        old.close()
        code = "from app import db; print(db.one('SELECT profile,name FROM users')['name'], db.one('SELECT COALESCE(SUM(pts),0) n FROM events')['n'])"
        out = subprocess.run([sys.executable, "-c", code], cwd=ROOT, env={**os.environ, "DATA_DIR": tmp, "PYTHONIOENCODING": "utf-8"},
                             capture_output=True, text=True)
        ok("eski baza yangilanadi", out.stdout.strip() == "Eski 0" or print(out.stderr[-600:]))


async def main():
    with tempfile.TemporaryDirectory() as tmp:
        env = {**os.environ, "DATA_DIR": tmp, "PORT": str(PORT), "HOST": "127.0.0.1", "INSECURE_HTTP": "1",
               "ADMIN_LOGIN": "admin", "ADMIN_PASSWORD": "test-parol-123", "TRUST_PROXY": "0"}
        with open(Path(tmp) / "log.txt", "w+", encoding="utf-8") as log:
            server = subprocess.Popen([sys.executable, str(ROOT / "run.py")], cwd=ROOT, env=env, stdout=log, stderr=log)
            try:
                for _ in range(100):
                    try:
                        call("/api/me")
                        break
                    except OSError:
                        time.sleep(0.1)
                http()
                migration()
                scores()
                await access()
                await city()
                await team()
                await load()
                city_files()
            finally:
                server.terminate()
                server.wait(10)
            log.seek(0)
            text = log.read()
            ok("server jurnalida xato yo'q", "Traceback" not in text)
            if "Traceback" in text:
                print(text[-3000:])
    print("\nHammasi o'tdi." if not failed else f"\nO'tmadi: {failed}")
    sys.exit(bool(failed))


asyncio.run(main())
