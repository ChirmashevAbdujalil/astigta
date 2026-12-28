"""Uylari hech bir ochiq xaritada chizilmagan qishloqlarda uylar qayerda turganini yo'ldosh suratidan topadi.
O'yinni ishga tushirish uchun kerak emas.

Uylari chizilgan tumanlarda (Qo'rg'ontepa, Jalaquduq, Xo'jaobod, Buloqboshi, Paxtaobod, Andijon shahri) model
"10 metrli pikselning qancha qismi tom" degan savolga o'rganadi, keyin butun viloyatga javob beradi.
Surat: Copernicus Sentinel-2 (2026-yil yozi, 10 m), sentinel-cogs ochiq arxivi.

  pip install numpy scipy scikit-learn rasterio shapely pyarrow
  python tools/uylar.py surat RAW          # yana ikki kanal: B08 va B11, RAW/s2x.npy
  python tools/uylar.py orgat RAW          # RAW/uylar.npy: tom ulushi, 0..255 ("city.py yasa" shuni o'qiydi)
  python tools/uylar.py orgat RAW "Qo‘rg‘ontepa tumani"   # sinov: shu tumanni modelga ko'rsatmaydi
Avval "city.py yukla" va "city.py surat" bajarilgan bo'lishi kerak.
"""
import json
import math
import multiprocessing as mp
import re
import sys
import urllib.request

import city
import numpy as np
import shapely
from shapely import STRtree

X0, Y0, X1, Y1 = city.SHOT
H, W = (Y1 - Y0) // 10, (X1 - X0) // 10
FULL = ["Qo‘rg‘ontepa tumani", "Jalaquduq tumani", "Xo‘jaobod tumani", "Buloqboshi tumani", "Paxtaobod tumani", "Andijon shahri"]


