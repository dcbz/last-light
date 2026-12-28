// Third-person hunter. Pattern coordinates use the inventory portrait's
// vertical scale, measured down from the hood. Positive Z faces the viewer.
import * as T from './three.js'
import {group,mesh,pool,compact,V,PI} from './scene.js'
import {RoundedBoxGeometry} from './rounded.js'
import {materials} from './hunter-surfaces.js'
import {denLight} from './den-light.js'
import {handheld} from './touch.js'

const {sin,cos,abs,exp,pow}=Math,unit=.00126,scale=handheld?.62:1
const point=([x,y,z])=>new V(x,-y,z)
const bell=(x,s)=>exp(-x*x/(s*s))
function sphere(p,m,x,y,z,w,h,d,n=14){
 const o=mesh(p,new T.SphereGeometry(1,n,Math.max(6,n*.64|0)),m,x,-y,z)
 o.scale.set(w,h,d)
 return o
}
function pad(p,m,x,y,z,w,h,d,r=3){
 return mesh(p,new RoundedBoxGeometry(w,h,d,1,r),m,x,-y,z)
}
function cord(p,m,path,r,steps=path.length*2,sides=6){
 const curve=new T.CatmullRomCurve3(path.map(point))
 return mesh(p,new T.TubeGeometry(curve,Math.max(3,steps*scale|0),r,sides),m)
}
// UV grids for tailored panels, sculpted sections and the face.
function surface(p,m,w,h,sample){
 w=Math.max(3,w*scale|0);h=Math.max(2,h*scale|0)
 const g=new T.BufferGeometry(),pos=[],uv=[],ix=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const u=i/w,v=j/h,[x,y,z,s=u,t=1-v]=sample(u,v)
  pos.push(x,-y,z);uv.push(s,t)
  const a=j*(w+1)+i,b=a+w+1
  if(i<w&&j<h)ix.push(a,b,a+1,b,b+1,a+1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.userData.grid=[w,h]
 g.setIndex(ix);g.computeVertexNormals()
 return mesh(p,g,m)
}
// Interpolate section controls [height, lateral centre, depth, radii,
// opening angle]. Small wrinkles follow the cut rather than world axes.
function sampleRows(rows,t,smooth=false){
 const k=(rows.length-1)*t,i=Math.min(rows.length-2,k|0),f=k-i
 return rows[i].map((n,j)=>{
  const next=rows[i+1][j]
  if(!smooth)return T.MathUtils.lerp(n,next,f)
  // A monotone cubic keeps the rounded silhouette without overshooting
  // narrow flanges or introducing creases at the original pattern rings.
  const d=next-n,a=n-(rows[i-1]?.[j]??n),b=(rows[i+2]?.[j]??next)-next
  const left=d*a>0?2*d*a/(d+a):0,right=d*b>0?2*d*b/(d+b):0
  return n+f*f*(3-2*f)*d+f*(1-f)*((1-f)*left-f*right)
 })
}
function form(p,m,rows,fold=0,n=32,alter=null){
 function profile(u,v){
  const [y,c,z,w,d,gap=0]=sampleRows(rows,v,!!fold)
  const a=PI+(u-.5)*(PI-gap)*2
  const pinch=bell(y-459,46)+bell(y-962,52)+bell(y-1285,37)
  const wrinkle=sin(y*.164+2.1*sin(3*a)+a*2+.52*sin(y*.084))
  const f=fold*(.59*sin(a*9+v*3)+.31*cos(a*15-v*4)+.38*wrinkle+
    pinch*(.93*wrinkle+.36*sin(2.1*wrinkle+y*.171)))
  const pt=[c+(w+f)*sin(a),y,z+(d+f)*cos(a),u*Math.max(1,rows[1][3]*.032),(rows[0][0]-y)/205]
  alter?.(pt,a,v,u)
  return pt
 }
 surface(p,m,n,Math.max(rows.length-1,(rows.length-1)*(fold?4:1)),profile)
 return (u,v)=>profile(u,v).slice(0,3)
}
function path(fn,n=16){return Array.from({length:n+1},(_,i)=>fn(i/n))}
function trim(p,m,profile,r=2){
 for(const u of [0,1])cord(p,m,path(t=>profile(u,t),28),r)
}
function strapLine(p,m,points,width){
 const curve=new T.CatmullRomCurve3(points.map(point)),length=curve.getLength()
 function locate(u,v){
  const a=curve.getPoint(v),t=curve.getTangent(v)
  const k=(u-.5)*width/Math.max(.001,Math.hypot(t.x,t.y))
  return [a.x-t.y*k,-a.y-t.x*k,a.z+Math.sign(a.z)*2*sin(PI*u),u*.28,-v*length/180]
 }
 surface(p,m.strap,5,32,locate)
 for(const u of [0,1]){
  cord(p,m.edge,path(t=>locate(u,t),12),1.25)
  for(let i=4;i<length-4;i+=9){
   const a=locate(u?.89:.11,i/length),b=locate(u?.89:.11,(i+4)/length)
   cord(p,m.edge,[a,b],.69,3,4)
  }
 }
}
function buckle(p,m,x,y,z,w,h,tilt=0){
 const g=group(p,x,-y,z);g.rotation.z=tilt
 for(const s of [-1,1]){
  pad(g,m.brass,s*w/2,0,0,3.5,h,4,1.5)
  pad(g,m.brass,0,s*h/2,0,w+2,3.5,4,1.5)
 }
 pad(g,m.brass,-w*.24,0,2,w*.65,3,3,1)
}
function head(p,m){
 // Wrap the original portrait UVs around the brow, nose, lips and jaw.
 // Rear cranium and hood lining occlude the edge of the projection.
 sphere(p,m.lining,0,135,-9,68,90,71,32)
 const profile=[[61,35,52],[79,53,65],[99,58,74],[119,57,77],[142,54,79],[161,48,78],[181,42,75],[195,30,70],[204,19,64],[209,2,49]]
 function faceAt(x,y){
  const i=Math.max(0,profile.findIndex(r=>r[0]>=y)-1)
  const t=(y-profile[i][0])/(profile[i+1][0]-profile[i][0])
  const [,w,d]=sampleRows(profile,(i+t)/(profile.length-1)),q=abs(x)
  const nose=bell(x,8.8)*(14*bell(y-130,23)+15*bell(y-147,7))+7*bell(q-9,5)*bell(y-150,5)
  const alar=bell(q-6.7,3)*bell(y-151,1.7)*4+bell(q-10-(y-153)*.63,2)*bell(y-161,9)*1.6
  const brow=bell(q-22,15)*(7*bell(y-108,6)-8*bell(y-120,8)+5*bell(y-136,9))
  const temple=-2*bell(q-41,8)*bell(y-122,16)+1.6*bell(q-4,2)*bell(y-106,7)
  const lip=bell(x,23)*(4*bell(y-166,3)+5*bell(y-174,3)-2*bell(y-170,1.5)+6*bell(y-190,8))
  const jaw=2*bell(q-33,7)*bell(y-176,10)-1.4*bell(x,13)*bell(y-182,3)
  return 10+d*pow(Math.max(0,1-x*x/(w*w)),.325)+nose+brow+lip+temple+jaw-alar
 }
 // Landmark-aligned frontal projection. Compress the final cheek arc
 // so the ear and the background never bleed onto the jaw.
 function skin(x,y,z){
  const q=abs(x),edge=30+Math.min(0,166-y)*.33
  const dx=q<edge?q:edge+17*Math.tanh((q-edge)/17)
  const row=384+(y-119)*9.9+Math.max(0,y-170)*-.57
  return [x,y,z,(638+Math.sign(x)*dx*10.04)/1254,1-Math.max(3,Math.min(1220,row))/1254]
 }
 surface(p,m.face,104,95,(u,v)=>{
  const [y,w]=sampleRows(profile,v),x=sin((u-.5)*PI)*w
  return skin(x,y,faceAt(x,y))
 })
 // Each bristle is a tapered ribbon following the local jaw. Hair roots
 // share the sculpted surface instead of a transparent beard decal.
 const hairs=new T.BufferGeometry(),verts=[],uv=[]
 let seed=183
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<(handheld?1800:5200);i++){
  const brow=i%8===0,s=rand()<.5?1:-1
  const q=brow?9+rand()*28:rand()*46,x=s*q
  const y=brow?115.2+3*rand()-3.6*sin((q-9)*.103):148+rand()*55
  if(!brow&&(q>42-.45*(y-160)||y<157+18*bell(q-18,9)-.21*q&&q>22||
    y<156||abs(y-170)<8&&q<24||y>160&&y<167&&q<3||y<176&&q>14&&q<24))continue
  const z=faceAt(x,y)+.22
  if(z<52)continue
  const r=brow?.18:.075+.066*rand(),len=brow?1.8:.67+rand()*.98
  verts.push(x-r,-y,z,x+r,-y,z,x+(brow?2*s:s*rand()-.42*s),-y+(brow?len:-len),z+rand()*.95+.28)
  uv.push(0,0,1,0,.5,1)
 }
 hairs.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 hairs.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 hairs.userData.fine=true
 hairs.computeVertexNormals()
 mesh(p,hairs,m.hair)
 for(const s of [-1,1]){
  // Curved sclera and cornea sit behind an almond-shaped lid opening.
  function orbit(u,v){
   const f=u*2-1,h=Math.sqrt(Math.max(0,1-f*f))
   const x=s*22+f*10,y=118.65-.57*s*f+h*(v*5.47-2.67)
   return [x,y,78.87-1.64*s*f-2.31*f*f-.046*(y-119)**2]
  }
  surface(p,m.cornea,36,16,(u,v)=>skin(...orbit(u,v)))
  sphere(p,m.pupil,s*22,118.25,78.78,1.65,1.57,.46,16)
  sphere(p,m.silver,s*22-.79,117.58,79.26,.26,.26,.16,9)
  for(const top of [true,false]){
   const rim=(u,v)=>{
    const [x,y,z]=orbit(u,top?0:1),h=y+(top?-1:1)*v*4.6
    const d=T.MathUtils.lerp(z+.35,faceAt(x,h)-.48,v)+.49*sin(v*PI)
    return skin(x,h,d)
   }
   surface(p,m.face,32,9,(u,v)=>rim(u,top?1-v:v))
   if(top)cord(p,m.hair,path(t=>rim(t,0),22),.31)
  }
  sphere(p,m.lining,55*s,139,7,11,50,41)
  // Tapered sideburns bridge the shadowed temples and the inner cowl.
  for(let j=0;j<13;j++){
   const x=(48+j*1.1)*s,z=39-j*2.3
   cord(p,m.hair,[[x,106,z+6],[x,139,z],[x*.89,171-j*.6,z-4]],3.2,10)
  }
  for(let j=0;j<5;j++)cord(p,m.black,[[s*(42+j*4),86,43],[s*(51+j*3),125,42-j*6],[s*(49+j*3),162,28-j*6]],2.9)
 }
 // Full shell with swept cheeks, peaked crown, padded binding and a dark return.
 const hoodRows=[[14,0,-13,1,2,0],[26,0,-10,25,41,0],[45,0,-8,51,82,0],[69,0,-6,66,128,0],
  [85,0,-4,72,135,.39],[112,0,-6,84,135,.73],[143,0,-10,98,127,.97],[169,0,-9,107,114,1.23],
  [192,0,-16,97,100,1.04],[213,0,-20,91,92,.91],[254,0,-32,103,90,.72],[283,0,-36,116,83,.55]]
 const shape=(pt,a,v,u)=>{
  const side=sin(a)
  pt[1]+=14*side*bell(v-.66,.22)+4*sin(5*a)*sin(v*PI)
  pt[2]+=5*sin(9*a+v*4)*sin(v*PI)-7*bell(u-.5,.14)
 }
 const hood=form(p,m.coat,hoodRows,2.2,80,shape)
 const inset=form(p,m.lining,hoodRows.map(([y,x,z,w,d,g])=>[y+5,x,z+1,w*.91,d*.91,g]),1.2,48,shape)
 for(const side of [0,1])surface(p,m.coat,4,54,(u,v)=>{
  const outside=hood(side,v),inside=inset(side,v)
  return [...outside.map((x,i)=>T.MathUtils.lerp(x,inside[i],u)),u*.08,-v*1.5]
 })
 // The heavy lining wraps all the way back to the neck behind the jaw.
 form(p,m.lining,[[76,0,-6,48,64,.47],[108,0,0,72,74,.87],[168,0,-3,94,80,1.17],[207,0,-4,85,82,1.01],[246,0,-6,78,80,.55]],1.6,48)
 sphere(p,m.lining,0,136,-5,77,92,78,34)
 for(const s of [-1,1])sphere(p,m.lining,s*66,159,-3,18,57,59,24)
 trim(p,m.edge,hood,2)
 cord(p,m.strap,[...path(t=>hood(0,.27*(1-t)),9),...path(t=>hood(.5,t),22).slice(1)],1.7)
 for(const u of [.018,.982])cord(p,m.strap,path(t=>hood(u,.28+.69*t)),1.2)
}
function coat(p,m){
 sphere(p,m.lining,0,209,22,61,54,49,24)
 form(p,m.black,[[185,0,0,45,48],[220,0,0,75,68],[252,0,0,127,78],[305,0,0,165,91],[371,0,2,146,100],
 [433,0,0,121,88],[529,0,0,115,84],[590,0,-6,133,91],[681,0,-5,139,86]],3.2,52)
 for(let i=0;i<5;i++){
  const y=190+12*i
  form(p,m.lining,[[y,0,3,61+i*2,65],[y+10,0,4,73+i*2,78],[y+23,0,0,70+i*2,74]],1.7,52,(pt,a)=>{pt[1]+=sin(a+i*.6)*8})
 }
 const over=form(p,m.coat,[[209,0,-12,83,72,.56],[230,0,-11,112,89,.65],[262,0,-9,171,103,.57],
 [309,0,-6,194,115,.51],[367,0,-5,175,116,.5],[454,0,-4,150,106,.61],[530,0,-5,144,105,.68],[592,0,-8,159,113,.7]],4.3,64)
 for(const u of [0,1])cord(p,m.edge,path(t=>over(u,.55+.45*t)),2)
 for(const s of [-1,1]){
  // Flared lapels with raised piping and press studs.
  const edges=[[66,219,63,104,194,26],[62,249,97,134,218,47],[59,275,112,121,279,101],[58,342,115,103,310,117],[75,419,93,79,418,96]]
  const lapel=(u,v)=>{
   const [x,y,z,a,b,c]=sampleRows(edges,v,true)
   return [s*(x+(a-x)*u),y+(b-y)*u,z+(c-z)*u+10*sin(u*PI),u*.52,-v*1.4]
  }
  surface(p,m.coat,14,25,lapel)
  cord(p,m.edge,path(t=>lapel(1,t),32),2.1)
  cord(p,m.strap,path(v=>lapel(.934,v)),1.27)
  sphere(p,m.brass,s*114,284,105,5,5,3)
  cord(p,m.silver,[[s*54,193,18],[s*51,205,68],[s*31,234,91],[8,255,102]],1.15)
  strapLine(p,m,[[s*93,232,-61],[s*106,217,-3],[s*109,238,50],[s*108,259,64]],32)
  strapLine(p,m,[[s*98,216,-29],[s*105,244,-92],[s*78,333,-125],[-s*14,419,-126-s*3],[-s*69,482,-123],[-s*118,552,-89]],35)
 }
 pad(p,m.strap,0,408,-125,60,63,9,6).rotation.z=PI/4
 pad(p,m.brass,0,408,-131,6,55,5)
 pad(p,m.brass,0,398,-131,32,6,5)
 for(const s of [-1,1])sphere(p,m.brass,s*29,408,-131,3,3,2)
 pad(p,m.silver,8,260,106,4.7,39,5)
 pad(p,m.silver,8,252,107,25,4.5,5)
 for(let i=0;i<4;i++){
  const y=375+i*42,z=108-i*3
  pad(p,m.strap,8,y,z,144,23,10,4)
  for(const d of [-1,1])cord(p,m.edge,[[-59,y+8*d,z+5],[19,y+8*d,z+5],[73,y+8*d,z+5]],.87,6,5)
  buckle(p,m,21,y,z+8,24,24)
  for(const x of [-53,65])sphere(p,m.brass,x,y,z+5,3,3,2)
 }
 strapLine(p,m,[[-81,205,13],[-76,226,73],[-68,249,117],[-58,273,129],[-44,293,133],[0,331,134],[83,368,112]],31)
 strapLine(p,m,[[81,207,17],[76,228,78],[69,253,116],[62,280,133],[50,301,141],[2,352,148],[-56,417,125],[-108,485,98],[-140,541,63]],34)
 for(const [x,y,z] of [[29,323,151],[-93,464,115]])buckle(p,m,x,y,z,35,23,-.68)
 for(let i=0;i<4;i++){
  const g=group(p,54+14*i,-355-i*4,129-i*3)
  g.rotation.z=-.21
  form(g,m.silver,[[-31,0,0,1,1],[-28,0,0,4,4],[-20,0,0,5,5],[19,0,0,5,5],[21,0,0,6,6]],0,16)
  form(g,m.strap,[[-9,0,0,7,7],[12,0,0,7,7]],0,16)
 }
}
function waist(p,m){
 form(p,m.black,[[526,0,-7,126,100],[581,0,-8,142,102],[663,0,-4,145,97],[698,0,-6,98,74],[712,0,-8,38,49]],4,44)
 for(const side of [-1,1]){
  const flap=form(p,m.coat,[[553,side*45,88,55,8],[604,side*50,100,52,12],[679,side*68,86,46,10]],1.2,24,
   (pt,a,t)=>{pt[1]+=side*sin(a)*18*t})
  cord(p,m.edge,path(t=>flap(t,1)),2)
  for(let j=0;j<2;j++)sphere(p,m.brass,side*(25+j*9),595+j*43,111-j*4,4,4,3)
 }
 form(p,m.strap,[[527,0,-6,150,116],[533,0,-6,157,122],[569,0,-6,160,125],[575,0,-6,156,120]],0,56,
  (pt,a)=>{pt[1]-=19*sin(a+.17)})
 buckle(p,m,55,537,116,47,41,.13)
 for(const s of [-1,1]){
  const g=group(p,116*s,-579,83)
  g.rotation.y=s*.72;g.rotation.z=s*.11
  pad(g,m.strap,0,0,0,69,92,37,8)
  pad(g,m.coat,0,-22,17,73,48,15,6)
  pad(g,m.strap,0,6,25,16,65,9)
  buckle(g,m,0,6,32,17,18)
  sphere(g,m.brass,0,21,31,3,3,2)
  for(let i=0;i<2;i++){
   const pocket=group(p,(37+i*59)*s,-562,-122+i*24)
   pocket.rotation.y=-s*(.32+i*.44)
   pad(pocket,m.strap,0,0,0,55,72,32,6)
   pad(pocket,m.coat,0,-17,-18,55,37,10)
   sphere(pocket,m.brass,0,-9,-25,4,4,2)
  }
 }
}
function tails(p,m){
 const profile=form(p,m.coat,[[558,0,-7,154,111,.68],[627,0,-12,172,124,.63],[716,0,-21,184,148,.65],
 [837,0,-38,213,176,.69],[976,0,-61,239,217,.69],[1114,0,-83,269,241,.72],[1229,0,-91,283,256,.78]],2,116,(pt,a,v,u)=>{
  const wav=(7+15*v)*sin(13*a+1.4*v)+6*sin(23*a+v*2)+3*sin(33*a-v)
  pt[0]+=sin(a)*wav;pt[2]+=cos(a)*wav-24*v*v
  const hem=16*sin(19*a)+12*sin(33*a)+8*cos(61*a)+66*pow(abs(cos(11*a)),25)+34*cos(4*a)
  pt[1]-=(hem+65*sin(a)*cos(a))*pow(v,5)+103*bell(u-.5,.012)*v*v
 })
 trim(p,m.edge,profile,2.5)
 for(const u of [.013,.24,.5,.76,.987])cord(p,m.strap,path(t=>profile(u,t),36),1.8)
 cord(p,m.edge,path(u=>profile(u,1),116),1.25,116)
}
function leg(p,m,s){
 const x=84*s
 form(p,m.black,[[631,x,0,56,56],[694,x,0,75,87],[756,x,0,72,79],[852,x,1,61,65],
 [913,x,2,57,62],[953,x,4,60,66],[969,x,4,60,65],[975,x,4,51,57]],4.3,40)
 if(s>0)for(const y of [759,816]){
  form(p,m.strap,[[y-2,x,1,66,71],[y,x,1,76,82],[y+21,x,1,76,82],[y+23,x,1,64,70]],0,32,(pt,a)=>{pt[1]-=10*s*sin(a)})
  buckle(p,m,x+s*18,y+6,84,25,22,s*.12)
 }
}
function boot(p,m,s){
 const x=84*s
 form(p,m.black,[[922,x,0,39,39],[950,x,4,54,60],[973,x,3,54,58],[987,x,2,58,61],[1031,x,0,51,57],[1081,x,0,48,54],[1138,x,0,49,47]],5,38)
 form(p,m.coat,[[1098,x,0,55,59],[1114,x,0,57,63],[1181,x,-3,56,59],[1258,x,-4,48,50],
 [1294,x,0,52,56],[1322,x,0,45,52],[1374,x,17,50,75],[1413,x,46,56,125]],3.6,40)
 for(const y of [1136,1190]){
  form(p,m.strap,[[y-1,x,0,51,57],[y,x,-1,60,66],[y+19,x,-1,60,66],[y+21,x,0,51,55]],0,32)
  buckle(p,m,x,9+y,68,23,20)
 }
 form(p,m.black,[[1344,x,36,41,57],[1374,x,55,55,108],[1388,x,59,61,123],[1416,x,59,61,124],[1434,x,59,57,121]],2,40)
 form(p,m.lining,[[1414,x,57,64,129],[1420,x,57,67,131],[1441,x,57,66,129],[1449,x,57,57,118],[1450,x,57,1,1]],0,36)
 cord(p,m.edge,path(t=>[x+65*sin(t*2*PI),1420,57+131*cos(t*2*PI)],36),1.8)
 for(let i=0;i<6;i++){
  const y=1250+i*18,z=52+Math.max(i-2,0)*6
  for(const side of [-1,1]){
   sphere(p,m.brass,x+side*22,y,z-3,4,4,3,9)
   cord(p,m.strap,[[x+side*22,y,z],[x,y+8,z+9],[x-side*22,y+17,z+4]],2.3,5)
  }
 }
}
function arm(p,m,s){
 form(p,m.black,[[252,s*155,0,43,50],[301,s*165,0,69,74],[352,s*174,2,64,63],
 [415,s*192,0,56,54],[467,s*205,0,50,52],[501,s*207,1,43,44]],4.4,42)
 for(let i=2;i>=0;i--){
  const y=222+i*34,x=s*(149+i*15)
  const panel=form(p,i===1?m.scale:m.coat,[[y,x,0,11,18],[y+12,x,0,52,64],[y+42,x,0,73,83],[y+70,x,0,83,94],[y+74,x,0,78,85]],1.2,60,
   (pt,a,v)=>{pt[1]+=s*19*sin(a)*v+7*cos(a*3)*v})
  cord(p,m.edge,path(t=>panel(t,.76),60),2.5)
  cord(p,m.strap,path(t=>panel(t,.66),60),1.65)
  for(const a of [.026,.12,.21,.32,.44,.55,.68,.79,.88,.973]){
   const [x,y,z]=panel(a,.58)
   sphere(p,m.brass,x,y,z,3.6,3.6,3.6,10)
  }
 }
 form(p,m.strap,[[391,s*187,0,59,56],[394,s*187,0,65,64],[407,s*191,0,65,63],[410,s*191,0,58,55]],0,32,(pt,a)=>{pt[1]+=10*s*sin(a)})
}
function gauntlet(p,m,s){
 const x=s*248
 form(p,m.coat,[[445,s*198,0,34,35],[464,s*204,4,53,52],[480,s*207,5,56,55],[518,s*217,9,54,53],[553,s*225,17,47,49],
 [607,s*238,28,41,42],[637,s*242,32,43,44],[668,x,37,36,35]],4.3,38)
 for(const [y,w,c,z] of [[501,61,214,7],[594,49,236,26],[638,48,244,34]]){
  form(p,m.strap,[[y-2,c*s,z,w-7,w-8],[y,c*s,z,w+2,w],[y+22,(c+5)*s,z+3,w,w],[y+24,(c+5)*s,z+3,w-8,w-8]],0,32,(pt,a)=>{pt[1]+=10*s*sin(a)})
  for(const dx of [-21,0,21])sphere(p,m.brass,c*s+dx,y+11+dx*s*.15,z+w,3,3,3,9)
 }
 form(p,m.black,[[640,x,34,38,41],[672,x,40,34,39],[700,x,50,38,47],[727,x,50,32,42],[742,x,50,21,32]],2,32)
 // Individually bent fingers curl around the carved ironwood stake.
 for(let i=0;i<4;i++){
  const z=20+19*i,y=718-abs(i-2)*3,grip=s<0
  const r=i===0?8.2:9.1
  const tip=grip?[x+15,y+25,z+6]:[x-24+i*8,y+41+i*4,z+5]
  const joint=grip?[x-9,y+35,z+4]:[x-6+i*7,y+32,z+5]
  const knuckle=[x+s*(grip?25:18+i),y+7,z]
  cord(p,m.black,[[x+s*18,694,z],knuckle,joint,tip],r,16,10)
  sphere(p,m.black,...tip,r,r,r,12)
  sphere(p,m.black,...knuckle,r+1,r+3,r+1,12)
  cord(p,m.strap,[[x+s*21,677,z+3],[x+s*(36-abs(i-1.5)*3),701,z],[x+s*29,y+6,z]],.92,7,5)
 }
 const thumb=s<0?[x+20,736,76]:[x-27,727,96]
 cord(p,m.black,[[x-s*15,691,70],[x-s*27,702,86],thumb],11,13,10)
 sphere(p,m.black,...thumb,11,11,11,12)
 if(s<0){
  const g=group(p,x,-726,54);g.rotation.z=-.14;g.rotation.x=-.13
  form(g,m.strap,[[-66,0,0,1,1],[-60,0,0,18,17],[-42,0,0,16,16],[26,0,0,15,15],[36,0,0,24,22],
   [68,0,0,21,20],[169,0,0,12,11],[251,0,0,1,1]],0,12)
  for(const y of [-47,29,39,78])form(g,m.brass,[[y,0,0,y<28?19:24,y<28?18:22],[y+4,0,0,y<28?19:24,y<28?18:22]],0,20)
  for(let i=0;i<6;i++){
   const a=i*PI/3
   cord(g,m.brass,[[23*sin(a),46,23*cos(a)],[18*sin(a+.34),104,18*cos(a+.34)],[6*sin(a),207,6*cos(a)]],1.5,13)
  }
  pad(g,m.brass,0,84,22,3,60,3)
  pad(g,m.brass,0,66,23,22,3,3)
 }
}
// Draw a second, coarser index range at a distance. Both ranges share the
// same vertices, UVs, normals, materials and rig. No mesh swaps or uploads.
function batch(pieces,levels){
 const batches=new Map()
 pieces.traverse(o=>{
  if(!o.isMesh)return
  if(!batches.has(o.material))batches.set(o.material,{base:0,indices:[]})
  const b=batches.get(o.material),g=o.geometry,{base,indices}=b
  b.base+=g.attributes.position.count
  const params=g.parameters
  if(g.userData.fine||params?.radius<1.2)return
  const [w,h]=g.userData.grid||[params?.radialSegments??params?.widthSegments,params?.tubularSegments??params?.heightSegments]
  if(!w||!h||!g.index){
   const count=g.index?.count??g.attributes.position.count
   for(let i=0;i<count;i++)indices.push(base+(g.index?g.index.getX(i):i))
   return
  }
  const dx=w>=24?3:w>=6?2:1,dy=h>=21?3:h>=8?2:1
  for(let j=0;j<h;j+=dy)for(let i=0;i<w;i+=dx){
   const a=base+j*(w+1)+i,b=base+Math.min(h,j+dy)*(w+1)+i,k=Math.min(w-i,dx)
   indices.push(a,b,a+k,b,b+k,a+k)
  }
 })
 compact(pieces)
 for(const o of pieces.children){
  const g=o.geometry,low=batches.get(o.material).indices,high=g.index.array
  const combined=new high.constructor(high.length+low.length)
  combined.set(high);combined.set(low,high.length)
  g.setIndex(new T.BufferAttribute(combined,1))
  g.setDrawRange(0,high.length)
  levels.push({g,near:high.length,far:low.length})
 }
}
const models=new WeakMap()
function build(scene,refuge){
 const root=new T.Group(),body=group(root),m=materials(),levels=[]
 root.name='Hunter'
 body.scale.setScalar(unit)
 // Batch rigid panels per articulated joint. All pattern pieces are made
 // in the same coordinates, then moved into joint-local space once.
 function joint(parent,x,y,z,make,s){
  const origin=point([x,y,z]),pivot=new T.Bone(),pieces=new T.Group()
  parent.add(pivot)
  pivot.name=make.name+(s===1?'.L':s===-1?'.R':'')
  pivot.position.copy(origin).sub(parent.userData.origin||new V())
  pivot.userData.origin=origin
  make(pieces,m,s)
  batch(pieces,levels)
  pieces.position.copy(origin).negate()
  pivot.add(pieces)
  return pivot
 }
 const hip=joint(body,0,575,0,waist)
 const trunk=joint(hip,0,536,0,coat)
 const hood=joint(trunk,0,222,0,head)
 const skirt=joint(hip,0,557,-18,tails)
 pool(root,0,0,1.46,1.17,0,.69,.011)
 const sides=[-1,1].map(s=>{
  const shoulder=joint(trunk,s*153,283,0,arm,s)
  const elbow=joint(shoulder,s*204,462,1,gauntlet,s)
  const thigh=joint(hip,s*84,664,0,leg,s)
  const knee=joint(thigh,s*84,959,0,boot,s)
  const shade=pool(root,s*.16,.06,.34,.62,0,.78,.013)
  return {s,shoulder,elbow,thigh,knee,shade}
 })
 if(!handheld){
  denLight(body)
  body.traverse(o=>{
   const mat=o.material
   if(mat?.envMap){
    const intensity=mat.userData.finish==='metal'?1.25:mat===m.cornea?.36:mat===m.face?.5:.33
    mat.envMapIntensity=intensity*(refuge?1.5:1)
   }
  })
 }
 let t=0,phase=0,stride=0,fall=0,lastX,lastZ,speed=0
 let distant=false
 function pose(dt,yaw,down=false,distance=0){
  const far=distance>(handheld?3.1:5.3)+(distant?-.4:.4)
  if(far!==distant){
   for(const {g,near,far:coarse} of levels)g.setDrawRange(far?near:0,far?coarse:near)
   distant=far
  }
  const {x,z}=root.position
  const travel=lastX===undefined?0:Math.hypot(x-lastX,z-lastZ)
  lastX=x;lastZ=z
  t+=dt
  const smooth=1-exp(-dt*12)
  const moving=!down&&travel<1&&travel>.0001
  // Integrate distance over short packet gaps on the remote client.
  speed+=((moving?Math.min(.4,travel):0)/Math.max(.001,dt)-speed)*smooth
  stride+=(Math.min(1,speed*.46)-stride)*smooth
  fall+=(Number(down)-fall)*(1-exp(-dt*7))
  phase+=dt*speed*4.4
  const step=sin(phase)*stride,breath=sin(t*1.83),lift=cos(phase*2)*stride
  body.position.y=(1445+lift*8-fall*435)*unit
  root.rotation.y=yaw
  hip.rotation.y=step*.072+.036*(1-stride)
  trunk.rotation.set(.018+stride*.077+.36*fall+breath*.007,-step*.16,step*.023-.019*(1-stride))
  hood.rotation.set(.01-breath*.014+.26*fall,.054*sin(t*.77)+step*.065,0)
  skirt.rotation.set(.04+stride*.23+fall*.83+.019*sin(t*1.9),-.09*step,-.025*step)
  for(const {s,shoulder,elbow,thigh,knee,shade} of sides){
   shoulder.rotation.set(s*.32*step-.16*fall,.045*s,s*(.032+breath*.009))
   elbow.rotation.x=-.092-.21*stride-.48*fall+s*.054
   const bend=Math.max(0,cos(phase)*s)*stride
   thigh.rotation.z=s*(.065-.033*stride)
   knee.rotation.y=s*.095
   thigh.rotation.x=-s*.48*step-.29*bend-.2*fall
   knee.rotation.x=.03+.78*bend+1.94*fall
   shade.position.z=.064-unit*(295*sin(thigh.rotation.x)+482*sin(thigh.rotation.x+knee.rotation.x))
   shade.material.opacity=.77-.55*bend-.44*fall
  }
 }
 root.userData.pose=pose
 pose(0,0)
 lastX=undefined
 models.set(scene,root)
 return root
}
export function hunterModel(scene,refuge=false){
 const g=models.get(scene)||build(scene,refuge)
 if(g.parent!==scene)scene.add(g)
 return g
}
