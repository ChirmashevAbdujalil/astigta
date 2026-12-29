"""Birga o'ynash: umumiy shahar, jamoa (xona) va hamkorlik missiyalari.

Hub butun saytda bitta: hamma holat uning xotirasida, hamma ish uning bitta oqimida navbat bilan bajariladi,
shuning uchun bu yerda qulf (lock) kerak emas. Boshqa jarayonlar unga bridge.py orqali murojaat qiladi.
"""
import json
import logging
import math
import queue
import random
import secrets
import threading
import time
import uuid
from concurrent.futures import Future

from django.conf import settings
from django.db import close_old_connections

from apps.accounts.models import Hokim, Player
from apps.core.api import to_int
from apps.game import scoring
from apps.social.models import Friendship

from .missions import MISSIONS
from .world import MEET, World

log = logging.getLogger("asti.live")
MAX_TEAM = 4
PHRASES = 7
INVITE_SECONDS = 120
RECONNECT_SECONDS = 20
POLL_SECONDS = 15  # HTTP bilan ulangan o'yinchi shuncha jim tursa, chiqib ketgan hisoblanadi
TICK = 0.05
CONVOY, BREAKS = 70, 3  # karvonda mashinalar orasi (metr) va necha marta uzilsa tugashi
HEAD_START = 10  # quvla-topda qochuvchiga beriladigan soniya
FIELD = (430.0, -186.0)  # stadion markazi


class Client:
    """Bitta ulanish: chiquvchi xabarlar qutisi. WebSocket ham, HTTP so'rov ham shu qutini bo'shatadi."""

    def __init__(self, uid: int, name: str):
        self.uid, self.name, self.sid = uid, name, secrets.token_urlsafe(24)
        self.box, self.count, self.code, self.lock = {}, 0, None, threading.Lock()
        self.wake, self.at = None, time.monotonic()

    def send(self, message: dict) -> None:
        with self.lock:
            if self.code is not None:
                return
            kind, self.count = message["t"], self.count + 1
            # Joylashuvning faqat oxirgisi kerak: sekin internetda eskilari yig'ilib qolmaydi
            key = (kind, message.get("id")) if kind in ("p", "ball", "w", "all", "mis") else self.count
            self.box.pop(key, None)
            self.box[key] = message
            if len(self.box) > 400:
                self.code = 1013
        self.rouse()

    def drain(self) -> list:
        with self.lock:
            messages, self.box = list(self.box.values()), {}
        return messages

    def close(self, code: int) -> None:
        with self.lock:
            if self.code is None:
                self.code, self.box, self.at = code, {}, time.monotonic()
        self.rouse()

    def rouse(self) -> None:
        if self.wake:
            self.wake()


class Member:
    def __init__(self, uid: int, name: str):
        self.uid, self.name = uid, name
        self.pos = None  # [x, z, burilish, tezlik, haydayotgan mashina | -1, o'tirgan mashina | -1]
        self.gone = None  # aloqa uzilgan bo'lsa, qachon jamoadan chiqariladi
        self.lap = 0  # poygada o'tilgan nuqtalar
        self.look = {}

    def near(self, q, distance: float) -> bool:
        return self.pos is not None and math.hypot(self.pos[0] - q[0], self.pos[1] - q[1]) < distance


class Game:
    def __init__(self, key: str):
        self.key, self.mission, self.step = key, MISSIONS[key], 0
        self.end = time.monotonic() + self.mission["time"] + 3
        self.got, self.sent = set(), 0.0
        self.ball, self.score, self.finished = [*FIELD, 0.0, 0.0], [0, 0], []
        self.start, self.gap, self.breaks = time.monotonic(), 0.0, 0  # karvon: qancha vaqtdan beri uzilgan, necha marta
        self.runner, self.hold, self.seen = None, 0.0, None  # quvla-top: qochuvchi, tutib turilgan vaqt, oxirgi ko'ringan joyi

    @property
    def current(self) -> dict:
        return self.mission["steps"][self.step]


class Room:
    def __init__(self):
        self.id, self.members, self.game = str(uuid.uuid4()), {}, None


