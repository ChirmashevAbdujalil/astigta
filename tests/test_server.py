"""Serverni vaqtinchalik baza bilan ishga tushirib, asosiy holatlarni tekshiradi.

python tests/test_server.py vds       WebSocket, bitta jarayon (run.py)
python tests/test_server.py hosting   HTTP so'rovlar, to'rtta alohida jarayon (cPanel'dagi kabi)
Ikkinchi so'z 1, 2 yoki 3 bo'lsa, faqat shu qism yuradi.
"""
import asyncio
import json
import os
import re
import signal
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from http.cookiejar import CookieJar
from pathlib import Path

import websockets

ROOT = Path(__file__).resolve().parent.parent
MODE = sys.argv[1] if len(sys.argv) > 1 else "vds"
PART = sys.argv[2] if len(sys.argv) > 2 else ""  # 1, 2 yoki 3: faqat shu qismi, bir vaqtda yuritsa tezroq
PORT = {"vds": 3980, "hosting": 3990}[MODE] + int(PART or 0) + int(os.environ.get("PORT_SHIFT", 0))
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
            return x.status, json.loads(x.read()), next(
                (c.split(";")[0] for c in x.headers.get_all("set-cookie") or [] if c.startswith("sessionid=")), "")
    except urllib.error.HTTPError as e:
        text = e.read()
        return e.code, json.loads(text) if text[:1] in (b"{", b"[") else None, ""


def register(login, **extra):
    return call("/api/register", {"name": "Test " + login, "region": "andijon", "team": "J", "login": login, "gender": "ayol",
                                  "pass": "parol-1234", "agree": True, **extra})


