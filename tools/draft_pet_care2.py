# Draft v2 of the pet-care scenes and the office corner (for Aimee to look at before building).
# Scenes: 128x80 art px, a 3/4 view room (wall with wainscot, window light on the floor, a feeding mat), drawn 3x.
from PIL import Image, ImageDraw, ImageFont
import math
PETS = '/home/claude/game/public/assets/ob/pets/'
K = (59, 47, 42)
WALL, WALL2 = (247, 238, 222), (240, 229, 209)
WAIN, WAIN2, RAIL = (228, 207, 176), (214, 190, 154), (186, 146, 104)
FL, FL2, FL3 = (205, 158, 110), (186, 138, 92), (216, 172, 126)
PK, PK2, PK3 = (246, 182, 196), (222, 136, 158), (252, 214, 222)
TE, TE2, TE3 = (106, 190, 178), (66, 146, 136), (170, 226, 214)
BL, BL2, BL3 = (126, 196, 238), (78, 148, 210), (214, 240, 252)
RD, RD2, RD3 = (236, 106, 128), (196, 70, 98), (250, 170, 182)
WB, WB2, WB3 = (110, 176, 228), (68, 124, 192), (178, 216, 244)   # the water bowl
YE, YE2 = (242, 193, 78), (196, 140, 48)
KB, KB2 = (176, 112, 62), (132, 80, 44)
KR, KR2, KR3 = (214, 176, 126), (184, 144, 96), (236, 206, 160)
GY, GY2, GY3 = (214, 218, 228), (168, 174, 192), (128, 134, 154)
SA, SA2 = (238, 218, 178), (220, 196, 150)
BR, BR2 = (138, 96, 62), (108, 72, 44)
W = (255, 252, 244)
FW, FH, S = 96, 60, 4

def room(d, im):
    d.rectangle([0, 0, FW, FH], fill=WALL)
    for x in range(4, FW, 8): d.line([(x, 0), (x, 23)], fill=WALL2)
    d.rectangle([0, 24, FW, 32], fill=WAIN); [d.line([(x, 25), (x, 31)], fill=WAIN2) for x in range(6, FW, 12)]
    d.line([(0, 23), (FW, 23)], fill=RAIL); d.line([(0, 24), (FW, 24)], fill=(206, 170, 128))
    d.rectangle([0, 32, FW, 34], fill=(196, 160, 118)); d.line([(0, 34), (FW, 34)], fill=K)
    d.rectangle([0, 35, FW, FH], fill=FL)
    y, gap = 37, 3
    while y < FH: d.line([(0, y), (FW, y)], fill=FL2); y += gap; gap += 1
    for i, y in enumerate((37, 40, 44, 49, 55)):
        for x in range((i * 17) % 30, FW, 30): d.point((x, y + 1), fill=FL2); d.point((x, y + 2), fill=FL2)
    d.rectangle([62, 4, 82, 19], fill=W, outline=K); d.rectangle([64, 6, 80, 17], fill=(196, 228, 246)); d.line([(72, 6), (72, 17)], fill=K); d.line([(64, 11), (80, 11)], fill=K)
    d.line([(65, 7), (68, 7)], fill=W); d.line([(74, 13), (76, 13)], fill=W)
    d.rectangle([58, 2, 86, 3], fill=BR); d.polygon([(58, 4), (62, 4), (61, 21), (57, 21)], fill=PK3, outline=PK2); d.polygon([(82, 4), (86, 4), (87, 21), (83, 21)], fill=PK3, outline=PK2)
    lay = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    ld.polygon([(56, 36), (76, 36), (68, 59), (44, 59)], fill=(255, 240, 200, 60)); im.alpha_composite(lay)
    d.rectangle([14, 6, 24, 16], fill=(240, 222, 190), outline=K); d.rectangle([16, 8, 22, 14], fill=PK3)
    for (x, y) in ((17, 9), (19, 8), (21, 9)): d.point((x, y), fill=PK2)
    d.rectangle([18, 11, 20, 13], fill=PK2)

def shadow(im, cx, cy, rx, ry, a=55):
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(lay).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(60, 36, 20, a)); im.alpha_composite(lay)

def mat(d, x, y, w=38):   # a feeding mat lying on the floor
    d.rounded_rectangle([x, y, x + w, y + 7], 3, fill=PK, outline=PK2)
    d.rounded_rectangle([x + 2, y + 2, x + w - 2, y + 5], 2, outline=PK3)

