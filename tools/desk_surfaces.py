"""Where things can stand on the desk view, as a picture the game reads: public/assets/ob/starter/surfaces.png.
Red = which surface (0 = nowhere): 1 desk top left arm, 2 desk top right arm, 3 desk top shelf (the raised back) left,
4 right, 5-8 wall shelves (left top, left bottom, right top, right bottom). Found from the desk picture's own colours
(the light wood of the tops), with the thin seam lines filled in. The middle of the desk and of its top shelf (the
monitor and keyboard) is left out: nothing goes there."""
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
out[up & left & ~mid] = 3; out[up & ~left & ~mid] = 4
lab2, n2 = ndimage.label(colour('#c9a283'))
shelves = sorted([i for i in range(1, n2 + 1) if (lab2 == i).sum() > 800], key=lambda i: (np.where(lab2 == i)[1].mean() > 640, np.where(lab2 == i)[0].mean()))
for k, i in enumerate(shelves): out[ndimage.binary_closing(lab2 == i, iterations=1)] = 5 + k   # lt, lb, rt, rb
Image.fromarray(np.dstack([out, np.zeros_like(out), np.zeros_like(out), np.full_like(out, 255)]), 'RGBA').save(OUT)
print({v: int((out == v).sum()) for v in range(1, 9)})
