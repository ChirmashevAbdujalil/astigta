"""Binolardagi mayda buyumlar (static/buyum/) va devor eskirishi (static/sirt/eski.webp).

  pip install bpy numpy pillow scipy        (Blender kutubxona holida, python 3.13)
  python tools/buyum.py XOM static

Buyumlar: konditsioner, sun'iy yo'ldosh antennasi, gaz va elektr hisoblagichi, chiroq, quyosh paneli, suv baki, antenna, mo'ri, soyabon, tarnov og'zi, to'rt xil darvoza, deraza hoshiyasi va panjarasi, karniz, ayvon, ishkom, so'ri.
Shakl Blenderda qirralari yumshatib yasaladi, burchaklardagi soya nur bilan hisoblanib rangga singdiriladi. O'qlar: x — devor bo'ylab, y — tepaga, z — devordan tashqariga.
eski.webp: R — bo'yoq butunligi (0 — ko'chgan), G — ochilib qolgan sirt, B — tik oqqan dog'lar. Manba: Poly Haven, CC0.
"""
import json
import math
import os
import sys
import urllib.request

import bpy  # noqa: F401  bmesh va mathutils shu bilan ochiladi
import bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy.ndimage import gaussian_filter

RAW, OUT = map(os.path.abspath, sys.argv[1:3])
os.makedirs(RAW, exist_ok=True)
os.makedirs(f"{OUT}/buyum", exist_ok=True)


