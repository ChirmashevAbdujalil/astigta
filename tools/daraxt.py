"""Daraxtlar (static/daraxt/): Blender ichida haqiqiy barg suratlaridan novda chiziladi, daraxt esa shox-shoxiga qadar o'stiriladi.

  pip install bpy numpy scipy pillow        (Blender kutubxona holida, python 3.13)
  python tools/daraxt.py XOM static/daraxt

XOM — tools/sirt.py ishlatadigan papka (ambientCG barglari va Poly Haven po'stloqlari, CC0); yetishmagani o'zi yuklab olinadi.
Natija: novda.webp — novda va po'stloqlar, novda-n.webp — ularning qiyaligi, uzoq.webp — uzoqdagi daraxt surati, d.bin + d.json — shakllar.
"""
import io
import json
import math
import os
import sys
import urllib.request
import zipfile

import bpy
import numpy as np
from PIL import Image
from scipy.ndimage import find_objects, gaussian_filter, label
from scipy.spatial import cKDTree

RAW, OUT = map(os.path.abspath, sys.argv[1:3])
os.makedirs(OUT, exist_ok=True)
CELL, SHEET = 512, 2048
TMP = f"{RAW}/bl"
os.makedirs(TMP, exist_ok=True)


def fetch(url, path):
    if not os.path.exists(path):
        open(path, "wb").write(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "texture-fetcher/1.0"}), timeout=60).read())
    return path


def leaf_images(name, turn):
    z = zipfile.ZipFile(fetch(f"https://ambientcg.com/get?file={name}_1K-JPG.zip", f"{RAW}/{name}.zip"))
    get = lambda w: Image.open(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith(w + ".jpg")))))
    c, m = get("_Color").convert("RGB"), get("_Opacity").convert("L")
    c.putalpha(m)
    lab, _ = label(np.asarray(m) > 60)
    L = [c.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)) for s in find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 5000]
    return [i.rotate(turn, expand=True) if turn else i for i in L]


def solid(a):
    """Shaffof joylarga atrofdagi rangni yoyadi: uzoqda hoshiya chiqmaydi."""
    m, rgb = a[..., 3:], a[..., :3]
    fill, w = np.zeros_like(rgb), np.zeros_like(m)
    for s in (1.5, 5, 16, 60):
        k = gaussian_filter(m, (s, s, 0)) + 1e-6
        t = np.clip(k * 20, 0, 1) * (1 - w)
        fill += gaussian_filter(rgb * m, (s, s, 0)) / k * t
        w += t
    fill += (rgb * m).sum((0, 1)) / max(m.sum(), 1) * (1 - w)
    return np.concatenate([rgb * m + fill * (1 - m), m], 2)


