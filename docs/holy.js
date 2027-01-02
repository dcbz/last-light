import {solidBox,hitSolid} from './solids.js'
import {floorY,navclip} from './layout.js'
import * as T from './three.js'
import {V,group,cyl,box,oval,lit,std,glow,compact} from './scene.js'

// Flasks travel through world space. Sweeping the segment between frames
// keeps glass from passing through narrow screens on a slow phone.
export function holyWater(scene,obstacles,splash,predict=false){
 const glass=std(0x80c8d6,.27,.16),gold=std(0xc3a45a,.67,.32),water=lit(0x92edff)
 const bottle=group(scene)
 oval(bottle,glass,0,0,0,.078,.098,.066)
 cyl(bottle,gold,0,.104,0,.031,.032,.076)
 cyl(bottle,gold,0,.139,0,.04,.04,.018)
 for(const s of [-1,1]){
  box(bottle,gold,0,0,.065*s,.013,.096,.009)
  box(bottle,gold,0,.023,.065*s,.06,.013,.009)
 }
 for(const y of [-.056,.058])cyl(bottle,gold,0,y,0,.068,.068,.011,16)
 oval(bottle,water,0,0,.063,.016,.019,.017)
 compact(bottle);glow(bottle,0,0,0,0x64cdff,.57,.57,.72)
 // Sample the projectile's arc backwards in time. One instanced draw
 // keeps the droplets spaced consistently at different frame rates.
 water.color.multiplyScalar(2.6)
 const trail=new T.InstancedMesh(new T.OctahedronGeometry(1),water,18),drop=new T.Object3D()
 trail.frustumCulled=false;scene.add(trail)
 function streak(p,velocity,t){
  trail.visible=true;trail.count=0
  for(let i=0;i<18;i++){
   const age=(i+1)*.009
   if(age>t)break
   drop.position.copy(p).addScaledVector(velocity,-age)
   drop.position.x+=Math.sin(15*i)*age*.56
   drop.position.z+=Math.cos(17*i)*age*.56
   drop.position.y-=7.5*age*age
   drop.scale.setScalar(.023*(1-i/19));drop.updateMatrix()
   trail.setMatrixAt(trail.count++,drop.matrix)
  }
  trail.instanceMatrix.needsUpdate=true
 }
 const pools=[]
 for(let n=0;n<5;n++){
  const g=group(scene)
  // Collision anchors only. The shared skill renderer draws the pool.
  g.visible=false;pools.push({g,life:0})
 }
 const solid=obstacles.map(solidBox)
 const aim=new T.Ray(),point=new V(),v=new V(),next=new V()
 let flight=0,index=0
 function reset(){
  flight=0;index=0;bottle.visible=trail.visible=false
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
  }
  if(!flight)return
  const p=bottle.position
  flight=Math.max(0,flight-dt);v.y-=11.5*dt;next.copy(p).addScaledVector(v,dt)
  aim.origin.copy(p);aim.direction.copy(v).normalize()
  let len=next.distanceTo(p)
  for(const b of solid)if(hitSolid(aim,b,point)&&p.distanceTo(point)<=len){
   len=Math.max(0,p.distanceTo(point)-.055);aim.at(len,next);flight=0
  }
  for(const e of enemies)if(e.hp>0){
   if(e.state==='swarm')swarmCenter(e,point)
   else {e.torso.getWorldPosition(point);point.y+=.23}
   if(next.distanceTo(point)<.88){flight=0;break}
  }
  if(crowd?.some(e=>e.live&&next.distanceTo(e.chest)<.82))flight=0
  p.copy(next);bottle.rotation.z+=dt*14;bottle.rotation.x+=dt*9
  if(p.y>floorY(p.x,p.z)+.09&&p.x>navclip-.34&&flight>0){streak(p,v,.94-flight);return}
  flight=0;bottle.visible=trail.visible=false
  // A replica predicts the flying glass only. Use the host contact
  // for the pool, sound and damage feedback even if our target moved.
  if(!predict){impact(p);splash(p)}
 }
 function impact(p){
  const a=pools[index++%pools.length];a.life=7;a.g.visible=true
  a.g.position.copy(p).setY(floorY(p.x,p.z))
 }
 return {pools,bottle,reset,cast,tick,impact}
}
