"""Tuman markazlarining bosh ko'chalari: tayyor xaritadan har markazdagi asosiy ko'chaning o'qini, chorrahalarini va hokimiyat binosining
o'rnini o'lchab, static/tumanlar.js ga yozadi. Uni static/xiyobon.js (ko'cha kesimi) va static/hokimiyat.js (bino va maydon) o'qiydi.

  python tools/markaz.py static/city static/tumanlar.js      # tools/city.py dan keyin

O'q, en, chorraha va binoning o'rni OpenStreetMap'dan; daraxt, chiroq va bekatlar joyi taxminiy."""
import json
import math
import os
import re
import sys

import numpy as np
import shapely
from shapely import STRtree

import city

# markaz: ko'rinadigan nom, hokimiyat (yoki markaz) nuqtasi, ko'cha yarim uzunligi; tur: "juft" — ikki qatnov qismi ajratilgan, "bitta" — yaxlit
CENTRES = [("Marhamat", "Marhamat tumani", None, 750), ("Buloqboshi", "Buloqboshi tumani", None, 800), ("Paxtaobod", "Paxtaobod tumani", None, 700),
           ("Xo‘jaobod", "Xo‘jaobod tumani", None, 800), ("Shahrixon", "Shahrixon tumani", None, 850), ("Jalaquduq", "Jalaquduq tumani", None, 750),
           ("Poytug‘", "Izboskan tumani", None, 700), ("Bo‘ston", "Bo‘ston tumani", None, 750), ("Qo‘rg‘ontepa", "Qo‘rg‘ontepa tumani", None, 850),
           ("Baliqchi", "Baliqchi tumani", None, 700), ("Oqoltin", "Ulug‘nor tumani", None, 750), ("Xonobod", "Xonobod shahri", None, 700),
           ("Oltinko‘l", "Oltinko‘l tumani", None, 750), ("Kuyganyor", "Andijon tumani", (-7900, -4800), 900), ("Asaka", "Asaka tumani", None, 850),
           # ikkinchi katta ko'cha: nuqta o'yin o'lchovida
           ("Shahrixon", "", (-10950, 22620), 800), ("Poytug‘", "", (-14900, -4120), 800), ("Qo‘rg‘ontepa", "", (27900, -22750), 750)]


def read_roads(folder):
    data, at = open(f"{folder}/yollar.bin", "rb").read(), 16
    _, m, points, _ = np.frombuffer(data, "<u4", 4)

    def take(kind, n):
        nonlocal at
        a = np.frombuffer(data, kind, n, at)
        at += a.nbytes
        return a
    first, _, name, size = take("<i4", m * 2).reshape(-1, 2), take("<u4", m * 2), take("<u2", m), take("<u2", m).astype(int)
    step, flag, half = take("<i2", (points - m) * 2).reshape(-1, 2), take("u1", m), take("u1", m) / 10
    out, e = [], 0
    for i in range(m):
        out.append(np.concatenate([first[i:i + 1], first[i] + np.cumsum(step[e:e + size[i] - 1].astype(int), 0)]) * .2)
        e += size[i] - 1
    return out, flag & 15, flag >> 4, half, name