class Player:
    def __init__(self, uid, cookie):
        self.uid, self.cookie, self.seen = uid, cookie, []

    async def open(self):
        r = (await asyncio.to_thread(call, "/api/live/open", {}, self.cookie))[1]
        self.sid, self.code, self.out, self.asap = r["sid"], None, [], asyncio.Event()
        assert r["ws"] == (MODE == "vds")
        if r["ws"]:
            self.ws = await websockets.connect(f"ws://127.0.0.1:{PORT}/ws", origin=URL)
            await self.ws.send(self.sid)
        self.task = asyncio.create_task(self.read() if r["ws"] else self.poll())
        return self

    async def read(self):
        try:
            async for m in self.ws:
                self.seen += json.loads(m)
        except websockets.ConnectionClosed:
            pass
        self.code = self.ws.close_code

    async def poll(self):
        while self.code is None:
            out, self.out = self.out, []
            code, r, _ = await asyncio.to_thread(call, "/api/live/poll", {"sid": self.sid, "m": out})
            if code == 400:  # sinov ataylab buzuq xabar yuborgan
                continue
            self.seen += r["m"]
            self.code = r.get("end")
            try:
                await asyncio.wait_for(self.asap.wait(), r.get("next", 0) / 1000)
            except asyncio.TimeoutError:
                pass
            self.asap.clear()

    async def send(self, **m):
        await self.raw(json.dumps(m))

    async def raw(self, text):
        if MODE == "vds":
            return await self.ws.send(text)
        try:
            self.out.append(json.loads(text))
        except (ValueError, RecursionError):
            return
        self.asap.set()

    async def close(self):
        if MODE == "vds":
            return await self.ws.close()
        self.code = 1000
        await asyncio.to_thread(call, "/api/live/close", {"sid": self.sid})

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
        await T[1].raw(bad)
    for key in ("estafeta", "chiroq", "hashar", "dars", "toy", "posbon"):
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
    for _ in range(80 if MODE == "vds" else 160):
        for i, p in enumerate(T[:2]):
            m = next((m for m in reversed(p.seen) if m["t"] == "mis"), None)
            if m and m["q"] and (i == 0 or _ % 5 == 1):
                await p.send(t="p", p=[*m["q"], 0, 20, begin[i]["drive"], -1])
        if all(any(m["t"] == "note" and f"{n}-o‘rin" in m["m"] for m in host.seen) for n in (1, 2)):
            break
        await asyncio.sleep(0.12)
    for i in (2, 3):
        await T[i].send(t="p", p=[560, 33, 0, 0, begin[i]["drive"], -1])
    ends = [await p.wait("end", 25) for p in T]
    ok("poyga: birinchi kelgan yutadi, qolganlarga 20 soniya beriladi",
       [bool(e and e["win"]) for e in ends] == [True, False, False, False] or print(ends, host.seen[-6:]))
    points = [call("/api/rating", cookie=p.cookie)[1]["me"]["p"] for p in T[:3]]
    ok("jamoa missiyalari ochko beradi", points == [130, 120, 125] and "Jamoa ruhi" in str(call("/api/awards", cookie=host.cookie)[1]))
    # kelin karvoni: hamma birga yetib borishi kerak, orqada qolgan bo'lsa, bekat o'tilmaydi
    await host.send(t="start", k="karvon")
    begin = [await p.wait("begin", where=lambda m: m["name"] == "Kelin karvoni") for p in T]
    first = (await host.wait("mis", where=lambda m: m["name"] == "Kelin karvoni"))["q"]

    async def drive(spots):
        for b, p, q in zip(begin, T, spots):
            await p.send(t="p", p=[*q, 0, 9, b["drive"], -1])
        await asyncio.sleep(0.5)
    for p in T:
        p.seen.clear()
    await drive([first, first, first, [first[0] - 200, first[1]]])
    ok("karvonda orqada qolgan kutiladi", await host.wait("mis", where=lambda m: "Karvon uzildi" in m["txt"] and m["i"] == 1))
    for _ in range(9):
        q = next(m for m in reversed(host.seen) if m["t"] == "mis")["q"]
        await drive([[q[0] + 6 * i, q[1]] for i in range(4)])
        if any(m["t"] == "end" for m in host.seen):
            break
        await asyncio.sleep(0.8)
    ok("kelin karvoni: birga yetib borilsa hamma yutadi", all([(await p.wait("end") or {}).get("ok") for p in T]))
    # quvla-top: qochuvchi tasodifiy, 10 soniyadan keyin yaqin kelgan quvlovchi uni ushlaydi
    for p in T:
        p.seen.clear()
    await host.send(t="start", k="quvla")
    begin = [await p.wait("begin") for p in T]
    run = next(i for i, b in enumerate(begin) if b["drive"] == 11)
    for i, p in enumerate(T):
        await p.send(t="p", p=[900 + (0 if i in (run, (run + 1) % 4) else 300), 62, 0, 9, begin[i]["drive"], -1])
    ok("quvla-topda qochuvchi bitta", await T[run].wait("mis", where=lambda m: "Qoch!" in m["txt"])
       and await T[run - 1].wait("mis", where=lambda m: "keyin quvasizlar" in m["txt"]))
    ends = [await p.wait("end", 16) for p in T]
    ok("quvla-top: ushlagan jamoa yutadi", all(ends) and [e["win"] for e in ends] == [i != run for i in range(4)])
    # YPX va qochoq: qochuvchi Gentrada, qolganlar patrul mashinasida; hech kim tutmasa 3 daqiqa davom etadi
    for p in T:
        p.seen.clear()
    await host.send(t="start", k="qochoq")
    begin = [await p.wait("begin") for p in T]
    run = next(i for i, b in enumerate(begin) if b["drive"] == 11)
    ok("YPX va qochoq: ekipajlar patrul mashinasida", sorted(b["drive"] for b in begin) == [7, 11, 15, 16])
    for i, p in enumerate(T):
        await p.send(t="p", p=[-300 + (0 if i in (run, (run + 1) % 4) else 300), 58, 0, 9, begin[i]["drive"], -1])
    ends = [await p.wait("end", 16) for p in T]
    ok("YPX va qochoq: ushlagan ekipaj yutadi", all(ends) and [e["win"] for e in ends] == [i != run for i in range(4)])
    # uzilib qayta ulanish
    for p in T:
        p.seen.clear()
    await T[1].close()
    await asyncio.sleep(0.3)
    await host.send(t="start", k="dars")
    ok("aloqasi uzilgan do'st bilan boshlanmaydi", await host.wait("note", where=lambda m: "uzilgan" in m["m"]))
    await T[1].open()
    ok("qayta ulanganda jamoada qoladi", await T[1].wait("room", where=lambda m: len(m.get("m", [])) == 4))
    second = await Player(T[2].uid, T[2].cookie).open()
    await asyncio.sleep(0.4)
    ok("ikkinchi oyna eskisini yopadi", T[2].code == 4001 and await second.wait("room"))
    for p in (T[1], T[3], second):
        await p.send(t="leave")
    ok("yolg'iz qolsa jamoa tugaydi", await host.wait("room", where=lambda m: m["id"] is None))
    for p in P:
        await p.close()
    await second.close()


