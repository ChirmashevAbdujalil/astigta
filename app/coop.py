"""Birga o'ynash: WebSocket, jamoa (xona) va hamkorlik missiyalari.

Holat xotirada saqlanadi, shuning uchun server BITTA jarayonda (workers=1) ishlashi shart.
"""
import asyncio
import json
import logging
import math
import time
import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from . import db
from .missions import MISSIONS
from .security import current_user, parse_json, same_host, to_int

log = logging.getLogger("talaba.coop")
router = APIRouter()
MAX_TEAM = 4
PHRASES = 6
INVITE_SECONDS = 120
RECONNECT_SECONDS = 20


class Client:
    """Bitta ulanish. Xabarlar navbat orqali ketma-ket yuboriladi."""

    def __init__(self, ws: WebSocket):
        self.ws, self.queue, self.code = ws, asyncio.Queue(maxsize=300), None

    def send(self, message: dict) -> None:
        if self.code is not None:
            return
        if message["t"] == "p" and self.queue.qsize() > 60:
            return  # sekin internet: eski joylashuvlarni tashlab ketamiz
        try:
            self.queue.put_nowait(message)
        except asyncio.QueueFull:
            self.close(1013)

    def close(self, code: int) -> None:
        if self.code is None:
            self.code = code
            while not self.queue.empty():
                self.queue.get_nowait()
            self.queue.put_nowait(None)

    async def writer(self) -> None:
        while (message := await self.queue.get()) is not None:
            await self.ws.send_text(json.dumps(message, ensure_ascii=False, separators=(",", ":")))
        await self.ws.close(self.code or 1000)


class Member:
    def __init__(self, uid: int, name: str):
        self.uid, self.name = uid, name
        self.pos = None  # [x, z, burilish, tezlik, haydayotgan mashina | -1, o'tirgan mashina | -1]
        self.gone = None  # aloqa uzilganda chiqarib yuborish taymeri

    def near(self, q, distance: float) -> bool:
        return self.pos is not None and math.hypot(self.pos[0] - q[0], self.pos[1] - q[1]) < distance


class Game:
    def __init__(self, key: str):
        self.key, self.mission, self.step = key, MISSIONS[key], 0
        self.end = time.monotonic() + self.mission["time"] + 3
        self.got, self.sent = set(), 0.0

    @property
    def current(self) -> dict:
        return self.mission["steps"][self.step]


class Room:
    def __init__(self):
        self.id, self.members, self.game = str(uuid.uuid4()), {}, None


