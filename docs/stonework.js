import {flames,flicker,sway} from './fire.js'
import {candleFire} from './candle-fire.js'
import * as T from './three.js'
import {std,surface,tex,hardware} from './scene.js'
import {illumination,lampCount} from './illumination.js'

const {smoothstep}=T.MathUtils
// Tiled building materials and a shared budget of shadowed point lights.
export function masonry(scene,walls,cover){
 const stone=surface('rough_block_wall',0xa3acac,3.6)
 const slates=surface('castle_wall_slates',0x818a92,2.6),wood=surface('wood_table_001',0x90623e,2)
 const blocks=surface('medieval_blocks_03',0xc2bba5,4),dark=hardware(0x575b60)
 const brass=hardware(0xebb25a)
 const flag=std(0x999f9c,.04,.65)
 flag.map=tex('flagstone.webp');flag.normalMap=tex('flagstone-n.webp',false)
 flag.roughnessMap=tex('flagstone-r.webp',false);flag.userData.tile=4.2
 flag.normalScale.setScalar(.66)
 const colliders=[...walls,...cover].map(c=>({...c})),shutters=[],mounts=[]
 const firelight={warm:0,cold:0,direction:new T.Vector3()}
 // Keep the surface atlas at masonry scale on every face.
 function solid(parent,m,x,y,z,w,h,d){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z)
  parent.add(o)
  if(m.userData.tile){
   const a=o.geometry.attributes,du=Math.random(),dv=Math.random(),t=m.userData.tile
   for(let i=0;i<a.uv.count;i++){
    const nx=Math.abs(a.normal.getX(i)),ny=Math.abs(a.normal.getY(i))
    a.uv.setXY(i,du+a.uv.getX(i)*(nx?d:w)/t,dv+a.uv.getY(i)*(ny?d:h)/t)
   }
  }
  return o
 }
 const lights=[],fires=[],wicks=[]
 function torch(x,y,z,size,cold=0){fires.push([x,y,z,size,cold])}
 function wick(parent,x,y,z){
  wicks.push(parent.localToWorld(new T.Vector3(x,y,z)))
 }
 function light(x,y,z,p,r,color,cold=false){
  const l={x,y,z,p,r,color,cold,burning:!cold,phase:lights.length*7.33,flame:[1,1,1,1,+cold]}
  lights.push(l)
  return l
 }
 const lamps=Array.from({length:lampCount},()=>{
  const l=new T.PointLight(0,0,10,2);scene.add(l);return l
 })
 function build(sky,animate,afterLights){
  const clock=flames(scene,fires)
  const candles=wicks.length?candleFire(scene,wicks):clock
  const lighting=illumination(scene,lights,colliders,sky)
  return {lights,flamesOut:clock.out,colliders,shutters,mounts,weather:()=>0,lighting,lamps,
   configureRoutes:()=>false,firelight,
   animate(t,escaped,dt,eye,actors=[]){
    clock.value=candles.value=t
    const darkness=animate(t,eye,dt)
    firelight.direction.set(0,0,0);firelight.warm=firelight.cold=0
    for(const l of lights){
     const flutter=l.burning?flicker(t,l.phase):1
     l.power=l.p*flutter*(l.shade??1)
     const dx=l.x-eye.x,dy=l.y-eye.y,dz=l.z-eye.z
     l.range=l.power?Math.hypot(dx,dz,dy*.55):100
     if(l.range<l.r){
      const w=(.12+.88*l.visible(-dx,-dz))*l.power*(1-smoothstep(l.range,1,l.r))/(1.6+dx*dx+dy*dy+dz*dz)
      if(l.cold)firelight.cold+=w
      else firelight.warm+=w
      firelight.direction.x+=dx*w;firelight.direction.y+=dy*w;firelight.direction.z+=dz*w
     }
    }
    lights.sort((a,b)=>a.range-b.range)
    const cutoff=lights[lampCount].range
    for(const [i,lamp] of lamps.entries()){
     const l=lights[i]
     lighting.slots[i].copy(l.mask)
     lamp.userData.clearPath=l.visible
     lamp.position.set(l.x,l.y,l.z)
     if(l.burning)sway(lamp,lighting.slots[i],t,l)
     lamp.color.setHex(l.color);lamp.distance=l.r
     lamp.intensity=l.power*smoothstep(cutoff-l.range,0,1.55)
    }
    afterLights?.(t,eye,actors)
    lighting.project(actors,lamps)
    return darkness
   }}
 }
 return {solid,torch,wick,light,stone,slates,wood,blocks,dark,brass,flag,lamps,build}
}
