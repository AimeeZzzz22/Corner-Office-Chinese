# Furniture for the 50 m² dorm. Run inside build_dorm.py (uses img, over, P, T, hx, cap, hwall, ...).
# Interior tiles: bedroom (0-6, 0-6), living room (7-15, 0-7), kitchen (7-15, 8-11) behind a short wall at row 7,
# bathroom (0-3, 8-11), entry (4-6, 8-11) with the front door in the bottom wall at column 5.
import json
_SP = json.load(open('/home/claude/game/tools/dorm_sprites.json'))
def sp(sheet, i, part=None):
    src = LR if sheet == 'l' else KT; b = _SP['living_room' if sheet == 'l' else 'kitchen'][i]
    im = src.crop((b[0], b[1], b[2] + 1, b[3] + 1))
    return im.crop(part) if part else im
SOLID, FRONT = set(), set()
def solid(*tiles): SOLID.update(tiles)
def front(*tiles): FRONT.update(tiles)
def put(im, x, y, front_h=0):
    img.alpha_composite(im, (x, y))
    if front_h: over.alpha_composite(im.crop((0, 0, im.width, front_h)), (x, y))
def pic(w, h): return Pic(w, h)
WOOD, WOODHI, WOODSH, WOODOL = hx('c99a6b'), hx('ddb487'), hx('a87449'), hx('6e4630')
OAK, OAKHI, OAKSH = hx('e2c79d'), hx('efdcb9'), hx('c4a376')