# ---------------------------------------------------------------- shakl yasash
class Buyum:
    def __init__(self, devor=True, seg=2):
        self.V, self.F, self.C, self.devor, self.seg = [], [], [], devor, seg  # seg — qirra yumshatish bo'laklari

    def add(self, bm, rang, yalt=0.0, m=None):
        if m is not None:
            bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        o = len(self.V)
        bm.verts.index_update()
        self.V += [v.co.copy() for v in bm.verts]
        for f in bm.faces:
            self.F.append([o + v.index for v in f.verts])
            self.C.append((*rang, yalt))
        bm.free()

    def box(self, w, h, d, x, y, z, rang, yalt=0.0, bev=0.0, rx=0, ry=0, rz=0):
        """x — o'rtasi, y — tagi, z — orqasi."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, h, d, 1)))
        if bev:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bev, segments=self.seg, profile=.5, affect="EDGES")
        r = Matrix.Rotation(rx, 4, "X") @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rz, 4, "Z")
        self.add(bm, rang, yalt, Matrix.Translation((x, y + h / 2, z + d / 2)) @ r)

    def cyl(self, r1, r2, a, b, rang, yalt=0.0, n=14, cap=True):
        """a nuqtadan b nuqtagacha."""
        a, b = Vector(a), Vector(b)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=cap, segments=n, radius1=r1, radius2=r2, depth=(b - a).length)
        self.add(bm, rang, yalt, Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4())

    def tube(self, P, r, rang, yalt=0.0, n=8):
        P = [Vector(p) for p in P]
        bm = bmesh.new()
        R = []
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
            q = t.to_track_quat("Z", "Y").to_matrix()
            R.append([bm.verts.new(p + q @ Vector((math.cos(k / n * 6.2832) * r, math.sin(k / n * 6.2832) * r, 0))) for k in range(n)])
        for A, B in zip(R, R[1:]):
            for k in range(n):
                bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
        bm.faces.new(R[0])
        bm.faces.new(R[-1])
        self.add(bm, rang, yalt)

    def ring(self, r, t, c, rang, n=22):
        """Yupqa halqa, tekisligi devorga parallel."""
        x, y, z = c
        bm = bmesh.new()
        A = [[bm.verts.new((x + math.cos(k / n * 6.2832) * q, y + math.sin(k / n * 6.2832) * q, z + d)) for k in range(n)] for q, d in ((r - t, 0), (r, t * 1.2), (r + t, 0))]
        for P, Q in zip(A, A[1:]):
            for k in range(n):
                bm.faces.new((P[k], P[(k + 1) % n], Q[(k + 1) % n], Q[k]))
        o = len(self.F)
        self.add(bm, rang, .2)
        for f in self.F[o:]:  # ochiq shakl: yuzi tashqariga qarasin
            a, b, c_ = (self.V[i] for i in f)
            if (b - a).cross(c_ - a).z < 0:
                f.reverse()

    def lathe(self, P, m, rang, yalt=0.0, n=22):
        """P — (radius, bo'y) ro'yxati, m — joylash."""
        bm = bmesh.new()
        R = [[bm.verts.new((math.cos(k / n * 6.2832) * max(r, 1e-4), math.sin(k / n * 6.2832) * max(r, 1e-4), h)) for k in range(n)] for r, h in P]
        for A, B in zip(R, R[1:]):
            for k in range(n):
                bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
        self.add(bm, rang, yalt, m)

    def done(self):
        V, F = np.array([tuple(v) for v in self.V]), np.array(self.F)
        a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
        N = np.cross(b - a, c - a)
        keep = np.linalg.norm(N, axis=1) > 1e-9
        F, N, C = F[keep], N[keep], np.array(self.C, float)[keep]
        fn = N / np.linalg.norm(N, axis=1)[:, None]
        by = {}
        for i, f in enumerate(F):
            for v in f:
                by.setdefault(tuple(np.round(V[v], 5)), []).append(i)
        tree = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(map(int, f)) for f in F])
        rng = np.random.default_rng(3)
        u, w = rng.random(72), rng.random(72)
        D = np.c_[np.sqrt(u) * np.cos(6.2832 * w), np.sqrt(u) * np.sin(6.2832 * w), np.sqrt(1 - u)]
        out, P, Q, K, I = {}, [], [], [], []
        for i, f in enumerate(F):
            for v in f:
                p = V[v]
                near = by[tuple(np.round(p, 5))]
                n = sum(N[j] for j in near if fn[j] @ fn[i] > .72)
                n = n / np.linalg.norm(n)
                key = (*np.round(p, 4), *np.round(n, 2), *C[i])
                if key not in out:
                    q = Vector(n).to_track_quat("Z", "Y").to_matrix()
                    o, hit = Vector(p) + Vector(n) * .004 + (Vector((V[f].mean(0) - p)) * .06), 0
                    for d in D:
                        e = q @ Vector(d)
                        h = tree.ray_cast(o, e, .8)[3]
                        g = (-o.z / e.z if e.z < -1e-6 else 9) if self.devor else (-o.y / e.y if e.y < -1e-6 else 9)
                        t = min(9 if h is None else h, g if g > 0 else 9)
                        hit += max(0, 1 - t / .8)
                    ao = 1 - hit / len(D)
                    out[key] = len(P)
                    P.append(p), Q.append(n), K.append((*(C[i][:3] * (.22 + .78 * ao)), C[i][3]))
                I.append(out[key])
        return np.array(P), np.array(Q), np.array(K), np.array(I)


OQ, KUL, QORA, TEMIR, SARIQ = (.80, .79, .74), (.42, .43, .43), (.035, .037, .04), (.30, .31, .32), (.78, .52, .05)


def kondi():
    b = Buyum()
    b.box(.82, .56, .27, 0, 0, .10, OQ, .25, .018)
    b.box(.012, .50, .006, .235, .03, .369, KUL)
    for i in range(9):
        b.box(.10, .008, .006, .325, .10 + i * .04, .369, KUL)
    c = (-.115, .28, .371)
    b.cyl(.235, .235, (-.115, .28, .366), (-.115, .28, .3715), QORA, 0, 26)
    for i in range(5):
        a = i / 5 * 6.2832
        b.box(.085, .17, .004, c[0] + math.cos(a) * .115, c[1] + math.sin(a) * .115 - .085, .3725, (.10, .105, .11), 0, 0, 0, 0, a - 1.57 + .3)
    for r in (.06, .105, .15, .195, .238):
        b.ring(r, .0045 if r < .23 else .010, (c[0], c[1], .385 if r < .23 else .374), (.72, .72, .69), 24)
    for i in range(8):
        a = i / 8 * 6.2832 + .2
        b.tube([(c[0] + math.cos(a) * .05, c[1] + math.sin(a) * .05, .387), (c[0] + math.cos(a) * .238, c[1] + math.sin(a) * .238, .382)], .004, (.72, .72, .69), .2, 4)
    b.cyl(.052, .046, (c[0], c[1], .38), (c[0], c[1], .395), (.62, .62, .60), .2, 14)
    for x in (-.27, .27):
        b.box(.035, .035, .40, x, -.035, 0, TEMIR, .2)
        b.box(.035, .30, .03, x, -.33, 0, TEMIR, .2)
        b.box(.022, .022, .42, x, -.19, -.01, TEMIR, .2, 0, -.72)
    b.box(.05, .11, .06, .43, .06, .20, KUL, 0, .006)
    b.tube([(.44, .10, .22), (.50, .05, .20), (.53, -.08, .10), (.53, -.30, .035), (.53, -.60, .03)], .021, (.70, .69, .64), .1)
    b.tube([(.44, .14, .22), (.53, .10, .17), (.57, -.05, .07), (.565, -.30, .03), (.565, -.60, .028)], .011, (.12, .12, .12), .1, 6)
    return b.done()


def likop():
    b = Buyum()
    m = Matrix.Translation((.05, .32, .42)) @ Matrix.Rotation(-.62, 4, "X") @ Matrix.Rotation(.35, 4, "Y")
    R = .44
    b.lathe([(r * R, .16 * r * r - .0) for r in (0, .3, .55, .78, .94, 1)] + [(R * 1.015, .155), (R * .98, .145)] + [(r * R, .16 * r * r - .012) for r in (.8, .5, .2, 0)], m, (.60, .61, .60), .15, 26)
    f = m @ Vector((0, .04, .46))
    b.tube([m @ Vector((0, -R * .97, .15)), m @ Vector((0, -.26, .32)), f], .011, TEMIR, .3, 6)
    d = (f - m @ Vector((0, 0, .05))).normalized()
    b.cyl(.030, .036, f - d * .07, f + d * .02, (.72, .72, .70), .3, 12)
    b.cyl(.018, .018, f + d * .02, f + d * .07, QORA, .3, 10)
    b.tube([m @ Vector((0, 0, -.01)), (.02, .24, .22), (0, .12, .16)], .024, TEMIR, .3)
    b.tube([(0, .30, .16), (0, .0, .16), (0, -.04, .12), (0, -.04, 0)], .021, TEMIR, .3)
    b.box(.12, .16, .012, 0, -.12, 0, TEMIR, .3)
    b.tube([f, m @ Vector((.02, -.2, .30)), (.06, -.05, .10), (.07, -.35, .02), (.07, -.8, .015)], .006, QORA, .2, 5)
    return b.done()


def gaz():
    b = Buyum()
    b.box(.24, .26, .15, 0, 0, .06, (.70, .70, .66), .25, .025)
    b.box(.15, .055, .012, 0, .155, .205, QORA, .8, .004)
    for i in range(5):
        b.box(.018, .03, .004, -.045 + i * .022, .167, .2165, (.8, .8, .78) if i < 3 else (.7, .08, .05))
    b.box(.10, .035, .004, 0, .06, .21, SARIQ)
    for x in (-.075, .075):
        b.cyl(.026, .026, (x, .255, .13), (x, .30, .13), (.5, .42, .2), .4, 10)
        b.tube([(x, .29, .13), (x, .40, .13), (x * 1.3, .45, .11), (x * 2.2, .46, .08), (x * 3, .46, .06)], .017, SARIQ, .3)
    b.tube([(-.225, .46, .06), (-.27, .455, .06), (-.28, .40, .06), (-.28, -1.0, .06)], .017, SARIQ, .3)
    b.cyl(.03, .03, (-.28, .10, .06), (-.28, .19, .06), (.52, .40, .12), .5, 8)
    b.box(.10, .016, .02, -.25, .14, .10, (.7, .1, .06), .3)
    b.tube([(.225, .46, .06), (.30, .47, .06), (.32, .55, .06), (.32, 1.2, .06)], .017, SARIQ, .3)
    return b.done()


def elektr():
    b = Buyum()
    b.box(.32, .44, .16, 0, 0, .0, (.46, .48, .48), .35, .012)
    b.box(.26, .37, .008, 0, .035, .158, (.52, .54, .54), .35, .003)
    b.box(.14, .10, .006, 0, .25, .163, (.03, .05, .05), .95)
    b.box(.10, .032, .003, 0, .30, .168, (.55, .62, .50))
    b.cyl(.012, .012, (.105, .20, .163), (.105, .20, .182), QORA, .4, 8)
    b.box(.09, .07, .003, 0, .09, .164, SARIQ)
    b.box(.012, .045, .003, 0, .103, .166, QORA)
    b.tube([(.08, .44, .07), (.08, .60, .05), (.085, 1.3, .03)], .012, QORA, .1, 6)
    b.tube([(-.07, .0, .07), (-.07, -.9, .04)], .017, KUL, .2, 7)
    return b.done()


def chiroq():
    b = Buyum()
    b.box(.10, .18, .025, 0, -.02, 0, QORA, .4, .006)
    b.tube([(0, .07, .02), (0, .13, .08), (0, .17, .16), (0, .15, .21)], .011, QORA, .4)
    m = Matrix.Translation((0, 0, .21)) @ Matrix.Rotation(-1.5708, 4, "X")
    b.lathe([(.02, .15), (.05, .145), (.105, .10), (.11, .092), (.05, .092)], m, QORA, .4, 12)
    b.lathe([(.065, .092), (.075, .05), (.055, -.05), (.03, -.07), (0, -.07)], m, (.86, .80, .62), .7, 12)
    return b.done()


def panel():
    """Quyosh paneli: 3 ta, janubga qiya."""
    b = Buyum(False)
    t, W, H = .52, 1.06, 1.9
    m = Matrix.Translation((0, .25, 0)) @ Matrix.Rotation(-(1.5708 - t), 4, "X")
    for i in (-1, 0, 1):
        x = i * (W + .03)
        n = len(b.V)
        b.box(W, H, .035, x, 0, -.035, (.55, .56, .57), .5)
        for a in range(6):
            for c in range(10):
                u, v, o = x - .4375 + a * .175, .025 + c * .1865, len(b.V)
                b.V += [Vector((u + p * .0825, v + q * .18, .002)) for p, q in ((-1, 0), (1, 0), (1, 1), (-1, 1))]
                b.F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
                b.C += [(.012, .020, .055, 1.0)] * 2
        for j in range(n, len(b.V)):
            b.V[j] = m @ b.V[j]
    top = m @ Vector((0, H * .88, -.05))
    for x in (-1.35, 0, 1.35):
        b.tube([(x, 0, top.z), (x, top.y, top.z)], .02, KUL, .4, 6)
        b.tube([(x, 0, .02), (x, .27, .0)], .02, KUL, .4, 6)
        b.tube([(x, .02, .06), (x, .02, top.z - .06)], .018, KUL, .4, 6)
    return b.done()


def bak():
    b = Buyum(False)
    up = Matrix.Rotation(-1.5708, 4, "X")
    for x in (-.42, .42):
        for z in (-.42, .42):
            b.box(.05, .5, .05, x, 0, z - .025, TEMIR, .2)
    for q in (-.42, .42):
        b.box(.95, .05, .05, 0, .48, q - .025, TEMIR, .2)
        b.box(.05, .05, .95, q, .48, -.475, TEMIR, .2)
    P = [(0, .53), (.52, .53), (.55, .57)]
    for i in range(5):
        y = .68 + i * .2
        P += [(.55, y - .05), (.573, y - .03), (.573, y + .03), (.55, y + .05)]
    P += [(.55, 1.62), (.50, 1.70), (.22, 1.80), (.20, 1.86), (0, 1.87)]
    b.lathe(P, up, (.05, .16, .42), .35, 24)
    b.tube([(.5, .62, 0), (.68, .60, 0), (.70, .5, 0), (.70, -.4, 0)], .022, (.75, .75, .73), .2)
    return b.done()


def antenna():
    b = Buyum(False)
    b.cyl(.02, .016, (0, -.5, 0), (0, 2.7, 0), KUL, .4, 7)
    b.cyl(.011, .011, (-.5, 2.5, 0), (.75, 2.5, 0), (.62, .63, .64), .5, 6)
    for i in range(9):
        x, l = -.46 + i * .14, .34 - i * .02
        b.cyl(.005, .005, (x, 2.5, -l), (x, 2.5, l), (.62, .63, .64), .5, 4)
    for y in (2.3, 2.7):
        for a in (-1, 0, 1):
            b.cyl(.004, .004, (-.5, y + a * .05, -.34), (-.5, y + a * .05, .34), (.62, .63, .64), .5, 4)
    b.box(.07, .05, .05, -.12, 2.44, -.025, QORA)
    b.cyl(.01, .01, (-.28, 1.9, 0), (.28, 1.9, 0), (.62, .63, .64), .5, 5)
    for x in (-.28, .28):
        b.cyl(.008, .008, (x, 1.9, -.55), (x, 1.9, .55), (.62, .63, .64), .5, 5)
    return b.done()


def mori():
    b = Buyum(False)
    G = (.40, .20, .13)
    b.box(.46, .95, .46, 0, 0, -.23, G)
    for y in range(9):  # g'isht qatorlari orasidagi choklar
        b.box(.464, .012, .464, 0, .10 + y * .098, -.232, (.44, .41, .37))
    b.box(.54, .07, .54, 0, .93, -.27, (.45, .43, .40), 0, .01)
    b.box(.58, .06, .58, 0, 1.0, -.29, (.48, .46, .43), 0, .012)
    b.box(.24, .03, .24, 0, 1.055, -.12, QORA)
    for x in (-.17, .17):
        for z in (-.17, .17):
            b.box(.025, .20, .025, x, 1.05, z - .012, TEMIR)
    for s in (-1, 1):
        b.box(.34, .012, .52, s * .145, 1.28, -.26, (.33, .34, .35), .4, 0, 0, 0, -s * .42)
    return b.done()


def soyabon():
    """Kirish ustidagi egma soyabon: temir romli polikarbonat."""
    b = Buyum()
    W, D, H, n = 2.3, 1.15, .42, 9
    P = [(math.sin(i / n * 1.5) / math.sin(1.5) * D, H * math.cos(i / n * 1.5) ** 1.0) for i in range(n + 1)]
    bm = bmesh.new()
    lo, lo2, ro, ro2 = [[bm.verts.new((x, y + s, z)) for z, y in P] for x in (-W / 2, W / 2) for s in (0, .012)]
    for i in range(n):
        bm.faces.new((lo[i], lo[i + 1], ro[i + 1], ro[i]))
        bm.faces.new((lo2[i], ro2[i], ro2[i + 1], lo2[i + 1]))
    bm.faces.new((lo[n], lo2[n], ro2[n], ro[n]))
    b.add(bm, (.16, .075, .035), .8)
    for x in (-W / 2, -W / 6, W / 6, W / 2):
        b.tube([(x, y + .016, z) for z, y in P], .016, (.05, .05, .055), .4, 6)
    for x in (-W / 2, W / 2):
        b.tube([(x, -.02, .015), (x, H + .02, .015)], .016, (.05, .05, .055), .4, 6)
        b.tube([(x, .03, D - .01), (x, .03, .015)], .013, (.05, .05, .055), .4, 6)
        q = [(x, .10 + .09 * math.sin(a) * (1 - a / 14), .22 + .09 * math.cos(a) * (1 - a / 14)) for a in np.linspace(0, 11, 22)]
        b.tube(q, .007, (.05, .05, .055), .4, 5)
    b.tube([(-W / 2, .03, D - .01), (W / 2, .03, D - .01)], .016, (.05, .05, .055), .4, 6)
    return b.done()


def tarnov():
    """Tarnov og'zi: devordagi quvurning pastki tirsagi va mahkamlagichlari."""
    b = Buyum()
    b.tube([(0, .55, .075), (0, .20, .075), (0, .13, .09), (0, .07, .14), (0, .03, .24)], .054, (.52, .54, .55), .45, 12)
    for y in (.32, .50):
        b.cyl(.060, .060, (0, y, .075), (0, y + .03, .075), (.40, .42, .43), .4, 12)
        b.box(.03, .025, .05, 0, y, 0, (.40, .42, .43))
    return b.done()


def voronka():
    """Tarnovning ustki voronkasi."""
    b = Buyum()
    up = Matrix.Translation((0, 0, .11)) @ Matrix.Rotation(-1.5708, 4, "X")
    b.lathe([(.052, -.30), (.052, -.12), (.115, .02), (.13, .10), (.14, .10), (.14, .12), (.118, .12), (.10, .02), (.04, -.1)], up, (.52, .54, .55), .45, 14)
    return b.done()


# ---------------------------------------------------------------- darvozalar: eni 2.66, bo'yi 2.5, rangi o'yinda beriladi (ZAR rangi o'zgarmaydi)
ZAR, GUL = (.62, .42, .10), .85


def ramka(b, x0, x1, y0, y1, w, d, rang, z=0.0, yalt=.2, bev=0):
    b.box(w, y1 - y0, d, x0 + w / 2, y0, z, rang, yalt, bev)
    b.box(w, y1 - y0, d, x1 - w / 2, y0, z, rang, yalt, bev)
    b.box(x1 - x0 - 2 * w, w, d, (x0 + x1) / 2, y0, z, rang, yalt, bev)
    b.box(x1 - x0 - 2 * w, w, d, (x0 + x1) / 2, y1 - w, z, rang, yalt, bev)


def kopburchak(b, P, z0, z1, rang, yalt=.2, q=.02):
    """Bo'rtma naqsh: P ko'pburchak, usti chetidan q ga toraygan."""
    c = Vector((sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)))
    bm = bmesh.new()
    lo = [bm.verts.new((p[0], p[1], z0)) for p in P]
    hi = [bm.verts.new((*(Vector(p) + (c - Vector(p)).normalized() * q), z1)) for p in P]
    bm.faces.new(hi)
    for i in range(len(P)):
        j = (i + 1) % len(P)
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    b.add(bm, rang, yalt)


