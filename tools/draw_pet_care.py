# The pet-care art, as one atlas: public/assets/pet/care.png + care.json ({name: [x, y, w, h]}), all at 1x.
#  - s_*   side view, for the little care scenes (a 96x64 room)
#  - td_*  top-down 3/4, for the home map (drawn at 3x)
#  - iso_* isometric, for the corner beside the office desk (each a full 70x40 layer, drawn at 4x at one spot)
#  - bub_* the little "I need something" bubbles over the pet
# Based on the approved drafts (tools/draft_pet_care.py, draft_pet_spots2.py).
import json
from PIL import Image, ImageDraw
src = open('/home/claude/game/tools/draft_pet_spots.py').read(); exec(src[:src.index('# ---------- iso items')])
src = open('/home/claude/game/tools/draft_pet_spots.py').read(); exec(src[src.index('def iso_bowl'):src.index('def office_layer')])
src = open('/home/claude/game/tools/draft_pet_care.py').read(); exec(src[src.index('def heart'):src.index('ROWS = []')].replace('def pet(', 'def _pet('))
src = open('/home/claude/game/tools/draft_pet_care.py').read(); exec(src[src.index('K = (59'):src.index('FW, FH')])
GY3 = (120, 120, 135); WD = (214, 172, 120); WD2 = (176, 130, 84); PAD = (236, 242, 250); PAD2 = (178, 200, 228); PEE = (240, 210, 120)
OLD, OLD2 = (196, 170, 110), (150, 128, 80); MUD = (120, 170, 190); GR = (150, 200, 120); GR2 = (95, 150, 80); OR = (236, 150, 70)
FW, FH = 96, 64

P = {}
BOWL_W = ((96, 166, 222), (58, 112, 182))   # the water bowl is blue, the food bowl red, so they read apart even when empty
def piece(name, w, h, fn):
    global RD, RD2
    keep = (RD, RD2)
    if '_w' in name and 'bowl' in name: RD, RD2 = BOWL_W
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); fn(ImageDraw.Draw(im), im); P[name] = im
    RD, RD2 = keep

# ---------- side view
def room(d, im):
    d.rectangle([0, 0, FW, FH], fill=WALL); d.rectangle([0, 44, FW, FH], fill=FL); [d.line([(0, y), (FW, y)], fill=FL2) for y in (50, 57)]
    d.line([(0, 44), (FW, 44)], fill=K); d.rectangle([0, 0, FW, 3], fill=WALL2)
    d.rectangle([60, 10, 82, 26], fill=(255, 252, 245), outline=K); d.rectangle([62, 12, 80, 24], fill=(200, 228, 244)); d.line([(71, 12), (71, 24)], fill=K); d.line([(62, 18), (80, 18)], fill=K)
piece('s_room', FW, FH, room)
for lv in range(4):
    piece(f's_bowl_w{lv}', 22, 9, lambda d, im, lv=lv: bowl(d, 0, 0, (BL, BL2), lv, lv < 3))
    piece(f's_bowl_f{lv}', 22, 9, lambda d, im, lv=lv: bowl(d, 0, 0, (YE, YE2), lv))
for tl in range(3):
    piece(f's_pitcher{tl}', 24, 16, lambda d, im, tl=tl: pitcher(d, 6, 0, tl))
    piece(f's_bag{tl}', 18, 18, lambda d, im, tl=tl: bag(d, 3, 0, tl))
piece('s_litter', 31, 10, lambda d, im: litter(d, 0, 0, []))
piece('s_clump', 5, 4, lambda d, im: d.ellipse([0, 0, 4, 3], fill=BR, outline=(100, 66, 40)))
piece('s_scoop', 15, 13, lambda d, im: scoop(d, 0, 7))
for f in range(4): piece(f's_bin{f}', 13, 22, lambda d, im, f=f: bin_(d, 1, 8, f))
piece('s_nest', 35, 9, lambda d, im: nest(d, 0, 0))
piece('s_hay_old', 31, 5, lambda d, im: hay(d, 0, 0, 30, False))
piece('s_hay_new', 31, 5, lambda d, im: hay(d, 0, 0, 30, True))
piece('s_hay_bundle', 20, 7, lambda d, im: (hay(d, 0, 1, 18, True), d.rectangle([7, 3, 11, 4], fill=BR)))
piece('s_hay_clump', 20, 7, lambda d, im: (hay(d, 0, 1, 18, False)))
piece('s_pond_dirty', 43, 15, lambda d, im: pond(d, 0, 0, [], False))
piece('s_pond_clean', 43, 15, lambda d, im: pond(d, 0, 0, [], True))
for nm, c in (('o', OR), ('b', (190, 120, 60)), ('g', GR2)): piece(f's_leaf_{nm}', 5, 3, lambda d, im, c=c: d.ellipse([0, 0, 4, 2], fill=c))
piece('s_net', 21, 15, lambda d, im: net(d, 0, 8))
def pad_side(d, im, dirty):
    d.rectangle([0, 1, 29, 3], fill=PAD, outline=K); d.line([(2, 1), (27, 1)], fill=PAD2)
    if dirty: d.rectangle([8, 1, 12, 2], fill=PEE); d.rectangle([17, 2, 20, 2], fill=PEE)
