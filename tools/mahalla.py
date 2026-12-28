"""Mahalla tartibi: uylari xaritada chizilmagan joylarda hovlilarni ko'cha bo'ylab qatorga tizadi.

Yo'ldosh surati faqat "shu yerda tom bor" deydi (tools/uylar.py), har bir uyning aniq chizig'ini bermaydi. Shuning uchun
uylar Andijondagi odatdagi mahalladek teriladi: ko'chaning ikki yonida teng hovlilar, uylarning old devori bitta chiziqda,
bir chetida darvoza, ikkinchi qanot hovli ichiga ketadi. Kvartal ichida, ko'chadan uzoqda qolgan uylarga tor ko'cha ochiladi:
u yerda yo'lak borligi aniq, o'rni esa taxminiy."""
import math

import numpy as np
import shapely
import shapely.ops
from shapely import STRtree

LANE = 2              # city.ROADS dagi "living_street": piyodalar yo'lagi va arig'i yo'q tor ko'cha
DEPTH = 26            # hovli chuqurligi, metr
LEAST = .085          # shundan kam tomli yerda mahalla yo'q


def setback(kind):
    """Yo'l chetidan old devorgacha. static/hovli.js dagi mahalla devori ham shu chiziqda turadi."""
    return np.where(np.asarray(kind) == LANE, 1.2, 2.2)


def along(lines, i, t):
    """i-chiziqning t metridagi nuqta va yo'nalish."""
    line = lines[i]
    long = shapely.length(line)
    a, b = (shapely.get_coordinates(shapely.line_interpolate_point(line, np.clip(t + s, 0, long))) for s in (-1.5, 1.5))
    d = b - a
    d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    return shapely.get_coordinates(shapely.line_interpolate_point(line, np.clip(t, 0, long))), d


def steps(lines, step):
    """Hamma chiziq bo'ylab har step metrda bitta nuqta: (chiziq raqami, masofa)."""
    long = shapely.length(lines)
    n = np.maximum((long / step).astype(int), 1)
    i = np.repeat(np.arange(len(lines)), n)
    k = np.arange(len(i)) - np.repeat(np.cumsum(n) - n, n)
    return i, (k + .5) * (long / n)[i]


def runs(key, ok, least):
    """Ketma-ket ok bo'lgan bo'laklar: [boshi, oxiri), key o'zgarsa uziladi."""
    edge = np.concatenate([[True], key[1:] != key[:-1], [True]])
    on = np.concatenate([[False], ok, [False]])
    start = np.flatnonzero(on[1:-1] & (~on[:-2] | edge[:-1]))
    stop = np.flatnonzero(on[1:-1] & (~on[2:] | edge[1:])) + 1
    keep = stop - start >= least
    return list(zip(start[keep].tolist(), stop[keep].tolist()))


