// Architectural finishes are built once, in metres, inside the existing
// masonry. No per-frame work, new lights or changes to the navigation grid.
import * as T from './three.js'
import {currentMap,cryptX,cryptZ} from './layout.js'
import {handheld} from './touch.js'
import {columns,rows} from './routes.js'

const {PI,sin,cos,min,max,abs}=Math
const V=T.Vector3,tau=2*PI
const pale=0xe2d6bd,slate=0x827b77,gold=0xe6b568,iron=0x575253,oak=0xb07e54
const sides=[-1,1]
export function architecture(scene,{surface,hardware}){
 const map=currentMap()
 const root=new T.Group()
 root.name='Architecture'
 scene.add(root)
 let seed=6501
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const stone=surface('medieval_blocks_03',0xffffff,3.6)
 const timber=surface('wood_table_001',0xffffff,2.3)
 const alloy=hardware(0xffffff)
 const glass=new T.MeshBasicMaterial({color:new T.Color(1.8,1.8,1.8)})
 const ivy=new T.MeshStandardMaterial({roughness:.78})
 const ink=new T.Color(),batches=new Map()
 let region=0
 // Keep the roof and mouldings in spatial batches. Build indexed faces
 // directly rather than merging a scene full of individual blocks.
 function batch(m){
  const key=m.id+':'+region
  if(!batches.has(key))batches.set(key,{m,pos:[],uv:[],rgb:[],idx:[],tile:m.userData.tile||1})
  return batches.get(key)
 }
 function vertex(b,p,u,v,c,k=1){
  b.pos.push(p.x,p.y,p.z)
  b.uv.push(u/b.tile,v/b.tile)
  ink.setHex(c)
  b.rgb.push(ink.r*k,ink.g*k,ink.b*k)
  return b.pos.length/3-1
 }
 function face(m,a,b,c,d,tint,k=1){
  const g=batch(m),w=a.distanceTo(b),h=a.distanceTo(d)
  const i=vertex(g,a,0,0,tint,k)
  vertex(g,b,w,0,tint,k);vertex(g,c,w,h,tint,k);vertex(g,d,0,h,tint,k)
  g.idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 // Sweep a moulding along a path. The up vector sets its cross-section
 // in the plane of a wall, diagonal roof rib or horizontal ring.
 const up=new V(0,1,0)
 function rail(m,points,width,depth,c,axis=up,square=false){
  const g=batch(m),n=square?4:handheld?5:7
  let distance=0
  for(let i=0;i<points.length;i++){
   const p=points[i],t=points[min(points.length-1,i+1)].clone().sub(points[max(0,i-1)]).normalize()
   const side=new V().crossVectors(axis,t)
   if(side.lengthSq()<.0001)side.set(1,0,0)
   side.normalize()
   const out=new V().crossVectors(t,side)
   if(i)distance+=p.distanceTo(points[i-1])
   const start=g.pos.length/3
   for(let j=0;j<=n;j++){
    const a=(j+(square?.5:0))*tau/n
    const u=square?Math.sign(cos(a)):cos(a),v=square?Math.sign(sin(a)):sin(a)
    const q=p.clone().addScaledVector(side,u*width).addScaledVector(out,v*depth)
    const id=vertex(g,q,distance,j*width*tau/n,c,.82+.18*abs(v))
    if(i&&j)g.idx.push(id-n-2,id-1,id,id-n-2,id,id-n-1)
   }
   if(square&&(i===0||i===points.length-1))g.idx.push(start,start+1,start+2,start,start+2,start+3)
  }
 }
 function beam(m,a,b,w,d,c,axis){rail(m,[a,b],w,d,c,axis,true)}
 function arc(n,point){
  return Array.from({length:n+1},(_,i)=>point(i/n))
 }
 function band(m,p,r,t,c,normal=up,n=24){
  rail(m,arc(n,f=>p(r*cos(f*tau),r*sin(f*tau))),t,t,c,normal)
 }
 // Four curved sails meet along the diagonals of each bay. The profile
 // follows the existing pointed arches, with shaded springing and a
 // lighter ridge. Separate vertices along the folds preserve the crease.
 function vault(l,r,t,b,top,rise,style='stone'){
  const x=(l+r)/2,z=(t+b)/2,w=(r-l)/2,d=(b-t)/2
  const regal=style==='gilt',lair=style==='nest',size=min(w,d)
  const tint=lair?0x896273:regal?0xaaa5a4:0xb2aca0
  const n=handheld?5:8
  const h=a=>top-rise*(.45*a+.55*a*a)
  const g=batch(stone),u0=rand()*4,v0=rand()*4
  for(const s of sides)for(const k of sides)for(const flip of [false,true]){
   let previous
   for(let j=0;j<=n;j++){
    const a=j/n,q=a*(2-a),y=h(a)
    const point=f=>new V(x+s*w*(flip?q:f),y,z+k*d*(flip?f:q))
    const light=1.09-.43*a*a
    const span=flip?d:w,v=v0+q*(flip?w:d)+rise*a
    const left=vertex(g,point(q),u0+q*span,v,tint,light)
    vertex(g,point(1),u0+span,v,tint,light)
    if(j){
     g.idx.push(previous,left,previous+1)
     if(j<n)g.idx.push(previous+1,left,left+1)
    }
    previous=left
   }
  }
  const radius=min(.18,size*.046)
  for(const s of sides)for(const k of sides){
   const axis=new V(s*d,0,-k*w).normalize()
   const rib=arc(n,a=>new V(x+k*w*a*(2-a),h(a)-.018,z+s*d*a*(2-a)))
   rail(stone,rib,radius,radius*1.28,lair?0x684151:pale,axis)
   if(regal){
    const fine=rib.map(p=>p.clone().addScaledVector(up,-radius*1.21))
    rail(alloy,fine,radius*.225,radius*.23,gold,axis)
   }
  }
  const boss=min(.41,size*.16)
  band(regal?alloy:stone,(u,v)=>new V(x+u,top-.12,z+v),boss,boss*.22,regal?gold:slate,up,12)
  beam(alloy,new V(x,top+.03,z),new V(x,top-.29,z),boss*.44,boss*.44,regal?gold:iron)
 }
 function vaults(xs,zs,top,rise,style){
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++)
   vault(xs[i-1],xs[i],zs[j-1],zs[j],top,rise,style)
 }
 // A local wall coordinate system: positive depth projects into the room.
 function panel(x,z,angle){
  const a=cos(angle),b=sin(angle)
  return (u,y,v=0)=>new V(x+u*a+v*b,y,z+v*a-u*b)
 }
 // Shallow blind arcades with stepped reveals. Place these only on
 // uninterrupted wall faces, never across doorways or destructible panels.
 function niche(p,u,base,r,body,style){
  const normal=p(0,0,1).sub(p(0,0)),spring=base+body,rise=r*1.42
  const at=(a,y,v=0)=>p(u+a,y,v)
  const outline=arc(handheld?10:16,f=>{
   const a=f*2-1
   return at(r*a*(2-abs(a)),spring+rise*(1-abs(a))*(1+.55*abs(a)),.106)
  })
  const shade=style==='blood'?0x532e38:style==='drain'?0x35474b:0x4f4846
  face(stone,at(-r,base,.021),at(r,base,.021),at(r,spring,.021),at(-r,spring,.021),shade)
  const g=batch(stone),i=vertex(g,at(0,spring,.021),r,0,shade)
  for(const [j,a] of outline.entries()){
   const point=a.clone().addScaledVector(normal,-.085)
   const v=vertex(g,point,2*r*j/(outline.length-1),point.y-spring,shade)
   if(j)g.idx.push(i,v-1,v)
  }
  rail(stone,outline,.116,.105,pale,normal)
  rail(alloy,outline.map(v=>v.clone().addScaledVector(normal,.1)),.024,.028,style==='drain'?iron:gold,normal)
  for(const s of sides){
   const side=s*r
   beam(stone,at(side,base,.086),at(side,spring,.086),.116,.107,pale,normal)
   for(const y of [base+.12,spring-.06])beam(stone,at(side-.18,y,.11),at(side+.18,y,.11),.09,.135,slate,normal)
  }
  beam(stone,at(-r-.19,base,.105),at(r+.19,base,.105),.107,.162,pale,normal)
  if(style==='tomb'){
   const step=body/3
   for(let j=0;j<3;j++){
    const y=base+(j+.5)*step
    beam(stone,at(-r+.09,y,.072),at(r-.09,y,.072),step*.44,.056,j===1?slate:0xa69781,normal)
    beam(alloy,at(-.33*r,y,.132),at(.33*r,y,.132),.07,.014,0xb99a63,normal)
    for(const s of sides)beam(alloy,at(s*.66*r,y-.036,.13),at(s*.66*r,y+.036,.13),.036,.021,iron,normal)
   }
   band(alloy,(a,b)=>at(a,spring+.49*r+b,.093),r*.34,.046,gold,normal,12)
  }else if(style==='drain'){
   for(let j=-3;j<=3;j++){
    const a=j*r*.235
    beam(alloy,at(a,base,.091),at(a,spring+rise*(1-abs(j)/4),.091),.033,.044,iron,normal)
   }
   for(const y of [.31,.86])beam(alloy,at(-r,base+y*body,.14),at(r,base+y*body,.14),.048,.035,0x928068,normal)
  }else{
   const y=spring+.15*r
   band(alloy,(a,b)=>at(a,y+b,.098),r*.52,.036,gold,normal,16)
   if(style==='star'){
    for(let j=0;j<8;j++){
     const a=j*PI/4,h=j%2?.52:.91
     const ray=(u,v)=>at(r*(cos(a)*u-sin(a)*v),y+r*(sin(a)*u+cos(a)*v),.14)
     face(alloy,ray(.06,0),ray(.26,.136),ray(h,0),ray(.26,-.136),gold)
    }
    for(const k of sides){
     const d=.4*r*k
     beam(alloy,at(d,base+.23,.091),at(d,y-r,.091),.028,.037,gold,normal)
    }
   }else if(style==='blood'){
    for(const s of sides){
     const path=[at(0,y+.68*r,.12),at(s*r*.47,y,.12),at(0,base+.4,.12)]
     rail(alloy,path,.052,.04,gold,normal)
     face(glass,at(0,y+.37*r,.086),at(s*r*.25,y,.086),at(0,y-.52*r,.086),at(0,y,.08),0xaa111f)
    }
   }else{
    beam(alloy,at(0,base+.3,.122),at(0,y+.66*r,.122),.052,.04,gold,normal)
    beam(alloy,at(-.69*r,y,.117),at(.69*r,y,.117),.061,.046,gold,normal)
   }
  }
 }
 function coffers(l,r,t,b,y,nx,nz){
  const dx=(r-l)/nx,dz=(b-t)/nz
  for(let i=0;i<=nx;i++){
   const x=l+i*dx
   beam(timber,new V(x,y,t),new V(x,y,b),.154,.2,oak)
   for(let j=0;j<=nz;j++){
    const z=t+j*dz
    if(!i)beam(timber,new V(l,y,z),new V(r,y,z),.136,.16,oak)
    if(!i||i===nx){
     const s=i?-1:1
     beam(timber,new V(x,y-.86,z),new V(x+s*.93,y,z),.11,.093,oak)
    }
    if(i<nx&&j<nz){
     const c=x+dx/2,k=z+dz/2
     face(timber,new V(x,y+.1,z),new V(x+dx,y+.1,z),new V(x+dx,y+.1,z+dz),new V(x,y+.1,z+dz),i%2?0x775131:0x976848)
     for(const s of sides){
      beam(timber,new V(c+s*.41*dx,y,z),new V(c+s*.41*dx,y,z+dz),.084,.082,0x684732)
      beam(timber,new V(x,y,k+s*.41*dz),new V(x+dx,y,k+s*.41*dz),.084,.082,0x684732)
     }
    }
    beam(alloy,new V(x,y-.25,z),new V(x,y+.12,z),.21,.22,iron)
   }
  }
 }
 // Copper risers on either side of a grated overflow, with bent returns
 // and thicker collars where the pipe is fastened to the masonry.
 function sluice(x,z,angle,y){
  const p=panel(x,z,angle),normal=p(0,0,1).sub(p(0,0))
  const copper=0x97a78d
  niche(p,0,.16,1.25,2.53,'drain')
  for(const s of sides){
   const u=s*1.92
   const bend=arc(6,t=>p(u+s*.49*(1-cos(t*PI/2)),y-.49+.49*sin(t*PI/2),.18))
   rail(alloy,[p(u,0,.18),...bend,p(3*s,y,.18),p(3.3*s,y,-.06)],.16,.16,copper,normal)
   for(const h of [.5,2.34,y-.7]){
    beam(alloy,p(u-.27,h,.07),p(u+.27,h,.07),.081,.094,iron,normal)
    rail(alloy,[p(u,h-.075,.18),p(u,h+.075,.18)],.194,.194,0xb28a50,normal)
   }
  }
 }
 // Vines radiate from joints rather than tiling a foliage texture.
 function vine(p,u,y,len){
  const path=arc(10,t=>p(u+.21*sin(9*t+u)+.34*t,y-len*t,.17+.08*sin(5*t)))
  rail(ivy,path,.027,.021,0x443831)
  for(let i=0;i<(handheld?20:34);i++){
   const a=rand()*9.97,j=Math.floor(a),v=path[j].clone().lerp(path[j+1],a-j)
   const size=(.12+rand()*.16)*(1-.054*a),s=i%2?1:-1
   const tip=v.clone().add(new V(s*size,-size,rand()*.16))
   const mid=v.clone().lerp(tip,.42)
   const c=rand()<.26?0xa19752:rand()<.5?0x5c7947:0x384b32
   face(ivy,v,mid.clone().add(new V(s*size*.53,size*.71,.04)),tip,
    mid.clone().add(new V(-s*size*.61,-size*.55,-.05)),c)
  }
 }
 function vesper(){
  // Open nave: keep rain, skylights and the breakable windows exposed.
  for(const s of sides){
   const p=panel(s*4,0,-s*PI/2)
   beam(stone,p(-12.5,10.3),p(12.5,10.3),.22,.17,slate)
   for(let z=-10;z<=10;z+=5){
    for(const offset of [-1.5,0,1.5]){
     const arch=arc(10,t=>p(z+offset+.75*cos(PI*t),10.55+1.4*sin(PI*t)))
     rail(stone,arch,.108,.115,pale,new V(1,0,0))
    }
    for(const k of sides)beam(timber,p(z+k*2.5,10.38),p(z+k*.92,12.4),.13,.15,oak)
   }
  }
  const east=panel(22.66,0,-PI/2)
  for(const z of [-10.35,-1.08,1.19])niche(east,z,.74,.82,2.44,z<0?'star':'cross')
  region++
  vaults(cryptX,cryptZ,5.54,2.19)
  vaults([8.84,16.16],[-35.3,-28.7],1.05,2.42)
  vaults([28.39,33.61],[-33.52,-29.55,-25.26],4.1,1.86)
  vaults([23.28,28.35,35.25,38.7],[-24.7,-19.7,-15,-12.25,-7.3,-4,2.1,6.72],5.37,1.8)
  const west=panel(23.34,0,PI/2)
  for(const z of [-16,-13,-9.7,-2.33,1.23])niche(west,-z,.48,1,1.86,z===-13||z>0?'cross':'tomb')
  region++
  vaults(columns,rows,4.5,.94)
  coffers(43,55,-24,-10,7.6,3,3)
  region++
  coffers(55.25,84.75,-23.75,-9.25,7.8,6,3)
  for(const z of [-21.2,-12.16])niche(panel(55.34,z,PI/2),0,1.15,1.44,2.55,'star')
  region++
  vaults([55.3,60,66,74,80,84.7],[-8.7,-5,3,6.7],8.95,2,'gilt')
 }
 function abbessberg(){
  const steps=[-21,-16,-11,-6,-1]
  vaults([7,15],steps,9.84,4.43,'gilt')
  for(const pair of [[2.31,7],[15,19.69]])vaults(pair,steps,9.84,4.43)
  vaults([-7.72,-3,1.7],[-1.7,1.7],4.93,1.08)
  vaults([2.3,8,14,19.7],[-31.7,-24.32],4.74,1.01)
  region++
  vaults([20.3,22,28,34,37.7],[-13.68,1.66],7.39,2.76)
  sluice(37.66,-3.55,-PI/2,4.48)
  coffers(20.4,37.65,-31.6,-14.3,7.32,3,3)
  vaults([38.32,44.5,50.68],[-7.68,-3,1.68],6.35,1.54)
  vaults([38.32,45.7],[-29.7,-23,-15,-8.32],9.9,3.4)
  region++
  vaults([2.32,6,16,19.68],[2.32,8,16,23,29.68],7.39,2.14)
  sluice(2.34,10,PI/2,5.65)
  sluice(2.34,23,PI/2,4.9)
  vaults([20.32,25,34,37.68],[2.32,8,16,23,29.68],9.86,2.9,'gilt')
  region++
  vaults([38.32,43,53,57.68],[2.3,10.5,17.5,29.68],9.89,3.18,'gilt')
  sluice(57.66,14,-PI/2,6.1)
  for(const x of [42,54])niche(panel(x,2.34,0),0,.54,1.59,3.12,'drain')
 }
 function blackthorn(){
  for(const x of [16,34]){
   const p=panel(x,-7.08,0),scale=x===16?1:.79
   for(const s of sides)for(let i=0;i<7;i++)
    vine(p,s*(2.51+i*.23),scale*(8.23-i*.26),scale*(1.7+rand()*3.48))
  }
  for(const [x,z] of [[-5,14],[7,14],[19,14],[25,14],[37,14],[-3.5,-7],[9,-7],[25,-7],[6,34],[29,34]]){
   const p=panel(x,z,0)
   for(let i=0;i<6;i++)vine(p,i*.35-1,1.86,.52+rand()*1.25)
  }
  region++
  const aisles=[-35.7,-30,-23.5,-17.32]
  vaults([-5.68,-3,5,8.68],aisles,-.56,1.65)
  vaults([9.32,12,22,24.68],aisles,-.56,1.65)
  for(const [x,s] of [[8.66,-1],[9.34,1],[24.66,-1]]){
   const wall=panel(x,-26,s*PI/2)
   for(const u of [-1.38,0,1.38])niche(wall,u,-4.56,.52,1.84,u?'tomb':'cross')
  }
  region++
  vaults([25.32,28,37,39.68],aisles,2.44,2.9,'nest')
  // Blackthorn roots break through the east wall. Each trunk splits
  // into smaller, luminous veins just above the crypt floor.
  for(const z of [-33,-27,-20]){
   for(let j=-2;j<=2;j++){
    const phase=rand()*tau,length=4.18+rand()*.91
    const root=arc(14,t=>new V(39.55-.14*cos(phase+10*t)-min(1,Math.exp(-15*t)),
     2.42-t*length,z+sin(phase+t*8)*.24+j*t*1.36))
    rail(stone,root,.14,.11,0x6f343b,new V(1,0,0))
    if(j%2)rail(glass,root.map(p=>p.clone().add(new V(-.103,0,0))),.021,.028,0x560610,new V(1,0,0))
   }
  }
 }
 function choir(){
  vaults([-28,28],[-22,-11,0,11,22],23.9,9.3,'gilt')
  for(const s of sides){
   const p=panel(27.98*s,0,-s*PI/2)
   for(const z of [-16.5,-5.5,5.5,16.5]){
    const inner=abs(z)<11
    for(const k of sides)niche(p,z+k*2.94,1.21,inner?1.32:1.09,inner?3.85:3.32,inner?'blood':'cross')
   }
  }
  // Suspended rose of nine lights. Project the iron leading below the
  // panes so it reads in silhouette even under the hall's crimson bloom.
  const rose=(x,z)=>new V(x,21.47,z)
  for(const r of [1.24,6.9,7.35])band(alloy,rose,r,.133,gold,up,54)
  for(let j=0;j<9;j++){
   const a=tau*j/9
   const at=(r,w)=>rose(r*cos(a)-w*sin(a),r*sin(a)+w*cos(a))
   const tip=at(7.34,0)
   beam(alloy,tip,tip.clone().addScaledVector(up,2.44),.064,.064,iron)
   for(const k of sides){
    const petal=[at(1.24,0),at(3.68,1.11*k),at(5.36,1.05*k),at(6.9,0)]
    face(glass,...petal,j%3?0xb61833:0xe04231)
    rail(alloy,petal,.093,.11,gold)
    if(k===1)beam(alloy,petal[0],petal[3],.062,.098,iron)
    beam(alloy,at(2.25,.44*k),at(5.27,1.92*k),.071,.087,gold)
   }
   band(alloy,(u,v)=>rose(tip.x*.71+u,tip.z*.71+v),.67,.052,gold,up,14)
  }
 }
 if(map==='vesper')vesper()
 if(map==='abbessberg')abbessberg()
 if(map==='graveyard')blackthorn()
 if(map==='choir')choir()
 for(const {m,pos,uv,rgb,idx} of batches.values()){
  m.vertexColors=true
  m.side=T.DoubleSide
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  const part=new T.Mesh(geo,m)
  part.receiveShadow=true
  root.add(part)
 }
}