def shoot(raw):
    """city.shoot kabi: eng tiniq besh suratning medianasi, faqat infraqizil kanallar."""
    from concurrent.futures import ThreadPoolExecutor

    import rasterio
    from rasterio.enums import Resampling
    from rasterio.windows import from_bounds
    whole = np.zeros((2, H, W), np.uint16)

    def about(p):
        try:
            q = json.load(urllib.request.urlopen(f"{city.COGS}{p}{p.split('/')[-2]}.json", timeout=20))["properties"]
            return q.get("eo:cloud_cover", 100), q.get("s2:nodata_pixel_percentage", 100), p
        except (OSError, ValueError, KeyError):
            return 100, 100, p

    def window(job):
        p, band, a, b, c, d = job
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="2"), \
                rasterio.open(f"/vsicurl/{city.COGS}{p}{band}.tif") as f:
            return f.read(1, window=from_bounds(a, b, c, d, f.transform), out_shape=((d - b) // 10, (c - a) // 10), resampling=Resampling.bilinear)

    mx, my = 305000, 4495000
    with ThreadPoolExecutor(16) as ex:
        for tile, a, b, c, d in (("BF", X0, my, mx, Y1), ("BE", X0, Y0, mx, my), ("CF", mx, my, X1, Y1), ("CE", mx, Y0, X1, my)):
            found = []
            for month in (6, 7, 8, 9):
                url = f"{city.COGS}?list-type=2&delimiter=/&prefix=sentinel-s2-l2a-cogs/43/T/{tile}/2026/{month}/"
                found += [p for p in re.findall(r"<Prefix>([^<]+/)</Prefix>", urllib.request.urlopen(url).read().decode()) if "/S2" in p]
            best = [p for _, empty, p in sorted(ex.map(about, found)) if empty < .1][:5]
            rows = [(y, min(y + 7000, d)) for y in range(b, d, 7000)]
            for i, band in enumerate(("B08", "B11")):
                parts = list(ex.map(window, [(p, band, a, u, c, v) for u, v in rows for p in best]))
                for k, (u, v) in enumerate(rows):
                    whole[i, (Y1 - v) // 10:(Y1 - u) // 10, (a - X0) // 10:(c - X0) // 10] = np.median(np.stack(parts[k * len(best):(k + 1) * len(best)]), 0)
            print(tile, len(best))
    np.save(f"{raw}/s2x.npy", whole)


def utm(a):
    from rasterio.warp import transform
    return np.stack(transform("EPSG:4326", "EPSG:32643", a[:, 0], a[:, 1]), 1)


def prepare(raw):
    """Chizilgan binolar ulushi va tumanlar raqami, suratdagi piksellarda."""
    import pyarrow.parquet as pq
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    geo = shapely.transform(shapely.from_wkb(pq.read_table(f"{raw}/building.parquet", columns=["geometry"])["geometry"].to_numpy(zero_copy_only=False)), utm)
    box, k, roofs = shapely.bounds(geo), 4, np.zeros((H, W), np.float32)
    for a in range(0, H, 815):
        h = min(815, H - a)
        part = geo[(box[:, 1] < Y1 - a * 10) & (box[:, 3] > Y1 - (a + h) * 10)]
        if len(part):
            roofs[a:a + h] = rasterize(part, (h * k, W * k), transform=from_origin(X0, Y1 - a * 10, 10 / k, 10 / k), dtype="uint8").reshape(h, k, W, k).mean((1, 3))
    counties, _ = city.region(raw)
    c, s = np.cos(city.TURN), np.sin(city.TURN)

    def back(a):  # o'yin koordinatasidan suratga
        u, v = a[:, 0], -(a[:, 1] - city.SHIFT)
        return utm(np.stack([city.LON + (u * c + v * s) / city.KX, city.LAT + (-u * s + v * c) / city.KY], 1))
    which = rasterize([(shapely.transform(g, back), i + 1) for i, (_, g) in enumerate(counties)], (H, W), transform=from_origin(X0, Y1, 10, 10), dtype="uint8")
    return roofs, which, [n for n, _ in counties]


def signs(i):
    """Tuman piksellarining belgilari: rang, o'simlik, quruqlik va atrofining notekisligi."""
    from scipy.ndimage import gaussian_filter
    mine = WHICH == i
    r, c = np.nonzero(mine)
    s = slice(max(r.min() - 30, 0), r.max() + 30), slice(max(c.min() - 30, 0), c.max() + 30)
    red, green, blue, near, short = bands = np.concatenate([S2[(slice(None), *s)], S2X[(slice(None), *s)]]).astype(np.float32) / 1e4
    leaf, dry = (near - red) / (near + red + 1e-4), (short - near) / (short + near + 1e-4)
    out = [*bands, leaf, dry]
    for x in ((red + green + blue) / 3, leaf, dry):
        for k in (1.2, 3, 8):
            m = gaussian_filter(x, k)
            out += [m, np.sqrt(np.maximum(gaussian_filter(x * x, k) - m * m, 0))]
        out.append(x - gaussian_filter(x, 1.5))
    mine = mine[s]
    return np.stack([q[mine] for q in out], 1), ROOFS[s][mine], s, mine


def sample(i):
    f, y, *_ = signs(i)
    rng, some = np.random.default_rng(i), 60000
    yes, no = np.flatnonzero(y > .02), np.flatnonzero(y <= .02)
    a, b = rng.choice(yes, min(some, len(yes)), False), rng.choice(no, min(some, len(no)), False)
    k = np.concatenate([a, b])
    return f[k], y[k], np.concatenate([np.full(len(a), len(yes) / len(a)), np.full(len(b), len(no) / len(b))])


def guess(i):
    f, y, s, mine = signs(i)
    return i, s, mine, np.clip(MODEL.predict(f), 0, 1), y


def learn(raw, hidden=None):
    global S2, S2X, ROOFS, WHICH, MODEL
    from sklearn.ensemble import HistGradientBoostingRegressor
    from threadpoolctl import threadpool_limits
    S2, S2X = np.load(f"{raw}/s2.npy", mmap_mode="r"), np.load(f"{raw}/s2x.npy", mmap_mode="r")
    ROOFS, WHICH, names = prepare(raw)
    fork = mp.get_context("fork")
    with fork.Pool(3) as pool:
        x, y, w = (np.concatenate(q) for q in zip(*pool.map(sample, [names.index(n) + 1 for n in FULL if n != hidden])))
    MODEL = HistGradientBoostingRegressor(max_iter=160, max_leaf_nodes=63, learning_rate=.08).fit(x, y, sample_weight=w)
    print("o'rgandi", len(x), flush=True)
    whole = np.zeros((H, W), "u1")
    with threadpool_limits(4):
        for i, n in enumerate(names):
            if hidden and n != hidden:
                continue
            _, s, mine, p, y = guess(i + 1)
            whole[s][mine] = np.round(p * 255)
            print(f"{n}: tom {p.sum() / 1e4:.2f} km2, chizilgani {y.sum() / 1e4:.2f}", "o'xshashlik %.2f" % np.corrcoef(p, y)[0, 1] if n in FULL else "", flush=True)
    np.save(f"{raw}/uylar{'-sinov' if hidden else ''}.npy", np.stack([whole, np.round(ROOFS * 255).astype("u1")]))


def nuqtalar(field):
    """Suratda tom ko'ringan, lekin chizilmagan piksellar markazi (o'yin koordinatasi): mahalla qayerda ekanini bilish uchun."""
    from rasterio.warp import transform
    want, have = field
    r, c = np.nonzero((want > 76) & (have < 13))
    lon, lat = transform("EPSG:32643", "EPSG:4326", X0 + c * 10. + 5, Y1 - r * 10. - 5)
    return city.to_game(np.stack([lon, lat], 1))


def place(field, roads, half, land, taken, closed):
    """Tom ulushi bor, lekin bino chizilmagan joylarga uylar qo'yadi: [x, z, uzunlik, eni, burchak, katta binomi, urug'].

    field: learn() natijasi; taken: chizilgan binolar; closed: uy tushmaydigan joylar (suv, institut hududi).
    Mahallalar ko'cha bo'ylab hovli-hovli teriladi (tools/mahalla.py), ko'chadan uzoqdagi yakka uylar suratdagi o'rnida qoladi.
    Ikkinchi natija: tor ko'chalar qo'shilgan yo'llar ro'yxati."""
    import mahalla
    from rasterio.warp import transform
    from scipy.ndimage import distance_transform_edt, find_objects, gaussian_filter, label, map_coordinates, maximum_filter
    want, have = field.astype(np.float32) / 255
    rng = np.random.default_rng(3)
    bare = gaussian_filter(have, 6) < .4 * gaussian_filter(want, 6)
    need = np.where(bare, np.maximum(want - have, 0), 0)
    need[want < .07] = 0
    print("tom yetishmaydigan joy: %.1f km2" % (need.sum() / 1e4))
    homes, around = [], np.stack(np.meshgrid([-1, 0, 1], [-1, 0, 1], indexing="ij")).reshape(2, 9, 1)
    need[:2] = need[-2:] = need[:, :2] = need[:, -2:] = 0
    # katta yaxlit tomlar: zavod, omborxona, maktab, bozor
    halls, (marks, _) = [], label(gaussian_filter(need, .8) > .42)
    for i, s in enumerate(find_objects(marks)):
        mine = marks[s] == i + 1
        if not 9 <= mine.sum() <= 900:
            continue
        r, c = np.nonzero(mine)
        q = shapely.union_all(shapely.box(c * 10., -r * 10. - 10, c * 10. + 10, -r * 10.)).buffer(-1)
        hull = shapely.minimum_rotated_rectangle(q)
        if mine.sum() * 100 < .62 * hull.area:
            continue
        halls.append(shapely.transform(hull, lambda a: a + [X0 + s[1].start * 10, Y1 - s[0].start * 10]))
        need[s][mine] = 0
    need[:] = np.where(gaussian_filter((need == 0).astype(np.float32), .6) > .8, 0, need)

    # ---- mahallalar: tor ko'chalar va hovlilar qatori
    co, si = math.cos(city.TURN), math.sin(city.TURN)

    def pixel(p):
        u, v = p[:, 0], -(p[:, 1] - city.SHIFT)
        q = utm(np.stack([city.LON + (u * co + v * si) / city.KX, city.LAT + (-u * si + v * co) / city.KY], 1))
        return np.stack([(Y1 - q[:, 1]) / 10 - .5, (q[:, 0] - X0) / 10 - .5])
    smooth = gaussian_filter(need, 1.3)
    dense = lambda p: map_coordinates(smooth, pixel(p), order=1)
    roads = mahalla.promote(roads, dense)
    half = [city.HALF[mahalla.LANE] if r[0] == mahalla.LANE else h for r, h in zip(roads, half)]

    def game(q):
        lon, lat = transform("EPSG:32643", "EPSG:4326", X0 + (q[:, 1] + .5) * 10, Y1 - (q[:, 0] + .5) * 10)
        return city.to_game(np.stack([lon, lat], 1))

    def grow(added, cuts):
        nonlocal roads, half
        roads, was = city.split_roads(roads + added, cuts)
        half = [[*half, *(city.HALF[r[0]] for r in added)][i] for i in was]
        return round(sum(shapely.LineString(q[3]).length for q in added) / 1000)
    # avval oddiy tor ko'chalar, keyin ular yetmagan to'dalar, oxirida yakka uylarga yo'lak
    for cap, least in ((0, 0), (300, 3), (900, 3), (2500, 3), (500, 1)):
        far = mahalla.reach(roads, need, pixel, game, taken, closed, cap, least) if cap else ([], {})
        km = grow(*far)
        inner = mahalla.lanes(roads, half, dense, land, taken, closed, 1 if least == 1 else 3)
        print("uzoq to'dalarga ko'cha", len(far[0]), "km", km, "tor ko'chalar", len(inner[0]), "km", grow(*inner), flush=True)
    rows = mahalla.yards(roads, half, dense, land, taken, closed, rng)
    # qator turgan joylar band: qolgan yakka uylar faqat ulardan va ko'chalardan uzoqda
    busy = np.ones(need.shape, bool)
    r, q = np.round(pixel(rows[0][:, :2])).astype(int)
    busy[np.clip(r, 0, H - 1), np.clip(q, 0, W - 1)] = False
    need[distance_transform_edt(busy) < 3.6] = 0
    for turn in range(7):
        m = gaussian_filter(need, .7)
        r, c = np.nonzero((m == maximum_filter(m, 3)) & (m > (.16 if turn < 3 else .11)))
        near = (around[0] + r, around[1] + c)
        w = need[near] + 1e-6
        mass = w.sum(0) * 100
        area = np.clip(np.exp(rng.normal(math.log(125), .42, len(r))), 48, np.clip(mass, 60, 260))
        w /= w.sum(0)
        homes.append(np.stack([X0 + (c + (w * around[1]).sum(0) + .5) * 10, Y1 - (r + (w * around[0]).sum(0) + .5) * 10, area], 1))
        np.subtract.at(need, near, w * area / 100)
        np.maximum(need, 0, out=need)
    homes = np.concatenate(homes)
    lon, lat = transform("EPSG:32643", "EPSG:4326", homes[:, 0], homes[:, 1])
    at = city.to_game(np.stack([lon, lat], 1))
    ok = shapely.contains_xy(land, at[:, 0], at[:, 1])
    at, area = at[ok], homes[ok, 2]

    # ---- ko'chaga qaratish
    street = [i for i, r in enumerate(roads) if 1 <= r[0] <= 7]
    shapes = np.array([shapely.LineString(roads[i][3]) for i in street])
    wide = np.array([half[i] for i in street])
    (k, j), gap = STRtree(shapes).query_nearest(shapely.points(at), return_distance=True, all_matches=False)
    order = np.empty(len(at), int)
    order[k] = np.arange(len(k))
    j, gap = j[order], gap[order]
    line, p = shapes[j], shapely.points(at)
    t = shapely.line_locate_point(line, p)
    a, b = (shapely.get_coordinates(shapely.line_interpolate_point(line, np.clip(t + s, 0, shapely.length(line)))) for s in (-1.5, 1.5))
    foot = shapely.get_coordinates(shapely.line_interpolate_point(line, t))
    d = b - a
    d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    side = np.sign((at[:, 0] - foot[:, 0]) * -d[:, 1] + (at[:, 1] - foot[:, 1]) * d[:, 0])
    side[side == 0] = 1
    out = np.stack([-d[:, 1] * side, d[:, 0] * side], 1)
    seed = rng.integers(0, 256, len(at))
    wing = (area > 88) & (rng.random(len(at)) < .75)  # hovlini o'ragan ikkinchi qanot
    main = np.where(wing, area * (.52 + rng.random(len(at)) * .12), area)
    deep = np.clip(np.sqrt(main / (1.7 + rng.random(len(at)) * .9)), 5.2, 8.5)
    long = main / deep
    along = np.where(rng.random(len(at)) < .7, 0, 1)  # qolganlari ko'chaga yon tomoni bilan turadi
    thick = np.where(along == 0, deep, long)
    front = wide[j] + 2.2 + thick / 2
    first = gap < front + 8
    at = at + out * np.where(first, front - gap, 0)[:, None]
    turn = (np.arctan2(d[:, 1], d[:, 0]) + along * math.pi / 2) % math.pi

    # ---- ikkinchi qanot uyning bir chetidan hovli ichkarisiga ketadi
    cs, sn, hand = np.cos(turn), np.sin(turn), np.where(seed & 1, 1, -1)
    back = np.where(out[:, 0] * -sn + out[:, 1] * cs >= 0, 1, -1)
    w2 = np.clip(deep * .85, 4.6, 7)
    l2 = np.maximum(area - main, 25) / w2
    u, v = hand * (long - w2) / 2, back * (deep + l2) / 2
    extra = np.flatnonzero(wing)
    base = np.stack([at[:, 0], at[:, 1], long, deep, turn], 1)
    more = np.stack([at[:, 0] + u * cs - v * sn, at[:, 1] + u * sn + v * cs, w2, l2, turn], 1)[extra]
    big = np.empty((0, 5))
    if halls:
        q = shapely.get_coordinates(np.array(halls)).reshape(-1, 5, 2)
        q = city.to_game(np.stack(transform("EPSG:32643", "EPSG:4326", q[..., 0].ravel(), q[..., 1].ravel()), 1)).reshape(-1, 5, 2)
        a, b = q[:, 1] - q[:, 0], q[:, 2] - q[:, 1]
        big = np.stack([*q[:, :4].mean(1).T, np.hypot(*a.T), np.hypot(*b.T), np.arctan2(a[:, 1], a[:, 0]) % math.pi], 1)
        # 10 metrli pikselda kvadratga yaqin binoning burchagi bilinmaydi: ko'chaga parallel qilamiz
        k, i = STRtree(shapes).query_nearest(shapely.points(big[:, :2]), all_matches=False)
        t = shapely.line_locate_point(shapes[i], shapely.points(big[k, :2]))
        u, v = (shapely.get_coordinates(shapely.line_interpolate_point(shapes[i], np.maximum(t + s, 0))) for s in (-2, 2))
        square = np.maximum(big[k, 2], big[k, 3]) < 1.7 * np.minimum(big[k, 2], big[k, 3])
        big[k[square], 4] = np.arctan2(v[square, 1] - u[square, 1], v[square, 0] - u[square, 0]) % math.pi
        big = big[shapely.contains_xy(land, big[:, 0], big[:, 1])]
    every = np.concatenate([big, rows[0], base, more])
    n, m, k = len(big), len(base), len(rows[0])
    parent = np.concatenate([np.full(n, -1), np.where(rows[2] < 0, -1, n + rows[2]), np.full(m, -1), n + k + extra])
    rank = np.concatenate([np.zeros(n), rows[1], np.where(first, 4, 5), np.full(len(extra), 6)])
    seeds = np.concatenate([rng.integers(0, 256, n), rows[3], seed, seed[extra]])

    # ---- yo'l, suv va boshqa uy ustiga tushganini olib tashlaymiz
    box = city.plates(*every.T)
    ok = np.ones(len(every), bool)
    lanes = [(r[3], h) for r, h in zip(roads, half) if r[0] != city.LINK]
    ok[STRtree(box).query(shapely.buffer([shapely.LineString(p) for p, _ in lanes], [h + .7 for _, h in lanes]), predicate="intersects")[1]] = False
    for other, away in ((taken, 1.2), (closed, 2)):
        ok[STRtree(other).query(box, predicate="dwithin", distance=away)[0]] = False
    thin = city.plates(*every[:, :2].T, every[:, 2] - .2, every[:, 3] - .2, every[:, 4])  # qatordagi uylar devor-devor turadi
    a, b = STRtree(thin).query(thin, predicate="intersects")
    order = np.argsort(rank, kind="stable")
    rank[order] = np.arange(len(order))
    pairs = {}
    for u, v in zip(a.tolist(), b.tolist()):
        if rank[v] < rank[u] and parent[u] != v:
            pairs.setdefault(u, []).append(v)
    for u in order.tolist():
        if ok[u] and (parent[u] >= 0 and not ok[parent[u]] or any(ok[v] for v in pairs.get(u, ()))):
            ok[u] = False
    main = np.flatnonzero(rows[2] < 0) + n
    print("qatordagi hovlilar", int(ok[main].sum()), "yakka uylar", int(ok[n + k:n + k + m].sum()), "katta bino", int(ok[:n].sum()), "bo'laklar", int(ok.sum()), "tushib qolgani", int((~ok).sum()))
    return np.concatenate([every, (np.arange(len(every)) < n)[:, None], seeds[:, None]], 1)[ok], roads


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "surat":
        shoot(sys.argv[2])
    elif len(sys.argv) in (3, 4) and sys.argv[1] == "orgat":
        learn(*sys.argv[2:])
    else:
        sys.exit(__doc__)