def read_blocks(folder, x, z, away):
    """Atrofdagi binolar: [x, z, eni, chuqurligi, burchak]"""
    n, out = city.HALF_MAP * 2 // city.CHUNK, []
    cells = {int((z + v + city.HALF_MAP) // city.CHUNK) * n + int((x + u + city.HALF_MAP) // city.CHUNK) for u in (-away, away) for v in (-away, away)}
    for c in cells:
        if os.path.exists(f"{folder}/b/{c}.bin"):
            _, q = city.read_chunk(f"{folder}/b/{c}.bin")
            q = np.stack([q[0] + c % n * city.CHUNK - city.HALF_MAP, q[1] + c // n * city.CHUNK - city.HALF_MAP, q[2] * 2, q[3] * 2, q[4]], 1)
            out.append(q[np.hypot(q[:, 0] - x, q[:, 1] - z) < away])
    return np.concatenate(out)


def sample(line, step=8.):
    long = line.length
    t = np.arange(step / 2, long, step) if long > step else np.array([long / 2])
    a = shapely.get_coordinates(shapely.line_interpolate_point(line, np.maximum(t - 2, 0)))
    b = shapely.get_coordinates(shapely.line_interpolate_point(line, np.minimum(t + 2, long)))
    d = b - a
    return shapely.get_coordinates(shapely.line_interpolate_point(line, t)), d / np.maximum(np.hypot(*d.T), 1e-6)[:, None]


def axis_points(roads, kind, one, mine, pair):
    """O'q nuqtalari [x, z, yo'nalish x, z, qatnov qismlari orasi, daraja]"""
    P, D, K = [], [], []
    for i in mine:
        if bool(one[i]) != pair:
            continue
        p, d = sample(shapely.LineString(roads[i]))
        P.append(p), D.append(d), K.append(np.full(len(p), kind[i]))
    if not P:
        return np.empty((0, 6))
    P, D, K = np.concatenate(P), np.concatenate(D), np.concatenate(K)
    if not pair:
        return np.column_stack([P, D, np.zeros(len(P)), K])
    out = []
    for p, d, k in zip(P, D, K):  # ro'paradagi qarama-qarshi qatnov qismi
        q = P - p
        side, on = q[:, 0] * -d[1] + q[:, 1] * d[0], q[:, 0] * d[0] + q[:, 1] * d[1]
        ok = np.flatnonzero((np.abs(on) < 5) & (np.abs(side) > 5) & (np.abs(side) < 34) & (D @ d < -.94) & (K == k))
        if len(ok):
            j = ok[np.argmin(np.abs(side[ok]))]
            m = (-d[1] * side[j] / 2, d[0] * side[j] / 2)
            out.append((p[0] + m[0], p[1] + m[1], *d, abs(side[j]), k))
    return np.array(out).reshape(-1, 6)


def trace(A, spot, reach):
    """Hokimiyatga eng yaqin nuqtadan ikki tomonga: yo'nalishi keskin burilmaydigan zanjir."""
    at = int(np.argmin(np.hypot(A[:, 0] - spot[0], A[:, 1] - spot[1]) - (A[:, 5] - 5) * 25))
    chain = [A[at]]
    for way in (1, -1):
        p, d, gone, more = A[at], A[at, 2:4] * way, 0, []
        while gone < reach:
            q = A[:, :2] - p[:2]
            on, off = q @ d, np.abs(q[:, 0] * -d[1] + q[:, 1] * d[0])
            ok = np.flatnonzero((on > 5) & (on < 60) & (off < 2 + on * .22) & (np.abs(A[:, 2:4] @ d) > .93))
            if not len(ok):
                break
            j = ok[np.argmin(on[ok] + off[ok] * 3)]
            gone += float(np.hypot(*q[j]))
            new = q[j] / np.hypot(*q[j])
            d = d * .6 + new * .4
            d /= np.hypot(*d)
            p = A[j]
            more.append(p)
        chain = chain + more if way > 0 else more[::-1] + chain
    return np.array(chain)


def spans(s, step):
    """Belgilangan joylardan oraliqlar"""
    out = []
    for v in sorted(s):
        if out and v - out[-1][1] <= step * 1.6:
            out[-1][1] = v
        else:
            out.append([v, v])
    return [[int(round(a)), int(round(b))] for a, b in out]


def street(folder, data, title, county, spot, reach):
    roads, kind, one, half, names, tree, shapes = data
    near = tree.query(shapely.Point(spot).buffer(reach + 200))
    mine = [i for i in near if 5 <= kind[i] <= 8]
    best = None
    for pair in (True, False):
        A = axis_points(roads, kind, one, [i for i in mine if kind[i] > 5] if pair else mine, pair)
        A = A[np.hypot(A[:, 0] - spot[0], A[:, 1] - spot[1]) < reach + 150] if len(A) else A
        if not len(A):
            continue
        A = A[(np.hypot(A[:, 0] - spot[0], A[:, 1] - spot[1]) < 450).any() * np.ones(len(A), bool)]
        if not len(A):
            continue
        C = trace(A, spot, reach)
        long = np.hypot(*np.diff(C[:, :2], axis=0).T).sum()
        if long > 420 and (best is None or long > 900 > best[1] + 300):
            best = (C, long, pair)
        if best and best[1] > 700:
            break
    if not best:
        return None
    C, long, pair = best
    # s bo'yicha bir qiymatli bo'lsin: qaysi o'q bo'ylab cho'zilgan bo'lsa, o'sha olinadi
    up = abs(C[-1, 1] - C[0, 1]) > abs(C[-1, 0] - C[0, 0])
    s, u = (C[:, 1], C[:, 0]) if up else (C[:, 0], C[:, 1])
    if s[-1] < s[0]:
        s, u, C = s[::-1], u[::-1], C[::-1]
    keep = [0]
    for i in range(1, len(s)):
        if s[i] > s[keep[-1]] + 6:
            keep.append(i)
    s, u, gap = s[keep], u[keep], C[keep, 4]
    pad = np.pad(gap, 2, "edge")
    gap = np.median(np.stack([pad[i:len(pad) - 4 + i] for i in range(5)]), 0)
    pad = np.pad(u, 1, "edge")
    line = shapely.LineString(np.column_stack([s, u]))
    slim = shapely.get_coordinates(shapely.simplify(line, .5))
    w = {5: 4.6, 6: 6., 7: 7., 8: 6.5}[int(C[0, 5])] if not pair else {6: 4.4, 7: 4.6, 8: 5.}[int(C[0, 5])]
    nodes = np.unique(np.concatenate([slim[:, 0], s[::6], s[-1:]]))
    axis = [[round(float(a), 1), round(float(np.interp(a, s, u)), 1), round(float(np.interp(a, s, gap)), 1)] for a in nodes]
    lo, hi = float(s[0]) + 6, float(s[-1]) - 6
    # chorraha va binolar: har metrda ko'chaning ikki yonidagi tasma tekshiriladi
    t = np.arange(lo, hi, 1.)
    U, G = np.interp(t, s, u), np.interp(t, s, gap)
    du = np.interp(t + 3, s, u) - np.interp(t - 3, s, u)
    ln = np.hypot(6, du)
    p, q = 6 / ln, du / ln  # s va u bo'yicha birlik yo'nalish
    X, Z = (U, t) if up else (t, U)
    dx, dz = (q, p) if up else (p, q)
    at = lambda o: shapely.points(X - dz * o, Z + dx * o)
    away = G / 2 + w
    main = []
    for i in near:
        c = shapely.get_coordinates(shapely.line_interpolate_point(shapes[i], np.linspace(0, 1, 5), normalized=True))
        a = c[:, 1 if up else 0]
        on = np.interp(a, t, np.arange(len(t))).astype(int)
        off = (c[:, 1] - Z[on]) * dx[on] - (c[:, 0] - X[on]) * dz[on]
        inside = (a > lo - 20) & (a < hi + 20)
        if inside.sum() > 1 and 5 <= kind[i] <= 8 and (np.abs(np.abs(off[inside]) - (G[on][inside] / 2 if pair else 0)) < 3.4).all():
            main.append(i)
    if not main:
        return None
    others = [i for i in near if i not in set(main) and 1 <= kind[i] <= 8]
    strips = np.array([shapely.buffer(shapes[i], half[i] + .6, cap_style="flat") for i in others])
    cross = STRtree(strips)
    blocks = read_blocks(folder, *spot, reach + 200)
    walls = STRtree(city.plates(*blocks.T))

    def crossed(off, tree, wide=0.):
        hit = tree.query(at(off), predicate="dwithin", distance=wide)[0]
        return set(t[np.unique(hit)].tolist())
    real = {}
    for i in main:
        real[int(names[i])] = real.get(int(names[i]), 0) + shapes[i].length
    n = max(real, key=real.get)
    K = {"nom": f"{title}: {NAMES[n]}" if n else f"{title} bosh ko‘chasi", "tuman": county, "w": w, "x0": round(lo), "x1": round(hi), "C": axis}
    if up:
        K["tik"] = 1
    if not pair:
        K["bitta"] = 1
    K["orta"] = spans(crossed(0 * away, cross), 1) if pair else [[round(lo) - 9, round(hi) + 9]]
    for name, sign in (("a", 1), ("b", -1)):
        near_edge = crossed(sign * (away + 1.7), cross) | crossed(sign * (away + 1.6), walls, 1.4)
        far_edge = crossed(sign * (away + 4.8), cross) | crossed(sign * (away + 4.8), walls, 1.5)
        K[name], K[name + "2"] = spans(near_edge, 1), spans(far_edge - near_edge, 1)
    # svetofor: katta ko'cha kesib o'tgan joyda
    big = [n for n, i in enumerate(others) if kind[i] >= 5]
    lights = []
    if big:
        tree5 = STRtree(strips[big])
        lights = spans(crossed(away + 3, tree5) | crossed(-away - 3, tree5), 1)
        lights = [v for v in lights if v[1] - v[0] < 45 and lo + 15 < v[0] and v[1] < hi - 15]
        slim = []
        for v in lights:
            if not slim or v[0] - slim[-1][1] > 60:
                slim.append(v)
        lights = slim[:6]
    K["svet"] = lights
    stops = []
    for sign in (1, -1):
        shut = K["a" if sign > 0 else "b"] + lights
        for want in np.arange(lo + 130 + (sign < 0) * 90, hi - 60, 330):
            for v in np.concatenate([np.arange(want, want + 90, 4)]):
                if v < hi - 20 and all(v < a - 9 or v > b + 9 for a, b in shut):
                    stops.append([round(float(v)), sign])
                    break
    K["bekat"] = stops

    # ---- hokimiyat binosi va oldidagi maydon
    hall = data_hall(county)
    if hall:
        K["hokim"] = building(hall, blocks, data, np.column_stack([X, Z]), w + gap.mean() / 2, county)
    return K


PLACES, NAMES = [], []


def data_hall(county):
    for p in PLACES:
        if county and p[0].replace(" tuman ", " tumani ").replace(" shahar ", " shahri ") == f"{county} hokimligi":
            return p[2], p[3]
    return None


def building(hall, blocks, data, axis, edge, county):
    roads, kind, one, half, names, tree, shapes = data
    plates = city.plates(*blocks.T)
    point = shapely.Point(hall)
    away = shapely.distance(plates, point)
    i = int(np.argmin(away - np.minimum(blocks[:, 2] * blocks[:, 3], 900) / 90))
    # yaqin bino topilmasa — odatdagi o'lcham
    x, z, long, deep, turn = blocks[i] if away[i] < 28 else (*hall, 44., 15., 0.)
    if deep > long:
        long, deep, turn = deep, long, turn + math.pi / 2
    long, deep = float(np.clip(long, 34, 64)), float(np.clip(deep, 13, 18))
    # old tomoni: eng yaqin katta ko'chaga
    major = [j for j in tree.query(point.buffer(260)) if 4 <= kind[j] <= 8] or [j for j in tree.query(point.buffer(260)) if 2 <= kind[j] <= 8]
    here = shapely.Point(x, z)
    j = min(major, key=lambda j: shapes[j].distance(here) - kind[j] * 14)
    foot = shapes[j].interpolate(shapes[j].project(here))
    to = np.array([foot.x - x, foot.y - z])
    to /= max(np.hypot(*to), 1e-6)
    faces = [turn + math.pi / 2 * k for k in range(4)]
    face = max((f for f in faces if abs(math.cos(f - turn - math.pi / 2)) > .5 or not away[i] < 28), key=lambda f: math.cos(f) * to[0] + math.sin(f) * to[1])
    if away[i] >= 28:
        face = math.atan2(to[1], to[0])
    n = np.array([math.cos(face), math.sin(face)])
    e = np.array([-n[1], n[0]])
    # maydon: ko'cha yoki boshqa bino to'sguncha
    lanes = [shapely.buffer(shapes[q], half[q] + 1.2) for q in tree.query(here.buffer(130)) if kind[q] >= 3 and kind[q] <= 8]
    whole = city.plates(*np.array([[x, z, long, deep, face + math.pi / 2]]).T)[0]
    others = [p for q, p in enumerate(plates) if q != i and p.area > 110 and p.distance(here) < 130 and p.distance(whole) > 1.5]  # mayda bo'laklar maydon ostida qoladi
    block = STRtree(lanes + others)
    yard = 4.
    while yard < 33:
        c = [np.array([x, z]) + n * v + e * u for u, v in ((-long / 2, deep / 2 + 1), (long / 2, deep / 2 + 1), (long / 2, deep / 2 + yard + 1), (-long / 2, deep / 2 + yard + 1))]
        if len(block.query(shapely.Polygon(c), predicate="intersects")):
            break
        yard += 1
    return [round(float(v), 2) for v in (x, z, math.atan2(n[0], n[1]), long, deep, max(yard - 1.5, 3))]


def main(folder, out):
    roads, kind, one, half, names = read_roads(folder)
    use = [i for i in range(len(roads)) if 0 < kind[i] <= 8]
    shapes = {i: shapely.LineString(roads[i]) for i in use}
    info = json.load(open(f"{folder}/viloyat.json"))
    PLACES.extend(info["joylar"])
    NAMES.extend(info["nomlar"])
    line = np.array([shapely.LineString(r) for r in roads])

    class Tree:
        tree = STRtree(line[use])

        def query(self, g):
            return [use[i] for i in self.tree.query(g, predicate="intersects")]
    data = (roads, kind, one, half, names, Tree(), shapes)
    found = []
    for title, county, spot, reach in CENTRES:
        hall = data_hall(county)
        if spot:
            pass
        else:
            spot = hall or next((p[2], p[3]) for p in PLACES if p[1] == "Shahar" and p[0].startswith(title))
        K = street(folder, data, title, county, tuple(spot), reach)
        print(K["nom"] if K else title, "—", "topilmadi" if not K else f"{K['x1'] - K['x0']} m, {'yaxlit' if K.get('bitta') else 'ajratilgan'}, svetofor {len(K['svet'])}, uzilish {len(K['a'])}+{len(K['b'])}, hokimiyat {K.get('hokim')}")
        if K:
            found.append(K)
    with open(out, "w") as f:
        f.write("// tools/markaz.py yozadi, qo'lda o'zgartirilmaydi. Tuman markazlarining bosh ko'chalari: o'qi, chorrahalari, hokimiyat [x, z, burchak, eni, chuqurligi, maydon]\n")
        f.write("export const TUMAN=[\n" + ",\n".join(json.dumps(k, ensure_ascii=False, separators=(",", ":")) for k in found) + "];\n")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