def lanes(roads, half, need, land, taken, closed, rounds=3):
    """Ko'chadan uzoqdagi zich uylar orasiga tor ko'chalar. Natija: yangi yo'llar va eski yo'llar bo'linadigan nuqtalar."""
    parents = [(i, shapely.LineString(r[3]), 56) for i, r in enumerate(roads) if 1 <= r[0] <= 7]
    every = [p[1] for p in parents]
    solid, wet = STRtree(taken), STRtree(closed)
    new, cuts, first = [], {}, len(roads)
    for _ in range(rounds):
        tree = STRtree(every)
        lines = np.array([p[1] for p in parents])
        i, t = steps(lines, 8)
        good = shapely.length(lines)[i] > 20
        i, t = i[good], t[good]
        found = []
        for side in (-1, 1):
            foot, d = along(lines, i, t)
            q = foot + np.stack([-d[:, 1], d[:, 0]], 1) * side * np.array([p[2] for p in parents])[i][:, None]
            ok = need(q) > LEAST * 1.25
            k = np.flatnonzero(ok)
            k = k[shapely.contains_xy(land, q[k, 0], q[k, 1])]
            p = shapely.points(q[k])
            far = np.ones(len(k), bool)
            far[tree.query(p, predicate="dwithin", distance=46)[0]] = False
            far[solid.query(p, predicate="dwithin", distance=5)[0]] = False
            far[wet.query(p, predicate="dwithin", distance=6)[0]] = False
            ok[:] = False
            ok[k[far]] = True
            found += [(i[a], t[a:b], foot[a:b], q[a:b]) for a, b in runs(i, ok, 5)]
        found.sort(key=lambda f: -len(f[1]))
        busy, fresh = {}, []

        def free(p, away):
            u, v = int(p[0] // away), int(p[1] // away)
            return all(math.dist(p, o) >= away for x in (u - 1, u, u + 1) for z in (v - 1, v, v + 1) for o in busy.get((x, z), ()))
        for parent, t, foot, q in found:
            ok = np.array([free(p, 46) for p in q])
            # burilishda siqilib qolgan nuqtalar yo'lakni buzmasin
            for a, b in runs(np.zeros(len(q), int), ok, 5):
                gate = None
                for c in sorted(range(a, b), key=lambda c: min(c - a, b - 1 - c)):
                    w = shapely.LineString([foot[c], q[c]])
                    if not len(solid.query(w, predicate="dwithin", distance=3.2)) and not len(wet.query(w, predicate="dwithin", distance=2)) \
                            and len(tree.query(shapely.LineString([foot[c] * .8 + q[c] * .2, q[c]]), predicate="dwithin", distance=8)) == 0:
                        gate = c
                        break
                if gate is None:
                    continue
                path = shapely.simplify(shapely.LineString(q[a:b]), 1.6)
                if len(solid.query(path, predicate="dwithin", distance=3)) or not path.is_simple:
                    continue
                for p in q[a:b]:
                    busy.setdefault((int(p[0] // 46), int(p[1] // 46)), []).append(tuple(p))
                at = path.project(shapely.Point(q[gate]))
                node = path.interpolate(at)
                key = parents[parent][0]
                cuts.setdefault(key, []).append((float(t[gate]), tuple(foot[gate])))
                pieces = [np.array([foot[gate], (node.x, node.y)])]
                for u, v in ((0, at), (at, path.length)):
                    if v - u > 4:
                        c = np.array(shapely.ops.substring(path, u, v).coords)
                        c[-1 if u == 0 else 0] = node.x, node.y
                        pieces.append(c)
                for c in pieces:
                    fresh.append((first + len(new), shapely.LineString(c), 52))
                    new.append((LANE, 0, 0, c))
        every += [f[1] for f in fresh]
        parents = fresh
        if not fresh:
            break
    return new, cuts


def promote(roads, need):
    """Xaritada "xizmat yo'li" deb belgilangan, lekin ikki yonida uylar turgan yo'llar — aslida mahalla ko'chasi."""
    k = [i for i, r in enumerate(roads) if r[0] == 1]
    lines = np.array([shapely.LineString(roads[i][3]) for i in k])
    i, t = steps(lines, 6)
    foot, d = along(lines, i, t)
    n = np.stack([-d[:, 1], d[:, 0]], 1) * 14
    full = (need(foot + n) > LEAST).astype(float) + (need(foot - n) > LEAST)
    share = np.bincount(i, full, len(k)) / np.bincount(i, minlength=len(k)) / 2
    up = {k[j] for j in np.flatnonzero((share > .55) & (shapely.length(lines) > 25))}
    print("mahalla ko'chasiga aylangan xizmat yo'llari", len(up), flush=True)
    return [(LANE, *r[1:]) if i in up else r for i, r in enumerate(roads)]


def yards(roads, half, need, land, taken, closed, rng):
    """Hovlilar va ulardagi uylar: [x, z, uzunlik, eni, burchak], daraja, otasi, urug'."""
    street = [i for i, r in enumerate(roads) if 1 <= r[0] <= 7]
    lines = np.array([shapely.LineString(roads[i][3]) for i in street])
    wide, kind = np.array([half[i] for i in street]), np.array([roads[i][0] for i in street])
    edge = wide + setback(kind)
    others = np.array([i for i, r in enumerate(roads) if r[0] <= 11 and r[0] > 0])
    bands = np.array([shapely.LineString(roads[i][3]) for i in others])
    band_half = np.array([half[i] for i in others])
    back = {int(o): k for k, o in enumerate(others)}
    own = np.array([back[i] for i in street])
    tree, solid, wet = STRtree(bands), STRtree(taken), STRtree(closed)
    i, t = steps(lines, 3)
    foot, d = along(lines, i, t)
    plots = []
    for side in (-1, 1):
        n = np.stack([-d[:, 1], d[:, 0]], 1) * side
        mass = need(foot + n * (edge[i] + DEPTH * .45)[:, None])
        k = np.flatnonzero(mass > LEAST)
        for off in (3, 11):  # old chiziq va hovli o'rtasi bo'sh bo'lsin
            p = foot[k] + n[k] * (edge[i[k]] + off)[:, None]
            g = shapely.points(p)
            ok = shapely.contains_xy(land, p[:, 0], p[:, 1])
            a, b = tree.query(g, predicate="dwithin", distance=12)
            near = shapely.distance(g[a], bands[b]) < band_half[b] + (3 if off == 3 else 4)
            ok[a[near & (b != own[i[k[a]]])]] = False
            ok[solid.query(g, predicate="dwithin", distance=2.5)[0]] = False
            ok[wet.query(g, predicate="dwithin", distance=4)[0]] = False
            k = k[ok]
        on = np.zeros(len(i), bool)
        on[k] = True
        step = shapely.length(lines) / np.maximum((shapely.length(lines) / 3).astype(int), 1)
        for a, b in runs(i, on, 3):
            j = i[a]
            t0, long, m = t[a] - step[j] / 2, (b - a) * step[j], mass[a:b].mean()
            want = np.clip(22.5 - 22 * m, 13, 21)  # zich mahallada hovli tor
            c = max(1, round(long / want))
            if long / c < 9:
                continue
            hand = 1 if rng.random() < .5 else -1
            for q in range(c):
                plots.append((j, side, t0 + (q + .5) * long / c, long / c, mass[min(b - 1, a + int((q + .5) * (b - a) / c))], hand if rng.random() < .85 else -hand))
    P = np.array(plots)
    j, side, t, w, mass, hand = P.T
    j = j.astype(int)
    foot, d = along(lines, j, t)
    out = np.stack([-d[:, 1] * side, d[:, 0] * side], 1)
    n = len(P)
    seed, kind = rng.integers(0, 256, n), rng.random(n)
    area = np.clip(mass * w * DEPTH * np.exp(rng.normal(0, .18, n)), 62, 240)
    deep = 5.6 + rng.random(n) * 1.7
    # uch xil hovli: old uy va yonida darvoza; butun enini egallagan uy; ko'chaga yon tomoni bilan turgan uzun uy
    whole, sidelong = kind < .2, kind > .8
    long = np.where(whole, w - .3, np.clip(area * .72 / deep, .56 * w, np.maximum(w - 4.9, .56 * w)))
    long, deep = np.where(sidelong, np.minimum(deep, w * .55), long), np.where(sidelong, np.clip(area * .7 / deep, 9, 15), deep)
    # u — ko'cha bo'ylab, v — hovli ichkarisiga
    u = np.where(whole, 0, hand * (w - .3 - long) / 2)
    front = edge[j]
    base = foot + d * u[:, None] + out * (front + deep / 2)[:, None]
    turn = np.arctan2(d[:, 1], d[:, 0]) % math.pi
    rest = area - long * deep
    w2 = np.clip(4.4 + rng.random(n) * 1.8, 0, w * .45)
    l2 = np.clip(rest / w2, 0, DEPTH - 3 - deep)
    l2 = np.where((l2 < 5) & (rng.random(n) < .3), 5, l2)  # oshxona yoki omborxona
    wing = l2 > 4.5
    u2 = np.where(sidelong, -hand * (w - .3 - w2) / 2, hand * (w - .3 - w2) / 2)
    v2 = np.where(sidelong, front + DEPTH - 3 - l2 / 2 - rng.random(n) * 3, front + deep + l2 / 2)
    more = foot + d * u2[:, None] + out * v2[:, None]
    extra = np.flatnonzero(wing)
    every = np.concatenate([np.stack([*base.T, long, deep, turn], 1), np.stack([*more.T, w2, l2, turn], 1)[extra]])
    rank = np.concatenate([np.ones(n), np.full(len(extra), 3)])
    return every, rank, np.concatenate([np.full(n, -1), extra]), np.concatenate([seed, seed[extra]])


def straighten(B, who, roads, half):
    """Xaritada chizilgan birinchi qator uylarini ko'chaga parallel qilib, old devorini qo'shnilari chizig'iga keltiradi.

    Suratdan avtomatik chizilgan uylar bir necha gradusga qiyshiq turadi. who: har bo'lak qaysi binoniki.
    Faqat pastak uylarga tegiladi va qo'shnisi ustiga chiqib qoladigan bino joyida qoladi."""
    import city
    street = [i for i, r in enumerate(roads) if 1 <= r[0] <= 7]
    lines = np.array([shapely.LineString(roads[i][3]) for i in street])
    wide = np.array([half[i] for i in street])
    size = B[:, 2] * B[:, 3]
    order = np.lexsort((-size, who))
    main = order[np.concatenate([[True], who[order][1:] != who[order][:-1]])]
    main = main[(B[main, 6] == 0) & (size[main] > 25)]
    boxes = city.plates(*B[main, :5].T)
    (k, i), gap = STRtree(lines).query_nearest(boxes, max_distance=16, return_distance=True, all_matches=False)
    main, boxes, front = main[k], boxes[k], gap - wide[i]
    k = (front > -1) & (front < 7)
    main, boxes, i, front = main[k], boxes[k], i[k], front[k]
    t = shapely.line_locate_point(lines[i], shapely.points(B[main, :2]))
    foot, d = along(lines, i, t)
    # ko'cha burilgan joydagi uyga tegmaymiz
    e = np.minimum(8, B[main, 2:4].max(1) / 2)
    _, d1 = along(lines, i, t - e)
    _, d2 = along(lines, i, t + e)
    bend = np.abs(np.arcsin(np.clip(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0], -1, 1)))
    off = np.arctan2(d[:, 1], d[:, 0]) - B[main, 4]
    off = (off + math.pi / 4) % (math.pi / 2) - math.pi / 4
    k = (np.abs(off) < math.radians(24)) & (bend < .12)
    main, i, front, foot, d, off, t = (a[k] for a in (main, i, front, foot, d, off, t))
    rel = B[main, :2] - foot
    side = np.where(rel[:, 0] * -d[:, 1] + rel[:, 1] * d[:, 0] >= 0, 1, -1)
    out = np.stack([-d[:, 1] * side, d[:, 0] * side], 1)
    a = B[main, 4] + off - np.arctan2(d[:, 1], d[:, 0])
    thick = np.abs(np.sin(a)) * B[main, 2] / 2 + np.abs(np.cos(a)) * B[main, 3] / 2  # burilgandan keyin ko'chaga tik yarim eni
    face = (rel * out).sum(1) - thick - wide[i]
    # ko'chaning shu tomonidagi qo'shnilar chizig'i: 60 metrlik bo'lakdagi o'rtacha
    key = (i * 2 + (side > 0)) * 1000 + np.minimum((t / 60).astype(int), 999)
    o = np.lexsort((face, key))
    at = np.flatnonzero(np.concatenate([[True], key[o][1:] != key[o][:-1], [True]]))
    level = np.empty(len(o))
    for u, v in zip(at, at[1:]):
        level[o[u:v]] = np.clip(np.median(face[o[u:v]]), .5, 6)
    move = np.where(np.abs(level - face) < 2.6, level - face, 0)
    turn, shift = np.zeros(who.max() + 1), np.zeros((who.max() + 1, 2))
    pivot = np.zeros((who.max() + 1, 2))
    g = who[main]
    turn[g], shift[g], pivot[g] = off, out * move[:, None], B[main, :2]
    N = B.copy()
    c, s = np.cos(turn[who]), np.sin(turn[who])
    q = B[:, :2] - pivot[who]
    hit = (turn[who] != 0) | (shift[who] != 0).any(1)
    N[hit, 0] = (pivot[who, 0] + q[:, 0] * c - q[:, 1] * s + shift[who, 0])[hit]
    N[hit, 1] = (pivot[who, 1] + q[:, 0] * s + q[:, 1] * c + shift[who, 1])[hit]
    N[hit, 4] = ((B[:, 4] + turn[who]) % math.pi)[hit]
    old = city.plates(*B[:, :5].T)
    lanes = shapely.buffer(lines, wide * .8, cap_style="flat")
    for _ in range(4):  # yangi joyi boshqa binoga yoki yo'lga kirsa, asl holiga qaytadi
        new = city.plates(*N[:, :5].T)
        u, v = STRtree(new).query(new, predicate="intersects")
        k = (who[u] != who[v]) & hit[u]
        u, v = u[k], v[k]
        more = shapely.area(shapely.intersection(new[u], new[v])) - shapely.area(shapely.intersection(old[u], old[v]))
        bad = set(who[u[more > 1.5]].tolist())
        h = np.flatnonzero(hit)
        u, v = STRtree(lanes).query(new[h], predicate="intersects")
        more = shapely.area(shapely.intersection(new[h[u]], lanes[v])) - shapely.area(shapely.intersection(old[h[u]], lanes[v]))
        bad |= set(who[h[u[more > .8]]].tolist())
        if not bad:
            break
        no = np.isin(who, list(bad))
        N[no], hit[no] = B[no], False
    print("ko'chaga to'g'rilangan uylar", len(np.unique(who[hit])), "o'rtacha burilish %.1f" % np.degrees(np.abs(off)).mean(), flush=True)
    return N
