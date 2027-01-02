import * as T from './three.js'
import {PI,group,compact,box,cyl,mesh,glow,pool,lit,std,tex,limestone} from './scene.js'
import {archivolt} from './masonry.js'
import {moonrise} from './moonrise.js'
import {pineStand,glyph} from './thornwood.js'
import {barkGeometry} from './bark.js'
import {grade} from './descent-terrain.js'
import {rooms,cover,seed,inside} from './descent.js'
import {handheld} from './touch.js'

const sides=[-1,1],{cos,sin,hypot,abs,min,max}=Math

// Break the silhouette only on the outside edge of the floor. Interior
// walls still separate chambers and support adjoining vaults.
export function parapet(shell,c,{solid,stone,blocks,dark}){
 if(!c.exterior||!rooms[c.i].outside)return false
 const g=group(shell,c.x,rooms[c.i].y,c.z)
 if(c.d>c.w)g.rotation.y=PI/2
 solid(g,stone,0,.52,0,16,1.04,.64)
 solid(g,blocks,0,1.1,0,16,.15,.72)
 for(let i=-3;i<=3;i++){
  const x=i*2.5
  solid(g,blocks,x,1.22,0,.46,2.44,.46)
  cyl(g,stone,x,2.62,0,.025,.39,.43,4).rotation.y=PI/4
  if(i===3)continue
  for(const y of [1.32,1.94])box(g,dark,x+1.25,y,0,2.5,.061,.09)
  for(let j=1;j<10;j++){
   const u=x+j*.25
   box(g,dark,u,1.65,0,.043,.94,.043)
   cyl(g,dark,u,2.19,0,.004,.067,.19,4)
  }
 }
 return true
}

export function rifleBlind(g,c,r,{solid,wood,dark}){
 const p=group(g,c.x-r.x,c.offset||0,c.z-r.z)
 if(c.offset)solid(p,wood,0,-c.offset/2-.01,0,c.w*2,c.offset+.02,c.d*2)
 for(let j=0;j<6;j++)solid(p,wood,0,c.h*(j+.5)/6,0,c.w*2-.14,c.h/6-.01,c.d*2)
 for(const s of sides)solid(p,dark,0,c.h/2,s*.82,c.w*2,c.h,.13)
}

function trail(g,r,props,earth,random,bough){
 const soil=new T.PlaneGeometry(16,16,64,64).rotateX(-PI/2),a=soil.attributes,colors=[]
 const exits=r.links.map(j=>[(rooms[j].x-r.x)/16,(rooms[j].z-r.z)/16])
 // Worn paths from the actual doors join a loop around the central tree
 // or altar. Keep the verge low where riflemen break cover.
 for(let i=0;i<a.position.count;i++){
  const x=a.position.getX(i),z=a.position.getZ(i)
  if(r.type===11)a.position.setY(i,grade(r,x,z))
  let path=abs(hypot(x,z)-2.4),shade=1
  for(const [u,v] of exits)if(x*u+z*v>2)path=min(path,abs(x*v-z*u+.27*sin(x+z)))
  for(const c of props){
   const dx=abs(x+r.x-c.x)-c.w,dz=abs(z+r.z-c.z)-c.d
   shade=min(shade,.34+.79*hypot(max(0,dx),max(0,dz)))
  }
  const moss=T.MathUtils.smoothstep(path+.35*sin(z*3)+random()*.5,.84,1.78)
  const k=shade*(.95+.16*cos(x*2+sin(z))+.33*random())
  colors.push(k*(1.52-moss*.98),k*(1+.21*moss),k*(.59+.11*moss))
  a.uv.setXY(i,(x+z)*.23+.033*sin(z*3),(z-x)*.23+.04*sin(x*3))
  if(moss>.5&&abs(x)<7.3&&abs(z)<7.3&&random()<(handheld?.09:.19)){
   const size=.1+random()**2*(r.type===11?.59:.31)
   for(let j=0;j<6;j++)bough(x,.66,z,j*2.4,size*(.24+random()),size*(.31+random()*.7),size*.42,.24+random()*.41)
  }
 }
 if(r.type===11)soil.computeVertexNormals()
 soil.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 mesh(g,soil,earth).receiveShadow=true
}