def yogoch():
    """O'ymakor yog'och darvoza: uch tabaqa, tepasida panjara."""
    b = Buyum()
    A, Q, K = (.80, .74, .68), (.92, .88, .82), (.50, .44, .40)
    b.box(2.66, 2.5, .03, 0, 0, 0, K, .15)
    ramka(b, -1.33, 1.33, 0, 2.5, .15, .11, A)
    ramka(b, -1.18, 1.18, .03, 2.35, .05, .075, Q)
    b.box(2.26, .07, .09, 0, 1.92, .0, A, .2, .008)
    for i in range(13):
        x = -1.06 + i * .1767
        b.lathe([(.012, 0), (.026, .05), (.012, .09), (.03, .14), (.012, .19), (.026, .23), (.012, .28)], Matrix.Translation((x, 2.0, .055)) @ Matrix.Rotation(-1.5708, 4, "X"), Q, .2, 6)
    for i in range(3):
        c = (i - 1) * .755
        ramka(b, c - .365, c + .365, .06, 1.90, .06, .07, A)
        for y, h in ((.42, .52), (1.0, .52), (1.55, .44)):
            for k, (r, z) in enumerate(((1, .045), (.70, .062), (.38, .08))):
                w, u = .27 * r, h / 2 * r
                P = [(c - w, y - u * .5), (c, y - u), (c + w, y - u * .5), (c + w, y + u * .5), (c, y + u), (c - w, y + u * .5)]
                kopburchak(b, P, .03, z, (A, Q, A)[k], .2, .022)
        for y in (.71, 1.29):
            for s in (-1, 1):
                kopburchak(b, [(c + s * .29, y - .13), (c + s * .29, y + .13), (c + s * .07, y)], .03, .055, Q, .2, .018)
    P = [(-.55, 0), (-.5, .1), (-.38, .12), (-.3, .2), (-.12, .22), (0, .28), (.12, .22), (.3, .2), (.38, .12), (.5, .1), (.55, 0)]
    kopburchak(b, [(x, 2.48 + y) for x, y in P], .02, .10, A, .2, .02)
    for x in (-.33, .33):
        b.cyl(.02, .02, (x, 1.05, .07), (x, 1.05, .12), ZAR, GUL, 8)
        b.box(.03, .16, .025, x, .98, .11, ZAR, GUL, .005)
    return b.done()