def bowl(d, im, x, y, col, fill=None, level=0.0, glow=False):
    """3/4 view bowl, 16 wide, 8 tall. level 0..1: how full."""
    c1, c2, c3 = col
    shadow(im, x + 8, y + 8, 9, 2)
    d.ellipse([x, y + 3, x + 15, y + 9], fill=c2, outline=K)
    d.rectangle([x + 1, y + 3, x + 14, y + 6], fill=c1)
    d.line([(x, y + 3), (x, y + 6)], fill=K); d.line([(x + 15, y + 3), (x + 15, y + 6)], fill=K)
    d.ellipse([x, y, x + 15, y + 6], fill=c3, outline=K)
    d.ellipse([x + 2, y + 1, x + 13, y + 5], fill=c2)
    if glow: d.ellipse([x + 1, y, x + 14, y + 6], outline=(255, 238, 140))
    if fill and level > 0:
        f1, f2, f3 = fill; r = int(round(2 + level * 3.5))
        d.ellipse([x + 8 - r, y + 3 - max(1, r // 2) + 0, x + 7 + r, y + 3 + max(1, r // 2)], fill=f1)
        if fill == WATER: d.line([(x + 5, y + 2), (x + 7, y + 2)], fill=f3)
        else:
            for i in range(int(level * 7)): d.point((x + 4 + (i * 5) % 8, y + 2 + (i * 2) % 3), fill=f2)
WATER = (BL, BL2, BL3); FOOD = ((196, 124, 66), KB2, (226, 168, 102))

def jug(im, x, y, tilt=0):
    sp = Image.new('RGBA', (18, 18), (0, 0, 0, 0)); d = ImageDraw.Draw(sp)
    d.rounded_rectangle([4, 4, 12, 15], 2, fill=TE, outline=K)                 # body
    d.rectangle([6, 2, 10, 4], fill=TE2, outline=K)                            # neck
    d.polygon([(12, 5), (16, 3), (16, 5), (12, 8)], fill=TE, outline=K)        # spout
    d.arc([0, 5, 6, 12], 90, 270, fill=K, width=2)                             # handle
    d.line([(6, 6), (6, 12)], fill=TE3); d.rectangle([5, 12, 11, 14], fill=TE2); d.point((9, 8), fill=W)
    if tilt: sp = sp.rotate(-tilt, resample=Image.NEAREST, center=(9, 9))
    im.alpha_composite(sp, (x, y))

def stream(d, x0, y0, x1, y1, t=0):
    for i in range(0, 13):
        k = i / 12; x = x0 + (x1 - x0) * k; y = y0 + (y1 - y0) * k * k
        d.point((round(x), round(y)), fill=BL2 if (i + t) % 3 else BL); d.point((round(x) + 1, round(y)), fill=BL)
    for (sx, sy) in ((x1 - 3, y1 - 1), (x1 + 3, y1 - 2), (x1, y1 - 3)): d.point((sx, sy), fill=BL3)

def bag(im, x, y, tilt=0):
    sp = Image.new('RGBA', (18, 20), (0, 0, 0, 0)); d = ImageDraw.Draw(sp)
    d.polygon([(4, 4), (13, 4), (14, 18), (3, 18)], fill=KR, outline=K)
    d.polygon([(4, 1), (13, 1), (13, 4), (4, 4)], fill=KR2, outline=K); d.line([(5, 2), (12, 2)], fill=KR3)
    d.rectangle([5, 8, 12, 14], fill=W, outline=K)
    d.rectangle([7, 10, 10, 12], fill=(240, 150, 90)); d.point((11, 11), fill=(240, 150, 90)); d.point((8, 11), fill=K)
    d.line([(5, 5), (5, 16)], fill=KR3)
    if tilt: sp = sp.rotate(tilt, resample=Image.NEAREST, center=(9, 10))
    im.alpha_composite(sp, (x, y))

def kibble(d, pts):
    for (x, y) in pts: d.rectangle([x, y, x + 1, y + 1], fill=(196, 124, 66)); d.point((x, y), fill=(226, 168, 102))

def litter_box(d, im, x, y, clumps=()):
    shadow(im, x + 20, y + 14, 21, 3)
    d.polygon([(x, y + 4), (x + 40, y + 4), (x + 38, y + 14), (x + 2, y + 14)], fill=GY2, outline=K)   # front
    d.line([(x + 3, y + 11), (x + 37, y + 11)], fill=GY3)
    d.rectangle([x, y, x + 40, y + 5], fill=GY, outline=K)                                              # rim
    d.rectangle([x + 2, y + 1, x + 38, y + 4], fill=SA)
    for i in range(0, 36, 3): d.point((x + 3 + i, y + 2 + (i % 2)), fill=SA2)
    for cx in clumps: d.rectangle([cx, y + 1, cx + 3, y + 3], fill=BR, outline=None); d.point((cx, y + 1), fill=(170, 124, 86)); d.point((cx + 3, y + 3), fill=BR2)

def scoop(im, x, y, rot=0, carry=False):
    sp = Image.new('RGBA', (20, 20), (0, 0, 0, 0)); d = ImageDraw.Draw(sp)
    d.rounded_rectangle([2, 10, 11, 17], 2, fill=(160, 212, 200), outline=K)
    for i in range(4, 10, 2): d.line([(i, 12), (i, 15)], fill=TE2)
    d.line([(11, 11), (18, 3)], fill=K, width=3); d.line([(12, 10), (17, 4)], fill=(160, 212, 200))
    if carry: d.rectangle([5, 9, 8, 11], fill=BR)
    if rot: sp = sp.rotate(rot, resample=Image.NEAREST, center=(10, 10))
    im.alpha_composite(sp, (x, y))

def bin_(d, im, x, y, full=0):
    shadow(im, x + 7, y + 17, 8, 2)
    d.polygon([(x, y + 4), (x + 14, y + 4), (x + 13, y + 17), (x + 1, y + 17)], fill=GY2, outline=K)
    d.line([(x + 4, y + 6), (x + 4, y + 15)], fill=GY); d.line([(x + 10, y + 6), (x + 10, y + 15)], fill=GY3)
    d.rectangle([x - 1, y + 1, x + 15, y + 4], fill=GY, outline=K); d.rectangle([x + 5, y - 1, x + 9, y + 1], fill=GY3, outline=K)
    d.rectangle([x + 4, y + 17, x + 6, y + 18], fill=K)

def pet(im, kind, x, ybot, fr=0, flip=False, shade=True):
    sh = Image.open(f'{PETS}{kind}_home.png').convert('RGBA').crop((fr * 24, 0, fr * 24 + 24, 18))
    if flip: sh = sh.transpose(Image.FLIP_LEFT_RIGHT)
    if shade: shadow(im, x, ybot, 9, 2, 45)
    im.alpha_composite(sh, (x - 12, ybot - 18))

def heart(d, x, y, c=RD, c2=RD2):
    for yy, row in enumerate(['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']):
        for xx, ch in enumerate(row):
            if ch == '#': d.point((x + xx, y + yy), fill=c)
    d.point((x + 1, y + 1), fill=W); d.point((x + 5, y + 2), fill=c2); d.point((x + 4, y + 3), fill=c2)
def sparkle(d, x, y, c=(255, 236, 150)):
    for (dx, dy) in ((0, -2), (0, -1), (0, 1), (0, 2), (-2, 0), (-1, 0), (1, 0), (2, 0)): d.point((x + dx, y + dy), fill=c)
    d.point((x, y), fill=W)
def hint_hand(d, x, y, press=False):   # a pointing hand with a little pulse ring (press and hold / tap here)
    if not press:
        d.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(255, 246, 170)); d.ellipse([x - 4, y - 4, x + 4, y + 4], outline=W)
    oy = 2 if press else 0
    d.rectangle([x - 1, y + oy, x + 1, y + 5 + oy], fill=W, outline=K)
    d.rounded_rectangle([x - 3, y + 4 + oy, x + 5, y + 11 + oy], 2, fill=W, outline=K)
    d.line([(x + 1, y + 6 + oy), (x + 1, y + 8 + oy)], fill=GY2); d.line([(x + 3, y + 6 + oy), (x + 3, y + 8 + oy)], fill=GY2)
def dots(d, n, of, x, y):
    for i in range(of): d.ellipse([x + i * 6, y, x + i * 6 + 3, y + 3], fill=YE if i < n else W, outline=K)
def plus(d, x, y, txt):   # "+2" in a tiny pixel font
    G = {'+': ['.#.', '###', '.#.'], '2': ['##.', '..#', '.#.', '#..', '###'], '3': ['##.', '..#', '.#.', '..#', '##.']}
    cx = x
    for ch in txt:
        g = G[ch]; oy = 1 if ch == '+' else 0
        for yy, row in enumerate(g):
            for xx, c in enumerate(row):
                if c == '#': d.rectangle([cx + xx, y + yy + oy, cx + xx, y + yy + oy], fill=RD2)
        cx += 4

def frame():
    im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); d = ImageDraw.Draw(im); room(d, im); return im, ImageDraw.Draw(im)

ROWS = []
def scene_bowls(d, im, wl=0.0, fl=0.0, glow=False):
    mat(d, 14, 47); bowl(d, im, 17, 44, (WB, WB2, WB3), WATER if wl else None, wl, glow); bowl(d, im, 34, 44, (RD, RD2, RD3), FOOD if fl else None, fl)
# ---- water
f1, d = frame(); scene_bowls(d, f1); jug(f1, 4, 26); pet(f1, 'orange_cat', 78, 55, 0, True); hint_hand(d, 27, 26)
f2, d = frame(); scene_bowls(d, f2, 0.6, glow=True); jug(f2, 6, 22, 40); stream(d, 22, 28, 25, 46); pet(f2, 'orange_cat', 78, 55, 0, True); hint_hand(d, 12, 36, True)
f3, d = frame(); scene_bowls(d, f3, 0.9); pet(f3, 'orange_cat', 34, 54, 9, True)
heart(d, 34, 26); heart(d, 42, 21, PK, PK2); plus(d, 46, 29, '+2'); sparkle(d, 14, 40)
ROWS.append(('喂水', ['① 水壶在碗旁边，手指提示「按住」', '② 按住倒水，水位升到碗沿发亮就松手', '③ 它走过来低头喝水，冒爱心 +2'], [f1, f2, f3]))
# ---- food
f1, d = frame(); scene_bowls(d, f1, 0.9); bag(f1, 30, 12); pet(f1, 'tuxedo_cat', 78, 55, 0, True)
d.polygon([(52, 16), (55, 12), (58, 16)], fill=W, outline=K); d.polygon([(52, 28), (55, 32), (58, 28)], fill=W, outline=K); dots(d, 0, 3, 33, 6)
f2, d = frame(); scene_bowls(d, f2, 0.9, 0.55); bag(f2, 30, 16, -35); kibble(d, [(40, 37), (43, 40), (38, 41), (45, 34), (41, 31)])
d.line([(52, 16), (56, 14)], fill=K); d.line([(53, 20), (57, 19)], fill=K); pet(f2, 'tuxedo_cat', 78, 55, 0, True); dots(d, 2, 3, 33, 6)
f3, d = frame(); scene_bowls(d, f3, 0.9, 1.0); pet(f3, 'tuxedo_cat', 51, 54, 9, True)
heart(d, 50, 26); heart(d, 58, 21, PK, PK2); plus(d, 62, 29, '+2')
ROWS.append(('喂粮', ['① 粮袋在碗上方，上下箭头提示摇一摇', '② 每摇一下哗啦啦洒一把，圆点记到 2/3', '③ 碗装满，它凑过来吃，冒爱心 +2'], [f1, f2, f3]))
# ---- litter
def hook(d, x, y): d.rectangle([x, y, x + 3, y + 1], fill=BR); d.point((x + 1, y + 2), fill=K)
f1, d = frame(); litter_box(d, f1, 30, 42, (36, 46, 56)); bin_(d, f1, 78, 38); hook(d, 38, 8); scoop(f1, 30, 8)
pet(f1, 'orange_cat', 12, 57, 0); hint_hand(d, 48, 46); dots(d, 0, 3, 41, 34)
f2, d = frame(); litter_box(d, f2, 30, 42, (46, 56)); bin_(d, f2, 78, 38); hook(d, 38, 8); scoop(f2, 64, 22, -20, True)
for (x, y) in ((42, 40), (52, 33), (60, 28)): d.point((x, y), fill=W)
pet(f2, 'orange_cat', 12, 57, 0); dots(d, 1, 3, 41, 34)
f3, d = frame(); litter_box(d, f3, 30, 42); bin_(d, f3, 78, 38); hook(d, 38, 8); scoop(f3, 30, 8)
pet(f3, 'orange_cat', 50, 46, 0, shade=False); sparkle(d, 36, 44); sparkle(d, 66, 44); sparkle(d, 58, 39); heart(d, 50, 24); plus(d, 59, 27, '+3')
ROWS.append(('铲屎（狐狸、柯基、兔子、小鸭的清理也照这个风格画）', ['① 铲子挂在墙上的小钩子上，点一下小团', '② 铲子把小团送进垃圾桶，圆点 1/3', '③ 干干净净闪一闪，它跳进去转一圈 +3'], [f1, f2, f3]))

# ---- the office corner: right of the desk, on the floor along the right wall, on a mat
desk = Image.open('/home/claude/game/public/assets/ob/starter/back.png').convert('RGBA'); desk.alpha_composite(Image.open('/home/claude/game/public/assets/ob/starter/front.png').convert('RGBA'))
def iso_corner(kind):
    lay = Image.new('RGBA', (80, 50), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    Q = lambda a, b, ox=0, oy=0: (ox + a * 2 - b * 2 + 40, oy + a + b + 8)   # iso: a along the right wall (down-right), b out from it (down-left)
    def rhombus(a0, b0, a1, b1, fill, outline=K, z=0):
        d.polygon([Q(a0, b0, 0, -z), Q(a1, b0, 0, -z), Q(a1, b1, 0, -z), Q(a0, b1, 0, -z)], fill=fill, outline=outline)
    def box(a0, b0, a1, b1, h, top, left, right):
        d.polygon([Q(a0, b1), Q(a1, b1), Q(a1, b1, 0, -h), Q(a0, b1, 0, -h)], fill=left, outline=K)
        d.polygon([Q(a1, b0), Q(a1, b1), Q(a1, b1, 0, -h), Q(a1, b0, 0, -h)], fill=right, outline=K)
        rhombus(a0, b0, a1, b1, top, z=h)
    # the litter box (or pad / hay / pond) against the wall, a little off it
    if kind == 'litter': box(1, 1, 9, 7, 3, SA, GY2, GY3); d.point(Q(4, 3, 0, -3), fill=BR); d.point(Q(6, 5, 0, -3), fill=BR)
    if kind == 'pond':
        c = Q(5, 4); d.ellipse([c[0] - 10, c[1] - 4, c[0] + 10, c[1] + 6], fill=GY2, outline=K); d.ellipse([c[0] - 10, c[1] - 7, c[0] + 10, c[1] + 3], fill=GY, outline=K)
        d.ellipse([c[0] - 8, c[1] - 6, c[0] + 8, c[1] + 2], fill=BL); d.ellipse([c[0] - 3, c[1] - 4, c[0], c[1] - 2], fill=(95, 150, 80)); d.line([(c[0] + 2, c[1] - 1), (c[0] + 5, c[1] - 1)], fill=BL3)
    # the feeding mat in front of it, with the two bowls
    rhombus(3, 9, 15, 15, PK, PK2); rhombus(4, 10, 14, 14, PK, PK3)
    for (a, col, f) in ((6, (WB, WB2, WB3), BL), (11, (RD, RD2, RD3), (196, 124, 66))):
        c = Q(a, 12); d.ellipse([c[0] - 5, c[1] - 1, c[0] + 5, c[1] + 4], fill=col[1], outline=K); d.ellipse([c[0] - 5, c[1] - 3, c[0] + 5, c[1] + 2], fill=col[2], outline=K); d.ellipse([c[0] - 3, c[1] - 2, c[0] + 3, c[1] + 1], fill=f)
    return lay
corner = []
for kind, lb in (('litter', '猫、狐狸：猫砂盆贴墙，前面一块喂食垫放两个碗'), ('pond', '小鸭、青蛙：换成小水盆（柯基尿垫、兔子干草同一个位置）')):
    o = desk.copy(); lay = iso_corner(kind).resize((320, 200), Image.NEAREST); o.alpha_composite(lay, (1004, 552))
    corner.append((lb, o.crop((700, 430, 1280, 832)).convert('RGB')))

# ---- layout
FONT = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 22, index=2)
SMALL = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 17, index=2)
fw, fh = FW * S, FH * S; gap = 16; pad = 24; rowH = fh + 84
cw = corner[0][1].width; ch = corner[0][1].height
out = Image.new('RGB', (pad * 2 + 3 * fw + 2 * gap, 70 + 40 + ch + 50 + len(ROWS) * rowH), (255, 250, 240)); D = ImageDraw.Draw(out)
D.text((pad, 18), '宠物照顾 · 第二版草稿', font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 28, index=2), fill=K)
y = 70; D.text((pad, y), '办公室：放到桌子右边和右墙之间的空地上（不再压着抽屉柜）', font=FONT, fill=K); y += 38
for i, (lb, im) in enumerate(corner):
    x = pad + i * (cw + gap); out.paste(im, (x, y)); D.text((x, y + ch + 6), lb, font=SMALL, fill=(93, 82, 76))
y += ch + 50
for title, caps, frames in ROWS:
    D.text((pad, y), title, font=FONT, fill=K)
    for i, f in enumerate(frames):
        x = pad + i * (fw + gap); out.paste(f.convert('RGB').resize((fw, fh), Image.NEAREST), (x, y + 34)); D.rectangle([x - 1, y + 33, x + fw, y + 34 + fh], outline=K, width=3)
        D.text((x + 2, y + 42 + fh), caps[i], font=SMALL, fill=(93, 82, 76))
    y += rowH
out.save('/mnt/user-data/outputs/pet_care_v2_draft.png'); print(out.size)
