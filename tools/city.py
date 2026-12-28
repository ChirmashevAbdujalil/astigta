"""Andijon viloyatini (static/city/) OpenStreetMap ma'lumotidan yasaydi. O'yinni ishga tushirish uchun kerak emas.

Manba: Overture Maps (https://overturemaps.org) ochiq bazasi. Yo'llar, joylar, suv, chegaralar: OpenStreetMap.
Binolar: OpenStreetMap, u yerda chizilmagan qishloq uylari esa Microsoft ML Buildings (sun'iy yo'ldosh suratidan).
Chizilmagan ko'chalar: Microsoft RoadDetections (yo'ldosh suratidan aniqlangan, nomi yo'q).
Ikkalasida ham yo'q uylarning o'rnini Sentinel-2 suratidan tools/uylar.py topadi.
Tom va yer ranglari: Copernicus Sentinel-2 (2026-yil yozi), sentinel-cogs ochiq arxividan.
Litsenziya: OSM va Microsoft ODbL, xaritada "© OpenStreetMap" yozuvi turishi shart.

Ishlatish:
  pip install numpy pillow shapely pyarrow rasterio
  python tools/city.py yukla RAW          # xom ma'lumotni RAW papkasiga oladi (bir marta, ~200 MB)
  python tools/city.py yollar RAW         # OSM'ga chizilmagan ko'chalar (Microsoft RoadDetections)
  python tools/city.py surat RAW          # Sentinel-2 suratlari (10 m), RAW/s2.npy ga yig'iladi
  python tools/uylar.py surat RAW && python tools/uylar.py orgat RAW   # chizilmagan uylarning o'rni
  python tools/city.py yasa RAW static/city
  python tools/city.py rang RAW static/city   # tom va yer ranglari, ko'chaga qaragan tomon ("yasa"dan keyin har safar)

Natija:
  yollar.bin    butun viloyat ko'chalari grafigi (bir marta yuklanadi)
  viloyat.json  nomlar, joylar, chegara, bo'laklar ro'yxati
  b/N.bin       2,5 km li bo'lak: binolar, daraxtlar, suv, yer rangi (o'yinchi yaqinlashganda yuklanadi)
  x/N.webp      viloyat xaritasi rasmi, xarita.webp — shahar xaritasi

O'yin koordinatasi: markaz — institutning eski bosh binosi. Hudud Bobur shoh ko'chasi o'yindagi yo'l
bilan ustma-ust tushishi uchun buriladi, shuning uchun o'yindagi shimol haqiqiy shimol-sharqqa to'g'ri keladi.
"""
import json
import math
import multiprocessing as mp
import os
import re
import sys
import zlib

import numpy as np
import shapely
from shapely import STRtree

LAT, LON = 40.773954, 72.337124
BOX = (71.49, 40.40, 73.22, 41.07)  # viloyat atrofi: uzunlik va kenglik
HALF_MAP, CHUNK, TOWN = 60000, 2500, 5000  # xarita yarmi, bo'lak tomoni, shahar radiusi (metr)
TURN, SHIFT = math.radians(47.2), -8.0
KX, KY = 111320 * math.cos(math.radians(LAT)), 111050
# Overture eski nashrlarni o'chirib turadi: yuklanmasa, docs.overturemaps.org dan oxirgi nashr sanasini qo'ying
RELEASE = "overturemaps-us-west-2/release/2026-12-16.0/"
MS_ROADS = "https://usaminedroads.z19.web.core.windows.net/drops/2025.04.28/Central_Asia.zip"
KINDS = {"building": "buildings", "segment": "transportation", "water": "base", "land": "base",
         "land_use": "base", "infrastructure": "base", "division": "divisions", "division_area": "divisions"}
STRIP = (-215, 42, 585, 81)
# O'yinda qo'lda yasalgan joylar: bu yerdan OSM binolari va yo'llari olib tashlanadi
ZONES = shapely.union_all([shapely.box(-135, -75, 135, 104), shapely.box(284, -232, 577, 50), shapely.box(*STRIP)])
ROADS = ["footway", "service", "living_street", "residential", "unclassified", "tertiary", "secondary", "primary", "trunk"]
SAME = {"path": "footway", "pedestrian": "footway", "cycleway": "footway", "steps": "footway", "track": "service", "motorway": "trunk"}
RAIL, CANAL, RIVER, LINK = 9, 10, 11, 12  # LINK: ko'rinmaydigan bog'lovchi (o'yindagi institut ko'chasi)
HALF = [1.1, 1.9, 2.3, 2.8, 3.4, 4.6, 6, 7, 6.5, 1.6, 1.8, 9, 7]  # yo'l enining yarmi, metr
ONE_WAY = {5: 3.6, 6: 4.4, 7: 4.6, 8: 5}
HOUSE, FLATS, PUBLIC, FACTORY, SHOP, MOSQUE, CANOPY = range(7)


def fetch(raw):
    import urllib.parse

    import pyarrow.compute as pc
    import pyarrow.dataset as ds
    import pyarrow.fs as fs
    import pyarrow.parquet as pq
    opts = {"anonymous": True, "region": "us-west-2"}
    if os.environ.get("HTTPS_PROXY"):
        u = urllib.parse.urlparse(os.environ["HTTPS_PROXY"])
        opts["proxy_options"] = {k: v for k, v in dict(scheme=u.scheme, host=u.hostname, port=u.port, username=u.username, password=u.password).items() if v}
    if os.environ.get("SSL_CERT_FILE"):
        opts["tls_ca_file_path"] = os.environ["SSL_CERT_FILE"]
    s3 = fs.S3FileSystem(**opts)
    os.makedirs(raw, exist_ok=True)
    for kind, theme in KINDS.items():
        d = ds.dataset(f"{RELEASE}theme={theme}/type={kind}/", filesystem=s3, format="parquet")
        box = (pc.field("bbox", "xmin") < BOX[2]) & (pc.field("bbox", "xmax") > BOX[0]) & \
              (pc.field("bbox", "ymin") < BOX[3]) & (pc.field("bbox", "ymax") > BOX[1])
        table = d.to_table(filter=box)
        pq.write_table(table, f"{raw}/{kind}.parquet")
        print(kind, table.num_rows)


def fetch_roads(raw):
    """Microsoft RoadDetections: Markaziy Osiyo fayli (300 MB) oqimda o'qiladi, viloyat atrofidagi yo'llar RAW/yollar_ms.parquet ga yoziladi."""
    import io
    import urllib.request
    import zipfile

    import pyarrow as pa
    import pyarrow.parquet as pq
    with urllib.request.urlopen(MS_ROADS) as f, zipfile.ZipFile(io.BytesIO(f.read())) as z, z.open(z.namelist()[0]) as t:
        out = []
        for row in t:
            if row[:3] not in (b"UZB", b"KGZ"):
                continue
            c = json.loads(row.split(b"\t", 1)[1])["geometry"]["coordinates"]
            if BOX[0] < c[0][0] < BOX[2] and BOX[1] < c[0][1] < BOX[3] and len(c) > 1:
                out.append(shapely.to_wkb(shapely.LineString(c)))
    pq.write_table(pa.table({"geometry": out}), f"{raw}/yollar_ms.parquet")
    print("aniqlangan yo'llar", len(out))


def to_game(a):
    x, y = (a[:, 0] - LON) * KX, (a[:, 1] - LAT) * KY
    c, s = math.cos(TURN), math.sin(TURN)
    return np.stack([x * c - y * s, -(x * s + y * c) + SHIFT], 1)


def load(raw, kind, cols, area=None, ok=("OpenStreetMap",)):
    import pyarrow.parquet as pq
    table = pq.read_table(f"{raw}/{kind}.parquet", columns=["geometry", "sources", *cols])
    geo = shapely.transform(shapely.from_wkb(table["geometry"].to_numpy(zero_copy_only=False)), to_game)
    keep = np.array([bool(q) and q[0]["dataset"] in ok for q in table["sources"].to_pylist()])
    if area is not None:
        shapely.prepare(area)
        keep &= shapely.intersects(area, geo)
    return table.filter(keep).to_pylist(), geo[keep]


def region(raw):
    """Viloyat chegarasi: 16 ta tuman va shaharning OSM'dagi chegaralari birlashmasi."""
    rows, geo = load(raw, "division_area", ["subtype", "class", "names"], ok=("OpenStreetMap", "Esri Community Maps"))
    whole = next(g for r, g in zip(rows, geo) if r["subtype"] == "region" and r["class"] == "land" and r["names"]["primary"] == "Andijon Viloyati")
    parts = [(re.sub(r"(?<=\w)['’`ʻʼ]", "‘", r["names"]["primary"]), g) for r, g in zip(rows, geo)
             if r["subtype"] == "county" and r["class"] == "land" and whole.contains(g.representative_point())]
    return parts, shapely.union_all([g for _, g in parts])


def groups(values, tol):
    """Yaqin koordinatalarni bitta chiziqqa yig'adi."""
    values, out = np.sort(values), []
    for v in values:
        if out and v - out[-1][-1] < tol:
            out[-1].append(v)
        else:
            out.append([v])
    return [sum(g) / len(g) for g in out]


