"""Ot modeli: silliq hajmlardan (SDF) yasaladi, 16 suyakka bog'lanadi → static/ot/ot.bin, ot.json.

  python tools/ot.py        (numpy, scipy, scikit-image kerak)

O'qlar: x — oldinga, y — tepaga, z — o'ngga, metr. Yurish-chopish harakati static/ot.js da hisoblanadi."""
import json
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

OUT = Path(__file__).resolve().parent.parent / "static/ot"
rng = np.random.default_rng(5)
CELL = .0165  # yaqindan; uzoqdagi nusxasi 2,2 barobar yirik katakda


def cone(p, a, b, ra, rb, zs=1.0):
    """Uchlari har xil yo'g'onlikdagi kapsula; zs — yonidan siqilishi."""
    s = np.array([1, 1, 1 / zs])
    p, a, b = p * s, np.array(a) * s, np.array(b) * s
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def body(p):
    q = p.copy()
    q[..., 2] = np.abs(q[..., 2])
    d = None
    tana = [(-.60, 1.30, .185), (-.44, 1.245, .275), (-.16, 1.185, .285), (.12, 1.165, .30), (.34, 1.18, .30), (.52, 1.215, .215)]
    for a, b in zip(tana, tana[1:]):
        v = cone(q, (*a[:2], 0), (*b[:2], 0), a[2], b[2], .86)
        d = v if d is None else smin(d, v, .05)
    add = lambda v, k: smin(d, v, k)
    d = add(cone(q, (.34, 1.42, 0), (.05, 1.43, 0), .075, .05, .7), .10)            # yag'rin
    d = add(cone(q, (-.47, 1.25, .10), (-.42, 1.05, .12), .185, .15, .85), .06)      # son
    d = add(cone(q, (.42, 1.16, .11), (.37, .98, .13), .165, .115, .75), .06)        # kurak
    d = add(cone(q, (.44, 1.27, 0), (.70, 1.60, 0), .225, .150, .58), .10)           # bo'yin
    d = add(cone(q, (.70, 1.60, 0), (.86, 1.82, 0), .150, .105, .62), .06)
    d = add(cone(q, (.86, 1.86, 0), (1.02, 1.74, 0), .108, .102, .72), .05)          # bosh
    d = add(cone(q, (1.00, 1.76, 0), (1.24, 1.545, 0), .092, .062, .72), .05)
    d = add(cone(q, (1.24, 1.545, 0), (1.285, 1.50, 0), .064, .058, .86), .03)
    d = add(cone(q, (.95, 1.755, .03), (1.03, 1.68, .03), .075, .05, .8), .04)       # jag'
    d = add(cone(q, (1.0, 1.835, .063), (1.03, 1.82, .064), .022, .02), .025)        # qosh suyagi
    d = add(cone(q, (.855, 1.95, .045), (.875, 2.075, .062), .030, .006, .7), .018)  # quloq
    # oyoqlar: [bo'g'im, yo'g'onligi]
    for leg in ([(.38, 1.00, .15, .105), (.355, .84, .155, .072), (.375, .545, .155, .046)],
                [(.375, .545, .155, .047), (.372, .47, .155, .040), (.365, .20, .155, .029), (.36, .165, .155, .039), (.40, .085, .155, .034)],
                [(-.44, 1.06, .15, .155), (-.37, .90, .155, .105), (-.575, .63, .145, .050)],
                [(-.60, .605, .145, .052), (-.575, .50, .145, .038), (-.545, .21, .145, .031), (-.545, .165, .145, .041), (-.50, .085, .145, .035)]):
        for a, b in zip(leg, leg[1:]):
            d = add(cone(q, a[:3], b[:3], a[3], b[3]), .028)
    for x, z in ((.405, .155), (-.495, .145)):                                        # tuyoq
        d = add(np.maximum(cone(q, (x, .10, z), (x + .022, .0, z), .046, .066), -q[..., 1]), .008)
    return d


def mesh(f, lo, hi, cell):
    n = np.ceil((np.array(hi) - lo) / cell).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * cell for i in range(3)]
    v = np.empty(n, np.float32)
    for i, x in enumerate(ax[0]):
        P = np.stack(np.meshgrid([x], ax[1], ax[2], indexing="ij"), -1)
        v[i] = f(P)[0]
    P, F, _, _ = marching_cubes(v, 0, spacing=(cell,) * 3)
    P = P + lo
    e = 1e-3
    N = np.stack([f(P + np.eye(3)[i] * e) - f(P - np.eye(3)[i] * e) for i in range(3)], 1)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if (c * N[F[:, 0]]).sum() < 0:
        F = F[:, ::-1]
    return P, N, F


