# Extra poses for the eight onboarding pets, in the same 16x20 pixel style as public/assets/ob/pets/<pet>.png
# (front idle, 2 frames). Each animal is drawn as itself: cats and the fox walk on four slender legs, the corgi on four
# short ones, the bunny hops on its big back feet, the hamster scurries on tiny feet, the duckling waddles on two
# webbed feet, and the frog hops from a squat.
# Writes public/assets/ob/pets/<pet>_poses.png: a strip of 16x20 cells:
#   0-3 move (side view, facing right)   4-5 asleep (breathing)   6-7 stretch   8-9 yawn (front)
import copy
from PIL import Image
OUT = 'public/assets/ob/pets/'
O, EYE, PINK, NOSE, EAR = '#4a3c40', '#3a2e33', '#f4a6b4', '#e98a9c', '#f7b6c4'
PETS = {   # base, shade, light (belly/muzzle/socks), kind
  'orange_cat': ('#f5a35c', '#e08a43', '#f5a35c', 'cat'),
  'tuxedo_cat': ('#6b6673', '#57525e', '#fbf7f2', 'cat'),
  'fox':        ('#ef7f52', '#d96a40', '#fff1e6', 'fox'),
  'corgi':      ('#f0a85e', '#d98f47', '#fff8ee', 'corgi'),
  'bunny':      ('#fdf3f2', '#f2dfe0', '#ffffff', 'bunny'),
  'hamster':    ('#f2cd96', '#e2b47a', '#fff5e6', 'hamster'),
  'duckling':   ('#fbe07a', '#f0c95a', '#fbe07a', 'duck'),
  'frog':       ('#a9d977', '#8cc35e', '#e6f5c8', 'frog'),
}
H = 20
def G(rows, top=0):
  """rows of art, placed so the art's last row sits on row `top + len - 1`; padded to 16x20"""
  g = [list('.' * 16) for _ in range(H)]
  for i, r in enumerate(rows):
    for x, c in enumerate(r[:16]):
      g[top + i][x] = c
  return g
def bottom(rows): return G(rows, H - len(rows))
def shift(g, dy):
  b = [list('.' * 16) for _ in range(H)]
  for y in range(H):
    if 0 <= y + dy < H: b[y + dy] = g[y][:]
  return b
def over(g, rows, top):
  for i, r in enumerate(rows):
    for x, c in enumerate(r[:16]):
      if c != '.': g[top + i][x] = c
  return g

# ---------- four-legged walkers: body art + legs drawn per frame ----------
def leg(g, x, top, col, sole='O'):
  for r in range(top, 19):
    g[r][x] = col; g[r][x + 1] = col
    if g[r][x - 1] == '.': g[r][x - 1] = 'O'
    if x + 2 < 16 and g[r][x + 2] == '.': g[r][x + 2] = 'O'
  g[19][x] = sole; g[19][x + 1] = sole
def walk4(body, back, front, top, near='B', far='D', sock=None):
  frames = []
  for s in (1, 0, -1, 0):
    g = bottom(body + [''] * (H - len(body) - (H - top)))
    g = G(body, top - len(body))
    leg(g, back - s, top, sock or far); leg(g, front + s, top, sock or far)      # far legs first
    leg(g, back + s, top, sock or near); leg(g, front - s, top, sock or near)
    frames.append(shift(g, -1) if s == 0 else g)                                    # a little bob between steps
  return frames

CAT = [
 '...........O..O.',
 '..........OKOOKO',
 'O.........OBBBBO',
 'OBO......OBBBEBO',
 '.OBO.....OBBBBBN',
 '..OBOOOOOOBPBBBO',
 '..OBBDBBDBBBBBO.',
 '..OBBBBBBBBBBO..',
 '..OBBBBBBBBBLO..',
 '..ODBBBBBBBLLO..',
 '...ODDDDDDDDO...',
]
FOX = [
 '..........O..O..',
 '.........OKOOKO.',
 '.OOO.....OBBBBO.',
 'OLLBO....OBBEBBO',
 'OLBBBO..OBBBLLLN',
 '.OBBBBOOOBBLLLO.',
 '..OBBBBBBBBLLO..',
 '..OBBBBBBBBLLO..',
 '..OBBBBBBBBBLO..',
 '...ODDDDDDDDO...',
]
CORGI = [
 '..........O..O..',
 '.........OKOOKO.',
 '.........OKBBKO.',
 '........OBBBBBBO',
 '........OBBBBEBO',
 '.OO.....OBBBLLLN',
 'OBBOOOOOOBBPLLO.',
 'OBBBBBBBBBBBLLO.',
 '.OBBBBBBBBBBLLO.',
 '.OBBBBBBBBBBBLO.',
 '..ODDDDDDDDDLLO.',
 '...ODDDDDDDDDO..',
]

