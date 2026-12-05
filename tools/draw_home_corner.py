# The home desk close-up, seen into a corner of the bedroom at the same angle as the office desk (2:1 walls), so desk
# things look the same in both places, but furnished differently: sage walls with white panelling, a big window with
# curtains on the right wall (over the desk, as on the home map), a pinboard and one long shelf on the left wall, a white corner desk on thin legs (no hutch,
# no drawers), a rug and a floor plant.
# Drawn at 320x208 and scaled 4x to 1280x832. Writes public/assets/ob/home/back.png, laptop.png, front.png (the chair)
# and surfaces.png (red channel = surface number of SURFACES in src/deskSlots.ts: 1 desk-l, 2 desk-r, 4 upper-r
# (windowsill), 5 shelf-lt).
from PIL import Image, ImageDraw
import math, os

W, H, K = 320, 208, 4
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'ob', 'home')
os.makedirs(OUT, exist_ok=True)
FX, FY = 160, 121            # the floor's back corner on screen
T, D, A = 36, 26, 106        # desk height, desk depth, arm length

def P(a, b, z):              # a along the right wall, b along the left wall, z up
    return (FX + a - b, FY + 0.5 * (a + b) - z)
def poly(d, pts, c, o=None):
    d.polygon([P(*p) for p in pts], fill=c, outline=o)
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
C = {k: hx(v) for k, v in dict(
    wallL='#adc3a4', wallR='#bcd0b3', stripeL='#a0b697', stripeR='#afc4a6', panelL='#ece6da', panelR='#f5f0e6', rail='#d9d1c2', railD='#bfb6a6',
    floor='#cbb89c', floorD='#bba78a', floorL='#d6c5ab',
    frame='#8a6f5c', frameD='#5a4a44', sky1='#bfe3f3', sky2='#9fd0ea', cloud='#ffffff', sill='#f3ebdd', sillF='#e2d9c8',
    cur='#e8c7a0', curL='#eed6ba', curD='#d6b088', rod='#6d5a4e',
    top='#f4f0e8', topL='#fbf8f2', edge='#ddd5c7', edgeD='#c9c0b0', out='#8f8779', leg='#5c5c66', legL='#7a7a86',
    shelf='#d9b98a', shelfF='#b98f62', wood='#6e4630', cork='#d4a56a', corkD='#b98a52', corkF='#8a6440',
    rug1='#c98f86', rug2='#e2b3a6', rug3='#d9a093', rug4='#ecc6bb',
    bed='#efe6d8', bedD='#d8ccb8', blanket='#9db8d6', blanketD='#7f9dc0', blanketL='#b8cde4', bedF='#a07a5c',
    pot='#c9794f', potD='#a65f3c', leaf='#6aa36a', leafD='#4f8a55', leafL='#8cc08a',
    lap='#b9bec8', lapD='#6d7380', lapK='#9aa0ac', bezel='#262b35', scr='#8fd0f0', scrL='#c9ecfb').items()}

