// Third-person hunter. Pattern coordinates use the inventory portrait's
// vertical scale, measured down from the hood. Positive Z faces the viewer.
import * as T from './three.js'
import {group,mesh,pool,compact,V,PI} from './scene.js'
import {RoundedBoxGeometry} from './rounded.js'
import {partnerRig} from './partner.js'
import {materials} from './hunter-surfaces.js'
import {denLight} from './den-light.js'
import {fitPattern,hipY,kneeY,ankleY,femur,shinLength} from './keeper-fit.js'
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
 return mesh(p,new RoundedBoxGeometry(w,h,d,r>=4&&!handheld?2:1,r),m,x,-y,z)
}
function cord(p,m,path,r,steps=path.length*2,sides=6){
 const curve=new T.CatmullRomCurve3(path.map(point))
 return mesh(p,new T.TubeGeometry(curve,Math.max(3,steps*scale|0),r,sides),m)
}
// UV grids for tailored panels, sculpted sections and the face.
function surface(p,m,w,h,sample){
 w=Math.max(3,w*scale|0);h=Math.max(2,h*scale|0)
 const g=new T.BufferGeometry(),pos=[],uv=[],ix=[],shade=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const u=i/w,v=j/h,[x,y,z,s=u,t=1-v,visibility=1]=sample(u,v)
  pos.push(x,-y,z);uv.push(s,t)
  if(m.vertexColors)shade.push(visibility)
  const a=j*(w+1)+i,b=a+w+1
  if(i<w&&j<h)ix.push(a,b,a+1,b,b+1,a+1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.userData.grid=[w,h]
 g.setIndex(ix);g.computeVertexNormals()
 // Weld shading only at coincident UV splits. Keep open hems separate.
 const n=g.attributes.normal,tmp=new V(),other=new V()
 for(let i=0;i<=h;i++){
  const a=i*(w+1),b=a+w
  if(tmp.fromArray(pos,a*3).distanceToSquared(other.fromArray(pos,b*3))>1e-8)continue
  tmp.fromBufferAttribute(n,a).add(other.fromBufferAttribute(n,b)).normalize()
  n.setXYZ(a,tmp.x,tmp.y,tmp.z);n.setXYZ(b,tmp.x,tmp.y,tmp.z)
 }
 if(m.vertexColors){
  // Combine contact under overlapping layers with a short-range cavity
  // estimate. Opposite edge slopes cancel on a flat or sloping panel.
  const rgb=new Uint8Array(shade.length*3)
  for(let i=0;i<shade.length;i++){
   tmp.fromBufferAttribute(n,i)
   let hollow=0
   for(const step of [1,w+1]){
    if(step===1?(i%(w+1)===0||i%(w+1)===w):(i<step||i+step>=shade.length))continue
    let bend=0
    for(const k of [i-step,i+step]){
     other.fromArray(pos,k*3)
     other.x-=pos[i*3];other.y-=pos[i*3+1];other.z-=pos[i*3+2]
     bend+=other.normalize().dot(tmp)
    }
    hollow+=Math.max(0,bend)
   }
   const light=Math.round(255*shade[i]*(1-Math.min(.32,.31*hollow)))
   rgb.fill(light,i*3,i*3+3)
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3,true))
 }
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
// The crease crosses a section at y=centre+slope*sin(a). A narrow valley
// and a softer roll on one side give compression folds a directional lip.
function tuck(offset,r){
 const d=offset/r
 return .82*bell(d+1.23,1.24)-bell(d,.69)+.26*bell(d-1.13,.95)
}
function gather(a,y,side,creases){
 let f=0
 for(const [height,angle,span,slope,bow,depth,r] of creases){
  const d=a*side-angle,c=1-cos(d)
  if(c>span*span*2)continue
  f+=depth*exp(-2*c/(span*span))*tuck(y-height-slope*sin(d)-bow*c,r)
 }
 return f
}
const sleeve=[
 [378,.6,1.35,-19,-8,4,8],[389,2.7,1.1,21,-7,5,8],
 [421,-.12,1.22,22,8,7,9],[441,.38,1.06,-23,4,9,9],
 [457,1.1,1.16,11,11,5,7],[433,2.4,1.35,29,12,7,10],
 [453,-2.36,1.1,-14,1,6,8]
]
const breeches=[
 [713,.1,1.16,32,9,4.5,9],[742,.7,1.18,-20,15,4,8],
 [803,2.5,.98,23,-12,5,10],[840,.42,1.24,-32,8,4.8,8],
 [892,-.3,1.22,35,10,6,11],[916,.4,1.08,-24,5,8,9],
 [931,-.68,1.2,19,-6,5,8],[898,2.9,1.38,-23,8,6,10],
 [925,2.56,1.26,20,-9,8,9],[947,3.66,1.32,12,-7,6,8]
]
const shin=[
 [977,2.8,1.64,-17,4,8,8],[998,3.55,1.25,16,1,7,9],
 [989,.38,1.3,17,12,6,9],[1019,.3,1.5,-29,-7,6,9],
 [1073,1.75,1.36,-23,-6,5,10],[1086,-.42,1.23,21,9,6,9]
]
const leather=[
 [1123,1,1.4,-12,1,3,7],[1175,-.3,1.6,15,6,3,8],
 [1237,1.3,1.12,24,-8,3,10],[1268,.1,1.54,-22,4,5,10],
 [1296,-.11,1.55,14,6,6,9],[1314,1.29,1.22,-14,4,4,10],
 [1285,3.1,1.4,21,-2,5,10],[1326,-.15,1,-11,-6,4,9]
]
const cuff=[
 [478,.05,1.66,20,5,5,8],[490,2.65,1.51,-18,4,4,7],
 [542,.2,1.13,-17,8,4,8],[573,1.54,1.56,19,1,4,9],
 [630,.5,1.47,13,5,3.5,7]
]
function displace(pt,a,f){
 pt[0]+=sin(a)*f
 pt[2]+=cos(a)*f
}
function compression(side,creases){
 return (pt,a)=>{
  const y=pt[1]+side*3.4*sin(pt[1]*.046+a*2)
  displace(pt,a,gather(a,y,side,creases))
 }
}
function form(p,m,rows,fold=0,n=32,alter=null,height=0){
 function profile(u,v){
  const [y,c,z,w,d,gap=0]=sampleRows(rows,v,!!fold)
  const a=PI+(u-.5)*(PI-gap)*2
  const f=fold*(.49*sin(a*5+y*.018)+.26*cos(a*8-y*.021)+.13*sin(a*12+2*sin(a*3)+y*.041))
  const pt=[c+(w+f)*sin(a),y,z+(d+f)*cos(a),u*Math.max(1,rows[1][3]*.032),(rows[0][0]-y)/205]
  alter?.(pt,a,v,u)
  return pt
 }
 surface(p,m,n,height||(rows.length-1)*(fold?4:1),profile)
 return (u,v)=>profile(u,v).slice(0,3)
}
function path(fn,n=16){return Array.from({length:n+1},(_,i)=>fn(i/n))}
// Rounded cut edges and recessed stitch channels share the centreline.
// Parallel normals keep the band from inverting as it crosses a shoulder.
function strapLine(p,m,points,width){
 const curve=new T.CatmullRomCurve3(points.map(point)),length=curve.getLength()
 const steps=Math.ceil(length/8)
 function locate(u,v){
  const a=curve.getPointAt(v),t=curve.getTangentAt(v)
  // Rotate from the back to the chest over the shoulder, preserving
  // the direction of the cut edges even when the tangent points up.
  const front=a.z>0?1:-1
  const across=new V(-t.y*front,t.x*front,0)
  across.lerp(new V(1,0,0),T.MathUtils.smoothstep(t.z,.5,.88))
  across.addScaledVector(t,-t.dot(across)).normalize()
  const outer=t.clone().cross(across)
  const k=2*u-1,edge=abs(k)
  const arch=2.8-1.55*k*k-1.2*pow(edge,12)-.56*bell(edge-.78,.083)
  a.addScaledVector(across,k*width*.5).addScaledVector(outer,arch)
  return [a.x,-a.y,a.z,u*width/163,-v*length/180]
 }
 surface(p,m.strap,18,steps,locate)
 for(const u of [0,1]){
  cord(p,m.edge,path(t=>locate(u,t),steps),1.47,steps,8)
  for(let i=3;i<length-5;i+=8){
   const seam=u?.89:.11
   cord(p,m.edge,[locate(seam,i/length),locate(seam,(i+4.6)/length)],.6,3,4)
  }
 }
}
// Leather bands squeeze into their backing, then roll over to the flesh side.
function band(p,m,x,y,z,w,d,h,slope=0,lean=0){
 const section=[[0,-6],[.06,-2],[.16,0],[.26,-.75],[.51,.48],[.76,-.75],[.87,0],[.96,-2],[1,-7]]
 const at=(u,v)=>{
  const a=u*2*PI,[t,lip]=sampleRows(section,v,true),r=lip+.54*sin(5*a+y)
  return [x+lean*t+sin(a)*(w+r),y+t*h+slope*sin(a)+1.5*cos(a*2),z+cos(a)*(d+r),u*2,-t*h/160]
 }
 surface(p,m.strap,40,12,at)
 for(const t of [.25,.75])cord(p,m.edge,path(u=>at(u,t),40),.75,40,5)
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
 cowl(p,m)
}
function cowl(p,m){
 // Full shell with swept cheeks, peaked crown, padded binding and a dark return.
 const hoodRows=[[15,0,-10,.1,.12,0],[18,0,-8,22,34,0],[29,0,-4,45,73,0],[50,0,-1,62,108,0],
  [65,0,-2,71,128,0],[86,0,-4,79,133,.42],[116,0,-5,89,131,.78],[146,0,-7,97,123,1.02],
  [174,0,-11,101,113,1.13],[193,0,-17,98,105,1.03],[216,0,-20,90,103,.82],[246,0,-22,100,102,.71],[275,0,-26,111,96,.57]]
 const folds=[
  [137,1.8,.92,-42,-13,5,12],[176,1.93,1.14,-30,8,8,13],
  [198,1.42,.71,26,5,7,10],[219,2.36,1.35,-24,4,7,11],
  [129,-1.39,.88,-34,-4,5,12],[173,-1.57,1.13,36,7,8,12],
  [199,-1.38,.79,-10,5,6,9],[201,-2.61,1.2,34,9,7,12]
 ]
 const shape=(pt,a,v,u)=>{
  const side=sin(a),y=pt[1],rise=T.MathUtils.smoothstep(v,0,.35)
  pt[1]+=11*side*bell(v-.68,.21)+3*sin(4*a)*sin(v*PI)
  pt[1]+=4*bell(y-68,30)*bell(Math.min(u,1-u),.044)
  pt[2]-=6*bell(u-.5,.14)*rise
  const seam=bell(u-.5,.009)+bell(Math.min(u,1-u)-.017,.005)
  displace(pt,a,rise*(gather(a,y,1,folds)+2.3*sin(7*a+v*4)-1.4*seam))
 }
 const hood=form(p,m.coat,hoodRows,1.7,112,shape,76)
 const inset=form(p,m.lining,hoodRows.map(([y,x,z,w,d,g])=>[y+4,x,z,w*.923,d*.924,g]),1.4,56,shape,52)
 for(const side of [0,1])surface(p,m.coat,6,76,(u,v)=>{
  const outside=hood(side,v),inside=inset(side,v)
  const edge=outside.map((x,i)=>T.MathUtils.lerp(x,inside[i],u))
  edge[2]+=1.9*sin(PI*u)
  return [...edge,u*.08,-v*1.5]
 })
 // Inner cowl follows the jaw, returning under the collar.
 form(p,m.lining,[[74,0,-4,48,64,.4],[110,0,-3,71,81,.86],[149,0,-3,83,87,1.06],[181,0,-4,86,90,.87],[212,0,-4,82,92,.77],[247,0,-6,85,86,.53]],2.1,56,shape,40)
 sphere(p,m.lining,0,136,-5,77,92,78,34)
 for(const s of [-1,1])sphere(p,m.lining,s*65,156,-3,18,57,59,24)
 const split=4/12
 for(const u of [0,1]){
  const welt=t=>hood(u,split+(1-split)*t)
  const seam=t=>hood(u+(1-2*u)*.019*Math.min(1,t*15),split+.64*t)
  cord(p,m.edge,path(welt,52),1.86,52,9)
  cord(p,m.strap,path(seam,44),1.12,44)
  for(let j=1;j<29;j++){
   const stitch=t=>hood(u+(1-2*u)*.011,split+.58*t/29)
   cord(p,m.edge,[stitch(j),stitch(j+.54)],.48,3,5)
  }
 }
 cord(p,m.strap,[...path(t=>hood(0,split*(1-t)),16),...path(t=>hood(.5,t),48).slice(1)],1.42,64)
}
function coat(p,m,side,armed,{mantle=false}={}){
 sphere(p,m.lining,0,209,22,61,54,49,24)
 // Curved collar stand joins the lapels behind the hood.
 const collar=form(p,m.coat,[[196,0,-9,109,110,1.04],[203,0,-8,114,112,.99],[226,0,-4,116,108,.89],[259,0,-8,126,96,.68],[284,0,-6,146,90,.66]],2.1,64,
  (pt,a)=>{pt[1]+=3*sin(2*a)+7*cos(a)+18*bell(abs(a-PI)-2.1,.38)})
 const rim=[...path(v=>collar(0,.49*(1-v)),10),...path(u=>collar(u,0),64).slice(1),...path(v=>collar(1,.49*v),10).slice(1)]
 cord(p,m.strap,rim,2.32,84,9)
 surface(p,m.coat,64,6,(u,v)=>{
  const [x,y,z]=collar(u,0)
  return [x*(1-.08*v),y-1.9*sin(PI*v)+3*v,z*(1-.08*v),u*2.7,v*.05]
 })
 form(p,m.black,[[185,0,0,45,48],[220,0,0,75,68],[252,0,0,127,78],[305,0,0,165,91],[371,0,2,146,100],
 [433,0,0,121,88],[529,0,0,115,84],[590,0,-6,133,91],[681,0,-5,139,86]],3.2,52)
 // Overlapping scarf turns with offset tension at the sides of the neck.
 for(let i=0;i<4;i++){
  const y=179+16*i
  form(p,m.lining,[[y,0,0,58+i*4,55],[y+6,0,5,72+i*3,70],[y+19,0,7,79+i*3,76],[y+32,0,5,73+i*3,72],[y+36,0,3,62,69]],1.4,56,(pt,a,t)=>{
   pt[1]+=sin(a+i*1.18)*10+14*cos(a)+sin(3*a+i*.7)*3
   pt[5]=.53+.47*bell(t-.53,.29)
   displace(pt,a,1.9*tuck((t-.54)*40+5*sin(a*2+i),4))
  })
 }
 const darts=[
  [351,1.78,1,44,-12,6,13],[411,1.52,.85,-38,15,7,12],
  [470,1.22,.84,36,3,5,10],[501,1.3,1.22,-24,8,6,10],
  [344,-1.8,1.1,-39,-11,5,10],[416,-1.45,.96,41,8,6,13],
  [476,-1.03,.92,-36,8,6,10],[514,-1.32,1.16,30,9,7,9],
  [458,3.33,1.4,-29,-19,5,14],[508,2.9,1.37,23,-8,6,11]
 ]
 const over=form(p,m.coat,[[209,0,-12,83,72,.56],[230,0,-11,112,89,.65],[262,0,-9,171,103,.57],
 [309,0,-6,194,115,.51],[367,0,-5,175,116,.5],[454,0,-4,150,106,.61],[530,0,-5,144,105,.68],[592,0,-8,159,113,.7]],3.4,80,(pt,a)=>{
  const [x,y,z]=pt
  const strap=z<0?abs(abs(x)-abs(y-409)*.91):abs(abs(x)-abs(y-335)*.85)
  const press=3.6*bell(strap,20)+5*bell(y-543+17*sin(a),25)
  displace(pt,a,gather(a,y,1,darts)-press)
  pt[5]=1-.31*bell(strap,22)-.25*bell(y-546+17*sin(a),36)
 },68)
 for(const u of [0,1])cord(p,m.edge,path(t=>over(u,.55+.45*t)),2)
 for(const s of [-1,1]){
  // Flared lapels with raised piping and press studs.
  const edges=[[66,219,63,94,210,11],[62,249,97,134,218,47],[59,275,112,121,279,101],[58,342,115,103,310,117],[75,419,93,79,418,96]]
  const lapel=(u,v)=>{
   const [x,y,z,a,b,c]=sampleRows(edges,v,true)
   return [s*(x+(a-x)*u),y+(b-y)*u,z+(c-z)*u+10*sin(u*PI),u*.52,-v*1.4]
  }
  surface(p,m.coat,23,38,lapel)
  surface(p,m.strap,7,38,(u,v)=>{
   const [x,y,z]=lapel(1-u*.12,v)
   return [x+s*1.7*sin(PI*u),y+3*u,z-6*u,u*.05,-v*1.4]
  })
  cord(p,m.edge,path(t=>lapel(1,t),32),2.1)
  cord(p,m.strap,path(v=>lapel(.934,v)),1.27)
  sphere(p,m.brass,s*114,284,105,5,5,3)
  if(!mantle)cord(p,m.silver,[[s*58,192,18],[s*58,202,68],[s*45,225,87],[s*30,241,93],[8,265,106]],1.22,27,9)
  const back=[[-s*117,576,-66],[-s*69,482,-104],[-s*14,419,-121-s*3],[s*78,333,-116],
   [s*109,252,-86],[s*103,232,-53],[s*97,216,-6],[s*92,212,44],[s*79,225,84]]
  const chest=s<0?[[-68,249,120],[-58,273,129],[-44,293,133],[0,331,134],[83,368,112],[112,384,40]]:
   [[69,253,121],[62,280,133],[50,301,141],[2,352,148],[-56,417,116],[-102,485,85],[-129,561,45]]
  // Route the shoulder harness under the preceptor’s fitted collar.
  if(mantle){
   back.pop()
   for(const pt of chest)pt[2]-=56*bell(pt[1]-251,58)
  }
  strapLine(p,m,[...back,...chest],s<0?32:34)
 }
 pad(p,m.strap,0,408,-125,60,63,9,6).rotation.z=PI/4
 pad(p,m.brass,0,408,-131,6,55,5)
 pad(p,m.brass,0,398,-131,32,6,5)
 for(const s of [-1,1])sphere(p,m.brass,s*29,408,-131,3,3,2)
 if(!mantle){
  pad(p,m.silver,8,270,109,4.7,39,5)
  pad(p,m.silver,8,262,110,25,4.5,5)
 }
 for(let i=0;i<4;i++){
  const y=375+i*42,z=108-i*3
  const latch=(u,v)=>{
   const q=2*u-1,t=2*v-1
   return [8+74*q,y+12*t-2.4*q*q,z+5-6*q*q-4*t**6-.64*bell(abs(t)-.69,.094),u*.87,-v*.14]
  }
  surface(p,m.strap,24,12,latch)
  for(const d of [-1,1])cord(p,m.edge,path(u=>latch(u,.5+.34*d)),.81,16,5)
  buckle(p,m,21,y,z+8,24,24)
  for(const x of [-53,65])sphere(p,m.brass,x,y-1,z+2,3,3,2)
 }
 for(const [x,y,z] of [[29,323,151],[-88,464,103]])buckle(p,m,x,y,z,35,23,-.68)
 for(let i=0;i<4;i++){
  const g=group(p,54+14*i,-355-i*4,129-i*3)
  g.rotation.z=-.21
  form(g,m.silver,[[-31,0,0,1,1],[-28,0,0,4,4],[-20,0,0,5,5],[19,0,0,5,5],[21,0,0,6,6]],.07,24,null,15)
  form(g,m.strap,[[-9,0,0,7,7],[12,0,0,7,7]],0,16)
 }
}
// The two skirts overlap behind the buckle, ease over the upper thigh
// and open at the inseam. Weight each hem with the leg on that side.
function skirtFront(p,m,s){
 function panel(u,v){
  const opening=T.MathUtils.smoothstep(v,.65,1)
  const x=-10+u*(164+11*v)+opening*(32*(1-u)+3)
  const y=520+v*193+(28*sin(u*2.57)+5*u-18+6*s)*v**3-11*s*u
  const seam=3.5*bell(u-.17,.12)-4.5*bell(u-.35,.086)+3.8*bell(u-.56,.14)
  const z=104+29*T.MathUtils.smoothstep(v,.15,.89)+seam*v-73*(x/170)**3
    -6*bell(v-.23,.1)+2*s
  return [s*x,y,z,u*s,-v*1.1,1-.37*bell(v-.14,.12)-.18*bell(u-.35,.09)]
 }
 surface(p,m.coat,28,27,panel)
 const edge=t=>t<.5?panel(0,2*t):panel(2*t-1,1)
 cord(p,m.edge,path(edge,50),2.1,50)
 cord(p,m.strap,path(t=>panel(t,.96),24),1.22,24)
 for(const v of [.28,.51,.74]){
  const [x,y,z]=panel(.12,v)
  sphere(p,m.brass,x,y,z+1,3.4,3.4,3.4,10)
 }
}
function waist(p,m,keeper=false){
 if(keeper){
  // A shaped seat with a saddle seam tucked between the inner thighs.
  form(p,m.black,[[510,0,-7,118,93],[570,0,-5,135,100],[618,0,-9,146,106],
   [645,0,-10,145,98],[661,0,-11,103,78],[669,0,-8,60,54],[670,0,-7,1,1]],2,54,
   (pt,a)=>{pt[2]-=3.5*bell(pt[0],5)*cos(a)},32)
 }else form(p,m.black,[[526,0,-7,126,100],[581,0,-8,142,102],[663,0,-4,145,97],[698,0,-6,98,74],[712,0,-8,38,49]],4,44)
 if(!keeper)for(const side of [-1,1]){
  const flap=form(p,m.coat,[[553,side*45,88,55,8],[604,side*50,100,52,12],[679,side*68,86,46,10]],1.2,24,
   (pt,a,t)=>{pt[1]+=side*sin(a)*18*t})
  cord(p,m.edge,path(t=>flap(t,1)),2)
  for(let j=0;j<2;j++)sphere(p,m.brass,side*(25+j*9),595+j*43,111-j*4,4,4,3)
 }
 band(p,m,0,525,-6,keeper?166:160,keeper?138:125,48,-19)
 buckle(p,m,55,537,keeper?129:116,47,41,.13)
 for(const s of [-1,1]){
  const g=group(p,116*s,-579,keeper?106:88)
  g.rotation.y=s*.72;g.rotation.z=s*.11
  form(g,m.strap,[[-45,0,0,26,9],[-38,0,0,33,16],[-12,0,0,35,19],[29,0,0,35,22],[42,0,0,32,17],[46,0,0,17,7],[46,0,0,1,1]],1.3,32)
  const lid=form(g,m.coat,[[-48,0,1,25,7],[-43,0,8,35,16],[-30,0,14,36,14],[-9,0,17,36,9],[0,0,19,33,5]],.85,32,
   (pt,a,t)=>{pt[1]+=6*t*t*cos(a*2)})
  cord(g,m.edge,path(u=>lid(u,.89),32),1.15,32)
  pad(g,m.strap,0,6,26,16,65,9)
  buckle(g,m,0,6,32,17,18)
  sphere(g,m.brass,0,21,31,3,3,2)
  for(let i=0;i<2;i++){
   const pocket=group(p,(37+i*62)*s,-562,-135+i*24)
   pocket.rotation.y=-s*(.32+i*.44)
   pad(pocket,m.strap,0,0,0,55,72,32,6)
   pad(pocket,m.coat,0,-17,-18,55,37,10)
   sphere(pocket,m.brass,0,-9,-25,4,4,2)
  }
 }
}
// A few deep, diverging folds at the belt, shallow tension lines between
// them and turned-back front panels. Depth and direction vary separately.
function tails(p,m){
 const pleats=[
  [.044,-.006,16,.022],[.106,.025,-11,.033],[.166,-.014,18,.042],
  [.227,.033,11,.021],[.316,-.038,27,.043],[.39,.016,15,.026],
  [.47,-.014,21,.034],[.563,-.025,26,.041],[.601,.022,15,.024],
  [.705,-.033,19,.046],[.78,.036,22,.041],[.844,-.01,13,.028],
  [.901,.039,18,.034],[.965,-.014,11,.018]
 ]
 const tears=[[.045,53,.009],[.125,27,.01],[.212,97,.009],[.237,30,.008],
  [.349,38,.012],[.489,148,.013],[.552,49,.009],[.68,78,.012],
  [.749,31,.006],[.867,103,.01],[.946,27,.009]]
 const rows=[[554,151,107,-6],[617,171,120,-9],[708,184,146,-22],[819,197,158,-33],
  [955,222,185,-53],[1097,253,223,-75],[1227,273,242,-94]]
 function panel(u,v){
  const [y,w,d,z]=sampleRows(rows,v,true),edge=Math.min(u,1-u)
  const a=PI+(u-.5)*(4.96-.21*v+.08*sin(v*5+u*7))
  let f=0,hem=17*sin(21*u)+24*sin(34*u+1)+8*cos(101*u)+3*sin(237*u)
  for(const [start,lean,depth,width] of pleats){
   const l=(u-start-lean*v-.008*sin(v*4+start*26))/width
   f+=depth*(.28+v*.81+.2*sin(v*5+start*33))*(bell(l,1)-.68*bell(l+.89,.44))
  }
  for(const [centre,cut,width] of tears)hem+=cut*Math.max(0,1-abs(u-centre)/width)
  f+=4*sin(49*u+11*v+sin(19*u))*bell(v-.16,.2)+2.6*sin(86*u+3*v)*v
  f+=18*bell(edge,.024)*v-3*bell(edge-.014,.004)
  const drop=(hem+118*bell(edge,.096)+33*sin(a)*cos(a))*pow(v,4)
  return [sin(a)*(w+f)+v*v*12, y-drop, z+cos(a)*(d+f)-29*v*v,u*5.5,-v*3.5,1-.39*bell(v-.05,.105)]
 }
 const n=192,h=38
 surface(p,m.coat,n,h,panel)
 // Match the actual tessellation along tears, even on the mobile mesh.
 const N=n*scale|0,H=h*scale|0
 for(const side of [0,1]){
  surface(p,m.strap,8,h,(u,v)=>{
   const [x,y,z]=panel(side+.018*u*(1-side*2),v)
   const inset=4.8*Math.min(1,u*4)
   return [x-Math.sign(x)*inset,y,z-inset,u*.12,-v*3.5]
  })
  cord(p,m.edge,path(v=>panel(side,v),H),2.2,h,8)
 }
 surface(p,m.strap,n,5,(u,v)=>{
  const [x,y,z]=panel(u,1)
  return [x*.982**v,y+1.65*sin(PI*v),z-(z+116)*.018*v,u*5.5,v*.045]
 })
 for(const u of [.014,.24,.5,.76,.986])cord(p,m.strap,path(t=>panel(u,t),H),1.53,h)
 cord(p,m.edge,path(u=>panel(u,1),N),1.55,n)
}
function leg(p,m,s){
 const x=84*s
 form(p,m.black,[[631,x,0,56,56],[694,x,0,75,87],[756,x,0,72,79],[852,x,1,61,65],
 [913,x,2,57,62],[953,x,4,60,66],[969,x,4,60,65],[975,x,4,51,57]],2.5,48,compression(s,breeches),70)
 if(s>0)for(const y of [759,816]){
  band(p,m,x,y,1,y<800?76:72,y<800?83:78,23,-10*s)
  buckle(p,m,x+s*18,y+9,y<800?84:79,25,22,s*.12)
 }
}
function boot(p,m,s){
 const x=84*s
 // Close the articulated knee through the full kneeling range.
 sphere(p,m.black,x,959,3,56,61,60,32)
 form(p,m.black,[[922,x,0,39,39],[950,x,4,54,60],[973,x,3,54,58],[987,x,2,58,61],[1031,x,0,51,57],[1081,x,0,48,54],[1138,x,0,49,47]],2.2,44,compression(s,shin),44)
 // Carry the boot shaft over the instep as a continuous vamp.
 const shaft=form(p,m.coat,[[1098,x,0,55,59],[1114,x,0,57,63],[1181,x,-3,56,59],[1258,x,-4,48,50],
 [1294,x,0,52,56],[1322,x,0,45,52],[1347,x,11,48,66],[1366,x,37,51,94],
 [1379,x,53,54,113],[1394,x,58,59,122],[1411,x,59,61,124],[1427,x,59,59,122]],1.4,52,(pt,a)=>{
  const y=pt[1],toe=T.MathUtils.smoothstep(y,1340,1402)
  displace(pt,a,gather(a,y,s,leather)+3.6*toe*sin(a)**2*cos(a))
  pt[0]+=s*toe*cos(a)*4
  pt[1]+=toe*(3*cos(a*2)-4*bell(cos(a)-.6,.24))
 },72)
 for(const y of [1136,1190]){
  band(p,m,x,y,-1,60,66,21,s*2)
  buckle(p,m,x,10+y,68,23,20)
 }
 for(const u of [.24,.76])cord(p,m.strap,path(t=>shaft(u,t*.81),40),1.65,40)
 cord(p,m.strap,path(t=>shaft(t,.81),52),1.65,52)
 form(p,m.lining,[[1413,x,57,60,124],[1418,x,57,65,130],[1424,x,57,66,131],[1440,x,57,65,129],[1447,x,57,61,125],[1449,x,57,57,118],[1449,x,57,1,1]],.1,52,null,18)
 cord(p,m.edge,path(t=>[x+65*sin(t*2*PI),1420,57+131*cos(t*2*PI)],36),1.8)
 for(let i=0;i<6;i++){
  const y=1250+i*18,z=52+Math.max(i-2,0)*6
  for(const side of [-1,1]){
   sphere(p,m.brass,x+side*22,y,z-3,4,4,3,9)
   cord(p,m.strap,[[x+side*22,y,z],[x,y+8,z+9],[x-side*22,y+17,z+4]],2.3,5)
  }
 }
}
function arm(p,m,s,armed,{plates=true}={}){
 form(p,m.black,[[252,s*155,0,43,50],[301,s*165,0,69,74],[352,s*174,2,64,63],
 [415,s*192,0,56,54],[467,s*205,0,50,52],[501,s*207,1,43,44]],2.85,48,compression(s,sleeve),52)
 if(!plates)return
 // The three overlapping leaves sit higher at the neck than at the
 // deltoid. Roll the skirt inward to give each plate a substantial lip.
 for(let i=2;i>=0;i--){
  const y=222+i*33,x=s*(147+i*11)
  const rows=[[-2,.1,.1],[3,30,34],[14,54,61],[33,71,82],[58,81,94],
   [70,85,97],[74,86,98],[77,85,97],[79,81,93],[75,76,88],[66,73,85]]
  const panel=(u,v)=>{
   const a=2*PI*u,[h,w,d]=sampleRows(rows,v,true)
   const lat=s*sin(a),f=cos(a),rim=h/79
   const swell=1+.055*f-.038*lat*f+.025*sin(3*a+i*.73)
   const drop=lat*(23+3*i)*rim+rim*(5*f+6*sin(3*a+s*.43)*s)
   const groove=1.25*bell(h-64,2.5)+.77*bell(h-70,1.7)
   return [x+sin(a)*(swell*w*(1.12-i*.054)-groove)+s*rim*4,y+h+drop,
    f*(d*(1.08-i*.05+.035*lat)-groove)-4*rim,u*2.6,-v*.79,
    i===0?1:.5+.5*T.MathUtils.smoothstep(h,40,61)]
  }
  surface(p,i===1?m.scale:m.coat,64,26,panel)
  for(const [t,r,mat] of [[.695,1.66,m.edge],[.445,1.27,m.strap]])
   cord(p,mat,path(u=>panel(u,t),64),r,64,8)
  for(let j=0;j<12;j++){
   const u=(j+.33)/12,pt=panel(u,i?.405:.369)
   sphere(p,m.brass,...pt.slice(0,3),3.55,3.55,3.55,12)
  }
 }
 band(p,m,s*187,390,0,64,62,21,10*s,4*s)
}
function gauntlet(p,m,s,armed,relaxed=false){
 const x=s*248
 form(p,m.coat,[[445,s*198,0,34,35],[464,s*204,4,53,52],[480,s*207,5,56,55],[518,s*217,9,54,53],[553,s*225,17,47,49],
 [607,s*238,28,41,42],[637,s*242,32,43,44],[668,x,37,36,35]],1.9,44,compression(s,cuff),48)
 for(const [y,w,c,z] of [[501,61,214,7],[594,49,236,26],[638,48,244,34]]){
  band(p,m,c*s,y-2,z+1,w+2,w,26,10*s,5*s)
  for(const dx of [-21,0,21])sphere(p,m.brass,c*s+dx,y+11+dx*s*.15,z+w,3,3,3,9)
 }
 form(p,m.black,[[640,x,34,38,41],[672,x,40,34,39],[700,x,50,38,47],[727,x,50,32,42],[742,x,50,21,32]],2,32)
 if(relaxed){
  // Stagger the knuckles and curl the little finger farther into the palm.
  for(let i=0;i<4;i++){
   const z=20+i*19,y=722+3*sin(i),r=i===0?8.4:9.4
   const bend=34-i*5,len=[42,54,60,54][i]
   const tip=[x+6-bend,y+len,z+(i-1)*2]
   const knuckle=[x+11,y,z]
   cord(p,m.black,[[x+16,698,z],knuckle,[x+13,y+len*.46,z],[x+7-bend*.36,y+len*.81,z],tip],r,18,10)
   sphere(p,m.black,...tip,r,r,r,12)
   sphere(p,m.black,...knuckle,r+1,r+3,r+1,12)
   cord(p,m.strap,[[x+21,677,z],[x+37-abs(i-1.5)*3,701,z],[x+27,721,z]],.96,7,5)
  }
  cord(p,m.black,[[x-11,683,60],[x-22,697,83],[x-25,714,94],[x-32,733,89]],11,16,10)
  sphere(p,m.black,x-32,733,89,11,11,11,12)
  return
 }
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
 if(s<0&&!armed){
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
  if(o.material.vertexColors&&!o.geometry.attributes.color){
   const color=new Uint8Array(o.geometry.attributes.position.count*3).fill(255)
   o.geometry.setAttribute('color',new T.BufferAttribute(color,3,true))
  }
  if(!batches.has(o.material))batches.set(o.material,{base:0,indices:[]})
  const b=batches.get(o.material),g=o.geometry,{base,indices}=b
  b.base+=g.attributes.position.count
  const params=g.parameters
  // Spheres use a unit radius and carry their actual size on the mesh.
  if(g.userData.fine||(params?.radius!=null&&params.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)<1.5))return
  const [w,h]=g.userData.grid||[params?.radialSegments??params?.widthSegments,params?.tubularSegments??params?.heightSegments]
  if(!w||!h||!g.index){
   const count=g.index?.count??g.attributes.position.count
   for(let i=0;i<count;i++)indices.push(base+(g.index?g.index.getX(i):i))
   return
  }
  const dx=w>=36?4:w>=16?3:w>=6?2:1,dy=h>=36?4:h>=18?3:h>=7?2:1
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
// Bake relative shapes after batching so trim, lining and cast shadows all
// follow the same motion. Only four scalar weights change during a frame.
function drape(skirt){
 const panels=skirt.children[0].children
 for(const mesh of panels){
  const g=mesh.geometry,{position,normal}=g.attributes
  const shape=new T.BufferGeometry()
  shape.setIndex(new T.BufferAttribute(g.index.array.subarray(0,g.drawRange.count),1))
  const offsets=[],normals=[]
  for(const mode of ['stride','trail','sway','kneel']){
   const pos=position.clone()
   for(let i=0;i<pos.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const h=Math.max(0,(-y-604)/630),side=Math.tanh(x/108)
    const front=T.MathUtils.smoothstep(z,-203,102)
    const ripple=sin(x*.028+z*.013+h*4)
    // The advancing knee pushes out the front facing, while the other
    // tail drags behind. Keep all vertices within the waistband fixed.
    if(mode==='kneel'){
     const bend=.76*T.MathUtils.smoothstep(-y,613,1078)
     pos.setXYZ(i,x,-613+(y+613)*cos(bend)-z*sin(bend),(y+613)*sin(bend)+z*cos(bend))
    }
    if(mode==='stride')pos.setXYZ(i,x+23*h*front,y+side*22*h*front,z+side*h*(53+105*front))
    if(mode==='trail')pos.setXYZ(i,x+side*h*36,y+h*h*(64-29*front),z-h*(124-83*front+16*ripple))
    if(mode==='sway')pos.setXYZ(i,x+59*h*h,y+side*h*12,z+h*h*(29*side+12*ripple))
   }
   shape.setAttribute('position',pos)
   shape.computeVertexNormals()
   const norm=shape.attributes.normal.clone()
   for(let i=0;i<pos.array.length;i++){
    pos.array[i]-=position.array[i]
    norm.array[i]-=normal.array[i]
   }
   offsets.push(pos);normals.push(norm)
  }
  g.morphTargetsRelative=true
  g.morphAttributes={position:offsets,normal:normals}
  mesh.updateMorphTargets()
 }
 let swing=0,drag=0,bank=0,lastYaw
 return (dt,yaw,step,stride,t,fall)=>{
  const delta=yaw-(lastYaw??yaw)
  lastYaw=yaw
  const turn=T.MathUtils.clamp(Math.atan2(sin(delta),cos(delta))/Math.max(.001,dt)*.2,-1,1)
  swing+=(step-swing)*(1-exp(-dt*18))
  drag+=(stride-drag)*(1-exp(-dt*6))
  bank+=(turn+.23*sin(t*1.67)-.42*swing-bank)*(1-exp(-dt*7))
  for(const panel of panels){
   const weights=panel.morphTargetInfluences
   weights[0]=swing*(1-fall)
   weights[1]=drag*(1-fall)+.065*sin(t*2.07)
   weights[2]=bank*(1-fall)
   weights[3]=fall
  }
 }
}
const models=new WeakMap()
function build(scene,refuge,arsenal){
 const root=new T.Group(),body=group(root),m=materials(),levels=[]
 for(const mat of [m.coat,m.black,m.scale,m.lining])mat.vertexColors=true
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
  make(pieces,m,s,!!arsenal)
  batch(pieces,levels)
  pieces.position.copy(origin).negate()
  pivot.add(pieces)
  return pivot
 }
 const hip=joint(body,0,575,0,waist)
 const trunk=joint(hip,0,536,0,coat)
 const hood=joint(trunk,0,222,0,head)
 const skirt=joint(hip,0,557,-18,tails)
 const animateCloth=drape(skirt)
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
 if(!refuge){
  const parts=root.userData.silhouette=[]
  body.traverse(o=>{if(o.isMesh)parts.push(o)})
 }
 const gear=arsenal&&(root.userData.gear=partnerRig(trunk,sides,arsenal,unit))
 let low=0,t=0,phase=0,stride=0,fall=0,lastX,lastZ,speed=0
 let distant=false
 function pose(dt,yaw,down=false,distance=0,stance=[0,0,0,0,0],position=root.position){
  const far=distance>(handheld?3.1:5.3)+(distant?-.4:.4)
  if(far!==distant){
   for(const {g,near,far:coarse} of levels)g.setDrawRange(far?near:0,far?coarse:near)
   distant=far
  }
  const {x,z}=position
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
  low+=(stance[4]*(1-fall)-low)*(1-exp(-dt*16))
  body.position.y=(1445+lift*8-fall*435-low*152)*unit
  root.rotation.y=yaw
  hip.rotation.y=step*.072+.036*(1-stride)
  trunk.rotation.set(.018+stride*.077+.36*fall+breath*.007,-step*.16,step*.023-.019*(1-stride))
  hood.rotation.set(.01-breath*.014+.26*fall-.58*stance[1],.054*sin(t*.77)+step*.065,0)
  animateCloth(dt,yaw,step,stride,t,fall)
  for(const {s,shoulder,elbow,thigh,knee,shade} of sides){
   shoulder.rotation.set(s*.32*step-.16*fall,.045*s,s*(.032+breath*.009))
   elbow.rotation.x=-.092-.21*stride-.48*fall+s*.054
   const bend=Math.max(0,cos(phase)*s)*stride
   thigh.rotation.z=s*(.065-.033*stride)
   knee.rotation.y=s*.095
   thigh.rotation.x=-s*.48*step-.29*bend-.2*fall-.67*low
   knee.rotation.x=.03+.78*bend+1.94*fall+1.2*low
   shade.position.z=.064-unit*(295*sin(thigh.rotation.x)+482*sin(thigh.rotation.x+knee.rotation.x))
   shade.material.opacity=.77-.55*bend-.44*fall
  }
  gear?.update(dt,stance,step,breath,fall)
 }
 root.userData.pose=pose
 pose(0,0)
 lastX=undefined
 models.set(scene,root)
 return root
}
export function hunterModel(scene,refuge=false,arsenal){
 const g=models.get(scene)||build(scene,refuge,arsenal)
 if(g.parent!==scene)scene.add(g)
 return g
}

// Weight the tailoring pieces before batching. The coat and the boots
// overlap in pattern space, so they need different weights at the same Y.
// Joint order is pelvis, hem, then thigh / shin / foot on each side.
function weightUniform(part,base,arm=0){
 const smooth=T.MathUtils.smoothstep,p=new V()
 part.updateWorldMatrix(true,true)
 part.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,pos=g.attributes.position
  const index=new Uint8Array(pos.count*4),weight=new Uint8Array(index.length)
  for(let i=0;i<pos.count;i++){
   const y=-p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).y
   let a=0,b=0,w=0
   if(arm){
    if(y<490||arm<0){b=arm<0?1:2;w=smooth(y,282,422)}
    else if(y<655){a=2;b=3;w=smooth(y,492,570)}
    else{a=3;b=4;w=smooth(y,702,755)}
   }else if(base===1){b=1;w=smooth(y,638,1110)}
   else if(base>=2){
    if(y<880){b=base;w=smooth(y,673,786)*smooth(abs(p.x)+Math.max(0,y-740),0,45)}
    else if(y<1180){a=base;b=a+1;w=smooth(y,kneeY-48,kneeY+47)}
    else{a=base+1;b=a+1;w=smooth(y,1285,1370)}
   }
   const k=i*4
   index[k]=a;index[k+1]=b
   weight[k+1]=Math.round(w*255);weight[k]=255-weight[k+1]
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(index,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weight,4,true))
 })
}
// Keep the working elbow and tool in the same shoulder chain. The other
// hand hangs independently of the ribcage as the keeper leans and turns.
function keeperArms(g){
 const bones=[]
 function bone(parent,name,x,y,z){
  const b=new T.Bone()
  b.name=name;b.position.set(x,y,z)
  parent.add(b);bones.push(b)
  return b
 }
 const spine=bone(g,'Chest',0,0,0)
 const working=bone(spine,'Shoulder.R',-151,-330,0)
 const free=bone(spine,'Shoulder.L',151,-330,0)
 const forearm=bone(free,'Elbow.L',39,-205,-10)
 const wrist=bone(forearm,'Wrist.L',42,-200,40)
 const elbow=group(working,-39,-205,-10)
 g.updateWorldMatrix(true,true)
 return {working,free,forearm,wrist,elbow,skeleton:new T.Skeleton(bones)}
}

