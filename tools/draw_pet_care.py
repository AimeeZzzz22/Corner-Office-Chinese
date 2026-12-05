# The pet-care art (v2), as one atlas: public/assets/pet/care.png + care.json ({name: [x, y, w, h]}), all at 1x.
#  - c_*    the little care scenes: 96x60 rooms (the office; at home the kitchen, bathroom or bedroom) and their things,
#           in a 3/4 view, drawn 4x by the game (CareGame.tsx)
#  - td_*   top-down 3/4, for the home map (drawn at 3x)       } from v1 (draw_pet_care_v1_parts.py)
#  - bub_*  the "I need something" bubbles over the pet      }
#  - iso_*  isometric, for the floor right of the office desk (full 80x50 layers, drawn at 4x at one spot)
# The look was agreed from tools/draft_pet_care2.py (shared helpers come from there).
import json
from PIL import Image, ImageDraw
D2 = open('/home/claude/game/tools/draft_pet_care2.py').read(); exec(D2[:D2.index('ROWS = []')])
_ns = {}; exec(open('/home/claude/game/tools/draw_pet_care_v1_parts.py').read(), _ns); V1 = _ns['V1']
GR, GR2, OR = (150, 200, 120), (95, 150, 80), (236, 150, 70)
WD, WD2 = (214, 172, 120), (176, 130, 84)
PAD, PAD2, PEE = (238, 244, 252), (182, 204, 230), (240, 210, 120)
OLD, OLD2, HAY, HAY2 = (196, 170, 110), (150, 128, 80), (244, 206, 96), (206, 160, 56)
MUD = (122, 168, 182)

P = {}
def piece(name, w, h, fn):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); fn(ImageDraw.Draw(im), im); P[name] = im

# ---------------------------------------------------------------- rooms
def base_room(d, im, wall, wall2, stripe, wain, floor):
    """wall (rows 0-23), an optional wainscot (24-31), the skirting (32-34) and a floor (35-59)"""
    d.rectangle([0, 0, FW, FH], fill=wall)
    if stripe: [d.line([(x, 0), (x, 23)], fill=wall2) for x in range(4, FW, stripe)]
    if wain: d.rectangle([0, 24, FW, 31], fill=wain[0]); [d.line([(x, 25), (x, 30)], fill=wain[1]) for x in range(6, FW, 12)]; d.line([(0, 23), (FW, 23)], fill=wain[2]); d.line([(0, 24), (FW, 24)], fill=wain[3])
    d.rectangle([0, 32, FW, 34], fill=(196, 160, 118)); d.line([(0, 34), (FW, 34)], fill=K)
    floor(d, im)
def window(d, im, x=62, light=True):
    d.rectangle([x, 4, x + 20, 19], fill=W, outline=K); d.rectangle([x + 2, 6, x + 18, 17], fill=(196, 228, 246)); d.line([(x + 10, 6), (x + 10, 17)], fill=K); d.line([(x + 2, 11), (x + 18, 11)], fill=K)
    d.line([(x + 3, 7), (x + 6, 7)], fill=W); d.line([(x + 12, 13), (x + 14, 13)], fill=W)
    d.rectangle([x - 4, 2, x + 24, 3], fill=BR); d.polygon([(x - 4, 4), (x, 4), (x - 1, 21), (x - 5, 21)], fill=PK3, outline=PK2); d.polygon([(x + 20, 4), (x + 24, 4), (x + 25, 21), (x + 21, 21)], fill=PK3, outline=PK2)
    if light:
        lay = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); ImageDraw.Draw(lay).polygon([(x - 6, 36), (x + 14, 36), (x + 6, 59), (x - 18, 59)], fill=(255, 240, 200, 55)); im.alpha_composite(lay)
def planks(d, im, c=FL, c2=FL2):
    d.rectangle([0, 35, FW, FH], fill=c); y, gap = 37, 3
    while y < FH: d.line([(0, y), (FW, y)], fill=c2); y += gap; gap += 1
    for i, y in enumerate((37, 40, 44, 49, 55)):
        for x in range((i * 17) % 30, FW, 30): d.point((x, y + 1), fill=c2); d.point((x, y + 2), fill=c2)
def tiles(d, im, c, c2, grout):
    d.rectangle([0, 35, FW, FH], fill=c)
    ys = [35, 39, 44, 51, 60]
    for i in range(len(ys) - 1):
        if i % 2: d.rectangle([0, ys[i] + 1, FW, ys[i + 1]], fill=c2)
        d.line([(0, ys[i]), (FW, ys[i])], fill=grout)
    for i in range(-8, 9): d.line([(48 + i * 9, 35), (48 + i * 15, 59)], fill=grout)   # grout fanning out toward the viewer
