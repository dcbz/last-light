"""Bake seamless hunter materials with uv run --with numpy --with pillow tools/bake-hunter.py.
All fields are generated from seeded height functions. No source images required.
"""
from pathlib import Path
import numpy as np
from PIL import Image

out = Path('docs/assets')
n = 1024
rng = np.random.default_rng(1379)
y,x = np.indices((n,n),dtype='f')/n
tau = 2*np.pi
clip = lambda a: np.clip(a,0,1)

def field(w,h=None):
    h = h or w
    a = rng.standard_normal((h,w)).astype('f')
    return np.array(Image.fromarray(np.pad(a,2,mode='wrap')).resize(
        (n,n),Image.Resampling.BICUBIC,box=(2,2,w+2,h+2)))

def save(name,values):
    tile = Image.fromarray(np.rint(clip(values)*255).astype('uint8'))
    for folder,size in [(out,n),(out/'mobile',384)]:
        tile.resize((size,size),Image.Resampling.LANCZOS).save(
            folder/('hunter-'+name+'.webp'),quality=91,method=5)

def bake(name,height,rgb,rough,metal):
    # Centred derivatives in tangent coordinates. Store fine cavity in
    # alpha separately from multi-scale occlusion at the base of folds.
    dx,dy = [(np.roll(height,-1,i)-np.roll(height,1,i))*.5 for i in [1,0]]
    normal = np.stack((-dx,dy,np.ones_like(dx)),2)
    normal /= np.linalg.norm(normal,axis=2,keepdims=True)
    def hollow(r):
        return clip(sum(np.roll(height,s*r,i)-height for i in [0,1] for s in [1,-1])*.42)
    ao = 1-.24*hollow(4)-.17*hollow(11)-.1*hollow(23)
    cavity = np.round((1-.52*hollow(1))*31)/31
    save(name+'-n',normal*.5+.5)
    save(name+'-orm',np.stack((ao,rough,metal,cavity),2))
    if rgb is not None:
        save(name,np.stack(rgb,2))

# Naturally irregular grain boundaries with shallow cracks at worn folds.
cloud = field(7)*.58+field(22)*.24+field(71)*.16
fine = field(688)
cells = 82
u,v = x*cells+field(14)*.5,y*cells+field(14)*.6
i,j = np.floor(u).astype(int),np.floor(v).astype(int)
offset = rng.uniform(.06,.94,(2,cells,cells)).astype('f')
near = far = np.full_like(x,50)
for a in range(-1,2):
    for b in range(-1,2):
        ax,ay = offset[:,(j+b)%cells,(i+a)%cells]
        d = (i+a+ax-u)**2+(j+b+ay-v)**2
        far = np.minimum(far,np.maximum(near,d))
        near = np.minimum(near,d)
grain = clip((np.sqrt(far)-np.sqrt(near))*5)
crease = clip(1-np.abs(field(6,14)+field(30)*.13+fine*.017)*12)
rub = clip((field(17,305)*.52+cloud*.53+fine*.15-1.12)*2)
height = grain*.48+cloud*.38+fine*.104-crease*.62-rub*.21
dye = .74+.086*cloud+.066*grain+.046*fine-.145*crease
bake('hide',height,(dye+rub*.26,dye+rub*.19,dye+rub*.13),
     .59+cloud*.064-grain*.067+fine*.042+crease*.14-rub*.08,np.zeros_like(x))

# Offset twill with separate warp and weft filaments.
a,b = x*125+cloud*.23,y*128+field(11)*.18
warp = .5+.5*np.cos(tau*a)
weft = .5+.5*np.cos(tau*b)
twill = .5+.5*np.sin(tau*(a-b)/3)
d = warp*twill+weft*(1-twill)
fibres = field(763,27)*.54+field(26,715)*.46
dye = .65+.134*d+.047*cloud+.05*fibres
bake('wool',.49*d+fibres*.088+cloud*.32,(dye*.96,dye*.98,dye),.85+.05*fibres-.06*d,np.zeros_like(x))

# Oxidation builds up in pits. Polished scratches break the oxide.
scratch = clip((field(16,534)+field(75)*.22-1.83)*2.6)
pit = clip((field(122)+cloud-.99)*1.23)
oxide = clip((cloud+field(43)*.36+fine*.21+pit*.56-.57)*1.04)*(1-scratch)
milled = field(14,469)
dye = .86+fine*.033+scratch*.12+milled*.026
bake('metal',milled*.067-pit*.18+fine*.05-scratch*.32,
     (dye-.45*oxide,dye-.32*oxide,dye-.21*oxide),
     .37+oxide*.36+cloud*.052+fine*.026-scratch*.14,.94-.77*oxide)

pores = clip((field(306)+fine*.39-.9)*1.55)
skin = field(112)*.04-pores*.28+fine*.03+field(30)*.09
bake('skin',skin,None,.56+.07*cloud+pores*.14+fine*.035,np.zeros_like(x))