def rects(wkb):
    """Bino chizmasini bir-birini yopmaydigan burilgan to'rtburchaklarga bo'ladi: [x, z, uzunlik, eni, burchak]."""
    p = shapely.from_wkb(wkb)
    p = shapely.simplify(p, .35)
    if p.geom_type != "Polygon" or p.area < 9:
        return []
    c = np.array(p.exterior.coords)
    e = np.diff(c, axis=0)
    n = np.hypot(e[:, 0], e[:, 1])
    k = int(n.argmax())
    a = math.atan2(e[k, 1], e[k, 0]) % math.pi
    cs, sn = math.cos(a), math.sin(a)
    turn = lambda q: np.stack([q[:, 0] * cs + q[:, 1] * sn, -q[:, 0] * sn + q[:, 1] * cs], 1)
    q = shapely.transform(p, turn)
    c = turn(c)
    lo, hi = c.min(0), c.max(0)
    if p.area > .88 * (hi - lo).prod() and not p.interiors:
        cells = [(lo[0], lo[1], hi[0], hi[1])]
    else:
        allv = np.concatenate([np.array(r.coords) for r in [q.exterior, *q.interiors]])
        tol = .8
        while True:
            X, Z = groups(allv[:, 0], tol), groups(allv[:, 1], tol)
            if len(X) <= 14 and len(Z) <= 14:
                break
            tol *= 1.5
        if len(X) < 2 or len(Z) < 2:
            return []
        mx, mz = [(u + v) / 2 for u, v in zip(X, X[1:])], [(u + v) / 2 for u, v in zip(Z, Z[1:])]
        gx, gz = np.meshgrid(mx, mz)
        full, cells = shapely.contains_xy(q, gx, gz), []
        while full.any() and len(cells) < 12:
            best = (0, None)
            for i in range(len(mz)):
                run = np.ones(len(mx), bool)
                for j in range(i, len(mz)):
                    run &= full[j]
                    if not run.any():
                        break
                    s = None
                    for t in range(len(mx) + 1):
                        ok = t < len(mx) and run[t]
                        if ok and s is None:
                            s = t
                        elif not ok and s is not None:
                            area = (X[t] - X[s]) * (Z[j + 1] - Z[i])
                            if area > best[0]:
                                best = (area, (s, i, t, j + 1))
                            s = None
            s, i, t, j = best[1]
            full[i:j, s:t] = False
            if best[0] < 6 and cells:
                break
            cells.append((X[s], Z[i], X[t], Z[j]))
    out = []
    for x0, z0, x1, z1 in cells:
        w, d, b = x1 - x0, z1 - z0, a
        if min(w, d) < 1.3:
            continue
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        if d > w:
            w, d, b = d, w, a + math.pi / 2
        out.append((mx * cs - mz * sn, mx * sn + mz * cs, w, d, b % math.pi))
    return out


CYRILLIC = dict(zip("абвгдеёжзийклмнопрстуфхцчшщъыьэюяўқғҳ", "a b v g d e yo j z i y k l m n o p r s t u f x ts ch sh sh ’ i _ e yu ya o‘ q g‘ h".split()))
NAMES = {
    "Главпочтампт": "Bosh pochta", "Государственный театр драмы и комедии им.Бабура": "Bobur nomidagi teatr",
    "Областная библиотека им. З. Бабура": "Bobur nomidagi viloyat kutubxonasi", "Андижан гостиница": "Andijon mehmonxonasi",
    "Дом-музей Бабура": "Bobur uy-muzeyi", "Сквер Памяти и Почести": "Xotira skveri", "Тарговые магазины": "Savdo do‘konlari",
    "Кардиологический центр": "Kardiologiya markazi", "Мечеть Джами музей": "Jome masjidi va muzeyi", "Краеведческий музей": "O‘lkashunoslik muzeyi",
    "Парк культуры и отдыха имени Алишера Навои": "Alisher Navoiy bog‘i", "Temir yo'l vokzal Andijan": "Andijon temir yo‘l vokzali",
    "A. S. Pushkin nomli bolalar bog'i": "Pushkin bog‘i", "ЗАГС города Андижан": "Shahar FHDYo (ZAGS)", "Скорая помощь": "Tez yordam",
    "Прокуратура Андижанской области": "Viloyat prokuraturasi", "Областной Архив": "Viloyat arxivi", "Механический завод Коммунар": "Kommunar mexanika zavodi",
    "бывшая Художественная фабрика": "Eski badiiy fabrika", "Андижанская областная больница глазных заболеваний": "Viloyat ko‘z kasalliklari shifoxonasi",
    "Областная инфекционная больница": "Viloyat yuqumli kasalliklar shifoxonasi", "Областной эндокринологический диспансер": "Viloyat endokrinologiya dispanseri",
    "Онкологический Диспансер Андижанской Области": "Viloyat onkologiya dispanseri", "Многопрофильная больница": "Ko‘p tarmoqli shifoxona",
    "Областная стоматологическая поликлиника": "Viloyat stomatologiya poliklinikasi", "Роддом №1": "1-tug‘ruqxona", "Дом мебели": "Mebel uyi",
    "Центр переливания крови": "Qon quyish markazi", "Управление статистики Андижанской области": "Viloyat statistika boshqarmasi",
    "Городская больница": "Shahar shifoxonasi", "Городская больница №3 Тельман": "3-shahar shifoxonasi", "Avliyo Nikolay Cherkovi": "Avliyo Nikolay cherkovi",
    "Кошарык рынок": "Qo‘shariq bozori", "Спорткомплекс по фехтованию": "Qilichbozlik sport majmuasi", "Семейная поликлиника 2": "2-oilaviy poliklinika",
    "Банкетный зал": "To‘yxona", "\"Taraqqiyot talim plus\" (fililal)": "Taraqqiyot ta’lim plus (filial)", "Детский сад": "Bolalar bog‘chasi", "Детский сад №3": "3-bolalar bog‘chasi", "Школа №55": "55-maktab (eski bino)",
    "Музыкальное училище": "Musiqa bilim yurti", "Футбольная школа": "Futbol maktabi", "Южная ТЕЦ": "Janubiy issiqlik markazi", "Трикотажная фабрика": "Trikotaj fabrikasi",
    "Андижанский биохимический завод": "Andijon biokimyo zavodi", "Андижанский мукомольный комбинат": "Andijon un kombinati",
    "Андижанский Хлебо-Кондитерский комбинат": "Andijon non va qandolat kombinati", "Андижанский Опытно-экспериментальный завод": "Andijon tajriba-sinov zavodi",
    "бывш. Хлопчато-Бумажный Комбинат им. З. Бабура": "Eski paxta-qog‘oz kombinati", "Бывш. Мебельная фабрика": "Eski mebel fabrikasi", "бывш. машзавод": "Eski mashina zavodi",
    "бывший Электроаппарат им. Тельмана": "Eski Elektroapparat zavodi", "Андижанский ОЭЗ": "Andijon tajriba-sinov zavodi (OEZ)", "СП ООО \"Уз-Донг Янг Ко\"": "Uz-Dong Yang zavodi",
    "СП ООО Уз Донг Янг Ко 2": "Uz-Dong Yang zavodi 2", "Visus клиника глазных заболеваний": "Visus ko‘z klinikasi", "Профсоюзный коммитет": "Kasaba uyushmasi",
    "Имрон бытовая техника": "Imron maishiy texnika", "Самсунг бытовая техника": "Samsung maishiy texnika", "Халк банк Андижанский областной филиал": "Xalq banki viloyat filiali",
    "Центральный Банк РУз, Андижанское областное управление": "Markaziy bank viloyat boshqarmasi", "Милицейское отделение №2": "2-militsiya bo‘limi", "Электросеть им. Бабура": "Bobur elektr tarmog‘i",
    "Андижон свадебный ресторан 1": "Andijon to‘yxonasi 1", "Андижон свадебный ресторан 2": "Andijon to‘yxonasi 2", "Тошкент свадебный ресторан": "Toshkent to‘yxonasi", "София свадебный ресторан": "Sofiya to‘yxonasi",
    "Criminal court Andizhan region": "Viloyat jinoyat ishlari sudi", "Шарда Унверситет": "Sharda universiteti (eski bino)", "Хайит она": "Hayit ona", "Местный рынок": "Bozor", "АГЗС Метан": "Metan shoxobchasi", "АГЗС пропан": "Propan shoxobchasi",
}
SKIP = {"Алкоголь", "Local Guess House", "Аптека", "Xostel", "Joy", "Andijon viloyati \"YERMULKKADASTR\" DK ga murojaat yuborish"}


def latin(name):
    """OSM'dagi kirill nomlarni o'yin tiliga (lotin yozuvi) o'giradi."""
    if name in NAMES:
        return NAMES[name]
    out = ""
    for c in name:
        q = CYRILLIC.get(c.lower())
        q = c if q is None else q.replace("_", "")
        out += q[:1].upper() + q[1:] if c.isupper() and q else q
    return re.sub(r"(?<=\w)['’`ʻ]", "‘", out)