def city_files():
    with urllib.request.urlopen(URL + "/") as x:
        html = x.read().decode()
    ok("bosh sahifa va uning fayllari ochiladi", "{%" not in html and all(
        urllib.request.urlopen(urllib.parse.urljoin(URL + "/static/", u)).status == 200
        for u in re.findall(r'<(?:link|script)[^>]*?(?:href|src)="([^":]+)"', html)))
    # import map modulepreload'dan keyin tursa, brauzer keshidan ochilganda "three" topilmay, o'yin umuman ochilmaydi
    ok("import map hamma moduldan oldin", 0 < html.index('type="importmap"') < html.index('"modulepreload"'))
    modules = {f.name for f in (ROOT / "static").glob("*.js")}
    ok("hamma modul oldindan so'raladi", not modules - set(re.findall(r'modulepreload" href="([^"/]+)"', html)))
    ok("server fayllari yopiq", all(call(p)[0] == 404 for p in (
        "/.env", "/static/../.env", "/static/%2e%2e/manage.py", "/config/settings.py", "/data/asti.sqlite3", "/admin.js/..%2f.env")))
    # viloyat fayllari: bor, butun va keshlanadi
    def get(path):
        with urllib.request.urlopen(URL + "/static/city/" + path, timeout=20) as x:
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
        if data[16 + n * 16 + trees * 6 + ponds * 2 + corners * 4:][:4] != b"RIFF":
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
        await p.close()


async def access():
    _, _, c = register("begona")
    ok("jonli o'yin hisobsiz yopiq", call("/api/live/open", {})[0] == 401)
    ok("noto'g'ri kalit qabul qilinmaydi", call("/api/live/poll", {"sid": "x" * 32, "m": []})[1]["end"] == 4000 and
       call("/api/live/poll", {"sid": None, "m": 5})[1]["end"] == 4000)
    r = urllib.request.Request(URL + "/api/live/open", b"{}", {"content-type": "application/json", "cookie": c, "origin": "http://evil.uz"})
    try:
        urllib.request.urlopen(r, timeout=9)
        ok("begona saytdan yopiq", False)
    except urllib.error.HTTPError as e:
        ok("begona saytdan yopiq", e.code == 403)
    if MODE == "vds":
        ws = await websockets.connect(f"ws://127.0.0.1:{PORT}/ws")
        await ws.send("soxta")
        await ws.wait_closed()
        ok("WebSocket soxta kalitga yopiq", ws.close_code == 4000)


async def owner():
    """Hub yuritayotgan jarayon o'lsa, boshqasi o'rnini oladi va jamoa tarqamaydi."""
    a, b = [await Player(u["id"], c).open() for _, u, c in (register("ega1"), register("ega2"))]
    call("/api/friends/add", {"id": b.uid}, a.cookie)
    call("/api/friends/answer", {"id": a.uid, "ok": True}, b.cookie)
    await a.send(t="invite", to=b.uid)
    await b.wait("invite")
    await b.send(t="accept", id=a.uid)
    await a.wait("room", where=lambda m: m["id"])
    await asyncio.sleep(1.2)
    lock = str((Path(DATA) / "hub.lock").stat().st_ino)
    pid = next(int(line.split()[4]) for line in Path("/proc/locks").read_text().splitlines() if line.split()[5].endswith(":" + lock))
    os.kill(pid, signal.SIGKILL)
    for p in (a, b):
        while p.code is None:
            await asyncio.sleep(0.05)
        p.seen.clear()
        await p.open()
    ok("hub jarayoni o'lsa, jamoa boshqa jarayonda tiklanadi", all([await p.wait("room", where=lambda m: len(m.get("m", [])) == 2) for p in (a, b)]))
    await a.send(t="start", k="dars")
    ok("tiklangan jamoa missiya boshlaydi", await b.wait("begin"))
    for p in (a, b):
        await p.close()