# suyaklar: nomi, otasi, boshi, oxiri
BONES = [("tana", -1, (-.45, 1.25, 0), (.40, 1.22, 0)), ("boyin", 0, (.46, 1.32, 0), (.84, 1.80, 0)), ("bosh", 1, (.86, 1.84, 0), (1.28, 1.50, 0)),
         ("dum1", 0, (-.72, 1.36, 0), (-.86, 1.05, 0)), ("dum2", 3, (-.86, 1.05, 0), (-.88, .55, 0))]
for s, z in (("o", 1), ("ch", -1)):
    k = len(BONES)
    BONES += [("old" + s, 0, (.38, 1.02, .15 * z), (.375, .55, .155 * z)), ("tiz" + s, k, (.375, .545, .155 * z), (.365, .17, .155 * z)), ("panja" + s, k + 1, (.362, .165, .155 * z), (.42, .02, .155 * z)),
              ("son" + s, 0, (-.44, 1.10, .15 * z), (-.575, .63, .145 * z)), ("boldir" + s, k + 3, (-.60, .605, .145 * z), (-.545, .17, .145 * z)), ("tovon" + s, k + 4, (-.545, .165, .145 * z), (-.48, .02, .145 * z))]


def weights(P, only=None):
    W = np.zeros((len(P), len(BONES)))
    for i, (name, _, a, b) in enumerate(BONES):
        if only is not None and i not in only or only is None and name.startswith("dum"):
            continue
        a, b = np.array(a), np.array(b)
        d = b - a
        t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
        r = np.linalg.norm(P - a - t[:, None] * d, axis=1)
        w = 1 / np.maximum(r, .012) ** 5
        if name == "tana":
            r = np.linalg.norm((P - np.array([-.02, 1.2, 0])) / [.68, .30, .27], axis=1)
            w = 1 / np.maximum(.10 * r ** 2, .012) ** 5
        side = 1 if name[-1] == "o" else -1
        if name.startswith(("old", "tiz", "panja", "son", "boldir", "tovon")):
            w = np.where(P[:, 2] * side > .015, w, 0) * np.where(P[:, 1] < 1.22, 1, 0)
        W[:, i] = w
    k = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, k, 1)
    return k, w / w.sum(1, keepdims=True)


parts = []


def put(P, N, F, C, flag, w):
    """C — rang (0..1), flag — 1 bo'lsa ot tusiga bo'yaladi."""
    n = len(P)
    parts.append((P, N, F, np.broadcast_to(C, (n, 3)), np.broadcast_to(np.asarray(flag, float), (n,)), w))


def coat(P):
    """Terining soyalanishi: oyoq uchlari va tumshug'i to'qroq, qorni ochroq; tuyog'i, ko'zi alohida rangda."""
    x, y, z = P.T
    s = np.full(len(P), 1.0) + .10 * np.clip((y - 1.25) / .3, -1, 1)
    s *= 1 - .62 * np.clip((.62 - y) / .3, 0, 1)
    head = (x > .8) & (y > 1.4)
    s *= np.where(head, 1 - .6 * np.clip((x - 1.13) / .15, 0, 1), 1)
    s += rng.normal(0, .012, len(P))
    C, f = np.repeat(s[:, None], 3, 1), np.ones(len(P))
    for on, c in (((y < .092), (.10, .085, .07)),
                  (head & (np.hypot(x - 1.035, y - 1.792) < .023) & (abs(z) > .05), (.012, .008, .006)),
                  (head & (np.hypot(x - 1.283, y - 1.532) < .013) & (abs(z) > .02), (.02, .014, .012))):
        C[on], f[on] = c, 0
    return C, f


def patch(P, N, F, on, lift, colour):
    """Tananing bir bo'lagini ko'tarib, ustiga yopilgan narsa (yopinchiq, kamar) qiladi."""
    keep = on[F].all(1)
    used = np.unique(F[keep])
    m = np.full(len(P), -1)
    m[used] = np.arange(len(used))
    p = P[used]
    put(p + N[used] * lift, N[used], m[F[keep]], colour(p) if callable(colour) else np.array(colour), 0, weights(p))


def ribbon(path, w0, w1, axis, col, w):
    """Yol va dumning bitta tutami: yassi, uchi ingichka."""
    P = np.array(path)
    t = np.linspace(0, 1, len(P))[:, None]
    wide = (w0 + (w1 - w0) * t ** 1.5) * np.array(axis)
    d = np.gradient(P, axis=0)
    n = np.cross(d, np.array(axis))
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    V = np.concatenate([P - wide / 2, P + n * w0 * .25, P + wide / 2])
    k = len(P)
    F = np.array([f for i in range(k - 1) for a, b in ((0, k), (k, 2 * k)) for f in ((a + i, a + i + 1, b + i), (b + i, a + i + 1, b + i + 1))])
    put(V, np.concatenate([n - .4 * np.array(axis), n, n + .4 * np.array(axis)]), F, np.array(col), 2, weights(V, w))