# OSM'da xususiy uylarga egasining ismi yozib qo'yilgan: bunday nomlar o'yinga olinmaydi
PRIVATE = re.compile(r"xon[ao]don|\b(?!aloqa |mebel |madaniyat )\w+(ning)? uyi$|\bhome\b|dacha|o‘g‘li|qizi\b|(ovich|evich|ovna|evna)\b|\b\w+(ov|ev|ova|eva)( |,|$)(?!nomidagi)|kassob\b|\bR$", re.I)
# belgilanmagan turdagi joylardan shahar tashqarisida faqat umumiy joylar olinadi
COMMON = re.compile(r"maktab|bank|bozor|choyxona|restoran|kafe|vokzal|zavod|fabrika|soliq|univermag|majmua|gaz|metan|GES|sport|futbol|tez |davlat|prokuratura|hammom|post|elektro|kadastr|dorixona|tekstil|issiqxona|FHDYo|vodiy|markaz", re.I)
FIX = {
    "Avtovokzal Marxamat": "Marhamat avtovokzali", "Shkola №1": "1-maktab", "Shkola": "Maktab", "Rinok Produktoviy": "Oziq-ovqat bozori", "Metan Zapravka": "Metan shoxobchasi",
    "Banya": "Hammom", "Sauna": "Hammom", "ZAGS g. Asaka": "Asaka FHDYo", "ZAGS": "FHDYo", "Dom kulturi": "Madaniyat uyi", "Tsentralnaya apteka": "Markaziy dorixona", "Prokuratura": "Prokuratura",
    "Andijanskaya GES": "Andijon GES", "Shaxrixanskaya GES-6A": "Shahrixon GES-6A", "Shaxrixanskaya GES-5A": "Shahrixon GES-5A", "GES YuFK-1": "Janubiy Farg‘ona kanali GES-1",
    "GES YuFK-2": "Janubiy Farg‘ona kanali GES-2", "Agrobank, Bulakbashinskiy filial": "Agrobank Buloqboshi filiali", "AKB \"Agrobank\" Bozskiy filial": "Agrobank Bo‘z filiali",
    "Poliklinika UVD": "IIB poliklinikasi", "Shahar DAN": "Shahar DAN", "Obl. SES": "Viloyat SES", "Aviatsionniy zavod": "Aviatsiya zavodi", "Andijon tuman bolnitsasi": "Andijon tuman shifoxonasi",
    "Zavod jelezo-betonnix izdeliy JBI": "Temir-beton zavodi", "Most otryad №2": "2-ko‘prik otryadi", "PKiO im. Babura": "Bobur bog‘i", "PKiO": "Madaniyat va istirohat bog‘i",
    "Museum of Babur and World culture": "Bobur va jahon madaniyati muzeyi", "Tubdispanser Andijanskoy oblasti": "Viloyat sil dispanseri", "Stalovaya": "Oshxona", "Stadion Dinamo": "Dinamo stadioni",
    "Kokonniy zavod (Gren zavod)": "Pilla zavodi", "Detskaya poliklinika №1": "1-bolalar poliklinikasi", "Kinoteatr Dustlik": "Do‘stlik kinoteatri", "Glavpochtamt": "Bosh pochta", "Sklad": "Ombor",
    "Roddom": "Tug‘ruqxona", "Rodilniy dom": "Tug‘ruqxona", "Bolnitsa": "Shifoxona", "Asakinskoe MREO": "Asaka DAN", "Bulakbashinskiy ROVD": "Buloqboshi IIB", "Bulakbashinskiy filial GNK": "Buloqboshi soliq inspeksiyasi",
    "Bulakbashinskiy filial Uztelekom": "O‘ztelekom Buloqboshi filiali", "Torgovie ryadi": "Savdo rastalari", "Xakimiyat Bulakbashinskogo rayona": "Buloqboshi tumani hokimligi", "Xlopkoviy zavod": "Paxta zavodi",
    "Xojabadskiy vodochniy zavod": "Xo‘jaobod zavodi", "Park u kluba": "Klub bog‘i", "XlopchatoBumajniy kombinat": "Paxta-qog‘oz kombinati", "Dom Bita": "Maishiy xizmat uyi", "Afganskiy park": "Afg‘on bog‘i",
    "Narodnaya priyomnaya Prezidenta Respubliki Uzbekistan": "Prezidentning Xalq qabulxonasi", "Lesa": "Yog‘och bozori", "Veshevoy rinok Marxamata": "Marhamat kiyim bozori", "Amusement Park of Markhamat": "Marhamat attraksionlari",
    "Poliklinika Bozskogo rayona": "Bo‘z tuman poliklinikasi", "Selskaya Vrachebnaya ambulatoriya": "Qishloq ambulatoriyasi", "Svobodnaya promishlennaya zona": "Erkin sanoat zonasi", "Dom svyazi i pochti": "Aloqa va pochta uyi",
    "Attraktsion": "Attraksionlar", "Detskiy sad №16": "16-bolalar bog‘chasi", "18-Detsad": "18-bolalar bog‘chasi", "Detsad": "Bolalar bog‘chasi", "Detskiy sad \"Vodnik\"": "«Vodnik» bolalar bog‘chasi", "Navruz": "Navro‘z",
    "Topolino": "Topolino", "Avtovokzal": "Avtovokzal", "Mol bozor": "Mol bozori", "Taxta bozor": "Taxta bozori", "Alisher Navoiy bo‘gi": "Alisher Navoiy bog‘i (Xonobod)",
}
SKIP |= {"vrrvi", "g. Asaka", "Nalog", "Moliya", "Residential area", "3-etajlik", "xlopkopunkt", "zagotkontora", "Servis", "Sklad TRZ", "Ochistka TRZ", "Ferma", "Saray", "Kuxnya", "Jilaya ploshad", "bivshiy magazin Andijan",
         "Selektsiya", "Birlashgan 2-bulim", "Chinabad"}


def tidy(name):
    name = FIX.get(name, name)
    for a, b in (("Izboksan", "Izboskan"), ("Marxamat", "Marhamat"), ("Shaxrixon", "Shahrixon"), ("Shahrihon", "Shahrixon"), ("tuyxona", "to‘yxona"), ("to‘yhona", "to‘yxona")):
        name = name.replace(a, b)
    return name


def street_name(name):
    """Ko'cha nomi lotin yozuvida va bir xil ko'rinishda: "улица Чиннигул" ham, "Чиннигул кучаси" ham — "Chinnigul ko‘chasi"."""
    n = re.sub(r"\s+", " ", latin(re.sub(r"(?<=\w)['’`ʻʼ]", "‘", name).translate(str.maketrans("өүңӨҮ", "оунОУ"))))
    n = re.sub(r"\b[Kk](?:o‘|u|o)(?:ch|cho)[oö]s[iu]\b|\b[Kk](?:o‘|u|o)chas[iyı]?(?!\w)|\b[Kk]uchasi\b|\b[Kk]ochosu\b", "ko‘chasi", re.sub(r"^lm(?=om)", "Im", n))
    n = re.sub(r"\b[Kk](?:u|o)cha\b", "ko‘cha", n)
    n = re.sub(r"\b(\d+)[ -]?(?:tor|berk|tup[iy]k|tupig?i?|pereulok)(?: ko‘chasi| ko‘cha)?(?!\w)(?! ko)", lambda m: f"{m[1]}-{'berk' if re.search('tup|berk', m[0]) else 'tor'} ko‘chasi", n)
    n = re.sub(r"\b(\d+) ?- ?ko‘cha\b", r"\1-ko‘cha", n)
    n = re.sub(r"^(\d+-(?:tor|berk)) ko‘chasi (\w.*)$", r"\2 \1 ko‘chasi", n)
    bare = re.sub(r"\s*\b(?:[Uu]litsa|[Uu]l\.)\s*", " ", n).strip()
    if bare != n and bare:
        n = bare if "ko‘cha" in bare else f"{bare} ko‘chasi"
    return n[:1].upper() + n[1:]


