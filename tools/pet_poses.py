# Extra poses for the eight onboarding pets, in the same 16x20 pixel style as public/assets/ob/pets/<pet>.png
# (front idle, 2 frames). Writes public/assets/ob/pets/<pet>_poses.png: a strip of 16x20 cells:
#   0-3 walk (side view, facing right)   4-5 sleep (curled up, breathing)   6-7 stretch (bow, then reach)
#   8-9 yawn (front, mouth opening)      10 sit side (facing right)
import sys
from PIL import Image
OUT = 'public/assets/ob/pets/'
O, EYE, PINK, NOSE, EAR = '#4a3c40', '#3a2e33', '#f4a6b4', '#e98a9c', '#f7b6c4'
PETS = {   # base, shade, light (belly/muzzle), ears, tail
  'orange_cat': ('#f5a35c', '#e08a43', '#f5a35c', 'cat', 'cat'),
  'tuxedo_cat': ('#6b6673', '#57525e', '#fbf7f2', 'cat', 'cat'),
  'bunny':      ('#fdf3f2', '#f2dfe0', '#fdf3f2', 'bunny', 'puff'),
  'corgi':      ('#f0a85e', '#d98f47', '#fff8ee', 'big', 'stub'),
  'hamster':    ('#f2cd96', '#e2b47a', '#fff5e6', 'round', 'none'),
  'fox':        ('#ef7f52', '#d96a40', '#fff1e6', 'big', 'fox'),
  'duckling':   ('#fbe07a', '#f0c95a', '#fbe07a', 'duck', 'duck'),
  'frog':       ('#a9d977', '#8cc35e', '#e6f5c8', 'frog', 'none'),
}
def grid(rows): return [list(r.ljust(16, '.')) for r in rows]

# ---- side view, facing right: body on rows 11-17, head at the right, feet on row 18-19 ----
SIDE = [
 '................',  # 0
 '................',
 '................',
 '................',
 '................',
 '................',  # 5
 '................',
 '................',
 '.........OOOOO..',  # 8
 '........OBBBBBO.',
 '........OBBBBBBO',  # 10
 '...OOOOOOBBBBEBO',
 '..OBBBBBBBBBBBBN',
 '.OBBBBBBBBBPBBO.',
 '.OBBBBBBBBBBBO..',
 '.OBBBBBBBBBLLO..',  # 15
 '.ODBBBBBBBLLLO..',
 '..ODDDDDDDDDO...',
 '................',  # 18 legs drawn here
 '................',
]
# ears seen from the side (rows 6-9, over the head at cols 8-15)
SIDE_EARS = {
 'cat':   {6: '..........O.O...', 7: '.........OKOBO..', 8: '.........OBBBO..'},
 'big':   {5: '..........O.O...', 6: '.........OKOBO..', 7: '.........OKBBO..', 8: '.........OBBBO..'},
 'bunny': {2: '..........OO....', 3: '.........OKBO...', 4: '.........OKBO...', 5: '.........OKBO...', 6: '.........OKBOO..', 7: '.........OBBBO..', 8: '.........OBBBO..'},
 'round': {7: '.........OKO....', 8: '.........OBBBO..'},
 'duck':  {6: '...........O....', 7: '..........O.....'},
 'frog':  {7: '.........OOO.OO.', 8: '........OBEBOEO.'},
}
SIDE_TAIL = {   # behind the body, cols 0-3
 'cat':  {8: 'O...', 9: 'OB..', 10: 'OBO.', 11: '.OBO', 12: '..O.'},
 'fox':  {8: '.OO.', 9: 'OLBO', 10: 'OLBBO', 11: '.OBBO', 12: '..OO'},
 'stub': {11: '..OO', 12: '.OBO'},
 'puff': {12: '.OO.', 13: 'OLLO', 14: '.OO.'},
 'duck': {11: '.O..', 12: 'OBO.'},
 'none': {},
}
LEGS = [  # walk cycle: back pair x, front pair x, each leg 2 px wide on rows 18-19
  ((3, 5), (9, 11)), ((4, 6), (10, 12)), ((3, 5), (9, 11)), ((2, 4), (8, 10)),
]
def side(pet, legs=LEGS[0], dy=0, tail=True):
  base, shade, light, ears, tl = PETS[pet]
  g = grid(SIDE)
  for r, s in SIDE_EARS[ears].items():
    for x, c in enumerate(s):
      if c != '.': g[r][x] = c
  if tail:
    for r, s in SIDE_TAIL[tl].items():
      for x, c in enumerate(s):
        if c != '.' and g[r][x] == '.': g[r][x] = c
  if ears == 'duck':                      # a beak, not a nose; little wing
    g[11][15] = 'Y'; g[12][15] = 'Y'; g[12][14] = 'Y'; g[13][14] = 'O'
    g[13][5] = 'D'; g[13][6] = 'D'; g[14][6] = 'D'; g[14][7] = 'D'
  if ears == 'frog': g[11][13] = 'B'; g[8][10] = 'E'
  for x0 in legs:
    for x in x0:
      g[18][x] = 'D'; g[18][x + 1] = 'O' if x == x0[1] else 'D'
      g[19][x] = 'O'; g[19][x + 1] = 'O'
  for x0 in legs:
    g[18][x0[0] - 1] = 'O' if g[18][x0[0] - 1] == '.' else g[18][x0[0] - 1]
  if dy: g = g[dy:] + [list('.' * 16)] * dy
  return g

