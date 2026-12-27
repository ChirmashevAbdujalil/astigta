"""Ko'cha, yer va daraxt teksturalari (static/sirt/). Hammasi haqiqiy suratlardan, CC0 (erkin foydalaniladigan) litsenziya.

  python tools/sirt.py XOM static/sirt        kerakli paketlar: numpy, scipy, pillow

Manba: Poly Haven (https://polyhaven.com) va ambientCG (https://ambientcg.com). XOM papkasida yetishmagan fayllar o'zi yuklab olinadi.
Ikki xil fayl bor: "qiyalik" — R,G sirt qiyaligi, B och-to'qligi (gisht.webp kabi); "rang" — oddiy rangli surat.
"""
import io
import os
import sys
import urllib.request
import zipfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

raw, out = sys.argv[1:3]
os.makedirs(raw, exist_ok=True)
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(11)


def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "texture-fetcher/1.0"}), timeout=60).read()


def haven(name, kind="diff"):
    path = f"{raw}/{name}_{kind}.jpg"
    if not os.path.exists(path):
        open(path, "wb").write(fetch(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_{kind}_1k.jpg"))
    return Image.open(path).convert("RGB")


def leaves(name):
    """Bitta suratdagi alohida barglar ro'yxati (RGBA)."""
    path = f"{raw}/{name}.zip"
    if not os.path.exists(path):
        open(path, "wb").write(fetch(f"https://ambientcg.com/get?file={name}_1K-JPG.zip"))
    z = zipfile.ZipFile(path)
    get = lambda w: Image.open(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith(w + ".jpg")))))
    c, m = get("_Color").convert("RGB"), get("_Opacity").convert("L")
    c.putalpha(m)
    from scipy.ndimage import find_objects, label
    lab, _ = label(np.asarray(m) > 60)
    return [c.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)) for s in find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 5000]


def arr(im, n):
    return np.asarray(im.resize((n, n), Image.LANCZOS), dtype=float) / 255


def even(a, sigma=90, keep=.35):
    """Yirik dog'larni tekislaydi: takrorlanish ko'zga tashlanmasin."""
    low = gaussian_filter(a, (sigma, sigma) + (0,) * (a.ndim - 2), mode="wrap")
    mean = a.mean((0, 1))
    return a - (low - mean) * (1 - keep)


