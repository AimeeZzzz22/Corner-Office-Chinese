# Home map: the pet's old bed by the living-room rug goes (floor and rug edge painted back from the rows below), and the
# tiles under its new things (bed by the foot of your bed, bowls in the kitchen corner, litter box or pond in the
# bathroom corner) can't be walked on. The game draws the things themselves (they change: full, empty, needs cleaning).
import json
from PIL import Image
A = '/home/claude/game/public/assets/'
im = Image.open(A + 'office_home.png'); mode = im.mode; im = im.convert('RGB')
x0, y0, x1, y1 = 366, 120, 385, 136          # map px around the old bed (it was at 368-382 x 122-134)
im.paste(im.crop((x0 * 3, (y0 + 16) * 3, x1 * 3, (y1 + 16) * 3)), (x0 * 3, y0 * 3)); im.convert(mode).save(A + 'office_home.png')
m = json.load(open(A + 'office_home.json')); L = [list(r) for r in m['labels']]
assert L[8][23] == 'S'; L[8][23] = '.'        # the old bed's tile is floor again
for x, y in [(12, 12), (13, 12), (22, 17), (23, 17), (11, 17)]: assert L[y][x] == '.', (x, y, L[y][x]); L[y][x] = 'S'
m['labels'] = [''.join(r) for r in L]
json.dump(m, open(A + 'office_home.json', 'w'), separators=(',', ':'))
