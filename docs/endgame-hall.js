import * as T from './three.js'
import {std,surface,tex,hardware} from './scene.js'
import {illumination,lampCount} from './illumination.js'
import {walls,portals,cover,floors,sconces,seals} from './endgame-arena.js'
import {solidBox} from './solids.js'
// The capstone hall renderer. Split from the geometry module on purpose:
// layout.js must be able to import the choir's DATA without dragging the
// scene.js/touch.js evaluation chain into harness stubs that install
// their globals late. This file only runs through the scene.js dispatch.
const {smoothstep}=T.MathUtils
const ROOMH=[10.4,12.4,8.4,8.4,7.4]
export function choir(scene){
 const stone=surface('rough_block_wall',0x767e88,3.4)
 const slates=surface('castle_wall_slates',0x7c858e,2.6),wood=surface('wood_table_001',0x5d4530,2)
 const blocks=surface('medieval_blocks_03',0x8b929b,4.4),dark=hardware(0x494e56)
 const brass=hardware(0xd59f57),gilt=hardware(0xd2ac57)
 const flag=std(0x767f88,.35,.6)
 flag.map=tex('flagstone.webp');flag.normalMap=tex('flagstone-n.webp',false)
 flag.roughnessMap=tex('flagstone-r.webp',false);flag.userData.tile=4.6
 flag.normalScale.setScalar(.66)
 // routeBox (solids.js) is the codebase's own live-bounds idiom: every
// consumer that maps colliders through solidBox — the hunters' sight
// boxes, bolt backing, flask sweeps — keeps ONE shared Box3 per pier, so
// the capstone can retire a fallen pier everywhere at once by emptying it.
 // cover entries flagged floor are decks the crowd walks up onto, not solids.
 const colliders=[...walls,...cover].filter(c=>!c.floor).map(c=>{const s={...c}
  if(s.pier)s.routeBox=solidBox(s)
  return s}),shutters=[],mounts=[]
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
 for(const cover0 of cover){const {kind,x,z,w,d,h}=cover0
  if(kind==='pier'){
   const o=new T.Mesh(new T.CylinderGeometry(w*.9,w,h,12),slates);o.position.set(x,h/2,z)
   o.castShadow=o.receiveShadow=true;o.userData.pier=cover0.pier;g.add(o)
   const cap=solid(g,dark,x,h,z,w*2.8,.24,d*2.8);cap.userData.pier=cover0.pier
   const band=solid(g,brass,x,h*.28,z,w*2.4,.14,d*2.4);band.userData.pier=cover0.pier
  }else if(kind==='dais'){
   solid(g,blocks,x,h/2,z,w*2,h,d*2)
   solid(g,gilt,x,h+.06,z,w*2-.6,.12,d*2-.6)
  }else solid(g,kind==='crate'?wood:kind==='confessional'?blocks:stone,x,h/2,z,w*2,h,d*2)
 }
 // Phase III drops the choir screen: rendered in place, folded out of sight
 // until the mission reveals it and asks the world to add its collider.
 for(const [i,s] of seals.entries()){
  const o=solid(g,blocks,s.x,s.h/2,s.z,s.w*2,s.h,s.d*2)
  o.visible=false;o.userData.seal=i;g.add(o)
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
