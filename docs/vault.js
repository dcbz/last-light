import * as T from './three.js'
import {std,surface,tex} from './scene.js'
import {illumination,lampCount} from './illumination.js'
import {walls,portals,cover,floors,sconces} from './layout.js'

const {smoothstep}=T.MathUtils
// The Abbessberg renderer. Where cathedral() hand-dresses St. Vesper, the
// vault assembles from the building's data arrays — but it joins the same
// lighting pipeline: surface-atlas materials with tiled UVs, a baked light
// field over the torch list, and the ten-lamp budget. A ground that skips
// illumination() leaves scene.userData.lightField unset, and the aerial
// pass runs its `field` sampler against a null binding: desktop GL shrugs
// with a default texture, WebKit renders the whole pass as dark garbage.
const ROOMH=[4.6,4.6,4.6,4.6,4.6,7.4]
export function vault(scene){
 const stone=surface('rough_block_wall',0x7d858d,3)
 const slates=surface('castle_wall_slates',0x818a92,2.6),wood=surface('wood_table_001',0x6b5236,2)
 const blocks=surface('medieval_blocks_03',0x9299a1,4),dark=std(0x23282e,.55,.92)
 const brass=std(0xb4864a,.45,.34)
 // Flagstone ships webp-only (like the cathedral floor), so surface()'s
 // .jpg convention does not apply: bind the maps directly.
 const flag=std(0x7f8890,.35,.58)
 flag.map=tex('flagstone.webp');flag.normalMap=tex('flagstone-n.webp',false)
 flag.roughnessMap=tex('flagstone-r.webp',false);flag.userData.tile=4.2
 flag.normalScale.setScalar(.66)
 const colliders=[...walls,...cover].map(c=>({...c})),shutters=[],mounts=[]
 const firelight={warm:0,cold:0,direction:new T.Vector3()}
 scene.fog=new T.FogExp2(0x05080b,.052)
 scene.add(new T.HemisphereLight(0x2c3640,0x07090b,.5))
 const g=new T.Group();scene.add(g)
 // Tiled box geometry: surface() carries userData.tile; block() in scene.js
// proves the face-axis remap; the vault reuses it so atlases read at metre
 // scale instead of stretching one texel across a twenty-metre wall.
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
  const [l,t,r,b]=floors[i],w=r-l,d=b-t,x=(l+r)/2,z=(t+b)/2,h=ROOMH[i]??4.6
  solid(g,flag,x,-.14,z,w,.32,d)
  solid(g,dark,x,h+.1,z,w+1.4,.5,d+1.4)
 }
 for(const c of walls){
  const {x,z,w,d,h,base}=c
  solid(g,stone,x,(h+base)/2,z,w*2,h-base,d*2)
  if(!base)solid(g,dark,x,.14,z,w*2+.16,.22,d*2+.16)
 }
 for(const {kind,x,z,w,d,h} of cover){
  if(kind==='pier'){
   const o=new T.Mesh(new T.CylinderGeometry(w*.9,w,h,12),slates);o.position.set(x,h/2,z)
   o.castShadow=o.receiveShadow=true;g.add(o)
   solid(g,dark,x,h,z,w*2.6,.22,d*2.6)
  }else solid(g,kind==='bench'?wood:kind==='grave'?blocks:kind==='screen'?stone:blocks,x,h/2,z,w*2,h,d*2)
 }
 for(const {x,z,across,width} of portals)for(const s of [-1,1]){
  // Slim brass reveals mark each doorway across the salt-stained masonry.
  solid(g,brass,x+(across?0:width/2*s),2.4,z+(across?width/2*s:0),across?.12:width/2,.12,across?width/2:.12)
 }
 // Torches join the same fixed light budget as the cathedral. Beyond the
 // ten nearest, stone keeps its baked bounce; the baked field is sunless:
 // a flooded cellar, candle-lit only.
 const lights=sconces.map(([x,z,dx,dz])=>({x:x+dx*.3,y:2.62,z:z+dz*.3,p:10.5+((x*7+z*13)%9),r:9,color:0xffd7a0,flame:[1,1,1,1,0],visible:()=>1}))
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
   return .58
  }}
}
