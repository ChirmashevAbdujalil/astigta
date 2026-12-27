"""Andijon shahrini (static/city/) OpenStreetMap ma'lumotidan yasaydi. O'yinni ishga tushirish uchun kerak emas.

Manba: Overture Maps (https://overturemaps.org) ochiq bazasining OpenStreetMap'dan olingan qismi.
Litsenziya: ODbL, xaritada "© OpenStreetMap" yozuvi turishi shart.

Ishlatish:
  pip install numpy pillow shapely pyarrow
  python tools/city.py yukla RAW          # xom ma'lumotni RAW papkasiga oladi (bir marta)
  python tools/city.py yasa RAW static/city

O'yin koordinatasi: markaz — institutning eski bosh binosi. Shahar Bobur shoh ko'chasi o'yindagi yo'l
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

LAT, LON, RADIUS = 40.773954, 72.337124, 5000
TURN, SHIFT = math.radians(47.2), -8.0
KX, KY = 111320 * math.cos(math.radians(LAT)), 111050
# Overture eski nashrlarni o'chirib turadi: yuklanmasa, docs.overturemaps.org dan oxirgi nashr sanasini qo'ying
RELEASE = "overturemaps-us-west-2/release/2026-12-16.0/"
KINDS = {"building": "buildings", "segment": "transportation", "water": "base", "land": "base",
         "land_use": "base", "infrastructure": "base"}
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
    dy, dx = 5300 / KY, 5300 / KX
    for kind, theme in KINDS.items():
        d = ds.dataset(f"{RELEASE}theme={theme}/type={kind}/", filesystem=s3, format="parquet")
        box = (pc.field("bbox", "xmin") < LON + dx) & (pc.field("bbox", "xmax") > LON - dx) & \
              (pc.field("bbox", "ymin") < LAT + dy) & (pc.field("bbox", "ymax") > LAT - dy)
        table = d.to_table(filter=box)
        pq.write_table(table, f"{raw}/{kind}.parquet")
        print(kind, table.num_rows)


def to_game(a):
    x, y = (a[:, 0] - LON) * KX, (a[:, 1] - LAT) * KY
    c, s = math.cos(TURN), math.sin(TURN)
    return np.stack([x * c - y * s, -(x * s + y * c) + SHIFT], 1)


def load(raw, kind, cols):
    import pyarrow.parquet as pq
    rows = pq.read_table(f"{raw}/{kind}.parquet", columns=["geometry", "sources", *cols]).to_pylist()
    rows = [r for r in rows if r["sources"] and r["sources"][0]["dataset"] == "OpenStreetMap"]
    geo = shapely.transform(shapely.from_wkb([r["geometry"] for r in rows]), to_game)
    return rows, geo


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


def lines(g):
    return [q for q in getattr(g, "geoms", [g]) if q.geom_type == "LineString" and q.length > .5]


def build(raw, out):
    from PIL import Image, ImageDraw, ImageFilter
    os.makedirs(out, exist_ok=True)
    disc = shapely.Point(0, 0).buffer(RADIUS + 150)
    title = lambda r: ((r["names"] or {}).get("primary") or "").strip()

    # ---- yo'llar
    rows, geo = load(raw, "segment", ["class", "subtype", "names", "connectors", "access_restrictions"])
    names, roads = [""], []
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
        name = re.sub(r"(?<=\w)['’`ʻʼ]", "‘", title(r))
        if name and name not in names:
            names.append(name)
        at = sorted({0., 1., *(round(c["at"], 6) for c in r["connectors"] or [])})
        for u, v in zip(at, at[1:]):  # chorrahalarda bo'linadi: mashinalar burila oladi
            q = shapely.ops.substring(g, u, v, normalized=True)
            if q.geom_type != "LineString" or not q.intersects(disc):
                continue
            for part in lines(shapely.simplify(q, .25).intersection(disc).difference(ZONES)):
                roads.append((kind, one, names.index(name) if name else 0, np.array(part.coords)))
    rows, geo = load(raw, "water", ["class", "names"])
    pools = []
    for r, g in zip(rows, geo):
        for q in getattr(g, "geoms", [g]):
            q = q.intersection(disc).difference(ZONES)
            if q.geom_type == "Polygon" and q.area > 30:
                pools.append([round(float(v), 1) for v in np.array(shapely.simplify(q, .6).exterior.coords)[:-1].ravel()])
            for part in lines(q):
                kind = RIVER if r["class"] == "river" else CANAL
                roads.append((kind, 0, 0, np.array(shapely.simplify(part, .6).coords)))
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
    rows, geo = load(raw, "building", ["class", "subtype", "num_floors", "height", "names"])
    keep = (shapely.distance(geo, shapely.Point(0, 0)) <= RADIUS) & ~shapely.intersects(geo, ZONES)
    rows, geo = [r for r, k in zip(rows, keep) if k], geo[keep]
    with mp.Pool() as pool:
        parts = pool.map(rects, shapely.to_wkb(geo), chunksize=400)
    use_rows, use_geo = load(raw, "land_use", ["class", "subtype", "names"])
    centre = shapely.centroid(geo)
    inside = {}
    tree = STRtree(use_geo)
    for i, j in zip(*tree.query(centre, predicate="within")):
        c = use_rows[j]["class"]
        if c in ("industrial", "works", "railway"):
            inside.setdefault(int(i), "industrial")
        elif use_rows[j]["subtype"] in ("education", "medical"):
            inside[int(i)] = "public"
    major = STRtree([shapely.LineString(p) for k, _, _, p in roads if k in (6, 7)])
    near = np.zeros(len(geo), bool)
    near[np.unique(major.query(geo, predicate="dwithin", distance=17)[0])] = True
    B = []
    for i, (r, R) in enumerate(zip(rows, parts)):
        if not R:
            continue
        seed = zlib.crc32(shapely.to_wkb(centre[i])) & 255
        area, (L, W) = geo[i].area, max(((q[2], q[3]) for q in R), key=lambda q: q[0] * q[1])
        floors, k, use = r["num_floors"], r["class"], inside.get(i)
        if k == "mosque" or r["subtype"] == "religious":
            kind, floors = MOSQUE, floors or 2
        elif k in ("greenhouse", "roof"):
            kind, floors = CANOPY, 1
        elif k == "apartments" or (use is None and len(R) <= 3 and area > 330 and 9 < W < 18 and L > 27):
            kind, floors = FLATS, floors or (4 if seed < 150 else 5)
        elif r["subtype"] in ("education", "medical", "civic", "entertainment") or use == "public":
            kind, floors = PUBLIC, floors or (3 if area > 500 else 2 if area > 200 else 1)
        elif use == "industrial" or k in ("industrial", "warehouse", "silo") or area > 1800:
            kind, floors = FACTORY, floors or (2 if area > 250 else 1)
        elif near[i] or r["subtype"] == "commercial":
            kind, floors = SHOP, floors or (2 if seed > 120 or area > 500 else 1)
        elif area > 420:
            kind, floors = PUBLIC, floors or 2
        else:
            kind, floors = HOUSE, floors or (2 if seed > 222 else 1)
        h = r["height"] or floors * (3.6 if kind == FACTORY else 3.3 if kind in (SHOP, PUBLIC) else 3.0) + (.4 + (seed & 7) * .09 if kind == HOUSE else .9)
        for x, z, w, d, a in R:
            B.append((x, z, w, d, a, h, kind, seed, min(floors, 60)))
    B = np.array(B)
    # ko'cha o'qi ustiga chiqib qolgan bo'laklarni olib tashlaymiz: aks holda mashina o'ta olmaydi
    corner = np.array([(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)])
    cs, sn = np.cos(B[:, 4])[:, None], np.sin(B[:, 4])[:, None]
    u, v = corner[:, 0] * B[:, 2:3], corner[:, 1] * B[:, 3:4]
    blocks = shapely.polygons(np.stack([B[:, 0:1] + u * cs - v * sn, B[:, 1:2] + u * sn + v * cs], 2))
    over = STRtree(blocks).query([shapely.LineString(p) for k, _, _, p in roads if 3 <= k <= 8], predicate="dwithin", distance=1.35)[1]
    fine = np.ones(len(B), bool)
    fine[over] = False
    B, blocks = B[fine], blocks[fine]
    print("ko'cha ustidagi bo'laklar", int((~fine).sum()))
    print("bino", len(geo), "qism", len(B), "turlar", np.bincount(B[:, 6].astype(int)))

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
        for what, step, off in plan:
            for side in (-1, 1):
                t = 18. if what == 3 else step * (.3 + rng.random() * .5)
                if what == 3 and side < 0 and kind < 7:
                    continue
                while t < line.length - 5:
                    a, b = line.interpolate(t - .5), line.interpolate(t + .5)
                    dx, dz = b.x - a.x, b.y - a.y
                    s = math.hypot(dx, dz) or 1
                    nx, nz = -dz / s * side, dx / s * side
                    spots.append(((a.x + b.x) / 2 + nx * (w + off), (a.y + b.y) / 2 + nz * (w + off), what, math.atan2(-nx, -nz)))
                    t += step if what == 3 else step * (.8 + rng.random() * .4)
    land_rows, land_geo = load(raw, "land", ["class"])
    areas = [*zip(use_rows, use_geo), *zip(land_rows, land_geo)]
    for r, g in areas:
        space = {"park": 85, "theme_park": 95, "forest": 60, "wood": 60, "cemetery": 260, "grass": 300}.get(r["class"])
        if space and g.area > 200:
            n = min(6000, int(g.area / space))
            a = rng.random((n, 2)) * [g.bounds[2] - g.bounds[0], g.bounds[3] - g.bounds[1]] + [g.bounds[0], g.bounds[1]]
            spots += [(x, z, 1, 0.) for x, z in a[shapely.contains_xy(g, a[:, 0], a[:, 1])]]
    T = np.array(spots)
    points = shapely.points(T[:, 0], T[:, 1])
    bad = (np.hypot(T[:, 0], T[:, 1]) > RADIUS + 100) | shapely.intersects(points, ZONES)
    bad[walls.query(points, predicate="dwithin", distance=.9)[0]] = True
    lanes = STRtree([q.buffer(w + .3) for q, w, r in zip(shapes, half_width, roads) if r[0] not in (0, LINK)])
    bad[lanes.query(points, predicate="within")[0]] = True
    T = T[~bad]
    print("daraxt va chiroq", np.bincount(T[:, 2].astype(int)))

    # ---- nomli joylar: belgisi eng yaqin yo'l chetida turadi
    street = [i for i, r in enumerate(roads) if 3 <= r[0] <= 7 and half_width[i] > 2]
    street_tree = STRtree([shapely.LineString(roads[i][3]) for i in street])
    group = {"park": "Bog‘", "theme_park": "Bog‘", "water_park": "Bog‘", "stadium": "Sport", "hospital": "Shifoxona", "clinic": "Shifoxona",
             "doctors": "Shifoxona", "university": "Ta’lim", "college": "Ta’lim", "school": "Ta’lim", "kindergarten": "Ta’lim", "retail": "Bozor",
             "industrial": "Zavod", "works": "Zavod", "railway": "Vokzal", "cemetery": "", "military": ""}
    places, seen = [], set()
    sources = [(r, g, group.get(r["class"], "")) for r, g in zip(use_rows, use_geo)]
    sources += [(r, g, {"religious": "Masjid", "medical": "Shifoxona", "education": "Ta’lim", "entertainment": "Dam olish", "civic": "Idora", "commercial": "Savdo"}.get(r["subtype"], "Joy"))
                for r, g in zip(rows, geo) if r["names"]]
    infra, infra_geo = load(raw, "infrastructure", ["class", "subtype", "names"])
    sources += [(r, g, "Bekat") for r, g in zip(infra, infra_geo) if r["class"] in ("bus_station",) and r["names"]]
    for r, g, kind in sources:
        n, c = title(r), g.centroid
        if n in SKIP or sum(q.isalpha() for q in n) < 4 or n.endswith("-uy"):
            continue
        n = latin(n)
        if not kind or n in seen or c.distance(shapely.Point(0, 0)) > RADIUS or g.intersects(ZONES):
            continue
        seen.add(n)
        i = street_tree.nearest(c)
        width, line = half_width[street[i]], shapes[street[i]]
        t = line.project(c)
        q, u = line.interpolate(t), line.interpolate(min(t + 1, line.length))
        v = line.interpolate(max(t - 1, 0))
        dx, dz = u.x - v.x, u.y - v.y
        s = math.hypot(dx, dz) or 1
        side = 1 if (c.x - q.x) * -dz + (c.y - q.y) * dx > 0 else -1
        places.append([n, kind, *(round(v) for v in (c.x, c.y)), *(round(v, 1) for v in (q.x, q.y)), round(math.atan2(-dz * side / s, dx * side / s), 2), round(float(width), 1)])
    places.sort(key=lambda p: math.hypot(p[2], p[3]))
    print("joylar", len(places))

    # ---- bitta ikkilik fayl: binolar 500 metrli kataklar bo'yicha
    n, half = 22, 5500
    tile = ((B[:, 1] + half) // 500 * n + (B[:, 0] + half) // 500).astype(int)
    B = B[np.argsort(tile, kind="stable")]
    total = sum(len(r[3]) for r in roads)
    head = np.array([1, len(B), len(roads), total, len(T), half], "<u4")
    with open(f"{out}/shahar.bin", "wb") as f:
        for a in (head,
                  np.round((B[:, 0] + half) * 5).astype("<u2"), np.round((B[:, 1] + half) * 5).astype("<u2"),
                  np.round(B[:, 2] * 10).astype("<u2"), np.round(B[:, 3] * 10).astype("<u2"), np.round(B[:, 4] * 1e4).astype("<u2"),
                  np.array([r[2] for r in roads], "<u2"), np.array([len(r[3]) for r in roads], "<u2"),
                  np.round(np.concatenate([r[3] for r in roads]) * 5).astype("<i2"),
                  np.round((T[:, 0] + half) * 5).astype("<u2"), np.round((T[:, 1] + half) * 5).astype("<u2"),
                  np.round(np.minimum(B[:, 5], 63) * 4).astype("u1"), B[:, 6].astype("u1"), B[:, 7].astype("u1"), B[:, 8].astype("u1"),
                  np.array([r[0] | (16 if r[1] else 0) for r in roads], "u1"), np.round(half_width * 10).astype("u1"),
                  T[:, 2].astype("u1"), np.round(T[:, 3] % (2 * math.pi) * 40).astype("u1")):
            f.write(a.tobytes())
    json.dump({"nomlar": names, "joylar": places, "suv": pools}, open(f"{out}/shahar.json", "w"), ensure_ascii=False, separators=(",", ":"))

    # ---- yer rangi va xarita rasmi
    def canvas(size, colour):
        im = Image.new("RGB", (size, size), colour)
        return im, ImageDraw.Draw(im), lambda a: [((x + half) / (2 * half) * size, (z + half) / (2 * half) * size) for x, z in a]

    def corners(b):
        c, s = math.cos(b[4]), math.sin(b[4])
        return [(b[0] + u * b[2] / 2 * c - v * b[3] / 2 * s, b[1] + u * b[2] / 2 * s + v * b[3] / 2 * c) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    def polygons(draw, at, colours):
        for r, g in areas:
            colour = colours.get(r["class"])
            for q in getattr(g, "geoms", [g]):
                if colour and q.geom_type == "Polygon":
                    draw.polygon(at(q.exterior.coords), fill=colour)

    size = 2048
    built, draw, at = canvas(size, 0)
    for b in B:
        draw.polygon(at(corners(b)), fill="#ffffff")
    dense = np.minimum(1, np.asarray(built.convert("L").filter(ImageFilter.GaussianBlur(9)), float) / 255 * 3.2)[..., None]
    # shahar tashqarisi: dalalar
    fx, fz = np.meshgrid(np.arange(size), np.arange(size))
    u, v = (fx * .8 + fz * .6) // 34, (fz * .8 - fx * .6) // 15
    h = np.sin(u * 127.1 + v * 311.7) * 43758.5453
    h = (h - np.floor(h))[..., None]
    field = np.array([106, 122, 70]) * (1 - h) + np.array([142, 134, 92]) * h
    ground = Image.fromarray((field * (1 - dense) + np.array([146, 136, 112]) * dense).astype("uint8"))
    green = {"grass": "#6f8a4c", "park": "#668646", "forest": "#5b7a40", "wood": "#5b7a40", "grassland": "#7a9153", "cemetery": "#80885c",
             "pitch": "#5f9150", "stadium": "#8a8a72", "theme_park": "#6f8a4c"}
    polygons(ImageDraw.Draw(ground), at, green)
    ground.filter(ImageFilter.GaussianBlur(.8)).save(f"{out}/yer.webp", quality=72, method=6)
    image, draw, at = canvas(size * 2, "#dfe3cf")
    polygons(draw, at, {**{k: "#a9cd86" for k in green}, "cemetery": "#b9c6a2", "pitch": "#8fc98a", "stadium": "#e0b9a4", "school": "#f0e2b6",
                        "university": "#ffdf8a", "college": "#f0e2b6", "hospital": "#f3c9c4", "industrial": "#d5d2dc", "retail": "#f5d3b0"})
    for p in pools:
        draw.polygon(at(np.array(p).reshape(-1, 2)), fill="#7db8e8")
    for b in B:
        draw.polygon(at(corners(b)), fill="#c5b59b" if b[6] in (HOUSE, SHOP) else "#a8927a")
    style = {0: None, 1: ("#ffffff", 1), 2: ("#ffffff", 2), 3: ("#ffffff", 2), 4: ("#ffffff", 3), 5: ("#fff3c4", 4), 6: ("#ffe08a", 5), 7: ("#ffc05a", 6),
             8: ("#f0896a", 7), 9: ("#5a5f6a", 2), 12: None, 10: ("#7db8e8", 2), 11: ("#7db8e8", 4)}
    for r in sorted(roads, key=lambda r: r[0] if r[0] <= 9 else r[0] - 20):
        if style[r[0]]:
            draw.line(at(r[3]), fill=style[r[0]][0], width=style[r[0]][1], joint="curve")
    image.save(f"{out}/xarita.webp", quality=58, method=6)
    for n in sorted(os.listdir(out)):
        print(n, os.path.getsize(f"{out}/{n}") // 1024, "KB")


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "yukla":
        fetch(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == "yasa":
        import shapely.ops
        build(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
