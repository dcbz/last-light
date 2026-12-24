import * as T from './three.js'
import {std,surface,tex} from './scene.js'
import {illumination,lampCount} from './illumination.js'

const {smoothstep}=T.MathUtils
// Prototype (branch endgame — NOT wired into the shipped layout registry).
// The Ninth Choir's hall: one colossal arena for the campaign capstone. The
// data arrays deliberately mirror the abbessberg building-module shape
// (walls/cover/floors/portals/sconces + inside/sector), so graduation to a
// real building is a registration commit, not a rewrite. The renderer joins
// the same lighting pipeline the item-7 gate demands: atlas materials, the
// ten-lamp budget, and illumination() so the aerial pass never samples an
// unbound field.
export const name='The Ninth Choir',id='choir',playable=false
export const entries=[[0,18],[-20,18],[20,18]]
export const entryNames=['Narthex door','West transept door','East transept door']
export const names=['Nave','Chancel','West aisle','East aisle','South transept']
export const floorY=()=>0
export const extent=[-30,-24,30,24]
export const walls=[],portals=[],cover=[]
function strip(x,z,X,Z,h,base=0){
 walls.push({x:(x+X)/2,z:(z+Z)/2,w:(Math.abs(X-x)||.64)/2,d:(Math.abs(Z-z)||.64)/2,h,base,kind:'wall'})
}
function gate(x,z,X,Z,h,top=7.4){
 strip(x,z,X,Z,top,h)
 portals.push({x:(x+X)/2,z:(z+Z)/2,across:x!==X,width:Math.abs(X-x)||Math.abs(Z-z),h})
}
export const floors=[
 [-12,-14,12,14], // nave
 [-12,-22,12,-14], // chancel (boss dais)
 [-28,-22,-12,14], // west aisle
 [12,-22,28,14], // east aisle
 [-28,14,28,22], // south transept
]
// Outer shell: the hall reads as one volume; the walls are skirt boxes.
strip(-30,-24,-28,-22,9);strip(-28,-22,-12,-22,9);strip(-12,-24,12,-24,9)
strip(12,-22,28,-22,9);strip(28,-24,30,-22,9)
strip(-30,22,30,24,9)
strip(-30,-24,-28,22,9);strip(28,-24,30,22,9)
strip(-30,-24,-30,-22,9);strip(30,-24,30,-22,9)
// Narthex doors (south wall of the transept) and the transept screen.
strip(-28,14,-4.5,14,7.4);gate(-4.5,14,4.5,14,5.5);strip(4.5,14,28,14,7.4)
// Nave arcades: two-storey openings between the nave and each aisle.
for(const[x0,x1] of [[-12,-6.5],[-6.5,-1],[-1,4.5],[4.5,9.5],[9.5,12]])gate(x0,-8,x1,-8,6)
for(const[x0,x1] of [[-12,-6.5],[-6.5,-1],[-1,4.5],[4.5,9.5],[9.5,12]])gate(x0,8,x1,8,6)
// Chancel: the choir screen at the north, low doors east and west.
strip(-12,-14,-3.5,-14,7.4);gate(-3.5,-14,3.5,-14,5.5);strip(3.5,-14,12,-14,7.4)
strip(-12,-22,-12,-14,7.4);gate(-12,-18,-12,-16,4);strip(-12,-16,-12,-14,7.4)
strip(12,-22,12,-14,7.4);gate(12,-18,12,-16,4);strip(12,-16,12,-14,7.4)
// Aisle partitions from the transept.
strip(-28,14,-22,14,7.4);gate(-22,14,-16,14,4.5);strip(-16,14,-12,14,7.4)
strip(12,14,16,14,7.4);gate(16,14,22,14,4.5);strip(22,14,28,14,7.4)
// Cover: the pier ring the boss circles, the dais, and confessionals.
for(const x of [-9,9])for(let z=-12;z<=12;z+=6)
 if(Math.abs(z)>3)cover.push({kind:'pier',x,z,w:.9,d:.9,h:6.8})
