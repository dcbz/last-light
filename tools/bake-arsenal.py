"""Original weapon relief, muzzle gas, smoke density and impact masks.
Run with uv run --with numpy --with pillow tools/bake-arsenal.py.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

out = Path('docs/assets')
rng = np.random.default_rng(1961)
clip = lambda v: np.clip(v, 0, 1)
tau = 2*np.pi

def save(name, a, size=None, exact=False):
    img = Image.fromarray(np.round(255*clip(a)).astype('uint8'))
    if size:
        img = img.resize((size, size), Image.Resampling.LANCZOS)
    img.save(out/('arm-'+name+'.webp'), lossless=exact, quality=92)

def noise(n, cells, rows=None):
    # Periodic cubic interpolation, with a two-sample margin at both seams.
    rows = rows or cells
    a = np.pad(rng.standard_normal((rows,cells)).astype('f'),2,mode='wrap')
    return np.asarray(Image.fromarray(a).resize((n,n),Image.Resampling.BICUBIC,
                      box=(2,2,cells+2,rows+2)))

def bake(name, z, albedo, rough, metal):
    # Orthographic bake of a dense, periodic displacement mesh onto a flat
    # UV tile. Average the area normals of both triangles in each grid cell
    # at shared vertices, then downsample the tangent-space directions.
    dx = np.roll(z,-1,1)-z
    dy = np.roll(z,-1,0)-z
    a = np.stack((-dx,dy,np.ones_like(z)),2)
    b = np.stack((-np.roll(dx,-1,0),np.roll(dy,-1,1),np.ones_like(z)),2)
    v = a+np.roll(a+b,1,0)+np.roll(a+b,1,1)+np.roll(b,(1,1),(0,1))
    v /= np.linalg.norm(v,axis=2,keepdims=True)
    occlusion = 1-clip((np.roll(z,4,0)+np.roll(z,-4,0)-2*z)*.13)
    save(name+'-n',.5+.5*v,384,True)
    save(name+'-orm',np.stack((occlusion,rough,metal),2),384,True)
    save(name,albedo,384)

n = 1152
y,x = np.indices((n,n),dtype='f')/n
fine,grain,cloud = noise(n,460),noise(n,104),noise(n,13)
lines = noise(n,11,490)
nick = clip((noise(n,15,311)-1.85)*1.7)
chip = clip((cloud*.59+grain*.34+fine*.24-1.13)*5)
milling = np.sin(y*tau*136+.26*cloud)
bake('steel',.095*lines+.053*milling+.04*fine-.4*nick,
     .89+.035*lines+.08*nick,.34+.064*lines+.04*cloud-.15*nick,.83+.07*grain)
bake('enamel',.072*grain+.048*fine-.74*chip-.14*nick,
     .86+.027*cloud+.14*chip,.47+.056*cloud+.04*grain-.21*chip,.31+.59*chip)
bake('polymer',.146*grain+.067*fine-.16*nick,
     .87+.042*grain+.05*nick,.57+.065*grain+.03*cloud,.038+.016*grain)
tread = clip((np.cos(tau*18*(x+y))+np.cos(tau*18*(x-y))+.47)*.89)
bake('rubber',1.54*tread+.08*fine,.71+.21*tread+.024*grain,
     .86-.18*tread+.03*grain,.011+.007*fine)

# Three sequences of turbulent gas expanding through irregular vents.
# R is the view down the bore, G the longitudinal plume, B flying embers.
n=192
y,x = (np.indices((n,n),dtype='f')+.5)/n*2-1
r=np.hypot(x,y)
atlas=np.zeros((n*3,n*8,3),'f')
for j in range(3):
    eddy=noise(n,7)*.6+noise(n,17)*.31+noise(n,37)*.17+noise(n,69)*.085
    a=np.arctan2(y,x)+.15*eddy
    jets=clip(np.sin(a*(4+j)+j)+.29*np.sin(a*11))**5
    for i in range(8):
        t=i/7
        f=np.roll(eddy,-i*6,0)
        d=r/(.53+.48*t)
        front=clip(1.35-2.9*d+.47*f+jets*1.13)*clip((1-r)*9)
        u=(1-y)*.5
        axial=clip(1.47-np.abs(x+.06*f)*4.1/(.47+u)-u/(.28+.34*t)+.59*f)
        axial*=clip((1-y)*14)*clip(u*18)*clip((1-abs(y))*12)
        sparks=clip((f-1.17)*4)*jets*clip((1-r)*7)
        atlas[j*n:(j+1)*n,i*n:(i+1)*n]=np.stack((front,axial,sparks),2)
save('gas',atlas,exact=True)
save('mist',.5+noise(256,6)*.17+noise(256,14)*.114+noise(256,30)*.066+noise(256,65)*.032)
for material in ['wood','stone','iron']:
    d=r+.053*noise(n,14)+.022*noise(n,43)
    pit=clip((.37-d)*24)
    rim=clip((.65-d)*10)
    for k in range(13):
        a=rng.uniform(0,tau)
        across=x*np.cos(a)+y*np.sin(a)
        along=y*np.cos(a)-x*np.sin(a)
        rim+=clip((.034-abs(across+.016*noise(n,9)))*90)*clip((along-.18)*12)*clip((rng.uniform(.43,.96)-along)*23)
    c={'wood':[.57,.35,.16],'stone':[.52,.48,.42],'iron':[.83,.77,.63]}[material]
    rgb=np.array(c)*(1-.89*pit+.11*noise(n,27)-.23*y)[...,None]
    save(material+'-hit',np.dstack((rgb,clip(rim)*clip((1-r)*14))))

# Waxed kidskin and heavier, distressed hide. Wrinkle valleys and the
# boundaries of uneven grain cells go into the same relief bake as the guns.
n = 1152
y,x = np.indices((n,n),dtype='f')/n
for name, cells, wear in [('glove',69,.36),('hide',51,.76)]:
    u=x*cells+noise(n,16)*.32
    v=y*cells+noise(n,16)*.32
    a,b=np.floor(u).astype(int),np.floor(v).astype(int)
    shifts=rng.uniform(.06,.94,(2,cells,cells)).astype('f')
    first=second=np.full_like(x,100)
    for i in range(-1,2):
        for j in range(-1,2):
            dx,dy=shifts[:,(b+j)%cells,(a+i)%cells]
            d=(u-a-i-dx)**2+(v-b-j-dy)**2
            second=np.minimum(second,np.maximum(first,d))
            first=np.minimum(first,d)
    grain=clip((np.sqrt(second)-np.sqrt(first))*5)
    pores=noise(n,540)
    fold=clip(1-np.abs(noise(n,7)+.22*noise(n,22)+.05*pores)*11)
    patina=noise(n,9)+.52*noise(n,31)+.31*noise(n,83)
    scuff=clip((noise(n,6,219)+patina*.42-1.88)*2)*wear
    light=.74+.047*patina+.039*pores+.079*grain-.15*fold
    relief=.31*grain+.068*pores-.37*fold-.26*scuff+.2*patina
    rough=.46+.062*patina+.038*pores-.1*grain+.15*fold+.11*scuff
    bake(name,relief,np.stack([light+scuff,light+.64*scuff,light+.35*scuff],axis=2),
         rough+.065*wear,np.zeros_like(x))
