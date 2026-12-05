# The eight home pets, drawn side-on in the style of the farm-animal reference the player recorded: chunky low bodies,
# short legs, flat colour with one shade below and a light belly, and a crisp black outline round the whole silhouette
# (no lines inside it). Each animal is built from simple shapes for every pose, then outlined, so the poses stay
# consistent. Facing right; cells 24x18, feet on row 15.
# Writes public/assets/ob/pets/<pet>_home.png, a strip of cells:
#   0-1 stand (1 = blink)   2-5 move (walk / hop / waddle / scurry)   6 lie down awake   7-8 asleep (breathing)
#   9-10 stretch            11-12 yawn              13-14 eating / drinking (head down at a bowl, 14 = a little bob)
# python3 tools/pet_home.py [contact_sheet.png]
import sys
from PIL import Image
W, H, G = 24, 18, 15                       # cell, ground row (feet)
OUT = 'public/assets/ob/pets/'
INK = (0, 0, 0)
def hx(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))

class Cel:
  def __init__(s): s.p = {}
  def put(s, x, y, c):
    if 0 <= x < W and 0 <= y < H: s.p[(x, y)] = c
  def rect(s, x0, y0, x1, y1, c, cut=0):
    for y in range(y0, y1 + 1):
      for x in range(x0, x1 + 1):
        if cut and min((y - y0), (y1 - y)) + min((x - x0), (x1 - x)) < cut: continue
        s.put(x, y, c)
  def ell(s, cx, cy, rx, ry, c):
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
      for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
        if ((x - cx) / (rx + .35)) ** 2 + ((y - cy) / (ry + .35)) ** 2 <= 1: s.put(x, y, c)
  def pts(s, ps, c):
    for x, y in ps: s.put(x, y, c)
  def shade_row(s, y, col, only=None):
    for (x, yy), v in list(s.p.items()):
      if yy == y and v != INK and (only is None or v == only): s.p[(x, yy)] = col
  def img(s):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for (x, y), c in s.p.items(): im.putpixel((x, y), c + (255,))
    for y in range(H):
      for x in range(W):
        if (x, y) not in s.p and any((x + dx, y + dy) in s.p and s.p[(x + dx, y + dy)] != INK for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
          im.putpixel((x, y), INK + (255,))
    return im

def eyes(c, x, y, closed):
  if closed: c.pts([(x, y + 1), (x + 1, y + 1)], INK)
  else: c.pts([(x, y), (x, y + 1)], INK)

# ------------------------------------------------------------------ four legs: cats, fox, corgi
def quad(pal, pose, k, kind):
  B, D, L, P = pal['B'], pal['D'], pal['L'], pal['P']
  c = Cel()
  short = kind == 'corgi'
  legh = 2 if short else 3
  lie = pose in ('lie', 'sleep')
  bow = pose == 'stretch' and k == 0
  tall = pose == 'stretch' and k == 1
  x0, x1 = (3, 16) if short else (4, 15)
  by = G if lie else G - legh            # body's bottom row
  top = by - 5 + (1 if lie else 0)
  if pose == 'sleep' and k == 1: top -= 1   # breathing in
  if tall: by -= 1; top -= 1
  # legs: far pair (shade) then near pair
  if not lie:
    ph = [1, 0, -1, 0][k] if pose == 'walk' else 0
    for i, (bx, fx) in enumerate([(x0 + 1, x1 - 3), (x0 + 3, x1 - 1)]):
      s = ph if i == 0 else -ph
      col = pal['legs'][i]
      for y in range(by + 1, G + 1):
        c.put(bx - s, y, col)
        if not bow: c.put(fx + s, y, col)
      if bow:                                                                       # front legs stretched out flat
        for y in range(by + 2, G + 1): c.put(fx + 1 + i, y, col)
        c.pts([(fx + 2 + i, G), (fx + 3 + i, G), (fx + 4 + i, G)], col)
  # tail
  t = pal['tail']
  if t == 'cat':
    sway = 1 if (pose == 'stand' and k == 1) or (pose == 'walk' and k in (1, 2)) else 0
    if lie: c.pts([(x0 - 1, by - 1), (x0 - 2, by - 1), (x0 - 3, by - 2), (x0 - 3, by - 3)], B)
    else: c.pts([(x0 - 1, top + 2), (x0 - 2, top + 1), (x0 - 2, top), (x0 - 2 + sway, top - 1), (x0 - 1 + sway, top - 2)], B)
  elif t == 'fox':
    if lie: c.ell(x0 - 1, by - 1, 3, 1.3, B); c.pts([(x0 - 4, by - 1), (x0 - 3, by - 1), (x0 - 4, by - 2)], L)
    else: c.ell(x0 - 2, top + 1, 2, 2.4, B); c.pts([(x0 - 3, top - 1), (x0 - 4, top), (x0 - 3, top)], L)
  elif t == 'stub':
    c.pts([(x0 - 1, top + 1), (x0 - 1, top + 2)], B)
  # body
  if bow:
    c.rect(x0, top - 1, x1 - 5, by - 1, B, 1); c.rect(x1 - 7, top + 1, x1, by + 1, B, 1)
  else:
    c.rect(x0, top, x1, by, B, 1)
  if not bow: c.shade_row(by, D, B)
  if kind in ('tuxedo', 'corgi', 'fox'):                # light chest
    c.rect(x1 - 3, top + 2 + (1 if bow else 0), x1 - 1, (G - 1) if bow else by - 1, L)
  if kind == 'orange':                                  # tabby stripes on the back
    for x in (x0 + 3, x0 + 6, x0 + 9): c.pts([(x, top), (x, top + 1)], D)
  # head
  hw = 7
  hx0 = x1 - 3
  hy = top - 4
  if bow: hy = top - 2; hx0 = x1 - 2
  if pose == 'sleep': hy = top - 1; hx0 = x1 - 2
  if pose == 'yawn' and k == 1: hy -= 1
  if pose == 'eat': hy = G - 6 - (1 if k else 0); hx0 = x1 + 1     # head down in front of its paws, at the bowl, nodding a little
  c.rect(hx0, hy, hx0 + hw - 1, hy + 5, B, 1)
  mx, my = hx0 + hw, hy + 3                              # muzzle
  c.pts([(mx, my), (mx, my + 1), (mx - 1, my + 1)], L)
  if kind in ('fox', 'corgi'): c.pts([(mx + 1, my), (mx + 1, my + 1)], L)
  for e in (hx0 + 1, hx0 + 4):                           # ears
    if pose == 'sleep' and e == hx0 + 4: continue
    if kind in ('fox', 'corgi'):
      c.pts([(e, hy - 1), (e + 1, hy - 1), (e, hy - 2), (e + 1, hy - 2), (e, hy - 3)], B); c.put(e + 1, hy - 1, P)
      if kind == 'fox': c.put(e, hy - 3, pal['S'])
    else:
      c.pts([(e, hy - 1), (e + 1, hy - 1), (e, hy - 2)], B); c.put(e + 1, hy - 1, P)
  closed = (pose == 'stand' and k == 1) or pose == 'sleep' or pose == 'yawn' or (pose == 'eat' and k == 1)
  eyes(c, hx0 + 4, hy + 1, closed)
  c.put(hx0 + 3, hy + 4, P)
  if pose == 'eat' and k == 0: c.put(mx, my + 2, pal['P'])   # a little tongue lapping
  nx = mx + (1 if kind in ('fox', 'corgi') else 0)
  c.put(nx, my, INK if kind in ('fox', 'corgi', 'tuxedo') else pal['N'])
  if pose == 'yawn':
    c.pts([(mx - 1, my + 2), (mx, my + 2)], INK)
    if k: c.pts([(mx - 1, my + 3), (mx, my + 3)], INK); c.put(mx - 1, my + 2, pal['N'])
  if lie:                                                # front paws out in front
    c.pts([(x1 + 1, G), (x1 + 2, G), (x1 + 3, G)], pal['legs'][1])
  c.anc = dict(hat=(hx0 + 3, hy - 1), neck=(hx0 - 1, hx0 + 3, hy + 5), bow=(hx0 + 5, hy - 1))
  return c

# ------------------------------------------------------------------ bunny: hops on long back feet
def bunny(pal, pose, k):
  B, D, L, P = pal['B'], pal['D'], pal['L'], pal['P']
  c = Cel()
  lie = pose in ('lie', 'sleep')
  up = {('walk', 1): 2, ('walk', 2): 4, ('walk', 3): 1}.get((pose, k), 0)
  low = pose == 'stretch' and k == 0
  x0, x1 = (6, 15) if not low else (4, 16)
  by = G - 1 - up if not lie else G
  top = by - 6 + (1 if lie else 0) + (3 if low else 0) - (1 if pose == 'sleep' and k == 1 else 0) - (1 if pose == 'stretch' and k == 1 else 0)
  c.ell((x0 + x1) / 2, (top + by) / 2, (x1 - x0) / 2, (by - top) / 2, B)
  c.shade_row(by, D, B)
  c.ell(x0 - 1, top + 2, 1.2, 1.2, L)                    # cotton tail
  if not lie:
    if (pose, k) == ('walk', 1): c.pts([(x0 + 1, by + 1), (x0, by + 2), (x0 - 1, by + 2), (x0 - 2, by + 3), (x0 - 3, by + 3)], D)   # pushing off
    elif (pose, k) == ('walk', 2): c.pts([(x0, by), (x0 - 1, by + 1), (x0 - 2, by + 1), (x0 - 3, by + 1)], D)                         # trailing behind
    else: c.rect(x0, G, x0 + 5, G, D)                                                                                             # long back foot flat
    if (pose, k) == ('walk', 2): c.pts([(x1, by), (x1 + 1, by + 1)], B)                      # front paws reaching
    else:
      for y in range(by + 1, G + 1): c.put(x1 - 2, y, B)
  if low: c.pts([(x1 + 1, G), (x1 + 2, G), (x1 + 3, G)], B)
  hx0, hy = x1 - 4, top - 3
  if pose == 'yawn' and k == 1: hy -= 1
  if pose == 'eat': hx0, hy = x1 - 2, G - 6 - (1 if k else 0)        # nose down in the bowl
  c.rect(hx0, hy, hx0 + 6, hy + 5, B, 1)
  if lie or low:                                         # ears laid back along the back
    c.rect(hx0 - 5, hy, hx0, hy + 1, B); c.rect(hx0 - 4, hy, hx0 - 1, hy, P)
  else:
    for i in range(5):
      c.put(hx0 + 1, hy - 1 - i, B); c.put(hx0 + 2, hy - 1 - i, P if 0 < i < 4 else B)
    for i in range(4): c.put(hx0 + 4, hy - 1 - i, B)
  closed = (pose == 'stand' and k == 1) or pose == 'sleep' or pose == 'yawn' or (pose == 'eat' and k == 1)
  eyes(c, hx0 + 4, hy + 1, closed)
  c.put(hx0 + 7, hy + 3, pal['N']); c.put(hx0 + 3, hy + 4, P)
  if pose == 'yawn': c.pts([(hx0 + 6, hy + 5), (hx0 + 5, hy + 5)] + ([(hx0 + 5, hy + 6), (hx0 + 6, hy + 6)] if k else []), INK)
  c.anc = dict(hat=(hx0 + 3, hy - 1), neck=(hx0 - 1, hx0 + 3, hy + 5), bow=(hx0 + 3, hy - 1))
  return c

# ------------------------------------------------------------------ hamster: a ball on tiny feet
def hamster(pal, pose, k):
  B, D, L, P = pal['B'], pal['D'], pal['L'], pal['P']
  c = Cel()
  lie = pose in ('lie', 'sleep')
  bob = 1 if pose == 'walk' and k % 2 else 0
  tall = pose == 'stretch' and k == 0
  x0, x1 = (7, 17) if pose != 'sleep' else (8, 16)
  by = G - 1 - bob if not lie else G
  top = by - 7 - (3 if tall else 0) + (1 if lie else 0) - (1 if pose == 'sleep' and k == 1 else 0) - (1 if pose == 'stretch' and k == 1 else 0)
  c.ell((x0 + x1) / 2, (top + by) / 2, (x1 - x0) / 2, (by - top) / 2, B)
  c.ell(x1 - 2, by - 2, 2.4, 1.8, L)                     # white belly and chin
  c.shade_row(by, D, B)
  c.pts([(x0 + 3, top), (x0 + 4, top - 1), (x0 + 5, top)], B); c.put(x0 + 4, top, P)
  if not lie:
    f = [(x0 + 2, x1 - 3), (x0 + 3, x1 - 2), (x0 + 2, x1 - 3), (x0 + 1, x1 - 4)][k] if pose == 'walk' else (x0 + 2, x1 - 3)
    for fx in f: c.pts([(fx, G), (fx + 1, G)], D)
    if tall: c.pts([(x1, top + 4), (x1 + 1, top + 3)], B)
  closed = (pose == 'stand' and k == 1) or pose == 'sleep' or pose == 'yawn'
  ex, ey = x1 - 3, top + 2
  if pose == 'eat':                                      # leans over the bowl, nibbling with its paws at its mouth
    c.pts([(x1 + 1, by - 2), (x1 + 1, by - 1), (x1, by)], B); ey += 1 + (1 if k else 0); closed = k == 1
  eyes(c, ex, ey, closed)
  c.put(x1, top + 4 + (ey - top - 2), pal['N']); c.put(ex - 1, ey + 3, P)
  if pose == 'yawn': c.pts([(x1 - 1, top + 6)] + ([(x1, top + 6), (x1 - 1, top + 7)] if k else []), INK)
  c.anc = dict(hat=(x1 - 4, top), neck=(x1 - 7, x1 - 2, top + 5), bow=(x0 + 4, top - 1))
  return c

# ------------------------------------------------------------------ duckling: two webbed feet, waddles
def duck(pal, pose, k):
  B, D, Y, Q = pal['B'], pal['D'], pal['Y'], pal['Q']
  c = Cel()
  lie = pose in ('lie', 'sleep')
  tilt = [0, 1, 0, -1][k] if pose == 'walk' else 0
  x0, x1 = 5, 15
  by = G - 2 if not lie else G
  top = by - 5 + (1 if pose == 'sleep' and k == 0 else 0)
  c.ell((x0 + x1) / 2, (top + by) / 2 + 0.5, (x1 - x0) / 2, (by - top) / 2 + 0.5, B)
  c.pts([(x0 - 1, top + 1), (x0 - 2, top), (x0 - 1, top + 2)], B)                              # tail point
  if pose == 'stretch' and k == 0:
    c.pts([(x0 + 2 + i, top - 1 - i // 2) for i in range(5)] + [(x0 + 2 + i, top - i // 2) for i in range(5)], D)   # wing up
  else:
    c.pts([(x, y) for y in range(top + 2, top + 4) for x in range(x0 + 2, x0 + 7)], D)
  c.shade_row(by, D, B)
  if pose == 'sleep':                                    # head turned back, beak tucked into the feathers
    c.ell(x1 - 4, top - 1, 2.6, 2.2, B); c.pts([(x1 - 7, top), (x1 - 6, top)], Y)
    c.pts([(x1 - 3, top - 1), (x1 - 2, top - 1)], INK)
    c.anc = dict(hat=(x1 - 4, top - 3), neck=(x1 - 7, x1 - 3, top + 1), bow=(x1 - 5, top - 3))
  else:
    hy = top - 5 - (1 if pose == 'yawn' and k == 1 else 0) - (1 if pose == 'stretch' and k == 1 else 0)
    hx = x1 - 2 + tilt
    if pose == 'eat': hy, hx = G - 6 - (1 if k else 0), x1 + 1   # dabbling: head down, beak in the bowl
    c.ell(hx, hy + 2, 2.8, 2.8, B)
    c.pts([(hx, hy - 1), (hx - 1, hy - 2)], B)
    closed = (pose == 'stand' and k == 1) or pose == 'yawn' or (pose == 'eat' and k == 1)
    eyes(c, hx + 1, hy + 1, closed)
    if pose == 'yawn':                                   # beak opens: top half tips up, a dark gap, bottom half
      c.pts([(hx + 3, hy + 3 - k), (hx + 4, hy + 3 - k), (hx + 5, hy + 3 - k - (1 if k else 0))], Y)
      c.pts([(hx + 3, hy + 4 + k), (hx + 4, hy + 4 + k)], Q)
      c.pts([(hx + 3, hy + 4 - (1 if k else 0)), (hx + 4, hy + 4 - (1 if k else 0))] + ([(hx + 3, hy + 4), (hx + 4, hy + 4)] if k else []), INK)
      if k: c.put(hx + 3, hy + 3, pal['P'])
    else:
      c.pts([(hx + 3, hy + 3), (hx + 4, hy + 3), (hx + 5, hy + 3)], Y); c.pts([(hx + 3, hy + 4), (hx + 4, hy + 4)], Q)
    c.put(hx, hy + 4, pal['P'])
    c.anc = dict(hat=(hx, hy - 1), neck=(hx - 3, hx + 1, hy + 5), bow=(hx - 2, hy))
  if not lie:
    a, b = [(8, 11), (9, 11), (8, 11), (8, 10)][k] if pose == 'walk' else (8, 11)
    for fx, col in ((a, Q), (b, Y)):
      c.put(fx, by + 1, col); c.pts([(fx, G), (fx + 1, G)], col)
  return c

# ------------------------------------------------------------------ frog: squats and leaps
def frog(pal, pose, k):
  B, D, L = pal['B'], pal['D'], pal['L']
  c = Cel()
  leap = pose == 'walk' and k == 2
  crouch = (pose == 'walk' and k == 1) or pose in ('lie', 'sleep', 'eat')
  up = 3 if leap else 0
  rise = (1 if pose == 'stretch' and k == 1 else 0) + (1 if pose == 'sleep' and k == 1 else 0)
  x0 = 7 if not leap else 9
  by = G - up
  c.ell(x0 + 4, by - 2 + (1 if crouch else 0), 4.4, 2.4 + (0 if crouch else 0.3), B)            # round body
  hx, hy = x0 + 8, by - 4 + (1 if crouch else 0) - rise - (1 if pose == 'yawn' and k else 0)
  if pose == 'eat': hx += 1; hy += 1 - (1 if k else 0)
  c.ell(hx, hy, 3.4, 2.5, B)                                                                     # wide head
  c.ell(hx, hy - 3, 1.6, 1.4, B)                                                                 # eye bump on top
  for x in range(hx - 1, hx + 4):                                                                # pale throat
    for y in range(hy + 1, by + 1):
      if (x, y) in c.p: c.p[(x, y)] = L
  if leap or (pose == 'stretch' and k == 0):                                                     # back leg out behind
    c.pts([(x0 - 1, by - 1), (x0 - 2, by), (x0 - 3, by), (x0 - 4, by + 1), (x0 - 5, by + 1), (x0 - 6, by + 1)], D)
    c.pts([(x0, by - 1), (x0 - 1, by)], D)
  else:                                                                                          # folded thigh, long foot under it
    c.ell(x0 + 1, by - 1, 2.2, 1.7, D); c.pts([(x0 + 1, G), (x0 + 2, G), (x0 + 3, G), (x0 + 4, G)], D)
  if leap: c.pts([(hx + 2, by + 1), (hx + 3, by + 2)], B)                                       # front legs reaching down
  else: c.pts([(hx + 1, by), (hx + 1, G), (hx + 2, G)], B)
  closed = (pose == 'stand' and k == 1) or pose == 'sleep' or pose == 'yawn'
  if closed: c.pts([(hx, hy - 3), (hx + 1, hy - 3)], INK)
  else: c.pts([(hx, hy - 4), (hx + 1, hy - 4), (hx, hy - 3), (hx + 1, hy - 3)], INK)
  my = hy + 1
  if pose == 'yawn':
    c.pts([(x, my) for x in range(hx - 1, hx + 4)], INK)
    if k: c.pts([(x, my + 1) for x in range(hx - 1, hx + 4)], INK); c.pts([(hx, my + 1), (hx + 1, my + 1)], pal['P'])
  else: c.pts([(x, my) for x in range(hx, hx + 4)], D)
  if pose == 'eat' and k == 0: c.pts([(hx + 4, my), (hx + 5, my + 1), (hx + 6, my + 1)], pal['P'])   # the tongue flicks out
  c.put(hx + 1, hy - 1, pal['P'])
  c.anc = dict(hat=(hx - 2, hy - 2), neck=(hx - 4, hx, hy + 2), bow=(hx - 3, hy - 2))
  return c

PETS = {
  'orange_cat': dict(fn='quad', kind='orange', B='#f5a35c', D='#de8640', L='#fde2c4', P='#f7a8b8', N='#e98a9c', tail='cat', legs=('#de8640', '#f5a35c')),
  'tuxedo_cat': dict(fn='quad', kind='tuxedo', B='#4a4652', D='#36323d', L='#fbf7f2', P='#f7a8b8', N='#e98a9c', tail='cat', legs=('#d9d2cc', '#fbf7f2')),
  'fox':        dict(fn='quad', kind='fox', B='#ef7f52', D='#d2633a', L='#fff1e6', P='#3a2a2c', N='#e98a9c', S='#3a2a2c', tail='fox', legs=('#2a1e20', '#3a2a2c')),
  'corgi':      dict(fn='quad', kind='corgi', B='#f0a85e', D='#d68c42', L='#fff8ee', P='#f7b6c4', N='#e98a9c', tail='stub', legs=('#e8dccb', '#fff8ee')),
  'bunny':      dict(fn='bunny', B='#fbf3f2', D='#e2d3d6', L='#ffffff', P='#f7b6c4', N='#e98a9c'),
  'hamster':    dict(fn='hamster', B='#f0c58a', D='#d9a868', L='#fff5e6', P='#f7b6c4', N='#e98a9c'),
  'duckling':   dict(fn='duck', B='#fbe07a', D='#ecc24e', Y='#f39a3a', Q='#d97d26', P='#f4a6b4'),
  'frog':       dict(fn='frog', B='#a9d977', D='#84bb56', L='#e6f5c8', P='#f4a6b4'),
}
POSES = [('stand', 0), ('stand', 1), ('walk', 0), ('walk', 1), ('walk', 2), ('walk', 3), ('lie', 0), ('sleep', 0), ('sleep', 1),
         ('stretch', 0), ('stretch', 1), ('yawn', 0), ('yawn', 1), ('eat', 0), ('eat', 1)]
LABELS = ['站着', '眨眼', '移动①', '移动②', '移动③', '移动④', '趴着', '睡觉', '呼吸', '伸懒腰①', '伸懒腰②', '打哈欠①', '打哈欠②', '低头吃①', '低头吃②']

# ------------------------------------------------------------------ things a pet can wear (from blind packs), in the
# colours of their pack pictures. Each returns {(x, y): colour} around an anchor; pixels the animal already has in ink
# (eyes, mouth) are left alone, so a hat never covers an eye.
# a head thing (hat OR bow) and the scarf can be worn together, so every mix gets its own sheets; the file suffix lists
# them head-thing first: bunny_home_pet_bow_tiny_scarf.png
# flower_crown and little_crown are unlocked by the pet's affection (tiers 3 and 5), not found in packs
HEADS = ['pet_hat', 'pet_bow', 'flower_crown', 'little_crown']
WEAR = HEADS + ['tiny_scarf']
SETS = [('tiny_scarf',)] + [(h,) for h in HEADS] + [(h, 'tiny_scarf') for h in HEADS]
HAT = dict(B=hx('#8cc0ec'), D=hx('#5b7d9a'), T=hx('#e8eef5'))
SCARF = dict(B=hx('#ec6f84'), D=hx('#c15b6c'), F=hx('#f5d08a'))
BOW = dict(B=hx('#ff5d8f'), D=hx('#c2185b'), H=hx('#ffc6da'))   # a strong pink so it shows on every coat
def hat_px(cx, y, wide=3):
  p = {}
  for x in range(cx - wide, cx + wide + 1): p[(x, y)] = HAT['D']                       # brim
  for yy in (y - 1, y - 2):
    for x in range(cx - wide + 1, cx + wide): p[(x, yy)] = HAT['B']                   # crown
  for x in range(cx - wide + 2, cx + wide - 1): p[(x, y - 3)] = HAT['T']               # light top
  return p
def scarf_px(x0, x1, y, tail_x, tail=2):
  p = {}
  for x in range(x0, x1 + 1): p[(x, y)] = SCARF['B']; p[(x, y + 1)] = SCARF['D']
  for i in range(tail): p[(tail_x, y + 2 + i)] = SCARF['D']
  p[(tail_x, y + 2 + tail)] = SCARF['F']                                                  # little tassel
  return p
def bow_px(bx, by):
  # two loops (2 wide, 3 tall) either side of a dark knot, a light glint on each loop, and two short ribbon ends
  p = {}
  for lx in (bx - 3, bx - 2, bx + 2, bx + 3):
    for dy in (-1, 0, 1): p[(lx, by + dy)] = BOW['B']
  p[(bx - 3, by - 1)] = BOW['H']; p[(bx + 2, by - 1)] = BOW['H']
  p[(bx - 3, by + 1)] = BOW['D']; p[(bx + 3, by + 1)] = BOW['D']
  p[(bx - 1, by)] = BOW['D']; p[(bx + 1, by)] = BOW['D']; p[(bx, by)] = BOW['D']; p[(bx, by - 1)] = BOW['D']
  p[(bx - 1, by + 2)] = BOW['D']; p[(bx + 1, by + 2)] = BOW['D']
  return p
FLOWER = [hx('#ff8fb1'), hx('#ffd54a'), hx('#ffffff'), hx('#c58cff')]
def flower_px(cx, y, wide=3):
  # a ring of little flowers along the top of the head, a leaf between each
  p = {}
  for i, x in enumerate(range(cx - wide, cx + wide + 1)):
    if i % 2 == 0: p[(x, y)] = FLOWER[(i // 2) % 4]; p[(x, y - 1)] = FLOWER[(i // 2) % 4]
    else: p[(x, y)] = hx('#5fae5a')
  return p
GOLD = dict(B=hx('#ffcf3f'), D=hx('#c98a12'), R=hx('#e5394f'))
def crown_px(cx, y, wide=2):
  # a small gold crown: a band, three points and a red stone in the middle
  p = {}
  for x in range(cx - wide, cx + wide + 1): p[(x, y)] = GOLD['D']; p[(x, y - 1)] = GOLD['B']
  for x in (cx - wide, cx, cx + wide): p[(x, y - 2)] = GOLD['B']
  p[(cx, y - 1)] = GOLD['R']
  return p
def wear_px(wear, anc):
  if wear == 'pet_hat': return hat_px(*anc['hat'])
  if wear == 'flower_crown': cx, y = anc['hat']; return flower_px(cx, y)
  if wear == 'little_crown': cx, y = anc['hat']; return crown_px(cx, y)
  if wear == 'tiny_scarf': x0, x1, y = anc['neck']; return scarf_px(x0, x1, y, x0)
  return bow_px(*anc['bow'])

def cel(pet, pose, k, wears=()):
  d = PETS[pet]
  pal = {key: (hx(v) if isinstance(v, str) and v.startswith('#') else tuple(hx(x) for x in v) if key == 'legs' else v) for key, v in d.items()}
  c = quad(pal, pose, k, d['kind']) if d['fn'] == 'quad' else {'bunny': bunny, 'hamster': hamster, 'duck': duck, 'frog': frog}[d['fn']](pal, pose, k)
  for wear in wears:
    for (x, y), col in wear_px(wear, c.anc).items():
      if c.p.get((x, y)) != INK: c.put(x, y, col)
  return c

# the front-facing desk pet (ob/pets/<pet>.png, two 16x20 frames, all eight share one body shape): same things, drawn on
# top with an outline where they stick out past the animal
def front_px(wear):
  if wear == 'pet_hat': h = hat_px(7, 5, 3); return h | {(x + 1, y): c for (x, y), c in h.items()}   # one pixel wider, centred on the 16-wide head
  if wear == 'tiny_scarf': px = scarf_px(2, 13, 12, 11); px.update({(10, y): c for (x, y), c in px.items() if x == 11 and y > 13}); return px
  if wear == 'flower_crown': return flower_px(7, 5, 4) | {(x + 1, y): c for (x, y), c in flower_px(7, 5, 4).items() if x == 11}
  if wear == 'little_crown': return crown_px(7, 5, 3) | {(x + 1, y): c for (x, y), c in crown_px(7, 5, 3).items() if x >= 7}
  return bow_px(11, 4)
def front(pet, wears):
  im = Image.open(OUT + pet + '.png').convert('RGBA'); base = im.copy()
  for f in range(im.width // 16):
    for wear in wears:
      new = set()
      for (x, y), col in front_px(wear).items():
        X = f * 16 + x
        if 0 <= x < 16 and 0 <= y < 20:
          if wear == 'tiny_scarf' and base.getpixel((X, y))[3] == 0 and y <= 13: continue   # the scarf stays on the body
          im.putpixel((X, y), col + (255,)); new.add((X, y))
      for (X, y) in new:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
          q = (X + dx, y + dy)
          if q not in new and f * 16 <= q[0] < f * 16 + 16 and 0 <= q[1] < 20 and im.getpixel(q)[3] == 0: im.putpixel(q, INK + (255,))
  im.save(OUT + pet + '_' + '_'.join(wears) + '.png')

def build(pet):
  for wears in [()] + SETS:
    sheet = Image.new('RGBA', (W * len(POSES), H), (0, 0, 0, 0))
    for i, (p, k) in enumerate(POSES): sheet.paste(cel(pet, p, k, wears).img(), (W * i, 0))
    sheet.save(OUT + pet + '_home' + ('_' + '_'.join(wears) if wears else '') + '.png')
    if wears: front(pet, wears)

if __name__ == '__main__':
  for p in PETS: build(p)
  if len(sys.argv) > 1:   # contact sheet for review
    from PIL import ImageDraw, ImageFont
    names = {'orange_cat': '橘猫', 'tuxedo_cat': '奶牛猫', 'fox': '狐狸', 'corgi': '柯基', 'bunny': '兔子', 'hamster': '仓鼠', 'duckling': '小鸭', 'frog': '青蛙'}
    Z = 5; cw = W * Z + 10; ch = H * Z + 12
    f = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 16)
    S = Image.new('RGBA', (80 + cw * len(POSES), 34 + ch * len(PETS)), (255, 255, 255, 255)); d = ImageDraw.Draw(S)
    for j, l in enumerate(LABELS): d.text((80 + j * cw + 6, 8), l, fill='#333', font=f)
    for i, p in enumerate(PETS):
      d.text((10, 34 + i * ch + 36), names[p], fill='#333', font=f)
      sh = Image.open(OUT + p + '_home.png')
      for j in range(len(POSES)):
        S.alpha_composite(sh.crop((j * W, 0, j * W + W, H)).resize((W * Z, H * Z), Image.NEAREST), (80 + j * cw + 5, 34 + i * ch + 4))
      d.line((80, 34 + i * ch + 4 + (G + 1) * Z, S.width, 34 + i * ch + 4 + (G + 1) * Z), fill='#e3dcd3')
    S.save(sys.argv[1])