async def load(count=100):
    users = await asyncio.gather(*(asyncio.to_thread(register, f"yuk{i}") for i in range(count)))
    ok(f"{count} kishi birdaniga ro'yxatdan o'tdi", all(u[0] == 200 for u in users))
    P = await asyncio.gather(*(Player(u[1]["id"], u[2]).open() for u in users))
    for i in range(0, count, 2):
        await asyncio.to_thread(call, "/api/friends/add", {"id": P[i + 1].uid}, P[i].cookie)
        await asyncio.to_thread(call, "/api/friends/answer", {"id": P[i].uid, "ok": True}, P[i + 1].cookie)
        await P[i].send(t="invite", to=P[i + 1].uid)
        await P[i + 1].wait("invite")
        await P[i + 1].send(t="accept", id=P[i].uid)
    await asyncio.gather(*(p.wait("room") for p in P))
    for i in range(0, count, 2):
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
    print(f"     {count} o'yinchi: o'rtacha kechikish {delays[20] * 1000:.0f} ms, eng yomoni {delays[-1] * 1000:.0f} ms")
    await asyncio.sleep(0.5)
    ok("umumiy shaharda har kimga eng yaqin 24 kishi ko'rinadi",
       all(any(m["t"] == "w" and len(m["L"]) == min(24, count - 2) for m in p.seen) for p in P))
    ok("kechikish me'yorda", delays[-2] < (0.3 if MODE == "vds" else 0.9))
    await asyncio.gather(*(p.close() for p in P))


def http():
    _, u, c = register("ali_1")
    for name, kw in {"nan": b'{"q":NaN}', "cheksiz": b'{"items":[{"id":"abcdefgh","k":"week","d":{"score":1e999}}]}', "massiv": b"[]", "chala": b"{", "chuqur": b"[" * 60000}.items():
        ok("buzuq JSON: " + name, call("/api/sync", raw=kw, cookie=c)[0] == 400)
    ok("katta so'rov", call("/api/sync", raw=b'"' + b"a" * 70000 + b'"', cookie=c)[0] == 413)
    ok("JSON bo'lmagan so'rov", call("/api/logout", raw=b"a=1", cookie=c, ctype="text/plain")[0] == 415)
    ok("noto'g'ri belgilar", call("/api/friends/find", {"q": "\ud800abc"}, c)[0] == 200 and
       call("/api/login", {"login": "\ud800", "pass": "\ud800"})[0] == 401 and register("sur1", name="Ali \ud800\0 V")[1].get("name") == "Ali V")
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
    ok("qidiruvda shaxsiy ma'lumot yo'q", set(call("/api/friends/find", {"q": "vali_1"}, c)[1][0]) == {"id", "name", "team"})
    ok("vaqtni soxtalashtirib bo'lmaydi", call("/api/sync", {"items": [], "play": 1e9}, c)[0] == 200)
    ok("eng kam maydon bilan ro'yxatdan o'tadi", register("sodda", region="", team="")[0] == 200)
    ok("noto'g'ri hudud, email va band login", (register("xx1", region="oy")[0], register("xx1", email="a@")[0], register("ALI_1")[0]) == (400, 400, 409))
    ok("begona login urinishlari cheklanadi", [call("/api/login", {"login": "ali_1", "pass": "yoq"})[0] for _ in range(11)] == [401] * 10 + [429])


