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


def reach(roads, mass, pixel, game, taken, closed, cap, least=3.):
    """Hech qaysi yo'l bormaydigan uylar to'dasiga ko'cha: to'daning uzunasi bo'ylab egilib o'tadi va cap metrgacha yaqin yo'lga ulanadi.

    mass: tom ulushi panjarasi (10 m); pixel, game: o'yin nuqtasidan panjaraga va orqaga."""
    from scipy.ndimage import distance_transform_edt, find_objects, gaussian_filter, gaussian_filter1d, label, maximum_filter
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    street = [i for i, r in enumerate(roads) if 1 <= r[0] <= 7]
    lines = np.array([shapely.LineString(roads[i][3]) for i in street])
    near = np.zeros(mass.shape, bool)
    i, t = steps(lines, 6)
    r, c = np.round(pixel(shapely.get_coordinates(shapely.line_interpolate_point(lines[i], t)))).astype(int)
    k = (r >= 0) & (c >= 0) & (r < mass.shape[0]) & (c < mass.shape[1])
    near[r[k], c[k]] = True
    marks, _ = label((gaussian_filter(mass, 1.8) > .045) & ~maximum_filter(near, 9), np.ones((3, 3)))
    tree, solid, wet = STRtree(lines), STRtree(taken), STRtree(closed)
    new, cuts = [], {}
    for n, s in enumerate(find_objects(marks), 1):
        mine = marks[s] == n
        if (mass[s] * mine).sum() < least:
            continue
        r, c = np.nonzero(mine)
        deep = distance_transform_edt(np.pad(mine, 1))[1:-1, 1:-1][r, c]
        ids = np.full((mine.shape[0] + 2, mine.shape[1] + 2), -1)
        ids[r + 1, c + 1] = np.arange(len(r))
        a, b, w = [], [], []
        for u, v in ((0, 1), (1, 0), (1, 1), (1, -1)):
            q = ids[r + 1 + u, c + 1 + v]
            k = np.flatnonzero(q >= 0)
            a.append(k), b.append(q[k]), w.append(math.hypot(u, v) * (1 + 4 / (deep[k] + deep[q[k]])))
        graph = coo_matrix((np.concatenate(w), (np.concatenate(a), np.concatenate(b))), (len(r), len(r))).tocsr()
        start = int(dijkstra(graph, directed=False, indices=0).argmax())
        far, back = dijkstra(graph, directed=False, indices=start, return_predecessors=True)
        path = [int(far.argmax())]
        while path[-1] != start:
            path.append(int(back[path[-1]]))
        cells = np.stack([r[path] + s[0].start, c[path] + s[1].start], 1).astype(float)
        if len(cells) < 6:  # bir-ikki uy: yo'lning o'zi yetib borsa bo'ldi
            w = mass[s][r, c] + 1e-6
            spine = shapely.Point(game(np.array([[(w * r).sum() / w.sum() + s[0].start, (w * c).sum() / w.sum() + s[1].start]]))[0])
        else:
            spine = shapely.simplify(shapely.LineString(game(gaussian_filter1d(cells, 2.5, axis=0, mode="nearest"))), 4)
            for walls, room in ((solid, 4), (wet, 6)):
                k = walls.query(spine, predicate="dwithin", distance=room)
                if len(k):
                    left = spine.difference(shapely.union_all(shapely.buffer(walls.geometries[k], room)))
                    spine = max(getattr(left, "geoms", [left]), key=lambda g: g.length)
            if spine.length < 20:
                continue
        gates = []
        spots = np.arange(0, spine.length, 20) if spine.length else [0]
        for at in spots:
            p = spine.interpolate(at) if spine.length else spine
            j, d = tree.query_nearest(p, return_distance=True, all_matches=False)
            q = shapely.shortest_line(p, lines[j[0]])
            beside = max(q.intersection(spine.buffer(38)).length - 45, 0)  # ko'cha yonidan yurib boradigan ulanish yomon
            gates.append((float(d[0]) + 2 * beside, float(d[0]), float(at), p, int(j[0])))
        for _, d, at, p, j in sorted(gates, key=lambda g: g[0])[:25]:
            if d > cap:
                continue
            t = lines[j].project(p)
            t = 0. if t < 3 else lines[j].length if t > lines[j].length - 3 else t
            q = lines[j].interpolate(t)
            w = shapely.LineString([q, p])
            if len(solid.query(w, predicate="dwithin", distance=3.2)) or len(wet.query(w, predicate="dwithin", distance=2)):
                continue
            kind = 3 if spine.length > 150 else LANE
            if 0 < t < lines[j].length:
                cuts.setdefault(street[j], []).append((t, (q.x, q.y)))
            new.append((kind, 0, 0, np.array(w.coords)))
            for u, v in ((0, at), (at, spine.length)):
                if v - u > 4:
                    g = np.array(shapely.ops.substring(spine, u, v).coords)
                    g[-1 if u == 0 else 0] = p.x, p.y
                    new.append((kind, 0, 0, g))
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
        # ikki uy orasidagi 27 metrgacha bo'sh joy ham hovli: haqiqiy mahallada qator uzilmaydi
        full = mass > LEAST
        gap = ~full & (mass > .02)
        for a, b in runs(i, gap, 1):
            if b - a <= 9 and a and b < len(i) and i[a - 1] == i[a] == i[b] and full[a - 1] and full[b]:
                full[a:b] = True
        mass = np.where(full, np.maximum(mass, LEAST), mass)
        k = np.flatnonzero(full)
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
    """Xaritada chizilgan uylarni ko'chaga parallel qilib, birinchi qatorning old devorini bitta chiziqqa keltiradi.

    who: har bo'lak qaysi binoniki. Uy va do'konlar har qancha qiyshiq bo'lsa ham buriladi; katta binolar (maktab, zavod,
    ko'p qavatli uy) faqat biroz, masjid esa hech qachon: u qiblaga qaragan. Joyi torlik qilsa uy ozgina kichrayadi."""
    import city
    street = [i for i, r in enumerate(roads) if 1 <= r[0] <= 8]
    lines = np.array([shapely.LineString(roads[i][3]) for i in street])
    wide = np.array([half[i] for i in street])
    size = B[:, 2] * B[:, 3]
    order = np.lexsort((-size, who))
    main = order[np.concatenate([[True], who[order][1:] != who[order][:-1]])]
    small = np.isin(B[:, 6], (city.HOUSE, city.SHOP, city.CANOPY))
    main = main[(B[main, 6] != city.MOSQUE) & (size[main] > 12)]
    boxes = city.plates(*B[main, :5].T)
    (k, i), gap = STRtree(lines).query_nearest(boxes, max_distance=150, return_distance=True, all_matches=False)
    main, boxes, front = main[k], boxes[k], gap - wide[i]
    t = shapely.line_locate_point(lines[i], shapely.points(B[main, :2]))
    foot, _ = along(lines, i, t)
    e = np.clip(B[main, 2:4].max(1) / 2, 4, 12)  # burilishda uy ko'cha yoyining vatariga qaraydi
    (p, _), (q, _) = along(lines, i, t - e), along(lines, i, t + e)
    d = q - p
    d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    off = np.arctan2(d[:, 1], d[:, 0]) - B[main, 4]
    off = (off + math.pi / 4) % (math.pi / 2) - math.pi / 4
    k = small[main] | (np.abs(off) < math.radians(12))
    main, i, front, foot, d, off, t = (a[k] for a in (main, i, front, foot, d, off, t))
    rel = B[main, :2] - foot
    side = np.where(rel[:, 0] * -d[:, 1] + rel[:, 1] * d[:, 0] >= 0, 1, -1)
    out = np.stack([-d[:, 1] * side, d[:, 0] * side], 1)
    a = B[main, 4] + off - np.arctan2(d[:, 1], d[:, 0])
    thick = np.abs(np.sin(a)) * B[main, 2] / 2 + np.abs(np.cos(a)) * B[main, 3] / 2  # burilgandan keyin ko'chaga tik yarim eni
    face = (rel * out).sum(1) - thick - wide[i]
    first = (front < 8) & small[main]
    # ko'chaning shu tomonidagi qo'shnilar chizig'i: 60 metrlik bo'lakdagi o'rtacha
    key = np.where(first, (i * 2 + (side > 0)) * 1000 + np.minimum((t / 60).astype(int), 999), -1 - np.arange(len(i)))
    o = np.lexsort((face, key))
    at = np.flatnonzero(np.concatenate([[True], key[o][1:] != key[o][:-1], [True]]))
    level = np.empty(len(o))
    for u, v in zip(at, at[1:]):
        level[o[u:v]] = np.clip(np.median(face[o[u:v]]), .6, 6)
    move = np.where(first & (level - face < 7) & (level - face > -4.5), level - face, 0)
    count = who.max() + 1
    turn, shift, pivot = np.zeros(count), np.zeros((count, 2)), np.zeros((count, 2))
    g = who[main]
    turn[g], shift[g], pivot[g] = off, out * move[:, None], B[main, :2]
    old, lanes = city.plates(*B[:, :5].T), shapely.buffer(lines, wide * .8, cap_style="flat")
    flat = STRtree(lanes)

    def put(rows, scale, moved):
        w = who[rows]
        c, s = np.cos(turn[w]) * scale, np.sin(turn[w]) * scale
        q = B[rows, :2] - pivot[w]
        n = B[rows].copy()
        n[:, 0] = pivot[w, 0] + q[:, 0] * c - q[:, 1] * s + shift[w, 0] * moved
        n[:, 1] = pivot[w, 1] + q[:, 0] * s + q[:, 1] * c + shift[w, 1] * moved
        n[:, 2:4] *= scale
        n[:, 4] = (n[:, 4] + turn[w]) % math.pi
        return n
    # avval hammasi buriladi, keyin sig'maganlari bosqichma-bosqich yumshatiladi; oxirgisi — asl holi
    tries = [(1, 1), (1, 0), (.96, 1), (.96, 0), (.92, .5), (.88, 1), (.88, 0), (.82, .5), (.76, 1), (.76, 0), None]
    level = np.full(count, -1)
    level[g] = 0
    N = B.copy()
    fresh = level[who] >= 0
    for turns in range(3 * len(tries)):
        for n in np.unique(level[who[fresh]]).tolist():
            rows = np.flatnonzero(fresh & (level[who] == n))
            N[rows] = B[rows] if n < 0 or tries[n] is None else put(rows, *tries[n])
        new = city.plates(*N[:, :5].T)
        live = level[who] >= 0
        f = np.flatnonzero(fresh)  # faqat hozir qimirlaganlari va ularning qo'shnilari tekshiriladi
        u, v = STRtree(new).query(new[f])
        u = f[u]
        k = who[u] != who[v]
        u, v = u[k], v[k]
        k = shapely.intersects(new[u], new[v])
        u, v = np.concatenate([u[k], v[k]]), np.concatenate([v[k], u[k]])
        u, v = u[live[u]], v[live[u]]
        more = shapely.area(shapely.intersection(new[u], new[v])) - shapely.area(shapely.intersection(old[u], old[v]))
        k = more > 1.2
        u, v = who[u[k]], who[v[k]]
        # ikkalasi ham surilgan bo'lsa, kamroq yon bergani (teng bo'lsa kattaroq raqamlisi) yana yon beradi
        k = (level[v] < 0) | (level[u] < level[v]) | (level[u] == level[v]) & (u > v)
        bad = set(u[k].tolist())
        h = np.flatnonzero(live & fresh)
        u, v = flat.query(new[h], predicate="intersects")
        more = shapely.area(shapely.intersection(new[h[u]], lanes[v])) - shapely.area(shapely.intersection(old[h[u]], lanes[v]))
        bad |= set(who[h[u[more > .8]]].tolist())
        if not bad:
            break
        if turns % 6 == 0:
            print("  sig'maganlar", len(bad), flush=True)
        bad = np.array(sorted(bad))
        level[bad] += 1
        level[bad[level[bad] >= len(tries) - 1]] = -2
        fresh = np.isin(who, bad)
    done = level[g] >= 0
    print("ko'chaga to'g'rilangan uylar", int(done.sum()), "sig'magani", int((~done).sum()), "kichraygani", int((level[g] > 0).sum()), "bosqich", turns + 1, flush=True)
    return N