def halqa(b, x, y, r, t, z, rang, yalt, n=12):
    b.tube([(x + r * math.cos(i / n * 6.2832), y + r * math.sin(i / n * 6.2832), z) for i in range(n + 1)], t, rang, yalt, 3 if b.seg == 1 else 4)


def temir():
    """Tunuka darvoza: tepasida yulduzli panjara, tabaqada simdan gul."""
    b = Buyum()
    A, Q = (.86, .86, .86), (.66, .66, .66)
    ramka(b, -1.33, 1.33, .04, 2.5, .07, .07, Q, 0, .35)
    for s in (-1, 1):
        x0, x1 = (-1.25, -.015) if s < 0 else (.015, 1.25)
        c = (x0 + x1) / 2
        b.box(x1 - x0, 1.93, .02, c, .07, .02, A, .4)
        ramka(b, x0, x1, .07, 2.43, .05, .05, Q, .02, .35)
        b.box(x1 - x0 - .1, .045, .05, c, 1.98, .02, Q, .35, .006)
        b.box(x1 - x0 - .1, .035, .03, c, .62, .035, Q, .35, .005)
        for i in range(9):
            if abs(i - 4) > 1:
                b.cyl(.009, .009, (x0 + .05 + (i + .5) * (x1 - x0 - .1) / 9, 2.02, .045), (x0 + .05 + (i + .5) * (x1 - x0 - .1) / 9, 2.39, .045), Q, .35, 5, False)
        halqa(b, c, 2.205, .16, .011, .045, Q, .35)
        S = [(c + (.145 if i % 2 == 0 else .058) * math.sin(i * .62832), 2.205 + (.145 if i % 2 == 0 else .058) * math.cos(i * .62832)) for i in range(10)]
        kopburchak(b, S, .035, .055, ZAR, GUL, .012)
        halqa(b, c, 1.32, .055, .010, .046, ZAR, GUL, 8)
        for i in range(6):
            a = i * 1.0472
            halqa(b, c + .155 * math.cos(a), 1.32 + .155 * math.sin(a), .085, .009, .046, ZAR, GUL, 8)
        for u in (-1, 1):
            for v in (-1, 1):
                b.tube([(c + u * (.50 - .30 * k / 6), 1.32 + v * (.56 - .30 * (k / 6) ** 2), .046) for k in range(7)], .009, Q, .35, 5)
                halqa(b, c + u * .46, 1.32 + v * .44, .055, .008, .046, Q, .35, 9)
    b.box(.05, .24, .03, .07, 1.02, .06, QORA, .5, .006)
    b.tube([(.07, 1.20, .09), (.07, 1.20, .13), (.19, 1.20, .13)], .011, TEMIR, .6, 6)
    return b.done()