def admin():
    web = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))

    def page(path, **form):
        try:
            with web.open(URL + path, urllib.parse.urlencode(form).encode() if form else None, timeout=30) as x:
                return x.read().decode()
        except urllib.error.HTTPError as e:
            return str(e.code)

    def token(html):
        return re.search(r'csrfmiddlewaretoken" value="(\w+)"', html)[1]
    ok("admin panel parolsiz ochilmaydi", 'name="password"' in page("/admin/accounts/player/"))
    html = page("/admin/login/?next=/admin/accounts/player/", csrfmiddlewaretoken=token(page("/admin/login/")), username="admin", password="test-parol-123")
    ok("admin ro'yxatni ko'radi", "reyting2" in html and "Jami" in html and "Andijon viloyati" in html)
    uid = re.search(r"/admin/accounts/player/(\d+)/change/[^>]*>Test reyting<", html)[1]
    html = page(f"/admin/accounts/player/{uid}/change/")
    ok("admin bitta o'yinchining natijalarini ko'radi", "Issiq osh" in html and "🌟" in html)
    ok("natija va do'stlik sahifalari", "Issiq osh" in page(f"/admin/game/result/?player__id__exact={uid}") and "Rad etilgan" in page("/admin/social/friendship/"))
    text = page("/admin/accounts/player/", csrfmiddlewaretoken=token(page("/admin/accounts/player/")), action="export", _selected_action=uid)
    ok("CSV yuklab olinadi", "Test reyting" in text and text.count("\n") == 2)
    new = page("/admin/accounts/player/add/", csrfmiddlewaretoken=token(page("/admin/accounts/player/add/")), username="yangi_1", name="Yangi", usable_password="true", password1="Uzun-parol-77", password2="Uzun-parol-77")
    ok("admin yangi hisob ochadi", "yangi_1" in new and call("/api/login", {"login": "yangi_1", "pass": "Uzun-parol-77"})[0] == 200)
    # hokimlar: 17 ta hudud, har biriga bazadagi bitta odam
    path = "/admin/accounts/hokim/"
    other = json.loads(page("/admin/autocomplete/?app_label=accounts&model_name=hokim&field_name=player&term=yangi_1"))["results"][0]
    ok("hokim ism va login bilan qidiriladi", other["text"] == "Yangi (yangi_1)")
    html = page(path)
    towns = json.loads((ROOT / "static/city/viloyat.json").read_text(encoding="utf-8"))["tumanlar"]
    ok("hamma tuman va shaharlar hokimlar jadvalida", len(towns) == 16 and all(f">{t}<" in html for t in [*towns, "Andijon viloyati"]))

    def appoint(**chosen):
        html = page(path)
        form = {k: v for k, v in re.findall(r'type="hidden" name="(form-[\w-]+)" value="(\d*)"', html)}
        form.update({k: v[0] if (v := re.findall(r'value="(\d+)" selected', box)) else ""
                     for k, box in re.findall(r'<select name="(form-\d+-player)"(.*?)</select>', html, re.S)})
        form.update({f"form-{k[1:]}-player": v for k, v in chosen.items()})
        return page(path, csrfmiddlewaretoken=token(html), _save="Saqlash", **form)
    html = appoint(n0=uid, n4=other["id"])
    ok("hokimlar biriktiriladi", "17 ta hududdan 2 tasiga" in html and "Test reyting (reyting)" in html and "Saqlandi: 2 ta" in html)
    # o'yinda: hamma darrov ko'radi, hokim missiyasi faqat hokimga ochko beradi
    boss, plain = (call("/api/login", {"login": n, "pass": p})[2] for n, p in (("reyting", "parol-1234"), ("reyting2", "parol-1234")))
    sid = call("/api/live/open", {}, plain)[1]["sid"]

    def news(kind):
        return next((m for _ in range(20) for m in call("/api/live/poll", {"sid": sid, "m": []})[1]["m"] if m["t"] == kind or time.sleep(0.1)), None)
    hi = news("hi")
    ok("o'yinchi kirganda hokimlar ro'yxatini oladi", len(hi["hok"]) == 17 and ["Andijon viloyati", int(uid), "Test reyting"] in hi["hok"])
    before = [(call("/api/rating", cookie=c)[1]["me"] or {"p": 0})["p"] for c in (boss, plain)]
    for i, c in enumerate((boss, plain)):
        for j in range(2):  # ikkinchi marta ochko yo'q
            call("/api/sync", {"items": [{"id": f"hokim-ish-{i}{j}", "k": "mission", "d": {"name": "Sayyor qabul"}}], "play": 0}, c)
    for _ in range(4):  # reyting 15 soniya keshlanadi; shuncha jim turgan o'yinchi esa uziladi, shuning uchun so'rab turamiz
        time.sleep(3.8)
        call("/api/live/poll", {"sid": sid, "m": []})
    after = [(call("/api/rating", cookie=c)[1]["me"] or {"p": 0})["p"] for c in (boss, plain)]
    ok("hokim missiyasi faqat hokimga ochko beradi", [b - a for a, b in zip(before, after)] == [20, 0] or print(before, after))
    ok("hokim yutug'i faqat hokimga ko'rinadi", ["El ishonchi" in str(call("/api/awards", cookie=c)[1]) for c in (boss, plain)] == [True, False])
    ok("hokimlik o'yinchi sahifasida ko'rinadi", "Andijon viloyati hokimi" in page(f"/admin/accounts/player/{uid}/change/"))
    ok("bir odam ikki hududga hokim bo'lmaydi", "boshqa hududning hokimi" in appoint(n5=uid) and "17 ta hududdan 2 tasiga" in page(path))
    ok("hokim olib tashlanadi", "17 ta hududdan 1 tasiga" in appoint(n4=""))
    ok("o'yindagilar o'zgarishni darrov ko'radi", (news("hokim") or {"L": [0] * 5})["L"][4] == ["Asaka tumani", None, ""])
    # hamyonni to'ldirish: pul yo'qolmaydi, ikki marta tushmaydi
    them = call("/api/me", cookie=plain)[1]["id"]
    fill, listing = f"/admin/accounts/player/{them}/hamyon/", "/admin/accounts/player/"

    def purse(cookie=plain):
        me = call("/api/me", cookie=cookie)[1]
        return me["profile"]["money"], me["profile"].get("got", 0), me["grant"]

    def keep(money, got):
        return call("/api/sync", {"items": [{"id": f"id-{uuid.uuid4()}", "k": "profile", "d": {"money": money, "own": [], "wear": {}, "got": got}}]}, plain)[1]
    keep(7000, 0)
    html = page(fill)
    form = {"csrfmiddlewaretoken": token(html), "key": re.search(r'name="key" value="(\w+)"', html)[1], "amount": "50000", "note": "Sovrin"}
    html = page(fill, **form)
    ok("admin hamyonni to'ldiradi", "+50 000 so‘m" in html and "57 000 so‘m" in html and "Sovrin" in html and purse() == (7000, 0, 50000))
    ok("onlayn o'yinchiga darrov xabar boradi", (news("hamyon") or {}).get("n") == 50000)
    ok("bitta varaq ikki marta yuborilsa, pul bir marta tushadi", "avval bajarilgan" in page(fill, **form) and purse()[2] == 50000)
    ok("o'yinning eski saqlashi to'ldirilgan pulni o'chirmaydi", keep(6000, 0)["grant"] == 50000 and "56 000 so‘m" in page(f"{listing}{them}/change/"))
    keep(56000, 50000)
    ok("o'yin olgan pul ikki marta sanalmaydi", purse() == (56000, 50000, 50000) and "<b>56 000 so‘m</b>" in page(f"{listing}{them}/change/"))
    keep(56000, 10 ** 12)
    ok("o'yinchi berilganidan ko'pini oldim deya olmaydi", purse()[1] == 50000)
    ok("noto'g'ri summa rad etiladi", all(page(fill, **{**form, "key": uuid.uuid4().hex, "amount": a}).count("errorlist") for a in ("0", "-5", "abc", "100000001")) and purse()[2] == 50000)
    many = urllib.parse.urlencode([("csrfmiddlewaretoken", form["csrfmiddlewaretoken"]), ("action", "fill"), ("_selected_action", uid), ("_selected_action", them)])

    def bulk(extra=""):
        with web.open(URL + listing, (many + extra).encode(), timeout=30) as x:
            return x.read().decode()
    html = bulk()
    key = re.search(r'name="key" value="(\w+)"', html)[1]
    ok("bir nechta o'yinchi tanlanadi", "2 ta o‘yinchi tanlandi" in html and purse()[2] == 50000)
    ok("hammasining hamyoni birga to'ladi", "2 ta o‘yinchi, +1 000 so‘m" in bulk(f"&amount=1000&key={key}") and purse()[2] == 51000 and purse(boss)[2] == 1000)
    ok("to'ldirishlar jurnali", page("/admin/accounts/topup/").count("+1 000 so‘m") == 2 and "+50 000 so‘m" in page("/admin/accounts/topup/"))
    ok("jurnalni o'zgartirib bo'lmaydi", not re.search(r"/topup/(add|\d+)/|_selected_action", page("/admin/accounts/topup/")))
    with urllib.request.urlopen(urllib.request.Request(URL + fill, headers={"cookie": plain})) as x:
        ok("oddiy o'yinchi hamyon to'ldira olmaydi", "/admin/login/" in x.url)
    html = page(f"/admin/accounts/player/{uid}/delete/")
    page(f"/admin/accounts/player/{uid}/delete/", csrfmiddlewaretoken=token(html), post="yes")
    ok("admin o'yinchini o'chiradi", call("/api/login", {"login": "reyting", "pass": "parol-1234"})[0] == 401)
    ok("hisob o'chsa, hokimlik o'rni bo'shaydi", "17 ta hududdan 0 tasiga" in page(path))


