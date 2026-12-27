# Draws the torn cardboard labels of the front page, one colour (and one tear) per guitarist.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 560, 240
COLOURS = {  # soft enough for dark writing
    'money': (233, 196, 108), 'gilmour': (160, 190, 206), 'vai': (186, 168, 205), 'slash': (218, 146, 128),
    'greenday': (172, 204, 132), 'cobain': (196, 188, 160), 'angus': (232, 160, 150), 'srv': (222, 176, 122),
    'edge': (146, 194, 186), 'satriani': (178, 188, 224), 'vanhalen': (240, 172, 112), 'hendrix': (214, 160, 190),
    'clapton': (202, 176, 138), 'offspring': (238, 208, 130), 'kravitz': (190, 204, 180),
    'henson': (214, 212, 138), 'santana': (226, 150, 96), 'may': (206, 150, 164), 'nuno': (150, 190, 160)}

def smooth(rng, n, step):
    knots = rng.uniform(-1, 1, n // step + 3)
    return np.interp(np.arange(n) / step, np.arange(len(knots)), knots)

def outline(rng, inset):
    """A torn rectangle: long waves, small bites and fine fibres along each side."""
    pts = []
    x0, y0, x1, y1 = inset, inset, W - inset, H - inset
    for (ax, ay), (bx, by), (nx, ny) in (((x0, y0), (x1, y0), (0, 1)), ((x1, y0), (x1, y1), (-1, 0)),
                                          ((x1, y1), (x0, y1), (0, -1)), ((x0, y1), (x0, y0), (1, 0))):
        n = int(max(abs(bx - ax), abs(by - ay)) / 3)
        d = 10 * smooth(rng, n, 22) + 6 * smooth(rng, n, 7) + rng.uniform(-2.5, 2.5, n)
        t = np.arange(n) / n
        pts += list(zip(ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d))
    return pts

def mask(points):
    m = Image.new('L', (W * 3, H * 3), 0)
    ImageDraw.Draw(m).polygon([(x * 3, y * 3) for x, y in points], fill=255)
    return np.asarray(m.resize((W, H), Image.LANCZOS), np.float32) / 255

def noise(rng, scale):
    small = rng.uniform(0, 255, (H // scale + 2, W // scale + 2)).astype(np.uint8)
    return np.asarray(Image.fromarray(small).resize((W, H), Image.BICUBIC), np.float32) / 255 - 0.5

for seed, (name, colour) in enumerate(COLOURS.items()):
    rng = np.random.default_rng(100 + seed)
    outer = mask(outline(rng, 19))
    face = mask(outline(rng, 27)) * outer
    colour = np.array(colour, np.float32)
    grain = 13 * noise(rng, 1) + 10 * noise(rng, 3) + 12 * noise(rng, 14) + 13 * noise(rng, 70)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ribs = 2.6 * np.sin((xx + 3 * noise(rng, 40)) / 5.5)  # the flutes show through a little
    light = 9 - 18 * (yy / H) - 6 * (xx / W)
    top = colour + (grain + ribs + light)[..., None]
    core = np.array((232, 217, 188), np.float32) * 0.82 + colour * 0.18 + (22 * noise(rng, 2) + 12 * noise(rng, 8))[..., None]
    rgb = core * (1 - face[..., None]) + top * face[..., None]
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img, 'RGBA')
    for _ in range(260):  # specks and fibres of recycled board
        x, y = rng.uniform(20, W - 20), rng.uniform(20, H - 20)
        a, ln = rng.uniform(0, np.pi), rng.uniform(0.6, 5)
        ink = (92, 70, 46, int(rng.uniform(30, 100))) if rng.random() < 0.6 else (255, 250, 236, int(rng.uniform(50, 130)))
        d.line((x, y, x + ln * np.cos(a), y + ln * np.sin(a)), fill=ink, width=1)
    edge = Image.fromarray((face * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
    ridge = np.asarray(edge, np.float32) / 255
    rgb = np.asarray(img, np.float32) - (22 * np.clip((1 - ridge) * face, 0, 1) * 2)[..., None]
    out = np.dstack([np.clip(rgb, 0, 255), outer * 255]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'assets/carnet/tag-{name}.webp', quality=86, method=6)
