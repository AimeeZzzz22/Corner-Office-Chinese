"""Where things can stand on the desk view, as a picture the game reads: public/assets/ob/starter/surfaces.png.
Red = which surface (0 = nowhere): 1 desk top left arm, 2 desk top right arm, 3 desk top shelf (the raised back) left,
4 right, 5-8 wall shelves (left top, left bottom, right top, right bottom). Found from the desk picture's own colours
(the light wood of the tops), with the thin seam lines filled in. The middle of the desk and of its top shelf (the
monitor and keyboard) is left out of the desk top; the top shelf's corner behind the monitor is kept, and the monitor
is cut out to monitor.png so the game can draw it over whatever stands behind it."""
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = 'public/assets/ob/starter/back.png'
OUT = 'public/assets/ob/starter/surfaces.png'
MIDDLE = (560, 720)   # x range kept clear on the desk top and its top shelf

im = np.array(Image.open(SRC).convert('RGB')).astype(int)
def colour(h):
  r, g, b = int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)
  return (im[:, :, 0] == r) & (im[:, :, 1] == g) & (im[:, :, 2] == b)

out = np.zeros(im.shape[:2], np.uint8)
lab, n = ndimage.label(colour('#e2c79c'))
sizes = ndimage.sum(np.ones_like(lab), lab, range(n + 1))
big = [i for i in range(1, n + 1) if sizes[i] > 800]
upper = max(big, key=lambda i: sizes[i])                      # the long V strip along both walls is the top shelf
desk = np.isin(lab, [i for i in big if i != upper])
desk = ndimage.binary_closing(desk, iterations=3)             # fill the thin seams between the desk-top panels
up = ndimage.binary_closing(lab == upper, iterations=2)
xs = np.arange(im.shape[1])[None, :].repeat(im.shape[0], 0)
mid = (xs >= MIDDLE[0]) & (xs < MIDDLE[1])
left = xs < 640
out[desk & left & ~mid] = 1; out[desk & ~left & ~mid] = 2
# the top shelf runs on behind the monitor, which hides its front part: fill that in from the strip's own front edge
# (2:1 lines meeting in the corner), so things can stand back there and be partly hidden by the monitor
ys = np.arange(im.shape[0])[:, None].repeat(im.shape[1], 1)
front = np.where(xs < 640, 321 - 0.5 * (xs - 580), 319 + 0.5 * (xs - 696))
behind = (xs >= 584) & (xs < 697) & (ys >= 240 + np.abs(xs - 640) * 0.5) & (ys <= front)
up = up | behind
out[up & left] = 3; out[up & ~left] = 4   # the corner behind the monitor too
lab2, n2 = ndimage.label(colour('#c9a283'))
shelves = sorted([i for i in range(1, n2 + 1) if (lab2 == i).sum() > 800], key=lambda i: (np.where(lab2 == i)[1].mean() > 640, np.where(lab2 == i)[0].mean()))
for k, i in enumerate(shelves): out[ndimage.binary_closing(lab2 == i, iterations=1)] = 5 + k   # lt, lb, rt, rb
Image.fromarray(np.dstack([out, np.zeros_like(out), np.zeros_like(out), np.full_like(out, 255)]), 'RGBA').save(OUT)
print({v: int((out == v).sum()) for v in range(1, 9)})

# the monitor (body, neck, foot) on its own, drawn over things on the top shelf behind it
MON = (584, 292, 696, 388)
mon = Image.open(SRC).convert('RGBA').crop(MON)
keep = Image.new('L', mon.size, 0)
from PIL import ImageDraw
d = ImageDraw.Draw(keep)
for x0, y0, x1, y1 in [(584, 292, 696, 364), (628, 360, 652, 374), (612, 372, 668, 388)]:
  d.rectangle([x0 - MON[0], y0 - MON[1], x1 - MON[0] - 1, y1 - MON[1] - 1], fill=255)
mon.putalpha(keep); mon.save('public/assets/ob/starter/monitor.png')

# the desk without the monitor (for when a riser lifts it): the parts behind it are all 2:1 lines, so each hidden pixel
# is copied from the column just beside the monitor, slid along the slope (left half rises to the right, right half
# falls), meeting at the corner
src = Image.open(SRC).convert('RGBA'); a = np.array(src); out_a = a.copy()
L, R = MON[0] - 2, MON[2] + 1
for x in range(MON[0] - 1, MON[2] + 1):
  for y in range(MON[1] - 2, MON[3] + 2):
    if x < 640: sy, sx = int(round(y + 0.5 * (x - L))), L      # lines rise to the right: the same line is lower at L
    else: sy, sx = int(round(y + 0.5 * (R - x))), R             # lines fall to the right: the same line is lower at R
    if y >= 372 and x >= 640: sy, sx = y, L                     # plain desk top under the stand (the mouse is in the way on the right)
    if 0 <= sy < a.shape[0]: out_a[y, x] = a[sy, sx]
Image.fromarray(out_a).save('public/assets/ob/starter/back_nomon.png')
