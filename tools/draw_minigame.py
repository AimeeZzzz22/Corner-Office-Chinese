# The first mini-game's scenes, following the November design screens (assets/edited/minigames/mini1_*):
# Closet Rush (Stitchlight): the sample closet, a clothes rail, two dress forms, three wicker crates, a phone on a table.
# Bug Triage (Moonpuff): a wall, a big monitor (the Bugboard app is drawn by the game on top of its screen), a desk.
# Drawn at 320x180 and scaled 4x to 1280x720. Also the garments on hangers (garments.png, 16x24 each, 4x).
from PIL import Image, ImageDraw
import os, random
W, H, K = 320, 180, 4
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'mini')
os.makedirs(OUT, exist_ok=True)
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
INK = hx('#3b2f2a')

def closet():
    im = Image.new('RGBA', (W, H), hx('#f4efe2')); d = ImageDraw.Draw(im)
    # the top of the wall: three thin dark lines
    for y in (0, 5, 10): d.line([(0, y), (W, y)], fill=hx('#3d3a4a'))
    for y in (1, 6): d.rectangle((0, y, W, y + 3), fill=hx('#ffffff'))
    # baseboard, then the floor: a woven golden floor
    d.rectangle((0, 37, W, 42), fill=hx('#cfcac1')); d.line([(0, 37), (W, 37)], fill=hx('#e4e0d8')); d.line([(0, 42), (W, 42)], fill=hx('#a9a399'))
    base, dk, lt = hx('#d6ad66'), hx('#c39853'), hx('#e2bd7a')
    for by in range(43, H, 8):
        for bx in range(0, W, 8):
            horiz = ((bx // 8) + (by // 8)) % 2 == 0
            for k in range(0, 8, 2):
                if horiz: d.line([(bx, by + k), (bx + 7, by + k)], fill=lt); d.line([(bx, by + k + 1), (bx + 7, by + k + 1)], fill=base)
                else: d.line([(bx + k, by), (bx + k, by + 7)], fill=lt); d.line([(bx + k + 1, by), (bx + k + 1, by + 7)], fill=base)
            d.line([(bx, by + 7), (bx + 7, by + 7)], fill=dk); d.line([(bx + 7, by), (bx + 7, by + 7)], fill=dk)
    # pictures on the wall: two dress sketches and a mirror
    for (x0, col) in ((112, '#e9a3b3'), (186, '#8fb6e6')):
        d.rectangle((x0, 16, x0 + 15, 33), fill=hx('#a27a55')); d.rectangle((x0 + 1, 17, x0 + 14, 32), fill=hx('#fbf8f1'))
        c = hx(col); d.rectangle((x0 + 6, 19, x0 + 9, 21), fill=c); d.rectangle((x0 + 7, 22, x0 + 8, 30), fill=c); d.rectangle((x0 + 5, 21, x0 + 10, 22), fill=c)
    d.rectangle((151, 14, 165, 35), fill=hx('#5f6475')); d.rectangle((152, 15, 164, 34), fill=hx('#9aa1b4')); d.rectangle((153, 16, 163, 33), fill=hx('#c9e2f2'))
    for k in range(4): d.line([(155 + k, 30 - k * 3), (160 + k, 22 - k * 3)], fill=hx('#eef7fc'))
    # the clothes rail
    d.rectangle((40, 40, 42, 54), fill=hx('#7a4f2e')); d.rectangle((258, 40, 260, 54), fill=hx('#7a4f2e'))
    d.rectangle((40, 52, 260, 54), fill=hx('#8a5a35')); d.line([(41, 52), (259, 52)], fill=hx('#b07a4c'))
    # two dress forms (black and pink) on wooden stands
    for (x0, body, light) in ((8, '#2e2c36', '#4a4756'), (24, '#f0a8b8', '#f8cdd6')):
        b, l = hx(body), hx(light)
        d.rectangle((x0 + 4, 78, x0 + 8, 80), fill=hx('#3b2f2a')); d.rectangle((x0 + 5, 77, x0 + 7, 78), fill=hx('#3b2f2a'))
        d.polygon([(x0 + 2, 81), (x0 + 10, 81), (x0 + 11, 86), (x0 + 10, 92), (x0 + 11, 100), (x0 + 1, 100), (x0 + 2, 92), (x0 + 1, 86)], fill=b, outline=INK)
        d.rectangle((x0 + 2, 81, x0 + 10, 83), fill=hx('#e8d5bc')); d.line([(x0 + 3, 84), (x0 + 3, 98)], fill=l)
        d.line([(x0 + 6, 101), (x0 + 6, 106)], fill=hx('#6b4a33')); d.line([(x0 + 6, 106), (x0 + 1, 110)], fill=hx('#6b4a33')); d.line([(x0 + 6, 106), (x0 + 11, 110)], fill=hx('#6b4a33')); d.line([(x0 + 6, 106), (x0 + 6, 110)], fill=hx('#6b4a33'))
    # three wicker crates (the game puts each designer's label above its crate)
    for (x0, band) in ((22, '#e0566a'), (106, '#4f8fd6'), (190, '#66b35e')):
        r = random.Random(x0)
        for k in range(5): d.rectangle((x0 + 4 + k * 10, 128, x0 + 11 + k * 10, 131), fill=hx(r.choice(['#f2a7b8', '#8fb6e6', '#a6d39a', '#f3dfa0', '#f5f1ea'])))
        d.rectangle((x0, 131, x0 + 57, 167), fill=hx('#e8c48a'), outline=hx('#5a4632'))
        d.rectangle((x0, 131, x0 + 57, 135), fill=hx(band), outline=hx('#5a4632'))
        for gx in range(x0 + 5, x0 + 57, 6): d.line([(gx, 136), (gx, 166)], fill=hx('#cfa66c'))
        for gy in range(140, 167, 5): d.line([(x0 + 1, gy), (x0 + 56, gy)], fill=hx('#cfa66c'))
        d.line([(x0 + 1, 166), (x0 + 56, 166)], fill=hx('#c79a5e'))
    # a small table with the phone
    d.rectangle((270, 108, 312, 111), fill=hx('#a8743f'), outline=hx('#6b4a33'))
    for lx in (274, 307): d.rectangle((lx, 112, lx + 1, 150), fill=hx('#8a5a35'))
    d.rectangle((280, 96, 304, 108), fill=hx('#e9707f'), outline=hx('#8a3a48')); d.rectangle((283, 92, 301, 96), fill=hx('#e9707f'), outline=hx('#8a3a48'))
    for k in range(3): d.rectangle((284 + k * 6, 100, 287 + k * 6, 103), fill=hx('#fbe9ec'))
    return im

def bugroom():
    im = Image.new('RGBA', (W, H), hx('#c8d8ec')); d = ImageDraw.Draw(im)
    for y in range(4, 140, 6): d.line([(0, y), (W, y)], fill=hx('#b8cbe3'))
    # framed pictures: a moon, a little robot
    d.rectangle((6, 37, 23, 57), fill=hx('#2b3142')); d.rectangle((8, 39, 21, 55), fill=hx('#243a6b'))
    d.ellipse((10, 41, 17, 49), fill=hx('#f4d35e')); d.ellipse((12, 40, 19, 47), fill=hx('#243a6b')); d.rectangle((9, 52, 20, 53), fill=hx('#5fa0e8'))
    d.rectangle((296, 37, 313, 57), fill=hx('#2b3142')); d.rectangle((298, 39, 311, 55), fill=hx('#f7dcc2'))
    d.rectangle((300, 42, 309, 43), fill=hx('#e05a5a')); d.rectangle((300, 45, 309, 52), fill=hx('#8fd0b0')); d.point((302, 47), fill=hx('#2b3142')); d.point((306, 47), fill=hx('#2b3142'))
    # the desk
    d.rectangle((0, 140, W, H), fill=hx('#8f6a4c')); d.rectangle((0, 140, W, 143), fill=hx('#b48562')); d.line([(0, 144), (W, 144)], fill=hx('#6f5038'))
    for x in range(-40, W, 22): d.line([(x, 179), (x + 40, 145)], fill=hx('#82603f'))
    # the monitor (the game draws the app on its screen)
    d.rounded_rectangle((37, 23, 283, 140), radius=8, fill=hx('#2e3445'), outline=hx('#1f2330'))
    d.rounded_rectangle((39, 25, 281, 138), radius=7, outline=hx('#3c4356'))
    d.rectangle((44, 30, 276, 134), fill=hx('#f4f6fb'))
    d.rectangle((145, 140, 175, 149), fill=hx('#4a5068')); d.rounded_rectangle((125, 148, 195, 154), radius=3, fill=hx('#3d4357'), outline=hx('#1f2330'))
    # things on the desk: a snack plate, a controller, a keyboard, a can, the office cat asleep
    d.rectangle((16, 162, 37, 174), fill=hx('#7a6a5c')); d.rectangle((17, 163, 36, 172), fill=hx('#f1e4c8')); d.ellipse((21, 165, 32, 171), fill=hx('#f4c542')); d.point((24, 167), fill=hx('#e05a5a')); d.point((29, 168), fill=hx('#e05a5a'))
    d.rounded_rectangle((78, 166, 95, 178), radius=3, fill=hx('#eef1f7'), outline=hx('#5a5f70')); d.rectangle((80, 168, 82, 170), fill=hx('#5a5f70')); d.point((92, 169), fill=hx('#e05a5a')); d.point((90, 171), fill=hx('#5fa0e8'))
    d.rectangle((80, 176, 82, 179), fill=hx('#5a5f70')); d.rectangle((91, 176, 93, 179), fill=hx('#5a5f70'))
    d.rectangle((135, 168, 158, 177), fill=hx('#2b2f3c'), outline=hx('#1a1d26'))
    for k, c in enumerate(['#e05a5a', '#f4a742', '#f4d35e', '#7cc36a', '#5fa0e8', '#9a7ee0', '#e05a5a', '#f4a742']): d.rectangle((137 + k * 3, 171, 138 + k * 3, 172), fill=hx(c))
    d.rectangle((228, 156, 236, 172), fill=hx('#8fd8a0'), outline=hx('#3c5a48')); d.rectangle((229, 156, 235, 158), fill=hx('#c9d1d9')); d.rectangle((231, 163, 233, 166), fill=hx('#2b3142'))
    cat = [(265, 160, 290, 172)]
    d.rounded_rectangle((265, 158, 290, 172), radius=5, fill=hx('#6a6878'), outline=hx('#3d3c48'))
    d.polygon([(267, 159), (270, 152), (273, 158)], fill=hx('#6a6878'), outline=hx('#3d3c48')); d.polygon([(282, 158), (285, 152), (288, 159)], fill=hx('#6a6878'), outline=hx('#3d3c48'))
    d.line([(270, 164), (273, 164)], fill=hx('#2b2a33')); d.line([(281, 164), (284, 164)], fill=hx('#2b2a33')); d.rectangle((276, 167, 278, 169), fill=hx('#ffffff')); d.point((271, 166), fill=hx('#e9909e')); d.point((283, 166), fill=hx('#e9909e'))
    d.line([(283, 147), (287, 147)], fill=hx('#9a8ec8')); d.line([(285, 147), (285, 151)], fill=hx('#9a8ec8')); d.line([(283, 151), (287, 151)], fill=hx('#9a8ec8'))
    return im

# garments on hangers, 16x24 each: the hook and bar on top, the garment below
GARMENTS = [('slip', '#f2a7b8'), ('slip', '#f5f1ea'), ('gown', '#d8384a'), ('gown', '#5a7fd0'), ('blazer', '#33416b'), ('blazer', '#ee8f70'), ('trench', '#d9b27c'), ('skirt', '#8fcab0'), ('cardi', '#f3dfa0')]
def garments():
    sh = Image.new('RGBA', (16 * len(GARMENTS), 24), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    hook, bar = hx('#8a8f9e'), hx('#6b7080')
    for i, (kind, col) in enumerate(GARMENTS):
        o = i * 16; c = hx(col); dk = tuple(max(0, v - 40) for v in c[:3]) + (255,); lt = tuple(min(255, v + 30) for v in c[:3]) + (255,)
        d.arc((o + 6, 0, o + 10, 4), 180, 360, fill=hook); d.line([(o + 10, 2), (o + 10, 3)], fill=hook)
        d.line([(o + 8, 4), (o + 2, 7)], fill=bar); d.line([(o + 8, 4), (o + 14, 7)], fill=bar); d.line([(o + 2, 7), (o + 14, 7)], fill=bar)
        if kind == 'slip':
            d.line([(o + 5, 7), (o + 5, 10)], fill=dk); d.line([(o + 11, 7), (o + 11, 10)], fill=dk)
            d.polygon([(o + 4, 10), (o + 12, 10), (o + 13, 21), (o + 3, 21)], fill=c, outline=INK); d.line([(o + 5, 12), (o + 5, 20)], fill=lt)
        elif kind == 'gown':
            d.polygon([(o + 5, 8), (o + 11, 8), (o + 11, 12), (o + 14, 23), (o + 2, 23), (o + 5, 12)], fill=c, outline=INK)
            d.line([(o + 10, 15), (o + 11, 22)], fill=INK)
            for (x, y) in ((6, 10), (9, 13), (6, 16), (11, 19), (5, 20), (8, 21), (12, 17)): d.point((o + x, y), fill=hx('#ffffff'))
        elif kind == 'blazer':
            d.polygon([(o + 2, 8), (o + 14, 8), (o + 15, 20), (o + 1, 20)], fill=c, outline=INK)
            d.polygon([(o + 6, 8), (o + 8, 13), (o + 10, 8)], fill=hx('#f5f1ea')); d.line([(o + 8, 12), (o + 8, 20)], fill=dk)
            for (x, y) in ((6, 14), (10, 14), (6, 17), (10, 17)): d.point((o + x, y), fill=hx('#f4c542'))
        elif kind == 'trench':
            d.polygon([(o + 2, 8), (o + 14, 8), (o + 15, 23), (o + 1, 23)], fill=c, outline=INK)
            d.line([(o + 8, 9), (o + 8, 23)], fill=dk); d.rectangle((o + 2, 14, o + 14, 15), fill=hx('#a8834f')); d.point((o + 6, 11), fill=INK); d.point((o + 10, 11), fill=INK)
        elif kind == 'skirt':
            d.rectangle((o + 4, 7, o + 12, 9), fill=hx('#6b7080'))
            d.polygon([(o + 4, 10), (o + 12, 10), (o + 14, 22), (o + 2, 22)], fill=c, outline=INK)
            for x in (5, 8, 11): d.line([(o + x, 11), (o + x - (1 if x < 8 else -1 if x > 8 else 0), 21)], fill=dk)
        elif kind == 'cardi':
            d.polygon([(o + 2, 8), (o + 14, 8), (o + 15, 17), (o + 1, 17)], fill=c, outline=INK)
            d.line([(o + 8, 9), (o + 8, 17)], fill=dk)
            for y in range(10, 17, 2): d.line([(o + 3, y), (o + 13, y)], fill=lt)
            for y in (11, 14): d.point((o + 7, y), fill=INK)
    return sh

up = lambda im: im.resize((im.width * K, im.height * K), Image.NEAREST)
up(closet()).save(os.path.join(OUT, 'closet.png'))
up(bugroom()).save(os.path.join(OUT, 'bugroom.png'))
up(garments()).save(os.path.join(OUT, 'garments.png'))
print('garments', len(GARMENTS))
