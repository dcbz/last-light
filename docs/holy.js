import {floorY} from './layout.js'
import * as T from './three.js'
import {V,PI,group,mesh,cyl,box,oval,lit,std,glow,pool,compact} from './scene.js'

// Flasks travel through world space. Sweeping the segment between frames
// keeps glass from passing through narrow screens on a slow phone.
export function holyWater(scene,obstacles,splash){
 const glass=std(0x80c8d6,.27,.16),gold=std(0xc3a45a,.67,.32),water=lit(0x92edff)
 const bottle=group(scene)
 oval(bottle,glass,0,0,0,.078,.098,.066)
 cyl(bottle,gold,0,.104,0,.031,.032,.076)
 cyl(bottle,gold,0,.139,0,.04,.04,.018)
 for(const s of [-1,1]){
  box(bottle,gold,0,0,.065*s,.013,.096,.009)
  box(bottle,gold,0,.023,.065*s,.06,.013,.009)
 }
 compact(bottle);glow(bottle,0,0,0,0x64cdff,.57,.57,.72)
 const pools=[]
 for(let n=0;n<5;n++){
  const g=group(scene)
  const disc=pool(g,0,0,5.3,5.3,0x64dfff,.79,.026)
  const outer=mesh(g,new T.RingGeometry(2.26,2.3,64),new T.MeshBasicMaterial({color:0x94efff,transparent:true,depthWrite:false}),0,.032,0)
  outer.rotation.x=-PI/2
  for(let j=0;j<16;j++){
   const a=PI*j/8,x=Math.sin(a)*2.07,z=Math.cos(a)*2.07
   box(g,water,x,.03,z,.027,.01,.22).rotation.y=a
   if(!(j%4))box(g,water,x,.03,z,.14,.01,.026).rotation.y=a
  }
  const ring=group(g)
  for(let j=0;j<13;j++){
   const a=j*2.4
   oval(ring,water,Math.sin(a)*(1+j%3*.4),j%5*.16,Math.cos(a)*(1+j%3*.4),.014,.037,.014)
  }
  compact(ring)
  g.visible=false;pools.push({g,disc,outer,ring,life:0})
 }
 const solid=obstacles.map(c=>new T.Box3(new V(c.x-c.w,c.low??c.base??0,c.z-c.d),new V(c.x+c.w,c.h,c.z+c.d)))
 const aim=new T.Ray(),point=new V(),v=new V(),next=new V()
 let flight=0,index=0
 function reset(){
  flight=0;index=0;bottle.visible=false
  for(const a of pools){a.life=0;a.g.visible=false}
 }
 reset()
 function cast(origin,dir){
  flight=.94;bottle.visible=true
  bottle.position.copy(origin);bottle.position.y-=.09
  v.copy(dir).multiplyScalar(13.5);v.y+=1.65
 }
 function tick(dt,enemies,swarmCenter,crowd){
  for(const a of pools)if(a.life>0){
   a.life=Math.max(0,a.life-dt);a.g.visible=a.life>0
   a.g.scale.setScalar(Math.min(1,.32+(7-a.life)*6,a.life*3))
   a.ring.rotation.y+=dt*.8;a.ring.position.y=.12+.11*Math.cos(a.life*5)
   a.outer.material.opacity=.39+.17*Math.sin(a.life*6);a.disc.material.opacity=.59+.13*Math.sin(a.life*4)
  }
  if(!flight)return
  const p=bottle.position
  flight=Math.max(0,flight-dt);v.y-=11.5*dt;next.copy(p).addScaledVector(v,dt)
  aim.origin.copy(p);aim.direction.copy(v).normalize()
  let len=next.distanceTo(p)
  for(const b of solid)if(aim.intersectBox(b,point)&&p.distanceTo(point)<=len){
   len=Math.max(0,p.distanceTo(point)-.055);aim.at(len,next);flight=0
  }
  for(const e of enemies)if(e.hp>0){
   if(e.state==='swarm')swarmCenter(e,point)
   else {e.torso.getWorldPosition(point);point.y+=.23}
   if(next.distanceTo(point)<.88){flight=0;break}
  }
  if(crowd?.some(e=>e.live&&next.distanceTo(e.chest)<.82))flight=0
  p.copy(next);bottle.rotation.z+=dt*14;bottle.rotation.x+=dt*9
  if(p.y>floorY(p.x,p.z)+.09&&p.x> -9.83&&flight>0)return
  flight=0;bottle.visible=false
  const a=pools[index++%pools.length];a.life=7;a.g.visible=true
  a.g.position.copy(p).setY(floorY(p.x,p.z));a.g.scale.setScalar(.35)
  splash(p)
 }
 return {pools,bottle,reset,cast,tick}
}
