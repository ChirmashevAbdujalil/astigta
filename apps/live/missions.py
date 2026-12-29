"""Hamkorlik missiyalari. Yangi missiya qo'shish uchun shu ro'yxatga yozing.

Qadam turlari (k):
  all   — hamma q nuqtada birga turadi      split — har bir Q nuqtada bittadan odam turadi
  one   — w-o'yinchi q ga yuguradi (navbat) get   — P nuqtalardagi narsalar yig'iladi
  goal  — futbol, ikki jamoa                 race  — har kim o'z mashinasida, R nuqtalar bo'ylab
  board — hamma bitta mashinaga o'tiradi    ride  — o'sha mashinada q ga boriladi
Koordinatalar: x — sharq, z — janub, metrda. Yangi kampus markazi x=430.
"""


def n(x, z):
    return [430 + x, z]


def _all(q, text):
    return {"k": "all", "q": q, "t": text}


RING = [n(60, 33), n(129, 30), n(129, -90), n(129, -214), n(0, -218), n(-129, -214), n(-129, -90), n(-129, 30),
        n(-12, 33)]

MISSIONS = {
    "futbol": {
        "name": "Do‘stlar futboli", "info": "Ikki jamoa, 3 ta golgacha. 1 ga 1 yoki 2 ga 2",
        "time": 180, "pay": 90000, "consolation": 40000, "start": n(0, -186),
        # maydonda o'yinchilar o'z yarmida boshlaydi: juft raqamlilar g'arbda
        "places": [n(-8, -188), n(8, -184), n(-14, -182), n(14, -190)],
        "steps": [{"k": "goal", "t": ""}],
    },
    "poyga": {
        "name": "Do‘stlar poygasi", "info": "Har kim o‘z mashinasida, kampus halqasi bo‘ylab",
        "time": 140, "pay": 120000, "consolation": 40000, "start": n(-14, 30),
        # [mashina raqami (game.js dagi cars), x, z, burilish]
        "cars": [[0, *n(-14, 30.8), 1.5708], [8, *n(-14, 35), 1.5708], [11, *n(-21, 30.8), 1.5708], [12, *n(-21, 35), 1.5708]],
        "steps": [{"k": "race", "R": RING, "t": ""}],
    },
    "toy": {
        "name": "Mahallada to‘y", "info": "Mahalla ko‘chasida stol va gullarni bo‘lishib yig‘inglar",
        "time": 120, "pay": 80000, "start": [-20, 74],
        "steps": [
            _all([-40, 73], "Choyxona oldida to‘planinglar: ish taqsimlaymiz."),
            {"k": "get", "t": "To‘y buyumlarini bo‘lishib yig‘inglar!",
             "P": [[-84, 77], [-70, 74], [-52, 73], [-30, 74], [-8, 74], [8, 77], [24, 77], [40, 77]]},
            {"k": "split", "Q": [[-70, 74], [24, 77]], "t": "Bittang karnay yoniga, bittang nonga: bir vaqtda turinglar."},
            _all([-40, 73], "Kelin-kuyovni birga kutib olinglar!"),
        ],
    },
    "posbon": {
        "name": "Mahalla posbonlari", "info": "Tunda ko‘chaning ikki boshini bir vaqtda qo‘riqlash",
        "time": 150, "pay": 90000, "night": True, "start": [-5, 74],
        "steps": [
            _all([-5, 74], "Navbatni qabul qilinglar."),
            *({"k": "split", "Q": Q, "t": "Har kim o‘z postida tursin. Ikkovlon yetganda keyingisi ochiladi."}
              for Q in ([[-84, 77], [40, 77]], [[-52, 73], [8, 77]], [[-70, 74], [24, 77]])),
            _all([-40, 73], "Choyxonada uchrashinglar: tun tinch o‘tdi!"),
        ],
    },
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
    "karvon": {
        "name": "Kelin karvoni", "info": "Hamma o‘z mashinasida, kelinni to‘yxonagacha karvonni uzmay olib borish",
        "time": 420, "pay": 180000, "start": [351, 65.5],
        "cars": [[0, 351, 65.5, 1.5708], [7, 342, 65.5, 1.5708], [8, 333, 65.5, 1.5708], [11, 324, 65.5, 1.5708]],
        "steps": [{"k": "karvon", "q": q, "t": t} for q, t in (
            ([741, 61.6], "Bobur shoh ko‘chasidan sharqqa yuringlar."),
            ([1188.8, 54.6], "Signal chalib, sekin yuringlar."),
            ([1591.8, 54.2], "To‘g‘riga, vokzal tomonga."),
            ([2073.4, 123], "Shahar markazidan o‘tyapsizlar: bir-biringizni ko‘zdan qochirmang!"),
            ([2336.8, -140], "Chapga burilinglar."),
            ([2586, -529.8], "Oz qoldi!"),
            ([2469, -1076], "To‘yxona oldiga birga kiringlar!"),
        )],
    },
    "quvla": {
        "name": "Quvla-top", "info": "Bittasi qochadi, qolganlar mashinada qidiradi. Qochuvchi tasodifiy",
        "time": 150, "pay": 110000, "consolation": 40000, "start": n(-14, 30),
        # birinchi mashina — qochuvchiniki
        "cars": [[11, *n(20, 30.8), 1.5708], [0, *n(-21, 30.8), 1.5708], [8, *n(-28, 30.8), 1.5708], [12, *n(-35, 30.8), 1.5708]],
        "steps": [{"k": "quvla", "t": ""}],
    },
    "qochoq": {
        "name": "YPX va qochoq", "info": "Bittangiz qochasiz, qolganlar YPX ekipaji. Uch daqiqa ichida ushlanglar",
        "time": 180, "pay": 130000, "consolation": 45000, "start": (-262, 58), "ypx": True,
        # YPX bo'limi oldidagi ko'cha: qochoq oldinda, uchta patrul orqada (game.js dagi 7, 15, 16-mashinalar)
        "cars": [[11, -306, 58.1, -1.56], [7, -262, 57.7, -1.56], [15, -254, 57.6, -1.56], [16, -246, 57.5, -1.56]],
        "steps": [{"k": "quvla", "t": ""}],
    },
}