def panelli():
    """Bo'yalgan yog'och darvoza: qiya bo'lingan panellar."""
    b = Buyum()
    A, Q = (.90, .90, .88), (.62, .60, .58)
    b.box(2.66, 2.5, .025, 0, 0, 0, Q, .2)
    ramka(b, -1.33, 1.33, 0, 2.5, .10, .10, A)
    for s in (-1, 1):
        X = lambda u: s * (.05 + u * 1.13)
        ramka(b, min(X(0), X(1)), max(X(0), X(1)), .06, 2.40, .055, .065, Q)
        for P in ([(.08, 2.06), (.08, 2.28), (.90, 2.28), (.90, 1.72)], [(.08, 1.88), (.40, 1.72), (.40, .66), (.08, .50)], [(.48, 1.68), (.90, 1.48), (.90, .92), (.48, .70)], [(.08, .16), (.08, .38), (.40, .54), (.40, .16)], [(.48, .16), (.48, .58), (.90, .78), (.90, .16)]):
            R = [(X(u), y) for u, y in P]
            kopburchak(b, R, .02, .055, A, .3, .035)
            c = (sum(p[0] for p in R) / len(R), sum(p[1] for p in R) / len(R))
            kopburchak(b, [(c[0] + (p[0] - c[0]) * .62, c[1] + (p[1] - c[1]) * .62) for p in R], .05, .068, (.98, .98, .96), .3, .02)
    b.cyl(.022, .022, (.12, 1.15, .06), (.12, 1.15, .12), ZAR, GUL, 8)
    b.cyl(.022, .022, (-.12, 1.15, .06), (-.12, 1.15, .12), ZAR, GUL, 8)
    return b.done()


def zamon():
    """Zamonaviy darvoza: tik qovurg'ali tunuka, qora ramka, zarhal halqalar."""
    b = Buyum()
    A, Q = (.80, .80, .80), (.42, .42, .42)
    ramka(b, -1.33, 1.33, .05, 2.5, .08, .08, Q, 0, .45)
    for s in (-1, 1):
        x0, x1 = (-1.24, -.015) if s < 0 else (.015, 1.24)
        c = (x0 + x1) / 2
        b.box(x1 - x0, 2.34, .015, c, .09, .02, A, .4)
        ramka(b, x0, x1, .09, 2.43, .055, .055, Q, .02, .45)
        n = 11
        for i in range(n):
            b.box(.036, 1.42, .022, x0 + .06 + (i + .5) * (x1 - x0 - .12) / n, .15, .03, A, .4)
        b.box(x1 - x0 - .11, .05, .055, c, 1.58, .02, Q, .45, .006)
        for i in range(3):
            u = c + (i - 1) * .37
            halqa(b, u, 1.98, .165, .013, .05, ZAR, GUL)
            halqa(b, u, 1.98, .085, .010, .05, ZAR, GUL, 12)
            for a in range(4):
                b.cyl(.008, .008, (u + .085 * math.cos(a * 1.5708 + .785), 1.98 + .085 * math.sin(a * 1.5708 + .785), .05), (u + .165 * math.cos(a * 1.5708 + .785), 1.98 + .165 * math.sin(a * 1.5708 + .785), .05), ZAR, GUL, 5, False)
        for i in range(2):
            b.cyl(.010, .010, (c + (i - .5) * .37, 1.63, .05), (c + (i - .5) * .37, 2.38, .05), Q, .45, 6, False)
    b.box(.05, .36, .04, .08, .95, .07, ZAR, GUL, .008)
    return b.done()


# ---------------------------------------------------------------- uy bezaklari: rangi o'yinda beriladi
def gajak(b, x, y, z, r, rang, s=1, t=.012, yalt=.05, n=11, k=1.35):
    """Buralgan naqsh (gajak): r radiusdan ichkariga o'raladi."""
    P = [(x + s * r * (1 - i / n * .8) * math.cos(i / n * 6.2832 * k), y + r * (1 - i / n * .8) * math.sin(i / n * 6.2832 * k), z) for i in range(n + 1)]
    b.tube(P, t, rang, yalt, 3)


def deraza(b, A, Q, w=.13):
    """Deraza hoshiyasi: o'yinda deraza teshigi 1.40 x 1.44, markazi (0, 0)."""
    ramka(b, -.70 - w, .70 + w, -.72, .72 + w, w, .055, A, 0, .05, .010)
    ramka(b, -.70 - w * .45, .70 + w * .45, -.72, .72 + w * .45, w * .45, .075, Q, 0, .05, .008)
    b.box(1.72, .055, .15, 0, -.80, 0, A, .05, .012)
    b.box(1.60, .05, .10, 0, -.85, 0, Q, .05, .010)
    for x in (-.62, .62):
        b.box(.11, .14, .075, x, -.99, 0, A, .05, .016)


def oyna1():
    """Uchburchak peshtoqli, gajak naqshli hoshiya."""
    b = Buyum(True, 1)
    A, Q = (.90, .90, .89), (.98, .98, .97)
    deraza(b, A, Q)
    b.box(1.78, .05, .12, 0, .86, 0, Q, .05, .010)
    b.box(1.66, .10, .06, 0, .905, 0, A, .05, .008)
    for x in (-.60, -.36, -.12, .12, .36, .60):
        kopburchak(b, [(x, .925), (x + .075, .955), (x, .985), (x - .075, .955)], .058, .080, Q, .05, .012)
    b.box(1.88, .045, .15, 0, 1.005, 0, Q, .05, .010)
    kopburchak(b, [(-.90, 1.05), (.90, 1.05), (0, 1.30)], 0, .055, A, .05, .001)
    for s in (-1, 1):
        L, a = math.hypot(.94, .26), math.atan2(.26, .94)
        b.box(L, .05, .14, s * .47, 1.165, 0, Q, .05, .010, 0, 0, -s * a)
        gajak(b, s * .20, 1.125, .062, .058, Q, s)
        gajak(b, s * .40, 1.10, .062, .038, Q, s)
    kopburchak(b, [(.05 * math.cos(i * 1.0472), 1.17 + .05 * math.sin(i * 1.0472)) for i in range(6)], .05, .09, Q, .05, .02)
    for x in (-.765, .765):
        for y in (-.42, .03, .48):
            kopburchak(b, [(x, y - .11), (x + .036, y), (x, y + .11), (x - .036, y)], .052, .072, Q, .05, .008)
    return b.done()


