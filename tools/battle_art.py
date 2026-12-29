# Cuts the battle's art out of the user's kit into assets/battle. Usage: python3 battle_art.py <uploads dir> <kit dir>
import sys, pathlib
from PIL import Image
U, K = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'battle'
OUT.mkdir(exist_ok=True)
def load(p): return Image.open(p).convert('RGBA')
def box(im): return im.getchannel('A').point(lambda a: 255 if a > 30 else 0).getbbox()
def save(im, name, height=None, width=None):
    r = height / im.height if height else width / im.width if width else 1
    if r != 1: im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    im.save(OUT / f'{name}.webp', quality=88, method=6)
truss = load(next(U.glob('*b3a5ec3f-image.png')))
truss = truss.crop(box(truss))
truss = truss.resize((1200, round(truss.height * 1200 / truss.width)), Image.LANCZOS)
# Longer legs, so that the rig stands on the lower page: one stretch of lattice (two diagonals' repeat) added twice.
tall = Image.new('RGBA', (1200, truss.height + 2 * 77))
tall.paste(truss.crop((0, 0, 1200, 377)), (0, 0))
for i in range(2): tall.paste(truss.crop((0, 300, 1200, 377)), (0, 377 + i * 77))
tall.paste(truss.crop((0, 377, 1200, truss.height)), (0, 377 + 2 * 77))
save(tall, 'truss')
for name, file in (('amp-left', '7420e960-image.png'), ('amp-right', 'fb283361-image.png')):
    sheet = load(next(U.glob('*' + file)))
    frames = [sheet.crop((i * 724, 0, (i + 1) * 724, 724)) for i in range(3)]
    boxes = [box(f) for f in frames]
    # One frame for all three, so that only the shaking moves.
    shared = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    for i, f in enumerate(frames): save(f.crop(shared), f'{name}-{i}', height=235)
crowd = load(next(U.glob('*f42b82d6-image.png')))
rows = [crowd.crop((0, a, 2172, b)) for a, b in ((0, 182), (182, 362), (362, 545), (545, 724))]
left, right = min(box(r)[0] for r in rows), max(box(r)[2] for r in rows)
scale = 1260 / (right - left)
for i, r in enumerate(rows):
    cut = r.crop((left, box(r)[1], right, box(r)[3]))
    save(cut, f'crowd-{i}', height=round(cut.height * scale))
for pose, name in (('01_repos', 'me-rest'), ('02_jeu', 'me-play'), ('03_solo', 'me-solo'), ('04_jeu_intense', 'me-hard')):
    save(load(K / 'Corps_PNG' / f'{pose}.png'), name)
save(load(K / 'Cadre_tete.png'), 'me-frame', width=356)
save(load(K / 'Scotch_base.png'), 'me-tape')