def password():
    _, _, old = register("unutgan", email="unutgan@example.com")
    with urllib.request.urlopen(URL + "/parol/") as x:
        html, cookie = x.read().decode(), x.headers["set-cookie"].split(";")[0]
    form = {"csrfmiddlewaretoken": re.search(r'token" value="(\w+)"', html)[1], "email": "unutgan@example.com"}
    urllib.request.urlopen(urllib.request.Request(URL + "/parol/", urllib.parse.urlencode(form).encode(), {"cookie": cookie}))
    link = ""
    for _ in range(30):
        LOG.seek(0)
        link = re.search(r"https?://[^/]+(/parol/yangi/\S+)", LOG.read())
        if link:
            break
        time.sleep(0.1)
    web = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
    page = web.open(URL + link[1])
    form = {"csrfmiddlewaretoken": re.search(r'token" value="(\w+)"', page.read().decode())[1], "new_password1": "yangi-parol-9", "new_password2": "yangi-parol-9"}
    web.open(page.url, urllib.parse.urlencode(form).encode())
    ok("parol email orqali tiklanadi, eski kirishlar yopiladi", call("/api/login", {"login": "unutgan", "pass": "yangi-parol-9"})[0] == 200 and call("/api/me", cookie=old)[1] is None)


def scores():
    import ast
    source = (ROOT / "apps/game/scoring.py").read_text(encoding="utf-8")
    SOLO = ast.literal_eval(re.search(r"SOLO = (\{.*?\})", source, re.S)[1])
    game = (ROOT / "static/game.js").read_text(encoding="utf-8")
    ok("missiya nomlari o'yin va serverda bir xil", all(f"g:'{name}'" in game for name in SOLO) and len(SOLO) == 13)
    JOBS = ast.literal_eval(re.search(r"JOBS = (\{.*?\})", source, re.S)[1])
    jobs = re.findall(r"^\{id:'\w+',(?:[gw]|sh):'\w+',n:'([^']+)'", "\n".join(
        (ROOT / f"static/{name}.js").read_text(encoding="utf-8") for name in ("ishlar", "kasblar", "uyish", "ishxona", "ypx", "quyish", "kibr")), re.M)
    for name in ("hikoya", "liga", "izquvar", "biznes", "xazina", "otbozi"):
        jobs += re.findall(r"\bid:'\w+',n:'([^']+)'", (ROOT / f"static/{name}.js").read_text(encoding="utf-8"))
    jobs += re.findall(r"\bn:'(\d+-qism[^']+)'", (ROOT / "static/hikoya.js").read_text(encoding="utf-8"))
    hudud = re.search(r"HUDUDLAR=\[(.*?)\]", (ROOT / "static/yangi.js").read_text(encoding="utf-8"), re.S)[1]
    jobs += ["Tungi poyga: " + (h if h.startswith("Andijon") else re.sub(r" (tumani|shahri)$", "", h)) for h in re.findall(r"'([^']+)'", hudud)]
    ok("kasb nomlari o'yin va serverda bir xil", set(jobs) == JOBS and len(jobs) == len(JOBS) >= 40)
    HOKIM = ast.literal_eval(re.search(r"HOKIM = (\{.*?\})", source, re.S)[1])
    jobs = re.findall(r"^\{id:'\w+',g:'\w+',n:'([^']+)'", (ROOT / "static/hokim.js").read_text(encoding="utf-8"), re.M)
    ok("hokim missiyalari o'yin va serverda bir xil", set(jobs) == HOKIM and len(jobs) == len(HOKIM) and not HOKIM & (JOBS | SOLO))
    _, u, c = register("reyting", team="K-21")
    _, _, d = register("reyting2", team="k 21")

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
    ok("har xil yozilgan jamoa nomi birlashadi", [g["p"] for g in table["teams"] if g["n"] == 2] == [366])
    ok("hududlar reytingi", table["regions"][0]["name"] == "Andijon viloyati")
    ok("reytingda shaxsiy ma'lumot yo'q", set(table["players"][0]) == {"id", "name", "team", "p"})
    spot = {"x": 1200.44, "z": -900, "look": {"wall": 2, "gate": 9, "roof": True, "evil": "<b>"}, "start": True, "shared": False}
    ok("uy joyi saqlanadi va tozalanadi", call("/api/home/save", spot, c)[0] == 200 and call("/api/home", cookie=c)[1]["mine"] ==
       {"x": 1200.4, "z": -900, "look": {"wall": 2}, "start": True, "shared": False})
    ok("noto'g'ri uy joyi rad etiladi", all(call("/api/home/save", {**spot, "x": x}, c)[0] == 400 for x in (None, "5", 1e9, True)))
    me = call("/api/me", cookie=d)[1]["id"]
    call("/api/friends/add", {"id": me}, c)
    call("/api/friends/answer", {"id": call("/api/me", cookie=c)[1]["id"], "ok": True}, d)
    seen = call("/api/home", cookie=d)[1]["friends"]
    call("/api/home/save", {**spot, "shared": True}, c)
    later = call("/api/home", cookie=d)[1]["friends"]
    ok("uyni do'sti faqat ruxsat bilan ko'radi", seen == [] and len(later) == 1 and set(later[0]) == {"name", "x", "z", "look"})
    _, _, stranger = register("begona")
    ok("begona odam uyni ko'rmaydi", call("/api/home", cookie=stranger)[1] == {"mine": None, "friends": []} and call("/api/home")[0] == 401)
    ok("uy o'chiriladi", call("/api/home/drop", {}, c)[0] == 200 and call("/api/home", cookie=c)[1]["mine"] is None and call("/api/home", cookie=d)[1]["friends"] == [])
    ok("reyting faqat kirganlarga", call("/api/rating")[0] == 401 and call("/api/awards")[0] == 401)
    sync(c, ("profile", {"money": 5000, "own": ["atlas", "<b>", 5], "wear": {"shirt": "atlas", "hat": ["x"], "A B": "x"},
                         "done": ["j_novvoy", "j_novvoy", "<b>", 7], "bak": {"k": "metan", "v": 41.26, "x": 1},
                         "esda": {"hk": 5, "lg": 65535, "<b>": 1, "xa": "x", "b0k": -4}}))
    ok("profil tozalanadi", call("/api/me", cookie=c)[1]["profile"] == {"money": 5000, "own": ["atlas"], "wear": {"shirt": "atlas"},
                                                                               "done": ["j_novvoy"], "bak": {"k": "metan", "v": 41.3},
                                                                               "esda": {"hk": 5, "lg": 65535, "b0k": 0}})
    sync(c, ("profile", {"money": 5000, "own": ["atlas"], "wear": {}, "esda": {"dr": 740, "tr": 31, "qv": 999999}}))
    table = call("/api/rekord", cookie=c)[1]
    ok("rekordlar jadvali", table["dr"][0]["v"] == 740 and set(table["dr"][0]) == {"name", "v"} and table["tr"][0]["v"] == 31)
    ok("aqlga sig'mas rekord jadvalga kirmaydi", all(r["v"] <= 3600 for r in table["qv"]) and call("/api/rekord")[0] == 401)
    for bad in ({}, {"money": "5", "own": [], "wear": {}}, {"money": True, "own": [], "wear": {}}, {"money": 1, "own": {}, "wear": []}):
        sync(c, ("profile", bad))
    ok("buzuq profil saqlanmaydi", call("/api/me", cookie=c)[1]["profile"]["money"] == 5000)


