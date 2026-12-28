"""Bino ichidagi jihozlar (static/buyum/i.bin, i.json): mebel, oshxona, do'kon, maktab, shifoxona va sex buyumlari.

  python tools/ichki.py XOM static        (buyum.py bilan bir xil muhit)

O'qlar: x — o'ngga, y — tepaga, z — oldinga; pol y=0 da. Yaltiroqligi 0 yoki .85 bo'lmagan qismlar o'yinda bo'yaladi (rang berilganda),
shuning uchun bo'yalmasligi kerak bo'lgan qismlar 0 bilan, bo'yaladigan mato va korpus .05 bilan yozilgan.
"""
import json
import math
from multiprocessing import Pool

import numpy as np
from buyum import OUT, Buyum, Matrix

TIK = Matrix.Rotation(-math.pi / 2, 4, "X")
YOG, TOQ, OCH = (.33, .17, .075), (.13, .065, .03), (.55, .36, .19)
OQ, KUL, QORA, TEMIR = (.80, .80, .77), (.40, .41, .42), (.03, .032, .036), (.50, .52, .54)
MATO, CH, OLTIN = (.80, .80, .80), (.84, .84, .82), (.62, .42, .12)
KOK, QIZIL, YASHIL, SARIQ = (.05, .14, .42), (.50, .045, .05), (.07, .28, .10), (.72, .50, .06)
MEVA = (QIZIL, (.78, .36, .04), (.30, .42, .06), SARIQ, (.22, .05, .16))
B = lambda seg=2: Buyum(False, seg)


def tor(b, P, x, y, z, rang, yalt=0.0, n=16):
    """Tokarlik shakli: P — (radius, balandlik)."""
    b.lathe([(.001, P[0][1]), *P, (.001, P[-1][1])], Matrix.Translation((x, y, z)) @ TIK, rang, yalt, n)


def oyoq(b, w, d, h, rang, t=.05, yalt=0.0):
    for x in (-w / 2 + t, w / 2 - t):
        for z in (-d / 2 + t, d / 2 - t):
            b.box(t, h, t, x, 0, z - t / 2, rang, yalt, .006)


def choynak(b, x, y, z, rang=KOK):
    tor(b, [(.045, 0), (.085, .05), (.085, .09), (.05, .13), (.02, .15)], x, y, z, rang, 0, 14)
    b.tube([(x + .075, y + .05, z), (x + .13, y + .07, z), (x + .15, y + .12, z)], .013, rang, 0, 7)
    b.tube([(x - .07, y + .04, z), (x - .13, y + .06, z), (x - .12, y + .11, z), (x - .06, y + .11, z)], .009, rang, 0, 6)


def piyola(b, x, y, z):
    tor(b, [(.022, 0), (.045, .045), (.041, .045), (.02, .01)], x, y, z, CH, 0, 12)


def non(b, x, y, z, r=.15):
    tor(b, [(r * .7, 0), (r, .012), (r * .97, .035), (r * .62, .022), (r * .55, .014)], x, y, z, (.62, .36, .12), 0, 18)


def lagan(b, x, y, z, r=.17):
    tor(b, [(r * .55, 0), (r, .03), (r * .97, .032), (r * .5, .01)], x, y, z, CH, 0, 18)


def shar(b, r, x, y, z, rang, n=9):
    P = [(r * math.sin(a), r - r * math.cos(a)) for a in np.linspace(.35, 2.8, 6)]
    tor(b, P, x, y, z, rang, 0, n)


# ---------------------------------------------------------------- uy
def divan():
    b = B()
    b.box(2.1, .24, .86, 0, .10, -.42, MATO, .05, .04)
    for x in (-.49, .49):
        b.box(.94, .17, .70, x, .33, -.27, MATO, .05, .06)
        b.box(.94, .46, .20, x, .44, -.42, MATO, .05, .08, rx=-.16)
    for x in (-1.10, 1.10):
        b.box(.20, .56, .90, x, .08, -.44, MATO, .05, .07)
    for x in (-.68, .70):
        b.box(.40, .38, .13, x, .50, -.16, (.72, .62, .42), 0, .06, rx=-.28)
    oyoq(b, 2.1, .8, .1, TOQ)
    return b.done()


def kreslo():
    b = B()
    b.box(.72, .22, .74, 0, .10, -.37, MATO, .05, .04)
    b.box(.60, .16, .60, 0, .31, -.22, MATO, .05, .06)
    b.box(.62, .55, .18, 0, .38, -.38, MATO, .05, .08, rx=-.16)
    for x in (-.40, .40):
        b.box(.16, .50, .78, x, .08, -.38, MATO, .05, .06)
    oyoq(b, .7, .7, .1, TOQ)
    return b.done()


def stul():
    b = B()
    oyoq(b, .44, .44, .45, YOG, .04)
    b.box(.44, .05, .44, 0, .44, -.22, YOG, 0, .012)
    b.box(.40, .05, .40, 0, .48, -.20, MATO, .05, .02)
    for x in (-.19, .19):
        b.box(.04, .52, .035, x, .46, -.225, YOG, 0, .008, rx=-.08)
    for y in (.68, .80, .90):
        b.box(.38, .06, .022, 0, y, -.235, YOG, 0, .008, rx=-.08)
    return b.done()


def stol():
    b = B()
    oyoq(b, 1.36, .78, .72, YOG, .06)
    b.box(1.26, .09, .68, 0, .63, -.34, YOG, 0, .008)
    b.box(1.40, .04, .82, 0, .72, -.41, OCH, 0, .012)
    return b.done()


