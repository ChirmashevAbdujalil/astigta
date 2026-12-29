"""Devor va tom suratlari to'plami (static/sirt/devorlar.webp, devorlar-n.webp). Manba: Poly Haven, CC0.

Har qatlam 512×512, ustma-ust terilgan (pastki qator birinchi). Birinchi faylda surat o'z o'rtacha rangiga bo'lingan (0.5 — o'rtacha),
shuning uchun o'yin har binoga o'z rangini beradi. Ikkinchisida R,G — sirt qiyaligi, B — chuqur joylar soyasi.

  python tools/devorlar.py <yuklab olingan suratlar papkasi> static/sirt
"""
import sys

import numpy as np
from PIL import Image

QATLAM = ["painted_plaster_wall", "plastered_wall_04", "peeling_painted_wall", "yellow_brick", "factory_brick", "red_brick_03", "concrete_wall_008",
          "stone_tile_wall", "exterior_wall_cladding_03", "box_profile_metal_sheet", "asbestos_sheet_02", "granite_tile_03", "clay_plaster", "clay_roof_tiles_03"]
N = 512
src, out = sys.argv[1:3]


def xira(a, s):
    f = np.fft.fftfreq(N)
    g = np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + f[None] ** 2))
    return np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * g[..., None], axes=(0, 1)).real


def oku(n, k):
    return np.asarray(Image.open(f"{src}/{n}.{k}.jpg").convert("RGB").resize((N, N), 3), "f4")[::-1] / 255


C, M = [], []
for n in QATLAM:
    c, m, a = oku(n, "Diffuse"), oku(n, "nor_gl"), oku(n, "AO")[..., 0]
    c /= c.mean((0, 1))
    # juda yirik dog'lar takrorlanishni bildirib qo'yadi, ularni yumshatamiz
    c /= xira(c, 90) ** .7
    k = .30 / max(.05, c.std() * 1.6)
    c = c / c.mean((0, 1))
    # yorilgan bo'yoqda rang emas, faqat och-to'qlik qoladi: aks holda boshqa rangga bo'yalganda yashil dog' chiqadi
    c = c if n != 'peeling_painted_wall' else c.mean(2, keepdims=True).repeat(3, 2)
    c = 1 + (c - 1) * min(k, .85 if n == 'stone_tile_wall' else 1.5)
    C.append(np.clip(c * .5, 0, 1))
    s = (m[..., :2] - .5).std()
    m = np.stack([.5 + (m[..., 0] - m[..., 0].mean()) * min(2.2, .12 / s), .5 + (m[..., 1] - m[..., 1].mean()) * min(2.2, .12 / s), a], 2)
    M.append(np.clip(m, 0, 1))
    print(n, "rang", C[-1].std().round(3), "qiyalik", s.round(3))
for a, f, q in ((C, "devorlar", 82), (M, "devorlar-n", 80)):
    Image.fromarray((np.concatenate(a) * 255).round().astype("u1")).save(f"{out}/{f}.webp", quality=q, method=6)
