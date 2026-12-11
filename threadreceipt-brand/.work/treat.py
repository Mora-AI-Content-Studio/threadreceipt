#!/usr/bin/env python3
"""Prints in two (or three) Mason inks. Auto-crops the paper margin, thresholds, maps to inks, adds fine grain.
usage: treat.py <src.jpg> <out.png> <dark hex> <light hex> [--mid hex] [--inset 0.02] [--crop x0,y0,x1,y1 (fractions)] [--bias 0]"""
import sys, argparse, random
from PIL import Image, ImageOps, ImageFilter
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("dark"); ap.add_argument("light")
ap.add_argument("--mid"); ap.add_argument("--inset", type=float, default=0.012)
ap.add_argument("--crop"); ap.add_argument("--bias", type=float, default=0)
ap.add_argument("--max", type=int, default=2000)
a = ap.parse_args()
hx = lambda h: np.array([int(h.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)

im = Image.open(a.src).convert("L")
w, h = im.size
if a.crop:
    x0, y0, x1, y1 = [float(v) for v in a.crop.split(",")]
    im = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
else:  # bounding box of the inked area
    arr = np.asarray(im.filter(ImageFilter.MedianFilter(5)))
    dark = arr < 110
    rows, cols = np.where(dark.mean(1) > 0.02)[0], np.where(dark.mean(0) > 0.02)[0]
    if len(rows) and len(cols):
        t, b, l, r = rows[0], rows[-1], cols[0], cols[-1]
        iw, ih = r - l, b - t
        im = im.crop((l + int(iw * a.inset), t + int(ih * a.inset), r - int(iw * a.inset), b - int(ih * a.inset)))
im.thumbnail((a.max, a.max), Image.LANCZOS)
g = np.asarray(ImageOps.autocontrast(im, cutoff=1).filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float32)

# Otsu threshold
hist = np.bincount(g.astype(np.uint8).ravel(), minlength=256).astype(np.float64)
p = hist / hist.sum(); best, thr = -1, 128
for t in range(1, 255):
    w0, w1 = p[:t].sum(), p[t:].sum()
    if w0 == 0 or w1 == 0: continue
    m0 = (np.arange(t) * p[:t]).sum() / w0; m1 = (np.arange(t, 256) * p[t:]).sum() / w1
    v = w0 * w1 * (m0 - m1) ** 2
    if v > best: best, thr = v, t
thr += a.bias
D, L = hx(a.dark), hx(a.light)
if a.mid:
    M = hx(a.mid)
    lo, hi = thr * 0.62, thr * 1.18
    out = np.where((g < lo)[..., None], D, np.where((g < hi)[..., None], M, L))
else:
    out = np.where((g < thr)[..., None], D, L)
rng = np.random.default_rng(7)
out = out + rng.normal(0, 7, out.shape[:2])[..., None]  # ink grain
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(a.out)
print(a.out, Image.open(a.out).size, "threshold", thr)
