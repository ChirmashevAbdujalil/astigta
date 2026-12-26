"""Serverni vaqtinchalik baza bilan ishga tushirib, asosiy holatlarni tekshiradi."""
import asyncio
import json
import os
import subprocess
import sys
import tempfile
import time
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
    return call("/api/register", {"name": "Test " + login, "faculty": "F", "grp": "G", "course": 1, "login": login,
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
    ok("o'yin vaqti cheklangan", next(x for x in users if x["login"] == "ali_1")["play"] <= 120)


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
                await access()
                await team()
                await load()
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