# ---- curled up asleep: a round loaf, head tucked, tail wrapped round the front ----
CURL = [
 '................', '................', '................', '................', '................',
 '................', '................', '................', '................', '................',
 '................',  # 10
 '.....OOOOOO.....',
 '...OOBBBBBBOO...',
 '..OBBBBBBBBBBO..',
 '.OBBBBBBBBBBBBO.',
 '.OBBEEBBBBBBBBO.',  # 15 closed eye (a line)
 '.OBBBBPBBBBBBDO.',
 '.ODTTTTTTTTTDDO.',
 '..OODDDDDDDDOO..',
 '....OOOOOOOO....',
]
CURL_EARS = {
 'cat':   {10: '...O..O.........', 11: '..OKOOKO........'},
 'big':   {9: '...O..O.........', 10: '..OKOOKO........', 11: '..OBBBBO........'},
 'bunny': {11: '.....OOOOOOOO...', 12: '...OOBKKKKKKBO..'},   # long ears laid flat along the back
 'round': {11: '..OKO...........'},
 'duck':  {},
 'frog':  {10: '...OOO..........', 11: '..OBEBO.........'},
}
def curl(pet, breathe=0):
  base, shade, light, ears, tl = PETS[pet]
  g = grid(CURL)
  for r, s in CURL_EARS[ears].items():
    for x, c in enumerate(s):
      if c != '.': g[r][x] = c
  if tl in ('none', 'stub', 'puff', 'duck'):           # no tail to wrap: the front paws instead
    g[17] = list('.ODDBBDDDDBBDDO.')
  if ears == 'duck': g[15][2] = 'Y'; g[15][3] = 'Y'; g[16][3] = 'Y'
  if ears == 'frog': g[15][4] = 'B'; g[15][5] = 'B'
  if breathe:                                           # breathing in: the back rises one pixel (the body grows a row taller)
    g = [row[:] for row in g]
    for r in range(8, 13): g[r] = g[r + 1][:]
  return g

# ---- stretch: front down and paws out (bow), then up on its toes ----
def stretch(pet, phase):
  g = side(pet, legs=((3, 5), (11, 13)))
  if phase == 0:                 # play bow: front half sinks two rows, paws reach forward, back stays up
    for r in range(19, 1, -1):
      for x in range(8, 16): g[r][x] = g[r - 2][x]
    for r in (0, 1):
      for x in range(8, 16): g[r][x] = '.'
    for x in range(8, 16): g[18][x] = g[18][x] if g[18][x] in 'OBDL' and x < 14 else g[18][x]
    for x in range(9, 16): g[19][x] = 'O'
    g[18][15] = 'O'
    for x in range(10, 15): g[18][x] = 'D' if g[18][x] in '.D' else g[18][x]
  else:                          # long and tall: body pulled one row up, legs straight
    g = g[1:] + [list('.' * 16)]
    for x in (3, 4, 11, 12): g[18][x] = 'D'; g[19][x] = 'O'
  return g

def paint(g, pet):
  base, shade, light, ears, tl = PETS[pet]
  col = {'O': O, 'B': base, 'D': shade, 'L': light, 'P': PINK, 'N': NOSE, 'E': EYE, 'K': EAR, 'T': base, 'Y': '#f39a3a'}
  if tl == 'fox': col['T'] = base
  im = Image.new('RGBA', (16, 20), (0, 0, 0, 0))
  for y, row in enumerate(g):
    for x, c in enumerate(row):
      if c in col: im.putpixel((x, y), tuple(int(col[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
  return im

def yawn(pet, big):
  """From the existing front sprite: eyes shut (frame 1), mouth opening at the nose."""
  im = Image.open(OUT + pet + '.png').convert('RGBA').crop((16, 0, 32, 20)).copy()
  px = im.load(); E = (0x3a, 0x2e, 0x33, 255); T = (0xe9, 0x8a, 0x9c, 255)
  # the nose row is 11 in every sheet; open a mouth below it
  if big: pts = [(7, 12), (8, 12), (6, 13), (7, 13), (8, 13), (9, 13), (7, 14), (8, 14)]; tongue = [(7, 13), (8, 13)]
  else: pts = [(7, 12), (8, 12), (7, 13), (8, 13)]; tongue = [(7, 13)]
  for p in pts: px[p] = E
  for p in tongue: px[p] = T
  if big:   # head tips back: squash one row from the top
    im = im.crop((0, 1, 16, 20)); c = Image.new('RGBA', (16, 20), (0, 0, 0, 0)); c.paste(im, (0, 1)); im = c
  return im

def build(pet):
  cells = [paint(side(pet, LEGS[i], dy=(1 if i in (1, 3) else 0)), pet) for i in range(4)]
  # bob: frames 1 and 3 are one pixel higher (shift up): side() handled with dy by dropping the top row
  cells += [paint(curl(pet, 0), pet), paint(curl(pet, 1), pet)]
  cells += [paint(stretch(pet, 0), pet), paint(stretch(pet, 1), pet)]
  cells += [yawn(pet, False), yawn(pet, True)]
  cells += [paint(side(pet, ((3, 5), (10, 12))), pet)]
  sheet = Image.new('RGBA', (16 * len(cells), 20), (0, 0, 0, 0))
  for i, c in enumerate(cells): sheet.paste(c, (16 * i, 0))
  sheet.save(OUT + pet + '_poses.png')
  return sheet

if __name__ == '__main__':
  rows = [build(p) for p in PETS]
  W = rows[0].width
  prev = Image.new('RGBA', (W, 22 * len(rows)), (240, 235, 225, 255))
  for i, r in enumerate(rows): prev.alpha_composite(r, (0, 22 * i))
  prev.resize((prev.width * 6, prev.height * 6), Image.NEAREST).save('/tmp/pet_poses.png')