cover.push({kind:'dais',x:0,z:-18,w:8,d:4,h:.85})
for(const[x,z] of [[-20,-18],[20,-18],[-20,6],[20,6]])cover.push({kind:'confessional',x,z,w:1.6,d:2.6,h:3.2})
for(const[x,z] of [[-17,2],[17,2],[-6,19],[6,19]])cover.push({kind:'crate',x,z,w:1.2,d:.9,h:1.7})
export const sconces=[
 [-11.6,-6,1,0],[-11.6,6,1,0],[11.6,-6,-1,0],[11.6,6,-1,0],
 [-8,-13.8,0,-1],[8,-13.8,0,-1],[0,-21.8,0,1],
 [-27,-16,1,0],[27,-16,-1,0],[-27,10,1,0],[27,10,-1,0],[0,13.9,0,1],
]
export const inside=(x,z)=>floors.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b)
export const sector=(x,z)=>z<-14?1:x<-12?2:x>12?3:z>14?4:0
export const graves=[]
export const spawns=[[0,18],[-20,18],[20,18]]
export const spots=[]
const ROOMH=[10.4,12.4,8.4,8.4,7.4]
export function choir(scene){
 const stone=surface('rough_block_wall',0x767e88,3.4)
 const slates=surface('castle_wall_slates',0x7c858e,2.6),wood=surface('wood_table_001',0x5d4530,2)
 const blocks=surface('medieval_blocks_03',0x8b929b,4.4),dark=std(0x1f242a,.55,.92)
 const brass=std(0xb4864a,.45,.34),gilt=std(0x8a6d2f,.55,.3)
 const flag=std(0x767f88,.35,.6)
 flag.map=tex('flagstone.webp');flag.normalMap=tex('flagstone-n.webp',false)
 flag.roughnessMap=tex('flagstone-r.webp',false);flag.userData.tile=4.6
 flag.normalScale.setScalar(.66)
 const colliders=[...walls,...cover].map(c=>({...c})),shutters=[],mounts=[]
 const firelight={warm:0,cold:0,direction:new T.Vector3()}
 scene.fog=new T.FogExp2(0x06070a,.045)
 scene.add(new T.HemisphereLight(0x272e38,0x06080a,.55))
 const g=new T.Group();scene.add(g)
 function solid(parent,m,x,y,z,w,h,d){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z)
  o.castShadow=o.receiveShadow=true;parent.add(o)
  if(m.userData.tile){
   const a=o.geometry.attributes,du=Math.random(),dv=Math.random(),t=m.userData.tile
   for(let i=0;i<a.uv.count;i++){
    const nx=Math.abs(a.normal.getX(i)),ny=Math.abs(a.normal.getY(i))
    a.uv.setXY(i,du+a.uv.getX(i)*(nx?d:w)/t,dv+a.uv.getY(i)*(ny?d:h)/t)
   }
  }
  return o
 }
 for(let i=0;i<floors.length;i++){
  const [l,t,r,b]=floors[i],w=r-l,d=b-t,x=(l+r)/2,z=(t+b)/2,h=ROOMH[i]??8
  solid(g,flag,x,-.14,z,w,.32,d)
  solid(g,dark,x,h+.1,z,w+1.8,.5,d+1.8)
 }
 for(const c of walls){
  const {x,z,w,d,h,base}=c
  solid(g,stone,x,(h+base)/2,z,w*2,h-base,d*2)
 }
 for(const {kind,x,z,w,d,h} of cover){
  if(kind==='pier'){
   const o=new T.Mesh(new T.CylinderGeometry(w*.9,w,h,12),slates);o.position.set(x,h/2,z)
   o.castShadow=o.receiveShadow=true;g.add(o)
   solid(g,dark,x,h,z,w*2.8,.24,d*2.8)
   solid(g,brass,x,h*.28,z,w*2.4,.14,d*2.4)
  }else if(kind==='dais'){
   solid(g,blocks,x,h/2,z,w*2,h,d*2)
   solid(g,gilt,x,h+.06,z,w*2-.6,.12,d*2-.6)
  }else solid(g,kind==='crate'?wood:kind==='confessional'?blocks:stone,x,h/2,z,w*2,h,d*2)
 }
 for(const {x,z,across,width} of portals)for(const s of [-1,1]){
  solid(g,brass,x+(across?0:width/2*s),5.6,z+(across?width/2*s:0),across?.14:width/2,.14,across?width/2:.14)
 }
 // Wall torches beyond the ten-lamp budget keep their baked bounce; the
 // field is sunless — the hall has no sky, only candle and gilt.
 const lights=sconces.map(([x,z,dx,dz])=>({x:x+dx*.3,y:3.4,z:z+dz*.3,p:12.5+((x*7+z*13)%9),r:12,color:0xffd7a0,flame:[1,1,1,1,0],visible:()=>1}))
 for(const [i,l] of lights.entries())l.phase=i*7.33
 const lamps=Array.from({length:lampCount},()=>{
  const l=new T.PointLight(0,0,10,2);scene.add(l);return l
 })
 const lighting=illumination(scene,lights,colliders,()=>0)
 return {colliders,shutters,mounts,weather:()=>0,lighting,lamps,
  configureRoutes:()=>false,firelight,
  animate(t,escaped,dt,eye,actors=[]){
   firelight.direction.set(0,0,0);firelight.warm=firelight.cold=0
   for(const l of lights){
    const flutter=.979+.058*Math.sin(t*7+l.phase)+.032*Math.cos(t*19.4+l.phase)
    l.power=l.p*flutter
    const dx=l.x-eye.x,dy=l.y-eye.y,dz=l.z-eye.z
    l.range=Math.hypot(dx,dz,dy*.55)
    if(l.range<l.r){
     const w=(.12+.88*l.visible(-dx,-dz))*l.power*(1-smoothstep(l.range,1,l.r))/(1.6+dx*dx+dy*dy+dz*dz)
     firelight.warm+=w
     firelight.direction.x+=dx*w;firelight.direction.y+=dy*w;firelight.direction.z+=dz*w
    }
   }
   lights.sort((a,b)=>a.range-b.range)
   const cutoff=lights[lampCount]?lights[lampCount].range:0
   for(const [i,lamp] of lamps.entries()){
    const l=lights[i]
    const mask=lighting.slots[i]
    if(l.mask)mask.copy(l.mask);else mask.set(0,0,0,0)
    lamp.userData.clearPath=l.visible
    lamp.position.set(l.x,l.y,l.z)
    lamp.color.setHex(l.color);lamp.distance=l.r
    lamp.intensity=l.power*smoothstep(cutoff-l.range,0,1.55)
   }
   lighting.project(actors,lamps)
   return .62
  }}
}