function keeperRig(body){
 const bones=[]
 function bone(name,x,y){
  const b=new T.Bone()
  b.name=name;b.position.set(x,y,0);body.add(b);bones.push(b)
  return b
 }
 const pelvis=bone('Pelvis',0,0),hem=bone('Coattails',0,-585)
 const legs=[-1,1].map(s=>{
  const side=s<0?'.R':'.L',x=s*84
  return {s,thigh:bone('Thigh'+side,x,-hipY),shin:bone('Shin'+side,x,-kneeY),foot:bone('Foot'+side,x,-ankleY)}
 })
 body.updateWorldMatrix(true,true)
 const skeleton=new T.Skeleton(bones)
 const down=new V(0,-1,0),up=new V(0,1,0),axis=new V(),pole=new V(),twist=new T.Quaternion()
 // Solve in the unscaled pattern frame so tailoring a wider or taller
 // keeper doesn't stretch the bones or change the ground contact.
 function plant(leg,x,z,lift,yaw,rock){
  const {s,thigh,shin,foot}=leg
  foot.position.set(x,-ankleY+lift,z)
  foot.rotation.set(rock,yaw,0,'YXZ')
  thigh.position.set(s*84,-hipY,0).applyQuaternion(pelvis.quaternion).add(pelvis.position)
  axis.subVectors(foot.position,thigh.position)
  const d=axis.length(),along=(femur**2-shinLength**2+d*d)/(2*d)
  axis.divideScalar(d)
  pole.set(sin(yaw),0,cos(yaw))
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  shin.position.copy(thigh.position).addScaledVector(axis,along)
   .addScaledVector(pole,Math.sqrt(Math.max(0,femur**2-along**2)))
  twist.setFromAxisAngle(up,yaw*.73)
  thigh.quaternion.setFromUnitVectors(down,pole.subVectors(shin.position,thigh.position).normalize()).multiply(twist)
  shin.quaternion.setFromUnitVectors(down,pole.subVectors(foot.position,shin.position).normalize()).multiply(twist)
 }
 return {skeleton,pelvis,hem,legs,plant}
}

