# The home desk close-up (front view, like the bedroom desk on the home map), drawn at 320x208 and scaled 4x to
# 1280x832 like the office desk. Writes public/assets/ob/home/back.png (wall, window, curtains, sill, shelves, desk,
# lamp, drawers, floor), laptop.png (the laptop alone, drawn over things on the sill) and surfaces.png (where things
# may stand: red channel = surface number, see SURFACES in src/deskSlots.ts).
from PIL import Image, ImageDraw
import os

W, H, K = 320, 208, 4
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'ob', 'home')
os.makedirs(OUT, exist_ok=True)

C = dict(wall='#b9cdb0', stripe='#a9bfa0', trim='#f3ebdd', trim2='#e9e1d2', trimln='#cfc5b2',
         frame='#8a6f5c', frameD='#5a4a44', frameL='#a88a72', sky1='#bfe3f3', sky2='#9fd0ea', cloud='#ffffff',
         cur='#e8c7a0', curL='#eed6ba', curD='#d6b088', rod='#6d5a4e',
         top='#e2c79d', grain='#d8bb8f', edge='#c4a376', edgeL='#efdcb9', wood='#6e4630', woodL='#8a5a3e',
         shelf='#d9b98a', shelfF='#b98f62',
         carpet='#b9a383', carpetD='#a68e70', carpetL='#c4af90', shade='#8f7a62',
         lamp='#2d2a2a', lampL='#4a4646', bulb='#f5d77a',
         lap='#b9bec8', lapD='#6d7380', lapK='#9aa0ac', bezel='#262b35', scr='#8fd0f0', scrL='#c9ecfb')

def fill(d, box, c): d.rectangle(box, fill=C[c] if c in C else c)