def diamonds(d, im):   # the bathroom's blue diamond floor
    d.rectangle([0, 35, FW, FH], fill=(172, 194, 216))
    for j in range(5):
        cy = 37 + j * 5 + j * j // 2
        for k in range(-1, 12):
            cx = k * 10 + (5 if j % 2 else 0); r = 4 + j // 2
            d.polygon([(cx, cy - r // 2 - 1), (cx + r, cy), (cx, cy + r // 2 + 1), (cx - r, cy)], fill=(140, 164, 194))
    d.line([(0, 35), (FW, 35)], fill=(120, 140, 170))
def herring(d, im):    # the bedroom's herringbone floor
    d.rectangle([0, 35, FW, FH], fill=(186, 150, 118))
    for y in range(36, FH, 3):
        for x in range(-4, FW, 8): d.line([(x, y), (x + 3, y + 2)], fill=(150, 104, 82)); d.line([(x + 4, y + 2), (x + 7, y)], fill=(166, 124, 96))

def room_office(d, im):   # like the desk view: cream striped wall, a wainscot, wooden planks
    base_room(d, im, WALL, WALL2, 8, (WAIN, WAIN2, RAIL, (206, 170, 128)), planks); window(d, im)
    d.rectangle([14, 6, 24, 16], fill=(240, 222, 190), outline=K); d.rectangle([16, 8, 22, 14], fill=PK3)
    for (x, y) in ((17, 9), (19, 8), (21, 9)): d.point((x, y), fill=PK2)
    d.rectangle([18, 11, 20, 13], fill=PK2)
def room_kitchen(d, im):  # home kitchen: green cupboards, white tiles, pale floor tiles
    base_room(d, im, (240, 240, 236), (226, 228, 226), 0, None, lambda d, im: tiles(d, im, (214, 218, 224), (226, 229, 234), (184, 188, 196)))
    for y in range(8, 24, 4):
        d.line([(0, y), (FW, y)], fill=(218, 220, 218))
        for x in range(0 if (y // 4) % 2 else 3, FW, 6): d.line([(x, y), (x, y + 3)], fill=(218, 220, 218))
    d.rectangle([0, 0, FW, 6], fill=(122, 160, 128)); d.line([(0, 6), (FW, 6)], fill=K)
    for x in range(10, FW, 22): d.rectangle([x, 2, x + 3, 3], fill=(226, 206, 150))
    d.rectangle([0, 24, FW, 31], fill=(122, 160, 128)); d.line([(0, 24), (FW, 24)], fill=K); [d.line([(x, 25), (x, 31)], fill=(96, 132, 104)) for x in range(16, FW, 24)]
    window(d, im)
def room_bath(d, im):     # home bathroom: small white tiles, a mirror, a towel, the blue diamond floor
    base_room(d, im, (236, 242, 246), (220, 230, 238), 0, None, diamonds)
    d.rectangle([0, 32, FW, 33], fill=(214, 224, 234))
    for y in range(3, 29, 4):
        d.line([(0, y), (FW, y)], fill=(212, 224, 234))
        for x in range(0 if (y // 4) % 2 else 3, FW, 6): d.line([(x, y), (x, y + 3)], fill=(212, 224, 234))
    d.rectangle([62, 5, 78, 19], fill=(208, 232, 244), outline=K); d.line([(64, 7), (68, 7)], fill=W); d.line([(72, 15), (75, 15)], fill=W)
    d.rectangle([86, 7, 87, 8], fill=K); d.rectangle([83, 9, 90, 24], fill=PK3, outline=PK2); d.line([(84, 20), (89, 20)], fill=PK2)
def room_bed(d, im):      # home bedroom: green striped wall, herringbone floor, the foot of the bed
    base_room(d, im, (214, 230, 206), (198, 218, 190), 6, None, herring); window(d, im)
    d.rectangle([0, 18, 13, 46], fill=(222, 140, 120), outline=K); d.rectangle([13, 20, 17, 46], fill=(236, 186, 70), outline=K)
    for y in range(22, 46, 4): d.line([(1, y), (12, y)], fill=(200, 118, 100))
for nm, fn in (('office', room_office), ('kitchen', room_kitchen), ('bath', room_bath), ('bed', room_bed)): piece(f'c_room_{nm}', FW, FH, fn)

# ---------------------------------------------------------------- things in the scenes
piece('c_mat', 60, 9, lambda d, im: mat(d, 0, 0, 56))
for lv in range(7):
    piece(f'c_bowl_w{lv}', 18, 12, lambda d, im, lv=lv: bowl(d, im, 1, 0, (WB, WB2, WB3), WATER if lv else None, lv / 6))
    piece(f'c_bowl_f{lv}', 18, 12, lambda d, im, lv=lv: bowl(d, im, 1, 0, (RD, RD2, RD3), FOOD if lv else None, lv / 6))
piece('c_bowl_glow', 18, 8, lambda d, im: d.ellipse([2, 0, 15, 6], outline=(255, 238, 140)))
for nm, tl in (('c_jug', 0), ('c_jug_pour', 40)): piece(nm, 18, 18, lambda d, im, tl=tl: jug(im, 0, 0, tl))
for nm, tl in (('c_bag', 0), ('c_bag_up', 18), ('c_bag_down', -35)): piece(nm, 18, 20, lambda d, im, tl=tl: bag(im, 0, 0, tl))
piece('c_litter', 42, 18, lambda d, im: litter_box(d, im, 0, 0))
piece('c_clump', 4, 3, lambda d, im: (d.rectangle([0, 0, 3, 2], fill=BR), d.point((0, 0), fill=(170, 124, 86)), d.point((3, 2), fill=BR2)))
piece('c_scoop', 20, 20, lambda d, im: scoop(im, 0, 0))
piece('c_scoop_carry', 20, 20, lambda d, im: scoop(im, 0, 0, -20, True))
piece('c_hook', 4, 3, lambda d, im: (d.rectangle([0, 0, 3, 1], fill=BR), d.point((1, 2), fill=K)))
piece('c_shelf', 20, 5, lambda d, im: (d.rectangle([0, 0, 19, 1], fill=(176, 122, 76)), d.line([(0, 2), (19, 2)], fill=K), d.line([(3, 3), (3, 4)], fill=K), d.line([(16, 3), (16, 4)], fill=K)))
for f in range(4):
    def _bin(d, im, f=f):
        bin_(d, im, 1, 2)
        for i in range(f): d.rectangle([4 + i * 3, 1 - (i % 2), 6 + i * 3, 2 - (i % 2)], fill=[BR, OLD2, PAD2][i % 3])
    piece(f'c_bin{f}', 17, 22, _bin)
piece('c_hand', 14, 20, lambda d, im: hint_hand(d, 6, 6))
piece('c_hand_press', 14, 20, lambda d, im: hint_hand(d, 6, 6, True))
piece('c_heart', 7, 6, lambda d, im: heart(d, 0, 0))
piece('c_heart_pk', 7, 6, lambda d, im: heart(d, 0, 0, PK, PK2))
piece('c_sparkle', 5, 5, lambda d, im: sparkle(d, 2, 2))
piece('c_plus2', 8, 6, lambda d, im: plus(d, 0, 0, '+2'))
piece('c_plus3', 8, 6, lambda d, im: plus(d, 0, 0, '+3'))
piece('c_dot0', 4, 4, lambda d, im: d.ellipse([0, 0, 3, 3], fill=W, outline=K))
piece('c_dot1', 4, 4, lambda d, im: d.ellipse([0, 0, 3, 3], fill=YE, outline=K))
piece('c_up', 7, 5, lambda d, im: d.polygon([(0, 4), (3, 0), (6, 4)], fill=W, outline=K))
piece('c_down', 7, 5, lambda d, im: d.polygon([(0, 0), (3, 4), (6, 0)], fill=W, outline=K))
piece('c_drop', 2, 2, lambda d, im: (d.point((0, 0), fill=BL3), d.point((1, 0), fill=BL), d.point((0, 1), fill=BL), d.point((1, 1), fill=BL2)))
# pee pad (corgi): lies flat on the floor; a fresh one waits rolled up on a shelf
def pad(d, im, dirty):
    shadow(im, 15, 6, 15, 2, 35)
    d.polygon([(2, 0), (28, 0), (30, 6), (0, 6)], fill=PAD, outline=K); d.polygon([(4, 1), (26, 1), (27, 5), (3, 5)], outline=PAD2)
    if dirty: d.ellipse([9, 2, 14, 4], fill=PEE); d.ellipse([18, 3, 21, 4], fill=PEE)
piece('c_pad_old', 31, 8, lambda d, im: pad(d, im, True)); piece('c_pad_new', 31, 8, lambda d, im: pad(d, im, False))
piece('c_pad_roll', 14, 8, lambda d, im: (d.rounded_rectangle([2, 0, 13, 7], 3, fill=PAD, outline=K), d.ellipse([0, 0, 7, 7], fill=PAD, outline=K), d.ellipse([2, 2, 5, 5], outline=PAD2)))
piece('c_pad_wad', 10, 6, lambda d, im: (d.ellipse([0, 0, 9, 5], fill=PAD, outline=K), d.point((4, 2), fill=PEE), d.point((5, 3), fill=PEE)))
# hay (bunny, hamster): a wooden tray of hay; old hay is dull, fresh hay golden
def tray(d, im):
    shadow(im, 18, 12, 18, 2)
    d.polygon([(0, 4), (36, 4), (34, 12), (2, 12)], fill=WD2, outline=K); d.line([(3, 9), (33, 9)], fill=(150, 104, 64))
    d.rectangle([0, 0, 36, 5], fill=WD, outline=K); d.rectangle([2, 1, 34, 4], fill=(170, 124, 80))
piece('c_tray', 37, 15, tray)
def hayfill(d, im, fresh):
    c1, c2 = (HAY, HAY2) if fresh else (OLD, OLD2)
    for x in range(0, 32, 2): d.line([(x, 5), (x + (1 if x % 4 else -1), 1 + (x * 7) % 3)], fill=c1 if x % 4 else c2)
    d.line([(0, 5), (31, 5)], fill=c2)
piece('c_hay_old', 32, 6, lambda d, im: hayfill(d, im, False)); piece('c_hay_new', 32, 6, lambda d, im: hayfill(d, im, True))
def bundle(d, im, fresh):
    c1, c2 = (HAY, HAY2) if fresh else (OLD, OLD2)
    for x in range(0, 16, 2): d.line([(x, 6), (x + 1, 0)], fill=c1 if x % 4 else c2)
    if fresh: d.rectangle([6, 2, 8, 4], fill=(222, 120, 110))
piece('c_hay_bundle', 17, 7, lambda d, im: bundle(d, im, True)); piece('c_hay_clump', 17, 7, lambda d, im: bundle(d, im, False))
# pond (duckling, frog): a round tub of water; leaves float on it until netted out
def tub(d, im, clean):
    shadow(im, 22, 13, 22, 2)
    d.ellipse([0, 3, 43, 14], fill=GY2, outline=K); d.rectangle([1, 4, 42, 8], fill=GY2); d.line([(0, 4), (0, 8)], fill=K); d.line([(43, 4), (43, 8)], fill=K)
    d.ellipse([0, 0, 43, 9], fill=GY, outline=K); d.ellipse([2, 1, 41, 8], fill=BL if clean else MUD)
    d.line([(8, 3), (14, 3)], fill=BL3 if clean else (170, 200, 210)); d.ellipse([28, 4, 32, 6], fill=GR2); d.point((30, 4), fill=GR)
piece('c_pond_dirty', 44, 15, lambda d, im: tub(d, im, False)); piece('c_pond_clean', 44, 15, lambda d, im: tub(d, im, True))
for nm, c in (('o', OR), ('b', (190, 120, 60)), ('g', GR2)): piece(f'c_leaf_{nm}', 5, 3, lambda d, im, c=c: (d.ellipse([0, 0, 4, 2], fill=c), d.point((2, 1), fill=K)))
def netp(d, im, carry):
    d.ellipse([0, 8, 9, 14], fill=(236, 240, 246), outline=K)
    for i in range(2, 8, 2): d.line([(i, 9), (i, 13)], fill=GY2)
    d.line([(9, 10), (19, 1)], fill=K, width=2); d.line([(10, 9), (18, 2)], fill=WD)
    if carry: d.ellipse([2, 9, 6, 11], fill=OR)
piece('c_net', 20, 15, lambda d, im: netp(d, im, False)); piece('c_net_carry', 20, 15, lambda d, im: netp(d, im, True))

# ---------------------------------------------------------------- the floor right of the office desk (isometric, 80x50)
def iso(kind, clean=1, bowls=None):
    lay = Image.new('RGBA', (80, 50), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    Q = lambda a, b, z=0: (a * 2 - b * 2 + 40, a + b + 8 - z)   # a along the right wall (down-right), b out from it (down-left)
    def rh(a0, b0, a1, b1, fill, outline=K, z=0): d.polygon([Q(a0, b0, z), Q(a1, b0, z), Q(a1, b1, z), Q(a0, b1, z)], fill=fill, outline=outline)
    def box(a0, b0, a1, b1, h, top, left, right):
        d.polygon([Q(a0, b1), Q(a1, b1), Q(a1, b1, h), Q(a0, b1, h)], fill=left, outline=K)
        d.polygon([Q(a1, b0), Q(a1, b1), Q(a1, b1, h), Q(a1, b0, h)], fill=right, outline=K)
        rh(a0, b0, a1, b1, top, z=h)
    if kind == 'litter':
        box(1, 1, 9, 7, 5, GY, GY2, GY3); rh(2, 2, 8, 6, SA, z=5)
        for i in range(3, 8, 2): d.point(Q(i, 4, 5), fill=SA2)
        if not clean:
            for (a, b) in ((4, 3), (6, 5)): x, y = Q(a, b, 5); d.rectangle([x, y, x + 1, y], fill=BR)
    if kind == 'hay':
        box(1, 1, 9, 7, 4, WD, WD2, (150, 104, 64)); rh(2, 2, 8, 6, HAY if clean else OLD, z=4)
        for i in range(2, 9): x, y = Q(i, 2 + (i % 4), 4); d.line([(x, y), (x + 1, y - 2)], fill=HAY2 if clean else OLD2)
    if kind == 'pad':
        rh(1, 1, 9, 7, PAD); rh(2, 2, 8, 6, PAD, PAD2)
        if not clean: c = Q(5, 4); d.ellipse([c[0] - 2, c[1] - 1, c[0] + 2, c[1] + 1], fill=PEE)
    if kind == 'pond':
        c = Q(5, 4); d.ellipse([c[0] - 10, c[1] - 3, c[0] + 10, c[1] + 6], fill=GY2, outline=K); d.ellipse([c[0] - 10, c[1] - 6, c[0] + 10, c[1] + 3], fill=GY, outline=K)
        d.ellipse([c[0] - 8, c[1] - 5, c[0] + 8, c[1] + 1], fill=BL if clean else MUD); d.ellipse([c[0] + 2, c[1] - 3, c[0] + 5, c[1] - 1], fill=GR2)
        d.line([(c[0] - 5, c[1] - 3), (c[0] - 2, c[1] - 3)], fill=BL3)
        if not clean: d.ellipse([c[0] - 4, c[1] - 1, c[0] - 1, c[1]], fill=OR)
    if bowls:
        water, food = bowls
        rh(3, 9, 15, 15, PK, PK2); rh(4, 10, 14, 14, PK, PK3)                                     # the feeding mat
        for (a, col, f, full) in ((6, (WB, WB2, WB3), BL, water), (11, (RD, RD2, RD3), (196, 124, 66), food)):
            c = Q(a, 12); d.ellipse([c[0] - 5, c[1] - 1, c[0] + 5, c[1] + 4], fill=col[1], outline=K); d.ellipse([c[0] - 5, c[1] - 3, c[0] + 5, c[1] + 2], fill=col[2], outline=K)
            d.ellipse([c[0] - 3, c[1] - 2, c[0] + 3, c[1] + 1], fill=f if full else col[1])
            if full and f == BL: d.point((c[0] - 1, c[1] - 1), fill=W)
    return lay
for kind in ('litter', 'hay', 'pad', 'pond'):
    for cl in (0, 1): P[f'iso_{kind}{cl}'] = iso(kind, cl)
for w in (0, 1):
    for f in (0, 1): P[f'iso_bowls{w}{f}'] = iso('none', bowls=(w, f))

# ---------------------------------------------------------------- pack (simple shelf packing)
P.update(V1)
order = sorted(P.items(), key=lambda kv: -kv[1].height)
WA = 512; x = y = rowh = 0; rects = {}
for name, im in order:
    if x + im.width > WA: x = 0; y += rowh + 1; rowh = 0
    rects[name] = [x, y, im.width, im.height]; x += im.width + 1; rowh = max(rowh, im.height)
atlas = Image.new('RGBA', (WA, y + rowh + 1), (0, 0, 0, 0))
for name, im in P.items(): atlas.paste(im, tuple(rects[name][:2]))
atlas.save('/home/claude/game/public/assets/pet/care.png'); json.dump(rects, open('/home/claude/game/public/assets/pet/care.json', 'w'))
for k in ('water', 'food', 'litter', 'pad', 'hay', 'pond'): P[f'bub_{k}'].save(f'/home/claude/game/public/assets/pet/bub_{k}.png')
print(atlas.size, len(rects))