def back():
    im = Image.new('RGBA', (W, H), C['wallR']); d = ImageDraw.Draw(im)
    Z = 300   # walls run off the top
    poly(d, [(0, 0, 0), (0, 0, Z), (0, 230, Z), (0, 230, 0)], C['wallL'])
    poly(d, [(0, 0, 0), (0, 0, Z), (230, 0, Z), (230, 0, 0)], C['wallR'])
    for b in range(6, 230, 10): d.line([P(0, b, 30), P(0, b, Z)], fill=C['stripeL'])
    for a in range(6, 230, 10): d.line([P(a, 0, 30), P(a, 0, Z)], fill=C['stripeR'])
    # white panelling on the lower walls, a rail on top
    poly(d, [(0, 0, 0), (0, 0, 30), (0, 230, 30), (0, 230, 0)], C['panelL'])
    poly(d, [(0, 0, 0), (0, 0, 30), (230, 0, 30), (230, 0, 0)], C['panelR'])
    for b in range(14, 230, 22): d.line([P(0, b, 2), P(0, b, 28)], fill=C['rail'])
    for a in range(14, 230, 22): d.line([P(a, 0, 2), P(a, 0, 28)], fill=C['rail'])
    poly(d, [(0, 0, 30), (0, 0, 33), (0, 230, 33), (0, 230, 30)], C['rail']); poly(d, [(0, 0, 30), (0, 0, 33), (230, 0, 33), (230, 0, 30)], C['rail'])
    d.line([P(0, 0, 30), P(0, 230, 30)], fill=C['railD']); d.line([P(0, 0, 30), P(230, 0, 30)], fill=C['railD'])
    d.line([P(0, 0, 0), P(0, 0, Z)], fill=C['stripeL'])
    # floor (carpet)
    poly(d, [(0, 0, 0), (240, 0, 0), (240, 240, 0), (0, 240, 0)], C['floor'])
    for k in range(4, 240, 8):
        d.line([P(k, 0, 0), P(k, 240, 0)], fill=C['floorD'])
    for k in range(8, 240, 16):
        for j in range(8, 240, 24): x, y = P(k, j, 0); d.point((x, y), fill=C['floorL'])
    # the window on the right wall (over the desk's right arm, like the window over the desk on the home map): frame, four panes, sill, curtains
    b0, b1, z0, z1 = 44, 94, 54, 96
    poly(d, [(b0 - 3, 0, z0 - 3), (b0 - 3, 0, z1 + 3), (b1 + 3, 0, z1 + 3), (b1 + 3, 0, z0 - 3)], C['frameD'])
    poly(d, [(b0 - 2, 0, z0 - 2), (b0 - 2, 0, z1 + 2), (b1 + 2, 0, z1 + 2), (b1 + 2, 0, z0 - 2)], C['frame'])
    mb, mz = (b0 + b1) / 2, (z0 + z1) / 2
    for (p0, p1) in ((b0, mb - 1), (mb + 1, b1)):
        for (q0, q1) in ((z0, mz - 1), (mz + 1, z1)):
            poly(d, [(p0, 0, q0), (p0, 0, q1), (p1, 0, q1), (p1, 0, q0)], C['sky2'])
            poly(d, [(p0, 0, q1 - (q1 - q0) * 0.4), (p0, 0, q1), (p1, 0, q1), (p1, 0, q1 - (q1 - q0) * 0.4)], C['sky1'])
    for (zz, bb, w) in ((90, 52, 8), (88, 56, 4), (66, 76, 9), (64, 82, 5)): d.line([P(bb, 0, zz), P(bb + w, 0, zz)], fill=C['cloud'])
    # sill: a top you can stand things on (z 52, sticking out 7), and its front edge
    poly(d, [(b0 - 6, 0, 52), (b0 - 6, 7, 52), (b1 + 6, 7, 52), (b1 + 6, 0, 52)], C['sill'])
    poly(d, [(b0 - 6, 7, 52), (b0 - 6, 7, 48), (b1 + 6, 7, 48), (b1 + 6, 7, 52)], C['sillF'])
    poly(d, [(b1 + 6, 0, 52), (b1 + 6, 7, 52), (b1 + 6, 7, 48), (b1 + 6, 0, 48)], C['edge'])
    d.line([P(b0 - 6, 7, 48), P(b1 + 6, 7, 48)], fill=C['edgeD'])
    for (c0, c1) in ((b0 - 14, b0 - 4), (b1 + 4, b1 + 14)):
        for bb in range(c0, c1 + 1):
            k = (bb - c0) % 5; col = C['curL'] if k in (1, 2) else C['curD'] if k == 4 else C['cur']
            d.line([P(bb, 1, 44), P(bb, 1, 104)], fill=col)
    d.line([P(b0 - 17, 1, 106), P(b1 + 17, 1, 106)], fill=C['rod'], width=2)
    # the left wall: a pinboard, and one long shelf above it
    poly(d, [(0, 40, 44), (0, 40, 70), (0, 92, 70), (0, 92, 44)], C['corkF'])
    poly(d, [(0, 42, 46), (0, 42, 68), (0, 90, 68), (0, 90, 46)], C['cork'])
    for (a, z) in ((50, 60), (64, 52), (78, 62), (58, 50), (84, 54)): x, y = P(0, a, z); d.point((x, y), fill=C['corkD'])
    # two small wooden brackets under the shelf (drawn first: the shelf sits on them): a strip on the wall, an arm
    # under the board and a brace between them
    for b in (44, 104):
        poly(d, [(0, b, 96), (0, b, 83), (0, b + 2, 83), (0, b + 2, 96)], C['shelfF'])          # on the wall
        poly(d, [(0, b, 96), (6, b, 96), (6, b, 94.5), (0, b, 94.5)], C['shelfF'])                # under the board
        d.line([P(0.5, b, 85), P(6, b, 95)], fill=C['shelfF'], width=2)                          # the brace
        d.line([P(0, b + 2, 83), P(0, b + 2, 96)], fill=hx('#9c7650'))
    poly(d, [(0, 36, 100), (7, 36, 100), (7, 112, 100), (0, 112, 100)], C['shelf'])
    poly(d, [(7, 36, 100), (7, 36, 96), (7, 112, 96), (7, 112, 100)], C['shelfF'])
    poly(d, [(0, 112, 100), (7, 112, 100), (7, 112, 96), (0, 112, 96)], C['shelfF'])
    d.line([P(7, 36, 96), P(7, 112, 96)], fill=C['wood'])
    # a rug in front of the desk
    def ell(ca, cb, r, col):
        d.polygon([P(ca + r * math.cos(t / 40 * 2 * math.pi), cb + r * math.sin(t / 40 * 2 * math.pi), 0) for t in range(40)], fill=col)
    ell(66, 66, 44, C['rug1']); ell(66, 66, 40, C['rug2']); ell(66, 66, 30, C['rug3']); ell(66, 66, 26, C['rug4'])
    # desk legs behind the top (thin, dark metal)
    def leg(a, b):
        x, y0 = P(a, b, T - 3); _, y1 = P(a, b, 0); d.rectangle((x - 1, y0, x, y1), fill=C['leg']); d.point((x - 1, y0 + 1), fill=C['legL'])
    for (a, b) in ((A - 3, 3), (3, A - 3)): leg(a, b)
    # the desk: two arms meeting in the corner, a white top with a pale edge
    for arm in (((0, 0), (A, 0), (A, D), (0, D)), ((0, 0), (D, 0), (D, A), (0, A))):
        poly(d, [(a, b, T) for a, b in arm], C['top'])
    poly(d, [(D, D, T), (A, D, T), (A, D, T - 4), (D, D, T - 4)], C['edge'])     # right arm's front
    poly(d, [(A, 0, T), (A, D, T), (A, D, T - 4), (A, 0, T - 4)], C['edgeD'])    # its end
    poly(d, [(D, D, T), (D, A, T), (D, A, T - 4), (D, D, T - 4)], C['edgeD'])    # left arm's front
    poly(d, [(0, A, T), (D, A, T), (D, A, T - 4), (0, A, T - 4)], C['edge'])     # its end
    for (p, q) in (((D, D, T), (A, D, T)), ((D, D, T), (D, A, T)), ((A, 0, T), (A, D, T)), ((0, A, T), (D, A, T)),
                   ((D, D, T - 4), (A, D, T - 4)), ((D, D, T - 4), (D, A, T - 4)), ((A, D, T), (A, D, T - 4)), ((D, A, T), (D, A, T - 4)), ((D, D, T), (D, D, T - 4)),
                   ((A, 0, T - 4), (A, D, T - 4)), ((0, A, T - 4), (D, A, T - 4))):
        d.line([P(*p), P(*q)], fill=C['out'])
    d.line([P(A - 2, D - 1, T), P(D + 1, D - 1, T)], fill=C['topL']); d.line([P(D - 1, D + 1, T), P(D - 1, A - 2, T)], fill=C['topL'])
    for (a, b) in ((A - 3, D - 3), (D - 3, A - 3), (D - 2, D - 2)): leg(a, b)
    # a plant in a pot on the floor, right of the desk
    x, y = P(128, 22, 0)
    d.polygon([(x - 9, y - 18), (x + 9, y - 18), (x + 7, y), (x - 7, y)], fill=C['pot']); d.rectangle((x - 10, y - 21, x + 10, y - 18), fill=C['potD'])
    for (dx, dy, r, c) in ((-8, -32, 9, 'leafD'), (6, -36, 10, 'leaf'), (-2, -44, 9, 'leaf'), (9, -28, 7, 'leafD'), (-10, -40, 6, 'leafL'), (2, -30, 6, 'leafL')):
        d.ellipse((x + dx - r, y + dy - r * 0.7, x + dx + r, y + dy + r * 0.7), fill=C[c])
    return im

