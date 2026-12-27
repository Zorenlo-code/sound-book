# A guitarist's drawings (the owner's kit) turned into the files the notebook uses.
# usage: python3 -I tools/kit_art.py <folder of the unpacked kit> <page id>
import sys, pathlib, cv2, numpy as np
from PIL import Image

kit, name_id, out = pathlib.Path(sys.argv[1]), sys.argv[2], pathlib.Path('assets/carnet')
POSES = sorted(p.name for p in (kit / 'Poses_PNG').glob('0*.png'))
load = lambda name: Image.open(kit / name).convert('RGBA')

sheet = Image.new('RGBA', (1672, 941), (251, 236, 222, 255))
sheet.alpha_composite(load('Fond_preset.png'))
sheet.convert('RGB').save(out / f'page-{name_id}.webp', quality=90, method=6)

poses = load('Planche_4_poses.png')
poses.save(out / f'guitarist-{name_id}.webp', quality=90, method=6)
# the box of each pose, in its quarter of the sheet
alpha = (np.asarray(poses)[..., 3] > 24).astype(np.uint8)
boxes = []
for row in range(2):
    for col in range(2):
        x, y = col * 627, row * 627
        n, _, stats, _ = cv2.connectedComponentsWithStats(alpha[y:y + 627, x:x + 627])
        big = stats[1:][stats[1:, 4] > 200]
        x0, y0 = big[:, 0].min(), big[:, 1].min()
        x1, y1 = (big[:, 0] + big[:, 2]).max(), (big[:, 1] + big[:, 3]).max()
        boxes.append([int(x + x0), int(y + y0), int(x1 - x0), int(y1 - y0)])
print('frames', boxes)

paper = load('Papier_dechire.png')
def portrait(name, size):
    card = paper.copy()
    # the same height on the paper as the other guitarists, feet on the same line (y = 0.865)
    pose = load(f'Poses_PNG/{name}')
    k = 0.75
    small = pose.resize((round(640 * k), round(760 * k)), Image.LANCZOS)
    card.alpha_composite(small, (round(320 - 320 * k), round(760 * 0.865 - 732 * k)))
    return card.resize(size, Image.LANCZOS)
portrait(POSES[0], (480, 570)).save(out / f'still-{name_id}.webp', quality=88, method=6)
moving = [portrait(n, (400, 475)) for n in POSES]
moving[0].save(out / f'solo-{name_id}.webp', save_all=True, append_images=moving[1:], duration=249, loop=0, quality=86, method=6)

friend = load(next(p.name for p in kit.glob('Element_fixe_*.png')))
friend = friend.crop(friend.getchannel('A').getbbox())
friend.thumbnail((402, 451), Image.LANCZOS)
friend.save(out / f'popup-doodle-{name_id}.webp', quality=88, method=6)