# ---------- bunny: hops on long back feet ----------
BUNNY_BODY = [
 '..........OO....',
 '.........OKBO...',
 '.........OKBOO..',
 '.........OKBOBO.',
 '.........OKBOBO.',
 '.........OBBOBO.',
 '........OBBBBBO.',
 '........OBBBBBBO',
 '........OBBBBEBO',
 '.....OOOOBBBBBBN',
 '...OOBBBBBBPBBO.',
 '..OBBBBBBBBBBO..',
 '.OLBBBBBBBBBBO..',
 '.OLBBBBBBBBBO...',
 '.OBBBBBBBBBBO...',
 '..OBBBBBBBBO....',
]
BUNNY_SIT = ['..ODDDDDDDBO....', '..OBBBBBO.OBO...', '..OOOOOOO.OOO...']          # back foot flat, front paw down
BUNNY_PUSH = ['..ODDDDDDDBO....', '.OBBBO...OBO....', 'OOOO.....OO.....']         # back feet push off behind
BUNNY_AIR = ['...ODDDDDDBO....', '..OBBBBO..OBO...', '..OOOO....OO....']
def bunny_frames():
  sit = G(BUNNY_BODY + BUNNY_SIT, 1)
  push = shift(G(BUNNY_BODY + BUNNY_PUSH, 1), -1)
  air = shift(G(BUNNY_BODY + BUNNY_AIR, 1), -3)
  return [sit, push, air, shift(sit, -1)]

# ---------- hamster: a ball on tiny scurrying feet ----------
HAM = [
 '..........OKO...',
 '......OOOOOBBOO.',
 '....OOBBBBBBBBBO',
 '...OBBBBBBBBBEBO',
 '..OBBBBBBBBBBBBN',
 '..OBBBBBBBBBPBBO',
 '.OBBBBBBBBBBBLO.',
 '.OBBBBBBBBBBLLO.',
 '.OBBBBBBBBBLLLO.',
 '.ODBBBBBBBBLLO..',
 '..ODDDDDDDDDDO..',
 '...OOOOOOOOOO...',
]
def ham_frames():
  out = []
  for k, feet in enumerate(['...OBO....OBO...', '....OBO..OBO....', '...OBO....OBO...', '..OBO......OBO..']):
    g = G(HAM + [feet], H - len(HAM) - 1 - 0)
    g[19] = list(feet.replace('B', 'D'))
    out.append(shift(g, -1) if k % 2 else g)
  return out

# ---------- duckling: two webbed feet, a wing, a little tail; waddles ----------
DUCK = [
 '..........O.....',
 '.........OOOO...',
 '........OBBBBO..',
 '........OBBBBBO.',
 '........OBBBEBO.',
 '........OBBBBBYY',
 '........OBBPBBQO',
 '..O......OBBBBO.',
 '.OBO....OBBBBBO.',
 '.OBBOOOOBBBBBBO.',
 '..OBBBBBBBBBBBO.',
 '..OBBDDDDBBBBBO.',
 '..OBBBDDDDBBBBO.',
 '...OBBBDDDBBBO..',
 '....OBBBBBBBO...',
 '.....OOOOOOO....',
]
DUCK_FEET = [
 ['.......Y..Q.....', '......YY.QQ.....'],
 ['........Y.Q.....', '........YYQQ....'],
 ['.......Q..Y.....', '......QQ.YY.....'],
 ['.......Q.Y......', '......QQYY......'],
]
def duck_frames():
  out = []
  for k, f in enumerate(DUCK_FEET):
    g = G(DUCK + f, H - len(DUCK) - 2)
    out.append(shift(g, -1) if k % 2 else g)
  return out

# ---------- frog: squats, then leaps with its long back legs out behind ----------
FROG_SIT = [
 '...........OOO..',
 '..........OBEBO.',
 '.........OBBBBBO',
 '........OBBBBBBO',
 '......OOBBBBBBBO',
 '....OOBBBBBBBPBO',
 '...OBBBBBBBOOOOO',
 '..OBBBBBBBLLLLO.',
 '.OBBDDBBBLLLLO..',
 '.OBDBBDBLLLLO...',
 '.OBDBBBDLLLO....',
 '.OBBDDDBOLO.....',
 '..OOOODDOBO.....',
 '....OOOOOOO.....',
]
FROG_LEAP = [
 '............OOO.',
 '...........OBEBO',
 '..........OBBBBO',
 '........OOBBBBBO',
 '......OOBBBBBPBO',
 '....OOBBBBBOOOOO',
 '..OOBBBBBBLLLLO.',
 '.OBBBBBBBLLLLO..',
 'ODDBBBBBLLLLOO..',
 'ODOOODDBLLLOLO..',
 'OO...OOOOOOOLO..',
 '..........OOO...',
]
def frog_frames():
  sit = G(FROG_SIT, H - len(FROG_SIT))
  crouch = copy.deepcopy(sit); crouch = shift(crouch, 1); crouch[19] = list('....OOOOOOO.....')
  leap = shift(G(FROG_LEAP, H - len(FROG_LEAP)), -3)
  return [sit, crouch, leap, shift(sit, -1)]

