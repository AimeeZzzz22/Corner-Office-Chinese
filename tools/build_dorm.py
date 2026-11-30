# The 50 m² company dorm (one bedroom), drawn at 16 px a tile and saved 3x as office_home.*
# Real-scale plan (1 tile = 0.5 m): 16 x 12 tiles inside. Floors and wallpaper come from the room builder sets the
# offices don't use; most furniture is drawn here so the flat doesn't look like either office.
import sys, json
sys.path.insert(0, '/home/claude/game/tools')
from PIL import Image
from pix import Pic, hx
RB = Image.open('/mnt/user-data/outputs/co/assets/edited/tilesets/interiors_room_builder.png').convert('RGBA')
LR = Image.open('/mnt/user-data/outputs/co/assets/edited/tilesets/living_room.png').convert('RGBA')
KT = Image.open('/mnt/user-data/outputs/co/assets/edited/tilesets/kitchen.png').convert('RGBA')
W, H = 32, 22                        # the canvas (same as the offices); the flat sits inside it
OX, OY = 7, 3                        # flat's top-left tile (outer border)
FW, FH = 18, 16                      # flat incl. 1-tile border, 2-tile top wall, bottom border
IX, IY = (OX + 1) * 16, (OY + 3) * 16    # interior origin in px
def T(ix, iy): return IX + ix * 16, IY + iy * 16
img = Image.new('RGBA', (W * 16, H * 16), hx('201c24'))
over = Image.new('RGBA', (W * 16, H * 16), (0, 0, 0, 0))
P = Pic(W * 16, H * 16); P.im = img; P.p = img.load()
OL = hx('2e2430')
def rbt(idx): r, c = divmod(idx, 76); return RB.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16))
def floor(ix0, iy0, ix1, iy1, idx):
    r, c = divmod(idx, 76)
    for iy in range(iy0, iy1 + 1):
        for ix in range(ix0, ix1 + 1):
            img.alpha_composite(rbt((r + iy % 2) * 76 + c + ix % 3), T(ix, iy))
