# Adds an open laptop (screen facing the viewer, like the other desks' monitors) to Margaux's glass desk in Stitchlight.
# Patches the exported map picture and its over layer in place (pixel art at 1x, scaled 3x).
from PIL import Image
A='/home/claude/game/public/assets/'
P={'V':(56,52,68),'W':(37,34,50),'^':(107,107,114),'d':(159,195,224),'_':(47,47,55),'h':(214,232,244),
   'r':(200,65,75),'k':(240,236,228),'l':(179,183,193),'m':(126,131,141)}
ART=[
 '.VVVVVVVVVVVV.',
 '.V^^^^^^^^^^W.',
 '.V^hddddddd_W.',
 '.V^dkkrrkkd_W.',
 '.V^dkkrrkkd_W.',
 '.V^dkkkkkkd_W.',
 '.V^ddddddddd_W.'[:14],
 'WllllllllllllW',
 'WlmlmlmlmlmllW',
 '.WWWWWWWWWWWW.',
]
X0,Y0=417,83
for f in ('office_stitchlight.png','office_stitchlight_over.png'):
  im=Image.open(A+f); mode=im.mode; im=im.convert('RGBA')
  for y,row in enumerate(ART):
    for x,c in enumerate(row):
      if c=='.': continue
      im.paste(P[c]+(255,),((X0+x)*3,(Y0+y)*3,(X0+x)*3+3,(Y0+y)*3+3))
  im.convert(mode).save(A+f)