# ---------------------------------------------------------------- rugs (under everything)
def rug(x0, y0, x1, y1, fill, edge, inner=None, fringe=True, oval=False):
    R = pic(x1 - x0 + 1, y1 - y0 + 1); w, h = R.w - 1, R.h - 1
    if oval:
        R.ellipse(w // 2, h // 2, w // 2, h // 2, fill, edge)
        if inner: R.ellipse(w // 2, h // 2, w // 2 - 3, h // 2 - 3, None, inner)
    else:
        R.box(0, 1, w, h - 1, fill, edge)
        if inner: R.box(3, 4, w - 3, h - 4, fill, inner)
        if fringe:
            for x in range(1, w, 2): R.px(x, 0, edge); R.px(x, h, edge)
    put(R.im, x0, y0)
bx, by = T(0, 2); rug(bx + 2, by + 2, bx + 40, by + 46, hx('f2dcd5'), hx('d8b2a6'), hx('e7c4b8'), oval=True)        # by the foot of the bed
lx, ly = T(8, 1); rug(lx + 4, ly + 2, lx + 5 * 16 + 2, ly + 4 * 16 + 8, hx('efe3cf'), hx('b5835f'), hx('c99f7f'))   # living room
kx, ky = T(12, 9); rug(kx, ky + 2, kx + 63, ky + 13, hx('a9b9c9'), hx('6d7f91'), None)                             # kitchen runner
for i in range(5): P.hl(kx + 2, kx + 61, ky + 4 + i * 2, hx('c4d0dc') if i % 2 else hx('a9b9c9'))
ex, ey = T(5, 11); rug(ex - 2, ey + 4, ex + 17, ey + 14, hx('8f7a5e'), hx('5e4c3a'), None, fringe=False)         # door mat
P.text(ex + 1, ey + 7, 'HI', hx('d9c7a4'))
mx_, my_ = T(1, 10); rug(mx_ + 2, my_ + 3, mx_ + 29, my_ + 13, hx('f3e0ea'), hx('caa3b6'), None, fringe=False)      # bath mat

# ---------------------------------------------------------------- bedroom
# along the top wall, all facing the room: wardrobe, standing mirror, a plant, the desk under the window
x, y = T(0, 0); put(sp('l', 12), x + 2, y - 23, 0); solid((0, 0), (1, 0))
x, y = T(2, 0); put(sp('l', 86), x - 2, y - 18, 0); solid((2, 0))
x, y = T(3, 0); put(sp('l', 83), x - 3, y - 16, 0); solid((3, 0))
x, y = T(4, 0); D = pic(32, 22)
D.box(0, 6, 31, 11, OAK, WOODOL, OAKHI, OAKSH); D.vl(1, 12, 21, WOODOL); D.vl(30, 12, 21, WOODOL); D.vl(2, 12, 21, OAKSH); D.vl(29, 12, 21, OAKSH)
D.box(3, 12, 14, 18, OAKSH, WOODOL, OAK); D.hl(7, 10, 15, WOODOL)                       # drawer
D.box(9, 0, 20, 6, hx('3d4452'), hx('262b35')); D.rect(10, 1, 19, 5, hx('8fd0f0')); D.hl(10, 19, 1, hx('c9ecfb'))   # laptop
D.box(8, 6, 21, 8, hx('b9bec8'), hx('6d7380'))
D.vl(25, 0, 6, hx('2d2a2a')); D.box(23, 0, 28, 2, hx('2d2a2a')); D.px(26, 3, hx('fff1b8'))   # lamp
D.box(3, 3, 6, 7, hx('ffffff'), hx('8b8b8b')); D.px(7, 4, hx('8b8b8b'))                 # mug
D.box(27, 4, 30, 7, hx('c46a4a'), hx('7d3a2a')); D.px(28, 2, hx('5d9a4a')); D.px(29, 1, hx('5d9a4a')); D.px(27, 3, hx('5d9a4a'))
put(D.im, x, y - 6); solid((4, 0), (5, 0))
C = pic(14, 18)                                                                         # desk chair, seen from behind
C.box(1, 0, 12, 8, hx('8e9aa8'), hx('4a5260'), hx('a9b4c0')); C.box(0, 8, 13, 12, hx('7b8796'), hx('4a5260'))
C.vl(6, 13, 15, hx('3a3f48')); C.hl(2, 11, 16, hx('3a3f48')); C.px(2, 17, hx('3a3f48')); C.px(11, 17, hx('3a3f48'))
put(C.im, x + 1, y + 12, 6)                                                             # you sit here to study
# double bed lying across the room, headboard against the right-hand wall (rows 2-4); a nightstand above it
x, y = T(3, 2); B = pic(66, 48)
B.box(59, 0, 65, 47, hx('cdb08e'), OL, hx('dfc6a6'), hx('b39470'))                     # upholstered headboard
for yy in range(5, 44, 6): B.px(62, yy, hx('a88a68'))
B.box(0, 2, 60, 47, WOOD, WOODOL)                                                       # frame
B.box(2, 3, 58, 44, hx('f7f3ec'), hx('cfc6b8'))                                         # sheet
for py0 in (5, 25):                                                                     # pillows at the head
    B.box(45, py0, 56, py0 + 16, hx('ffffff'), hx('c8bfb2'), None, hx('e8e2d8'))
B.box(1, 3, 42, 44, hx('d99a7e'), hx('8c5a48'), hx('e8b39b'), hx('bf7f64'))             # duvet
B.rect(39, 4, 42, 43, hx('f7f3ec')); B.vl(38, 4, 43, hx('cfc6b8'))                      # sheet folded over
for xx in range(6, 36, 6): B.vl(xx, 5, 42, hx('cc8a6e'))
B.box(1, 3, 10, 44, hx('e3b552'), hx('9a7428'), hx('f0cc78'))                           # knitted throw at the foot
for yy in range(5, 43, 4): B.hl(2, 9, yy, hx('cf9f3c'))
B.box(0, 44, 60, 47, WOODSH, WOODOL, WOOD)
put(B.im, x - 2, y - 4)
solid(*[(ix, iy) for ix in range(3, 7) for iy in range(2, 5)])
x, y = T(6, 1); put(sp('l', 63), x + 1, y - 2); solid((6, 1))
L = pic(9, 11); L.box(1, 0, 7, 5, hx('f6e7c3'), hx('b49a6a'), hx('fff6dc')); L.vl(4, 6, 9, hx('6e5a48')); L.box(2, 9, 6, 10, hx('6e5a48'))
put(L.im, x + 4, y - 7)
# laundry basket in the far corner
x, y = T(0, 6); K = pic(14, 14)
K.ellipse(7, 8, 6, 5, hx('d8b98a'), hx('8a6a42'))
for xx in range(2, 13, 3): K.vl(xx, 6, 12, hx('c3a274'))
K.ellipse(7, 5, 5, 2, hx('f3ede2')); K.px(5, 4, hx('9fb7c9')); K.px(8, 3, hx('d99a7e'))
put(K.im, x + 1, y + 1); solid((0, 6))

# ---------------------------------------------------------------- living room
# TV on a low cabinet against the top wall, facing the sofa
x, y = T(10, 0); TVC = pic(48, 46)
TVC.box(2, 0, 45, 25, hx('2b2d33'), hx('15161a'))                                       # the TV on the wall
TVC.rect(4, 2, 43, 23, hx('3f6f96')); TVC.rect(4, 2, 43, 8, hx('5d8fb8')); TVC.hl(4, 43, 2, hx('8fc0e0'))
for k in range(6): TVC.px(8 + k * 6, 16 + k % 2, hx('9fd4b0'))                          # something playing
TVC.box(0, 30, 47, 45, WOOD, WOODOL, WOODHI, WOODSH)                                    # low cabinet
for xx in (16, 32): TVC.vl(xx, 33, 44, WOODOL)
for xx in (8, 24, 40): TVC.hl(xx - 1, xx + 1, 38, hx('e9d39a'))
TVC.box(3, 25, 9, 31, hx('3a3c44'), hx('15161a')); TVC.box(38, 25, 44, 31, hx('5a8f52'), hx('2f5a2a'))   # speaker, plant
put(TVC.im, x, y - 30); solid((10, 0), (11, 0), (12, 0))
# bookshelf in the left corner, a floor lamp next to the TV
x, y = T(7, 0); put(sp('l', 93, (0, 0, 32, 34)), x, y - 20, 0); solid((7, 0), (8, 0))
x, y = T(9, 0); FL = pic(14, 38)
FL.box(1, 0, 12, 10, hx('f6e7c3'), hx('b49a6a'), hx('fff6dc'), hx('e6cf9f'))             # shade
FL.vl(6, 11, 33, hx('6e5a48')); FL.vl(7, 11, 33, hx('8a7462'))                           # pole
FL.box(2, 33, 11, 36, hx('6e5a48'), hx('3e3028'))                                       # base
put(FL.im, x + 1, y - 22, 0); solid((9, 0))
# coffee table, long side to the room
x, y = T(9, 2); CT = pic(40, 26)
CT.box(0, 0, 39, 16, OAK, WOODOL, OAKHI, OAKSH); CT.vl(2, 17, 22, WOODOL); CT.vl(37, 17, 22, WOODOL)
CT.box(4, 3, 13, 9, hx('5d7fa8'), hx('34507a')); CT.box(5, 2, 14, 8, hx('d9a7a0'), hx('8c5a48'))     # books
CT.box(26, 4, 29, 8, hx('ffffff'), hx('8b8b8b')); CT.box(18, 9, 23, 11, hx('3a3c44'))                # mug, remote
CT.ellipse(32, 11, 3, 2, hx('e3b552'), hx('9a7428'))
put(CT.im, x + 4, y + 2); solid((9, 2), (10, 2), (11, 2))
# three-seat sofa at the bottom of the rug, its back to us, facing the TV
x, y = T(9, 4); SF = pic(66, 30)
G, GHI, GSH, GOL = hx('9aa6b6'), hx('b3bdca'), hx('7d8899'), hx('3e4656')
for k in range(3): SF.box(7 + k * 17, 1, 23 + k * 17, 12, G, GOL, GHI, GSH)                # seat cushions (seen over the back)
SF.box(0, 0, 7, 26, G, GOL, GHI, GSH); SF.box(58, 0, 65, 26, G, GOL, GHI, GSH)           # arms
SF.box(5, 11, 60, 26, GSH, GOL, G)                                                      # the back, facing us
SF.hl(6, 59, 13, GHI); SF.hl(6, 59, 25, hx('6a7484'))
SF.box(12, 3, 19, 9, hx('e3b552'), hx('9a7428')); SF.box(46, 3, 53, 9, hx('d99a7e'), hx('8c5a48'))   # cushions
for yy in (27, 28): SF.hl(2, 63, yy, hx('2b2f38', 80))
put(SF.im, x - 2, y + 2); solid((9, 4), (10, 4), (11, 4), (12, 4))
# side table with a lamp at the sofa's end
x, y = T(13, 4); S2 = pic(14, 12); S2.box(1, 2, 12, 11, OAK, WOODOL, OAKHI, OAKSH); put(S2.im, x + 1, y + 5)
put(sp('l', 38), x + 2, y - 5); solid((13, 4))
# fitness corner on the right: a rolled-up yoga mat (it unrolls when you work out), weights, a palm
x, y = T(14, 1); RM = pic(10, 18)
RM.box(1, 1, 8, 16, hx('9b8ce0'), hx('5b4c9c'), hx('b8acf0'), hx('7f70c8'))
RM.ellipse(4, 2, 3, 2, hx('b8acf0'), hx('5b4c9c')); RM.px(4, 2, hx('7f70c8')); RM.hl(1, 8, 9, hx('5b4c9c'))
put(RM.im, x + 3, y - 4); solid((14, 1))
DB = pic(14, 14)
for k in (1, 8):
    DB.box(1, k, 3, k + 4, hx('3c4350'), OL); DB.box(10, k, 12, k + 4, hx('3c4350'), OL); DB.hl(4, 9, k + 2, hx('9aa3ad'))
put(DB.im, T(15, 3)[0] + 1, T(15, 3)[1] + 1); solid((15, 3))
x, y = T(15, 0); put(sp('l', 1), x - 6, y - 18, 0); solid((15, 0))
# the unrolled mat, drawn by the game only while you're standing on it to work out
UM_ = pic(16, 56); UM_.box(1, 0, 14, 53, hx('9b8ce0'), hx('5b4c9c'), hx('b8acf0'), hx('7f70c8'))
UM_.hl(2, 13, 52, hx('7f70c8')); UM_.box(1, 50, 14, 55, hx('7f70c8'), hx('5b4c9c'))
MAT_AT = (T(14, 1)[0], T(14, 1)[1] - 5)

# ---------------------------------------------------------------- kitchen (back wall at row 7, columns 12-15)
hwall(12, 15, 7, hx('f4f1ec'))
x0, y0 = T(12, 7)
for xx in range(x0, x0 + 64, 6): P.vl(xx, y0, y0 + 11, hx('dcd6cc'))                   # backsplash tiles
for yy in (y0 + 4, y0 + 8): P.hl(x0, x0 + 63, yy, hx('dcd6cc'))
put(sp('k', 126), x0 + 40, y0 - 6)                                                      # range hood over the stove
x, y = T(12, 8); CC = pic(64, 22)                                                       # counter run, 2 m
CC.box(0, 0, 63, 5, hx('e9e4dc'), hx('8d8577'), hx('f6f2ec'))                          # stone top
CC.box(0, 6, 63, 20, hx('7f9c88'), hx('3f5a48'), hx('97b3a0'), hx('6a8673'))          # sage cabinet fronts
for xx in (16, 32, 48): CC.vl(xx, 7, 19, hx('3f5a48'))
for xx in (12, 20, 28, 36, 44, 52): CC.hl(xx, xx + 1, 9, hx('d9c38a'))                # handles
CC.hl(1, 62, 21, hx('4a3f36'))
put(CC.im, x, y - 4); solid((12, 8), (13, 8), (14, 8), (15, 8))
put(sp('k', 14), x + 2, y - 10)                                                         # sink
put(sp('k', 47), x + 39, y - 13)                                                        # compact range with oven
put(sp('k', 156), x + 22, y - 6)                                                        # cutting board
put(sp('k', 97, (0, 0, 11, 17)), x + 53, y - 13)                                                       # coffee maker
# fridge at the end of the wall
x, y = T(11, 7); put(sp('k', 96, (0, 0, 16, 36)), x, y - 4, 16); solid((11, 8)); front((11, 7))
# little round table for two with a chair either side, pendant light over it
x, y = T(9, 10); TB = pic(30, 26)
TB.ellipse(14, 9, 13, 8, OAK, WOODOL); TB.ellipse(14, 8, 11, 6, OAKHI); TB.ellipse(14, 9, 11, 6, OAK)
TB.vl(14, 17, 23, WOODOL); TB.hl(9, 19, 24, WOODOL)
TB.ellipse(10, 8, 3, 2, hx('ffffff'), hx('a8a8a8')); TB.ellipse(19, 9, 3, 2, hx('ffffff'), hx('a8a8a8')); TB.px(14, 5, hx('e3b552'))
put(TB.im, x + 1, y - 4); solid((9, 10), (10, 10))
put(sp('k', 43).transpose(Image.FLIP_LEFT_RIGHT), x - 12, y - 8, 8); solid((8, 10))
put(sp('k', 43), x + 31, y - 8, 8); solid((11, 10))
# bin and a plant in the corner
x, y = T(15, 11); BN = pic(10, 12); BN.box(1, 2, 8, 11, hx('c9ced6'), hx('6d7380'), hx('e1e5ea')); BN.box(0, 0, 9, 2, hx('9aa1ab'), hx('6d7380'))
put(BN.im, x + 3, y + 2); solid((15, 11))
x, y = T(7, 11); put(sp('l', 4), x - 2, y - 14, 16); solid((7, 11)); front((7, 10))

# ---------------------------------------------------------------- bathroom
x0, y0 = T(0, 7)
P.rect(x0, y0, x0 + 63, y0 + 11, hx('eef3f5'))
for xx in range(x0, x0 + 64, 5): P.vl(xx, y0, y0 + 11, hx('d4dde2'))
for yy in (y0 + 4, y0 + 8): P.hl(x0, x0 + 63, yy, hx('d4dde2'))
x, y = T(0, 8); SH = pic(32, 32)                                                       # walk-in shower
SH.rect(0, 0, 31, 31, hx('d8e4ea'))
for xx in range(0, 32, 4): SH.vl(xx, 0, 31, hx('c3d3db'))
for yy in range(0, 32, 4): SH.hl(0, 31, yy, hx('c3d3db'))
SH.ellipse(15, 16, 1, 1, hx('8d9aa3'))
SH.rect(30, 0, 31, 31, hx('bfe4f2', 200)); SH.rect(0, 30, 31, 31, hx('bfe4f2', 200)); SH.vl(31, 0, 31, hx('8fb8c9')); SH.hl(0, 31, 31, hx('8fb8c9'))
put(SH.im, x, y); P.box(x + 12, y - 10, x + 18, y - 7, hx('c0c6cc'), hx('6d7380')); P.vl(x + 15, y - 7, y - 3, hx('6d7380'))
solid((0, 8), (1, 8), (0, 9), (1, 9))
x, y = T(2, 8); TL = pic(14, 18)                                                       # toilet
TL.box(1, 0, 12, 5, hx('ffffff'), hx('9aa6ad'), None, hx('e3e9ec'))
TL.ellipse(6, 11, 5, 6, hx('ffffff'), hx('9aa6ad')); TL.ellipse(6, 11, 3, 4, hx('e3eef3'))
put(TL.im, x + 1, y - 4); solid((2, 8))
x, y = T(3, 8); VN = pic(16, 20)                                                       # vanity with a mirror above
VN.box(0, 6, 15, 19, WOOD, WOODOL, WOODHI, WOODSH); VN.ellipse(7, 9, 5, 3, hx('ffffff'), hx('9aa6ad')); VN.ellipse(7, 9, 3, 1, hx('d6e7ee'))
VN.vl(7, 3, 6, hx('9aa6ad')); VN.hl(10, 11, 14, hx('e9d39a'))
put(VN.im, x, y - 6); P.box(x + 2, y - 18, x + 13, y - 9, hx('cfe8f2'), hx('8a6f5c'), hx('eaf6fb')); solid((3, 8))
x, y = T(0, 11); WM = pic(16, 16)                                                       # washing machine
WM.box(1, 1, 14, 15, hx('f4f6f8'), hx('8d9aa3'), hx('ffffff'), hx('d6dde2')); WM.ellipse(7, 9, 4, 4, hx('b9dff0'), hx('6d7380')); WM.hl(3, 11, 3, hx('c0c6cc'))
put(WM.im, x, y); solid((0, 11))
P.box(T(3, 10)[0] + 12, T(3, 10)[1] + 2, T(3, 10)[0] + 14, T(3, 10)[1] + 12, hx('9fd0c0'), hx('5a8f7c'))   # towel on the door side

# ---------------------------------------------------------------- entry
x0, y0 = T(4, 7)                                                                        # coat hooks on the wall
P.hl(x0 + 2, x0 + 45, y0 + 2, WOODSH)
for i, (c, cd) in enumerate([(hx('c46a4a'), hx('7d3a2a')), (hx('4f6a8f'), hx('2e4260')), (hx('e3b552'), hx('9a7428'))]):
    cx = x0 + 6 + i * 14; P.px(cx + 3, y0 + 3, hx('3a2c2c'))
    P.box(cx, y0 + 4, cx + 7, y0 + 14, c, cd)
x, y = T(4, 10); SC = pic(12, 32)                                                       # shoe cabinet along the bath wall
SC.box(0, 0, 11, 31, WOOD, WOODOL, WOODHI, WOODSH); SC.hl(1, 10, 15, WOODOL)
SC.box(3, 4, 8, 7, hx('3c4350')); SC.box(3, 20, 8, 23, hx('c9ced6'))                   # keys tray, a cap
put(SC.im, x + 2, y - 2); solid((4, 10), (4, 11))
for k, c in enumerate((hx('ffffff'), hx('3c4350'))):                                    # shoes by the door
    sx, sy = T(6, 11)[0] + 2 + k * 6, T(6, 11)[1] + 3; P.box(sx, sy, sx + 3, sy + 7, c, OL)
x, y = T(6, 10); UM = pic(8, 16); UM.box(1, 6, 6, 15, hx('8a8f99'), hx('3c4350')); UM.vl(3, 0, 6, hx('c46a4a')); UM.vl(4, 1, 6, hx('4f6a8f'))
put(UM.im, x + 6, y, 6); solid((6, 10))
# the front door, in the bottom wall
dx, dy = T(5, 12)
P.rect(dx - 1, dy, dx + 16, dy + 6, hx('2b2220')); P.box(dx, dy, dx + 15, dy + 4, hx('8a5a3a'), hx('4a2f22'), hx('a8714a'))
P.px(dx + 12, dy + 2, hx('e9d39a'))