def tile(src, k, x, y, cols=16, into=None):
    (into or img).alpha_composite(src.crop((k % cols * 16, k // cols * 16, k % cols * 16 + 16, k // cols * 16 + 16)), (x, y))
def block(src, rows, x, y, front=0):   # rows of tile indices; the top `front` rows also go on the over layer
    for j, r in enumerate(rows):
        for i, k in enumerate(r):
            if k is None: continue
            tile(src, k, x + i * 16, y + j * 16)
            if j < front: tile(src, k, x + i * 16, y + j * 16, into=over)
# ---- floors (room by room)
floor(0, 0, 6, 6, 2998)      # bedroom: light herringbone
floor(7, 0, 15, 7, 1634)     # living room: warm wide planks
floor(7, 8, 15, 11, 3158)    # kitchen: pale stone tiles
floor(0, 8, 3, 11, 2858)     # bathroom: blue diamond tiles
floor(4, 8, 6, 11, 2854)     # entry: dark slate
# ---- outer walls: wall face (2 tiles) along the top with the room's wallpaper, then a dark cap around everything
def wallface(ix0, ix1, top, mid, base):
    x0, x1 = T(ix0, 0)[0], T(ix1, 0)[0] + 15; y0 = IY - 32
    P.rect(x0, y0, x1, y0 + 31, top)
    P.rect(x0, y0 + 26, x1, y0 + 31, base); P.hl(x0, x1, y0 + 26, hx('fff7ea', 120))
    return x0, x1, y0
x0, x1, y0 = wallface(0, 6, hx('b9cdb0'), None, hx('e9e1d2'))          # bedroom: sage
for x in range(x0 + 3, x1, 6): P.vl(x, y0 + 2, y0 + 24, hx('a9bfa0'))  # thin stripes
x0, x1, y0 = wallface(7, 15, hx('f1e4cc'), None, hx('dccbb0'))          # living + kitchen: warm cream
for yy in range(y0 + 4, y0 + 24, 5):
    for x in range(x0 + (yy // 5) % 2 * 3, x1, 6): P.px(x, yy, hx('e3d2b4'))
CAP, CAPHI = hx('5a4a44'), hx('7a6658')
def cap(x0, y0, x1, y1): P.rect(x0, y0, x1, y1, CAP); P.hl(x0, x1, y0, CAPHI)
fx0, fy0 = OX * 16, OY * 16; fx1, fy1 = fx0 + FW * 16 - 1, fy0 + FH * 16 - 1
cap(fx0, fy0, fx1, fy0 + 15)            # top
cap(fx0, fy0, fx0 + 15, fy1)            # left
cap(fx1 - 15, fy0, fx1, fy1)            # right
cap(fx0, fy1 - 15, fx1, fy1)            # bottom
P.rect(fx0 + 12, fy0 + 12, fx1 - 12, fy0 + 15, CAP)
# windows on the top wall (frame, sky, curtains)
def window(ix, w, curtain):
    x0 = T(ix, 0)[0] + (6 if ix == 0 else 2); x1 = x0 + w * 16 - 5; y0 = IY - 29; y1 = IY - 8
    P.box(x0, y0, x1, y1, hx('9fd0ea'), hx('6d5a4e'))
    P.rect(x0 + 1, y0 + 1, x1 - 1, y0 + 6, hx('bfe3f3'))
    P.vl((x0 + x1) // 2, y0, y1, hx('6d5a4e')); P.hl(x0, x1, (y0 + y1) // 2 + 2, hx('6d5a4e'))
    P.hl(x0 - 1, x1 + 1, y1 + 1, hx('efe6d8')); P.hl(x0 - 1, x1 + 1, y1 + 2, hx('c9b9a4'))   # sill
    for cx in (x0 - 3, x1 - 1):
        P.rect(cx, y0 - 2, cx + 4, y1, curtain); P.vl(cx + 2, y0 - 1, y1, hx('ffffff', 70))
    P.hl(x0 - 5, x1 + 5, y0 - 3, hx('8a6f5c'))   # rail
window(0, 2, hx('e8c7a0'))      # bedroom, over the desk
window(7, 2, hx('d9a7a0'))      # living room, over the fitness corner
# ---- interior walls: a cap line plus a short wallpaper face where the wall runs left-right
def hwall(ix0, ix1, iy, face):
    x0, x1 = T(ix0, 0)[0], T(ix1, 0)[0] + 15; y = T(0, iy)[1]
    P.rect(x0, y, x1, y + 15, face); P.rect(x0, y + 12, x1, y + 15, hx('e9e1d2'))
    cap(x0, y - 4, x1, y - 1)
def vwall(ix, iy0, iy1):              # on the right edge of column ix
    x = T(ix, 0)[0] + 14; y0, y1 = T(0, iy0)[1], T(0, iy1)[1] + 15
    cap(x, y0, x + 3, y1)
hwall(0, 6, 7, hx('dfe9ee'))          # bath + entry top wall (bath side tiled later)
vwall(6, 0, 4)                        # bedroom | living, door at rows 5-6 (below the bed)
vwall(3, 8, 8); vwall(3, 10, 11)      # bath | entry, door at row 9
# soft daylight on the floor under each window (drawn before the furniture)
def daylight(ix, w):
    x0 = T(ix, 0)[0] + 2; x1 = x0 + w * 16 - 5
    for k in range(26):
        a = max(0, 34 - k)
        P.hl(x0 - k // 3, x1 + k // 3, IY + k, hx('fff3c4', a))
daylight(0, 2); daylight(7, 2)
exec(open('/home/claude/game/tools/dorm_furniture.py').read())
img.save('/tmp/dorm_shell.png')
# ---- export: picture, over layer, walk grid (3x like the offices)
img.resize((W * 48, H * 48), Image.NEAREST).save('/home/claude/game/public/assets/office_home.png')
over.resize((W * 48, H * 48), Image.NEAREST).save('/home/claude/game/public/assets/office_home_over.png')
UM_.im.resize((UM_.w * 3, UM_.h * 3), Image.NEAREST).save('/home/claude/game/public/assets/office_home_mat.png')
def mt(ix, iy): return OX + 1 + ix, OY + 3 + iy
WALLROWS = {(ix, 7) for ix in range(0, 7)} | {(ix, 7) for ix in range(10, 16)}
labels, occ = [], []
for y in range(H):
    row, orow = '', ''
    for x in range(W):
        ix, iy = x - OX - 1, y - OY - 3
        inside = 0 <= ix < 16 and 0 <= iy < 12
        if not inside or (ix, iy) in WALLROWS: c = '#'
        elif (ix, iy) in FRONT: c = 'T'
        elif (ix, iy) in SOLID: c = 'S'
        else: c = '.'
        row += c; orow += '1' if c in 'ST' else '0'
    labels.append(row); occ.append(orow)
edges = [list(mt(6, iy)) for iy in range(0, 5)] + [list(mt(3, 8)), list(mt(3, 10)), list(mt(3, 11))]
json.dump({'w': W, 'h': H, 'tile': 16, 'scale': 3, 'labels': labels, 'occ': occ, 'front': ['0' * W] * H, 'edges': edges, 'edgesY': [],
           'view': [OX * 16, OY * 16, FW * 16, FH * 16], 'props': {'mat': [MAT_AT[0], MAT_AT[1]], 'tv': list(TV_AT)}}, open('/home/claude/game/public/assets/office_home.json', 'w'))
print('\n'.join(labels[OY:OY + FH]))
Image.open('/tmp/dorm_shell.png').crop((fx0 - 8, fy0 - 8, fx1 + 8, fy1 + 8)).resize(((fx1 - fx0 + 17) * 3, (fy1 - fy0 + 17) * 3), Image.NEAREST).save('/tmp/dorm_prev.png')