def karavot():
    b = B()
    b.box(1.66, .28, 2.05, 0, .08, -1.02, YOG, 0, .02)
    b.box(1.58, .20, 1.98, 0, .34, -.99, OQ, 0, .05)
    b.box(1.64, .10, 1.44, 0, .47, -.42, MATO, .05, .045)
    b.box(1.66, .05, .30, 0, .55, -.44, OQ, 0, .02)
    for x in (-.40, .40):
        b.box(.66, .15, .40, x, .53, -.92, OQ, 0, .065)
    b.box(1.74, 1.02, .08, 0, .05, -1.10, YOG, 0, .03)
    for x in (-.42, .42):
        b.box(.70, .42, .03, x, .54, -1.03, OCH, 0, .02)
    return b.done()


def shkaf():
    b = B()
    b.box(1.80, 2.10, .58, 0, .06, -.29, YOG, 0, .012)
    b.box(1.72, .06, .52, 0, 0, -.27, TOQ, 0)
    for i in range(3):
        x = (i - 1) * .595
        b.box(.575, 2.0, .025, x, .11, .285, OCH if i != 1 else CH, 0, .008)
        if i != 1:
            for y, h in ((.22, .78), (1.10, .92)):
                b.box(.42, h, .012, x, y, .308, YOG, 0, .006)
        b.cyl(.009, .009, (x + .24 * (1 if i < 1 else -1), 1.0, .335), (x + .24 * (1 if i < 1 else -1), 1.22, .335), OLTIN, 0, 8)
    b.box(1.88, .07, .64, 0, 2.15, -.31, TOQ, 0, .015)
    return b.done()


def televizor():
    b = B()
    b.box(1.70, .42, .40, 0, .08, -.20, OCH, 0, .012)
    for x in (-.55, 0, .55):
        b.box(.52, .32, .02, x, .13, .195, CH, 0, .008)
        b.box(.16, .015, .02, x, .40, .21, TEMIR, 0)
    oyoq(b, 1.6, .36, .08, TOQ)
    b.box(.46, .02, .22, 0, .50, -.11, QORA, 0, .006)
    b.box(.08, .10, .05, 0, .51, -.03, QORA, 0)
    b.box(1.26, .72, .045, 0, .60, -.03, QORA, 0, .008)
    b.box(1.21, .67, .006, 0, .63, .013, (.05, .11, .19), .85)
    b.box(.60, .22, .006, -.22, .72, .017, (.10, .30, .42), .85)
    return b.done()


def muzlatgich():
    b = B()
    b.box(.62, 1.82, .60, 0, .03, -.30, OQ, 0, .03)
    b.box(.60, .56, .04, 0, 1.27, .29, CH, 0, .015)
    b.box(.60, 1.20, .04, 0, .05, .29, CH, 0, .015)
    for y, h in ((1.32, .34), (.80, .36)):
        b.cyl(.012, .012, (-.24, y, .36), (-.24, y + h, .36), TEMIR, 0, 8)
    return b.done()


def oshxona():
    """Oshxona qatori: plita, rakovina, tortmalar va osma shkaflar."""
    b = B()
    b.box(2.60, .10, .52, 0, 0, -.28, QORA, 0)
    b.box(2.60, .76, .58, 0, .10, -.30, OCH, 0, .01)
    for i in range(4):
        x = -.98 + i * .65
        if i == 1:
            b.box(.58, .56, .02, x, .24, .28, QORA, 0, .01)
            b.box(.46, .26, .01, x, .36, .30, (.07, .06, .06), .85)
            for k in range(4):
                b.cyl(.018, .018, (x - .18 + k * .12, .82, .29), (x - .18 + k * .12, .82, .32), TEMIR, 0, 8)
        else:
            b.box(.60, .72, .02, x, .12, .28, CH, 0, .008)
            b.box(.18, .014, .02, x, .76, .30, TEMIR, 0)
    b.box(2.64, .04, .64, 0, .86, -.31, (.20, .20, .21), 0, .01)
    for dx in (-.14, .14):
        for dz in (-.13, .13):
            tor(b, [(.085, 0), (.085, .012), (.05, .016)], -.33 + dx, .90, dz, QORA, 0, 14)
    tor(b, [(.12, 0), (.15, .03), (.15, .15), (.14, .15), (.13, .03)], -.47, .92, -.13, (.35, .06, .05), 0, 18)
    tor(b, [(.15, 0), (.05, .03), (.02, .05)], -.47, 1.07, -.13, (.35, .06, .05), 0, 18)
    choynak(b, -.19, .92, .13, TEMIR)
    b.box(.52, .015, .40, .62, .893, -.20, TEMIR, 0, .006)
    b.box(.42, .005, .30, .62, .908, -.15, (.20, .21, .22), 0)
    b.tube([(.62, .90, -.22), (.62, 1.16, -.22), (.62, 1.20, -.16), (.62, 1.16, -.06)], .014, TEMIR, 0, 8)
    b.box(2.60, .56, .02, 0, .90, -.31, (.72, .76, .74), 0)
    for i in (0, 2, 3):
        x = -.98 + i * .65
        b.box(.64, .62, .32, x, 1.50, -.31, OCH, 0, .01)
        b.box(.60, .58, .018, x, 1.52, .008, CH, 0, .008)
    b.box(.60, .10, .44, -.33, 1.50, -.31, TEMIR, 0, .02)
    b.box(.26, .60, .22, -.33, 1.58, -.30, TEMIR, 0, .01)
    lagan(b, .98, .90, .02)
    for i, c in enumerate((QIZIL, SARIQ, YASHIL)):
        shar(b, .045, .94 + i * .055, .915, .02 + (i % 2) * .05, c)
    return b.done()


