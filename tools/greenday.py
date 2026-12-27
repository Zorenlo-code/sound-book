"""Green Day drawings (supplied by the owner): page backdrop, pose sheet, front-page card still and solo.
usage: python3 tools/greenday.py card.png poses.png page.png"""
import math, sys
from PIL import Image

card_path, poses_path, page_path = sys.argv[1:4]
out = 'assets/carnet/'
Image.open(page_path).convert('RGB').save(out + 'page-greenday.webp', quality=82, method=6)
poses = Image.open(poses_path).convert('RGBA')
poses.save(out + 'guitarist-greenday.webp', quality=90, method=6)
card = Image.open(card_path).convert('RGBA').resize((480, 570), Image.LANCZOS)
BOXES = [(151, 3, 415, 617), (739, 25, 426, 594), (83, 643, 477, 595), (724, 700, 469, 537)]
K, FOOT = 372 / 617, 500
figures = [poses.crop((x, y, x + w, y + h)).resize((round(w * K), round(h * K)), Image.LANCZOS) for x, y, w, h in BOXES]

def frame(pose, dy=0, angle=0):
    f = figures[pose]
    if angle:
        f = f.rotate(angle, Image.BICUBIC, center=(f.width / 2, f.height))
    img = card.copy()
    img.alpha_composite(f, ((480 - f.width) // 2, FOOT - f.height + dy))
    return img

frame(0).save(out + 'still-greenday.webp', quality=88, method=6)
ORDER = [1, 1, 3, 1, 2, 3, 1, 3, 2, 0, 3, 2]   # six frames each, about six seconds
solo = [frame(pose, round(-4 * math.sin(math.pi * i / 6)), 1.1 * math.sin(2 * math.pi * i / 6)) for pose in ORDER for i in range(6)]
solo[0].save(out + 'solo-greenday.webp', save_all=True, append_images=solo[1:], duration=83, loop=0, quality=72, method=4)
