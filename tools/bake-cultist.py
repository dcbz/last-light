"""Bake chased mask and red vestment relief. From repo root, run
uv run --with numpy --with pillow tools/bake-cultist.py
Coordinates match the planar faceplate and the repeating cloth panel UVs.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = Path("docs/assets")
rng = np.random.default_rng(4138)
n = 1536
y, x = np.indices((n, n), dtype=np.float32) / n
tau = 2*np.pi

def clip(a):
    return np.clip(a, 0, 1)

def grain(w, h=None):
    a = rng.standard_normal((h or w, w), dtype=np.float32)
    return np.asarray(Image.fromarray(np.pad(a, 2, mode='wrap')).resize(
        (n,n), Image.Resampling.BICUBIC, box=(2,2,w+2,(h or w)+2)))

def bake(name, height, rgb, rough, metal):
    # The dense sculpt is a regular grid of 4.7M triangles displaced in
    # texel units. Accumulate the area-weighted normals of both triangles
    # sharing a diagonal, then prefilter the tangent field for each LOD.
    right = np.roll(height,-1,1)-height
    down = np.roll(height,-1,0)-height
    dx = (right+np.roll(right,1,1)+np.roll(right,1,0)+np.roll(right,(-1,1),(0,1)))*.25
    dy = (down+np.roll(down,1,0)+np.roll(down,1,1)+np.roll(down,(1,-1),(0,1)))*.25
    normal = np.stack([-dx,dy,np.ones_like(dx)],axis=2)
    normal /= np.linalg.norm(normal,axis=2,keepdims=True)
    def hollow(r):
        return clip(sum(np.roll(height,k*r,i)-height for i in (0,1) for k in (-1,1))*.28/r**.48)
    ao = 1-.27*hollow(5)-.23*hollow(13)-.14*hollow(31)
    maps = {'':np.stack(rgb,2), '-n':normal*.5+.5,
            '-orm':np.stack([ao,rough,metal,np.round(31*(1-.55*hollow(2)))/31],2)}
    for suffix, data in maps.items():
        image = Image.fromarray((clip(data)*255+.5).astype('uint8'))
        for folder,side in [(out,768),(out/'mobile',384)]:
            image.resize((side,side),Image.Resampling.LANCZOS).save(
                folder/('hunter-'+name+suffix+'.webp'),quality=93,method=5)

def mask():
    # Scribe paired leaf and flame motifs in the polished surface, then
    # raise a rolled lip around each chisel impression.
    cuts = Image.new('L',(n,n))
    pen = ImageDraw.Draw(cuts)
    def stroke(points, width=1):
        for s in [-1,1]:
            pen.line([(round(n*(.5+s*u/210)),round(n*(450-v)/270)) for u,v in points],
                     fill=255,width=round(width*n/210),joint='curve')
    for i in range(2):
        stroke([(3,290),(9,351),(24,365),(50,372+4*i),(83,395+5*i),(94,413+4*i)],1.35)
        stroke([(16,269-5*i),(44,275-5*i),(64,285-4*i),(84,310-4*i),(94,335-4*i)],1.2)
        stroke([(4,211+5*i),(30,223+5*i),(55,238+5*i),(76,271+5*i),(89,308+5*i)],1.4)
    for u,v,r in [(36,395,15),(68,372,9),(54,302,12),(69,314,7),(30,293,6)]:
        t=np.linspace(0,tau*1.24,88)
        radius=r*(1-.102*t)
        stroke(list(zip(u+np.cos(t)*radius,v+np.sin(t)*radius)),1.48)
        stroke([(u+r,v),(u+r+5,v+10),(u+5,v+r+11),(u-4,v+r+9)],1)
    for k in range(6):
        u=16+9*k
        stroke([(u,401-.28*k*k),(u+6,422-.48*k*k),(u+10,410-.46*k*k)])
    stroke([(0,419),(17,394),(0,360)],2.3)
    stroke([(0,411),(10,394),(0,378)],1.1)
    def blur(r):
        return np.asarray(cuts.filter(ImageFilter.GaussianBlur(r)),dtype='f')/255
    valley=blur(2.1)
    lip=clip(blur(7.1)*2-valley)
    scratches=Image.new('L',(n,n))
    pen=ImageDraw.Draw(scratches)
    for _ in range(1460):
        u,v=rng.random(2)*n
        d=rng.normal()*38
        pen.line([(u,v),(u+d,v+rng.normal()*8+.32*d)],fill=180,width=2)
    scrape=np.asarray(scratches,dtype='f')/255
    cloud=grain(13)*.62+grain(45)*.27+grain(139)*.14
    pits=clip((-grain(256)-1.65+.3*cloud)*1.8)
    rubbed=clip(.36+lip+cloud*.22+scrape)
    oxide=clip(.46*cloud+.5*valley-.31+pits*.7)
    height=cloud*.41+grain(621)*.082+grain(54,765)*.09-5.2*valley+lip*2.3-1.25*scrape-pits*1.61
    patina=.56+.29*rubbed-.35*valley+.065*grain(280)
    bake('votive',height,(patina+.21*lip-.32*oxide,patina-.14*oxide,patina-.115*oxide-.23*lip),
         .48-.19*rubbed+.29*valley+.32*oxide,1-.66*oxide-.26*valley)

def cloth():
    # A repeating broken twill with jacquard quatrefoils, raised yarn and
    # a darker backing in the thread crossings.
    u=x+.00063*grain(21,10)
    v=y+.00061*grain(11,28)
    warp=np.sin(tau*216*u)
    weft=np.cos(tau*221*v)
    top=clip(.5+np.sin(tau*(72*u+73*v))*1.4)
    thread=top*warp+(1-top)*weft
    a,b=(u*3)%1-.5,(v*3)%1-.5
    radius=np.hypot(a,b)
    rose=np.cos(4*np.arctan2(a,b))
    motif=np.exp(-((radius-.305-.1*rose)/.024)**2)
    motif+=.76*np.exp(-((np.abs(a)+np.abs(b)-.49)/.018)**2)
    motif+=.58*np.exp(-((radius-.096)/.02)**2)
    fleck=grain(610)
    dye=grain(10)*.068+grain(50)*.052+fleck*.032
    worn=clip(grain(134)*.8+grain(23)*.28-1.36)
    height=.43*thread+1.23*motif+fleck*.1+.32*worn+grain(66)*.44
    tone=.72+.115*thread+dye+.11*worn
    bake('vestry',height,(tone+.24*motif,tone+.14*motif,tone+.09*motif),
         .81-.14*motif+.042*thread-.073*worn,0*thread)

mask()
cloth()
