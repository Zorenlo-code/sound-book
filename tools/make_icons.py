# The top icons of the menu, drawn with the same graphite pencil as play, stop and the gear.
# Paths are in a 64-unit box; each file keeps the pixel size that gives the same stroke on screen (260 px per strip width).
import numpy as np
from PIL import Image

A = 'assets/carnet/'
rng = np.random.default_rng(11)
STRIP = 260
GRAPHITE = np.array([96, 84, 68])

def line(*pts): return np.array(pts, float)
def bezier(p0, p1, p2, p3, n=30):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return (1-t)**3*p0 + 3*(1-t)**2*t*p1 + 3*(1-t)*t**2*p2 + t**3*p3
def oval(cx, cy, rx, ry, tilt=0):
    a = np.linspace(0, 2*np.pi + .25, 60); c, s = np.cos(tilt), np.sin(tilt)
    x, y = rx*np.cos(a), ry*np.sin(a)
    return np.stack([cx + x*c - y*s, cy + x*s + y*c], 1)

def noise(shape, cell):
    h, w = shape
    small = rng.random((h//cell + 2, w//cell + 2)).astype(np.float32)
    return np.array(Image.fromarray(small).resize((w, h), Image.BILINEAR)) - .5

def draw(name, scale, strokes, fills=(), width=6.6):
    size = round(STRIP * scale); up = 1; k = size / 64
    y, x = np.mgrid[0:size, 0:size].astype(float) + .5
    x = x + noise((size, size), 9) * 1.3; y = y + noise((size, size), 9) * 1.3   # the hand wavers
    dist = np.full((size, size), 1e9)
    for path in strokes:
        p = path * k
        for (ax, ay), (bx, by) in zip(p[:-1], p[1:]):
            dx, dy = bx - ax, by - ay; L = dx*dx + dy*dy or 1
            t = np.clip(((x-ax)*dx + (y-ay)*dy) / L, 0, 1)
            dist = np.minimum(dist, np.hypot(x - ax - t*dx, y - ay - t*dy))
    edge = noise((size, size), 2) * 2.2                                          # ragged graphite edge
    alpha = np.clip(width/2 + edge - dist + .5, 0, 1)
    for cx, cy, rx, ry, tilt in fills:
        c, s = np.cos(tilt), np.sin(tilt)
        u, v = (x - cx*k)*c + (y - cy*k)*s, -(x - cx*k)*s + (y - cy*k)*c
        d = (np.hypot(u/(rx*k), v/(ry*k)) - 1) * min(rx, ry) * k
        alpha = np.maximum(alpha, np.clip(edge - d + .5, 0, 1))
    grain = np.clip(.9 + noise((size, size), 2) * .55 + noise((size, size), 5) * .25, .45, 1)
    rgb = np.clip(GRAPHITE + (noise((size, size), 2) * 36)[..., None], 0, 255)
    out = np.dstack([rgb, alpha * grain * 255]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'{A}ico-{name}.webp', lossless=True)

draw('note', .402, [line((20, 50), (20.5, 13)), line((50, 42), (50.5, 6)), line((20.5, 13), (50.5, 6)), line((20.5, 21), (50.5, 14)),
                    oval(14, 51, 7, 5.4, -.3), oval(44, 43, 7, 5.4, -.3)])
draw('carte', .44, [line((19, 18.5), (10.8, 18.2), (10.2, 40.5)), line((44, 17.8), (53.4, 18.1), (53.6, 40.4)),
                    line((10.5, 40.5), (53.6, 40.6), (60.3, 55.8), (3.7, 55.7), (10.5, 40.5)), line((19, 50), (46, 50.2)),
                    line((31.8, 31), (31.4, 8)), bezier((31.4, 8), (34, 13), (41, 13), (42, 21))], fills=[(26.5, 32.5, 6.4, 4.8, -.35)])
draw('pedales', .452, [line((5, 15), (17, 14.6)), line((29, 14.6), (60, 14)), oval(23, 14.5, 5.4, 5.4),
                       line((5, 33), (40, 32.6)), line((52, 32.5), (60, 32.3)), oval(46, 32.5, 5.4, 5.4),
                       line((5, 51), (17, 50.6)), line((29, 50.6), (60, 50)), oval(23, 50.5, 5.4, 5.4)])
draw('boucles', .406, [np.vstack([line((8, 33), (8, 26)), bezier((8, 26), (8, 19), (13, 17), (20, 17)), line((20, 17), (56, 16))]),
                       line((46, 6.5), (57, 16), (47, 26)),
                       np.vstack([line((56, 31), (55.8, 38)), bezier((55.8, 38), (55.5, 45), (51, 47), (44, 47)), line((44, 47), (8, 48))]),
                       line((18, 38), (7, 48), (17, 57.5))])
draw('accordeur', .36, [np.vstack([bezier((22.5, 6.5), (21.6, 17), (21.4, 27), (23, 33.5)), bezier((23, 33.5), (25, 40), (38.600, 40.500), (41, 33.800)),
                                   bezier((41, 33.8), (42.8, 27), (42.3, 16.800), (41.600, 6.200))]),
                        bezier((32, 39), (32.5, 45), (31.6, 51), (32.2, 57.5)), line((25, 58), (39, 57.4)),
                        bezier((12, 14), (9, 18), (8.500, 23), (11, 27)), bezier((52.5, 13), (55.500, 17), (55.800, 22), (53.3, 26))])
