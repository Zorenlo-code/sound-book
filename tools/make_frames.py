# Cuts the torn border (and corner tapes) out of the front-page sheets: everything inside the tear is made
# transparent, so the result can be laid over the page and whatever scrolls passes underneath it.
import cv2
import numpy as np

def edge_depth(lum, band, limit):
    """For each column of a top-side view: how far in the torn edge and its shadow reach."""
    dark = lum[:band] < limit
    depth = np.where(dark.any(0), band - 1 - np.argmax(dark[::-1], axis=0), 0).astype(np.float32)
    k = 23  # wide enough to skip a grid line or a crease
    padded = np.pad(depth, k // 2, mode='edge')
    return np.maximum(np.median(np.lib.stride_tricks.sliding_window_view(padded, k), axis=1), 9)

WIDE, TALL = (68, 68, 62, 62), (62, 62, 68, 68)  # how far in to look for the tear: top, bottom, left, right
PAGES = [('page-home', WIDE), ('page-home-tall', TALL)] + [
    (f'page-{n}', WIDE) for n in ('angus brick clapton cobain door edge god greenday hendrix henson kravitz may nuno '
                                  'money offspring santana satriani srv vanhalen').split()]
for src, bands in PAGES:
    out = src + '-frame'
    img = cv2.imread(f'assets/carnet/{src}.webp')
    h, w = img.shape[:2]
    lum = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (3, 3), 0)
    top, bottom, left, right = bands
    alpha = np.zeros((h, w), np.uint8)
    rows, cols = np.mgrid[0:h, 0:w]
    alpha[rows <= edge_depth(lum, top, 222)[None, :] + 1] = 255
    alpha[(h - 1 - rows) <= edge_depth(lum[::-1], bottom, 222)[None, :] + 1] = 255
    alpha[cols <= edge_depth(lum.T, left, 222)[:, None] + 1] = 255
    alpha[(w - 1 - cols) <= edge_depth(lum[:, ::-1].T, right, 222)[:, None] + 1] = 255
    # the four strips of tape: the only yellow things on the sheet
    b, g, r = cv2.split(img.astype(np.int16))
    tape = ((r - b > 38) & (lum < 240)).astype(np.uint8) * 255
    tape = cv2.morphologyEx(tape, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    tape = cv2.morphologyEx(tape, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    corners = np.zeros((h, w), np.uint8)
    for y in (slice(0, 140), slice(h - 140, h)):
        for x in (slice(0, 160), slice(w - 160, w)):
            corners[y, x] = 255
    alpha = cv2.max(alpha, cv2.bitwise_and(tape, corners))
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    cv2.imwrite(f'assets/carnet/{out}.webp', np.dstack([img, alpha]), [cv2.IMWRITE_WEBP_QUALITY, 92])
    # a preview over magenta, to see by eye what stays opaque
    a = alpha[..., None] / 255.0
    cv2.imwrite(f'/tmp/pc3/{out}.png', (img * a + np.array((255, 0, 255)) * (1 - a)).astype(np.uint8))
