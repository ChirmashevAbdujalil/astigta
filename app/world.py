"""Umumiy shahar: o'yindagi hamma o'yinchi bir-birini ko'radi.

Har kimga faqat yaqinidagi o'yinchilar joylashuvi tez-tez yuboriladi (w), xarita uchun hammaning
ro'yxati esa ikki soniyada bir marta (all). Ism, guruh va kiyim birinchi ko'rinishda bir marta ketadi (who).
"""
import json
import math
import time

from . import db

NEAR = 130.0  # shu masofadagi o'yinchi ko'rinadi, metr
MEET = 15.0  # notanish odamni birga o'ynashga faqat yonida turib chaqirsa bo'ladi
SHOWN = 24  # bir vaqtda ko'rinadigan eng yaqin o'yinchilar
LISTED = 300
SILENT = 12.0  # shuncha soniya xabar kelmasa, o'yinchi shahardan chiqadi
SLOTS = 4  # yuborish navbati: o'yinchilar 4 guruhga bo'linadi, har biriga soniyasiga 5 marta


class Person:
    def __init__(self, uid: int):
        user = db.one("SELECT name,grp,profile FROM users WHERE id=?", uid)
        self.uid, self.name, self.grp = uid, user["name"], user["grp"]
        self.look = json.loads(user["profile"])["wear"] if user["profile"] else {}
        self.pos, self.at, self.version = None, 0.0, time.monotonic()
        self.known, self.listed, self.empty = {}, 0.0, False

    def card(self) -> dict:
        return {"id": self.uid, "name": self.name, "grp": self.grp, "look": self.look}


class World:
    def __init__(self):
        self.people = {}

    def move(self, uid: int, pos: list) -> None:
        person = self.people.get(uid)
        if not person:
            person = self.people[uid] = Person(uid)
        person.pos, person.at = pos, time.monotonic()

    def leave(self, uid: int) -> None:
        self.people.pop(uid, None)

    def dress(self, uid: int) -> None:
        old = self.people.get(uid)
        if old:
            new = Person(uid)
            old.look, old.version = new.look, new.version

    def distance(self, a: int, b: int) -> float:
        p, q = self.people.get(a), self.people.get(b)
        return math.hypot(p.pos[0] - q.pos[0], p.pos[1] - q.pos[1]) if p and q else math.inf

    def nearby(self, uid: int, reach: float) -> list:
        return [other for other in self.people if other != uid and self.distance(uid, other) < reach]

    def tick(self, hub, count: int) -> None:
        t = time.monotonic()
        if count % 20 == 0:
            for uid in [u for u, p in self.people.items() if t - p.at > SILENT]:
                del self.people[uid]
        everyone = [(p.pos[0], p.pos[1], p) for p in self.people.values()]
        roster = None
        for uid, me in list(self.people.items()):
            if uid % SLOTS != count % SLOTS:
                continue
            room, (mx, mz) = hub.room_of(uid), me.pos[:2]
            mates = room.members if room else {uid}
            close = []
            for x, z, p in everyone:
                dx, dz = x - mx, z - mz
                if -NEAR < dx < NEAR and -NEAR < dz < NEAR and p.uid not in mates:
                    close.append((dx * dx + dz * dz, p.uid, p))
            close.sort()
            close = [p for _, _, p in close[:SHOWN]]
            new = [p for p in close if me.known.get(p.uid) != p.version]
            if new:
                me.known.update({p.uid: p.version for p in new})
                hub.send(uid, {"t": "who", "m": [p.card() for p in new]})
            if close or not me.empty:
                hub.send(uid, {"t": "w", "L": [[p.uid, *p.pos] for p in close]})
                me.empty = not close
            if t - me.listed > 2:
                me.listed = t
                if roster is None:
                    roster = [[p.uid, round(p.pos[0]), round(p.pos[1]), p.name, p.grp] for p in self.people.values()]
                rows = roster if len(roster) <= LISTED else sorted(
                    roster, key=lambda r: (r[1] - mx) ** 2 + (r[2] - mz) ** 2)[:LISTED]
                hub.send(uid, {"t": "all", "n": len(roster), "L": rows})
