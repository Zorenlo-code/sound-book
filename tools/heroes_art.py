"""The seven guitarists' drawings (supplied by the owner) -> assets/carnet, and the pose boxes for app.js.
usage: python3 -I tools/heroes_art.py FOLDER   (FOLDER/<Name>/<Name>/...)"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

NAMES = {'cobain': 'Kurt_Cobain', 'angus': 'Angus_Young', 'srv': 'Stevie_Ray_Vaughan', 'edge': 'The_Edge',
         'satriani': 'Joe_Satriani', 'vanhalen': 'Eddie_Van_Halen', 'hendrix': 'Jimi_Hendrix'}
out = 'assets/carnet/'
for page, name in NAMES.items():
    d = f'{sys.argv[1]}/{name}/{name}/'
    Image.open(d + 'Fond_preset.png').convert('RGB').save(f'{out}page-{page}.webp', quality=82, method=6)
    sheet = Image.open(d + 'Planche_4_poses.png').convert('RGBA')
    sheet.save(f'{out}guitarist-{page}.webp', quality=90, method=6)
    # One box per quarter of the sheet: a pose may spill over the middle lines.
    labels, _ = ndimage.label(ndimage.binary_dilation(np.array(sheet)[:, :, 3] > 40, iterations=6))
    quarters = [None] * 4
    for i, s in enumerate(ndimage.find_objects(labels)):
        if (labels[s] == i + 1).sum() < 1500:
            continue
        y0, y1, x0, x1 = s[0].start, s[0].stop, s[1].start, s[1].stop
        q = (x0 + x1 > sheet.width) + 2 * (y0 + y1 > sheet.height)
        a = quarters[q]
        quarters[q] = (x0, y0, x1, y1) if a is None else (min(a[0], x0), min(a[1], y0), max(a[2], x1), max(a[3], y1))
    print(page, [[x0, y0, x1 - x0, y1 - y0] for x0, y0, x1, y1 in quarters])
    Image.open(d + 'Portrait_papier.png').convert('RGBA').resize((480, 570), Image.LANCZOS).save(f'{out}still-{page}.webp', quality=88, method=6)
    solo = Image.open(d + 'Portrait_papier_anime.webp')
    frames = []
    for i in range(solo.n_frames):
        solo.seek(i)
        frames.append(solo.convert('RGBA').resize((400, 475), Image.LANCZOS))
    frames[0].save(f'{out}solo-{page}.webp', save_all=True, append_images=frames[1:], duration=83, loop=0, quality=55, method=4)
