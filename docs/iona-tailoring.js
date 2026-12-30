import {fitPattern} from './keeper-fit.js'
// Cut patterns in hunter units. Each panel has its own grain direction and
// the bound edges follow the same splines as the cloth beneath them.
import * as T from './three.js'
import {V,PI,group,mesh,compact,std,oval} from './scene.js'
import {pbr} from './hunter-surfaces.js'
const {sin,cos,abs,max,min}=Math
const curve=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)))
const path=points=>{const c=curve(points);return t=>c.getPoint(t).toArray()}
function cloth(g,m,w,h,fn){
 const xyz=[],uv=[],indices=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const u=i/w,v=j/h,k=j*(w+1)+i,[x,y,z,s=u,t=v]=fn(u,v)
  xyz.push(x,y,z);uv.push(s,t)
  if(i*j)indices.push(k-w-2,k-w-1,k,k-w-2,k,k-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 geo.userData.panel=[w,h]
 return mesh(g,geo,m)
}
// Keep the full UVs and normals but skip intermediate cuts at room
// distance. A single range change per batch avoids new GPU allocations.
function finish(g,contact){
 const coarse=new Map()
 g.traverse(o=>{
  if(!o.isMesh)return
  const geo=o.geometry,m=o.material,p=geo.attributes.position
  if(!coarse.has(m))coarse.set(m,{ix:[],base:0})
  const record=coarse.get(m),{base,ix}=record
  const [w,h]=geo.userData.panel||[]
  if(w){
   for(let j=0;j<h;j+=3)for(let i=0;i<w;i+=3){
    const a=base+j*(w+1)+i,b=base+min(j+3,h)*(w+1)+i,n=min(3,w-i)
    ix.push(a,a+n,b+n,a,b+n,b)
   }
  }else if(!geo.parameters?.tubularSegments||geo.parameters.radius>1){
   const n=geo.index?.count??p.count
   for(let i=0;i<n;i++)ix.push(base+(geo.index?geo.index.getX(i):i))
  }
  record.base+=p.count
 })
 compact(g)
 for(const o of g.children){
  const geo=o.geometry,a=geo.index.array,b=coarse.get(o.material).ix
  const indices=new a.constructor(a.length+b.length)
  indices.set(a);indices.set(b,a.length)
  geo.setIndex(new T.BufferAttribute(indices,1))
  geo.setDrawRange(0,a.length)
  o.userData.near=a.length
  // Broad contact underneath the hood return, chin, clasp and lames.
  // This also works on the mobile path without screen-space occlusion.
  const p=geo.attributes.position,rgb=new Uint8Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const shade=contact(p.getX(i),p.getY(i),p.getZ(i),o.material)
   rgb.fill(Math.round(255*max(.18,min(1,shade))),i*3,i*3+3)
  }
  geo.setAttribute('color',new T.BufferAttribute(rgb,3,true))
  o.material.vertexColors=true
 }
 return near=>{
  for(const o of g.children){
   const n=o.userData.near
   o.geometry.setDrawRange(near?0:n,near?n:o.geometry.index.count-n)
  }
 }
}
const fall=d=>Math.exp(-d*d)
function bind(g,m,fn,r,n=64){
 const c=curve(Array.from({length:n+1},(_,i)=>fn(i/n).slice(0,3)))
 mesh(g,new T.TubeGeometry(c,n,r,7),m)
}
function stitches(g,m,fn,n){
 for(let i=0;i<n;i++)bind(g,m,u=>fn((i+.65*u)/n),.56,2)
}
function palette(){
 const wool=pbr('wool',0x292236,.77),facing=pbr('wool',0x655272,.62)
 const skin=pbr('hide',0x68422f,.88),steel=pbr('metal',0x62606a,.66),thread=pbr('metal',0xd6aa6c,.4)
 for(const mat of [wool,facing,skin,steel,thread])mat.side=T.DoubleSide
 thread.metalness=.76;thread.roughness=.78
 steel.roughness=1.12
 return {wool,facing,skin,steel,thread}
}
// Strands share a mipmapped grain field. Gaps at the edge break up the
// silhouette. Root-to-tip UVs supply the anisotropy tangent.
function argent(color=0xc3bfc6){
 const w=256,h=512,pixels=new Uint8Array(w*h*4)
 let seed=642
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const strands=Array.from({length:w},()=>[rand(),rand()])
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,t=j/h,b=i+sin(t*7+u*4)*3+sin(t*24+u*12)
  const [l,r]=strands[(Math.round(b)+w)%w]
  const f=(.33+.68*l+.105*cos(23*u+7*t)+.07*sin(113*u+4*t))*(.45+.55*min(1,t*4))*(.93+.07*rand())
  const cover=min(1,5*min(u,1-u))*(1-t**8)*min(1,t*15)
  pixels.set([min(255,219*f),min(255,211*f),min(255,204*f),Math.round(255*max(0,min(1,.5+1.2*(cover-r*.68-.16))))],4*(j*w+i))
 }
 const map=new T.DataTexture(pixels,w,h)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter;map.needsUpdate=true
 return new T.MeshPhysicalMaterial({map,color,alphaTest:.39,side:T.DoubleSide,roughness:.67,specularIntensity:.42,anisotropy:.56,anisotropyRotation:PI/2})
}
function tresses(g){
 const silver=argent(),under=std(0x74666a,0,.82)
 under.side=T.DoubleSide
 function card(left,right,bulge,base=false,width=12){
  const a=path(left),b=path(right)
  function point(u,v){
   const p=a(v),q=b(v),curl=sin(PI*u)
   return [p[0]+u*(q[0]-p[0])+1.25*curl*sin(v*10)+Math.sign(p[0])*max(0,v-.32)*10*sin(16*v+.03*q[0]),p[1]+u*(q[1]-p[1]),
    p[2]+u*(q[2]-p[2])+curl*(bulge+.53*sin(16*u+v*7)),u,v]
  }
  cloth(g,silver,width,32,point)
  if(base)cloth(g,under,8,18,(u,v)=>{
   const p=point(.04+.92*u,v*.88);p[2]-=3.2;return p
  })
 }
 for(const s of [-1,1]){
  // A fan of hair grows up from the temple, folds back under the
  // headdress, then separates into a few windblown locks at the ear.
  // The hair mass and lining occlude the open space beneath the cards.
  const roots=path([[1,61,65],[33,53,64],[52,26,52],[54,-6,43],[48,-42,39],[45,-78,34],[65,-122,56]])
  const tips=path([[18,87,38],[64,61,38],[83,33,34],[94,-6,28],[96,-54,20],[105,-98,12],[119,-160,30]])
  cloth(g,under,24,30,(u,v)=>{
   const a=roots(v),b=tips(v)
   return [s*(a[0]+u*(b[0]-a[0])),a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])+9*sin(PI*u)]
  })
  const guide=[
   [[-12,66,54],[17,63,74],[41,48,66],[54,23,48],[57,-13,38],[54,-52,43],[47,-90,42],[67,-144,67]],
   [[-9,64,56],[30,67,79],[59,57,76],[71,19,62],[67,-19,57],[64,-62,64],[77,-107,81],[84,-185,119]],
   [[23,79,45],[53,71,52],[74,54,42],[84,22,40],[94,-21,15],[97,-74,21],[97,-108,37],[108,-159,59]]
  ]
  function lock(k,j,drift){
   return guide[0].map((_,i)=>{
    const t=max(0,min(1.99,k+.17*sin(j*2.4+i*.9)+drift*i*.12))
    const a=guide[t|0][i],b=guide[(t|0)+1][i],u=t%1
    const x=a[0]+u*(b[0]-a[0]),y=a[1]+u*(b[1]-a[1]),z=a[2]+u*(b[2]-a[2])
    return [x*s+sin(i*1.5+j)*i*.85,y+5*cos(1.8*i+j)+j%4*i*1.3,z+5*cos(j*2+i)]
   })
  }
  card(lock(.04,0,0),lock(1.98,0,0),17,true)
  for(let j=0;j<13;j++){
   const k=j*.112+.09,d=.39*sin(j*5)
   const a=lock(k,j,d),b=lock(k+.47,j,d)
   for(let i=0;i<a.length;i++){
    const c=sin(PI*i/7)
    a[i][2]+=6*c;b[i][2]+=6*c
    if(i<2){a[i][2]-=7;b[i][2]-=7}
    if(i>4){
     const roll=(i-4)*18+6*cos(i+j*.3)
     a[i][2]+=roll;b[i][2]+=roll
     const wave=s*8*sin(i*2+j*.38)
     a[i][0]+=wave;b[i][0]+=wave
    }
    b[i][0]=a[i][0]+(b[i][0]-a[i][0])*(1-(i/7)**4)
   }
   card(a,b,1.6)
  }
  for(let j=0;j<8;j++){
   const x=52+j*2,h=sin(s+j)*13,z=59+1.8*j
   const a=[[19,67,59],[x,45,73],[x+7,2,z],[x+1+h*.43,-39,z-4],[x+7,-80+h,91],
    [x+16-h*.9,-120+h,120],[x+3-h,-134+h,138]].map(([x,y,z])=>[x*s,y,z])
   card(a,a.map(([x,y,z],i)=>[x+s*(10-1.5*i),y,z+1]),.55,false,4)
  }
 }
}
// Hood with a rolled return and a separate figured facing.
function veil(g,{wool,facing,thread}){
 const rim=path([[-126,-182,58],[-111,-104,64],[-94,-34,73],[-88,27,79],[-69,57,92],[-31,68,101],
  [-5,76,106],[28,71,103],[65,58,97],[88,27,83],[94,-34,70],[101,-104,77],[134,-182,52]])
 function drape(u,v){
  const [x,y,z]=rim(u),side=abs(2*u-1),pleat=sin(u*53+v*3)+.44*sin(u*94-v*4)
  const f=sin(PI*v),fall=v*v,drop=max(0,-y/130)
  return [x*(1+.13*f-.43*fall)+side*pleat*(3+4*drop),y+44*f-87*fall+pleat*(2+3*f),
   z-216*v+drop*8*sin(48*u+2*v),u*4,v*1.4]
 }
 cloth(g,wool,142,46,drape)
 cloth(g,wool,100,8,(u,v)=>{
  const [x,y,z]=drape(u,0)
  return [x*(1-.076*v),y-v*11,z-17*v,4*u,v*.2]
 })
 cloth(g,facing,142,12,(u,v)=>{
  const [x,y,z]=drape(u,.09*v)
  return [x*(1.015-.062*(1-v)**4),y+3-6*(1-v)**4,z+3,u*5,v*.19]
 })
 for(const v of [.002,.071,.09])bind(g,thread,u=>{const [x,y,z]=drape(u,v);return [x*1.025,y+4,z+4]},v?.84:1.55,140)
 stitches(g,thread,u=>{const [x,y,z]=drape(u,.04);return [x*1.023,y+4,z+4]},96)
 // Back pleats close the mantle behind the head.
 cloth(g,wool,68,26,(u,v)=>{
  const p=drape(.5+(.5-u)*.5,v*.15+.85)
  return [(u-.5)*180,-240+v*274,-92-11*cos(6*PI*u)+.04*p[2]]
 })
}
export function habit(g){
 const pieces=group(g),mats=palette()
 tresses(pieces);veil(pieces,mats)
 return finish(pieces,(x,y,z,m)=>{
  if(m===mats.wool||m===mats.facing||m===mats.thread)return 1
  return .88-.56*fall((y-76)/32)-.24*fall((abs(x)-92)/22)-.12*fall((y+65)/28)-.3*fall((y+158)/30)
 })
}