def sandiq():
    """Naqshli sandiq ustida taxlangan ko'rpalar."""
    b = B()
    b.box(1.50, .56, .60, 0, .08, -.30, (.24, .07, .04), 0, .015)
    b.box(1.54, .06, .64, 0, .62, -.32, (.30, .10, .05), 0, .015)
    for x in (-.50, 0, .50):
        b.box(.40, .40, .012, x, .16, .30, OLTIN, 0, .01)
        b.box(.34, .34, .012, x, .19, .308, (.05, .26, .24), 0, .01)
        for r in (0, math.pi / 4):
            b.box(.17, .17, .01, x, .275, .317, OLTIN if r else QIZIL, 0, .004, rz=r)
    oyoq(b, 1.4, .5, .08, TOQ)
    R = ((.48, .04, .10), (.60, .42, .10), (.05, .24, .32), (.40, .07, .32), (.10, .30, .12), (.62, .22, .06), (.07, .12, .40))
    for i, c in enumerate(R):
        b.box(1.38 - i % 2 * .05, .115, .50, 0, .68 + i * .108, -.27, c, 0, .05)
        b.box(1.39 - i % 2 * .05, .035, .505, 0, .72 + i * .108, -.273, OLTIN if i % 2 else CH, 0, .015)
    for x in (-.35, .35):
        b.box(.58, .17, .36, x, 1.44, -.22, ((.55, .05, .12), (.06, .28, .34))[x > 0], 0, .07)
    return b.done()


def korpacha():
    b = B()
    b.box(1.95, .09, .72, 0, 0, -.36, MATO, .05, .035)
    for x in (-.64, 0, .64):
        b.box(.10, .094, .725, x, 0, -.363, OLTIN, 0, .03)
    return b.done()


def yostiq():
    b = B()
    b.box(.62, .30, .18, 0, .06, -.09, MATO, .05, .075, rx=-.25)
    b.box(.10, .305, .185, 0, .06, -.093, OLTIN, 0, .075, rx=-.25)
    return b.done()


def dasturxon():
    """Yozilgan xontaxta: non, choy, meva va shirinlik."""
    b = B()
    for x in (-.80, .80):
        for z in (-.34, .34):
            tor(b, [(.035, 0), (.05, .06), (.03, .14), (.05, .26), (.04, .30)], x, 0, z, YOG, 0, 10)
    b.box(1.90, .05, .92, 0, .30, -.46, YOG, 0, .012)
    b.box(1.84, .012, .86, 0, .35, -.43, (.78, .74, .64), 0)
    b.box(1.50, .013, .55, 0, .351, -.275, (.46, .06, .08), 0)
    b.box(1.40, .014, .47, 0, .352, -.235, (.80, .77, .68), 0)
    Y = .366
    for x, z in ((-.62, -.02), (.52, .14), (-.52, .10), (.60, -.10)):
        non(b, x, Y, z, .145)
    choynak(b, .06, Y, .20)
    choynak(b, -.22, Y, -.24, (.72, .72, .70))
    for x, z in ((-.80, .32), (-.30, .32), (.28, .32), (.80, .30), (.80, -.30), (.26, -.32), (-.62, -.32)):
        piyola(b, x, Y, z)
    lagan(b, 0, Y, -.02, .19)
    for i in range(9):
        a = i * 2.4
        shar(b, .042, .09 * math.cos(a), Y + .02 + (i > 5) * .05, -.02 + .09 * math.sin(a), MEVA[i % 5])
    for x, c in ((-.34, (.60, .46, .22)), (.34, (.28, .14, .06))):
        lagan(b, x, Y, 0, .11)
        for i in range(7):
            a = i * .9
            shar(b, .022, x + .05 * math.cos(a), Y + .015, .05 * math.sin(a), c, 6)
    return b.done()


def gultuvak():
    b = B()
    tor(b, [(.13, 0), (.18, .30), (.19, .32), (.16, .32), (.15, .28)], 0, 0, 0, (.45, .20, .10), 0, 16)
    tor(b, [(.15, .28), (.10, .29)], 0, 0, 0, (.07, .045, .03), 0, 14)
    r = np.random.default_rng(4)
    for i in range(16):
        a, h, q = i * 2.4, .35 + .55 * r.random(), .16 + .22 * r.random()
        P = [(0, .28, 0), (q * .35 * math.cos(a), .28 + h * .7, q * .35 * math.sin(a)), (q * math.cos(a), .28 + h, q * math.sin(a))]
        b.tube(P, .007, (.10, .22, .05), 0, 5)
        for t in (.55, .8, 1):
            x, y, z = (np.array(P[1]) * (1 - t) + np.array(P[2]) * t)
            b.box(.15, .012, .075, x, y, z - .037, (.06 + .05 * r.random(), .24 + .12 * r.random(), .05), 0, .005, ry=-a, rz=.5)
    return b.done()


def oyna():
    """Pardali deraza (devorga osiladi, y=0 — pastki qirra)."""
    b = B()
    b.box(1.72, 1.42, .06, 0, 0, 0, CH, 0, .012)
    for x in (-.41, .41):
        b.box(.74, 1.26, .012, x, .08, .058, (.62, .78, .92), .85)
    b.box(1.84, .05, .20, 0, -.05, 0, CH, 0, .012)
    b.cyl(.016, .016, (-1.18, 1.62, .13), (1.18, 1.62, .13), OLTIN, 0, 8)
    for s in (-1, 1):
        for i in range(7):
            b.cyl(.052, .062, (s * (.72 + i * .068), 1.60, .13), (s * (.78 + i * .058), -.42, .13 + (i % 2) * .025), MATO, .05, 8)
        b.box(.52, .07, .15, s * .92, .50, .06, OLTIN, 0, .02)
    b.box(2.44, .24, .10, 0, 1.52, .12, MATO, .05, .03)
    return b.done()


