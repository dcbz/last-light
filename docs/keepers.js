// The five offices share the order's coat, but each trade wears its own
// ceremonial face. Dimensions here follow the hunter's tailoring pattern.
import * as T from './three.js'
import {group,mesh,line,PI,compact,std,lit,prop} from './scene.js'
import {denLight} from './den-light.js'
import {handheld} from './touch.js'
import {mantle} from './iona-tailoring.js'
import {ionaHead} from './iona.js'
import {portraitHead} from './keeper-faces.js'
import {kit} from './keeper-kit.js'
import {mask} from './keeper-masks.js'
import {hair} from './keeper-hair.js'
import {houseUniform} from './hunter-model.js'
import {posts} from './refuge-plan.js'

const uniforms={
 plan:[0x245768,1,.96,0x9ff7fa],
 storage:[0x8c3321,1.04,1.19,0xff8025],
 shop:[0x336244,.94,.91,0x98f9ac],
 training:[0x725282,.99,.95,0xffd68c],
 gate:[0x393d51,1.085,1.16,0xbcd7ff]
}
function ring(g,m,x,y,z,r,t=2){
 return mesh(g,new T.TorusGeometry(r,t,8,40),m,x,y,z)
}
function preceptor(parent,gold){
 const g=group(parent,0,99,0)
 for(const r of [137,149])ring(g,gold,0,17,-123,r,3)
 for(let i=-10;i<=10;i++){
  const a=i*.18,x=Math.sin(a),y=Math.cos(a),r=i%2?163:192
  line(g,gold,[135*x,17+135*y,-123],[r*x,17+r*y,-123],5,.2)
 }
 compact(g)
 return ionaHead(parent)
}
export function keepers(scene){
 const uniform=houseUniform()
 const metals={gold:prop('patina',0xffca79,.45,true),iron:prop('patina',0x64666b,.62,true),
  bone:std(0xdac9aa,.15,.42)}
 metals.gold.roughness=.65;metals.gold.metalness=.62
 const halo=metals.gold.clone()
 const cast=Object.entries(posts).map(([id,{x,z,yaw}],index)=>{
  const [color,height,width,hue]=uniforms[id],light=lit(hue)
  light.color.multiplyScalar(id==='shop'?.81:1.6)
  const root=group(scene,x,0,z)
  root.name='Keeper · '+id
  root.rotation.y=yaw;root.scale.set(width,height,1)
  const {hood,chest,elbow,detail}=uniform(root,color,id!=='storage'&&id!=='gate',id==='training')
  const helmet=id==='storage'||id==='gate'?mask(hood,id,light):null
  const face=helmet?null:id==='training'?preceptor(hood,halo):portraitHead(hood,id,hair)
  const cover=id==='training'?mantle(chest):kit(chest,id,light,metals)
  detail(false);cover(false);helmet?.detail(false);face?.(false,0,0)
  if(!handheld)denLight(root)
  return {id,x,z,yaw,face,helmet,root,hood,chest,elbow,cover,detail,index,near:false,eye:height*1.67}
 })
 // Each keeper has a characteristic resting stance and a different
 // emphasis beat. Blend out a gesture before the next line starts.
 const poses={plan:[.94,.82,.82],storage:[1.22,.92,.46],shop:[.82,.63,.94],
  training:[1.34,.92,.55],gate:[.5,.55,.7]}
 function animate(t,viewer,speaker,reply,duration=3.6){
  for(const o of cast){
   const {yaw,hood,chest,elbow,index:i}=o
   const dx=viewer.x-o.x,dz=viewer.z-o.z,d=Math.hypot(dx,dz),talk=speaker===o.id
   const near=talk||(!speaker&&d<(o.near?2.1:1.85))
   if(near!==o.near){o.near=near;o.detail(near);o.cover(near);o.helmet?.detail(near)}
   const a=t*(1.6+i*.12)+i*7,turn=Math.atan2(dx,dz)-yaw
   if(o.face){
    const blink=Math.max(0,1-Math.abs((t+i*.7)%(3.1+i*.22)-1.5)*11)
    const speech=talk&&reply<duration?.24*Math.sin(reply*12+i)**2*Math.abs(Math.cos(reply*3.6))*
     Math.min(1,reply*6,(duration-reply)*5):0
    o.face(near,blink,speech,t,T.MathUtils.clamp(Math.sin(turn-hood.rotation.y)*.21,-.13,.13))
   }
   const listen=d<3.6&&Math.cos(turn)>-.15
   const tilt=talk?(o.id==='shop'?.22:o.id==='training'?-.26:-.13):listen?T.MathUtils.clamp(Math.sin(turn)*.8,-.65,.65):.14*Math.sin(a*.32)
   hood.rotation.y+=(tilt-hood.rotation.y)*(talk?.39:.12)
   hood.rotation.x=.018*Math.cos(a*.75)+(talk?-.028+.062*Math.sin(6*reply)*Math.exp(-reply*1.8):listen?(o.eye-1.65)/d:.1)
   if(o.face){
    // Settle into eye contact. Keep the chin down, clear of the collar.
    hood.rotation.x+=.029
   }
   chest.position.y=-540+3*Math.sin(a*.79)
   chest.rotation.x=.01*Math.sin(a)+.015
   chest.rotation.y=.032*Math.sin(.39*a)+.04*Math.cos(i*4)
   const [rest,inward,lift]=poses[o.id]
   const beat=talk?Math.sin(Math.min(PI,reply*(2.3+.26*i)))**2:0
   o.helmet?.animate(t,beat)
   hood.rotation.z=.019*Math.sin(a*.8)+beat*(i%2?.048:-.037)
   elbow.rotation.set(-rest+.033*Math.sin(a)-beat*lift,inward-.17*beat,.045,'YXZ')
  }
 }
 return {cast,animate}
}