// The short violet mantle rests on the collar stand and overlaps a set
// of articulated shoulder lames. Its edge drops under the brooch pin.
export function mantle(chest){
 const g=group(chest,0,540,0),{wool,skin,thread,steel}=palette()
 const velvet=pbr('wool',0x562f53,.71)
 velvet.side=T.DoubleSide
 for(const side of [-1,1]){
  // Sweep across the deltoid from the collar to the outside of the arm.
  // The skirt is turned inward along its lower rim.
  for(let i=2;i>=0;i--){
   function plate(u,v){
    const a=(u-.5)*PI*1.7,f=cos(a),x=sin(a)
    const r=sin(v*1.66),roll=max(0,(v-.9)*10)**2
    const width=(98-4*i)*r-7*roll
    const tip=27*max(0,x)**4*(1-v)*r
    return [side*(153+13*i+x*width),-226-35*i-73*v-16*r*x-9*sin(a*3)*r+tip+5*roll,
     (109+4*i)*r*f-7*roll*f+4,3*u,v]
   }
   cloth(g,i===1?velvet:steel,60,20,plate)
   bind(g,thread,u=>plate(u,.9),2.6)
   bind(g,skin,u=>plate(u,.79),1.8)
   for(let k=0;k<8;k++)oval(g,thread,...plate(.31+.065*k,.72).slice(0,3),3.3,3.3,3.3)
  }
  const top=path([[-1,-253,127],[66,-249,108],[110,-226,80],[140,-218,-31],[82,-218,-99],[1,-222,-115]])
  const hem=path([[-1,-351,172],[86,-328,158],[158,-291,131],[210,-249,43],[195,-298,-99],[131,-307,-143],[0,-340,-161]])
  function panel(u,v){
   const a=top(u),b=hem(u),h=sin(v*PI),ridge=(sin(29*u-1.73*v)+.45*sin(63*u+v))*h
   const x=a[0]+(b[0]-a[0])*v+12*h*sin(u*PI)
   return [x*side,a[1]+(b[1]-a[1])*v+11*h+ridge*3.2+1.2*sin(66*u+3*v)*h,
    a[2]+(b[2]-a[2])*v+(13*h+ridge*4)*cos(u*PI),u*3,v*.81]
  }
  cloth(g,velvet,96,34,panel)
  bind(g,skin,u=>panel(u,1),5.6,100)
  bind(g,thread,u=>{const p=panel(u,.99);p[2]+=5*cos(PI*u);return p},1.44,100)
  stitches(g,thread,u=>{const p=panel(u,.907);p[1]+=1.6;p[2]+=1.2*cos(PI*u);return p},91)
 }
 // Bias-cut collar. The folds compress where the two ends tuck in.
 for(let i=0;i<3;i++){
  function fold(u,v){
   const a=2*PI*u,wave=sin(3*a+v+i)+.45*sin(6*a+i*2)
   const r=75+12*i+9*sin(PI*v)+wave*3+10*v
   return [r*sin(a),-188-i*24-v*39-17*cos(a)+8*sin(2*a+.6*i)+2*wave,r*cos(a)+7,3.3*u,.35*v]
  }
  cloth(g,wool,80,16,fold)
  bind(g,i===2?thread:skin,u=>fold(u,.91),1.6,88)
 }
 // Pinned cross clasp with a dished steel ground and a folded brass lip.
 const badge=group(g,-81,-313,164)
 badge.rotation.y=-.34
 const shape=new T.Shape()
 shape.moveTo(-4,24)
 for(const [x,y] of [[-4,24],[4,24],[3,10],[17,11],[17,3],[3,4],[4,-22],[-4,-22],[-3,4],[-17,3],[-17,11],[-3,10],[-4,24]])shape.lineTo(x,y)
 mesh(badge,new T.ExtrudeGeometry(shape,{depth:2,bevelSize:.76,bevelThickness:.83,bevelSegments:3}),thread,0,0,7)
 const flange=path([[0,7,0],[26,6,0],[29,8,0],[32,8,0],[34,5,0],[34,-4,0],[27,-10,0],[19,-14,0]])
 cloth(badge,steel,64,20,(u,v)=>{
  const [r,z]=flange(v)
  return [r*cos(2*PI*u),r*sin(2*PI*u),z,u,v]
 })
 for(const radius of [27,32])mesh(badge,new T.TorusGeometry(radius,1.7,8,48),thread,0,0,8)
 for(const x of [-26,26])oval(badge,thread,x,0,8,3,3,3)
 const detail=finish(g,(x,y,z,m)=>{
  const pin=m===velvet?.71*fall((x+81)/40)*fall((y+313)/38):0
  const overlap=m===steel?.49*fall((y+265+abs(x)*.12)/21):0
  const chin=.66*fall(x/78)*fall((y+219)/58)
  return 1-pin-overlap-chin-.28*fall((abs(x)-73)/27)*fall((y+252)/55)
 })
 fitPattern(g,'coat',true)
 return detail
}

export {cloth,path,bind,finish,stitches,argent,fall}