def laptop():   # in the desk's corner, facing the chair
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle((143, 64, 177, 88), fill=C['bezel']); d.rectangle((145, 66, 175, 86), fill=C['scr']); d.rectangle((145, 66, 175, 72), fill=C['scrL'])
    d.polygon([(145, 86), (160, 79), (175, 84), (175, 86)], fill=hx('#7cc39a')); d.polygon([(145, 86), (145, 82), (152, 80), (166, 86)], fill=hx('#6ab38a'))
    d.rectangle((169, 68, 173, 69), fill=C['cloud'])
    d.line([(141, 89), (179, 89)], fill=C['lapD'])
    d.polygon([(141, 90), (179, 90), (182, 96), (138, 96)], fill=C['lap'])
    for y in (92, 94): d.line([(145, y), (175, y)], fill=C['lapK'])
    d.line([(138, 97), (182, 97)], fill=C['lapD'])
    return im

def chair():    # a grey fabric desk chair, from behind (rounder and softer than the office one)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    o, f, l = hx('#4a5260'), hx('#8e9aa8'), hx('#a9b4c0')
    d.rounded_rectangle((143, 120, 177, 152), radius=8, fill=o); d.rounded_rectangle((145, 122, 175, 150), radius=7, fill=f)
    d.rounded_rectangle((149, 125, 171, 146), radius=5, outline=l)
    d.rectangle((139, 150, 181, 156), fill=o); d.rectangle((141, 151, 179, 154), fill=f); d.line([(141, 151), (179, 151)], fill=l)
    d.rectangle((157, 157, 163, 166), fill=o); d.line([(159, 157), (159, 165)], fill=l)
    d.line([(160, 167), (146, 172)], fill=o, width=2); d.line([(160, 167), (174, 172)], fill=o, width=2); d.line([(160, 167), (160, 173)], fill=o, width=2)
    for x in (146, 174, 160): d.rectangle((x - 1, 172, x + 1, 174), fill=o)
    return im

