"""Devor teksturalari (static/city/suvoq.webp, gisht.webp): R,G — sirt qiyaligi, B — och-to'qligi. Takrorlanadi, hammasi shu yerda yasalgan.

  python tools/devor.py static/city
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

N = 512
rng = np.random.default_rng(5)


def noise(power, low=1):
    f = np.fft.fftfreq(N) * N
    r = np.hypot(*np.meshgrid(f, f))
    a = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N))) * np.where(r < low, 0, np.maximum(r, 1) ** -power)).real
    return (a - a.mean()) / a.std()


def pack(height, tone, strength, path):
    gx, gy = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength, (np.roll(height, 1, 0) - np.roll(height, -1, 0)) * strength
    a = np.stack([.5 - gx * .5, .5 - gy * .5, tone], 2)
    Image.fromarray((np.clip(a, 0, 1) * 255).round().astype("uint8")).save(path, "WEBP", quality=92, method=6)


out = sys.argv[1]
trowel = gaussian_filter(noise(1.2, 6), (1.5, 5), mode="wrap")  # molali suvoq izi
pits = gaussian_filter((rng.random((N, N)) > .9965) * 1., 1.3, mode="wrap") * 9
plaster = noise(1.1, 10) * .35 + trowel * .5 - pits
pack(plaster, .5 + .13 * noise(1.7) + .035 * noise(.6, 20) - pits * .12, .42, f"{out}/suvoq.webp")

W, H = N // 8, N // 16
y, x = np.mgrid[:N, :N]
row = y // H
bx = (x + (row % 2) * W // 2) % N
col = bx // W
wob = noise(1.5, 4) * .7
u, v = bx % W + wob, y % H + np.roll(wob, 99, 0)
edge = np.minimum(np.minimum(u, W - u) / 1., np.minimum(v, H - v))
brick = np.clip((edge - 1.7) / 2.2, 0, 1)
lift, tone = rng.normal(size=(16, 8)), rng.normal(size=(16, 8))
height = brick * (1 + .13 * lift[row, col]) * 2.2 + noise(1, 14) * .16
pack(height, np.where(brick > .4, .5 + .10 * tone[row, col] + .05 * noise(1.2, 8), .80 + .04 * noise(1, 8)), .5, f"{out}/gisht.webp")