# ---------------------------------------------------------------- Blender sahnasi
def scene(w, h, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = samples
    s.cycles.use_denoising = False
    s.cycles.transparent_max_bounces = 64
    s.render.film_transparent = True
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    s.world = bpy.data.worlds.new("w")
    return s


def camera(s, at, rot, scale):
    c = bpy.data.cameras.new("c")
    c.type, c.ortho_scale, c.clip_end = "ORTHO", scale, 200
    o = bpy.data.objects.new("c", c)
    o.location, o.rotation_euler = at, rot
    s.collection.objects.link(o)
    s.camera = o
    return o


def shoot(s, name):
    s.render.filepath = f"{TMP}/{name}.png"
    bpy.ops.render.render(write_still=True)
    return np.asarray(Image.open(s.render.filepath).convert("RGBA"), dtype=float) / 255


def mesh(s, V, F, UV, C, mat):
    """V — nuqtalar, F — yuzalar, UV va C — har nuqtaga."""
    me = bpy.data.meshes.new("m")
    me.from_pydata([tuple(v) for v in V], [], [tuple(int(i) for i in f) for f in F])
    ix = np.zeros(len(me.loops), dtype=int)
    me.loops.foreach_get("vertex_index", ix)
    me.uv_layers.new(name="uv").data.foreach_set("uv", np.asarray(UV, dtype=np.float32)[ix].ravel())
    a = me.color_attributes.new("ton", "FLOAT_COLOR", "POINT")
    q = np.ones((len(V), 4), dtype=np.float32)
    q[:, :3] = np.asarray(C, dtype=np.float32)
    a.data.foreach_set("color", q.ravel())
    me.materials.append(mat)
    o = bpy.data.objects.new("m", me)
    s.collection.objects.link(o)
    return o


def material(image, normal=False, ao=True):
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    t, L = m.node_tree, m.node_tree.links
    t.nodes.clear()
    n = lambda k, **a: [x := t.nodes.new(k), [setattr(x, q, v) for q, v in a.items()]][0]
    tex = n("ShaderNodeTexImage", image=image, extension="EXTEND")
    em, tr, mx, out = n("ShaderNodeEmission"), n("ShaderNodeBsdfTransparent"), n("ShaderNodeMixShader"), n("ShaderNodeOutputMaterial")
    if normal:  # kameraga nisbatan yo'nalish; orqa tomoni ham bizga qaraydi
        g, xf, add = n("ShaderNodeNewGeometry"), n("ShaderNodeVectorTransform", vector_type="NORMAL", convert_from="WORLD", convert_to="CAMERA"), n("ShaderNodeVectorMath", operation="MULTIPLY_ADD")
        add.inputs[1].default_value, add.inputs[2].default_value = (.5, .5, -.5), (.5, .5, .5)
        L.new(g.outputs["Normal"], xf.inputs[0]), L.new(xf.outputs[0], add.inputs[0]), L.new(add.outputs[0], em.inputs[0])
    else:
        ton, mul = n("ShaderNodeAttribute", attribute_name="ton"), n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
        mul.inputs[0].default_value = 1
        L.new(tex.outputs[0], mul.inputs[6]), L.new(ton.outputs[0], mul.inputs[7])
        last = mul.outputs[2]
        if ao:
            a, p, m2 = n("ShaderNodeAmbientOcclusion", samples=8), n("ShaderNodeMapRange"), n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
            a.inputs["Distance"].default_value, m2.inputs[0].default_value = .16, 1
            p.inputs[3].default_value = .30
            L.new(a.outputs["AO"], p.inputs[0]), L.new(p.outputs[0], m2.inputs[7]), L.new(last, m2.inputs[6])
            last = m2.outputs[2]
        L.new(last, em.inputs[0])
    cut = n("ShaderNodeMath", operation="GREATER_THAN")
    cut.inputs[1].default_value = .45
    L.new(tex.outputs[1], cut.inputs[0]), L.new(cut.outputs[0], mx.inputs[0]), L.new(tr.outputs[0], mx.inputs[1]), L.new(em.outputs[0], mx.inputs[2]), L.new(mx.outputs[0], out.inputs[0])
    return m


# ---------------------------------------------------------------- novdalar
# tur: barglar, burish, barg bo'yi (novda 1 birlik), oralig'i, yon shoxlar soni, rang, tarqoqligi
LEAF = {
    "chinor": (["LeafSet010"], 0, .25, .085, 9, (.80, .90, .66), 1.),
    "tut": (["LeafSet024"], 0, .165, .060, 11, (.80, .84, .70), 1.),
    "qayragoch": (["LeafSet014", "LeafSet001"], 0, .110, .040, 13, (.62, .72, .54), 1.),
    "terak": (["LeafSet023"], 90, .115, .046, 10, (.62, .74, .60), .9),
    "gul": (["LeafSet001"], 0, .150, .070, 7, (.72, .84, .62), 1.1),
    "archa": (["LeafSet019"], -90, .42, .085, 5, (.95, 1.0, .80), .5),
}
RANG = {"chinor": (.92, .86, .92), "tut": (.86, .88, .86), "qayragoch": (.95, 1.0, .92), "terak": (.88, .86, .95), "archa": (.98, .88, .78), "gul": (1, 1, 1)}
NOVDA = ["chinor", "chinor", "chinor", "tut", "tut", "tut", "qayragoch", "qayragoch", "terak", "terak", "archa", "archa", "gul", "gul"]
GUL = {112: [(.78, .03, .07), (.86, .10, .22)], 113: [(.95, .62, .05), (.93, .90, .84), (.90, .30, .48)]}


def twig(kind, seed):
    names, turn, size, gap, sides, tint, wild = LEAF[kind]
    rng = np.random.default_rng(seed)
    pool = [im for n in names for im in leaf_images(n, turn)]
    n = math.ceil(math.sqrt(len(pool) + 1))
    A = np.zeros((n * 256, n * 256, 4))
    R = []
    for i, im in enumerate(pool):
        k = 250 / max(im.size)
        im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)
        y, x = i // n * 256 + 3, i % n * 256 + 3
        A[y:y + im.height, x:x + im.width] = np.asarray(im, dtype=float) / 255
        R.append((x / n / 256, 1 - (y + im.height) / n / 256, (x + im.width) / n / 256, 1 - y / n / 256, im.width / im.height, k))
    A = solid(A)
    wy, wx = (n - 1) * 256, (n - 1) * 256  # oxirgi katak: yog'och
    A[wy:, wx:] = (.30, .23, .16, 1)
    A[wy + 128:, wx:] = (1, 1, 1, 1)  # gulbarg uchun oq
    big = max(1 / r[5] for r in R)
    Image.fromarray((A * 255).round().astype("uint8")).save(f"{TMP}/pool-{kind}.png")
    wood, oq = ((wx + 128) / n / 256, 1 - (wy + 50) / n / 256), ((wx + 128) / n / 256, 1 - (wy + 200) / n / 256)
    V, F, U, C = [], [], [], []

    def quadstrip(pts, w):
        for i, p in enumerate(pts):
            k = w * (1 - .75 * i / len(pts))
            d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
            s = np.array([d[1], -d[0], 0]) / (np.hypot(d[0], d[1]) + 1e-6) * k
            for q, z in ((-1, 0), (0, k), (1, 0)):
                V.append(p + s * q + (0, 0, z)), U.append(wood), C.append((1, 1, 1))
        b = len(V) - 3 * len(pts)
        for i in range(len(pts) - 1):
            for j in (0, 1):
                F.append((b + i * 3 + j, b + i * 3 + j + 1, b + i * 3 + j + 4, b + i * 3 + j + 3))

    def leaf(p, a, k):
        x0, y0, x1, y1, asp, kk = R[rng.integers(len(R))]
        h = size * k * (1 / kk) / big
        w = h * asp
        fold, droop, ty, tx = .25 + rng.random() * .5, .15 + rng.random() * .5, rng.normal() * .45 * wild, rng.normal() * .5 * wild
        v = .80 + rng.random() * .36
        t = np.array(tint) * v * (1 + rng.normal(size=3) * (.05, .02, .05))
        ca, sa, b = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2), len(V)
        for j in range(5):
            for i in range(5):
                u, q = i / 4 - .5, j / 4
                x, y, z = u * w, q * h, -abs(u) * w * fold - droop * h * q * q
                x, z = x * math.cos(ty) + z * math.sin(ty), z * math.cos(ty) - x * math.sin(ty)
                y, z = y * math.cos(tx) - z * math.sin(tx), z * math.cos(tx) + y * math.sin(tx)
                V.append(p + (x * ca - y * sa, x * sa + y * ca, z + .01)), U.append((x0 + (u + .5) * (x1 - x0), y0 + q * (y1 - y0))), C.append(t)
        for j in range(4):
            for i in range(4):
                F.append((b + j * 5 + i, b + j * 5 + i + 1, b + j * 5 + i + 6, b + j * 5 + i + 5))

    def shoot_(p, a, ln, w, depth):
        n, pts, out = max(4, int(ln / .035)), [p], []
        z = rng.normal() * .12
        for i in range(n):
            a += rng.normal() * .07
            p = p + np.array([math.cos(a), math.sin(a), z]) * ln / n
            pts.append(p), out.append((p, a))
        quadstrip(pts, w)
        d, side = 0, 1
        for i, (q, b) in enumerate(out):
            d += ln / n
            if d > gap and (depth or i > n * .25):
                d, side = d - gap, -side
                leaf(q, b + side * (.75 + rng.random() * .5) * (1 if kind != "archa" else .55), .62 + rng.random() * .42 if i < n - 2 else .7)
        leaf(p, a, .75)
        return out

    main = shoot_(np.array([.5, .0, 0.]), math.pi / 2, .74, .011, 0)
    for i in range(sides):
        t = .10 + .80 * i / sides
        q, a = main[int(t * len(main))]
        shoot_(q, a + (1 if i % 2 else -1) * (.62 + rng.random() * .4), (.46 - .26 * abs(t - .32)) * (.85 + rng.random() * .3) * (1.05 - t * .45), .006, 1)
    if kind == "gul":  # qat-qat gulbargli gullar
        G = GUL[seed]
        for i in range(15):
            c, z, R_ = np.array([.5 + rng.normal() * .20, .42 + rng.random() * .48, .10 + rng.random() * .1]), G[rng.integers(len(G))], .050 + rng.random() * .022
            for ring, (n_, rr, up_) in enumerate(((6, 1., .25), (6, .72, .55), (5, .42, .9))):
                for j in range(n_):
                    a, b = j / n_ * 6.283 + ring * .5 + rng.normal() * .1, len(V)
                    e, f = np.array([math.cos(a), math.sin(a), 0]), np.array([-math.sin(a), math.cos(a), 0])
                    t = np.array(z) * (.72 + .22 * ring + rng.random() * .12)
                    for q, h in ((0, 0), (.6, .5), (1, .32)):
                        for u in (-1, 0, 1):
                            V.append(c + e * q * R_ * rr + f * u * (h + .08) * R_ * rr + (0, 0, up_ * q * R_ + (abs(u) * .012) + ring * .012)), U.append(oq), C.append(t)
                    for y_ in (0, 1):
                        for x_ in (0, 1):
                            F.append((b + y_ * 3 + x_, b + y_ * 3 + x_ + 1, b + y_ * 3 + x_ + 4, b + y_ * 3 + x_ + 3))
    s = scene(CELL, CELL, 48)
    img = bpy.data.images.load(f"{TMP}/pool-{kind}.png")
    V, U, C = np.array(V), np.array(U), np.array(C)
    # tik nusxasi kvadratga sig'sin
    x = V[:, 0] - .5
    kx, ky = .487 / np.abs(x).max(), .987 / V[:, 1].max()
    V = np.c_[x * min(kx, ky * 1.15) + .5, np.maximum(V[:, 1] * min(ky, kx * 1.15), 0), V[:, 2]]
    o = mesh(s, V, F, U, C, material(img))
    camera(s, (.5, .5, 5), (0, 0, 0), 1)
    a = shoot(s, f"novda-{kind}-{seed}")
    o.data.materials[0] = material(img, True)
    s.view_settings.view_transform = "Raw"
    b = shoot(s, f"novda-{kind}-{seed}-n")
    g = a[..., :3] @ [.3, .59, .11]
    yam = (a[..., 1] >= a[..., 0] * .92)[..., None]  # gullarning rangi o'zicha qoladi
    a[..., :3] = np.clip((g[..., None] + (a[..., :3] - g[..., None]) * np.where(yam, .60, .95)) * RANG[kind], 0, 1)  # sershahar chang: rang so'niqroq
    return a, b


