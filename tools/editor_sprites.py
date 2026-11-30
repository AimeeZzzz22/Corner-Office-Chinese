# Cuts the dorm furniture out as transparent sprites for the layout editor (/home/claude/editor), plus the empty
# floor, by running build_dorm.py with its outputs sent to /tmp and recording each put() (see dorm_furniture.put).
# Writes /home/claude/editor/dorm_items.json: the floor image and, per item, its box in interior tiles (0.25 steps)
# and its sprite (a data URI at 16 px a tile) with the sprite's offset from the box.
import json, io, base64
from PIL import Image
src = open('/home/claude/game/tools/build_dorm.py').read().replace('/home/claude/game/public/assets/', '/tmp/edexport_')
src = src.replace("exec(open('/home/claude/game/tools/dorm_furniture.py').read())",
                  "img.save('/tmp/ed_floor.png'); exec(open('/home/claude/game/tools/dorm_furniture.py').read())")
g = {'_REC': [], '__name__': 'export'}
exec(src, g)
rec, IX, IY = g['_REC'], g['IX'], g['IY']
# name, kind, face, the pieces that make it (indices into the put() order)
ITEMS = [
  ('床边地毯', 'rug', 'none', [0]), ('客厅地毯', 'rug', 'none', [1]), ('厨房地垫', 'rug', 'none', [2]), ('门垫', 'rug', 'none', [3]), ('浴室垫', 'rug', 'none', [4]),
  ('书桌', 'wood', 'down', [5]), ('书桌椅', 'fabric', 'up', [6]), ('洗衣篮', 'wood', 'none', [7]), ('穿衣镜', 'wood', 'down', [8]),
  ('衣柜', 'wood', 'down', [9]), ('双人床', 'fabric', 'left', [10]), ('床头柜+台灯', 'wood', 'down', [11, 12]), ('绿植', 'plant', 'none', [13]),
  ('哑铃', 'appliance', 'none', [14]), ('瑜伽垫（卷起）', 'fabric', 'none', [15]), ('书架', 'wood', 'down', [16]), ('电视+电视柜', 'wood', 'down', [17]),
  ('棕榈', 'plant', 'none', [18]), ('茶几', 'wood', 'none', [19]), ('三人沙发', 'fabric', 'up', [20]), ('边几+台灯', 'wood', 'none', [21, 22]),
  ('猫窝', 'fabric', 'none', [23]), ('豆袋沙发', 'fabric', 'none', [24]), ('落地灯', 'wood', 'none', [25]),
  ('橱柜 水槽 灶台', 'wood', 'down', [27, 28, 29, 30, 31]), ('冰箱', 'appliance', 'down', [32]), ('小圆桌', 'wood', 'none', [33]),
  ('椅子', 'wood', 'right', [34]), ('椅子', 'wood', 'left', [35]), ('垃圾桶', 'appliance', 'none', [36]), ('绿植', 'plant', 'none', [37]),
  ('淋浴间', 'appliance', 'down', [38]), ('马桶', 'appliance', 'down', [39]), ('洗手台+镜子', 'appliance', 'down', [40]), ('洗衣机', 'appliance', 'up', [41]),
  ('鞋柜', 'wood', 'right', [42]), ('雨伞桶', 'appliance', 'none', [43]),
]
q = lambda v: round(v * 4) / 4
def uri(im):
  b = io.BytesIO(); im.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
out = []
for name, kind, face, parts in ITEMS:
  boxes = []
  for i in parts:
    im, x, y = rec[i]; bb = im.getbbox()
    boxes.append((x - IX + bb[0], y - IY + bb[1], x - IX + bb[2], y - IY + bb[3]))
  x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes); x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
  spr = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0))
  for i in parts:
    im, x, y = rec[i]; spr.alpha_composite(im, (x - IX - x0, y - IY - y0))
  # the box: what it covers on the floor plan, in tiles, kept inside the room
  bx0, by0 = max(0, q(x0 / 16)), max(0, q(y0 / 16)); bx1, by1 = min(16, q(x1 / 16)), min(12, q(y1 / 16))
  out.append(dict(name=name, kind=kind, face=face, x=bx0, y=by0, w=max(0.5, bx1 - bx0), h=max(0.5, by1 - by0),
                  spr=uri(spr), sx=round(x0 / 16 - bx0, 4), sy=round(y0 / 16 - by0, 4), sw=round((x1 - x0) / 16, 4), sh=round((y1 - y0) / 16, 4)))
fl = Image.open('/tmp/ed_floor.png').crop((IX - 16, IY - 48, IX + 16 * 17, IY + 16 * 13))   # the flat with its walls
json.dump({'floor': uri(fl), 'floorAt': [-1, -3, 18, 16], 'items': out}, open('/home/claude/editor/dorm_items.json', 'w'), ensure_ascii=False)
for it in out: print(it['name'], it['x'], it['y'], it['w'], it['h'])