def missing_streets(raw, roads, houses, land, drawn, works, canals):
    """OSM'ga chizilmagan ko'chalar: Microsoft suratdan aniqlagan yo'llar (ODbL), OSM ko'chalariga ulab qo'shiladi.

    Uylar orasidan o'tganlari va ularni katta yo'lga ulaydiganlari olinadi: dala yo'llari va ariqlar adashib yo'l deb belgilangan bo'lishi mumkin.
    Chizilgan binoni (drawn) kesgan, zavod va shunga o'xshash hududdagi (works) va hech qaysi ko'chaga ulanmagan bo'laklar ham olinmaydi."""
    import pyarrow.parquet as pq
    if not os.path.exists(f"{raw}/yollar_ms.parquet"):
        print("yollar_ms.parquet yo'q: chizilmagan ko'chalar qo'shilmaydi")
        return roads
    new = shapely.transform(shapely.from_wkb(pq.read_table(f"{raw}/yollar_ms.parquet")["geometry"].to_numpy(zero_copy_only=False)), to_game)
    new = new[shapely.intersects(land, new)]
    ways = [i for i, q in enumerate(roads) if 1 <= q[0] <= 8]
    old = np.array([shapely.LineString(roads[i][3]) for i in ways])
    tree, free, walls = STRtree(old), [], STRtree(drawn)
    for g in new:
        near = tree.query(g, predicate="dwithin", distance=16)
        q = shapely.simplify(g.intersection(land), 1.2)
        if len(near):
            q = q.difference(shapely.union_all(shapely.buffer(old[near], 15, quad_segs=3)))
        for others, away in ((drawn[walls.query(q, predicate="dwithin", distance=1.5)], 1.5), (works[shapely.intersects(works, q)], 5)):
            if len(others):
                q = q.difference(shapely.union_all(shapely.buffer(others, away)))
        free += [w for w in lines(q) if w.length > 28]
    # bir-biriga tutashgan joylarda bo'linadi
    merged = shapely.line_merge(shapely.union_all(np.array(free)))
    parts = [w for w in lines(merged) if w.length > 28]
    count = shapely.points(houses[:, 0], houses[:, 1])
    spots = STRtree(count)
    a, _ = spots.query(np.array(parts), predicate="dwithin", distance=32)
    row = np.bincount(a, minlength=len(parts))
    many = row / np.maximum(shapely.length(np.array(parts)), 60) * 100
    # uyi ko'pi — mahalla ko'chasi, kami — qishloqqa olib boradigan tuproq yo'l. Uysizlari faqat shularni katta yo'lga ulash uchun olinadi
    wet = np.array([shapely.LineString(q[3]) for q in canals]) if canals else np.empty(0, object)
    if len(wet):  # suratda ariq bo'yi ham yo'lga o'xshaydi
        t = STRtree(wet)
        beside = [w.intersection(shapely.union_all(shapely.buffer(wet[t.query(w, predicate="dwithin", distance=7)], 7, quad_segs=2))).length for w in parts]
        many = np.where(np.array(beside) > .6 * shapely.length(np.array(parts)), 0, many)
    ids = {}
    nodes = np.array([[ids.setdefault((round(p[0], 1), round(p[1], 1)), len(ids)) for p in (w.coords[0], w.coords[-1])] for w in parts])
    n, spot = len(ids), shapely.points(np.array(list(ids)))
    join, gap = tree.query_nearest(spot, return_distance=True, all_matches=False)
    good, cost = (many > .35) | (many > 0) & (row > 3), shapely.length(np.array(parts))
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    near = join[0][gap <= 24]
    u, v = np.concatenate([nodes[:, 0], near]), np.concatenate([nodes[:, 1], np.full(len(near), n)])
    heavy = np.concatenate([np.where(good, cost * .1, cost) + 1, np.full(len(near), .5)])
    o = np.lexsort((heavy, np.maximum(u, v), np.minimum(u, v)))  # ikki tugun orasida bir nechta yo'l bo'lsa, eng yengili
    a, b = np.minimum(u, v)[o], np.maximum(u, v)[o]
    one = np.concatenate([[True], (a[1:] != a[:-1]) | (b[1:] != b[:-1])])
    edge = {(x, y): i for x, y, i in zip(a[one].tolist(), b[one].tolist(), o[one].tolist())}
    far, back = dijkstra(coo_matrix((heavy[o][one], (a[one], b[one])), (n + 1, n + 1)).tocsr(), directed=False, indices=n, return_predecessors=True)
    take = set()
    for i in np.flatnonzero(good).tolist():
        x = min(nodes[i].tolist(), key=lambda k: far[k])
        if not np.isfinite(far[x]):
            continue
        take.add(i)
        while x != n:
            y = int(back[x])
            e = edge[min(x, y), max(x, y)]
            if e < len(parts):
                take.add(e)
            x = y
    take = sorted(take)
    parts, many, ends = [parts[i] for i in take], many[take], {}
    for w in parts:
        for p in (w.coords[0], w.coords[-1]):
            k = (round(p[0], 1), round(p[1], 1))
            ends[k] = ends.get(k, 0) + 1
    cuts, added, joined = {}, [], set()
    for w, m in zip(parts, many):
        P = [tuple(p) for p in w.coords]
        for side in (0, -1):
            p = P[side]
            k = (round(p[0], 1), round(p[1], 1))
            i, d = tree.query_nearest(shapely.Point(p), return_distance=True, all_matches=False)
            if d[0] > 24 or k in joined:
                continue  # boshi berk ko'cha
            t = old[i[0]].project(shapely.Point(p))
            t = 0 if t < 3 else old[i[0]].length if t > old[i[0]].length - 3 else t
            q = old[i[0]].interpolate(t)
            if ends[k] > 1:  # yangi yo'llar tutashgan nuqta: ulash yo'li alohida bo'lak
                joined.add(k)
                added.append((3, 0, 0, np.array([p, (q.x, q.y)])))
            else:
                P.insert(0, (q.x, q.y)) if side == 0 else P.append((q.x, q.y))
            if 0 < t < old[i[0]].length:
                cuts.setdefault(int(i[0]), []).append((t, (q.x, q.y)))
        added.append((3 if m > 2.2 else 1, 0, 0, np.array(P)))
    print("qo'shilgan ko'chalar", len(added), "km", round(sum(shapely.LineString(q[3]).length for q in added) / 1000), "ulanish", sum(map(len, cuts.values())))
    return split_roads(roads, {ways[i]: c for i, c in cuts.items()})[0] + added


def split_roads(roads, cuts):
    """Yangi ko'cha ulangan joylarda eski ko'chani bo'ladi. cuts: raqam -> [(masofa, nuqta)]. Ikkinchi natija: eski raqamlar."""
    out, was = [], []
    for i, q in enumerate(roads):
        if i not in cuts:
            out.append(q)
            was.append(i)
            continue
        line, last, first = shapely.LineString(q[3]), 0, tuple(q[3][0])
        for t, p in [*sorted(cuts[i]), (line.length, tuple(q[3][-1]))]:
            if t - last < .5:
                continue
            c = [tuple(v) for v in shapely.ops.substring(line, last, t).coords]
            c[0], c[-1] = first, p
            out.append((q[0], q[1], q[2], np.array(c)))
            was.append(i)
            last, first = t, p
    return out, was


def lines(g):
    return [q for q in getattr(g, "geoms", [g]) if q.geom_type == "LineString" and q.length > .5]


def plates(x, z, w, d, turn):
    """Burilgan to'rtburchaklar"""
    c, s = np.cos(turn)[:, None], np.sin(turn)[:, None]
    u, v = np.outer(w, (-.5, .5, .5, -.5)), np.outer(d, (-.5, -.5, .5, .5))
    return shapely.polygons(np.stack([x[:, None] + u * c - v * s, z[:, None] + u * s + v * c], 2))