def bark(name, tint, gain):
    p = fetch(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_diff_1k.jpg", f"{RAW}/{name}_diff.jpg")
    q = fetch(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_nor_gl_1k.jpg", f"{RAW}/{name}_nor_gl.jpg")
    a, b = (np.asarray(Image.open(x).convert("RGB").resize((CELL, CELL), Image.LANCZOS), dtype=float) / 255 for x in (p, q))
    low = gaussian_filter(a, (70, 70, 0), mode="wrap")
    a = a - (low - a.mean((0, 1))) * .7
    g = (a @ [.3, .59, .11])[..., None]
    a = np.clip((g * .45 + a * .55) * np.array(tint) * gain, 0, 1)
    return np.dstack([a, np.ones((CELL, CELL))]), np.dstack([b, np.ones((CELL, CELL))])


def sheets():
    A, B = np.zeros((SHEET, SHEET, 4)), np.zeros((SHEET, SHEET, 4))
    cells = [(k, twig(k, 100 + i)) for i, k in enumerate(NOVDA)] + [("platan", bark("bark_platanus", (1, 1, .96), 1.25)), ("postloq", bark("bark_brown_02", (1, .97, .92), 1.))]
    for i, (k, (a, b)) in enumerate(cells):
        y, x = i // 4 * CELL, i % 4 * CELL
        A[y:y + CELL, x:x + CELL] = solid(a) if i < len(NOVDA) else a
        n = b.copy()
        n[..., :3] = np.where(b[..., 3:] > .5, b[..., :3], (.5, .5, 1))
        B[y:y + CELL, x:x + CELL] = n
    im = Image.fromarray((np.clip(A, 0, 1) * 255).round().astype("uint8"))
    im.save(f"{TMP}/novda.png")
    im.save(f"{OUT}/novda.webp", quality=84, method=6, exact=True)
    Image.fromarray((np.clip(B[..., :3], 0, 1) * 255).round().astype("uint8")).resize((1024, 1024), Image.LANCZOS).save(f"{OUT}/novda-n.webp", quality=84, method=6)


def rect(i, m=.004):
    x, y = i % 4 / 4, 1 - (i // 4 + 1) / 4
    return x + m * .5, y + m * .25, x + .25 - m * .5, y + .25 - m * .5


cell = lambda kind: [i for i, k in enumerate(NOVDA) if k == kind]
PLATAN, POSTLOQ = len(NOVDA), len(NOVDA) + 1


# ---------------------------------------------------------------- o'sish
def grow(rng, trunk, rad, inside, box, count, step=.2, up=.12):
    """Yorug'lik nuqtalariga intilib o'sadigan shoxlar. Natija: nuqta, otasi, radius."""
    lo, hi = np.array(box[0]), np.array(box[1])
    P = rng.random((count * 6, 3)) * (hi - lo) + lo
    P = P[inside(P)][:count]
    N, par = [np.zeros(3)], [-1]
    bend = rng.normal(size=2) * .05
    k = int(trunk / step)
    for i in range(1, k + 1):
        y = trunk * i / k
        N.append(np.array([bend[0] * math.sin(y * 1.1) + rng.normal() * .012, y, bend[1] * math.sin(y * .9 + 1) + rng.normal() * .012])), par.append(i - 1)
    # yetakchi novda: tana toj ichida ham davom etadi
    lead = hi[1] - (hi[1] - trunk) * .42
    while N[-1][1] < lead:
        N.append(N[-1] + (rng.normal() * .05, step, rng.normal() * .05)), par.append(len(N) - 2)
    kids = {}
    for _ in range(140):
        if len(P) < 6:
            break
        A = np.array(N)
        free = np.arange(len(A)) >= k
        d, ix = cKDTree(A[free]).query(P)
        ix = np.flatnonzero(free)[ix]
        ok = d < 2.4
        if not ok.any():
            break
        D = (P[ok] - A[ix[ok]]) / d[ok, None]
        S = np.zeros_like(A)
        np.add.at(S, ix[ok], D)
        new = []
        for i in np.unique(ix[ok]):
            if kids.get(i, 0) > 2:
                continue
            v = S[i] / (np.linalg.norm(S[i]) + 1e-6) + (0, up, 0) + rng.normal(size=3) * .16
            if par[i] >= 0:
                b = A[i] - A[par[i]]
                v = v + b / (np.linalg.norm(b) + 1e-6) * .55
            q = A[i] + v / np.linalg.norm(v) * step
            new.append(q), N.append(q), par.append(int(i))
            kids[i] = kids.get(i, 0) + 1
        if not new:
            break
        P = P[cKDTree(np.array(new)).query(P)[0] > step * 1.7]
    N, par = np.array(N), np.array(par)
    r = np.zeros(len(N))
    ch = [[] for _ in N]
    for i in range(1, len(N)):
        ch[par[i]].append(i)
    for i in range(len(N) - 1, -1, -1):
        r[i] = (.0065 ** 2.35 + sum(r[c] ** 2.35 for c in ch[i])) ** (1 / 2.35) if ch[i] else .0065
    r[ch_ := np.arange(len(N))] = r * (rad / r[0]) ** np.clip((r - .0065) / (r[0] - .0065), 0, 1)
    return N, par, r, ch


def cone(rng, H, y0, R, rad, rows, per, lift, top=False):
    """Qarag'ay va archa: tik tana, qavat-qavat shoxlar."""
    N, par, r = [np.array([0., 0, 0])], [-1], [rad]
    m = int(H / .3)
    for i in range(1, m + 1):
        N.append(np.array([0, H * i / m, 0])), par.append(i - 1), r.append(max(.008, rad * (1 - .93 * i / m)))
    for j in range(rows):
        t = j / rows
        y = y0 + (H - y0) * (1 - (1 - t) ** 1.12) * .97
        b = min(m, int(y / H * m))
        for i in range(per):
            b = min(m, max(1, int((y + rng.normal() * (H - y0) / rows * .6) / H * m)))
            wide = min(1, .35 + t * 3.2) * (1 - t ** 1.5) if top else (1 - t) ** .75 * min(1, .72 + t * 1.6)
            a, L = j * 2.4 + i * 6.283 / per + rng.normal() * .3, R * wide * (.70 + rng.random() * .5) + .14
            k, p, q = max(2, int(L / .28)), b, N[b]
            for z in range(1, k + 1):
                f = z / k
                q = N[b] + np.array([math.cos(a) * L * f, L * (lift * f - (.30 if not top else -.9) * f * (1 - f)), math.sin(a) * L * f])
                N.append(q), par.append(p), r.append(max(.006, .16 * rad * (1 - t * .6) * (1 - f)))
                p = len(N) - 1
    N, par, r = np.array(N), np.array(par), np.array(r)
    ch = [[] for _ in N]
    for i in range(1, len(N)):
        ch[par[i]].append(i)
    return N, par, r, ch


class Shape:
    def __init__(self):
        self.P, self.N, self.U, self.K, self.T, self.S, self.I = [], [], [], [], [], [], []

    def put(self, p, n, u, kind, tone, sway):
        self.P.append(p), self.N.append(n / (np.linalg.norm(n) + 1e-9)), self.U.append(u), self.K.append(kind), self.T.append(tone), self.S.append(sway)
        return len(self.P) - 1


unit = lambda v: v / (np.linalg.norm(v) + 1e-9)


def tubes(g, tree, cut, sides, skip, cellno, white):
    N, par, r, ch = tree
    x0, y0, x1, y1 = rect(cellno, .02)
    stack, H = [(0, -1)], N[:, 1].max()
    while stack:
        i, p = stack.pop()
        L = [p, i] if p >= 0 else [i]
        while ch[i]:
            k = sorted(ch[i], key=lambda c: -r[c])
            stack += [(c, i) for c in k[1:] if r[c] > cut]
            i = k[0]
            if r[i] < cut:
                break
            L.append(i)
        if len(L) < 2:
            continue
        tr = p < 0
        keep = [L[0]] + [q for z, q in enumerate(L[1:-1], 1) if z % (skip + (1 if tr else 0)) == 0] + [L[-1]]
        if tr and white:
            keep = sorted({*keep, *(z for z in L if abs(N[z][1] - 1.42) < .11 or N[z][1] < .25)}, key=lambda z: N[z][1])
        pts, R = N[keep], r[keep].copy()
        if not tr:
            R[0] = min(R[0], R[1] * 1.35)
        n = sides if tr else max(3, min(sides - 1, 3 + int(R[1] / .022)))
        rows, v = [], 0
        for z, q in enumerate(pts):
            d = unit(pts[min(z + 1, len(pts) - 1)] - pts[max(z - 1, 0)])
            X = unit(np.array([1., 0, 0]) - d * d[0]) if abs(d[0]) < .9 else unit(np.array([0, 0, 1.]) - d * d[2])
            Y = np.cross(d, X)
            if z:
                v += np.linalg.norm(q - pts[z - 1]) / max(1.1, 6.283 * R[0])
            f = v % 2
            f = f if f < 1 else 2 - f
            row = []
            for j in range(n + 1):
                a = j / n * 6.2832
                m = X * math.cos(a) + Y * math.sin(a)
                flare = 1 + (.32 * (1 + .5 * math.sin(a * 3 + 1)) if tr and z == 0 else 0)
                w = j / n * 2
                w = w if w < 1 else 2 - w
                kind = 2 if tr and white and q[1] < 1.5 else 1
                row.append(g.put(q + m * R[z] * flare, m, (x0 + (x1 - x0) * w * min(1, .35 + R[0] * 3), y0 + (y1 - y0) * f), kind, .62 + .38 * min(1, R[z] / .05) if not tr else 1 - .3 * (q[1] / H), min(1, max(0, q[1] - 1.8) / 7)))
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for j in range(n):
                g.I += [a[j], b[j], a[j + 1], a[j + 1], b[j], b[j + 1]]


def cards(g, rng, tree, count, size, cells, mid, fold, conifer, thin):
    N, par, r, ch = tree
    tip = np.flatnonzero((r < thin) & (par >= 0) & (N[:, 1] > .1))
    if not len(tip):
        return
    # bir tekis tarqalgan joylar
    d = np.full(len(tip), 9e9)
    pick, i = [], int(rng.integers(len(tip)))
    w = np.array([1.25 if not ch[t] else 1. for t in tip])
    for _ in range(min(count, len(tip))):
        pick.append(tip[i])
        d = np.minimum(d, np.linalg.norm(N[tip] - N[tip[i]], axis=1))
        i = int(np.argmax(d * w))
    while len(pick) < count:
        pick.append(int(rng.choice(tip)))
    Q = []
    for i in pick:
        b = unit(N[i] - N[par[i]])
        out = unit(N[i] - mid + 1e-6)
        ax = unit(b * .8 + out * .55 + rng.normal(size=3) * (.12 if conifer else .3) + (0, -.12 if not conifer else .05, 0))
        n = (np.array([0, 1., 0]) * (1.1 if conifer else .75) + out * .5 + rng.normal(size=3) * (.45 if conifer else .5))
        n = unit(n - ax * n.dot(ax))
        s = size * (.78 + rng.random() * .44)
        Q.append((N[i] - ax * s * .22, ax, n, np.cross(ax, n), s, cells[int(rng.integers(len(cells)))]))
    # yorug'lik: har burchakdan osmonga chiqqan nurlarni nechta shoxcha to'sadi
    Cc = np.array([q[0] + q[1] * q[4] * .5 for q in Q])
    k = np.arange(26) + .5
    y = 1 - 1.55 * k / 26
    ph = k * 2.39996
    D = np.c_[np.cos(ph) * np.sqrt(np.maximum(0, 1 - y * y)), y, np.sin(ph) * np.sqrt(np.maximum(0, 1 - y * y))]
    W = np.clip(.35 + D[:, 1], .08, None)
    ref = 300 / max(count, 1)

    def light(p):
        v = Cc - p
        t = v @ D.T
        o = (v ** 2).sum(1)[:, None] - t * t
        hit = ((t > size * .25) & (o < (size * .42) ** 2)).sum(0)
        return float((.80 ** (hit * ref ** .5) * W).sum() / W.sum())

    for p, ax, n, sd, s, c in Q:
        x0, y0, x1, y1 = rect(c)
        if rng.random() < .5:
            x0, x1 = x1, x0
        cols = [(-.5, 0), (0, fold), (.5, 0)] if fold else [(-.5, 0), (.5, 0)]
        ids = []
        for v in (0, 1):
            for u, z in cols:
                q = p + sd * u * s + ax * v * s + n * (z * s - (.10 * s if v else 0))
                o = (q - mid) * (1, .8, 1)
                ids.append(g.put(q, unit(o) + n * .45 * (1 if n @ unit(o) > -.2 else -1), (x0 + (x1 - x0) * (u + .5), y0 + (y1 - y0) * v), 0, light(q), min(1, max(.1, q[1] - 1.5) / 7 + .25 * v)))
        m = len(cols)
        for j in range(m - 1):
            a, b, c_, d_ = ids[j], ids[j + 1], ids[m + j], ids[m + j + 1]
            g.I += [a, b, d_, a, d_, c_]


def crown(rng, cy, rx, ry, low=.0, lobes=6, amp=.22):
    """Notekis toj: bo'rtiq va chuqurchalari bor ellipsoid."""
    L = [(unit(rng.normal(size=3)), rng.normal() * amp) for _ in range(lobes * 3)]
    off = rng.normal(size=2) * .12 * rx

    def f(P):
        q = (P - (off[0], cy, off[1])) / (rx, ry, rx)
        d = np.linalg.norm(q, axis=1) + 1e-6
        u = q / d[:, None]
        lim = 1 + sum(a * np.maximum(0, u @ v) ** 5 for v, a in L)
        lim = lim * np.where(u[:, 1] < 0, 1 - low * u[:, 1] ** 2, 1)
        return (d < lim) & (rng.random(len(P)) < .25 + d)
    m = 1 + amp * 1.5
    return f, ((-rx * m, cy - ry * m, -rx * m), (rx * m, cy + ry * m, rx * m))


# nom: tana, yo'g'onlik, toj markazi, eni, bo'yi, nuqtalar, yaqin karta soni va bo'yi, o'rta karta soni va bo'yi, novda, po'stloq
TUR = {
    "chinor": [(2.7, .165, 5.3, 2.15, 2.75, 900, 430, 1.15, 120, 1.95), (2.9, .19, 5.7, 2.5, 2.6, 1000, 480, 1.2, 130, 2.1), (2.6, .15, 5.6, 1.8, 3.1, 850, 400, 1.12, 110, 1.9)],
    "tut": [(2.1, .17, 3.9, 2.1, 1.65, 900, 420, .98, 115, 1.7), (2.2, .15, 4.0, 1.85, 1.75, 850, 390, .95, 105, 1.65)],
    "qayragoch": [(2.1, .16, 3.9, 1.75, 1.7, 1000, 460, .85, 120, 1.5), (2.4, .18, 4.6, 2.2, 2.2, 1000, 480, 1.0, 125, 1.8)],
    "buta": [(.12, .03, .52, .62, .50, 260, 110, .52, 34, .86), (.10, .03, .42, .50, .46, 220, 90, .46, 28, .76)],
    "gul": [(.10, .02, .36, .42, .34, 160, 70, .46, 24, .70), (.10, .02, .36, .42, .34, 160, 70, .46, 24, .70)],
    "terak": [(11.2, 1.5, .85, .15, 26, 5, 1.9, 400, .95, 115, 1.6), (12.4, 1.8, .95, .165, 28, 5, 1.8, 430, 1.0, 120, 1.7)],
    "archa": [(4.6, .25, 1.0, .085, 22, 7, .75, 260, .66, 80, 1.05)],
    "qaragay": [(12, 3.6, 2.4, .22, 24, 5, .22, 440, 1.25, 130, 2.1)],
    "oqqaragay": [(10.6, 2.9, 2.7, .22, 22, 5, .24, 440, 1.3, 130, 2.2)],
}
KONUS = {"terak", "archa", "qaragay", "oqqaragay"}
WHITE = {"chinor", "tut", "qayragoch", "terak", "oqqaragay"}


def trees():
    out = []
    for kind, L in TUR.items():
        for v, a in enumerate(L):
            rng = np.random.default_rng(sum(map(ord, kind)) * 7 + v * 31)
            if kind not in KONUS:
                trunk, rad, cy, rx, ry, n, c1, s1, c2, s2 = a
                kichik = kind in ("buta", "gul")
                f, box = crown(rng, cy, rx, ry, amp=.1 if v == 0 and kind == "qayragoch" else .22)
                tree, mid, con = grow(rng, trunk, rad, f, box, n, .07 if kichik else .2), np.array([0, cy - ry * (.35 if not kichik else .8), 0]), False
                cel, bk = [cell("gul")[v]] if kind == "gul" else cell("qayragoch" if kichik else kind), PLATAN if kind == "chinor" else POSTLOQ
            else:
                H, y0, R, rad, rows, per, lift, c1, s1, c2, s2 = a
                tp = kind == "terak"
                tree, mid, con, cel, bk = cone(rng, H, y0, R, rad, rows, per, lift, tp), np.array([0, y0 + (H - y0) * .25, 0]), not tp, cell(kind if tp else "archa"), POSTLOQ
            G = []
            trunk_ = kind not in ("buta", "gul")
            for lod, (cnt, sz) in enumerate(((c1, s1), (c2, s2))):
                g = Shape()
                tubes(g, tree, .011 if not lod else .034, (9 if not lod else 5) if trunk_ else 3, 2 if not lod else 5, bk, kind in WHITE)
                cards(g, np.random.default_rng(5 + v), tree, cnt, sz, cel, mid, .10 if not lod else 0, con, .03 if kind not in KONUS else .05)
                T = np.array(g.T)
                K = np.array(g.K)
                m = K == 0
                T[m] = np.clip(.42 + .72 * (T[m] - np.percentile(T[m], 4)) / (np.percentile(T[m], 96) - np.percentile(T[m], 4) + 1e-6), .34, 1.2)
                g.T = T
                G.append(g)
            out.append((f"{kind}{v}", G))
            print(kind, v, "shox", len(tree[0]), "uchburchak", [len(g.I) // 3 for g in G], flush=True)
    return out


def write(T):
    B, J, at = bytearray(), {}, 0
    for name, G in T:
        J[name] = []
        for g in G:
            P = np.array(g.P)
            assert np.abs(P).max() < 32
            N = np.c_[np.array(g.N) * 127, np.array(g.K)].round().astype(np.int8)
            C = np.c_[np.clip(np.array(g.T) / 1.2, 0, 1) * 255, np.clip(np.array(g.S), 0, 1) * 255].round().astype(np.uint8)
            parts = [np.c_[P * 1000, np.zeros(len(P))].round().astype("<i2"), (np.array(g.U) * 65535).round().astype("<u2"), N, np.c_[C, C], np.array(g.I, dtype="<u2")]
            J[name].append([len(B), len(P), len(g.I)])
            for p in parts:
                B += p.tobytes()
            B += b"\0" * (-len(B) % 8)
    open(f"{OUT}/d.bin", "wb").write(B)
    return J


def far(T, J):
    """Uzoqdagi daraxt: yaqin shaklning ikki yon tomondan surati."""
    A = np.zeros((1024, 2048, 4))
    for i, (name, G) in enumerate(T):
        g = G[0]
        P = np.array(g.P)
        C = np.array(g.T)[:, None] * np.where(np.array(g.K)[:, None] == 2, 7., 1.) * np.ones(3)
        w, h = np.hypot(P[:, 0], P[:, 2]).max() * 1.01, P[:, 1].max() * 1.01
        for k in (0, 1):
            s = scene(256, 256, 40)
            img = bpy.data.images.load(f"{TMP}/novda.png")
            Q = np.c_[P[:, 0], -P[:, 2], P[:, 1]] / (w * 2, 1, h)  # suratda eni va bo'yi alohida cho'ziladi
            if k:
                Q = np.c_[-P[:, 2], P[:, 0], P[:, 1]] / (w * 2, 1, h)
            mesh(s, Q, np.array(g.I).reshape(-1, 3), g.U, C, material(img, ao=False))
            camera(s, (0, -60, .5), (math.pi / 2, 0, 0), 1)
            a = shoot(s, f"uzoq-{name}-{k}")
            j = i * 2 + k
            A[j // 8 * 256:j // 8 * 256 + 256, j % 8 * 256:j % 8 * 256 + 256] = solid(a)
        J[name] += [[round(float(w * 2), 3), round(float(h), 3)], i]
    im = Image.fromarray((np.clip(A, 0, 1) * 255).round().astype("uint8"))
    im.save(f"{OUT}/uzoq.webp", quality=84, method=6, exact=True)


if __name__ == "__main__":
    if "shakl" not in sys.argv:
        sheets()
    T = trees()
    J = write(T)
    far(T, J)
    json.dump(J, open(f"{OUT}/d.json", "w"), separators=(",", ":"))
    for f in sorted(os.listdir(OUT)):
        print(f, os.path.getsize(f"{OUT}/{f}") >> 10, "KB")