def oyna2():
    """Tekis peshtoqli hoshiya: tishchalar va yarim gumbaz naqsh."""
    b = Buyum(True, 1)
    A, Q = (.90, .90, .89), (.98, .98, .97)
    deraza(b, A, Q)
    b.box(1.70, .17, .055, 0, .86, 0, A, .05, .008)
    for i in range(13):
        b.box(.062, .055, .10, -.78 + i * .13, 1.02, 0, Q, .05)
    b.box(1.86, .05, .17, 0, 1.075, 0, Q, .05, .012)
    b.box(1.74, .035, .12, 0, 1.125, 0, A, .05, .010)
    for x in (-.56, 0, .56):
        for r, z in ((.20, .068), (.12, .084)):
            P = [(x + r * math.cos(i / 8 * math.pi), .875 + r * .62 * math.sin(i / 8 * math.pi)) for i in range(9)]
            kopburchak(b, P, .05, z, (Q, A)[r < .15], .05, .012)
    for x in (-.765, .765):
        for i in range(3):
            b.box(.018, 1.10, .018, x + (i - 1) * .034, -.52, .05, Q, .05, .005)
        for y in (-.60, .64):
            kopburchak(b, [(x + .052 * math.cos(i * .7854), y + .052 * math.sin(i * .7854)) for i in range(8)], .05, .085, Q, .05, .018)
    return b.done()


def oyna3():
    """Yangi uylardagi oddiy hoshiya va tunuka tokcha."""
    b = Buyum(True, 1)
    A = (.94, .94, .93)
    ramka(b, -.81, .81, -.80, .83, .11, .05, A, 0, .08, .012)
    b.box(1.72, .025, .17, 0, -.835, 0, (.97, .97, .97), .4, .006, .12)
    kopburchak(b, [(-.10, .68), (.10, .68), (.135, .90), (-.135, .90)], .045, .10, A, .08, .012)
    return b.done()


TOR = (.90, .90, .90)


def panja1():
    """Deraza panjarasi: quyosh nurlari."""
    b = Buyum(True, 1)
    ramka(b, -.69, .69, -.71, .71, .022, .022, TOR, .015, .35)
    for i in range(1, 8):
        a = i / 8 * math.pi
        c, s = math.cos(a), math.sin(a)
        t = min(.68 / max(abs(c), 1e-6), 1.38 / max(s, 1e-6))
        b.cyl(.009, .009, (.24 * c, -.70 + .24 * s, .026), (t * c, -.70 + t * s, .026), TOR, .35, 3, False)
    for r in (.24, .55, .62):
        b.tube([(r * math.cos(i / 14 * math.pi), -.70 + r * math.sin(i / 14 * math.pi), .026) for i in range(15)], .010, TOR, .35, 3)
    for i in range(8):
        a = (i + .5) / 8 * math.pi
        halqa(b, .585 * math.cos(a), -.70 + .585 * math.sin(a), .034, .006, .026, ZAR, GUL, 8)
    return b.done()


def panja2():
    """Deraza panjarasi: tik simlar, o'rtasida gajakli gul."""
    b = Buyum(True, 1)
    ramka(b, -.69, .69, -.71, .71, .022, .022, TOR, .015, .35)
    for y in (-.40, .40):
        b.box(1.38, .016, .016, 0, y - .008, .018, TOR, .35)
    for i in range(11):
        x = -.575 + i * .115
        for u, v in (((-.70, .70),) if abs(i - 5) > 2 else ((-.70, -.40), (.40, .70))):
            b.cyl(.008, .008, (x, u, .026), (x, v, .026), TOR, .35, 3, False)
    for u in (-1, 1):
        for v in (-1, 1):
            gajak(b, u * .125, v * .20, .028, .115, TOR, u, .009, .35)
    P = [(0, -.40), (.10, 0), (0, .40), (-.10, 0), (0, -.40)]
    b.tube([(x, y, .030) for x, y in P], .010, TOR, .35, 3)
    halqa(b, 0, 0, .05, .010, .034, ZAR, GUL, 10)
    return b.done()


def panja3():
    """Deraza panjarasi: romb to'r va halqalar."""
    b = Buyum(True, 1)
    ramka(b, -.69, .69, -.71, .71, .022, .022, TOR, .015, .35)
    for i in range(4):
        x = -.515 + i * .3433
        for j in range(4):
            y = -.53 + j * .3533
            b.tube([(x, y - .177, .026), (x + .172, y, .026), (x, y + .177, .026), (x - .172, y, .026), (x, y - .177, .026)], .009, TOR, .35, 3)
            halqa(b, x, y, .062, .007, .030, (ZAR if (i + j) % 2 else TOR), (GUL if (i + j) % 2 else .35), 7)
    return b.done()


def karniz():
    """Tom osti yog'och karnizi, 1.5 metrlik bo'lagi; y = 0 — devor usti."""
    b = Buyum(True, 1)
    A, Q = (.80, .74, .68), (.92, .88, .82)
    b.box(1.5, .035, .40, 0, -.035, 0, A, .1)
    b.box(1.5, .15, .03, 0, -.13, .385, Q, .1, .006)
    b.box(1.5, .07, .05, 0, -.13, 0, Q, .1, .008)
    for i in range(10):
        x = -.675 + i * .15
        P = [(x + .052 * math.cos(math.pi + a / 6 * math.pi), -.125 + .052 * math.sin(math.pi + a / 6 * math.pi)) for a in range(7)]
        kopburchak(b, P[::-1], .390, .412, Q, .1, .008)
    for x in (-.5, 0, .5):
        for y0, h, d in ((-.095, .06, .33), (-.155, .06, .22), (-.21, .055, .12)):
            b.box(.075, h, d, x, y0, 0, A, .1, .012)
    return b.done()


def ayvon():
    """Hovli ayvoni, 3 metrlik bo'lagi: to'sinli ship, panjara. z = 0 — uy devori, 2.4 — ayvon cheti."""
    b = Buyum(False, 1)
    A, Q, K = (.80, .74, .68), (.92, .88, .82), (.55, .48, .43)
    b.box(3.0, .22, 2.5, 0, 0, 0, (.50, .48, .45), 0)
    b.box(3.0, .05, 2.75, 0, 2.86, 0, K, .1)
    b.box(3.0, .20, .16, 0, 2.60, 2.24, A, .1, .015)
    b.box(3.0, .12, .03, 0, 2.70, 2.72, Q, .1, .006)
    for i in range(6):
        b.box(.10, .12, 2.62, -1.25 + i * .5, 2.75, .05, A, .1, .012)
    b.box(2.72, .06, .07, 0, .92, 2.285, A, .15, .010)
    b.box(2.72, .05, .06, 0, .32, 2.29, A, .15, .010)
    for i in range(12):
        b.lathe([(.018, 0), (.018, .07), (.034, .16), (.018, .28), (.028, .34), (.018, .42), (.018, .56)], Matrix.Translation((-1.26 + i * .229, .37, 2.32)) @ Matrix.Rotation(-1.5708, 4, "X"), Q, .15, 6)
    return b.done()