# ---------- asleep ----------
CURL_CAT = [   # curled round, head at the left, tail across the front
 '..O..O..........',
 '.OKOOKOOOOO.....',
 '.OBBBBBBBBBOO...',
 'OBBBBBBBBBBBBO..',
 'OBEEBBBBBBBBBBO.',
 'OBBBPBBBBBBBBBO.',
 'OBBBBBBBBBBBDDO.',
 '.OTTTTTTTTTTDDO.',
 '..OODDDDDDDDOO..',
 '....OOOOOOOOO...',
]
def curl_tail(kind):
  g = bottom(CURL_CAT)
  if kind == 'fox': g[17] = list('.OLLTTTTTTTTDDO.')      # the bushy tail, white tip by the nose
  if kind == 'corgi':                                       # no tail to wrap: big ears, paws in front
    over(g, ['..O..O..', '.OKOOKO.', '.OKBBKO.'], 9); g[17] = list('.OLLBBDDDDBBDDO.')
  return g
BUNNY_LOAF = [
 '.....OOOOOOOO...',
 '...OOBKKKKKKBO..',
 '..OBBOOOOOOOOO..',
 '.OBBBBBBBBBBBBO.',
 '.OBBEEBBBBBBBBO.',
 '.OBBBBPBBBBBBLO.',
 '.ODDBBDDDDDDDDO.',
 '..OOOOOOOOOOOO..',
]
HAM_BALL = [
 '....OKO.........',
 '...OOBOOOOO.....',
 '..OBBBBBBBBOO...',
 '.OBBBBBBBBBBBO..',
 '.OBEEBBBBBBBBO..',
 '.OBBPBBBBBBBBO..',
 '.OLLBBBBBBBDDO..',
 '..OLLDDDDDDDO...',
 '...OOOOOOOOO....',
]
DUCK_NAP = [   # sat down, head turned back and beak tucked into its feathers
 '........OOOO....',
 '.......OBBBBO...',
 '......OBEEBBBO..',
 '..O...OBYYBBBO..',
 '.OBOOOOBYQBBBO..',
 '.OBBBBBBBBBBBBO.',
 '..OBBDDDDBBBBBO.',
 '..OBBBDDDDBBBBO.',
 '..OBBBBBBBBBBO..',
 '...OOOOOOOOOO...',
]
def frog_sleep():
  g = G(FROG_SIT, H - len(FROG_SIT))
  over(g, ['..........OOOOO.', '..........OBEEBO'], H - len(FROG_SIT) - 0)   # eyelids shut: a line
  g[H - len(FROG_SIT) + 1][12] = 'E'; g[H - len(FROG_SIT) + 1][13] = 'E'
  return g
def taller(g, n=1):
  """the top of the body rises n pixels: everything above the first wide body row moves up, that row repeats"""
  b = copy.deepcopy(g)
  r0 = next(y for y in range(H) if sum(c in 'BDT' for c in g[y]) >= 7)
  for _ in range(n):
    b = [b[y + 1][:] if y < r0 else b[y][:] for y in range(H)]
  return b
def breathe(g): return taller(g, 1)
def sleep_frames(kind):
  if kind in ('cat', 'fox', 'corgi'): g = curl_tail(kind)
  elif kind == 'bunny': g = bottom(BUNNY_LOAF)
  elif kind == 'hamster': g = bottom(HAM_BALL)
  elif kind == 'duck': g = bottom(DUCK_NAP)
  else: g = frog_sleep()
  return [g, breathe(g)]

# ---------- stretch ----------
def bow(g, front=8):
  """play bow: everything from column `front` rightwards sinks two rows; the paws reach forward on the ground"""
  b = copy.deepcopy(g)
  for x in range(front, 16):
    col = [g[y][x] for y in range(H)]
    for y in range(H): b[y][x] = col[y - 2] if y >= 2 else '.'
  for x in range(front + 1, 16):
    if b[19][x] != '.' or b[18][x] != '.': b[19][x] = 'O'
  return b