# ---------------------------------------------------------------- savdo va xizmat
def javon():
    """Do'kon javoni: beshta tokcha, mahsulotlar bilan."""
    b = B(1)
    b.box(2.0, 2.05, .04, 0, 0, -.22, OQ, 0)
    for x in (-.98, .98):
        b.box(.04, 2.05, .44, x, 0, -.22, KUL, 0)
    r = np.random.default_rng(7)
    R = (QIZIL, KOK, YASHIL, SARIQ, OQ, (.60, .26, .05), (.30, .08, .34), (.10, .34, .42), (.74, .68, .52))
    for j in range(5):
        y = .10 + j * .39
        b.box(1.94, .025, .42, 0, y, -.21, OQ, 0)
        b.box(1.94, .035, .012, 0, y - .008, .21, (.75, .10, .08), 0)
        x = -.93
        while x < .84:
            t, c = r.integers(4), R[r.integers(len(R))]
            n, w = 2 + r.integers(3), (.085, .11, .15, .075)[t]
            for _ in range(n):
                if x + w > .94:
                    break
                for z in (.06, -.10):
                    if t == 0:
                        tor(b, [(.034, 0), (.036, .15), (.014, .20), (.014, .235)], x + w / 2, y + .025, z, c, 0, 8)
                    elif t == 1:
                        tor(b, [(.044, 0), (.044, .12)], x + w / 2, y + .025, z, c, 0, 10)
                        tor(b, [(.0445, .03), (.0445, .09)], x + w / 2, y + .025, z, OQ, 0, 10)
                    else:
                        h = .18 + .10 * (t == 3)
                        b.box(w - .01, h, .13, x + w / 2, y + .025, z - .065, c, 0, .006)
                        b.box(w * .6, h * .34, .004, x + w / 2, y + .025 + h * .42, z + .066, OQ if c != OQ else KOK, 0)
                x += w
            x += .02
    return b.done()


