"""Hamkorlik missiyalari. Yangi missiya qo'shish uchun shu ro'yxatga yozing.

Qadam turlari (k):
  all   — hamma q nuqtada birga turadi      split — har bir Q nuqtada bittadan odam turadi
  one   — w-o'yinchi q ga yuguradi (navbat) get   — P nuqtalardagi narsalar yig'iladi
  board — hamma bitta mashinaga o'tiradi    ride  — o'sha mashinada q ga boriladi
Koordinatalar: x — sharq, z — janub, metrda. Yangi kampus markazi x=430.
"""


def n(x, z):
    return [430 + x, z]


def _all(q, text):
    return {"k": "all", "q": q, "t": text}


MISSIONS = {
    "dars": {
        "name": "Birga darsga", "info": "Hamma belgida birga tursa, keyingisi ochiladi",
        "time": 90, "pay": 60000, "start": [2, 51.5],
        "steps": [
            _all([-24, 37], "Turar joy oldida uchrashinglar."),
            _all([19, 26], "Qizil zinapoyaga birga yetib boringlar."),
            _all([62, 19.5], "O‘quv binosi oldida to‘planinglar."),
            _all([12, -29], "Axborot-resurs markaziga ulguringlar!"),
        ],
    },
    "chiroq": {
        "name": "Ikki chiroq", "info": "Ikki joyda bir vaqtda turish kerak",
        "time": 150, "pay": 90000, "night": True, "start": n(0, 24),
        "steps": [
            *({"k": "split", "Q": Q, "t": "O‘z belgingda tur. Do‘sting ham o‘z joyiga yetsa, chiroq yonadi."}
              for Q in ([n(-48, 30.5), n(48, 30.5)], [n(-30, -34), n(0, -17)], [n(-80, -70), n(80, -70)])),
            _all(n(0, -61), "Bosh bino oldida uchrashinglar: mushak otiladi!"),
        ],
    },
    "estafeta": {
        "name": "Do‘stlar estafetasi", "info": "Navbat bilan yuguriladi",
        "time": 130, "pay": 80000, "start": n(0, 24),
        "steps": [
            {"k": "one", "w": i, "q": q, "t": "Sening navbating! Belgiga yugur.",
             "o": "yugurmoqda. Keyingi nuqtangga oldindan bor."}
            for i, q in enumerate([n(0, -17), n(-30, -34), n(0, -61), n(-48, 30.5),
                                   n(48, 30.5), n(0, -17), n(80, -70), n(0, -61)])
        ],
    },
    "hashar": {
        "name": "Do‘stlar hashari", "info": "12 ta ko‘chatni bo‘lishib yig‘inglar",
        "time": 100, "pay": 70000, "start": n(0, 24),
        "steps": [
            {"k": "get", "t": "Ko‘chatlarni bo‘lishib yig‘inglar!",
             "P": [n(0, 10), n(0, -5), n(0, -40), n(-28, -17), n(28, -17), n(-16, -64), n(16, -64),
                   n(-46, 32), n(46, 32), n(80, -34), n(-82, -34), n(-30, -34)]},
            _all(n(0, -17), "Gulzorda to‘planinglar: ekamiz!"),
        ],
    },
    "damas": {
        "name": "Damasda birga", "info": "Biri haydaydi, boshqasi yo‘lovchi",
        "time": 180, "pay": 100000, "start": [-16, 52], "car": [-21, 55.6],
        "steps": [
            {"k": "board", "q": [-21, 55.6],
             "t": "Hamma bitta Damasga o‘tirsin: biri rulga, boshqalar yoniga."},
            {"k": "ride", "q": n(0, -58), "t": "Yangi kampus bosh binosiga birga yetib boringlar!"},
        ],
    },
}