def ustun():
    """Ayvonning o'ymakor ustuni, joyi ayvon bilan bir xil o'lchanadi."""
    b = Buyum(False, 1)
    A, Q = (.80, .74, .68), (.92, .88, .82)
    m = Matrix.Translation((0, .22, 2.32)) @ Matrix.Rotation(-1.5708, 4, "X")
    b.lathe([(.001, 0), (.15, 0), (.15, .06), (.11, .10), (.085, .18), (.135, .30), (.155, .40), (.12, .52), (.075, .60), (.10, .65), (.075, .70), (.088, 1.0), (.070, 1.75), (.095, 1.80), (.070, 1.86), (.10, 1.98), (.13, 2.06), (.13, 2.12), (.001, 2.12)], m, Q, .15, 12)
    for k in range(8):  # ko'zacha o'yig'i
        a = k * .7854
        b.box(.03, .20, .02, .147 * math.sin(a), .22 + .30, 2.32 + .147 * math.cos(a) - .01, A, .15, .006, 0, a)
    for w, y in ((.40, 2.34), (.66, 2.42), (.95, 2.51)):
        b.box(w, .09, .15, 0, y, 2.245, A, .1, .02)
    return b.done()


def eshik():
    """Uydan ayvonga chiqadigan ikki tabaqali eshik, tepasi oynavand."""
    b = Buyum(True, 1)
    A, Q = (.80, .74, .68), (.92, .88, .82)
    b.box(1.16, 2.16, .02, 0, 0, 0, A, .1)
    ramka(b, -.62, .62, 0, 2.24, .09, .07, Q, 0, .1, .010)
    for s in (-1, 1):
        x0, x1 = (-.53, -.01) if s < 0 else (.01, .53)
        c = (x0 + x1) / 2
        ramka(b, x0, x1, .03, 2.14, .06, .05, A, 0, .15, .006)
        b.box(.40, .95, .012, c, 1.10, .020, QORA, .85)
        for y in (1.40, 1.72):
            b.box(.40, .03, .035, c, y, .015, A, .15)
        b.box(.40, .07, .05, c, 1.02, .0, A, .15)
        kopburchak(b, [(c - .16, .16), (c + .16, .16), (c + .16, .92), (c - .16, .92)], .02, .045, Q, .15, .05)
    b.box(.03, .16, .03, .06, .98, .05, ZAR, GUL, .005)
    return b.done()


BARG = [(.10, .20, .035), (.14, .26, .05), (.075, .155, .03), (.20, .30, .07), (.12, .23, .04)]


def ishkom():
    """Uzum ishkomi: temir ravoq, ustida tok barglari va uzum boshlari. Eni 3.4, devordan 2.3 metr."""
    b = Buyum(False, 1)
    M, rng = (.17, .30, .26), np.random.default_rng(11)
    for x in (-1.6, 1.6):
        b.cyl(.028, .028, (x, 0, 2.25), (x, 2.45, 2.25), M, .3, 8, False)
        b.tube([(x, 2.45, 2.25), (x, 2.62, 1.9), (x, 2.75, 1.3), (x, 2.78, .6), (x, 2.75, 0)], .022, M, .3, 6)
        gajak(b, x + (.16 if x < 0 else -.16), 2.32, 2.25, .13, M, 1 if x < 0 else -1, .010, .3)
    for z, y in ((2.25, 2.45), (1.9, 2.62), (1.3, 2.75), (.6, 2.78), (.05, 2.75)):
        b.cyl(.014, .014, (-1.6, y, z), (1.6, y, z), M, .3, 5, False)
    for x in (-.8, 0, .8):
        b.tube([(x, 2.45, 2.25), (x, 2.62, 1.9), (x, 2.75, 1.3), (x, 2.78, .6), (x, 2.75, 0)], .010, M, .3, 5)
    P = (.13, .085, .055)  # zanglar
    b.tube([(-1.45, 0, 2.10), (-1.50, .7, 2.16), (-1.40, 1.4, 2.12), (-1.47, 2.1, 2.16), (-1.2, 2.62, 1.95), (-.4, 2.80, 1.4), (.6, 2.82, 1.1), (1.3, 2.81, .9)], .034, P, 0, 7)
    b.tube([(-1.2, 2.62, 1.95), (-.9, 2.78, 1.1), (-.1, 2.82, .5), (.9, 2.80, .3)], .020, P, 0, 6)
    b.tube([(-.4, 2.80, 1.4), (.2, 2.66, 1.9), (1.1, 2.58, 2.0)], .016, P, 0, 6)

    def ust(z):
        return float(np.interp(z, [0, .6, 1.3, 1.9, 2.25, 2.5], [2.75, 2.78, 2.75, 2.62, 2.45, 2.2]))

    def barg(x, y, z, r, a, e, q):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, "Y") @ Matrix.Rotation(e, 4, "X") @ Matrix.Rotation(q, 4, "Z")
        bm = bmesh.new()
        o = bm.verts.new((0, .02 * r / .1, 0))
        R = [bm.verts.new((r * u, -.012, r * v)) for u, v in ((.45, -.66), (.98, .05), (.42, .34), (0, 1.0), (-.42, .34), (-.98, .05), (-.45, -.66))]
        for i in range(7):
            bm.faces.new((o, R[(i + 1) % 7], R[i]))
        o2 = len(b.V)
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        bm.verts.index_update()
        b.V += [v.co.copy() for v in bm.verts]
        c = BARG[int(rng.integers(5))]
        for f in bm.faces:
            b.F.append([o2 + v.index for v in f.verts])
            b.C.append((*c, .12))
        bm.free()
    for _ in range(560):
        x, z = rng.uniform(-1.75, 1.75), rng.uniform(.02, 2.35)
        if math.sin(x * 2.1 + z * 1.3) + rng.uniform(-1, 1) < -1.15:
            continue
        barg(x, ust(z) + rng.uniform(-.03, .13), z, rng.uniform(.10, .17), rng.uniform(0, 6.28), rng.uniform(-.45, .45), rng.uniform(-.45, .45))
    for _ in range(120):  # chetidan osilgan barglar
        barg(rng.uniform(-1.75, 1.75), rng.uniform(2.05, 2.5), 2.28 + rng.uniform(-.05, .1), rng.uniform(.08, .13), rng.uniform(-.7, .7), rng.uniform(.9, 1.5), rng.uniform(-.4, .4))
    for i in range(9):  # uzum boshlari
        x, z = -1.3 + i * .32, float(rng.uniform(.5, 2.0))
        y, c = ust(z) - .03, ((.055, .02, .06), (.33, .38, .09))[i % 2]
        b.lathe([(.001, -.24), (.022, -.22), (.05, -.13), (.062, -.05), (.04, .0), (.001, .01)], Matrix.Translation((x, y, z)) @ Matrix.Rotation(-1.5708, 4, "X"), c, .4, 7)
    return b.done()