def sovutgich():
    b = B(1)
    b.box(1.10, .16, .62, 0, 0, -.31, KUL, 0, .01)
    b.box(1.10, 1.76, .05, 0, .16, -.31, OQ, 0)
    for x in (-.53, .53):
        b.box(.05, 1.76, .62, x, .16, -.31, OQ, 0, .01)
    b.box(1.10, .24, .64, 0, 1.90, -.31, KOK, 0, .015)
    b.box(.90, .12, .01, 0, 1.96, .332, (.90, .92, .94), .85)
    r = np.random.default_rng(5)
    for j in range(4):
        y = .22 + j * .42
        b.box(1.0, .015, .48, 0, y, -.24, TEMIR, 0)
        for i in range(11):
            c = (QIZIL, (.80, .40, .04), YASHIL, KOK, QORA, (.75, .80, .82))[(i // 2 + j * 2) % 6]
            for z in (.12, -.04):
                tor(b, [(.034, 0), (.036, .18), (.014, .25), (.014, .28)], -.46 + i * .092, y + .015, z, c, 0, 8)
    for x in (-.02, .02):
        b.cyl(.010, .010, (x * 2.4, .70, .33), (x * 2.4, 1.30, .33), TEMIR, 0, 8)
    b.box(.03, 1.70, .03, 0, .18, .28, KUL, 0)
    return b.done()


def kassa():
    b = B()
    b.box(1.70, .88, .62, 0, 0, -.31, OCH, 0, .012)
    b.box(1.60, .60, .015, 0, .14, .31, CH, 0, .01)
    b.box(1.78, .045, .70, 0, .88, -.35, (.16, .16, .17), 0, .012)
    b.box(.36, .10, .30, -.38, .925, -.16, QORA, 0, .02)
    b.box(.34, .25, .03, -.38, 1.05, -.12, QORA, 0, .012, rx=-.2)
    b.box(.30, .20, .006, -.38, 1.08, -.145, (.30, .58, .72), .85, 0, rx=-.2)
    b.box(.30, .05, .26, .30, .925, -.13, TEMIR, 0, .01)
    b.box(.34, .015, .30, .30, .975, -.15, CH, 0, .006)
    b.box(.16, .12, .03, .30, .96, .14, QORA, 0, .01)
    b.box(.10, .02, .16, .68, .925, .06, QORA, 0, .006)
    return b.done()


def vitrina():
    b = B()
    b.box(1.60, .46, .56, 0, 0, -.28, TOQ, 0, .012)
    b.box(1.56, .02, .52, 0, .46, -.26, (.55, .06, .09), 0)
    for x in (-.785, .785):
        for z in (-.265, .265):
            b.box(.03, .50, .03, x, .46, z - .015, OLTIN, 0)
    b.box(1.60, .03, .56, 0, .95, -.28, OLTIN, 0, .006)
    b.box(1.52, .032, .48, 0, .952, -.24, (.60, .72, .76), 0)
    for i in range(7):
        for j in range(2):
            x, z = -.63 + i * .21, -.10 + j * .22
            b.box(.13, .05, .11, x, .48, z - .05, CH, 0, .012)
            if (i + j) % 2:
                b.tube([(x + .03 * math.cos(a), .56, z + .03 * math.sin(a)) for a in np.linspace(0, 6.0, 10)], .006, OLTIN, 0, 6)
            else:
                shar(b, .018, x, .53, z, ((.60, .03, .08), (.04, .30, .45), (.06, .42, .18))[i % 3], 8)
    return b.done()


def sartarosh():
    """Sartarosh kreslosi."""
    b = B()
    tor(b, [(.30, 0), (.30, .03), (.06, .06), (.05, .36)], 0, 0, 0, TEMIR, 0, 20)
    b.box(.56, .14, .54, 0, .40, -.27, MATO, .05, .05)
    b.box(.54, .66, .13, 0, .50, -.33, MATO, .05, .055, rx=-.18)
    b.box(.28, .18, .11, 0, 1.16, -.46, MATO, .05, .05, rx=-.18)
    for x in (-.33, .33):
        b.box(.08, .06, .44, x, .64, -.22, QORA, 0, .025)
        b.box(.04, .22, .06, x, .46, -.04, TEMIR, 0, .01)
    b.box(.40, .03, .22, 0, .14, .34, TEMIR, 0, .01)
    b.tube([(0, .34, .16), (0, .18, .30), (0, .15, .42)], .025, TEMIR, 0, 8)
    return b.done()


def koz():
    """Sartaroshxona oynasi va tokchasi."""
    b = B()
    b.box(1.10, .05, .34, 0, .82, 0, OCH, 0, .012)
    b.box(1.00, .60, .30, 0, .20, 0, CH, 0, .012)
    b.box(.98, 1.16, .04, 0, .98, 0, TOQ, 0, .02)
    b.box(.88, 1.06, .012, 0, 1.03, .036, (.50, .62, .70), .85)
    for i, c in enumerate((KOK, QIZIL, SARIQ, YASHIL, OQ)):
        tor(b, [(.026, 0), (.028, .12), (.010, .15), (.010, .19)], -.42 + i * .075, .87, .20, c, 0, 9)
    b.box(.16, .04, .05, .22, .87, .18, QORA, 0, .012)
    b.box(.03, .02, .20, .38, .87, .10, TEMIR, 0, .004, ry=.4)
    for x in (-.55, .55):
        b.box(.05, 1.0, .05, x, 1.06, .02, (.98, .92, .78), .85, .01)
    return b.done()


def ilgich():
    """Kiyim ilgich qatori."""
    b = B()
    for x in (-.88, .88):
        b.box(.04, 1.52, .04, x, .04, -.02, TEMIR, 0)
        b.box(.05, .04, .54, x, 0, -.27, TEMIR, 0, .01)
    b.cyl(.016, .016, (-.90, 1.55, 0), (.90, 1.55, 0), TEMIR, 0, 8)
    R = (KOK, OQ, QIZIL, (.10, .10, .12), (.42, .30, .18), YASHIL, (.70, .62, .50), (.30, .08, .26), (.12, .30, .40))
    for i in range(18):
        x, c, h = -.80 + i * .094, R[i * 5 % 9], .72 + (i * 7 % 5) * .07
        b.box(.055, h, .40, x, 1.44 - h, -.20, c, 0, .024)
        b.box(.05, .12, .50, x, 1.36, -.25, c, 0, .024)
        b.tube([(x, 1.47, 0), (x, 1.53, .02), (x, 1.575, 0)], .005, TEMIR, 0, 5)
    return b.done()


def maneken():
    b = B()
    tor(b, [(.20, 0), (.20, .02), (.02, .03), (.02, .80)], 0, 0, 0, TEMIR, 0, 16)
    tor(b, [(.36, .42), (.24, .80), (.15, 1.02), (.19, 1.22), (.21, 1.34), (.12, 1.46), (.05, 1.50)], 0, 0, 0, MATO, .05, 20)
    tor(b, [(.152, 1.00), (.156, 1.05)], 0, 0, 0, OLTIN, 0, 20)
    tor(b, [(.05, 1.50), (.045, 1.58), (.02, 1.60)], 0, 0, 0, OCH, 0, 12)
    return b.done()


def samovar():
    b = B()
    b.box(.72, .70, .56, 0, 0, -.28, YOG, 0, .012)
    b.box(.78, .04, .62, 0, .70, -.31, OCH, 0, .012)
    tor(b, [(.13, 0), (.13, .03), (.07, .06), (.08, .10), (.17, .18), (.20, .34), (.17, .46), (.10, .50), (.10, .54), (.07, .56), (.08, .66)], 0, .74, 0, (.72, .50, .18), 0, 24)
    b.tube([(0, .92, .16), (0, .92, .27), (0, .88, .28)], .016, OLTIN, 0, 8)
    for s in (-1, 1):
        b.tube([(s * .18, 1.12, 0), (s * .27, 1.16, 0), (s * .27, 1.24, 0), (s * .17, 1.22, 0)], .012, OLTIN, 0, 7)
    choynak(b, 0, 1.40, 0, OQ)
    for i in range(4):
        piyola(b, -.28 + (i % 2) * .56, .74, .10 - (i // 2) * .22)
    return b.done()


def nonjavon():
    """Novvoyxona javoni: qator-qator issiq non."""
    b = B(1)
    for x in (-.86, .86):
        b.box(.06, 1.80, .06, x, 0, -.26, YOG, 0, .01)
        b.box(.06, .84, .06, x, 0, .24, YOG, 0, .01)
    for j, (y, z) in enumerate(((.42, .02), (.82, -.02), (1.22, -.10), (1.60, -.16))):
        b.box(1.74, .03, .50 - j * .05, 0, y, z - .25 + j * .025, OCH, 0, .008)
        for i in range(5):
            for k in range(2):
                non(b, -.68 + i * .34, y + .03 + k * .04, z + (k * .03), .155)
    return b.done()


def rasta():
    """Meva-sabzavot rastasi."""
    b = B(1)
    b.box(1.90, .62, .80, 0, 0, -.40, YOG, 0, .012)
    for i in range(4):
        x = -.70 + i * .467
        b.box(.45, .16, .84, x, .62, -.42, OCH, 0, .01, rx=-.0)
        c = (QIZIL, (.78, .36, .04), (.32, .44, .08), (.46, .10, .07))[i]
        for j in range(24):
            shar(b, .052, x - .15 + (j % 4) * .10, .77 + (j // 12) * .045 - (j >= 12) * 0, -.30 + (j // 4 % 3) * .13 + (j >= 12) * .06, c, 8)
    return b.done()


def gulchelak():
    b = B(1)
    r = np.random.default_rng(9)
    for i in range(3):
        x = (i - 1) * .42
        tor(b, [(.11, 0), (.15, .32), (.155, .33), (.14, .33)], x, 0, 0, (TEMIR, KOK, (.60, .60, .56))[i], 0, 14)
        c = (QIZIL, (.86, .80, .74), (.80, .34, .44))[i]
        for j in range(14):
            a, q = j * 2.4, .05 + .15 * r.random()
            t = (x + q * math.cos(a), .62 + .14 * r.random(), q * math.sin(a))
            b.tube([(x + .3 * q * math.cos(a), .28, .3 * q * math.sin(a)), t], .005, (.09, .26, .06), 0, 5)
            shar(b, .042, t[0], t[1] - .02, t[2], c, 8)
            shar(b, .020, t[0], t[1] + .035, t[2], tuple(v * .6 for v in c), 6)
    return b.done()


def quti():
    b = B()
    for x, y, z, s in ((-.30, 0, 0, .54), (.30, 0, .04, .50), (0, .50, 0, .46)):
        b.box(s, s * .9, s, x, y, z - s / 2, (.42, .27, .13), 0, .012)
        b.box(s * 1.004, .004, .07, x, y + s * .9, z - .035, (.62, .52, .34), 0)
        b.box(.07, s * .4, .005, x, y + s * .5, z + s / 2, (.62, .52, .34), 0)
    return b.done()


# ---------------------------------------------------------------- maktab, idora, shifoxona, sex
def parta():
    b = B(1)
    for x in (-.52, .52):
        b.box(.04, .68, .04, x, 0, -.02, KUL, 0)
        b.box(.04, .04, .46, x, 0, -.23, KUL, 0)
        b.box(.04, .42, .04, x, 0, .66, KUL, 0)
        b.box(.04, .04, .40, x, 0, .48, KUL, 0)
    b.box(1.20, .035, .50, 0, .70, -.25, OCH, 0, .010)
    b.box(1.10, .20, .02, 0, .48, -.20, OCH, 0)
    b.box(1.16, .03, .34, 0, .42, .50, OCH, 0, .010)
    b.box(1.16, .18, .02, 0, .66, .84, OCH, 0, .008)
    for x in (-.52, .52):
        b.box(.04, .46, .03, x, .40, .82, KUL, 0)
    for x, c in ((-.30, KOK), (.28, QIZIL)):
        b.box(.22, .02, .29, x, .735, -.13, c, 0, .004)
        b.box(.20, .012, .27, x + .01, .755, -.12, OQ, 0)
        b.box(.012, .012, .15, x + .15, .737, -.06, SARIQ, 0)
    return b.done()


def ishstoli():
    b = B()
    b.box(1.50, .035, .74, 0, .72, -.37, OCH, 0, .010)
    for x in (-.71, .71):
        b.box(.04, .72, .68, x, 0, -.34, OCH, 0, .008)
    b.box(1.38, .40, .025, 0, .30, .28, OCH, 0)
    b.box(.38, .52, .56, .48, .18, -.32, CH, 0, .008)
    b.box(.22, .015, .16, -.12, .755, .10, QORA, 0, .004)
    b.box(.03, .16, .03, -.12, .765, .16, QORA, 0)
    b.box(.58, .36, .03, -.12, .86, .15, QORA, 0, .010)
    b.box(.54, .32, .004, -.12, .88, .146, (.24, .52, .74), .85)
    b.box(.42, .015, .13, -.12, .755, -.16, QORA, 0, .005)
    b.box(.06, .02, .10, .16, .755, -.15, QORA, 0, .01)
    for i in range(4):
        b.box(.21, .008, .29, .45, .755 + i * .009, -.20, OQ, 0, 0, ry=i * .05)
    tor(b, [(.03, 0), (.035, .10), (.03, .10), (.027, .01)], -.58, .755, .05, KOK, 0, 12)
    for i in range(3):
        b.cyl(.004, .004, (-.58, .77, .05), (-.60 + i * .025, .92, .04 + i * .01), (QIZIL, YASHIL, SARIQ)[i], 0, 5)
    return b.done()


def ofisstul():
    b = B()
    for i in range(5):
        a = i * 1.2566
        b.cyl(.022, .014, (0, .09, 0), (.28 * math.cos(a), .06, .28 * math.sin(a)), QORA, 0, 7)
        shar(b, .03, .28 * math.cos(a), 0, .28 * math.sin(a), QORA, 8)
    b.cyl(.028, .028, (0, .09, 0), (0, .44, 0), TEMIR, 0, 10)
    b.box(.48, .09, .46, 0, .43, -.22, MATO, .05, .04)
    b.box(.44, .56, .08, 0, .56, -.30, MATO, .05, .04, rx=-.1)
    for x in (-.27, .27):
        b.box(.05, .03, .26, x, .64, -.14, QORA, 0, .012)
        b.box(.03, .18, .04, x, .47, -.03, QORA, 0)
    return b.done()


def kitobjavon():
    b = B(1)
    b.box(1.60, 2.10, .03, 0, 0, -.17, YOG, 0)
    for x in (-.79, 0, .79):
        b.box(.035, 2.10, .34, x, 0, -.17, YOG, 0)
    r = np.random.default_rng(3)
    R = (QIZIL, KOK, YASHIL, (.55, .36, .10), (.24, .10, .30), (.62, .58, .48), (.08, .26, .30))
    for j in range(6):
        y = .04 + j * .40
        b.box(1.60, .03, .34, 0, y, -.17, YOG, 0)
        if j == 5:
            break
        for q in (-.76, .03):
            x = q
            while x < q + .66:
                w = .028 + .03 * r.random()
                b.box(w - .003, .22 + .10 * r.random(), .20, x + w / 2, y + .03, -.08, R[r.integers(7)], 0, .003)
                x += w
    return b.done()


def koyka():
    """Shifoxona karavoti."""
    b = B()
    b.box(.90, .06, 1.96, 0, .42, -.98, TEMIR, 0, .01)
    b.box(.86, .14, 1.92, 0, .48, -.96, OQ, 0, .04)
    b.box(.90, .07, 1.16, 0, .59, -.24, (.42, .62, .66), 0, .03)
    b.box(.56, .12, .36, 0, .61, -.88, OQ, 0, .05)
    for z, h in ((-1.0, 1.0), (.98, .84)):
        for x in (-.42, .42):
            b.cyl(.018, .018, (x, 0, z), (x, h, z), TEMIR, 0, 8)
        b.cyl(.018, .018, (-.42, h, z), (.42, h, z), TEMIR, 0, 8)
        b.box(.80, .24, .02, 0, h - .30, z - .01, CH, 0, .008)
    b.cyl(.012, .012, (.62, 0, -.80), (.62, 1.80, -.80), TEMIR, 0, 8)
    b.box(.14, .22, .05, .62, 1.50, -.82, (.72, .82, .84), 0, .02)
    b.tube([(.62, 1.50, -.80), (.60, 1.10, -.70), (.36, .70, -.50)], .005, OQ, 0, 5)
    return b.done()


def dorishkaf():
    b = B(1)
    b.box(1.20, 1.90, .04, 0, 0, -.19, OQ, 0)
    for x in (-.58, .58):
        b.box(.04, 1.90, .38, x, 0, -.19, OQ, 0)
    r = np.random.default_rng(12)
    for j in range(6):
        y = .02 + j * .37
        b.box(1.16, .02, .36, 0, y, -.18, OQ, 0)
        if j == 5:
            break
        x = -.54
        while x < .46:
            w, h = .06 + .07 * r.random(), .08 + .13 * r.random()
            c = (OQ, (.10, .42, .34), (.66, .12, .14), (.12, .32, .60), SARIQ)[r.integers(5)]
            b.box(w, h, .12, x + w / 2, y + .02, .02, c, 0, .004)
            b.box(w * .7, h * .25, .003, x + w / 2, y + .02 + h * .5, .141, OQ if c != OQ else (.10, .42, .34), 0)
            x += w + .012
    b.box(.30, .10, .02, 0, 1.92, .10, (.05, .50, .26), .85)
    b.box(.10, .30, .02, 0, 1.82, .10, (.05, .50, .26), .85)
    return b.done()


def kutish():
    """Kutish zali o'rindiqlari."""
    b = B()
    for i in range(4):
        x = -.84 + i * .56
        b.box(.50, .05, .44, x, .42, -.20, MATO, .05, .022)
        b.box(.50, .44, .05, x, .50, -.26, MATO, .05, .022, rx=-.18)
    b.box(2.16, .06, .08, 0, .35, -.06, TEMIR, 0, .01)
    for x in (-.84, .84):
        b.box(.06, .36, .06, x, 0, -.05, TEMIR, 0)
        b.box(.07, .04, .56, x, 0, -.28, TEMIR, 0, .012)
    return b.done()


def dastgoh():
    """Stanok: korpus, shpindel, boshqaruv ekrani."""
    b = B()
    b.box(1.90, .80, .90, 0, 0, -.45, MATO, .05, .03)
    b.box(1.70, .06, .70, 0, .80, -.35, TEMIR, 0, .01)
    b.box(.50, 1.10, .50, -.60, .84, -.45, MATO, .05, .03)
    b.box(.80, .30, .36, -.20, 1.46, -.34, MATO, .05, .03)
    b.cyl(.09, .07, (.05, 1.46, -.14), (.05, 1.16, -.14), TEMIR, 0, 14)
    b.cyl(.02, .012, (.05, 1.16, -.14), (.05, .98, -.14), TEMIR, 0, 8)
    b.box(.30, .10, .24, .05, .86, -.26, (.34, .35, .36), 0, .01)
    b.box(.40, .32, .10, .74, 1.10, .0, QORA, 0, .015, rx=-.15)
    b.box(.30, .18, .01, .74, 1.20, .095, (.14, .50, .34), .85, 0, rx=-.15)
    b.box(.05, .30, .05, .74, .84, .02, TEMIR, 0)
    for i, c in enumerate((QIZIL, YASHIL, SARIQ)):
        b.cyl(.018, .018, (.66 + i * .08, 1.15, .10), (.66 + i * .08, 1.15, .125), c, .85, 9)
    b.cyl(.03, .03, (-.60, 1.94, -.20), (-.60, 2.10, -.20), (.10, .60, .20), .85, 10)
    return b.done()


def konveyer():
    b = B(1)
    b.box(2.40, .06, .70, 0, .70, -.35, QORA, 0, .01)
    for z in (-.38, .36):
        b.box(2.40, .16, .04, 0, .62, z - .02, SARIQ, 0, .006)
    for x in (-1.0, 0, 1.0):
        for z in (-.34, .32):
            b.box(.06, .66, .06, x, 0, z - .03, KUL, 0)
    for i in range(12):
        b.cyl(.035, .035, (-1.1 + i * .2, .67, -.33), (-1.1 + i * .2, .67, .33), TEMIR, 0, 9)
    for x, c in ((-.80, (.42, .27, .13)), (-.05, KOK), (.72, (.42, .27, .13))):
        b.box(.42, .30, .40, x, .76, -.20, c, 0, .015)
        b.box(.20, .10, .004, x, .86, .201, OQ, 0)
    return b.done()


def tikuv():
    """Tikuv mashinasi stoli."""
    b = B()
    b.box(1.16, .04, .58, 0, .74, -.29, OCH, 0, .010)
    for x in (-.50, .50):
        b.box(.05, .74, .05, x, 0, -.02, KUL, 0)
        b.box(.05, .04, .52, x, 0, -.26, KUL, 0)
    b.box(.46, .06, .20, .02, .78, -.12, CH, 0, .02)
    b.box(.10, .26, .16, .20, .84, -.10, CH, 0, .03)
    b.box(.44, .09, .14, .03, 1.04, -.09, CH, 0, .035)
    b.box(.09, .16, .12, -.15, .90, -.08, CH, 0, .025)
    b.cyl(.06, .06, (.27, 1.02, -.02), (.31, 1.02, -.02), QORA, 0, 16)
    tor(b, [(.02, 0), (.02, .07)], .10, 1.13, -.02, QIZIL, 0, 9)
    b.box(.60, .012, .42, -.30, .782, -.16, MATO, .05, .004)
    b.box(.34, .10, .02, .20, .56, .10, KUL, 0)
    return b.done()


def tandir():
    b = B()
    b.box(1.50, .78, 1.10, 0, 0, -.55, (.50, .34, .20), 0, .05)
    tor(b, [(.46, .70), (.44, .96), (.34, 1.06), (.27, 1.08), (.25, 1.02), (.30, .90)], 0, 0, 0, (.56, .36, .20), 0, 26)
    tor(b, [(.29, .92), (.10, .92)], 0, 0, 0, (.95, .30, .05), .85, 18)
    for x, z in ((-.58, .30), (.58, .26)):
        non(b, x, .78, z, .15)
        non(b, x, .82, z, .15)
    return b.done()


def gilam():
    """Devorga osiladigan yoki polga solinadigan kichik gilam: 2 x 1,4 m (tik)."""
    b = B(1)
    b.box(2.0, 1.40, .02, 0, 0, 0, (.42, .035, .06), 0)
    b.box(1.82, 1.22, .022, 0, .09, .0, OLTIN, 0)
    b.box(1.74, 1.14, .024, 0, .13, .0, (.045, .09, .24), 0)
    b.box(1.52, .92, .026, 0, .24, .0, (.46, .04, .07), 0)
    for x, s in ((0, .46), (-.52, .26), (.52, .26)):
        for k, (q, c) in enumerate(((1, OLTIN), (.8, (.045, .09, .24)), (.52, (.72, .66, .52)), (.26, (.46, .04, .07)))):
            b.box(s * q, s * q, .028 + k * .002, x, .70 - s * q / 2, 0, c, 0, 0, rz=math.pi / 4)
    for i in range(24):
        for y in (.015, 1.325):
            b.box(.045, .045, .024, -.94 + i * .0817, y, 0, (.72, .66, .52) if i % 2 else OLTIN, 0)
    return b.done()


HAMMASI = (divan, kreslo, stul, stol, karavot, shkaf, televizor, muzlatgich, oshxona, sandiq, korpacha, yostiq, dasturxon, gultuvak, oyna,
           javon, sovutgich, kassa, vitrina, sartarosh, koz, ilgich, maneken, samovar, nonjavon, rasta, gulchelak, quti,
           parta, ishstoli, ofisstul, kitobjavon, koyka, dorishkaf, kutish, dastgoh, konveyer, tikuv, tandir, gilam)


def yasa(i):
    return HAMMASI[i]()


if __name__ == "__main__":
    J, D = {}, bytearray()
    with Pool() as pool:
        tayyor = pool.map(yasa, range(len(HAMMASI)), 1)
    for f, (P, N, K, I) in zip(HAMMASI, tayyor):
        assert len(P) < 65536, f.__name__
        J[f.__name__] = [len(D), len(P), len(I)]
        for p in (np.c_[P * 1000, np.zeros(len(P))].round().astype("<i2"), np.c_[N * 127, np.zeros(len(N))].round().astype(np.int8), (np.clip(np.c_[np.sqrt(np.clip(K[:, :3], 0, 1)), K[:, 3]], 0, 1) * 255).round().astype(np.uint8), I.astype("<u2")):
            D += p.tobytes()
        D += b"\0" * (-len(D) % 8)
        print(f.__name__, len(P), "nuqta", len(I) // 3, "uchburchak", flush=True)
    open(f"{OUT}/buyum/i.bin", "wb").write(D)
    json.dump(J, open(f"{OUT}/buyum/i.json", "w"), separators=(",", ":"))