class Hub:
    def __init__(self):
        self.clients, self.rooms, self.invites = {}, {}, {}

    # --- yordamchi
    def is_online(self, uid: int) -> bool:
        return uid in self.clients

    def send(self, uid: int, message: dict) -> None:
        if uid in self.clients:
            self.clients[uid].send(message)

    def note(self, uid: int, text: str) -> None:
        self.send(uid, {"t": "note", "m": text})

    def room_of(self, uid: int):
        return next((r for r in self.rooms.values() if uid in r.members), None)

    def say(self, room: Room, message: dict) -> None:
        for uid in list(room.members):
            self.send(uid, message)

    def info(self, room: Room) -> None:
        self.say(room, {"t": "room", "id": room.id, "mis": room.game.key if room.game else None,
                        "m": [{"id": m.uid, "name": m.name} for m in room.members.values()]})

    @staticmethod
    def friend_ids(uid: int):
        return [r["id"] for r in db.rows(
            "SELECT CASE WHEN a=? THEN b ELSE a END id FROM friends WHERE st=1 AND (a=? OR b=?)", uid, uid, uid)]

    def tell_friends(self, uid: int) -> None:
        for fid in self.friend_ids(uid):
            self.send(fid, {"t": "friends"})

    # --- jamoa
    @staticmethod
    def join(room: Room, uid: int) -> None:
        room.members[uid] = Member(uid, db.one("SELECT name FROM users WHERE id=?", uid)["name"])

    def leave(self, uid: int) -> None:
        room = self.room_of(uid)
        if not room:
            return
        member = room.members.pop(uid)
        if member.gone:
            member.gone.cancel()
        self.send(uid, {"t": "room", "id": None})
        if len(room.members) < 2:
            rest = list(room.members)
            room.members.clear()
            del self.rooms[room.id]
            for other in rest:
                self.send(other, {"t": "room", "id": None, "why": "Do‘sting chiqib ketdi."})
                self.tell_friends(other)
        else:
            if room.game:
                room.game = None
                self.say(room, {"t": "end", "ok": False, "why": "Jamoadan biri chiqib ketdi."})
            self.info(room)
        self.tell_friends(uid)

    def kick(self, uid: int) -> None:
        """Hisob o'chirilganda yoki paroli yangilanganda."""
        self.leave(uid)
        if uid in self.clients:
            self.clients[uid].close(4002)

    # --- missiya
    def begin(self, room: Room, key: str) -> None:
        room.game = Game(key)
        mission = room.game.mission
        for i, m in enumerate(room.members.values()):
            m.pos = None
            x, z = mission["start"]
            self.send(m.uid, {"t": "begin", "name": mission["name"], "sp": [x + i % 2 * 1.5, z + i // 2 * 1.5],
                              "car": mission.get("car"), "night": mission.get("night", False)})
        self.push(room)

    def push(self, room: Room) -> None:
        """Har bir o'yinchiga o'z vazifasi va manzilini yuboradi."""
        game, team = room.game, list(room.members.values())
        step, size = game.current, len(team)
        game.sent = time.monotonic()
        left = max(0, math.ceil(game.end - game.sent))
        for j, m in enumerate(team):
            target, text, items = step.get("q"), step["t"], []
            if step["k"] == "split":
                target = step["Q"][j % len(step["Q"])]
            elif step["k"] == "one" and step["w"] % size != j:
                text = f"{team[step['w'] % size].name} {step['o']}"
                target = next((s["q"] for s in game.mission["steps"][game.step:] if s["w"] % size == j), step["q"])
            elif step["k"] == "get":
                text += f" {len(game.got)}/{len(step['P'])}"
                items = [p for i, p in enumerate(step["P"]) if i not in game.got]
            elif step["k"] == "all":
                text += f" {sum(x.near(step['q'], 4.5) for x in team)}/{size}"
            elif step["k"] == "board":
                driver = next((x for x in team if x.pos and x.pos[4] >= 0), None)
                if driver:
                    target = driver.pos[:2]
            self.send(m.uid, {"t": "mis", "name": game.mission["name"], "i": game.step + 1,
                              "n": len(game.mission["steps"]), "txt": text, "q": target, "left": left, "items": items})

    def step_done(self, room: Room) -> bool:
        game, team = room.game, list(room.members.values())
        step = game.current
        if any(m.pos is None for m in team):
            return False
        if step["k"] == "all":
            return all(m.near(step["q"], 4.5) for m in team)
        if step["k"] == "split":
            return all(any(m.near(q, 3.5) for m in team) for q in step["Q"])
        if step["k"] == "one":
            return team[step["w"] % len(team)].near(step["q"], 3.5)
        if step["k"] == "get":
            new = {i for i, q in enumerate(step["P"]) if any(m.near(q, 2.4) for m in team)} - game.got
            if new:
                game.got |= new
                self.push(room)
            return len(game.got) == len(step["P"])
        driver = next((m for m in team if m.pos[4] >= 0), None)
        together = driver is not None and all(m is driver or m.pos[5] == driver.pos[4] for m in team)
        if step["k"] == "board":
            return together
        return together and driver.near(step["q"], 9) and abs(driver.pos[3]) < 3

    def win(self, room: Room) -> None:
        mission, cid, t = room.game.mission, f"co-{uuid.uuid4()}", db.now()
        room.game = None
        for m in list(room.members.values()):
            data = {"name": mission["name"], "with": [x.name for x in room.members.values() if x is not m]}
            db.run("INSERT OR IGNORE INTO events VALUES(?,?,?,?,?)", m.uid, cid, t, "mission",
                   json.dumps(data, ensure_ascii=False))
            self.send(m.uid, {"t": "end", "ok": True, "name": mission["name"], "pay": mission["pay"]})
        self.info(room)

    def tick(self) -> None:
        for room in list(self.rooms.values()):
            game = room.game
            if not game:
                continue
            t = time.monotonic()
            if t > game.end:
                room.game = None
                self.say(room, {"t": "end", "ok": False, "why": "Vaqt tugadi. Yana urinib ko‘ringlar!"})
                self.info(room)
            elif self.step_done(room):
                game.step += 1
                if game.step >= len(game.mission["steps"]):
                    self.win(room)
                else:
                    self.push(room)
                    self.say(room, {"t": "step"})
            elif t - game.sent > 0.9:
                self.push(room)

    async def loop(self) -> None:
        while True:
            await asyncio.sleep(0.15)
            try:
                self.tick()
                t = time.monotonic()
                for key in [k for k, at in self.invites.items() if t - at > INVITE_SECONDS]:
                    del self.invites[key]
            except Exception:
                log.exception("Missiya hisobida xato")

    # --- o'yinchidan kelgan xabarlar
    def handle(self, uid: int, name: str, msg: dict) -> None:
        kind, room = msg.get("t"), self.room_of(uid)
        if kind == "p":
            p = msg.get("p")
            if room and isinstance(p, list) and len(p) == 6 and all(type(v) in (int, float) and abs(v) < 1e6 for v in p):
                room.members[uid].pos = p
                for other in room.members:
                    if other != uid:
                        self.send(other, {"t": "p", "id": uid, "p": p})
        elif kind == "invite":
            self.on_invite(uid, name, to_int(msg.get("to")), room)
        elif kind == "accept":
            self.on_accept(uid, to_int(msg.get("id")), room)
        elif kind == "decline":
            if self.invites.pop((to_int(msg.get("id")), uid), None) is not None:
                self.note(to_int(msg.get("id")), f"{name} hozir o‘ynay olmaydi.")
        elif kind == "leave":
            self.leave(uid)
        elif kind == "start" and room and not room.game and isinstance(msg.get("k"), str) and msg["k"] in MISSIONS:
            if any(x not in self.clients for x in room.members):
                return self.note(uid, "Do‘sting aloqasi uzilgan, biroz kut.")
            self.begin(room, msg["k"])
            self.info(room)
        elif kind == "stop" and room and room.game:
            room.game = None
            self.say(room, {"t": "end", "ok": False, "why": "Missiya to‘xtatildi."})
            self.info(room)
        elif kind == "say" and room and type(msg.get("i")) is int and 0 <= msg["i"] < PHRASES:
            self.say(room, {"t": "say", "id": uid, "i": msg["i"]})

    def on_invite(self, uid, name, to, room) -> None:
        if to not in self.friend_ids(uid) or (room and to in room.members):
            return
        if to not in self.clients:
            return self.note(uid, "Do‘sting hozir o‘yinda emas.")
        if room and len(room.members) >= MAX_TEAM:
            return self.note(uid, f"Jamoada ko‘pi bilan {MAX_TEAM} kishi bo‘ladi.")
        t = time.monotonic()
        if t - self.invites.get((uid, to), -1e9) < 5:
            return
        self.invites[(uid, to)] = t
        self.send(to, {"t": "invite", "id": uid, "name": name})
        self.note(uid, "Taklif yuborildi.")

    def on_accept(self, uid, host, room) -> None:
        at = self.invites.pop((host, uid), None)
        if at is None or time.monotonic() - at > INVITE_SECONDS:
            return self.note(uid, "Taklif eskirgan.")
        if host not in self.clients or host not in self.friend_ids(uid):
            return self.note(uid, "Do‘sting o‘yindan chiqib ketgan.")
        target = self.room_of(host)
        if target:
            if target is room:
                return self.note(uid, "Allaqachon birgasizlar.")
            if target.game:
                return self.note(uid, "Do‘sting missiyada. Tugagach yana so‘ra.")
            if len(target.members) >= MAX_TEAM:
                return self.note(uid, "Jamoa to‘lgan.")
        self.leave(uid)
        if not target:
            target = Room()
            self.rooms[target.id] = target
            self.join(target, host)
        self.join(target, uid)
        self.info(target)
        self.tell_friends(uid)
        self.tell_friends(host)

    # --- ulanish
    def connected(self, uid: int, client: Client) -> None:
        old = self.clients.get(uid)
        if old:
            old.close(4001)
        self.clients[uid] = client
        client.send({"t": "hi", "id": uid, "mis": [
            {"k": k, "name": m["name"], "info": m["info"], "pay": m["pay"]} for k, m in MISSIONS.items()]})
        self.tell_friends(uid)
        room = self.room_of(uid)
        if room:
            member = room.members[uid]
            if member.gone:
                member.gone.cancel()
                member.gone = None
            self.info(room)

    def disconnected(self, uid: int, client: Client) -> None:
        if self.clients.get(uid) is not client:
            return
        del self.clients[uid]
        room = self.room_of(uid)
        if room:
            room.members[uid].gone = asyncio.get_running_loop().call_later(RECONNECT_SECONDS, self.leave, uid)
        self.tell_friends(uid)


hub = Hub()


@router.websocket("/ws")
async def socket(ws: WebSocket):
    user = current_user(ws) if same_host(ws, required=True) else None
    if not user or user["role"] != "user":
        await ws.close(1008)
        return
    await ws.accept()
    uid, client = user["id"], Client(ws)
    hub.connected(uid, client)
    writer = asyncio.create_task(client.writer())
    reader = asyncio.create_task(_read(ws, uid, user["name"]))
    try:
        await asyncio.wait({writer, reader}, return_when=asyncio.FIRST_COMPLETED)
    finally:
        client.code = client.code or 1000
        for task in (writer, reader):
            task.cancel()
        await asyncio.gather(writer, reader, return_exceptions=True)
        hub.disconnected(uid, client)


async def _read(ws: WebSocket, uid: int, name: str) -> None:
    count, window = 0, 0.0
    while True:
        try:
            raw = await ws.receive_text()
        except (WebSocketDisconnect, RuntimeError, KeyError):
            return
        t = time.monotonic()
        if t - window > 1:
            count, window = 0, t
        count += 1
        if count > 50 or len(raw) > 1024:
            await ws.close(1008)
            return
        try:
            msg = parse_json(raw)
        except (ValueError, RecursionError):
            continue
        if isinstance(msg, dict):
            try:
                hub.handle(uid, name, msg)
            except Exception:
                log.exception("Xabarni qayta ishlashda xato")