def save(a, name, q=86):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).round().astype("uint8"))
    im.save(f"{out}/{name}.webp", quality=q, method=6, exact=True)
    print(name, im.size, os.path.getsize(f"{out}/{name}.webp") // 1024, "KB")


def relief(name, n, file, gain=1., tone=.16, sigma=60):
    """Qiyalik fayli: och-to'qlik o'rtachasi .5, tarqoqligi `tone`."""
    nor, l = arr(haven(name, "nor_gl"), n), even(arr(haven(name), n) @ [.3, .59, .11], sigma)
    l = .5 + (l - l.mean()) / l.std() * tone
    save(np.stack([.5 + (nor[..., 0] - nor[..., 0].mean()) * gain, .5 + (nor[..., 1] - nor[..., 1].mean()) * gain, l], 2), file)


relief("asphalt_04", 768, "asfalt", 1.5, .15, 40)
relief("pavement_03", 768, "yolka", 1.2, .17, 80)

# binolar suvog'i: haqiqiy bo'yalgan devor
relief("painted_plaster_wall", 512, "devor", 1.6, .13, 400)

# yoriqlar: R — 30 metrlik katta yoriq va yamoqlar, G — 3 metrlik yoriq, B — suvoqdagi iz va dog'
big, small, wall = (even(arr(haven(k), 768) @ [.3, .59, .11], 70, .5) for k in ("aerial_asphalt_01", "asphalt_02", "white_plaster_02"))
save(np.stack([.5 + (a - np.median(a)) / a.std() * t for a, t in ((big, .15), (small, .17), (wall, .16))], 2), "yoriq")


# yer: chapda tuproq, o'ngda maysa bo'lgan ikki alohida rangli fayl
def ground(names, weight, file, sat=1.):
    a = sum(even(arr(haven(k), 512), 50, .3) * w for k, w in zip(names, weight))
    g = a @ [.3, .59, .11]
    a = g[..., None] + (a - g[..., None]) * sat
    print(file, "o'rtacha", (a.mean((0, 1)) ** 2.2).round(4))
    save(a, file, 82)


ground(["grass_path_3"], [1], "tuproq", .8)
g = even(arr(haven("leafy_grass"), 512), 50, .3)
g[..., 0] *= np.where(g[..., 0] > g[..., 1], .80, 1)  # qizil xazon kamroq
save(np.clip(g * [.86, .96, .74], 0, 1), "maysa", 82)
print("maysa o'rtacha", ((g * [.86, .96, .74]).mean((0, 1)) ** 2.2).round(4))


# daraxt: 1024×1024 varaq. Yuqorida chinor va tut shoxchasi, pastda terak shoxchasi, po'stloq va o't
def solid(im):
    """Shaffof joylarga atrofdagi barg rangini yoyadi: uzoqda oq hoshiya chiqmaydi."""
    a = np.asarray(im, dtype=float) / 255
    m = a[..., 3:]
    rgb = a[..., :3]
    fill, w = np.zeros_like(rgb), np.zeros_like(m)
    for s in (2, 6, 18, 60):
        k = gaussian_filter(m, (s, s, 0)) + 1e-6
        v = gaussian_filter(rgb * m, (s, s, 0)) / k
        t = np.clip(k * 20, 0, 1) * (1 - w)
        fill += v * t
        w += t
    fill += (rgb * m).sum((0, 1)) / m.sum() * (1 - w)
    return np.concatenate([rgb * m + fill * (1 - m), m], 2)


def branch(kinds, size, count, tint, S=512, spread=.42):
    """Haqiqiy barglardan yasalgan shoxcha: pastdan chiqqan novdalar, to'q barglar orqada."""
    pool, im = [x for k in kinds for x in leaves(k)], Image.new("RGBA", (S * 2, S * 2))
    d, pts = ImageDraw.Draw(im), []
    for i in range(9):
        a, p = -np.pi / 2 + (i - 4) * .36 + rng.normal() * .08, np.array([S + rng.normal() * 12, S * 1.5])
        for j in range(15):
            a += rng.normal() * .13
            q = p + np.array([np.cos(a), np.sin(a)]) * S * .088
            if np.hypot(q[0] - S, (q[1] - S) * .95) > S * .84:
                break
            d.line([*p, *q], fill=(74, 58, 40, 255), width=max(3, 9 - j // 2))
            p = q
            pts.append((*p, a))
    for i in range(count):
        t = i / count
        if i % 3:
            x, y, a = pts[rng.integers(len(pts))]
            x, y = x + rng.normal() * S * .07, y + rng.normal() * S * .07
        else:
            r, b = S * .86 * np.sqrt(rng.random()), rng.random() * 6.283
            x, y = S + np.cos(b) * r, S + np.sin(b) * r
            a = np.arctan2(y - S * 1.3, x - S)
        if np.hypot(x - S, y - S) > S * (.80 + .1 * np.sin(np.arctan2(y - S, x - S) * 5 + len(kinds))):
            continue
        leaf = pool[rng.integers(len(pool))]
        k = size * 2 * (.75 + rng.random() * .5) / max(leaf.size)
        sq = .55 + rng.random() * .45  # barg yon tomonga qiyshaygan
        leaf = leaf.resize((max(4, int(leaf.width * k * sq)), max(4, int(leaf.height * k))), Image.LANCZOS)
        v = (.42 + .62 * t) * (.86 + rng.random() * .28)
        r, g, b, al = leaf.split()
        ch = [c.point(lambda z, f=f: min(255, int(z * f * v))) for c, f in zip((r, g, b), tint)]
        leaf = Image.merge("RGBA", (*ch, al)).rotate(-np.degrees(a) - 90 + rng.normal() * 40, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(leaf, (int(np.clip(x - leaf.width / 2, 0, 2 * S - leaf.width)), int(np.clip(y - leaf.height / 2, 0, 2 * S - leaf.height))))
    return solid(im.resize((S, S), Image.LANCZOS))


def tuft(kinds, count, W, H, tint, lean):
    pool, im = [x for k in kinds for x in leaves(k) if max(x.size) > min(x.size) * 5], Image.new("RGBA", (W * 2, H * 2))
    for i in range(count):
        s = pool[rng.integers(len(pool))]
        if s.width > s.height:
            s = s.rotate(90, expand=True)
        k = H * 2 * (.55 + rng.random() * .4) / s.height
        s = s.resize((max(3, int(s.width * k * .9)), int(s.height * k)), Image.LANCZOS)
        v = .6 + .5 * i / count
        r, g, b, al = s.split()
        s = Image.merge("RGBA", (*[c.point(lambda z, f=f: min(255, int(z * f * v))) for c, f in zip((r, g, b), tint)], al))
        a = rng.normal() * lean
        s = s.rotate(a, expand=True, resample=Image.BICUBIC)
        x = W + rng.normal() * W * .3 - a / 90 * s.height * .5
        im.alpha_composite(s, (int(np.clip(x - s.width / 2, 0, max(0, 2 * W - s.width))), max(0, 2 * H - s.height)))
    return solid(im.resize((W, H), Image.LANCZOS))


def pine(kinds, count, S=256):
    pool, im = [x for k in kinds for x in leaves(k)], Image.new("RGBA", (S * 4, S * 4))
    for i in range(count):
        t, s = i / count, pool[rng.integers(len(pool))]
        b, r = i * 2.4, S * (.25 + 1.0 * (1 - t))
        k = S * 1.35 / s.width
        s = s.resize((int(s.width * k), int(s.height * k)), Image.LANCZOS)
        v = .45 + .6 * t
        c, g, d, al = s.split()
        s = Image.merge("RGBA", (*[q.point(lambda z, f=f: min(255, int(z * f * v))) for q, f in zip((c, g, d), (1.0, .95, .80))], al)).rotate(-np.degrees(b), expand=True, resample=Image.BICUBIC)
        x, y = 2 * S + np.cos(b) * r, 2 * S + np.sin(b) * r
        im.alpha_composite(s, (int(np.clip(x - s.width / 2, 0, 4 * S - s.width)), int(np.clip(y - s.height / 2, 0, 4 * S - s.height))))
    return solid(im.resize((S, S), Image.LANCZOS))


sheet = np.zeros((1024, 1024, 4))
sheet[:512, :512] = branch(["LeafSet010"], 62, 420, (.62, .68, .50))
sheet[:512, 512:] = branch(["LeafSet001", "LeafSet024"], 44, 640, (.86, .84, .74))
sheet[512:, :512] = branch(["LeafSet023", "LeafSet014"], 32, 900, (.60, .68, .55))
bark = arr(haven("bark_platanus"), 512)
bark2 = arr(haven("bark_brown_02"), 512)
grey = lambda a, s: (a @ [.3, .59, .11])[..., None] * (1 - s) + a * s
sheet[512:768, 512:640] = np.dstack([grey(even(bark, 40), .45)[:256, :128] * 1.35, np.ones((256, 128))])
sheet[512:768, 640:768] = np.dstack([grey(even(bark2, 40), .4)[:256, 150:278] * 1.05, np.ones((256, 128))])
sheet[768:, 512:768] = pine(["LeafSet019"], 44)
sheet[512:768, 768:] = tuft(["Foliage006", "Foliage001"], 46, 256, 256, (.80, .84, .62), 17)
sheet[768:, 768:] = tuft(["Foliage002", "Foliage006"], 34, 256, 256, (1.0, .92, .72), 13)
save(sheet, "barg", 84)
Image.fromarray((np.clip(sheet[..., :3] * sheet[..., 3:] + np.array([.5, .62, .8]) * (1 - sheet[..., 3:]), 0, 1) * 255).astype("uint8")).save(f"{raw}/barg-korish.jpg", quality=90)
