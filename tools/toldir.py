"""Mahalla ko'chalaridagi bo'sh joylarga uy qo'yadi: yonida uylar bor, lekin old chizig'i ochiq qolgan hovlilar.

  python tools/toldir.py static/city JOY.json [--yoz]

Oxirgi bosqich, tools/city.py dan keyin bir marta yuriladi: tayyor b/N.bin fayllarini o'qib, uylarni ularga qo'shadi.
JOY.json — qo'lda qurilgan joylar (static/nishon.js: {"j": [[x, z, yarim eni, yarim chuqurligi, burchak]], "p": [[x, z]]}).
O'rni taxminiy: hovlilar tools/mahalla.py dagi qoida bilan teriladi, rangi va balandligi qo'shni uydan olinadi."""
import json
import math
import os
import sys

import numpy as np
import shapely
from shapely import STRtree

HALF, CHUNK, N = 60000, 2500, 48
HOUSE, SHOP = 0, 4
STEP, DEEP = 3, 8.6      # old chiziq bo'ylab qadam; uy sig'ishi uchun kerakli bo'sh chuqurlik
rng = np.random.default_rng(11)


def plates(x, z, w, d, a):
    """x, z — markaz; w, d — yarim o'lchamlar; a — burchak."""
    c, s = np.cos(a), np.sin(a)
    q = [np.stack([x + u * w * c - v * d * s, z + u * w * s + v * d * c], -1) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return shapely.polygons(np.stack(q, 1))


def chunk(path):
    raw = open(path, "rb").read()
    n, tn, wn, wp = np.frombuffer(raw, "<u4", 4)
    o, get = 16, {}
    for name, kind, count in (("xzwda", "<u2", n), ("XZ", "<u2", tn), ("l", "<u2", wn), ("P", "<u2", wp * 2), ("hksf", "u1", n), ("KA", "u1", tn), ("rR", "u1", n)):
        for k in name:
            get[k] = np.frombuffer(raw, kind, count, o)
            o += int(count) * np.dtype(kind).itemsize
    get["rasm"] = raw[o:]
    return get


def pack(q):
    n, tn, wn, wp = len(q["x"]), len(q["X"]), len(q["l"]), len(q["P"]) // 2
    return b"".join([np.array([n, tn, wn, wp], "<u4").tobytes(), *(q[k].tobytes() for k in "xzwdaXZlPhksfKArR"), q["rasm"]])


def streets(path):
    raw = open(path, "rb").read()
    o = 0

    def take(kind, count):
        nonlocal o
        a = np.frombuffer(raw, kind, count, o)
        o += a.nbytes
        return a
    _, m, pts, _ = take("<u4", 4)
    first, _, _, size = take("<i4", m * 2).reshape(-1, 2), take("<u4", m * 2), take("<u2", m), take("<u2", m).astype(int)
    move, flag, half = take("<i2", (pts - m) * 2).reshape(-1, 2).astype(int), take("u1", m), take("u1", m)
    lines, e = [], 0
    for i in range(m):
        k = size[i] - 1
        lines.append(np.concatenate([first[i:i + 1], first[i] + np.cumsum(move[e:e + k], 0)]) * .2)
        e += k
    return lines, flag & 15, half * .1


def runs(key, on):
    """Bir ko'chadagi ketma-ket bo'sh qadamlar: [boshi, oxiri)."""
    edge = np.flatnonzero(np.concatenate([[True], (key[1:] != key[:-1]) | (on[1:] != on[:-1]), [True]]))
    return [(a, b) for a, b in zip(edge, edge[1:]) if on[a]]


def main(city, joy, save):
    names = sorted((f for f in os.listdir(f"{city}/b")), key=lambda f: int(f[:-4]))
    parts = {int(f[:-4]): chunk(f"{city}/b/{f}") for f in names}
    rows = []
    for c, q in parts.items():
        x0, z0 = c % N * CHUNK - HALF, c // N * CHUNK - HALF
        rows.append(np.stack([q["x"] * .05 + x0, q["z"] * .05 + z0, q["w"] * .05, q["d"] * .05, q["a"] * 1e-4, q["k"], q["h"], q["f"], q["r"] | q["R"].astype(int) << 8], 1))
    B = np.concatenate(rows)
    lines, kind, half = streets(f"{city}/yollar.bin")
    geo = np.array([shapely.LineString(q) for q in lines])
    pools = []
    for c, q in parts.items():
        o, base = 0, np.array([c % N * CHUNK - HALF, c // N * CHUNK - HALF])
        for n in q["l"]:
            pools.append(shapely.Polygon(q["P"][o * 2:(o + int(n)) * 2].reshape(-1, 2) * .05 + base))
            o += int(n)
    hand = json.load(open(joy))
    J = np.array(hand["j"])
    closed = np.concatenate([plates(*J.T), np.array(pools), [shapely.box(-140, -245, 588, 126)]])
    print("bino", len(B), "ko'cha", len(geo), "suv va joylar", len(closed), flush=True)
    solid = STRtree(plates(*(B[:, :2]).T, B[:, 2] + .3, B[:, 3] + .3, B[:, 4]))
    wet, tree = STRtree(closed), STRtree(geo)
    margin = half + np.where(kind == 2, 1., np.where(kind < 2, .8, np.where(kind > 8, 3, 2.)))
    spots = STRtree(shapely.points(np.array(hand["p"])))

    use = np.flatnonzero((kind >= 2) & (kind <= 5) & (shapely.length(geo) >= 16))
    count = (shapely.length(geo[use]) / STEP).astype(int)
    i = np.repeat(np.arange(len(use)), count)
    t = (np.arange(len(i)) - np.repeat(np.cumsum(count) - count, count) + .5) * np.repeat(shapely.length(geo[use]) / count, count)
    a = shapely.get_coordinates(shapely.line_interpolate_point(geo[use][i], np.maximum(t - 1.5, 0)))
    b = shapely.get_coordinates(shapely.line_interpolate_point(geo[use][i], t + 1.5))
    foot, d = (a + b) / 2, b - a
    d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    edge = half[use] + np.where(kind[use] == 2, 1.2, 2.2)
    print("qadam", len(i), flush=True)
    H = B[B[:, 5] == HOUSE]
    homes, all_ = STRtree(shapely.points(H[:, :2])), STRtree(shapely.points(B[:, :2]))
    big = np.isin(B[:, 5], (1, 2, 3, 5)) & (B[:, 2] * B[:, 3] > 45)
    large = STRtree(plates(*B[big, :5].T))
    plots = []
    for side in (-1, 1):
        n = np.stack([-d[:, 1], d[:, 0]], 1) * side
        mid = foot + n * (edge[i] + DEEP / 2)[:, None]
        turn = np.arctan2(d[:, 1], d[:, 0])
        # avval mahalla ichidagi qadamlarni ajratamiz: yaqinida kamida uchta uy bor
        near = np.bincount(homes.query(shapely.points(mid), predicate="dwithin", distance=32)[0], minlength=len(i))
        full = near >= 3
        k = np.flatnonzero(full)
        cell = plates(*mid[k].T, STEP / 2, DEEP / 2, turn[k])
        bad = np.zeros(len(k), bool)
        for q in (solid, wet):
            bad[q.query(cell, predicate="intersects")[0]] = True
        blocked = np.zeros(len(i), bool)
        blocked[k[bad]] = True
        u, v = tree.query(cell, predicate="dwithin", distance=11)
        own = v == use[i[k[u]]]
        hit = shapely.distance(cell[u], geo[v]) < margin[v]
        road = np.zeros(len(k), bool)
        road[u[hit & ~own]] = True
        road[u[own & (shapely.distance(cell[u], geo[v]) < half[v] + .4)]] = True
        road[spots.query(cell, predicate="dwithin", distance=6)[0]] = True
        road[large.query(cell, predicate="dwithin", distance=9)[0]] = True
        free = np.zeros(len(i), bool)
        free[k[~bad & ~road]] = True
        for a, b in runs(i, free):
            j = i[a]
            step = (t[a + 1] - t[a]) if b - a > 1 else STEP
            long = (b - a) * step
            if long < 9.5:
                continue
            # qator uchi: hech bo'lmasa bir tomonida uy tursin, juda uzun ochiq joy — dala yoki bog'
            ends = (a > 0 and i[a - 1] == j and blocked[a - 1]) + (b < len(i) and i[b] == j and blocked[b])
            if long > (75 if ends == 2 else 36 if ends else 24) and near[a:b].mean() < 9:
                continue
            if not ends and near[a:b].mean() < 5:
                continue
            c = max(1, round(long / 16.5))
            for q in range(c):
                plots.append((j, side, t[a] - step / 2 + (q + .5) * long / c, long / c, near[min(b - 1, a + int((q + .5) * (b - a) / c))]))
    P = np.array(plots)
    print("bo'sh hovli", len(P), "o'rtacha eni", P[:, 3].mean().round(1), flush=True)
    j, side, t, w, _ = P.T
    j, m = j.astype(int), len(P)
    line, L = geo[use][j], shapely.length(geo[use][j])
    a, b = (shapely.get_coordinates(shapely.line_interpolate_point(line, np.clip(t + s, 0, L))) for s in (-4, 4))
    foot = shapely.get_coordinates(shapely.line_interpolate_point(line, t))
    d = b - a
    d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    out = np.stack([-d[:, 1] * side, d[:, 0] * side], 1)
    # uch xil hovli: bir chetida darvozali devor qolgan uy; butun enini egallagan uy; yon tomoni bilan turgan uzun uy
    pick, turn_ = rng.random(m), rng.choice([-1, 1], m)
    deep = 5.6 + rng.random(m) * 1.8
    long = np.where((pick < .45) | (w < 12.5), w - .5, np.maximum(w - 5.2, w * .6))
    sidelong = (pick > .85) & (w > 13)
    long, deep = np.where(sidelong, deep, long), np.where(sidelong, 8.2, deep)
    front = edge[j]
    kid = _donor(homes, foot + out * (front + 4)[:, None], H)
    done, boxes = [], []
    angle = np.arctan2(d[:, 1], d[:, 0]) % math.pi
    for scale in (1., .82, .66):       # sig'masa kichraytirib ko'ramiz
        left = np.setdiff1d(np.arange(m), done)
        ln, dp = np.maximum(long[left] * scale, 6), np.maximum(deep[left] * (scale + 1) / 2, 4.6)
        u = turn_[left] * np.maximum(0, w[left] - .5 - ln) / 2
        c = foot[left] + d[left] * u[:, None] + out[left] * (front[left] + dp / 2)[:, None]
        g = plates(*c.T, ln / 2, dp / 2, angle[left])
        ok = _fits(g, solid, wet, tree, geo, margin, boxes, spots)
        for q, p, x, y, h in zip(left[ok], c[ok], ln[ok], dp[ok], g[ok]):
            done.append(q)
            boxes.append((q, *p, x / 2, y / 2, angle[q], 1, h))
    first = len(boxes)
    # hovli ichkarisidagi ikkinchi qanot
    wing = [q for q in boxes if rng.random() < .55]
    id_ = np.array([q[0] for q in wing])
    w2, l2 = 4.2 + rng.random(len(wing)) * 1.4, 5 + rng.random(len(wing)) * 7
    dp = np.array([q[4] * 2 for q in wing])
    hand_ = np.array([np.sign(np.dot(np.array(q[1:3]) - foot[q[0]], d[q[0]])) or 1 for q in wing])
    c = foot[id_] + d[id_] * (hand_ * (w[id_] - .5 - w2) / 2)[:, None] + out[id_] * (front[id_] + dp + l2 / 2 + .02)[:, None]
    g = plates(*c.T, w2 / 2, l2 / 2 - .05, angle[id_])
    ok = _fits(g, solid, wet, tree, geo, margin, [], spots)
    own = STRtree(np.array([q[7] for q in boxes]))
    u, v = own.query(g, predicate="intersects")
    ok[u[np.array([boxes[x][0] for x in v]) != id_[u]]] = False
    both = STRtree(g).query(g, predicate="intersects")
    ok[both[0][(both[0] > both[1])]] = False
    for q, p, x, y in zip(id_[ok], c[ok], w2[ok], l2[ok]):
        boxes.append((q, *p, x / 2, y / 2, angle[q], 0, None))
    print("uy", first, "qanot", len(boxes) - first, "sig'madi", m - first, flush=True)
    seed = rng.integers(0, 256, m)
    grow = np.array([[*q[1:6], q[6], kid[q[0]], seed[q[0]], q[0]] for q in boxes])
    if save:
        write(city, parts, grow, H, foot, out)


def _donor(homes, p, H):
    near = homes.query(shapely.points(p), predicate="dwithin", distance=60)
    k = homes.nearest(shapely.points(p))
    o = rng.permutation(near.shape[1])
    k[near[0][o]] = near[1][o]       # yaqin atrofdagi tasodifiy uy
    return k


def _fits(g, solid, wet, tree, geo, margin, boxes, spots):
    bad = np.zeros(len(g), bool)
    for q in (solid, wet):
        bad[q.query(g, predicate="intersects")[0]] = True
    u, v = tree.query(g, predicate="dwithin", distance=11)
    bad[u[shapely.distance(g[u], geo[v]) < margin[v]]] = True
    bad[spots.query(g, predicate="dwithin", distance=3)[0]] = True
    if boxes:
        bad[STRtree(np.array([q[7] for q in boxes])).query(g, predicate="intersects")[0]] = True
    two = STRtree(g).query(g, predicate="intersects")
    bad[two[0][(two[0] > two[1]) & ~bad[two[1]]]] = True
    return ~bad


def write(city, parts, grow, H, foot, out):
    x, z, w, d, a, main_, kid, seed, plot = grow.T
    kid, plot, seed = kid.astype(int), plot.astype(int), seed.astype(int)
    c, s = np.cos(a), np.sin(a)
    # ko'chaga qaragan tomoni: 0 — +d, 1 — -d
    face = np.where((out[plot] * np.stack([-s, c], 1)).sum(1) < 0, 0, 1)
    colour = H[kid, 8].astype(int) & 0x3fff | face << 14
    floor = np.where(main_ > 0, np.clip(H[kid, 7], 1, 2), 1).astype(int)
    high = np.where(main_ > 0, np.clip(H[kid, 6], 12, 28), 12).astype(int)
    key = ((z + HALF) // CHUNK * N + (x + HALF) // CHUNK).astype(int)
    for k in np.unique(key):
        q, i = parts[k], key == k
        x0, z0 = k % N * CHUNK - HALF, k // N * CHUNK - HALF
        add = {"x": (x[i] - x0) * 20, "z": (z[i] - z0) * 20, "w": w[i] * 20, "d": d[i] * 20, "a": a[i] * 1e4, "h": high[i], "k": 0 * high[i], "s": seed[i],
               "f": floor[i], "r": colour[i] & 255, "R": colour[i] >> 8}
        for n, v in add.items():
            q[n] = np.concatenate([q[n], np.round(v).astype(q[n].dtype)])
        # yangi uy ustiga tushgan daraxtlar olib tashlanadi
        if len(q["X"]):
            hit = STRtree(plates(x[i], z[i], w[i] + 1, d[i] + 1, a[i])).query(shapely.points(q["X"] * .05 + x0, q["Z"] * .05 + z0), predicate="within")[0]
            stay = np.ones(len(q["X"]), bool)
            stay[hit] = False
            for n in "XZKA":
                q[n] = q[n][stay]
        open(f"{city}/b/{k}.bin", "wb").write(pack(q))
    print("yozilgan bo'lak", len(np.unique(key)))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], "--yoz" in sys.argv)
