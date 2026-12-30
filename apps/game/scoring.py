"""Ochkolar, reyting va yutuqlar.

Natijalar o'yinchining brauzeridan keladi, shuning uchun har bir tur uchun 24 soatlik chegara bor:
kimdir so'rovni soxtalashtirsa ham, reytingda cheksiz ochko yig'a olmaydi. Jamoa missiyalarini serverning o'zi hisoblaydi.
"""
import datetime
import re
import time
from collections import Counter, defaultdict

from django.db.models import Max, Sum
from django.utils import timezone

from apps.accounts.models import Hokim, Player, Region
from apps.social.models import Friendship

from .models import Award, Result

# static/game.js dagi missiya nomlari (g) bilan bir xil bo'lishi shart: tests/test_server.py tekshiradi
SOLO = {
    "Darsga ulgur", "Damasda taksi", "Yangi yil sovg‘alari", "Yangi kampusga yo‘l", "Kampus fotografi",
    "Stadionda bir aylana", "Fakultetlar futboli", "Halqa poygasi", "Issiq osh", "Ochilish kechasi",
    "Yo‘qolgan guvohnomalar", "Tungi qorovul", "Shahar kuryeri",
}
# static/ishlar.js dagi kasb va mahalla ishlari (n) bilan bir xil
JOBS = {
    "Shahar bilan tanishuv", "Mahalla hashari", "Qo‘shni buviga yordam", "Adashgan bolakay", "To‘yga tayyorgarlik",
    "Navro‘z sumalagi", "Mehmon kutish", "Tez yordam", "O‘t o‘chiruvchi", "YPX inspektori", "Elektrik", "Santexnik",
    "Shahar tozalovchisi", "Bog‘bon", "Avtobus haydovchisi", "Pochtachi", "Yuk mashinasi", "Haydovchilik imtihoni",
    "Qishloqqa kitob", "Novvoy", "To‘y oshpazi", "Bozorchi", "Sartarosh", "Quruvchi", "Duradgor", "Atlas tikuvchi",
    "Avtousta", "Dorixonachi", "Kulol", "Paxta terimi", "Cho‘pon", "Bog‘ hosili", "Asalarichi", "Mirob",
    "Maktab o‘qituvchisi", "Oilaviy shifokor", "Muxbir", "Sayyohga gid", "Dasturchi", "Tonggi yugurish",
    "Shahar rallisi", "Mahalla zakovati", "Hokim yordamchisi", "Mahalla murojaati", "Tashabbusli byudjet",
    # viloyat kasblari (static/kasblar.js)
    "Avtozavod konveyeri", "Sinovchi haydovchi", "Trikotaj to‘quvchi", "Pillachi", "Ip yigiruvchi",
    "G‘isht pishiruvchi", "Neftchi", "GES muhandisi", "Payvandchi", "Paxta tozalovchi", "Mebelchi",
    "Shahrixon pichoqchisi", "Do‘ppido‘z", "Tandirchi", "Etikdo‘z", "Beshikchi", "Misgar", "Zargar",
    "Ganchkor va naqqosh", "Telefon ustasi", "Qandolatchi", "Choyxonachi", "To‘y fotografi", "Sozanda", "Gulchi",
    "Do‘kon kassiri", "Issiqxona bog‘boni", "Hovuz baliqchisi", "Uzumchi sohibkor", "Chorvador", "Veterinar",
    "Traktorchi", "G‘allakor", "Parrandaboqar", "O‘rmonchi", "Temiryo‘lchi", "Gaz ustasi", "Internet montajchisi",
    "Yo‘l ustasi", "Nasos stansiyasi operatori", "Bojxonachi", "Kanal qutqaruvchisi", "Shaharlararo kirakash",
    "Ovqat kuryeri", "Avtomoyka", "Sanatoriy hamshirasi", "Bog‘cha tarbiyachisi", "Notarius", "Bank maslahatchisi",
    "Arxeolog", "Stomatolog", "Tikuvchilik dizayneri", "Kurash polvoni",
    # bino ichidagi iltimoslar (static/uyish.js)
    "Oilaga osh damlash", "Uyni saranjomlash", "Qo‘shniga issiq non", "Yo‘qolgan kalit", "Uy vazifasiga yordam",
    "Tomchilayotgan jo‘mrak", "Uchib qolgan chiroq", "Televizor sozlash", "Dasturxon tuzash",
    "Buviga telefon o‘rgatish", "Bemorga dori", "Muzlatgich tekshiruvi", "Kir yuvish kuni", "Uyni qishga tayyorlash",
    "Uyga bozorlik", "Uydagi tug‘ilgan kun", "Xona ta’miri", "Kommunal hisob", "Zilzila mashqi",
    "Qo‘shnilarni yarashtirish", "Uy oldini obod qilish", "Mebel yig‘ish", "Podyezd oqsoqoli", "Buvining patiri",
    "Buvining sandig‘i", "Do‘konda yuk qabuli", "Dorixona tartibi", "Sartarosh shogirdi", "Choyxonada askiya",
    "Do‘kon ro‘yxati", "Vitrina bezash", "Texnika sinovi", "Tongi non navbati", "Kitob tavsiya qilish",
    "Mebel saloni maslahatchisi", "Zargarlik nazorati", "Gilam naqshi", "Go‘sht do‘koni ko‘rigi",
    "Gullarni qutqarish", "Idora yordamchisi", "Bankda navbatchi yordamchi", "Shifoxonada ko‘ngilli",
    "Bir kunlik o‘qituvchi", "Kutubxona fondi", "Vokzal ko‘ngillisi", "Sexda bir smena", "Maktab formasi buyurtmasi",
    "Masjid hashari", "Zalda bolalar mashg‘uloti",
    # yo‘l patrul xizmati (static/ypx.js)
    "YPX patruli", "Tezlik nazorati", "Quvish", "Yo‘l hodisasi", "Kuzatib borish", "Maktab oldi", "Qidiruvdagi mashina",
    # yoqilg‘i shaxobchalari va navbat (static/quyish.js)
    "Metan navbati", "Navbat oqsoqoli", "Metan operatori", "Benzin quyuvchi", "Propan gaz ustasi", "«Metan keldi!»",
    "Yo‘lda qolgan mashina", "Tez yordamga yo‘l bering", "Kuyov mashinasi navbatda", "Bosim tushib ketdi",
    # ishxonalar (static/ishxona.js)
    "Birinchi reys haydovchisi", "Avtobus chilangari", "Reanimobil haydovchisi", "Qon va dori yetkazuvchi",
    "Yong‘in-qutqaruvchi", "Suv bosgan ko‘cha qutqaruvi", "Tungi axlat marshruti", "Ko‘chalarga suv sepish",
    "Evakuator chaqiruvi", "Yo‘ldagi usta", "Elektr taksi haydovchisi", "Mehmon delegatsiyasi haydovchisi",
    "Fermalardan sut yig‘uvchi", "Sut mahsulotlari tarqatuvchi", "Liniya elektromontyori",
    "Ko‘cha chiroqlari ustasi", "Yangi Tracker sinovi", "Yangi mashinani xaridorga yetkazish",
    "Issiqxona hosili jo‘natuvchisi", "Tirik baliq tashuvchi", "Yer haydovchi traktorchi",
    "Paxta terish mashinasi mexanizatori", "Sovutgichli furgon haydovchisi", "Yuklagich operatori",
    "Paxta qabul punkti laboranti", "Paxta tolasi yetkazuvchi", "Loy tashuvchi samosvalchi",
    "Qurilishga g‘isht yetkazuvchi", "Yoqilg‘i tashuvchi", "Gaz avariya brigadasi", "Tranzit yuk haydovchisi",
    "Jo‘natmalar saralovchisi", "Tonggi non yetkazuvchi", "Un ombori ta’minotchisi", "Karyer samosvalchisi",
    "Marmar tosh ustasi", "Beton mikser haydovchisi", "Qurilish prorabi yordamchisi", "Fabrika ta’minotchisi",
    "Xodimlar avtobusi haydovchisi", "Mebel yetkazib yig‘uvchi", "Hunarmandlar ko‘rgazmasi",
    "Dashtga suv tashuvchi", "Pichan g‘amlovchi", "Dam oluvchilar transferi", "Sayohat gidi",
    # bosh hikoya (static/hikoya.js)
    "1-qism. Shaharga birinchi qadam", "2-qism. Bozordagi birinchi pul", "3-qism. Ijara xona", "4-qism. Do‘stning siri",
    "5-qism. Yaltiroq taklif", "6-qism. Izidan", "7-qism. Ehtiyot qismlar rastasi", "8-qism. Tungi ombor",
    "9-qism. Katta yo‘lda quvish", "10-qism. Yuzma-yuz", "11-qism. Rost gap", "12-qism. Andijonlik",
    # tungi poyga ligasi (static/liga.js, hududlar static/yangi.js da)
    "Tungi poyga: Andijon shahri", "Tungi poyga: Andijon tumani", "Tungi poyga: Asaka", "Tungi poyga: Baliqchi",
    "Tungi poyga: Bo‘ston", "Tungi poyga: Buloqboshi", "Tungi poyga: Izboskan", "Tungi poyga: Jalaquduq",
    "Tungi poyga: Xo‘jaobod", "Tungi poyga: Qo‘rg‘ontepa", "Tungi poyga: Marhamat", "Tungi poyga: Oltinko‘l",
    "Tungi poyga: Paxtaobod", "Tungi poyga: Shahrixon", "Tungi poyga: Ulug‘nor", "Tungi poyga: Xonobod",
    "Viloyat chempionati",
    # izquvar, biznes, xazina, ot (static/izquvar.js, biznes.js, xazina.js, otbozi.js)
    "Yo‘qolgan Cobalt", "Qalbaki pullar", "Yo‘qolgan zebigardon", "Ko‘rgazmadagi qo‘lyozma", "To‘yona konverti",
    "Yo‘qolgan arg‘umoq", "O‘z choyxonang", "O‘z avtomoykang", "O‘z novvoyxonang", "Bobur xazinasi",
    "Xazinaning oxirgi siri", "Ot minish darsi", "Otda chopar", "Ot poygasi", "Ko‘pkari",
    # Kibr ko'cha 24/7 (static/kibr.js)
    "Tungi ofitsiant", "Yarim tundagi buyurtma", "Taom blogeri", "Chiroqlar o‘chdi", "Hisobni to‘lamagan mijoz",
    "Tungi kross", "Jiringlayotgan telefon", "Tungi taom festivali",
}
# static/hokim.js: faqat hokim etib tayinlangan o'yinchiga ochko beradi
HOKIM = {
    "Fuqarolar qabuli", "Yo‘l ta’miri nazorati", "Qishloqqa toza suv", "Maktab ko‘rigi", "Yashil makon", "Kuchli shamol",
    "Hudud byudjeti", "Tadbirkorlar uchrashuvi", "Sayyor qabul", "Navro‘z sayli", "Hokimlar kengashi",
}
MISSIONS = SOLO | JOBS
STORY = {name for name in JOBS if re.match(r"\d+-qism\.", name)}
LEAGUE = {name for name in JOBS if name.startswith("Tungi poyga: ")}
CASES = {"Yo‘qolgan Cobalt", "Qalbaki pullar", "Yo‘qolgan zebigardon", "Ko‘rgazmadagi qo‘lyozma", "To‘yona konverti",
         "Yo‘qolgan arg‘umoq"}