piece('s_pad_old', 30, 4, lambda d, im: pad_side(d, im, True))
piece('s_pad_new', 30, 4, lambda d, im: pad_side(d, im, False))
piece('s_pad_roll', 12, 7, lambda d, im: (d.ellipse([0, 0, 6, 6], fill=PAD, outline=K), d.rectangle([3, 0, 11, 6], fill=PAD, outline=K), d.ellipse([0, 0, 6, 6], fill=PAD, outline=K), d.ellipse([2, 2, 4, 4], outline=PAD2)))
piece('s_hand', 9, 10, lambda d, im: hand(d, 0, 3))
piece('s_heart', 5, 4, lambda d, im: heart(d, 0, 0))
piece('s_heart_pk', 5, 4, lambda d, im: heart(d, 0, 0, PK))
piece('s_sparkle', 3, 3, lambda d, im: sparkle(d, 1, 1))
piece('s_drop', 1, 2, lambda d, im: drops(d, [(0, 0)]))

# ---------- bubbles (the pet is drawn by the game under them)
def bub(kind):
    def f(d, im):
        d.rounded_rectangle([0, 0, 28, 22], 5, fill=W, outline=K); d.polygon([(10, 22), (16, 22), (12, 27)], fill=W, outline=K); d.line([(11, 22), (15, 22)], fill=W)
        if kind == 'water': drops(d, [(11, 5), (14, 8), (17, 5)]); d.ellipse([9, 11, 19, 17], fill=BL, outline=K)
        if kind == 'food': bowl(d, 3, 7, (YE, YE2), 0)
        if kind == 'litter': d.line([(9, 17), (19, 6)], fill=BR, width=2); d.polygon([(5, 14), (11, 20), (7, 20)], fill=GY, outline=K)
        if kind == 'pad': d.rectangle([5, 9, 23, 15], fill=PAD, outline=K); d.rectangle([11, 11, 14, 12], fill=PEE)
        if kind == 'hay': hay(d, 4, 9, 20, True); d.rectangle([4, 14, 24, 17], fill=WD, outline=K)
        if kind == 'pond': d.ellipse([4, 9, 24, 17], fill=MUD, outline=K); d.ellipse([10, 11, 14, 13], fill=OR); d.ellipse([16, 12, 20, 14], fill=GR2)
    return f
for k in ('water', 'food', 'litter', 'pad', 'hay', 'pond'): piece(f'bub_{k}', 29, 28, bub(k))

# ---------- top-down (home map)
def td_bowl(d, x, y, fill, fill2, full):
    d.ellipse([x, y + 2, x + 9, y + 8], fill=RD2, outline=K); d.ellipse([x, y, x + 9, y + 6], fill=RD, outline=K)
    if full: d.ellipse([x + 2, y + 1, x + 7, y + 4], fill=fill); d.point((x + 3, y + 2), fill=fill2)
    else: d.ellipse([x + 2, y + 1, x + 7, y + 4], fill=RD2)
for full in (0, 1):
    piece(f'td_bowl_w{full}', 10, 9, lambda d, im, full=full: td_bowl(d, 0, 0, BL, BL2, full))
    piece(f'td_bowl_f{full}', 10, 9, lambda d, im, full=full: td_bowl(d, 0, 0, YE, YE2, full))
piece('td_bed', 16, 13, lambda d, im: (d.ellipse([0, 2, 15, 12], fill=PK2, outline=K), d.ellipse([0, 0, 15, 10], fill=PK, outline=K), d.ellipse([3, 2, 12, 8], fill=(252, 220, 228))))
def td_hay(d, im, fresh):
    c1, c2 = (YE, YE2) if fresh else (OLD, OLD2)
    d.rectangle([0, 2, 16, 11], fill=WD2, outline=K); d.rectangle([0, 0, 16, 8], fill=WD, outline=K); d.rectangle([2, 1, 14, 6], fill=c1)
    for i in range(3, 14, 3): d.line([(2 + i - 2, 2), (2 + i - 1, 5)], fill=c2)
piece('td_hay1', 17, 12, lambda d, im: td_hay(d, im, True)); piece('td_hay0', 17, 12, lambda d, im: td_hay(d, im, False))
def td_litter(d, im, clean):
    d.rectangle([0, 2, 14, 11], fill=GY2, outline=K); d.rectangle([0, 0, 14, 8], fill=GY, outline=K); d.rectangle([2, 2, 12, 6], fill=SA)
    if not clean: d.rectangle([4, 3, 5, 4], fill=BR); d.rectangle([9, 4, 10, 5], fill=BR)
piece('td_litter1', 15, 12, lambda d, im: td_litter(d, im, True)); piece('td_litter0', 15, 12, lambda d, im: td_litter(d, im, False))
def td_pond(d, im, clean):
    d.ellipse([0, 2, 15, 12], fill=GY2, outline=K); d.ellipse([0, 0, 15, 10], fill=GY, outline=K); d.ellipse([2, 1, 13, 8], fill=BL if clean else MUD)
    d.ellipse([4, 3, 7, 5], fill=GR2)
    if not clean: d.ellipse([9, 4, 11, 5], fill=OR); d.point((6, 6), fill=(190, 120, 60))
