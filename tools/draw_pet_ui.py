# Pixel icons for the pet card (16x16 each, one row in pet/ui.png):
# 0 water bowl, 1 food bowl, 2 litter scoop, 3 fresh bedding, 4 pond, 5 pat (hand), 6 padlock, 7 paw stamp
from PIL import Image
P = {'.': None, 'k': (59, 47, 42), 'w': (255, 250, 240), 'b': (120, 190, 235), 'B': (70, 140, 205), 'r': (232, 96, 122), 'R': (190, 62, 92),
     'y': (242, 193, 78), 'Y': (205, 150, 50), 'o': (201, 154, 107), 'O': (150, 105, 70), 'g': (150, 200, 120), 'G': (95, 150, 80),
     's': (205, 205, 215), 'S': (150, 150, 165), 'p': (247, 190, 200), 'h': (250, 215, 180), 'H': (225, 170, 130)}
ICONS = [
 [  # water bowl
  "................","................",".......b........","......bbb.......","......bBb.......",".......b........",
  "................","..kkkkkkkkkkkk..",".kbbbbbbbbbbbbk.",".kBBBBBBBBBBBBk.","..krrrrrrrrrrk..","..kwwrrrrrrwwk..",
  "...krrrrrrrrk...","....kkkkkkkk....","................","................"],
 [  # food bowl with kibble
  "................","................","................","......yYy.......","....yyYyyYy.....","...yYyyYyyYyy...",
  "..yyYyyyYyyyYy..","..kkkkkkkkkkkk..",".kyyyyyyyyyyyyk.",".kYYYYYYYYYYYYk.","..krrrrrrrrrrk..","..kwwrrrrrrwwk..",
  "...krrrrrrrrk...","....kkkkkkkk....","................","................"],
 [  # litter scoop
  "................","..........kk....",".........kook...","........kook....",".......kook.....","......kook......",
  ".....kook.......","..kkkkkk........",".kSsSsSsk.......",".ksSsSsSk.......",".kSsSsSsk.......",".ksSsSsSk.......",
  "..kkkkkk........","................","................","................"],
 [  # fresh bedding (hay)
  "................","................","................","....y..Y..y.....","...yYy.yY.yYy...","..yYyYyYyYyYyY..",
  ".yYyYyYyYyYyYyY.",".kkkkkkkkkkkkkk.",".kooooooooooook.",".kOOOOOOOOOOOOk.",".kooooooooooook.",".kkkkkkkkkkkkkk.",
  "................","................","................","................"],
 [  # pond: water with a lily pad
  "................","................","................","................",".....kkkkkk.....","...kkbbbbbbkk...",
  "..kbbbBbbbbbbk..","..kbBbbbgGgbbk..",".kbbbbbbgggbbbk.",".kbbBbbbbbbbBbk.","..kbbbbbbBbbbk..","..kkbbbbbbbbkk..",
  "....kkkkkkkk....","................","................","................"],
 [  # pat: open hand
  "................","......k.k.......","....k.khkhk.....","...khkhkhkhk....","...khkhkhkhk....","...khhhhhhhk.k..",
  "...khhhhhhhkkhk.","...khhhhhhhhhhk.","...khhhhhhhhhk..","...khhhhhhhhk...","....khhhhhhk....","....khHHHHhk....",
  ".....kkkkkk.....","................","................","................"],
 [  # padlock
  "................","................",".....kkkkkk.....","....kSkkkkSk....","....kSk..kSk....","....kSk..kSk....",
  "...kkkkkkkkkk...","...kyyyyyyyyk...","...kyYYkkYYyk...","...kyyykkyyyk...","...kyYYkkYYyk...","...kyyyyyyyyk...",
  "...kkkkkkkkkk...","................","................","................"],
 [  # paw stamp
  "................","................","....rr....rr....","...rRRr..rRRr...","...rRRr..rRRr...","....rr....rr....",
  ".rr..........rr.","rRRr..rrrr..rRRr","rRRr.rRRRRr.rRRr",".rr.rRRRRRRr.rr.","....rRRRRRRr....","....rRRRRRRr....",
  ".....rrrrrr.....","................","................","................"],
]
im = Image.new('RGBA', (16 * len(ICONS), 16), (0, 0, 0, 0))
for i, rows in enumerate(ICONS):
    assert len(rows) == 16, i
    for y, row in enumerate(rows):
        row = row.ljust(16, '.')[:16]
        for x, ch in enumerate(row):
            c = P[ch]
            if c: im.putpixel((i * 16 + x, y), c + (255,))
im.save('/home/claude/game/public/assets/pet/ui.png')
im.resize((im.width * 6, 96), Image.NEAREST).save('/tmp/ap/pet_ui_preview.png')
print('ok')