def surfaces():
    im = Image.new('RGB', (W, H), (0, 0, 0)); d = ImageDraw.Draw(im)
    for arm in (((0, 0), (A, 0), (A, D), (0, D)), ((0, 0), (D, 0), (D, A), (0, A))):
        d.polygon([P(a, b, T) for a, b in arm], fill=(9, 0, 0))
    px = im.load()
    for y in range(H):
        for x in range(W):
            if px[x, y][0] == 9: px[x, y] = (1 if x < 160 else 2, 0, 0)
    d.polygon([P(0, 0, T), P(16, 0, T), P(16, 16, T), P(0, 16, T)], fill=(0, 0, 0))    # the laptop's corner
    d.polygon([P(84, 0, T), P(A, 0, T), P(A, D, T), P(84, D, T)], fill=(0, 0, 0))     # the pet's end of the right arm
    d.polygon([P(38, 0, 52), P(38, 7, 52), P(100, 7, 52), P(100, 0, 52)], fill=(4, 0, 0))     # the windowsill (upper-r)
    d.polygon([P(0, 36, 100), P(7, 36, 100), P(7, 112, 100), P(0, 112, 100)], fill=(5, 0, 0))     # the shelf (shelf-lt)
    return im

up = lambda im: im.resize((W * K, H * K), Image.NEAREST)
up(back()).save(os.path.join(OUT, 'back.png'))
lp = up(laptop()); bb = lp.getbbox(); lp.crop(bb).save(os.path.join(OUT, 'laptop.png')); print('laptop at', bb[:2], 'screen', (145 * K, 66 * K, 176 * K, 87 * K))
up(chair()).save(os.path.join(OUT, 'front.png'))
up(surfaces()).save(os.path.join(OUT, 'surfaces.png'))
for nm, p in (('lamp spot', P(13, 72, T)), ('pet on desk', P(96, 13, T)), ('toy', P(76, 13, T)), ('wall-l1', P(0, 66, 48)), ('wall-r1', P(112, 0, 46))):
    print(nm, (round(p[0] * K), round(p[1] * K)))