piece('td_pond1', 16, 13, lambda d, im: td_pond(d, im, True)); piece('td_pond0', 16, 13, lambda d, im: td_pond(d, im, False))
def td_pad(d, im, clean):
    d.rectangle([0, 0, 15, 10], fill=PAD, outline=K); d.rectangle([2, 2, 13, 8], outline=PAD2)
    if not clean: d.rectangle([5, 3, 7, 5], fill=PEE); d.rectangle([9, 5, 11, 6], fill=PEE)
piece('td_pad1', 16, 11, lambda d, im: td_pad(d, im, True)); piece('td_pad0', 16, 11, lambda d, im: td_pad(d, im, False))

# ---------- iso (the office desk corner): full 70x40 layers, so every piece is drawn at the same spot
def iso_layer(fn):
    def f(d, im): fn(d)
    return f
def iso_bowl2(d, cx, cy, fill, fill2, full):
    iso_bowl(d, cx, cy, fill, fill2)
    if not full: d.ellipse([cx - 5, cy - 4, cx + 5, cy], fill=RD)
for full in (0, 1):
    piece(f'iso_bowl_w{full}', 70, 40, iso_layer(lambda d, full=full: iso_bowl2(d, 13, 23, BL, BL2, full)))
    piece(f'iso_bowl_f{full}', 70, 40, iso_layer(lambda d, full=full: iso_bowl2(d, 26, 30, YE, YE2, full)))
def iso_clean(kind, clean):
    def f(d):
        if kind == 'litter':
            Pp = iso_box(d, 34, 11, 16, 11, 4, GY, GY2, GY3, SA)
            if not clean:
                for (a, b) in [(5, 4), (10, 6)]: x, y = Pp(a, b, 4); d.ellipse([x - 1.5, y - 1, x + 1.5, y + 1], fill=BR)
            sx, sy = Pp(14, 9, 4); d.line([(sx, sy), (sx + 5, sy - 6)], fill=BR, width=1)
        if kind == 'hay':
            Pp = iso_box(d, 34, 11, 16, 11, 4, WD, WD2, BR, YE if clean else OLD)
            for i in range(2, 15, 2): x, y = Pp(i, 5 + (i % 4) - 1, 4); d.line([(x, y), (x + 1, y - 2)], fill=YE2 if clean else OLD2)
        if kind == 'pond':
            cx, cy = 42, 20
            d.ellipse([cx - 11, cy - 3, cx + 11, cy + 8], fill=GY2, outline=K); d.rectangle([cx - 10, cy, cx + 10, cy + 3], fill=GY2)
            d.ellipse([cx - 11, cy - 6, cx + 11, cy + 4], fill=GY, outline=K); d.ellipse([cx - 9, cy - 5, cx + 9, cy + 3], fill=BL if clean else MUD)
            d.ellipse([cx - 4, cy - 3, cx, cy - 1], fill=GR2); d.line([(cx - 7, cy - 4), (cx - 3, cy - 4)], fill=W)
            if not clean: d.ellipse([cx + 3, cy - 1, cx + 7, cy + 1], fill=OR); d.ellipse([cx - 7, cy, cx - 4, cy + 1], fill=(190, 120, 60))
        if kind == 'pad':
            Q = lambda a, b: (34 + a - b, 11 + (a + b) / 2)
            d.polygon([Q(0, 0), Q(16, 0), Q(16, 12), Q(0, 12)], fill=PAD, outline=K)
            d.polygon([Q(2, 2), Q(14, 2), Q(14, 10), Q(2, 10)], outline=PAD2)
            if not clean:
                for (a, b) in [(6, 5), (10, 7)]: x, y = Q(a, b); d.ellipse([x - 1.5, y - 1, x + 1.5, y + 1], fill=PEE)
    return f
for kind in ('litter', 'hay', 'pond', 'pad'):
    for clean in (0, 1): piece(f'iso_{kind}{clean}', 70, 40, iso_layer(iso_clean(kind, clean)))

# ---------- pack (simple shelf packing)
order = sorted(P.items(), key=lambda kv: -kv[1].height)
W = 512; x = y = rowh = 0; rects = {}
for name, im in order:
    if x + im.width > W: x = 0; y += rowh + 1; rowh = 0
    rects[name] = [x, y, im.width, im.height]; x += im.width + 1; rowh = max(rowh, im.height)
atlas = Image.new('RGBA', (W, y + rowh + 1), (0, 0, 0, 0))
for name, im in P.items(): atlas.paste(im, tuple(rects[name][:2]))
atlas.save('/home/claude/game/public/assets/pet/care.png'); json.dump(rects, open('/home/claude/game/public/assets/pet/care.json', 'w'))
print(atlas.size, len(rects))
# the bubbles also as their own little files (the desk view shows them as plain images)
for k in ('water', 'food', 'litter', 'pad', 'hay', 'pond'): P[f'bub_{k}'].save(f'/home/claude/game/public/assets/pet/bub_{k}.png')