async def main():
    global DATA, LOG
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        DATA = tmp
        env = {**os.environ, "DATA_DIR": tmp, "STATIC_ROOT": tmp + "/static", "PORT": str(PORT), "HOST": "127.0.0.1", "HTTPS": "0", "DEBUG": "0",
               "DOMAIN": "127.0.0.1", "ADMIN_LOGIN": "admin", "ADMIN_PASSWORD": "test-parol-123", "TRUST_PROXY": "0",
               "EMAIL_HOST": "localhost", "EMAIL_BACKEND": "django.core.mail.backends.console.EmailBackend", "PYTHONUNBUFFERED": "1", "PYTHONUTF8": "1"}
        for _ in range(2):  # ikkinchi marta: yangilashda ham xatosiz ishlashi kerak
            subprocess.run([sys.executable, "manage.py", "tayyorla"], cwd=ROOT, env=env, check=True, stdout=subprocess.DEVNULL)
        with open(Path(tmp) / "log.txt", "w+", encoding="utf-8") as LOG:
            target = "run.py" if MODE == "vds" else "tests/prefork.py"
            server = subprocess.Popen([sys.executable, target], cwd=ROOT, env=env, stdout=LOG, stderr=LOG)
            try:
                for _ in range(100):
                    try:
                        call("/api/me")
                        break
                    except OSError:
                        time.sleep(0.1)
                if PART in ("", "1"):
                    http()
                    scores()
                    admin()
                    password()
                    await access()
                    await city()
                    city_files()
                if PART in ("", "2"):
                    await team()
                if PART in ("", "3"):
                    if MODE == "hosting":
                        await owner()
                    await load(100 if MODE == "vds" else 20)
            finally:
                server.terminate()
                server.wait(10)
            LOG.seek(0)
            text = LOG.read()
            ok("server jurnalida xato yo'q", "Traceback" not in text)
            if "Traceback" in text:
                print(text[text.index("Traceback") - 300:][:6000])
    print("\nHammasi o'tdi." if not failed else f"\nO'tmadi: {failed}")
    sys.exit(bool(failed))


asyncio.run(main())
