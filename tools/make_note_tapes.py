# Six torn-off bits of masking tape for the tuner's strings.
from PIL import Image, ImageChops, ImageOps
import numpy as np
A = 'assets/carnet/'
rng = np.random.default_rng(7)
narrow = Image.open(A + 'button-tape-narrow.webp').convert('RGBA')
wide = Image.open(A + 'button-tape-wide.webp').convert('RGBA')

def piece(src, half=140, fade=60):
    # Both torn ends of a strip, joined into a short bit.
    w, h = src.size
    left, right = src.crop((0, 0, half + fade // 2, h)), src.crop((w - half - fade // 2, 0, w, h))
    out = Image.new('RGBA', (half * 2, h))
    out.paste(left, (0, 0))
    a = np.asarray(out, float); b = np.zeros_like(a); b[:, half - fade // 2:] = np.asarray(right, float)
    t = np.clip((np.arange(half * 2) - (half - fade // 2)) / fade, 0, 1)[None, :, None]
    return Image.fromarray((a * (1 - t) + b * t).round().astype(np.uint8), 'RGBA')

def finish(im, tint):
    a = np.asarray(im, float)
    h, w = a.shape[:2]
    grain = np.asarray(Image.fromarray((rng.random((h, w // 4)) * 255).astype(np.uint8)).resize((w, h)), float) / 255 - .5
    a[..., :3] = np.clip(a[..., :3] * np.array(tint) + grain[..., None] * 14, 0, 255)   # crepe fibres
    a[..., 3] *= .95                                                                     # the paper shows through a little
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')

for i, (src, flip, mirror) in enumerate([(narrow, 0, 0), (wide, 0, 1), (narrow, 1, 1), (narrow, 0, 1), (wide, 1, 0), (narrow, 1, 0)]):
    im = piece(src)
    if flip: im = ImageOps.flip(im)
    if mirror: im = ImageOps.mirror(im)
    finish(im, (.97, .94, .88)).save(f'{A}tune-tape-{i + 1}.webp', quality=92, method=6)