// Each keeper has a separate skeleton. The pair of index ranges, joint
// weights and all other vertex data are shared by all five uniforms.
export function houseUniform(){
 const m=materials()
 const wool=m.lining.clone()
 wool.onBeforeCompile=m.lining.onBeforeCompile;wool.customProgramCacheKey=m.lining.customProgramCacheKey
 wool.vertexColors=true;wool.color.setHex(0x353339)
 for(const mat of [m.coat,m.black,m.scale,m.lining])mat.vertexColors=true
 const parts=[]
 function pattern(build){
  const pieces=new T.Group(),levels=[]
  build(pieces)
  batch(pieces,levels)
  const templates=pieces.children.map(({geometry,material},i)=>{
   const far=new T.BufferGeometry()
   for(const [name,attribute] of Object.entries(geometry.attributes))far.setAttribute(name,attribute)
   far.setIndex(geometry.index)
   far.setDrawRange(levels[i].near,levels[i].far)
   return {geometry,far,material}
  })
  parts.push(templates)
 }
 pattern(g=>{
  const belt=group(g),coat=group(g)
  waist(belt,m,true);tails(coat,m)
  fitPattern(belt,'belt');fitPattern(coat,'tails')
  weightUniform(belt,0);weightUniform(coat,1)
  for(const s of [-1,1]){
   const side=group(g),panel=group(g)
   skirtFront(panel,m,s)
   fitPattern(panel,'belt');weightUniform(panel,s<0?2:5)
   leg(side,m,s);boot(side,{...m,coat:m.strap},s)
   fitPattern(side,'legs');weightUniform(side,s<0?2:5)
  }
 })
 function jacket(g,slender,mantle=false){
  const tunic=group(g)
  coat(tunic,m,0,false,{mantle})
  // Bridge the moving hood and the fixed collar over the nape.
  form(tunic,m.lining,[[152,0,-26,53,54],[186,0,-22,65,65],[224,0,-19,79,75],[250,0,-19,96,77],[278,0,-20,109,69]],1.8,48)
  fitPattern(tunic,'coat',slender);weightUniform(tunic,0)
  for(const s of [-1,1]){
   const sleeve=group(g)
   arm(sleeve,m,s,false,{plates:!mantle})
   if(s===1)gauntlet(sleeve,m,s,true,true)
   fitPattern(sleeve,'sleeve');weightUniform(sleeve,0,s)
  }
 }
 pattern(g=>jacket(g,false))
 pattern(g=>{gauntlet(g,m,-1,true);fitPattern(g,'sleeve')})
 pattern(g=>cowl(g,m))
 pattern(g=>jacket(g,true,true))
 pattern(g=>jacket(g,true))
 return (parent,color,id)=>{
  const tailored=id!=='storage'&&id!=='gate',habit=id==='training'
  const cloth=m.coat.clone(),ranges=[]
  cloth.color.setHex(color)
  cloth.onBeforeCompile=m.coat.onBeforeCompile
  cloth.customProgramCacheKey=m.coat.customProgramCacheKey
  const body=group(parent,0,1449*unit,0)
  body.scale.setScalar(unit)
  const rig=keeperRig(body)
  const chest=group(rig.pelvis,0,-540),hood=group(chest,0,322,6)
  const width={plan:.878,shop:.927,training:.887,gate:1,storage:1.015}[id]
  chest.scale.set(width,1,{plan:.95,training:.958,shop:1.012,storage:1.052,gate:1}[id])
  hood.scale.set(1/width,1,1/chest.scale.z)
  const jacketRoot=group(chest,0,540)
  const arms=keeperArms(jacketRoot),{elbow}=arms
  for(const [i,anchor] of [body,jacketRoot,elbow,hood].entries()){
   if(i===3&&tailored)continue
   const origin=[[0,0,0],[0,0,0],[190,535,10],[0,222,0]][i]
   const g=group(anchor,...origin)
   const pattern=i===1&&tailored?(habit?4:5):i
   for(const part of parts[pattern]){
    const mat=part.material===m.coat?cloth:i===0&&part.material===m.black?wool:part.material
    const o=i<2?new T.SkinnedMesh(part.far,mat):mesh(g,part.far,mat)
    if(i<2){
     g.add(o);o.bind(i?arms.skeleton:rig.skeleton,anchor.matrixWorld)
     if(!part.far.boundingSphere)part.far.computeBoundingSphere()
     o.boundingSphere=part.far.boundingSphere.clone()
     o.boundingSphere.radius+=200
    }
    o.receiveShadow=true
    ranges.push({o,part})
   }
  }
  pool(parent,0,0,1.32,.93,0,.86,.015)
  return {rig,arms,chest,elbow,hood,detail(near){
   for(const {o,part} of ranges)o.geometry=near?part.geometry:part.far
  }}
 }
}