def back():
    im = Image.new('RGBA', (W, H), C['wall']); d = ImageDraw.Draw(im)
    # wall stripes, crown trim
    for x in range(4, W, 10): fill(d, (x, 0, x, 112), 'stripe')
    fill(d, (0, 0, W, 2), 'trim'); fill(d, (0, 3, W, 3), 'trimln')
    # wainscot under the window, down to the desk
    fill(d, (0, 96, W, 112), 'trim'); fill(d, (0, 96, W, 97), 'trim2'); fill(d, (0, 98, W, 98), 'trimln')
    for x in range(12, W, 24): fill(d, (x, 100, x, 112), 'trim2')
    # window: frame, glass in four panes, a sill
    fill(d, (106, 14, 214, 80), 'frameD'); fill(d, (107, 15, 213, 79), 'frame'); fill(d, (107, 15, 213, 15), 'frameL')
    for (x0, x1) in ((110, 158), (162, 210)):
        for (y0, y1) in ((18, 45), (49, 76)):
            fill(d, (x0, y0, x1, y1), 'sky2'); fill(d, (x0, y0, x1, y0 + (y1 - y0) * 2 // 5), 'sky1')
    fill(d, (159, 18, 161, 76), 'frame'); fill(d, (110, 46, 210, 48), 'frame')
    for (x, y, w) in ((120, 24, 8), (126, 26, 4), (178, 56, 10), (186, 58, 5), (140, 60, 6)): fill(d, (x, y, x + w, y), 'cloud')
    fill(d, (198, 20, 198, 26), 'cloud'); fill(d, (196, 22, 196, 24), 'cloud')
    # sill: a top you can put things on, and its front edge
    fill(d, (100, 80, 220, 86), 'trim'); fill(d, (100, 80, 220, 80), 'trimln')
    fill(d, (99, 86, 221, 89), 'trim2'); fill(d, (99, 90, 221, 90), 'trimln'); fill(d, (99, 81, 99, 89), 'trimln'); fill(d, (221, 81, 221, 89), 'trimln')
    # curtain rod and curtains
    fill(d, (84, 8, 236, 9), 'rod'); fill(d, (82, 7, 84, 10), 'rod'); fill(d, (236, 7, 238, 10), 'rod')
    for x0 in (88, 214):
        fill(d, (x0, 10, x0 + 17, 92), 'cur')
        for k in (2, 8, 14): fill(d, (x0 + k, 12, x0 + k + 1, 90), 'curL')
        for k in (5, 11): fill(d, (x0 + k, 12, x0 + k, 90), 'curD')
        fill(d, (x0, 91, x0 + 17, 92), 'curD')
        for k in range(0, 18, 4): fill(d, (x0 + k, 10, x0 + k + 1, 11), 'rod')   # rings
    # two wall shelves
    for x0 in (12, 240):
        fill(d, (x0, 39, x0 + 68, 46), 'shelf'); fill(d, (x0 + 1, 39, x0 + 67, 39), 'shelfF')
        fill(d, (x0, 47, x0 + 68, 50), 'shelfF'); fill(d, (x0, 51, x0 + 68, 51), 'wood')
        fill(d, (x0, 39, x0, 51), 'wood'); fill(d, (x0 + 68, 39, x0 + 68, 51), 'wood')
        for bx in (x0 + 8, x0 + 58):
            d.polygon([(bx, 52), (bx + 3, 52), (bx + 3, 58)], fill=C['wood'])
    # desk top: a little narrower at the back (seen from just above), wood grain
    fill(d, (0, 112, W, 112), 'trimln')
    d.polygon([(18, 112), (302, 112), (308, 146), (12, 146)], fill=C['top'])
    fill(d, (18, 112, 302, 113), 'edge')
    for (x, y, w) in ((40, 118, 60), (150, 122, 40), (220, 117, 50), (70, 131, 80), (200, 136, 70), (30, 140, 40), (260, 128, 30)):
        fill(d, (x, y, x + w, y), 'grain')
    d.line([(18, 112), (12, 146)], fill=C['wood']); d.line([(302, 112), (308, 146)], fill=C['wood'])
    # front edge
    fill(d, (12, 147, 308, 153), 'edge'); fill(d, (12, 147, 308, 147), 'edgeL'); fill(d, (12, 154, 308, 154), 'wood')
    fill(d, (12, 147, 12, 154), 'wood'); fill(d, (308, 147, 308, 154), 'wood')
    # floor (carpet) and the shade under the desk
    fill(d, (0, 155, W, H), 'carpet')
    for y in range(158, H, 8): fill(d, (0, y, W, y), 'carpetD')
    for x in range(6, W, 12): fill(d, (x, 155, x, H), 'carpetD')
    for y in range(162, H, 16):
        for x in range(0, W, 24): fill(d, (x, y, x + 3, y + 1), 'carpetL')
    fill(d, (14, 155, 306, 168), 'shade')
    # left leg; drawers on the right
    fill(d, (16, 155, 24, 204), 'wood'); fill(d, (18, 155, 19, 202), 'woodL')
    fill(d, (232, 155, 304, 196), 'edge'); d.rectangle((232, 155, 304, 196), outline=C['wood'])
    fill(d, (233, 175, 303, 175), 'wood')
    for y in (164, 185): fill(d, (262, y, 274, y + 1), 'wood')
    fill(d, (234, 197, 238, 200), 'wood'); fill(d, (298, 197, 302, 200), 'wood')
    return im

# the default home desk lamp (black, like the one on the home map): a desk thing you can move or swap for another lamp.
# Saved as a full-size picture like the office starter things (public/assets/ob/starter/home_lamp.png); its box is printed.
def lamp():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    fill(d, (30, 125, 50, 128), 'lamp'); fill(d, (31, 125, 49, 125), 'lampL')
    fill(d, (39, 104, 40, 125), 'lamp')
    d.line([(40, 104), (46, 98)], fill=C['lamp'], width=2)
    d.polygon([(38, 89), (54, 89), (58, 100), (34, 100)], fill=C['lamp']); fill(d, (39, 90, 53, 90), 'lampL')
    fill(d, (40, 101, 52, 101), 'bulb')
    return im

def laptop():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    fill(d, (136, 72, 184, 106), 'bezel')
    fill(d, (138, 74, 182, 104), 'scr'); fill(d, (138, 74, 182, 84), 'scrL')
    d.polygon([(138, 104), (160, 92), (182, 100), (182, 104)], fill='#7cc39a')       # wallpaper: soft hills
    d.polygon([(138, 104), (138, 98), (150, 94), (170, 104)], fill='#6ab38a')
    fill(d, (172, 77, 178, 80), '#ffffff')                                            # a little cloud
    fill(d, (159, 105, 161, 105), 'lapD')
    fill(d, (134, 107, 186, 107), 'lapD')
    d.polygon([(134, 108), (186, 108), (189, 116), (131, 116)], fill=C['lap'])
    for y in (110, 112, 114): fill(d, (138, y, 182, y), 'lapK')
    fill(d, (131, 117, 189, 118), 'lapD')
    return im

# the desk chair in front (grey, like the home map's), drawn over the character's back: in front of the desk edge,
# standing on the carpet
def chair():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    o, f, l = '#3d4450', '#8e9aa8', '#a9b4c0'
    d.rounded_rectangle((141, 119, 179, 168), radius=5, fill=o)
    d.rounded_rectangle((143, 121, 177, 166), radius=4, fill=f)
    for y in range(126, 164, 5): fill(d, (147, y, 173, y), l)
    fill(d, (145, 122, 146, 164), l)
    fill(d, (135, 166, 185, 173), o); fill(d, (137, 167, 183, 171), f); fill(d, (137, 167, 183, 167), l)   # the seat's back edge
    fill(d, (157, 174, 163, 188), o); fill(d, (159, 174, 160, 187), l)
    d.line([(160, 189), (140, 196)], fill=o, width=3); d.line([(160, 189), (180, 196)], fill=o, width=3); fill(d, (158, 189, 162, 197), o)
    for x in (138, 180, 159): fill(d, (x - 1, 197, x + 2, 199), o)
    return im

# where things may stand: the surface numbers of SURFACES in src/deskSlots.ts
#   1 desk-l, 2 desk-r, 3 upper-l (windowsill), 4 upper-r (windowsill), 5 shelf-lt, 7 shelf-rt
def surfaces():
    im = Image.new('RGB', (W, H), (0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle((16, 113, 133, 146), fill=(1, 0, 0))
    d.rectangle((190, 113, 252, 146), fill=(2, 0, 0))
    d.rectangle((107, 80, 135, 86), fill=(3, 0, 0))
    d.rectangle((186, 80, 213, 86), fill=(4, 0, 0))
    d.rectangle((13, 39, 79, 46), fill=(5, 0, 0))
    d.rectangle((241, 39, 307, 46), fill=(7, 0, 0))
    return im

up = lambda im: im.resize((W * K, H * K), Image.NEAREST)
up(back()).save(os.path.join(OUT, 'back.png'))
lp = up(laptop()); bb = lp.getbbox(); lp.crop(bb).save(os.path.join(OUT, 'laptop.png')); print('laptop at', bb[:2])
lm = up(lamp()); lm.save(os.path.join(OUT, '..', 'starter', 'home_lamp.png')); print('lamp box', lm.getbbox())
up(chair()).save(os.path.join(OUT, 'front.png'))
up(surfaces()).save(os.path.join(OUT, 'surfaces.png'))