class Hub:
    def __init__(self):
        self.clients, self.rooms, self.invites = {}, {}, {}
        self.sids, self.hits, self.inbox, self.dirty = {}, {}, queue.SimpleQueue(), False
        self.world, self.places, self.said, self.muted = World(), {}, {}, {}
        self.hokims = None  # [[hudud, o'yinchi id | None, ismi], ...]

    # --- oqim: hamma ish shu yerda, navbat bilan
    def call(self, name: str, *args):
        """Boshqa oqimdan chaqiriladi, javobni kutadi."""
        future = Future()
        self.inbox.put((future, name, args))
        return future.result(8)

    def post(self, name: str, *args) -> None:
        self.inbox.put((None, name, args))

    def run(self) -> None:
        self.restore()
        count, last, due = 0, time.monotonic(), time.monotonic()
        while True:
            try:
                future, name, args = self.inbox.get(timeout=max(0.0, due - time.monotonic()))
            except queue.Empty:
                pass
            else:
                try:
                    result = getattr(self, name)(*args)
                    if future:
                        future.set_result(result)
                except Exception as e:
                    log.exception("Jonli o'yinda xato: %s", name)
                    if future:
                        future.set_exception(e)
            t = time.monotonic()
            if t >= due:
                dt, last, count, due = min(t - last, 0.2), t, count + 1, t + TICK
                for work in (lambda: self.world.tick(self, count), lambda: self.tick(dt, count % 3 == 0),
                             lambda: count % 20 == 0 and self.tidy(count)):
                    try:
                        work()
                    except Exception:
                        log.exception("Jonli o'yin hisobida xato")

    def tidy(self, count: int) -> None:
        """Soniyada bir marta: eskirgan narsalarni tozalash."""
        t = time.monotonic()
        for client in list(self.sids.values()):
            if client.code is not None and t - client.at > 60:
                del self.sids[client.sid]
            elif client.code is None and not client.wake and t - client.at > POLL_SECONDS:
                client.close(4000)
            if client.code is not None:
                self.disconnected(client)
        for room in list(self.rooms.values()):
            for m in list(room.members.values()):
                if m.gone and t > m.gone:
                    self.leave(m.uid)
        for old in ([k for k, at in self.invites.items() if t - at > INVITE_SECONDS], self.invites), \
                ([k for k, until in self.muted.items() if t > until], self.muted), \
                ([k for k, (_, end) in self.hits.items() if t > end], self.hits):
            for key in old[0]:
                del old[1][key]
        if self.dirty:
            self.dirty = False
            self.remember()
        if count % 1200 == 0:  # ism o'zgargan yoki baza qo'lda tahrirlangan bo'lsa ham bir daqiqada yangilanadi
            self.appoint()
        if count % 200 == 0:
            close_old_connections()
        if count % 72000 == 100:  # soatda bir marta
            from django.contrib.sessions.models import Session
            from django.utils import timezone

            Session.objects.filter(expire_date__lt=timezone.now()).delete()

    # --- jamoalar ro'yxati diskda: hosting jarayonni almashtirsa, jamoa tarqab ketmaydi
    def remember(self) -> None:
        path = settings.DATA_DIR / "jamoalar.json"
        new = path.with_suffix(".tmp")
        new.write_text(json.dumps([list(r.members) for r in self.rooms.values()]), encoding="ascii")
        new.replace(path)

    def restore(self) -> None:
        try:
            saved = json.loads((settings.DATA_DIR / "jamoalar.json").read_text(encoding="ascii"))
            for uids in saved:
                room = Room()
                self.rooms[room.id] = room
                for uid in uids:
                    self.join(room, uid)
                    room.members[uid].gone = time.monotonic() + RECONNECT_SECONDS
        except FileNotFoundError:
            pass
        except Exception:  # buzilgan fayl yoki o'chirilgan o'yinchi: jamoalarsiz boshlaymiz
            self.rooms, self.places = {}, {}
            log.warning("Jamoalar tiklanmadi", exc_info=True)

    # --- bridge.py orqali chaqiriladigan amallar (javoblari JSON'ga aylanadi)
    def limit(self, key: str, count: int, seconds: float) -> bool:
        t = time.monotonic()
        n, end = self.hits.get(key, (0, 0))
        if end < t:
            n, end = 0, t + seconds
        self.hits[key] = (n + 1, end)
        return n + 1 <= count

    def status(self, uids: list) -> dict:
        return {str(u): {"online": u in self.clients, "busy": u in self.places, "street": u in self.world.people}
                for u in uids}

    def online(self) -> int:
        return len(self.clients)

    def open(self, uid: int, name: str) -> str:
        """Yangi ulanish. Avvalgi oyna bo'lsa, yopiladi."""
        if self.hokims is None:
            self.appoint()
        client = Client(uid, name)
        old = self.clients.get(uid)
        if old:
            old.close(4001)
        self.clients[uid] = self.sids[client.sid] = client
        self.world.leave(uid)  # yangi oyna hech kimni tanimaydi
        client.send({"t": "hi", "id": uid, "hok": self.hokims, "mis": [
            {"k": k, "name": m["name"], "info": m["info"], "pay": m["pay"]} for k, m in MISSIONS.items()]})
        self.tell_friends(uid)
        room = self.room_of(uid)
        if room:
            room.members[uid].gone = None
            self.info(room)
        else:
            client.send({"t": "room", "id": None, "why": "Aloqa uzilgani uchun jamoadan chiqding."})
        return client.sid

    def poll(self, sid: str, messages: list) -> dict:
        """HTTP orqali: o'yinchi xabarlarini oladi, yig'ilgan javoblarni qaytaradi. next — keyingi so'rovgacha, ms."""
        client = self.sids.get(sid)
        if not client:
            return {"m": [], "end": 4000}
        if client.code is None:
            client.at = time.monotonic()
            for msg in messages[:30]:
                if isinstance(msg, dict):
                    self.handle(client.uid, client.name, msg)
        if client.code is not None:
            return {"m": [], "end": client.code}
        room, me = self.room_of(client.uid), self.world.people.get(client.uid)
        pace = 200 if room and room.game else 300 if room else 500 if me and not me.empty else 2000
        return {"m": client.drain(), "next": pace}

    def attach(self, sid: str, wake):
        """WebSocket ulandi: endi xabar kelishi bilan wake chaqiriladi."""
        client = self.sids.get(sid)
        if client and client.code is None:
            client.wake = wake
            return client
        return None

    def receive(self, client: Client, msg: dict) -> None:
        if client.code is None:
            self.handle(client.uid, client.name, msg)

    def shut(self, sid: str) -> None:
        client = self.sids.pop(sid, None)
        if client:
            client.close(1000)
            self.disconnected(client)

    def push_to(self, uid: int, message: dict) -> None:
        self.send(uid, message)

    def paid(self, totals: list) -> None:
        """Hamyoni to'ldirilganlarga: [o'yinchi, admin bergan jami pul]."""
        for uid, total in totals:
            self.send(uid, {"t": "hamyon", "n": total})

    def appoint(self) -> None:
        """Hokimlar ro'yxatini bazadan o'qiydi, o'zgargan bo'lsa, hammaga yuboradi."""
        rows = [[str(h), h.player_id, str(h.player)] if h.player_id and h.player.is_active else [str(h), None, ""]
                for h in Hokim.objects.select_related("player")]
        if rows != self.hokims:
            self.hokims = rows
            for uid in list(self.clients):
                self.send(uid, {"t": "hokim", "L": rows})

    # --- yordamchi
    def send(self, uid: int, message: dict) -> None:
        if uid in self.clients:
            self.clients[uid].send(message)

    def note(self, uid: int, text: str) -> None:
        self.send(uid, {"t": "note", "m": text})

    def room_of(self, uid: int):
        return self.rooms.get(self.places.get(uid))

    def say(self, room: Room, message: dict) -> None:
        for uid in list(room.members):
            self.send(uid, message)

    def info(self, room: Room, at=None) -> None:
        """at — jamoa yig'iladigan joy: [chaqirgan odam, x, z]. Bo'lmasa bosh darvoza."""
        self.say(room, {"t": "room", "id": room.id, "at": at, "mis": room.game.key if room.game else None,
                        "m": [{"id": m.uid, "name": m.name, "look": m.look} for m in room.members.values()]})

    def award(self, uid: int, names: list) -> None:
        if names:
            self.send(uid, {"t": "award", "names": names})

    def tell_friends(self, uid: int) -> None:
        for fid in Friendship.ids(uid):
            self.send(fid, {"t": "friends"})

    # --- jamoa
    def join(self, room: Room, uid: int) -> None:
        user = Player.objects.only("username", "name", "profile").get(id=uid)
        member = room.members[uid] = Member(uid, str(user))
        member.look = (user.profile or {}).get("wear", {})
        self.places[uid], self.dirty = room.id, True

    def leave(self, uid: int) -> None:
        room = self.room_of(uid)
        if not room:
            return
        del room.members[uid]
        del self.places[uid]
        self.dirty = True
        self.send(uid, {"t": "room", "id": None})
        if len(room.members) < 2:
            rest = list(room.members)
            room.members.clear()
            for other in rest:
                del self.places[other]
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
        team = list(room.members.values())
        if mission["steps"][0]["k"] == "quvla":  # qochuvchi tasodifiy, u birinchi (oldindagi) mashinani oladi
            room.game.runner = random.choice(team)
            team.sort(key=lambda m: m is not room.game.runner)
        for i, m in enumerate(team):
            m.pos, m.lap = None, 0
            x, z = mission["start"]
            cars = mission.get("cars")
            self.send(m.uid, {"t": "begin", "name": mission["name"], "car": mission.get("car"),
                              "sp": mission["places"][i] if "places" in mission else [x + i % 2 * 1.5, z + i // 2 * 1.5],
                              "night": mission.get("night", False), "cars": cars, "drive": cars[i][0] if cars else None,
                              "ball": mission["steps"][0]["k"] == "goal"})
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
            elif step["k"] == "goal":
                side = j % 2
                text = (f"{'G‘arbdagi' if side else 'Sharqdagi'} darvozaga ur! "
                        f"Sizlar {game.score[side]}, raqib {game.score[1 - side]}")
                target = game.ball[:2]
            elif step["k"] == "karvon":
                late = self.straggler(team)
                text += (f" Karvon uzildi: {late.name} orqada qoldi, kutinglar! ({game.breaks}/{BREAKS})" if late
                         else f" Karvon butun. Yetib keldi: {sum(x.near(step['q'], 30) for x in team)}/{size}")
            elif step["k"] == "quvla":
                target, text = self.chase_view(game, m, team)
            elif step["k"] == "race":
                place = 1 + sum(self.race_key(x, step) > self.race_key(m, step) for x in team if x is not m)
                if m in game.finished:
                    text, target = f"Finish! {game.finished.index(m) + 1}-o‘rin. Qolganlarni kut.", None
                else:
                    text, target = f"Nuqta {m.lap + 1}/{len(step['R'])}, {place}-o‘rindasan", step["R"][m.lap]
            self.send(m.uid, {"t": "mis", "name": game.mission["name"], "i": game.step + 1,
                              "n": len(game.mission["steps"]), "txt": text, "q": target, "left": left, "items": items})

    # --- kelin karvoni: mashinalar bir-biridan uzoqlashib ketmasligi kerak
    @staticmethod
    def straggler(team: list):
        """Eng yaqin sherigidan ham CONVOY metrdan uzoqda qolgan (yoki mashinadan tushgan) odam."""
        for m in reversed(team):
            others = [x.pos for x in team if x is not m and x.pos]
            if m.pos and others and (max(m.pos[4], m.pos[5]) < 0
                                     or min(math.hypot(m.pos[0] - p[0], m.pos[1] - p[1]) for p in others) > CONVOY):
                return m
        return None

    def convoy(self, room: Room, dt: float) -> None:
        game, team = room.game, list(room.members.values())
        if time.monotonic() - game.start < 15:  # avval hamma mashinaga o'tirib olsin
            return
        if not self.straggler(team):
            game.gap = 0.0
            return
        before, game.gap = game.gap, game.gap + dt
        if before < 6 <= game.gap:
            game.breaks += 1
            if game.breaks >= BREAKS:
                room.game = None
                self.say(room, {"t": "end", "ok": False, "why": "Karvon uch marta uzildi: kelin yarim yo‘lda qoldi."})
                self.info(room)
            else:
                self.push(room)

    # --- quvla-top
    @staticmethod
    def chase_view(game: Game, m: Member, team: list) -> tuple:
        run, t = game.runner, time.monotonic() - game.start
        near = [math.hypot(x.pos[0] - run.pos[0], x.pos[1] - run.pos[1]) for x in team if x is not run and x.pos and run.pos]
        if m is run:
            who = "ekipaj" if game.mission.get("ypx") else "quvlovchi"
            return None, (f"Qoch! Sen qochuvchisan. Eng yaqin {who}: {round(min(near))} m" if near else "Qoch!")
        if t < HEAD_START:
            return None, f"{run.name} qochyapti. {math.ceil(HEAD_START - t)} soniyadan keyin quvasizlar!"
        if game.mission.get("ypx"):
            return game.seen, f"102: {run.name} shu atrofda ko‘rindi! Ekipajlar, yoniga borib, qochirmay turinglar."
        return game.seen, f"{run.name}ni tut! Belgi — oxirgi ko‘ringan joyi. Yaqin borib, ushlab tur."

    def chase(self, room: Room, dt: float) -> None:
        game, run, t = room.game, room.game.runner, time.monotonic() - room.game.start
        hunters = [m for m in room.members.values() if m is not run]
        if not run.pos or t < HEAD_START:
            return
        distance = min((math.hypot(m.pos[0] - run.pos[0], m.pos[1] - run.pos[1]) for m in hunters if m.pos), default=1e9)
        # joyi har 10 soniyada bir ko'rinadi; yaqin borilsa yoki juda uzoqqa qochsa — doim
        if game.seen is None or distance < 60 or distance > 900 or int(t / 10) != int((t - dt) / 10):
            game.seen = run.pos[:2]
        game.hold = game.hold + dt if distance < 8 else 0.0
        if game.hold > 1.5:
            self.win(room, hunters)

    @staticmethod
    def race_key(m: Member, step: dict) -> tuple:
        if m.lap >= len(step["R"]) or m.pos is None:
            return m.lap, 0.0
        q = step["R"][m.lap]
        return m.lap, -math.hypot(m.pos[0] - q[0], m.pos[1] - q[1])

    def race(self, room: Room) -> None:
        game, step = room.game, room.game.current
        for m in room.members.values():
            if m not in game.finished and m.pos and m.pos[4] >= 0 and m.near(step["R"][m.lap], 9):
                m.lap += 1
                if m.lap == len(step["R"]):
                    game.finished.append(m)
                    if len(game.finished) == 1:
                        game.end = min(game.end, time.monotonic() + 20)
                    self.say(room, {"t": "note", "m": f"{m.name}: {len(game.finished)}-o‘rin!"})
                self.push(room)
        if len(game.finished) == len(room.members):
            self.win(room, game.finished[:1])

    def football(self, room: Room, dt: float) -> None:
        """To'p harakatini server hisoblaydi, shunda hamma bir xil o'yinni ko'radi."""
        game, team = room.game, list(room.members.values())
        x, z, vx, vz = game.ball
        for m in team:
            if not m.pos or m.pos[4] >= 0 or m.pos[5] >= 0:
                continue
            dx, dz = x - m.pos[0], z - m.pos[1]
            d = math.hypot(dx, dz)
            if d < 1.15:
                power = min(abs(m.pos[3]), 8) * 1.7 + 2.5
                vx, vz = (dx / d * power, dz / d * power) if d > 1e-6 else (power, 0.0)
        x, z = x + vx * dt, z + vz * dt
        drag = math.exp(-dt * 0.75)
        vx, vz = vx * drag, vz * drag
        fx, fz = x - FIELD[0], z - FIELD[1]
        if abs(fx) > 26 and abs(fz) < 3.9:
            side = 0 if fx > 0 else 1
            game.score[side] += 1
            game.ball = [*FIELD, 0.0, 0.0]
            self.say(room, {"t": "gol", "s": game.score})
            if game.score[side] >= 3:
                return self.win(room, team[side::2])
            return self.push(room)
        if abs(fx) > 26:
            x, vx = FIELD[0] + math.copysign(26, fx), -vx * 0.6
        if abs(fz) > 15:
            z, vz = FIELD[1] + math.copysign(15, fz), -vz * 0.6
        game.ball = [x, z, vx, vz]
        self.say(room, {"t": "ball", "b": [round(v, 2) for v in game.ball]})

    def time_up(self, room: Room) -> None:
        game, team = room.game, list(room.members.values())
        if game.current["k"] == "race" and game.finished:
            return self.win(room, game.finished[:1])
        if game.current["k"] == "goal" and game.score[0] != game.score[1]:
            return self.win(room, team[0 if game.score[0] > game.score[1] else 1::2])
        if game.current["k"] == "quvla" and game.runner in team:  # tutolmadilar
            return self.win(room, [game.runner])
        draw = game.current["k"] == "goal"
        room.game = None
        self.say(room, {"t": "end", "ok": False,
                        "why": "Vaqt tugadi: durang!" if draw else "Vaqt tugadi. Yana urinib ko‘ringlar!"})
        self.info(room)

    def step_done(self, room: Room) -> bool:
        game, team = room.game, list(room.members.values())
        step = game.current
        if any(m.pos is None for m in team):
            return False
        if step["k"] == "karvon":
            return self.straggler(team) is None and all(m.near(step["q"], 30) for m in team)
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

    def win(self, room: Room, winners=None) -> None:
        """winners berilmasa, hamma yutgan hisoblanadi (hamkorlik missiyasi)."""
        mission, cid = room.game.mission, f"co-{uuid.uuid4()}"
        room.game = None
        for m in list(room.members.values()):
            data = {"name": mission["name"], "with": [x.name for x in room.members.values() if x is not m]}
            won = winners is None or m in winners
            if winners is not None:
                data["win"] = won
            scoring.record(m.uid, cid, "mission", data, coop=True)
            self.send(m.uid, {"t": "end", "ok": True, "name": mission["name"], "win": won, "duel": winners is not None,
                              "pay": mission["pay"] if won else mission["consolation"]})
            self.award(m.uid, scoring.new_awards(m.uid))
        self.info(room)

    def tick(self, dt: float, slow: bool) -> None:
        for room in list(self.rooms.values()):
            game = room.game
            if not game:
                continue
            t = time.monotonic()
            if t > game.end:
                self.time_up(room)
            elif game.current["k"] in ("goal", "race"):
                if t - game.sent > 0.9:
                    self.push(room)
                self.football(room, dt) if game.current["k"] == "goal" else slow and self.race(room)
            elif not slow:
                continue
            elif game.current["k"] == "quvla":
                if t - game.sent > 0.9:
                    self.push(room)
                self.chase(room, dt * 3)
            elif game.current["k"] == "karvon" and self.convoy(room, dt * 3) or room.game is None:
                continue
            elif self.step_done(room):
                game.step += 1
                if game.step >= len(game.mission["steps"]):
                    self.win(room)
                else:
                    self.push(room)
                    self.say(room, {"t": "step"})
            elif t - game.sent > 0.9:
                self.push(room)

    # --- o'yinchidan kelgan xabarlar
    def handle(self, uid: int, name: str, msg: dict) -> None:
        kind, room = msg.get("t"), self.room_of(uid)
        if kind == "p":
            p = msg.get("p")
            if not (isinstance(p, list) and len(p) == 6 and all(type(v) in (int, float) and abs(v) < 1e6 for v in p)):
                return
            if p[1] < 150000:  # undan narida xonalar ichi: ko'chadagilarga ko'rinmaydi
                self.world.move(uid, p)
            else:
                self.world.leave(uid)
            if room:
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
                self.muted[(to_int(msg.get("id")), uid)] = time.monotonic() + 60
                self.note(to_int(msg.get("id")), f"{name} hozir o‘ynay olmaydi.")
        elif kind == "leave":
            self.leave(uid)
        elif kind == "away":  # menyuga yoki uyga kirdi
            self.world.leave(uid)
        elif kind == "start" and room and not room.game and isinstance(msg.get("k"), str) and msg["k"] in MISSIONS:
            if any(x not in self.clients for x in room.members):
                return self.note(uid, "Do‘sting aloqasi uzilgan, biroz kut.")
            self.begin(room, msg["k"])
            self.info(room)
        elif kind == "stop" and room and room.game:
            room.game = None
            self.say(room, {"t": "end", "ok": False, "why": "Missiya to‘xtatildi."})
            self.info(room)
        elif kind == "look":
            self.world.dress(uid)
            if room:
                profile = Player.objects.values_list("profile", flat=True).get(id=uid)
                room.members[uid].look = (profile or {}).get("wear", {})
                self.info(room)
        elif kind == "say" and type(msg.get("i")) is int and 0 <= msg["i"] < PHRASES:
            t = time.monotonic()
            if t - self.said.get(uid, -9) < 1:
                return
            self.said[uid] = t
            for other in {*(room.members if room else [uid]), *self.world.nearby(uid, 40)}:
                self.send(other, {"t": "say", "id": uid, "i": msg["i"]})

    def on_invite(self, uid, name, to, room) -> None:
        if to == uid or (room and to in room.members):
            return
        friend = to in Friendship.ids(uid)
        if not friend and self.world.distance(uid, to) > MEET:
            return self.note(uid, "Do‘sting bo‘lmasa, yoniga borib chaqir.")
        if to not in self.clients:
            return self.note(uid, "U hozir o‘yinda emas.")
        if room and len(room.members) >= MAX_TEAM:
            return self.note(uid, f"Jamoada ko‘pi bilan {MAX_TEAM} kishi bo‘ladi.")
        t = time.monotonic()
        if t - self.invites.get((uid, to), -1e9) < (5 if friend else 60) or t < self.muted.get((uid, to), 0):
            return self.note(uid, "Hozirgina chaqirding, javobini kut.")
        self.invites[(uid, to)] = t
        self.send(to, {"t": "invite", "id": uid, "name": name})
        self.note(uid, "Taklif yuborildi.")

    def on_accept(self, uid, host, room) -> None:
        at = self.invites.pop((host, uid), None)
        if at is None or time.monotonic() - at > INVITE_SECONDS:
            return self.note(uid, "Taklif eskirgan.")
        if host not in self.clients:
            return self.note(uid, "Chaqirgan odam o‘yindan chiqib ketgan.")
        target = self.room_of(host)
        if target:
            if target is room:
                return self.note(uid, "Allaqachon birgasizlar.")
            if target.game:
                return self.note(uid, "Ular missiyada. Tugagach yana so‘ra.")
            if len(target.members) >= MAX_TEAM:
                return self.note(uid, "Jamoa to‘lgan.")
        self.leave(uid)
        if not target:
            target = Room()
            self.rooms[target.id] = target
            self.join(target, host)
        self.join(target, uid)
        place = self.world.people.get(host)
        self.info(target, [host, *place.pos[:2]] if place and place.pos[4] < 0 else None)
        self.tell_friends(uid)
        self.tell_friends(host)

    def disconnected(self, client: Client) -> None:
        uid = client.uid
        if self.clients.get(uid) is not client:
            return
        del self.clients[uid]
        self.world.leave(uid)
        self.said.pop(uid, None)
        room = self.room_of(uid)
        if room:
            room.members[uid].gone = time.monotonic() + RECONNECT_SECONDS
        self.tell_friends(uid)
