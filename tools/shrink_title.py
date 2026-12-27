# A long name is partly hidden behind the amp panel: make the handwriting smaller on its own paper,
# keeping its right end where it was.  usage: python3 -I tools/shrink_title.py <page.webp> x0 y0 x1 y1 new_left
import sys, cv2, numpy as np
path = sys.argv[1]
OUTLINE = [(1255, 88), (1380, 64), (1575, 46), (1610, 56), (1614, 125), (1310, 184), (1262, 172)]  # Nuno Bettencourt
x0, y0, x1, y1, left = map(int, sys.argv[2:])
page = cv2.imread(path)
roi = page[y0:y1, x0:x1]
grey = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY).astype(np.int16)
paper = cv2.cvtColor(cv2.morphologyEx(roi, cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8)), cv2.COLOR_BGR2GRAY).astype(np.int16)
mask = cv2.dilate(((paper - grey) > 14).astype(np.uint8), np.ones((3, 3), np.uint8))
# only inside the slanted outline of the writing: the torn edge and the tape stay as they are
area = np.zeros_like(mask)
cv2.fillPoly(area, [np.array(OUTLINE, np.int32) - (x0, y0)], 1)
mask &= area
clean = cv2.inpaint(roi, mask, 5, cv2.INPAINT_TELEA)
ink = np.where(mask[..., None] > 0, np.clip(roi.astype(np.float32) / np.maximum(clean.astype(np.float32), 1), 0, 1), 1).astype(np.float32)
ys, xs = np.nonzero(mask)
bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
k = (x0 + bx1 - left) / (bx1 - bx0)
small = cv2.resize(ink[by0:by1, bx0:bx1], None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
h, w = small.shape[:2]
top, start = (by0 + by1 - h) // 2, bx1 - w
out = clean.astype(np.float32)
out[top:top + h, start:start + w] *= small
page[y0:y1, x0:x1] = np.clip(out, 0, 255).astype(np.uint8)
cv2.imwrite(path, page, [cv2.IMWRITE_WEBP_QUALITY, 90])
print('scale', round(float(k), 3))