def build(raw, out):
    from PIL import Image, ImageDraw, ImageFilter
    os.makedirs(out, exist_ok=True)
    counties, land = region(raw)
    disc = land.difference(ZONES)
    print("tumanlar", len(counties), "maydon", round(land.area / 1e6), "km2")
    title = lambda r: ((r["names"] or {}).get("primary") or "").strip()

    centre = shapely.Point(0, 0)
    near_city = lambda g: g.distance(centre) < TOWN + 500

    # ---- yo'llar
    rows, geo = load(raw, "segment", ["class", "subtype", "names", "connectors", "access_restrictions"], land)
    names, roads = {"": 0}, []
    for r, g in zip(rows, geo):
        k = r["class"]
        if r["subtype"] == "rail":
            kind = RAIL
        else:
            k = SAME.get(k, k)
            if k not in ROADS:
                continue
            kind = ROADS.index(k)
        one = any((a.get("when") or {}).get("heading") == "backward" and a.get("access_type") == "denied" and not (a.get("when") or {}).get("mode")
                  for a in r["access_restrictions"] or [])
        name = street_name(title(r))
        number = names.setdefault(name, len(names))
        at = sorted({0., 1., *(round(c["at"], 6) for c in r["connectors"] or [])})
        for u, v in zip(at, at[1:]):  # chorrahalarda bo'linadi: mashinalar burila oladi
            q = shapely.ops.substring(g, u, v, normalized=True)
            if q.geom_type != "LineString" or not q.intersects(disc):
                continue
            for part in lines(shapely.simplify(q, .25 if near_city(q) else .9).intersection(disc)):
                roads.append((kind, one, number, np.array(part.coords)))
    from uylar import nuqtalar
    _, drawn = load(raw, "building", ["class"], land, ("OpenStreetMap", "Microsoft ML Buildings"))
    use, zone = load(raw, "land_use", ["class"], land)
    works = np.array([g for r, g in zip(use, zone) if r["class"] in ("industrial", "works", "railway", "quarry", "landfill", "cemetery", "military", "plant", "stadium") and g.area > 500])
    rows, geo = load(raw, "water", ["class", "names"], land)
    pools, canals = [], []
    for r, g in zip(rows, geo):
        for q in getattr(g, "geoms", [g]):
            q = q.intersection(disc)
            pools += [shapely.make_valid(shapely.simplify(w, .6)) for w in getattr(q, "geoms", [q]) if w.geom_type == "Polygon" and w.area > 30]
            for part in lines(q):
                kind = RIVER if r["class"] == "river" else CANAL
                canals.append((kind, 0, 0, np.array(shapely.simplify(part, .6 if near_city(part) else 1.5).coords)))
    roads = missing_streets(raw, roads, np.concatenate([shapely.get_coordinates(shapely.centroid(drawn)), nuqtalar(np.load(f"{raw}/uylar.npy"))]), disc, drawn, works, canals) + canals
    # institut ko'chasi qo'lda yasalgan: yo'l topish uchun shu yerga tutashgan ko'chalarni ulaymiz
    x0, z0, x1, z1 = STRIP
    edge = shapely.box(*STRIP).exterior
    joints = sorted({(round(float(q[0]) * 5) / 5, round(float(q[1]) * 5) / 5) for k, _, _, p in roads if 1 <= k <= 8 for q in (p[0], p[-1])
                     if edge.distance(shapely.Point(q)) < .3})
    axis = sorted({min(x1, max(x0, x)) for x, _ in joints} | {x0, x1})
    for u, v in zip(axis, axis[1:]):
        roads.append((LINK, 0, 0, np.array([[u, 62.], [v, 62.]])))
    for x, z in joints:
        roads.append((LINK, 0, 0, np.array([[x, z], [min(x1, max(x0, x)), 62.]])))
    print("yo'l bo'laklari", len(roads), "nomlar", len(names), "ulangan", len(joints))

    # ---- binolar
    rows, geo = load(raw, "building", ["class", "subtype", "num_floors", "height", "names"], land, ("OpenStreetMap", "Microsoft ML Buildings"))
    keep = ~shapely.intersects(geo, ZONES)
    rows, geo = [r for r, k in zip(rows, keep) if k], geo[keep]
    with mp.Pool() as pool:
        parts = pool.map(rects, shapely.to_wkb(geo), chunksize=400)
    use_rows, use_geo = load(raw, "land_use", ["class", "subtype", "names"], land)
    middle = shapely.centroid(geo)
    inside = {}
    tree = STRtree(use_geo)
    for i, j in zip(*tree.query(middle, predicate="within")):
        c = use_rows[j]["class"]
        if c in ("industrial", "works", "railway"):
            inside.setdefault(int(i), "industrial")
        elif use_rows[j]["subtype"] in ("education", "medical"):
            inside[int(i)] = "public"
    major = STRtree([shapely.LineString(p) for k, _, _, p in roads if k in (6, 7)])
    near = np.zeros(len(geo), bool)
    near[np.unique(major.query(geo, predicate="dwithin", distance=17)[0])] = True
    # shahar va shaharchalarda ko'p qavatli uylar bor, qishloqda uzun bino odatda molxona yoki issiqxona
    spots_rows, spots_geo = load(raw, "division", ["subtype", "class", "names"], land)
    towns = shapely.points([(0, 0)] + [(g.x, g.y) for r, g in zip(spots_rows, spots_geo) if r["subtype"] == "locality" and r["class"] in ("town", "city")])
    town = shapely.distance(middle, centre) < TOWN + 500
    town[np.unique(STRtree(towns).query(middle, predicate="dwithin", distance=1300)[0])] = True
    B, who = [], []
    for i, (r, R) in enumerate(zip(rows, parts)):
        if not R:
            continue
        seed = zlib.crc32(shapely.to_wkb(middle[i])) & 255
        area, (L, W) = geo[i].area, max(((q[2], q[3]) for q in R), key=lambda q: q[0] * q[1])
        floors, k, use = r["num_floors"], r["class"], inside.get(i)
        if k == "mosque" or r["subtype"] == "religious":
            kind, floors = MOSQUE, floors or 2
        elif k in ("greenhouse", "roof"):
            kind, floors = CANOPY, 1
        elif not town[i] and k is None and use is None and area > 230 and L > 2.4 * W:
            kind, floors = FACTORY, 1
        elif k == "apartments" or (use is None and len(R) <= 3 and area > 330 and 9 < W < 18 and L > 27):
            kind, floors = FLATS, floors or (4 if seed < 150 else 5)
        elif r["subtype"] in ("education", "medical", "civic", "entertainment") or use == "public":
            kind, floors = PUBLIC, floors or (3 if area > 500 else 2 if area > 200 else 1)
        elif use == "industrial" or k in ("industrial", "warehouse", "silo") or area > 1800:
            kind, floors = FACTORY, floors or (2 if area > 250 else 1)
        elif near[i] and (town[i] or seed < 60) or r["subtype"] == "commercial":
            kind, floors = SHOP, floors or (2 if seed > 120 or area > 500 else 1)
        elif area > 420:
            kind, floors = PUBLIC, floors or 2
        else:
            kind, floors = HOUSE, floors or (2 if seed > 222 else 1)
        h = r["height"] or floors * (3.6 if kind == FACTORY else 3.3 if kind in (SHOP, PUBLIC) else 3.0) + (.4 + (seed & 7) * .09 if kind == HOUSE else .9)
        for x, z, w, d, a in R:
            B.append((x, z, w, d, a, h, kind, seed, min(floors, 60)))
            who.append(i)
    import mahalla
    half = [ONE_WAY.get(r[0], HALF[r[0]]) if r[1] else HALF[r[0]] for r in roads]
    B = mahalla.straighten(np.array(B), np.array(who), roads, half)
    # ko'cha o'qi ustiga chiqib qolgan bo'laklarni olib tashlaymiz: aks holda mashina o'ta olmaydi
    blocks = plates(*B[:, :5].T)
    over = STRtree(blocks).query([shapely.LineString(p) for k, _, _, p in roads if 3 <= k <= 8], predicate="dwithin", distance=1.35)[1]
    fine = np.ones(len(B), bool)
    fine[over] = False
    lane = [i for i, r in enumerate(roads) if 1 <= r[0] <= 8]
    _, i = (q := STRtree([shapely.LineString(roads[i][3]) for i in lane])).query_nearest(shapely.points(B[:, :2]), all_matches=False)
    fine[shapely.distance(shapely.points(B[:, :2]), q.geometries[i]) < np.array([half[k] for k in lane])[i] + .1] = False
    B, blocks = B[fine], blocks[fine]
    print("ko'cha ustidagi bo'laklar", int((~fine).sum()))
    print("bino", len(geo), "qism", len(B), "turlar", np.bincount(B[:, 6].astype(int)))

    # ---- OSM'ga uylari chizilmagan joylar: uylar o'rnini yo'ldosh suratidan topamiz (tools/uylar.py)
    import uylar
    new, roads = uylar.place(np.load(f"{raw}/uylar.npy"), roads, half, land, blocks, [ZONES, *pools])
    big, seed = new[:, 5] > 0, new[:, 6]
    floors = np.where(seed > 222, 2, 1)
    new = np.stack([*new[:, :5].T, np.where(big, 5.5, floors * 3. + .4 + (seed.astype(int) & 7) * .09),
                    np.where(big, np.where(seed < 90, PUBLIC, FACTORY), HOUSE), seed, np.where(big, 1, floors)], 1)
    # shaharcha markazida katta ko'chaga qaragan birinchi qator — do'konlar
    faces = plates(*new[:, :5].T)
    front = np.zeros(len(new), bool)
    front[STRtree([shapely.LineString(p) for k, _, _, p in roads if 6 <= k <= 8]).query(faces, predicate="dwithin", distance=14)[0]] = True
    core = np.zeros(len(new), bool)
    core[STRtree(towns).query(shapely.points(new[:, :2]), predicate="dwithin", distance=1000)[0]] = True
    shop = front & core & (new[:, 6] == HOUSE) & (new[:, 2] * new[:, 3] > 45)
    new[shop, 6] = SHOP
    new[shop, 8] = np.where(new[shop, 7] > 150, 2, 1)
    new[shop, 5] = new[shop, 8] * 3.3 + .9
    print("markaz do'konlari", int(shop.sum()))
    B = np.concatenate([B, new])
    blocks = plates(*B[:, :5].T)

    # ---- yo'l eni: yaqin bino yo'l ustida qolib ketmasin
    shapes = [shapely.LineString(r[3]) for r in roads]
    walls = STRtree(blocks)
    half_width = np.array([ONE_WAY.get(r[0], HALF[r[0]]) if r[1] else HALF[r[0]] for r in roads])
    pair, gap = walls.query_nearest(shapes, return_distance=True, all_matches=False)
    half_width[pair[0]] = np.maximum(np.minimum(half_width[pair[0]], gap - .25), np.minimum(1.4, half_width[pair[0]]))

    # ---- daraxt va chiroqlar: [x, z, tur, burchak]; 0 ko'cha daraxti, 1 bog' daraxti, 2 terak, 3 chiroq
    rng, spots = np.random.default_rng(7), []
    for (kind, *_), line, w in zip(roads, shapes, half_width):
        plan = {3: [(0, 26, 1.0)], 4: [(0, 20, 1.2)], 5: [(0, 13, 1.5), (3, 36, .8)], 6: [(0, 11, 1.6), (3, 36, .8)], 7: [(0, 10, 1.6), (3, 36, .8)],
                8: [(2, 14, 4), (3, 44, .9)], CANAL: [(2, 11, 2.6)], RIVER: [(0, 17, 4)]}.get(kind, [])
        far = not near_city(line)
        for what, step, off in plan:
            if far:
                step *= 1 if what == 3 else 1.7
            for side in (-1, 1):
                if what == 3 and (side < 0 and kind < 7 or far and kind != 7):
                    continue
                if what == 3:
                    t = np.arange(18., line.length - 5, step)
                else:
                    t = np.cumsum(np.concatenate([[step * (.3 + rng.random() * .5)], step * (.8 + rng.random(int(line.length / step / .8) + 1) * .4)]))
                    t = t[t < line.length - 5]
                if not len(t):
                    continue
                a = shapely.get_coordinates(shapely.line_interpolate_point(line, t - .5))
                b = shapely.get_coordinates(shapely.line_interpolate_point(line, t + .5))
                d = b - a
                d /= np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6)[:, None]
                nx, nz = -d[:, 1] * side, d[:, 0] * side
                q = (a + b) / 2
                spots.append(np.stack([q[:, 0] + nx * (w + off), q[:, 1] + nz * (w + off), np.full(len(t), what), np.arctan2(-nx, -nz)], 1))
    land_rows, land_geo = load(raw, "land", ["class"], land)
    areas = [*zip(use_rows, use_geo), *zip(land_rows, land_geo)]
    for r, g in areas:
        space = {"park": 85, "theme_park": 95, "forest": 60, "wood": 60, "orchard": 70, "cemetery": 260, "grass": 300}.get(r["class"])
        if space and g.area > 200:
            if g.distance(centre) > TOWN:
                space *= 2.5
            n = min(6000, int(g.area / space))
            a = rng.random((n, 2)) * [g.bounds[2] - g.bounds[0], g.bounds[3] - g.bounds[1]] + [g.bounds[0], g.bounds[1]]
            a = a[shapely.contains_xy(g, a[:, 0], a[:, 1])]
            spots.append(np.concatenate([a, np.ones((len(a), 1)), np.zeros((len(a), 1))], 1))
    T = np.concatenate(spots)
    points = shapely.points(T[:, 0], T[:, 1])
    bad = ~shapely.contains_xy(land, T[:, 0], T[:, 1]) | shapely.intersects(points, ZONES)
    bad[walls.query(points, predicate="dwithin", distance=.9)[0]] = True
    lanes = STRtree([q.buffer(w + .3) for q, w, r in zip(shapes, half_width, roads) if r[0] not in (0, LINK)])
    bad[lanes.query(points, predicate="within")[0]] = True
    T = T[~bad]
    print("daraxt va chiroq", np.bincount(T[:, 2].astype(int)))

    # ---- nomli joylar: belgisi eng yaqin yo'l chetida turadi
    ends, ids = np.zeros((len(roads), 2), "<u4"), {}
    for i, r in enumerate(roads):
        if r[0] <= 8 or r[0] == LINK:
            for j, q in enumerate((r[3][0], r[3][-1])):
                ends[i, j] = ids.setdefault((round(q[0] * 5), round(q[1] * 5)), len(ids))
    up = list(range(len(ids)))

    def top(i):
        while up[i] != i:
            up[i] = up[up[i]]
            i = up[i]
        return i
    for (a, b), r in zip(ends.tolist(), roads):
        if 1 <= r[0] <= 8 or r[0] == LINK:
            up[top(a)] = top(b)
    main = top(int(ends[next(i for i, r in enumerate(roads) if r[0] == LINK)][0]))
    street = [i for i, r in enumerate(roads) if 3 <= r[0] <= 7 and half_width[i] > 2 and top(int(ends[i, 0])) == main]
    print("tugunlar", len(ids), "ulangan ko'chalar", len(street))
    street_tree = STRtree([shapely.LineString(roads[i][3]) for i in street])
    group = {"park": "Bog‘", "theme_park": "Bog‘", "water_park": "Bog‘", "stadium": "Sport", "hospital": "Shifoxona", "clinic": "Shifoxona",
             "doctors": "Shifoxona", "university": "Ta’lim", "college": "Ta’lim", "school": "Ta’lim", "kindergarten": "Ta’lim", "retail": "Bozor",
             "industrial": "Zavod", "works": "Zavod", "railway": "Vokzal", "cemetery": "", "military": ""}
    places, seen = [], set()
    sources = [(r, g, group.get(r["class"], "")) for r, g in zip(use_rows, use_geo)]
    sources += [(r, g, {"religious": "Masjid", "medical": "Shifoxona", "education": "Ta’lim", "entertainment": "Dam olish", "civic": "Idora", "commercial": "Savdo"}.get(r["subtype"], "Joy"))
                for r, g in zip(rows, geo) if r["names"]]
    infra, infra_geo = load(raw, "infrastructure", ["class", "subtype", "names"], land)
    sources += [(r, g, "Bekat") for r, g in zip(infra, infra_geo) if r["class"] in ("bus_station",) and r["names"]]
    live = [(r, g, "Shahar" if r["class"] in ("town", "city") else "Qishloq") for r, g in zip(spots_rows, spots_geo)
            if r["subtype"] == "locality" and r["names"] and g.distance(centre) > 2500]
    # mahallalar: chegarasi ochiq xaritada yo'q, faqat markazi. "daha" — ko'p qavatli uylar dahasi
    live += [(r, g, "Mahalla") for r, g in zip(spots_rows, spots_geo) if r["subtype"] in ("neighborhood", "macrohood") and r["names"]]
    live += [(r, g, "Mahalla") for r, g in zip(use_rows, use_geo) if r["class"] == "residential" and r["names"]]
    shapely.prepare(land)
    for r, g, kind in sorted(live, key=lambda q: ("Shahar", "Qishloq", "Mahalla").index(q[2])) + sources:
        n, c = title(r), g.centroid
        if n in SKIP or sum(q.isalpha() for q in n) < (3 if kind in ("Shahar", "Qishloq") else 4) or n.endswith("-uy"):
            continue
        n = tidy(latin(n).strip())
        if kind == "Mahalla":
            n = re.sub(r"\bMFY\b|\bmahalla\b", "mahallasi", n, flags=re.I).replace("daxasi", "dahasi")
            if n in seen or n.replace(" mahallasi", "") in seen or f"{n} mahallasi" in seen:
                continue
        if n in SKIP or PRIVATE.search(n) or kind == "Joy" and c.distance(centre) > TOWN and not COMMON.search(n):
            continue
        if not kind or not land.contains(c) or g.intersects(ZONES):
            continue
        t = next((i for i, (_, q) in enumerate(counties) if q.contains(c)), 0)
        if n in seen:
            n = f"{n} ({counties[t][0]})"
        if n in seen:
            continue
        i = street_tree.nearest(c)
        width, line = half_width[street[i]], shapes[street[i]]
        if line.distance(c) > 900:
            continue
        seen.add(n)
        t0 = line.project(c)
        q, u = line.interpolate(t0), line.interpolate(min(t0 + 1, line.length))
        v = line.interpolate(max(t0 - 1, 0))
        dx, dz = u.x - v.x, u.y - v.y
        s = math.hypot(dx, dz) or 1
        side = 1 if (c.x - q.x) * -dz + (c.y - q.y) * dx > 0 else -1
        places.append([n, kind, *(round(v) for v in (c.x, c.y)), *(round(v, 1) for v in (q.x, q.y)), round(math.atan2(-dz * side / s, dx * side / s), 2), round(float(width), 1), t])
    places.sort(key=lambda p: math.hypot(p[2], p[3]))
    print("joylar", len(places))

    write(out, roads, names, half_width, ends, B, T, pools, places, counties, land, areas)