def stretch_frames(kind, walk):
  if kind in ('cat', 'fox', 'corgi', 'bunny'):
    a = bow(walk[0], 8 if kind != 'bunny' else 9)
    return [a, shift(walk[0], -1)]
  if kind == 'hamster':     # sits up tall on its hind feet, then settles
    g = taller(ham_frames()[0], 3)
    return [g, taller(ham_frames()[0], 1)]
  if kind == 'duck':        # flaps its little wing up high
    g = duck_frames()[0]; up = copy.deepcopy(g); top = H - len(DUCK) - 2
    for y in range(top + 11, top + 14):
      for x in range(4, 11):
        if up[y][x] == 'D': up[y][x] = 'B'
    over(up, ['..OO....', '.ODDO...', '.ODDDO..', '..ODDDO.', '...OODDO', '.....OO.'], top + 5)
    return [up, g]
  # frog: chin up, stretching tall on its front legs
  g = G(FROG_SIT, H - len(FROG_SIT))
  return [taller(g, 2), taller(g, 1)]

# ---------- yawn, from the front sprite ----------
def yawn(pet, kind, big):
  im = Image.open(OUT + pet + '.png').convert('RGBA').crop((16, 0, 32, 20)).copy()
  px = im.load(); E = (0x3a, 0x2e, 0x33, 255); T = (0xe9, 0x8a, 0x9c, 255); Y = (0xf3, 0x9a, 0x3a, 255); Q = (0xd9, 0x7d, 0x26, 255)
  if kind == 'duck':        # the beak opens: top half up, bottom half down, a dark mouth between
    if big: pts = {(7, 11): Y, (8, 11): Y, (6, 12): E, (7, 12): T, (8, 12): T, (9, 12): E, (7, 13): Q, (8, 13): Q}
    else: pts = {(7, 11): Y, (8, 11): Y, (7, 12): E, (8, 12): E, (7, 13): Q, (8, 13): Q}
  elif kind == 'frog':      # a wide frog mouth
    w = range(4, 12) if big else range(5, 11)
    pts = {(x, 12): E for x in w}
    for x in w:
      pts[(x, 13)] = E
      if big: pts[(x, 14)] = T if 5 < x < 10 else E
  else:
    if big: pts = {(7, 12): E, (8, 12): E, (6, 13): E, (7, 13): T, (8, 13): T, (9, 13): E, (7, 14): E, (8, 14): E}
    else: pts = {(7, 12): E, (8, 12): E, (7, 13): T, (8, 13): E}
  for p, c in pts.items(): px[p] = c
  if big:
    c = Image.new('RGBA', (16, 20), (0, 0, 0, 0)); c.paste(im.crop((0, 1, 16, 20)), (0, 1)); im = c
  return im

def paint(g, pet):
  base, shade, light, kind = PETS[pet]
  col = {'O': O, 'B': base, 'D': shade, 'L': light, 'P': PINK, 'N': NOSE, 'E': EYE, 'K': EAR, 'T': base, 'Y': '#f39a3a', 'Q': '#d97d26', 'S': '#5a4048'}
  if kind == 'duck': col['N'] = '#f39a3a'
  im = Image.new('RGBA', (16, 20), (0, 0, 0, 0))
  for y, row in enumerate(g):
    for x, c in enumerate(row):
      if c in col: im.putpixel((x, y), tuple(int(col[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
  return im

def frames(pet):
  kind = PETS[pet][3]
  if kind == 'cat': walk = walk4(CAT, 4, 10, 16, sock='L' if pet == 'tuxedo_cat' else None)
  elif kind == 'fox': walk = walk4(FOX, 4, 10, 16, sock='S')
  elif kind == 'corgi': walk = walk4(CORGI, 3, 11, 17)
  elif kind == 'bunny': walk = bunny_frames()
  elif kind == 'hamster': walk = ham_frames()
  elif kind == 'duck': walk = duck_frames()
  else: walk = frog_frames()
  return walk, sleep_frames(kind), stretch_frames(kind, walk)

def build(pet):
  walk, sleep, stretch = frames(pet)
  cells = [paint(g, pet) for g in walk + sleep + stretch] + [yawn(pet, PETS[pet][3], False), yawn(pet, PETS[pet][3], True)]
  sheet = Image.new('RGBA', (16 * len(cells), 20), (0, 0, 0, 0))
  for i, c in enumerate(cells): sheet.paste(c, (16 * i, 0))
  sheet.save(OUT + pet + '_poses.png')
  return sheet

if __name__ == '__main__':
  for p in PETS: build(p)