def tube(path, r, col, w=None, m=6):
    P = np.array(path, float)
    d = np.gradient(P, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    u = np.cross(d, [0.02, .3, 1.])
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    v = np.cross(d, u)
    a = np.arange(m) / m * 2 * np.pi
    N = (u[:, None] * np.cos(a)[None, :, None] + v[:, None] * np.sin(a)[None, :, None]).reshape(-1, 3)
    V = np.repeat(P, m, 0) + N * r
    F = np.array([f for i in range(len(P) - 1) for j in range(m) for p, q in [((j + 1) % m, 0)] for f in ((i * m + j, i * m + p, i * m + m + j), (i * m + p, i * m + m + p, i * m + m + j))])
    put(V, N, F, np.array(col), 0, weights(V, w))


def ot(q):
    """q — katak yirikligi (1 — yaqin, 2.2 — uzoq). Bayt satri, nuqta va indeks sonini qaytaradi."""
    parts.clear()
    P, N, F = mesh(body, (-.85, -.01, -.42), (1.40, 2.12, .42), CELL * q)
    C, f = coat(P)
    put(P, N, F, C, f, weights(P))
    x, y, z = P.T
    # yopinchiq: qizil, zar hoshiyali, etagi uchburchak naqshli
    low = .93
    cloth = (x > -.46) & (x < .20) & (y > low) & ~((y < 1.02) & (abs(z) < .12))

    def naqsh(p):
        a, b = p[:, 0], p[:, 1]
        e = np.minimum(np.minimum(a + .46, .20 - a), b - low)
        c = np.tile([.42, .035, .05], (len(p), 1))
        c[(e < .075)] = [.05, .09, .26]
        c[(e < .055) & (e > .02)] = [.72, .47, .10]
        t = np.abs((a * 9) % 1 - .5) + np.abs((b * 9) % 1 - .5)
        c[(e > .09) & (t < .2)] = [.72, .47, .10]
        return c
    patch(P, N, F, cloth, .016, naqsh)
    patch(P, N, F, (x > .09) & (x < .15) & (y > .8) & (y < 1.2) & (abs(z) < .4), .024, (.07, .035, .02))       # qorin kamari
    patch(P, N, F, (x > .40) & (x < .72) & (abs(y - 1.22 - (x - .4) * .1) < .022) & (abs(z) > .02), .012, (.30, .03, .04))  # ko'krak kamari
    # yugan: tumshuq, peshona va yonoq tasmalari
    s = (x - 1.0) * .745 - (y - 1.76) * .667
    head = (x > .80) & (y > 1.40)
    for on in (abs(s - .165) < .013, (abs(s + .085) < .013) & (y > 1.72), (s > -.09) & (s < .165) & (abs((x - 1.0) * .667 + (y - 1.76) * .745 + .012) < .013) & (abs(z) > .03)):
        patch(P, N, F, on & head, .007, (.16, .06, .025))
    # egar: old qoshi baland, o'zbekcha

    def egar(p):
        r = p.copy()
        r[..., 2] = np.abs(r[..., 2])
        d = cone(r, (.05, 1.475, 0), (-.30, 1.49, 0), .055, .06, 2.4)
        d = smin(d, cone(r, (.075, 1.49, .10), (.10, 1.60, 0), .035, .040), .04)
        d = smin(d, cone(r, (.10, 1.60, 0), (.115, 1.665, 0), .032, .030), .03)
        d = smin(d, cone(r, (-.33, 1.50, .13), (-.36, 1.585, 0), .032, .034), .04)
        return smin(d, cone(r, (-.05, 1.42, .19), (-.10, 1.20, .295), .045, .03, .8), .05)
    p, n, t = mesh(egar, (-.46, 1.12, -.38), (.20, 1.72, .38), .014 * q)
    c = np.tile([.20, .075, .028], (len(p), 1))
    c[(p[:, 1] > 1.52) & ((p[:, 0] > .06) | (p[:, 0] < -.31))] = [.62, .40, .10]
    put(p, n, t, c, 0, (np.zeros((len(p), 4), int), np.tile([1., 0, 0, 0], (len(p), 1))))
    for k in (-1, 1):   # uzangi
        tube([(-.03, 1.36, .285 * k), (-.02, 1.10, .345 * k), (-.02, .90, .355 * k)], .011, (.12, .05, .02), [0], 5)
        a = np.linspace(0, 2 * np.pi, 13)
        tube([(-.02 + .062 * np.sin(g), .845 + .062 * np.cos(g), .355 * k) for g in a], .008, (.55, .55, .52), [0], 5)
        tube([(1.215, 1.545, .062 * k), (1.0, 1.62, .10 * k), (.72, 1.60, .13 * k), (.45, 1.60, .10 * k), (.26, 1.68, .05 * k)], .0075, (.12, .05, .02), [0, 1, 2], 5)
    # yol: bo'yin ustidan o'ng yonga tushadi
    crest = lambda t: np.array([.33 + t * .545, 1.50 + t * .475 - .05 * np.sin(t * np.pi), 0])
    for i in range(m := int(110 / q)):
        t = i / (m - 1)
        a, k = crest(t) + rng.normal(0, .004, 3), 1 if rng.random() < .88 else -1
        L = (.17 + .13 * np.sin(np.clip(t, 0, 1) * np.pi)) * (.8 + rng.random() * .4)
        thick = .060 + .062 * (1 - t)
        g = rng.random() * .4 + .8
        path = [a, a + [-.01, .02, .05 * k], a + [-.03, -L * .35, (thick + .026) * k], a + [-.05, -L * .75, (thick + .045) * k], a + [-.05 + rng.normal(0, .02), -L * 1.15, (thick + .05) * k]]
        ribbon(path, .058 * q ** .8, .006, (.93, .36, 0), (g, g, g), [0, 1] if t < .85 else [1])
    for i in range(12):  # kokil
        a = np.array([.90 + rng.random() * .02, 1.965, rng.normal(0, .022)])
        ribbon([a, a + [.07, -.02, 0], a + [.12, -.09, a[2] * .3], a + [.16, -.17, a[2] * .5]], .030, .004, (0, 0, 1), (.95,) * 3, [2])
    for i in range(int(90 / q)):  # dum
        e = rng.normal(0, 1, 2) * [.020, .030]
        L, g = .75 + rng.random() * .3, rng.random() * .4 + .75
        a = np.array([-.735, 1.37 + e[0] * .5, e[1] * .8])
        path = [a, a + [-.075, -.05, e[1] * .4], a + [-.125 + e[0], -.24 * L, e[1] * 1.3], a + [-.15 + e[0] * 2, -.60 * L, e[1] * 2.2], a + [-.13 + e[0] * 2.5, -1.0 * L, e[1] * 2.0]]
        ribbon(path, .062 * q ** .8, .008, (0, np.sin(i), np.cos(i)) if i % 2 else (0, 0, 1), (g, g, g), [3, 4])
    o = 0
    P, N, F, C, fl, K, W = [], [], [], [], [], [], []
    for p, n, t, c, g, (k, w) in parts:
        P.append(p), N.append(n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)), F.append(t + o), C.append(c), fl.append(g), K.append(k), W.append(w)
        o += len(p)
    P, N, F, C, fl, K, W = (np.concatenate(v) for v in (P, N, F, C, fl, K, W))
    if W.shape[1] < 4:
        raise SystemExit("vazn")
    w8 = np.round(W * 255).astype(int)
    w8[np.arange(len(w8)), w8.argmax(1)] += 255 - w8.sum(1)
    raw = b"".join([np.c_[P * 5000, np.zeros(o)].round().astype("<i2").tobytes(), np.c_[N * 127, np.zeros(o)].round().astype("i1").tobytes(),
                    (np.clip(np.c_[np.sqrt(np.clip(C, 0, 1.44) / 1.44), fl / 2], 0, 1) * 255).round().astype("u1").tobytes(), K.astype("u1").tobytes(), w8.astype("u1").tobytes(), F.astype("<u4" if o > 65535 else "<u2").tobytes()])
    print(o, "nuqta", len(F) // 3 if F.ndim == 1 else len(F), "uchburchak")
    return raw, o, int(F.size)


def main():
    B, L = b"", []
    for q in (1, 2.2):
        raw, n, i = ot(q)
        L.append([len(B), n, i])
        B += raw + b"\0" * (-len(raw) % 8)
    OUT.mkdir(exist_ok=True)
    (OUT / "ot.bin").write_bytes(B)
    (OUT / "ot.json").write_text(json.dumps({"l": L, "b": [[b[0], b[1], *(round(v, 3) for v in b[2])] for b in BONES]}, separators=(",", ":")))
    print(len(B) // 1024, "KB")


if __name__ == "__main__":
    main()