GREEN = {"grass": "#6f8a4c", "park": "#668646", "forest": "#5b7a40", "wood": "#5b7a40", "grassland": "#7a9153", "cemetery": "#80885c",
         "pitch": "#5f9150", "stadium": "#8a8a72", "theme_park": "#6f8a4c", "orchard": "#66803f", "scrub": "#8a8d5c", "bare_rock": "#97907c", "sand": "#a99f7d"}
MAP = {**{k: "#a9cd86" for k in GREEN}, "cemetery": "#b9c6a2", "pitch": "#8fc98a", "stadium": "#e0b9a4", "school": "#f0e2b6", "university": "#ffdf8a",
       "college": "#f0e2b6", "hospital": "#f3c9c4", "industrial": "#d5d2dc", "retail": "#f5d3b0", "residential": "#e6dfcf", "bare_rock": "#d9d3c4", "sand": "#e8dfc2"}


def corners(b):
    c, s = math.cos(b[4]), math.sin(b[4])
    return [(b[0] + u * b[2] / 2 * c - v * b[3] / 2 * s, b[1] + u * b[2] / 2 * s + v * b[3] / 2 * c) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def canvas(size, half, mode, colour):
    from PIL import Image, ImageDraw
    im = Image.new(mode, (size, size), colour)
    return im, ImageDraw.Draw(im), lambda a: [((q[0] + half) / (2 * half) * size, (q[1] + half) / (2 * half) * size) for q in a]


def shapes_of(g):
    return [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon"]


def write(out, roads, names, half_width, ends, B, T, pools, places, counties, land, areas):
    import io
    import shutil

    from PIL import Image, ImageFilter
    for folder in ("b", "x"):
        shutil.rmtree(f"{out}/{folder}", ignore_errors=True)
        os.makedirs(f"{out}/{folder}")

    # ---- ko'chalar: har birining birinchi nuqtasi to'liq, qolganlari oldingisidan farqi
    grid = [np.round(r[3] * 5).astype(int) for r in roads]
    steps = np.concatenate([np.diff(g, axis=0) for g in grid])
    assert abs(steps).max() < 32768 and len(names) < 65536 and max(len(g) for g in grid) < 65536
    with open(f"{out}/yollar.bin", "wb") as f:
        for a in (np.array([2, len(roads), sum(len(g) for g in grid), int(ends.max()) + 1], "<u4"),
                  np.array([g[0] for g in grid], "<i4"), ends.astype("<u4"), np.array([r[2] for r in roads], "<u2"),
                  np.array([len(g) for g in grid], "<u2"), steps.astype("<i2"),
                  np.array([r[0] | (16 if r[1] else 0) for r in roads], "u1"), np.round(half_width * 10).astype("u1")):
            f.write(a.tobytes())

    # ---- yer rangi: 10 metrga 1 piksel, butun viloyat
    size = HALF_MAP * 2 // 10
    built, draw, at = canvas(size, HALF_MAP, "L", 0)
    for b in B:
        draw.polygon(at(corners(b)), fill=255)
    tint, draw, at = canvas(size, HALF_MAP, "RGB", 0)
    for r, g in areas:
        for q in shapes_of(g):
            if r["class"] in GREEN:
                draw.polygon(at(q.exterior.coords), fill=GREEN[r["class"]])

    # ---- bo'laklar
    n = HALF_MAP * 2 // CHUNK
    key = lambda a: ((a[:, 1] + HALF_MAP) // CHUNK * n + (a[:, 0] + HALF_MAP) // CHUNK).astype(int)
    bk, tk = key(B), key(T)
    B, T = B[np.argsort(bk, kind="stable")], T[np.argsort(tk, kind="stable")]
    bk, tk = np.sort(bk), np.sort(tk)
    water, chunks, px = STRtree(pools), [], CHUNK // 10
    shapely.prepare(land)
    for c in range(n * n):
        x0, z0 = c % n * CHUNK - HALF_MAP, c // n * CHUNK - HALF_MAP
        cell = shapely.box(x0, z0, x0 + CHUNK, z0 + CHUNK)
        if not land.intersects(cell):
            continue
        b, t = B[slice(*np.searchsorted(bk, [c, c + 1]))], T[slice(*np.searchsorted(tk, [c, c + 1]))]
        ponds = [np.array(q.exterior.coords)[:-1] for i in water.query(cell, predicate="intersects") for q in shapes_of(pools[i].intersection(cell)) if q.area > 25]
        ponds = [p for p in ponds if 2 < len(p) < 60000]
        local = lambda v, o: np.clip(np.round((v - o) * 20), 0, 65535).astype("<u2")
        # yer rasmi: chetida bir pikseldan zaxira
        X, Z, m = c % n * px, c // n * px, 24
        box = (X - m, Z - m, X + px + m, Z + px + m)
        dense = np.asarray(built.crop(box).filter(ImageFilter.GaussianBlur(5)), float)[..., None] / 255
        dense = np.minimum(1, dense * 3.2)
        fx, fz = np.meshgrid(np.arange(box[0], box[2]) * 1.9, np.arange(box[1], box[3]) * 1.9)
        u, v = (fx * .8 + fz * .6) // 34, (fz * .8 - fx * .6) // 15
        h = np.sin(u * 127.1 + v * 311.7) * 43758.5453
        h = (h - np.floor(h))[..., None]
        ground = (np.array([106, 122, 70]) * (1 - h) + np.array([142, 134, 92]) * h) * (1 - dense) + np.array([146, 136, 112]) * dense
        green = np.asarray(tint.crop(box), float)
        ground = np.where(green.sum(2, keepdims=True) > 0, green, ground)
        image, data = Image.fromarray(ground.astype("uint8")).filter(ImageFilter.GaussianBlur(.7)).crop((m - 1, m - 1, m + px + 1, m + px + 1)), io.BytesIO()
        image.save(data, "WEBP", quality=60, method=6)
        with open(f"{out}/b/{c}.bin", "wb") as f:
            for a in (np.array([len(b), len(t), len(ponds), sum(map(len, ponds))], "<u4"),
                      local(b[:, 0], x0), local(b[:, 1], z0), np.round(np.minimum(b[:, 2], 3200) * 10).astype("<u2"), np.round(np.minimum(b[:, 3], 3200) * 10).astype("<u2"),
                      np.round(b[:, 4] * 1e4).astype("<u2"), local(t[:, 0], x0), local(t[:, 1], z0), np.array([len(p) for p in ponds], "<u2"),
                      *(np.stack([local(p[:, 0], x0), local(p[:, 1], z0)], 1) for p in ponds),
                      np.round(np.minimum(b[:, 5], 63) * 4).astype("u1"), b[:, 6].astype("u1"), b[:, 7].astype("u1"), b[:, 8].astype("u1"),
                      t[:, 2].astype("u1"), np.round(t[:, 3] % (2 * math.pi) * 40).astype("u1")):
                f.write(a.tobytes())
            f.write(data.getvalue())
        chunks.append([c, int(land.contains(cell))])
    edge = shapely.simplify(land, 12)
    edge = max(shapes_of(edge), key=lambda q: q.area)

    # ---- xarita rasmlari
    water_blue = "#7db8e8"
    image, draw, at = canvas(size, HALF_MAP, "RGB", "#dfe3cf")

    def areas_on(draw, at):
        for r, g in areas:
            for q in shapes_of(g):
                if r["class"] in MAP:
                    draw.polygon(at(q.exterior.coords), fill=MAP[r["class"]])
        for g in pools:
            for q in shapes_of(g):
                draw.polygon(at(q.exterior.coords), fill=water_blue)
    areas_on(draw, at)
    for b in B:
        draw.polygon(at(corners(b)), fill="#ab987b")
    for r in roads:
        if r[0] in (10, 11):
            draw.line(at(r[3]), fill=water_blue, width=2 if r[0] == 11 else 1)
    outside, draw2, _ = canvas(size, HALF_MAP, "L", 255)
    draw2.polygon(at(edge.exterior.coords), fill=0)
    image.paste(Image.new("RGB", (size, size), "#c3c7bd"), (0, 0), outside.point(lambda v: v * 200 // 255))
    for _, g in counties:
        for q in shapes_of(g):
            draw.line(at(shapely.simplify(q, 10).exterior.coords), fill="#a27fb0", width=5)
    draw.line(at(edge.exterior.coords), fill="#8b4fa3", width=11)
    sheets, k = [], 3000
    for j in range(size // k):
        for i in range(size // k):
            cell = shapely.box(i * k * 10 - HALF_MAP, j * k * 10 - HALF_MAP, (i + 1) * k * 10 - HALF_MAP, (j + 1) * k * 10 - HALF_MAP)
            if land.intersects(cell):
                image.crop((i * k, j * k, i * k + k, j * k + k)).reduce(2).save(f"{out}/x/{j * 4 + i}.webp", quality=78, method=6)
                sheets.append(j * 4 + i)
    half = 5500
    image, draw, at = canvas(4096, half, "RGB", "#dfe3cf")
    areas_on(draw, at)
    for b in B[(abs(B[:, 0]) < half + 60) & (abs(B[:, 1]) < half + 60)]:
        draw.polygon(at(corners(b)), fill="#c5b59b" if b[6] in (HOUSE, SHOP) else "#a8927a")
    style = {0: None, 1: ("#ffffff", 1), 2: ("#ffffff", 2), 3: ("#ffffff", 2), 4: ("#ffffff", 3), 5: ("#fff3c4", 4), 6: ("#ffe08a", 5), 7: ("#ffc05a", 6),
             8: ("#f0896a", 7), 9: ("#5a5f6a", 2), 12: None, 10: (water_blue, 2), 11: (water_blue, 4)}
    for r in sorted((r for r in roads if abs(r[3]).min(0).max() < half + 200), key=lambda r: r[0] if r[0] <= 9 else r[0] - 20):
        if style[r[0]]:
            draw.line(at(r[3]), fill=style[r[0]][0], width=style[r[0]][1], joint="curve")
    image.save(f"{out}/xarita.webp", quality=58, method=6)
    json.dump({"nomlar": list(names), "joylar": places, "tumanlar": [n for n, _ in counties], "bolaklar": chunks, "varaqlar": sheets,
               "chegara": [round(float(v)) for v in np.array(edge.exterior.coords)[:-1].ravel()]},
              open(f"{out}/viloyat.json", "w"), ensure_ascii=False, separators=(",", ":"))
    for f in ("shahar.bin", "shahar.json", "yer.webp"):  # eski ko'rinishdagi fayllar
        if os.path.exists(f"{out}/{f}"):
            os.remove(f"{out}/{f}")
    weigh = sorted(os.path.getsize(f"{out}/b/{f}") for f in os.listdir(f"{out}/b"))
    print("bo'lak", len(chunks), "jami KB", sum(weigh) // 1024, "o'rtacha", sum(weigh) // len(weigh) // 1024, "eng katta", weigh[-1] // 1024)
    for f in ("yollar.bin", "viloyat.json", "xarita.webp"):
        print(f, os.path.getsize(f"{out}/{f}") // 1024, "KB")
    print("varaqlar", len(sheets), sum(os.path.getsize(f"{out}/x/{f}") for f in os.listdir(f"{out}/x")) // 1024, "KB")


# ---- yo'ldosh surati: UTM 43N, piksel 10 m
SHOT = (201000, 4472500, 352000, 4554000)
COGS = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/"


def shoot(raw):
    """Yozdagi eng tiniq besh suratning medianasi: bulut va soyalar yo'qoladi."""
    import urllib.request
    from concurrent.futures import ThreadPoolExecutor

    import rasterio
    from rasterio.windows import from_bounds
    x0, y0, x1, y1 = SHOT
    mx, my = 305000, 4495000
    whole = np.zeros((3, (y1 - y0) // 10, (x1 - x0) // 10), np.uint16)

    def about(p):
        try:
            q = json.load(urllib.request.urlopen(f"{COGS}{p}{p.split('/')[-2]}.json"))["properties"]
            return q.get("eo:cloud_cover", 100), q.get("s2:nodata_pixel_percentage", 100), p
        except (OSError, ValueError, KeyError):
            return 100, 100, p

    def window(job):
        p, band, *box = job
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="2"), \
                rasterio.open(f"/vsicurl/{COGS}{p}{band}.tif") as d:
            return d.read(1, window=from_bounds(*box, d.transform))

    with ThreadPoolExecutor(16) as ex:
        for tile, a, b, c, d in (("BF", x0, my, mx, y1), ("BE", x0, y0, mx, my), ("CF", mx, my, x1, y1), ("CE", mx, y0, x1, my)):
            found = []
            for month in (6, 7, 8, 9):
                url = f"{COGS}?list-type=2&delimiter=/&prefix=sentinel-s2-l2a-cogs/43/T/{tile}/2026/{month}/"
                found += [p for p in re.findall(r"<Prefix>([^<]+/)</Prefix>", urllib.request.urlopen(url).read().decode()) if "/S2" in p]
            best = [p for cloud, empty, p in sorted(ex.map(about, found)) if empty < .1][:5]
            for i, band in enumerate(("B04", "B03", "B02")):
                rows = [(y, min(y + 7000, d)) for y in range(b, d, 7000)]
                parts = list(ex.map(window, [(p, band, a, u, c, v) for u, v in rows for p in best]))
                for k, (u, v) in enumerate(rows):
                    whole[i, (y1 - v) // 10:(y1 - u) // 10, (a - x0) // 10:(c - x0) // 10] = np.median(np.stack(parts[k * len(best):(k + 1) * len(best)]), 0)
            print(tile, best)
    np.save(f"{raw}/s2.npy", whole)


def srgb(v):
    v = np.clip(v, 0, 1)
    return np.where(v < .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)


def read_chunk(path):
    data = open(path, "rb").read()
    n, tn, wn, wp = np.frombuffer(data, "<u4", 4)
    box = np.frombuffer(data, "<u2", n * 5, 16).reshape(5, n).astype(float)
    o = int(16 + n * 10 + tn * 4 + wn * 2 + wp * 4 + n * 4 + tn * 2)
    return data[:o], box * np.array([.05, .05, .05, .05, 1e-4])[:, None]


def tint(job):
    """Bitta bo'lak: binolar uchun tom rangi (5-5-4 bit) va ko'chaga qaragan tomon (2 bit), yer uchun haqiqiy rang."""
    import io

    from PIL import Image, ImageDraw
    from rasterio.warp import transform
    from scipy.ndimage import gaussian_filter, map_coordinates
    path, c, shot = job
    a = np.load(shot, mmap_mode="r")
    n, px = HALF_MAP * 2 // CHUNK, CHUNK // 10
    x0, z0 = c % n * CHUNK - HALF_MAP, c // n * CHUNK - HALF_MAP

    def pixel(x, z):  # o'yin koordinatasidan suratdagi pikselga
        cs, sn = math.cos(TURN), math.sin(TURN)
        u, v = x, -(z - SHIFT)
        lon, lat = LON + (u * cs + v * sn) / KX, LAT + (-u * sn + v * cs) / KY
        e, h = transform("EPSG:4326", "EPSG:32643", lon.ravel(), lat.ravel())
        return np.stack([(SHOT[3] - np.array(h)) / 10 - .5, (np.array(e) - SHOT[0]) / 10 - .5]).reshape(2, *x.shape)

    m = 12
    gx, gz = np.meshgrid(x0 + (np.arange(-m, px + m) + .5) * 10, z0 + (np.arange(-m, px + m) + .5) * 10)
    at = pixel(gx, gz)
    r0, c0 = np.floor(at.min((1, 2))).astype(int) - 4
    r1, c1 = np.ceil(at.max((1, 2))).astype(int) + 5
    r0, c0 = max(r0, 0), max(c0, 0)
    near = a[:, r0:r1, c0:c1].astype(float) / 1e4
    sharp = near + .7 * (near - np.stack([gaussian_filter(q, .9) for q in near]))
    head, (x, z, w, d, turn) = read_chunk(path)
    x, z = x + x0, z + z0
    cs, sn = np.cos(turn), np.sin(turn)
    # OSM'da oddiy bino deb chizilgan masjidlar
    tn, at_kind = int(np.frombuffer(head, "<u4", 1, 4)[0]), len(head) - 3 * len(x)
    at_kind -= 2 * tn
    head = bytearray(head)
    for u, v in MOSQUES:
        for i in np.nonzero(np.maximum(abs((u - x) * cs + (v - z) * sn) - w, abs(-(u - x) * sn + (v - z) * cs) - d) < 3)[0]:
            if head[at_kind + i] in (PUBLIC, FACTORY, SHOP) and w[i] * d[i] > 25:
                head[at_kind + i], head[at_kind + 2 * len(x) + i] = MOSQUE, min(2, head[at_kind + 2 * len(x) + i])
                head[at_kind - len(x) + i] = min(34, head[at_kind - len(x) + i])
    out = np.zeros(len(x), "<u2")
    if len(x):
        s, t = (q.ravel()[:, None] for q in np.meshgrid([-.7, -.35, 0, .35, .7], [-.55, 0, .55]))
        q = pixel(x + s * w * cs - t * d * sn, z + s * w * sn + t * d * cs) - np.array([r0, c0])[:, None, None]
        roof = np.stack([np.median(map_coordinates(k, q, order=1, mode="nearest"), 0) for k in sharp], 1)
        roof = np.maximum(roof, .01)  # soyadagi tom: tiniqlashtirgandan keyin manfiy chiqishi mumkin
        light = roof.mean(1, keepdims=True)
        leaf = (roof[:, 1:2] > roof[:, 0:1] * 1.04) & (roof[:, 1:2] > roof[:, 2:3] * 1.12)  # daraxt soyasidagi tom
        roof = np.where(leaf, np.maximum(light, .13) * np.array([1.05, 1, .92]), roof)
        # 10 m li pikselda tom rangi hovli bilan aralashib xira tortadi: qizil, ko'k va yashil tomlarning rangini tiklaymiz
        warm, cold = np.log(roof[:, 0] / roof[:, 1] / 1.14), np.log(roof[:, 2] / roof[:, 1] / .82)
        vivid = ((warm > .12) | (cold > .2) & (warm < -.05)) & ~leaf[:, 0]
        k = np.where(vivid, 2.6, .6)
        ratio = np.stack([1.14 * np.exp(np.clip(warm * k, -1, 1.25)), np.ones(len(x)), .82 * np.exp(np.clip(cold * k, -.7, 1))], 1)
        roof = np.where(leaf, roof, ratio * light / ratio.mean(1, keepdims=True))
        v = np.round(srgb(np.clip(roof, .03, .75)) * [31, 31, 15]).astype(int)
        p = NEAR.query_nearest(shapely.points(x, z), all_matches=False)
        goal = shapely.get_coordinates(shapely.shortest_line(shapely.points(x, z), NEAR.geometries[p[1]]))[1::2]
        dx, dz = goal[:, 0] - x, goal[:, 1] - z
        u, k = dx * cs + dz * sn, -dx * sn + dz * cs
        side = np.where(abs(k) - d > abs(u) - w, np.where(k > 0, 0, 1), np.where(u > 0, 2, 3))
        out = (v[:, 0] | v[:, 1] << 5 | v[:, 2] << 10 | side << 14).astype("<u2")
    # yer: bino ustiga tushgan piksellar o'rniga yonidagi ochiq yer rangi
    k, size = 4, px + 2 * m
    mask = Image.new("L", (size * k, size * k))
    draw = ImageDraw.Draw(mask)
    for b in zip(x, z, w * 2, d * 2, turn):
        draw.polygon([((u - x0 + m * 10) / 10 * k, (v - z0 + m * 10) / 10 * k) for u, v in corners(b)], fill=255)
    open_ = 1 - np.asarray(mask.resize((size, size), Image.BOX), float) / 255
    open_ = np.clip(open_ * 1.6 - .6, 0, 1) ** 2 + 1e-3
    soil = np.stack([map_coordinates(q, at - np.array([r0, c0])[:, None, None], order=1, mode="nearest") for q in near])
    fill = np.stack([gaussian_filter(q * open_, 3) for q in soil]) / gaussian_filter(open_, 3)
    keep = np.clip(open_, 0, 1)
    soil = soil * keep + np.minimum(fill, .2) * (1 - keep)
    image = Image.fromarray((srgb(soil * 1.35).transpose(1, 2, 0) * 255).astype("uint8")).crop((m - 1, m - 1, m + px + 1, m + px + 1))
    data = io.BytesIO()
    image.save(data, "WEBP", quality=72, method=6)
    raw = out.tobytes()
    with open(path, "wb") as f:
        f.write(bytes(head) + raw[::2] + raw[1::2] + data.getvalue())
    return len(x), np.bincount(out >> 14, minlength=4)


def tint_all(raw, out):
    global NEAR, MOSQUES
    MOSQUES = [p[2:4] for p in json.load(open(f"{out}/viloyat.json"))["joylar"] if "masjid" in p[0].lower()]
    data = open(f"{out}/yollar.bin", "rb").read()
    m, pts = map(int, np.frombuffer(data, "<u4", 2, 4))
    first = np.frombuffer(data, "<i4", m * 2, 16).reshape(-1, 2)
    o = 16 + m * 16 + m * 2
    size = np.frombuffer(data, "<u2", m, o).astype(int)
    step = np.frombuffer(data, "<i2", (pts - m) * 2, o + m * 2).reshape(-1, 2)
    kind = np.frombuffer(data, "u1", m, o + m * 2 + (pts - m) * 4) & 15
    at, lines_ = 0, []
    for i in range(m):
        if 1 <= kind[i] <= 8:
            lines_.append(shapely.LineString(np.concatenate([first[i:i + 1], first[i] + np.cumsum(step[at:at + size[i] - 1], 0)]) * .2))
        at += size[i] - 1
    NEAR = STRtree(lines_)
    jobs = [(f"{out}/b/{f}", int(f[:-4]), f"{raw}/s2.npy") for f in sorted(os.listdir(f"{out}/b"))]
    with mp.get_context("fork").Pool() as pool:
        done = pool.map(tint, jobs, chunksize=4)
    print("bino qismi", sum(q[0] for q in done), "tomonlar", sum(q[1] for q in done), "KB", sum(os.path.getsize(j[0]) for j in jobs) // 1024)


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "yukla":
        fetch(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == "yasa":
        import shapely.ops
        build(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 3 and sys.argv[1] == "yollar":
        fetch_roads(sys.argv[2])
    elif len(sys.argv) == 3 and sys.argv[1] == "surat":
        shoot(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == "rang":
        tint_all(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