DAILY = {"day": 10, "week": 2, "exam": 2, "coop": 10}  # 24 soatda ko'pi bilan nechta natija ochko beradi


def number(value, low=0, high=100) -> int:
    if type(value) not in (int, float):
        return 0
    return int(max(low, min(high, value)))


def points(uid: int, kind: str, data: dict, t, coop: bool = False) -> int:
    """Yangi natija uchun ochko."""
    mine = Result.objects.filter(player=uid, kind=kind, coop=coop, pts__gt=0)
    if kind == "mission" and not coop:
        name = data.get("name")
        if not isinstance(name, str) or mine.filter(name=name).exists():
            return 0
        return 20 if name in MISSIONS or name in HOKIM and Hokim.objects.filter(player=uid).exists() else 0
    used = mine.filter(at__gt=t - datetime.timedelta(days=1)).count()
    if used >= DAILY.get("coop" if coop else kind, 0):
        return 0
    if coop:
        return 20 if data.get("win") else 15
    return {"day": 10, "week": number(data.get("score")), "exam": number(data.get("score")) // 2}.get(kind, 0)


def record(uid: int, cid: str, kind: str, data: dict, coop: bool = False) -> None:
    if Result.objects.filter(player=uid, cid=cid).exists():
        return
    t, name = timezone.now(), data.get("name")
    Result.objects.create(player_id=uid, cid=cid, at=t, kind=kind, coop=coop, data=data,
                          name=name[:80] if kind == "mission" and isinstance(name, str) else "",
                          pts=points(uid, kind, data, t, coop))


# ---------------------------------------------------------------- reyting
_cache = {}


def week_start():
    """Shu haftaning dushanbasi, Toshkent vaqti bilan."""
    today = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
    return today - datetime.timedelta(days=today.weekday())


def _teams(players, field):
    """Jamoa ochkosi: eng yaxshi 10 a'zosining yig'indisi. Jamoa nomi har xil yozilgan bo'lsa ham birlashtiriladi."""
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
    found = Result.objects.filter(player__is_staff=False, player__is_active=True, pts__gt=0)
    if period == "week":
        found = found.filter(at__gte=week_start())
    labels = dict(Region.choices)
    players = [{"id": r["player"], "name": r["player__name"], "team": r["player__team"],
                "region": labels.get(r["player__region"], ""), "p": r["p"]}
               for r in found.order_by().values("player", "player__name", "player__team", "player__region")
               .annotate(p=Sum("pts"), last=Max("at")).order_by("-p", "last")]
    data = {"players": players, "teams": _teams(players, "team"), "regions": _teams(players, "region")}
    _cache[period] = (time.monotonic(), data)
    return data


def rating(uid: int, period: str) -> dict:
    data = board(period)
    mine = next(({"rank": i, "p": p["p"]} for i, p in enumerate(data["players"], 1) if p["id"] == uid), None)
    return {"players": [{k: p[k] for k in ("id", "name", "team", "p")} for p in data["players"][:50]], "me": mine,
            "teams": data["teams"], "regions": data["regions"]}


RECORDS = {"dr": 100_000, "tr": 200, "qv": 3600}  # drift ochkosi, sakrash (metr), YPXdan qochish (soniya); ko'pi bilan


def records() -> dict:
    """Erkin sayr rekordlari: har biridan eng yaxshi 10 o'yinchi. Qiymat profildagi `esda` dan olinadi."""
    cached = _cache.get("records")
    if cached and time.monotonic() - cached[0] < 60:
        return cached[1]
    table = {k: [] for k in RECORDS}
    for name, profile in (Player.objects.filter(is_staff=False, is_active=True, profile__has_key="esda")
                          .values_list("name", "profile").iterator()):
        for key, limit in RECORDS.items():
            value = profile["esda"].get(key, 0)
            if 0 < value <= limit:
                table[key].append({"name": name, "v": value})
    data = {k: sorted(v, key=lambda r: (-r["v"], r["name"]))[:10] for k, v in table.items()}
    _cache["records"] = (time.monotonic(), data)
    return data


# ---------------------------------------------------------------- yutuqlar: id, belgi, nom, izoh, o'lchov, maqsad
AWARDS = [
    ("m1", "🎒", "Birinchi qadam", "Birinchi missiyani bajar", "missions", 1),
    ("m5", "🗺️", "Shahar bilimdoni", "5 ta har xil missiyani bajar", "missions", 5),
    ("j5", "🧰", "Qo‘li gul", "5 ta har xil kasb yoki mahalla ishini bajar", "jobs", 5),
    ("j20", "🏅", "Yurt tayanchi", "20 ta har xil ishni bajar", "jobs", 20),
    ("mall", "🏆", "Hammasini uddaladi", "Barcha yakka missiyalarni bajar", "missions", len(MISSIONS)),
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
    ("hk", "🏛️", "El ishonchi", "Hokim sifatida 5 ta ishni bajar", "hokim", 5),
    ("hik", "📖", "Andijonlik", "Bosh hikoyaning 12 qismini tugat", "story", 12),
    ("lig", "🏁", "Viloyat aylanasi", "16 hududning hammasida tungi poygaga chiq", "league", 16),
    ("izq", "🔎", "O‘tkir ko‘z", "Izquvarning 6 ta ishini yop", "cases", 6),
    ("xaz", "💰", "Bobur merosxo‘ri", "Bobur xazinasining oxirgi sirini top", "treasure", 1),
    ("ot", "🐎", "Chavandoz", "Ot poygasi va ko‘pkarida qatnash", "horse", 2),
    ("shop", "🧢", "Didli odam", "Do‘kondan 5 ta narsa ol", "items", 5),
]


def metrics(uid: int) -> dict:
    m = dict.fromkeys(("missions", "days", "weeks", "best", "attendance", "types", "exams", "exam", "friends", "coop",
                       "items", "jobs", "hokim", "story", "league", "cases", "treasure", "horse"), 0)
    types, solo, ruled = set(), set(), set()
    for kind, coop, d, pts in Result.objects.filter(player=uid).order_by().values_list("kind", "coop", "data", "pts"):
        if kind == "day":
            m["days"] += 1
        elif kind == "week":
            m["weeks"] += 1
            m["best"] = max(m["best"], number(d.get("score")))
            m["attendance"] = max(m["attendance"], number(d.get("davomat")))
            if d.get("type") in ("dorm", "home"):
                types.add(d["type"])
        elif kind == "exam":
            m["exams"] += d.get("ok") is True
            m["exam"] = max(m["exam"], number(d.get("score")))
        elif coop:
            m["coop"] += 1
        elif isinstance(d.get("name"), str) and d["name"] in MISSIONS:
            solo.add(d["name"])
        elif isinstance(d.get("name"), str) and d["name"] in HOKIM and pts:
            ruled.add(d["name"])
    m["types"], m["missions"], m["jobs"], m["hokim"] = len(types), len(solo), len(solo & JOBS), len(ruled)
    m["story"], m["league"], m["cases"] = len(solo & STORY), len(solo & LEAGUE), len(solo & CASES)
    m["treasure"], m["horse"] = len(solo & {"Xazinaning oxirgi siri"}), len(solo & {"Ot poygasi", "Ko‘pkari"})
    m["friends"] = len(Friendship.ids(uid))
    m["items"] = len((Player.objects.values_list("profile", flat=True).get(id=uid) or {}).get("own", []))
    return m


def new_awards(uid: int) -> list:
    """Endigina qo'lga kiritilgan yutuqlarni belgilab, nomlarini qaytaradi."""
    have, m, fresh = set(Award.objects.filter(player=uid).values_list("code", flat=True)), None, []
    if len(have) == len(AWARDS):
        return fresh
    m = metrics(uid)
    for aid, icon, name, _info, metric, goal in AWARDS:
        if aid not in have and m[metric] >= goal:
            if Award.objects.get_or_create(player_id=uid, code=aid)[1]:
                fresh.append(f"{icon} {name}")
    return fresh


def awards(uid: int) -> list:
    have, m = dict(Award.objects.filter(player=uid).values_list("code", "at")), metrics(uid)
    return [{"icon": icon, "name": name, "info": info, "goal": goal, "now": min(goal, m[metric]), "at": have.get(aid)}
            for aid, icon, name, info, metric, goal in AWARDS
            if metric != "hokim" or m[metric] or aid in have or Hokim.objects.filter(player=uid).exists()]


# ---------------------------------------------------------------- qahramon profili (hamyon, kiyimlar)
def clean_profile(d: dict):
    ident = re.compile(r"[a-z0-9_]{1,20}")
    own, wear = d.get("own"), d.get("wear")
    if type(d.get("money")) not in (int, float) or not isinstance(own, list) or not isinstance(wear, dict):
        return None
    own = sorted({x for x in own[:200] if isinstance(x, str) and ident.fullmatch(x)})[:100]
    done = d.get("done") if isinstance(d.get("done"), list) else []
    done = sorted({x for x in done[:500] if isinstance(x, str) and ident.fullmatch(x)})[:300]
    wear = {k: v for k, v in list(wear.items())[:16]
            if ident.fullmatch(k) and isinstance(v, str) and ident.fullmatch(v)}
    profile = {"money": number(d["money"], 0, 10 ** 9), "own": own, "wear": wear, "done": done}
    ish = d.get("ish")  # ishxonalarda ishlangan smenalar soni: {"sut": 4}
    if isinstance(ish, dict) and ish:
        ish = {k: number(v, 0, 9999) for k, v in list(ish.items())[:60]
               if ident.fullmatch(k) and type(v) in (int, float)}
        profile["ish"] = ish
    esda = d.get("esda")  # hikoya, liga, biznes va xazinaning holati: {"hk": 5, "lg": 7}
    if isinstance(esda, dict) and esda:
        profile["esda"] = {k: number(v, 0, 10 ** 9) for k, v in list(esda.items())[:150]
                           if ident.fullmatch(k) and type(v) in (int, float)}
    bak = d.get("bak")  # mashina baki: {"k": yoqilg'i turi, "v": foiz}
    if (isinstance(bak, dict) and bak.get("k") in ("metan", "gaz", "b92", "b95", "tok")
            and type(bak.get("v")) in (int, float) and 0 <= bak["v"] <= 100):
        profile["bak"] = {"k": bak["k"], "v": round(bak["v"], 1)}
    got = number(d.get("got"), 0, 10 ** 15)  # admin bergan puldan olgani, izohi Player.grant da
    return {**profile, "got": got} if got else profile