def sori():
    """So'ri: panjarali yog'och tapchan, ko'rpacha, yostiq va xontaxta."""
    b = Buyum(False, 1)
    A, Q = (.36, .19, .085), (.46, .26, .12)
    for x in (-1.05, 1.05):
        for z in (-.95, .95):
            b.lathe([(.001, 0), (.055, 0), (.04, .08), (.06, .22), (.06, .50), (.035, .56), (.05, .66), (.035, .78), (.055, .90), (.06, .95), (.001, 1.0)], Matrix.Translation((x, 0, z)) @ Matrix.Rotation(-1.5708, 4, "X"), Q, .2, 8)
    b.box(2.2, .10, 2.0, 0, .38, -1.0, A, .1, .012)
    for w, d, x, z in ((2.1, .05, 0, -.95), (.05, 1.9, -1.05, 0), (.05, 1.9, 1.05, 0)):
        b.box(w, .06, d, x, .84, z - d / 2, Q, .2, .012)
        n = 10
        for i in range(n):
            t = -.5 + (i + .5) / n
            b.lathe([(.013, 0), (.024, .10), (.013, .18), (.024, .27), (.013, .36)], Matrix.Translation((x + t * (w if w > d else 0), .48, z + t * (d if d > w else 0))) @ Matrix.Rotation(-1.5708, 4, "X"), Q, .2, 5)
    K = ((.42, .035, .05), (.05, .10, .30), (.45, .22, .04))
    for i, (w, d, x, z) in enumerate(((1.95, .60, 0, -.62), (.60, 1.25, -.70, .30), (.60, 1.25, .70, .30))):
        b.box(w, .08, d, x, .48, z - d / 2, K[i], .05, .03)
        for q in (-.3, 0, .3):
            b.box(.05 if w > d else w * .98, .084, d * .98 if w > d else .05, x + (q * w if w > d else 0), .48, z + (0 if w > d else q * d) - (d * .49 if w > d else .025), (.62, .45, .16), .05, .02)
    for x in (-.72, .72):
        b.box(.50, .16, .26, x, .56, -.92, ((.50, .06, .10), (.08, .22, .30))[x > 0], .05, .06)
    b.box(.72, .04, .72, 0, .74, -.14, Q, .35, .012)
    for x in (-.30, .30):
        for z in (-.08, .52):
            b.box(.05, .20, .05, x, .55, z - .025, A, .1)
    CH = (.80, .81, .80)
    b.lathe([(.001, 0), (.045, 0), (.085, .05), (.085, .09), (.05, .13), (.025, .145), (.001, .16)], Matrix.Translation((.05, .78, .20)) @ Matrix.Rotation(-1.5708, 4, "X"), (.05, .13, .42), .7, 12)
    b.tube([(.13, .83, .20), (.18, .85, .20), (.20, .90, .20)], .012, (.05, .13, .42), .7, 6)
    for x, z in ((-.20, .05), (-.18, .36), (.24, .02)):
        b.lathe([(.001, 0), (.022, 0), (.045, .045), (.041, .045), (.02, .008), (.001, .008)], Matrix.Translation((x, .78, z)) @ Matrix.Rotation(-1.5708, 4, "X"), CH, .7, 10)
    b.lathe([(.001, 0), (.10, 0), (.15, .02), (.001, .045)], Matrix.Translation((-.02, .78, .42)) @ Matrix.Rotation(-1.5708, 4, "X"), (.60, .36, .13), .1, 12)
    return b.done()


# ---------------------------------------------------------------- devor eskirishi
def rasm(name):
    p = f"{RAW}/{name}_diff.jpg"
    if not os.path.exists(p):
        q = urllib.request.Request(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_diff_1k.jpg", headers={"User-Agent": "texture-fetcher/1.0"})
        open(p, "wb").write(urllib.request.urlopen(q, timeout=60).read())
    return np.asarray(Image.open(p).convert("RGB")).astype(float) / 255


def eski():
    a, d = rasm("peeling_painted_wall"), rasm("red_plaster_weathered")
    # qizil bo'yoq bor joy — butun, yo'q joy — ko'chgan
    red = (a[..., 0] - a[..., 1]) / a.max(2)
    m = np.clip((red - np.median(red) * .50) / (np.median(red) * .34), 0, 1)
    lum = a.mean(2)
    m = m * np.clip((lum / gaussian_filter(lum, 30, mode="wrap") - .62) / .22, 0, 1)
    g = np.clip(.5 + (lum - gaussian_filter(lum, 24, mode="wrap")) * 2.4, 0, 1)
    s = d.mean(2)
    s = gaussian_filter(s, (9, 1.2), mode="wrap") - gaussian_filter(s, 70, mode="wrap")
    s = np.clip(.5 + s / s.std() * .19, 0, 1)
    Image.fromarray((np.dstack([m, g, s]) * 255).round().astype("uint8")).save(f"{OUT}/sirt/eski.webp", quality=80, method=6)


if __name__ == "__main__":
    eski()
    J, B = {}, bytearray()
    for f in (kondi, likop, gaz, elektr, chiroq, panel, bak, antenna, mori, soyabon, tarnov, voronka, yogoch, temir, panelli, zamon, oyna1, oyna2, oyna3, panja1, panja2, panja3, karniz, ayvon, ustun, eshik, ishkom, sori):
        P, N, K, I = f()
        J[f.__name__] = [len(B), len(P), len(I)]
        for p in (np.c_[P * 1000, np.zeros(len(P))].round().astype("<i2"), np.c_[N * 127, np.zeros(len(N))].round().astype(np.int8), (np.clip(np.c_[np.sqrt(np.clip(K[:, :3], 0, 1)), K[:, 3]], 0, 1) * 255).round().astype(np.uint8), I.astype("<u2")):
            B += p.tobytes()
        B += b"\0" * (-len(B) % 8)
        print(f.__name__, len(P), "nuqta", len(I) // 3, "uchburchak")
    open(f"{OUT}/buyum/b.bin", "wb").write(B)
    json.dump(J, open(f"{OUT}/buyum/b.json", "w"), separators=(",", ":"))
