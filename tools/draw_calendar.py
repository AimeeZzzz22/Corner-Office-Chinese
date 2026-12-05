# Stickers for the workout calendar (Home.tsx CalendarCard): one is stuck on each day you moved, picked by the date.
# Six 16x16 pixel stickers in a row (star, heart, flame, dumbbell, flower, lightning), each with a white sticker
# border, plus a hand-drawn red ring for today. Saved at 1x; the game scales them up with crisp pixels.
from PIL import Image, ImageDraw
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'cal')
os.makedirs(OUT, exist_ok=True)
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
INK = hx('#3b2f2a'); WH = hx('#ffffff')
def border(im):
    # a white sticker edge one pixel round the drawing, and a soft shadow pixel under it
    a = im.load(); w, h = im.size; out = Image.new('RGBA', im.size, (0, 0, 0, 0)); o = out.load()
    for y in range(h):
        for x in range(w):
            if a[x, y][3]: continue
            if any(0 <= x + dx < w and 0 <= y + dy < h and a[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): o[x, y] = WH
    out.alpha_composite(im); return out
def star():
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im)
    d.polygon([(8, 1), (10, 6), (15, 6), (11, 9), (13, 14), (8, 11), (3, 14), (5, 9), (1, 6), (6, 6)], fill=hx('#f6c945'), outline=INK)
    d.point((7, 5), fill=hx('#fff1b8')); d.point((6, 7), fill=hx('#fff1b8')); return im
def heart():
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im)
    d.polygon([(8, 14), (2, 8), (2, 4), (4, 2), (6, 2), (8, 4), (10, 2), (12, 2), (14, 4), (14, 8)], fill=hx('#ef6f86'), outline=INK)
    d.point((4, 5), fill=hx('#ffd0da')); d.point((5, 4), fill=hx('#ffd0da')); return im
def flame():
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im)
    d.polygon([(8, 1), (12, 6), (13, 10), (11, 14), (5, 14), (3, 10), (4, 7), (6, 9), (6, 5)], fill=hx('#f28a3c'), outline=INK)
    d.polygon([(8, 7), (10, 10), (10, 13), (6, 13), (6, 10)], fill=hx('#fbd25a')); return im
def dumbbell():
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im)
    d.rectangle((5, 7, 10, 8), fill=hx('#9aa3b8'), outline=INK)
    for x0 in (1, 11): d.rectangle((x0, 4, x0 + 3, 11), fill=hx('#6c8fd6'), outline=INK); d.line([(x0 + 1, 5), (x0 + 1, 9)], fill=hx('#a9c2f0'))
    return im
def flower():
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im)
    for (cx, cy) in ((8, 4), (12, 8), (8, 12), (4, 8)): d.ellipse((cx - 3, cy - 3, cx + 3, cy + 3), fill=hx('#b9a4ee'), outline=INK)
    d.ellipse((6, 6, 10, 10), fill=hx('#f6c945'), outline=INK); return im
def bolt():
    im = Image.new('RGBA', (16, 16)); d = ImageDraw.Draw(im)
    d.polygon([(9, 1), (3, 9), (7, 9), (6, 15), (13, 6), (9, 6), (11, 1)], fill=hx('#7cc77a'), outline=INK)
    d.point((8, 3), fill=hx('#c9f0b8')); return im
sheet = Image.new('RGBA', (16 * 6, 16), (0, 0, 0, 0))
for i, f in enumerate((star, heart, flame, dumbbell, flower, bolt)): sheet.alpha_composite(border(f()), (i * 16, 0))
sheet.save(os.path.join(OUT, 'stickers.png'))
ring = Image.new('RGBA', (20, 18), (0, 0, 0, 0)); d = ImageDraw.Draw(ring)
d.arc((1, 1, 18, 16), 200, 520, fill=hx('#d9465a'), width=1); d.arc((0, 2, 17, 17), 230, 470, fill=hx('#d9465a'), width=1)
ring.save(os.path.join(OUT, 'today.png'))
print('ok')