export function courtyards(scene,kit){
 const {solid,light,torch,blocks,slates,brass,dark}=kit
 const sky=moonrise(scene,.89),yards=[],mist=new T.Color(0x4c678a),indoor=scene.fog.color.clone()
 const bark=std(0xb9b3a7)
 bark.map=tex('yew.webp');bark.normalMap=tex('yew-n.webp',false)
 const earth=bark.clone();earth.vertexColors=true;earth.color.set(0xffffff)
 const marble=limestone(0xc4c6b6),fire=lit(0xffaa45),rune=lit(0x56ffdc)
 fire.color.multiplyScalar(3);rune.color.multiplyScalar(2)
 function build(g,r){
  const {x,z,type}=r,props=cover.filter(c=>c.i===r.i)
  yards.push({g,x,z})
  let n=seed^Math.imul(r.i+1,7919)
  const random=()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296
  const forest=group(g,0,-.66,0),stones=group(g)
  const {fir,bough,finish}=pineStand(forest,bark,random)
  for(const c of props)if(c.kind==='tree')fir(c.x-x,c.z-z,c.w,false)
  const outer=(u,v)=>r.exterior.some(([a,b])=>a===u&&b===v)
  for(const [u,v] of [[1,0],[-1,0],[0,-1],[0,1]]){
   if(!outer(u,v)){
    // Recessed memorial bays on the interior walls, either side of the
    // opening. Keep all relief behind the edge of the traversable lane.
    const wall=group(stones,u*7.66,0,v*7.66)
    wall.rotation.y=Math.atan2(-u,-v)
    for(const s of sides){
     const a=s*4.25
     if(type===12){
      solid(wall,slates,a,2.15,0,2.76,4.3,.08)
      for(const t of sides){
       const q=a+t*1.35
       cyl(wall,marble,q,2.19,.05,.079,.12,4.38,8)
       solid(wall,blocks,q,4.24,.04,.34,.26,.28)
      }
      archivolt(wall,marble,a-1.35,4.36,.06,a+1.35,.06,1.85,.11)
      mesh(wall,new T.TorusGeometry(.44,.065,5,20),marble,a,5.04,.06)
      solid(wall,marble,a,6.77,.01,.31,1.56,.24)
      solid(wall,marble,a,6.86,.01,.99,.22,.24)
     }
     const overhang=type===11?4:1.65
     for(let j=0;j<18;j++){
      const t=a+random()*3.5-1.75,h=overhang*(.21+random()*.79)
      for(let b=0;b<h;b+=.42){
       const d=7.56-.08*sin(b*3)
       bough(u*d+v*t,8.7-b,v*d-u*t,Math.atan2(-v,-u)+random()-.5,.18,-.71,.49,.32+random()*.25)
      }
     }
    }
    continue
   }
   for(let j=-8;j<=8;j+=1.75){
    const d=10+random()*5
    fir(u*d+v*j,v*d-u*j,.25+random()*.38,true)
   }
  }
  // A split trunk caught between the northern pines. Its underside
  // frames the path from the landing to the mourner.
  if(type===11){
   const a=r.spans.find(p=>p.style==='windfall'),log=barkGeometry(random)
   const pt=(x,y,z)=>new T.Vector3(x,a.low+y,a.v+z)
   const end=a.length/2
   log.limb([pt(-end,.39,0),pt(-1.8,.4,.13),pt(.55,.31,-.06),pt(end,.41,-.08)],[.41,.37,.3,.24],11,3)
   for(let k=-4;k<=4;k++){
    const x=k*.87,s=k%2?1:-1
    log.limb([pt(x,.41,0),pt(x+.15,.81,s*.42),pt(x+.32,1.11,s*.99)],[.14,.092,.029],6)
    for(let j=0;j<5;j++)bough(x+.23,a.low+1.52,a.v+s*.54,s*1.57+.7*j,.61,-.41,.32,.52)
   }
   mesh(stones,log.build(),bark)
  }
  trail(g,r,props,earth,random,bough)
  finish()
  // Clip branches inside the wall thickness so no needles or roots
  // poke through into the next room. Leave the outer tree line intact.
  const left=outer(-1,0)?-Infinity:-8,right=outer(1,0)?Infinity:8
  const north=outer(0,-1)?-Infinity:-8,south=outer(0,1)?Infinity:8
  for(const o of forest.children){
   const p=o.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    let a=max(left,min(p.getX(i),right)),b=max(north,min(p.getZ(i),south))
    // Two open edges can still wrap around an occupied diagonal plot.
    if(abs(a)>8&&abs(b)>8&&inside(x+a,z+b)){
     if(abs(a)<abs(b))a=Math.sign(a)*8
     else b=Math.sign(b)*8
    }
    p.setX(i,a);p.setZ(i,b)
    if(p.getY(i)<1.6)p.setY(i,p.getY(i)+grade(r,a,b))
   }
  }
  function votive(u,y,v){
   const p=group(stones,u,y,v)
   for(const h of [.07,.47])cyl(p,dark,0,h,0,.19,.19,.095,6)
   cyl(p,fire,0,.128,0,.069,.077,.026,6)
   torch(x+u,r.y+y+.14,z+v,.46)
   cyl(p,brass,0,.59,0,.04,.22,.18,6)
   for(const s of sides)for(const t of sides)box(p,dark,.1*s,.27,.1*t,.03,.36,.03)
   glow(g,u,y+.26,v,0xff9e44,1.85,1.85,.68)
   light(x+u,r.y+y+.37,z+v,10,5,0xff9849)
  }
  for(const [j,c] of props.entries()){
   if(c.kind==='tree'||c.kind==='springer')continue
   if(c.kind==='blind'){rifleBlind(stones,c,r,kit);continue}
   const u=c.x-x,v=c.z-z,{h}=c
   const across=type===12&&c.w>c.d,w=across?c.d:c.w,d=across?c.w:c.d
   const offset=c.offset||0
   const p=group(stones,u,offset,v)
   if(offset)solid(p,slates,0,-offset/2-.03,0,c.w*2,offset+.06,c.d*2)
   if(across)p.rotation.y=PI/2
   // Recess the core into both end caps. Two faces at h used to
   // compete for the same depth across almost the entire ledger.
   solid(p,slates,0,h/2,0,w*2-.13,h-.4,d*2-.13)
   for(const y of [.12,h-.12])solid(p,marble,0,y,0,w*2,.24,d*2)
   if(type===12){
    // Sunken ledger stones and gilded processional crosses in relief.
    for(const s of sides)for(const t of sides)cyl(p,blocks,s*(w-.21),h/2,t*(d-.21),.16,.2,h-.27,8)
    box(p,brass,0,h+.02,0,.14,.04,1.8)
    for(const side of sides)box(p,brass,side*.2475,h+.02,-.35,.355,.04,.14)
    mesh(p,new T.TorusGeometry(.31,.031,6,28),brass,0,h+.024,-.35).rotation.x=PI/2
    votive(u+(across?1.05:.4),h+offset,v+(across?-.4:1.05))
   }else if(h>2){
    for(const sign of sides){
     const face=group(p,0,h*.55,sign*(d-.052))
     face.rotation.y=sign===1?0:PI
     glyph(rune,face,0,0,0,.87,j%3)
     for(const s of sides)box(face,brass,s*(w-.14),0,0,.034,h-.98,.04)
     glow(g,u,offset+h*.55,v+sign*d,0x58ffdb,1.7,2.43,.28)
    }
    light(c.x,r.y+offset+h*.55,c.z-Math.sign(v),11,6,0x54ffd3,true)
   }else{
    const circle=group(p,0,h+.016,0);circle.rotation.x=-PI/2
    for(const radius of [.61,1])mesh(circle,new T.TorusGeometry(radius,.021,5,48),rune)
    for(let i=0;i<9;i++){
     const mark=group(circle);mark.rotation.z=i*PI*2/9
     glyph(rune,mark,0,.81,0,.14,i%3)
    }
    pool(g,u,v,5,5,0x38ffda,.33,offset+h+.03)
   }
  }
  for(const s of sides){
   if(type===12){
    // An iron cemetery silhouette against the courtyard walls.
    for(const t of sides){
     const cross=group(stones,s*4.25,0,t*7.51)
     solid(cross,blocks,0,.51,0,.87,1.02,.31)
     box(cross,dark,0,2.46,0,.17,3.25,.14)
     box(cross,dark,0,3.03,0,1.84,.17,.14)
     mesh(cross,new T.TorusGeometry(.63,.068,6,32),dark,0,3.03,0)
    }
   }else if(type===11)votive(s*3.6-.46,grade(r,s*3.6-.46,s*3.6-1.16),s*3.6-1.16)
   light(x+s*2,r.y+5.81,z-s*1.9,61,12,0x90beff,true)
  }
  compact(stones)
 }
 function update(t,eye){
  sky(t)
  let exposure=0
  for(const {g,x,z} of yards){
   const d=max(abs(x-eye.x),abs(z-eye.z))
   g.visible=d<48
   exposure=max(exposure,1-T.MathUtils.smoothstep(d,6.5,10))
  }
  scene.fog.color.copy(indoor).lerp(mist,exposure)
  return .46
 }
 return {build,update}
}
