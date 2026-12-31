// The five offices share the order's coat, but each trade wears its own
// ceremonial face. Dimensions here follow the hunter's tailoring pattern.
import * as T from './three.js'
import {group,mesh,line,PI,compact,std,lit,prop} from './scene.js'
import {denLight} from './den-light.js'
import {handheld} from './touch.js'
import {mantle,finish} from './iona-tailoring.js'
import {ionaHead} from './iona.js'
import {portraitHead} from './keeper-faces.js'
import {kit} from './keeper-kit.js'
import {mask} from './keeper-masks.js'
import {hair} from './keeper-hair.js'
import {houseUniform} from './hunter-model.js'
import {hipY,reach} from './keeper-fit.js'
import {posts} from './refuge-plan.js'

const uniforms={
 plan:[0x245768,1,.96,0x9ff7fa],
 storage:[0x8c3321,1.04,1.065,0xff8025],
 shop:[0x336244,.94,.91,0x98f9ac],
 training:[0x725282,.99,.95,0xffd68c],
 gate:[0x393d51,1.085,1.07,0xbcd7ff]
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
// The closed glove on the articulated forearm has a grip through the
// curled fingers, 264 pattern units below the elbow. Tools move with it.
function handTool(elbow,id,{iron,gold,bone},light){
 const g=group(elbow,-44,-275,58)
 if(id==='plan'){
  line(g,gold,[0,0,-97],[0,0,99],1,5)
  for(let i=0;i<14;i++){
   const w=16*Math.sin(PI*i/14)**.65
   for(const s of [-1,1])line(g,bone,[0,0,54+i*6],[s*w,0,67+i*6],3.7,1.7,5)
  }
 }else if(id==='shop'){
  line(g,light,[0,0,-47],[0,0,48],14,14,16)
  line(g,light,[0,0,48],[0,0,61],14,7,16)
  for(const z of [-46,41,63])line(g,gold,[0,0,z-4],[0,0,z+4],z===63?10:16)
  line(g,iron,[0,0,67],[0,0,74],8)
 }else if(id==='storage'){
  line(g,gold,[0,0,-64],[0,0,51],11)
  line(g,gold,[0,0,-70],[0,0,-64],14)
  line(g,iron,[0,0,51],[0,0,84],10,2)
 }else if(id==='training'){
  // Paired brass beads and a short cross at the end of the chaplet.
  for(let i=0;i<12;i++){
   const a=PI*i/12
   mesh(g,new T.SphereGeometry(6,8,5),i%3?iron:gold,0,-38*Math.sin(a),55*Math.cos(a))
  }
  line(g,gold,[0,0,54],[0,0,110],3)
  line(g,gold,[-17,0,87],[17,0,87],3)
 }else{
  line(g,iron,[0,0,-65],[0,0,87],6)
  ring(g,gold,0,0,103,19,5).rotation.x=PI*.5
  for(const z of [-45,-62])line(g,gold,[0,0,z],[23,0,z],5)
 }
 finish(g,(x,y,z)=>.62+.38*ease(abs(z),24,71))
 for(const o of g.children)o.castShadow=false
}

const {sin,cos,exp,abs}=Math
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const hold=(x,a,b,c,d)=>ease(x,a,b)*(1-ease(x,c,d))
const poses={plan:[.97,.65,.43],storage:[1.22,.78,.4],shop:[.97,.57,.61],
 training:[1.32,.82,.35],gate:[.61,.54,.51]}

// Give each trade a short action with preparation, a hold and a release.
// The gaze leads the hand; catching the hunter's eye interrupts the work.
function work(id,t,v){
 v.pitch=.08;v.turn=0;v.lean=0;v.lift=0;v.sweep=0;v.roll=0
 if(id==='plan'){
  const u=t%8.7,read=hold(u,.25,1.22,5,6),trace=hold(u,1.1,4.42,5,6.1)
  v.phase=u
  v.lean=.149*read;v.pitch+=.34*read
  v.turn=-.23*read+.58*trace
  v.lift=.34*read+.12*trace
  v.sweep=-.4*read+.7*trace
  v.roll=.09*read*sin(10*u)
 }else if(id==='storage'){
  const u=(t+3.2)%9.3,check=hold(u,1.6,2.6,4.38,5.52)
  v.phase=u
  v.pitch+=.32*hold(u,1,1.68,4.4,5.4)-.19*check
  v.turn=-.24*check;v.lift=.84*check;v.sweep=-.34*check
  v.roll=.24*check*sin(u*5)
  v.lean=.05*check
 }else if(id==='shop'){
  const u=(t+1.25)%7.8,raise=hold(u,1.34,2.33,4.46,5.48)
  v.phase=u
  const tip=hold(u,2.44,3.45,3.86,4.32)
  v.pitch+=.33*hold(u,.62,1.29,4.75,5.47)-.23*raise
  v.turn=-.21*raise;v.lift=1.05*raise
  v.sweep=-.11*raise;v.roll=-.47*tip
  v.lean=-.051*raise
 }else if(id==='training'){
  const u=(t+4.72)%10.8,bow=hold(u,1.8,2.92,6.6,7.89)
  v.phase=u
  const prayer=hold(u,1.38,2.52,6.4,8.08)
  v.pitch+=.26*bow;v.lean=.045*bow;v.lift=.47*prayer
  v.sweep=.08*prayer
  for(const start of [3,4.17,5.34])
   for(const beat of [start,start+.32])v.lift-=.075*hold(u,beat,beat+.08,beat+.1,beat+.29)
 }else{
  const u=(t+6.1)%11.5,listen=hold(u,1.1,2.18,4.3,5.81)
  v.phase=u
  const scan=hold(u,6.6,7.8,8.21,9.76)
  v.turn=-.78*listen+.57*scan;v.pitch-=.15*listen
  v.lift=.56*listen+.16*scan;v.sweep=.32*listen
  v.lean=-.036*scan
 }
}

// Working foot, stance radius, sideways/forward step and toe turnout.
// Start moving just before each keeper reaches, lifts or looks around.
const stances={
 plan:[1,99,14,89,.13,.46,5.26],
 storage:[-1,116,22,-72,.21,1.35,4.83],
 shop:[1,97,16,-66,.17,1.04,4.7],
 training:[-1,92,8,48,.12,1.18,7.39],
 gate:[-1,115,37,94,.24,.75,5.02]
}
function settle(o,t,u,shift,workLean){
 const {pelvis,hem,legs,plant}=o.rig
 const [lead,width,out,stride,turn,start,end]=stances[o.id]
 const duration=o.id==='training'?.72:.47
 const step=ease(u,start,start+duration)-ease(u,end,end+duration)
 const rising=sin(PI*step)
 const brace=at=>hold(u,at-.38,at+.04,at+duration*.8,at+duration+.49)
 const support=brace(start)+brace(end)
 const transfer=hold(u,start+duration,start+duration+1,end-.85,end)
 const quiet=1-.58*o.attention
 const x=(lead*(29*transfer-51*support)+13*shift)*quiet
 const z=quiet*(stride*.29*transfer+62*workLean+4*sin(t*1.32))
 const roll=x*.00066
 // Let the pelvis settle enough for the farther ankle to stay in reach.
 let drop=6+quiet*(5*support+2.4*(1-shift*shift)+15*Math.abs(workLean))
 for(const leg of legs){
  const {s}=leg,moving=s===lead
  leg.x=s*(width+(moving?step*out:0))
  leg.z=moving?step*stride:-12
  const dx=leg.x-s*84-x,dz=leg.z-z
  drop=Math.max(drop,reach-Math.sqrt((reach-2)**2-dx*dx-dz*dz)+s*84*sin(roll))
 }
 pelvis.position.set(x-hipY*sin(roll),-drop-hipY*(1-cos(roll)),z)
 pelvis.rotation.z=roll
 hem.position.set(x*.75,-585-drop,z)
 hem.rotation.set(-.016-.022*rising,.0007*x,.00061*x+.014*sin(t*1.56+o.index))
 for(const leg of legs){
  const moving=leg.s===lead
  const lift=moving?rising*(o.id==='training'?21:34):0
  const yaw=leg.s*(turn+(moving?.096*step:0))
  // Once weight transfers, rock the trailing heel around the planted toe.
  const heel=moving?0:quiet*hold(u,start+duration+.62,start+duration+1.35,end-1.2,end-.55)
  const rock=lift*.003*(1-2*step)*Math.sign(stride)+heel*(o.id==='training'?.052:.105)
  const toe=moving?0:109*sin(rock)+176*(1-cos(rock))
  const rise=moving?lift:176*sin(rock)-109*(1-cos(rock))
  plant(leg,leg.x+toe*sin(yaw),leg.z+toe*cos(yaw),rise,yaw,rock)
 }
 return roll
}

export function keepers(scene,stations=posts){
 const uniform=houseUniform()
 const metals={gold:prop('patina',0xffca79,.45,true),iron:prop('patina',0x64666b,.62,true),
  bone:std(0xdac9aa,.15,.42)}
 metals.gold.roughness=.65;metals.gold.metalness=.62
 const halo=metals.gold.clone()
 const cast=Object.entries(stations).map(([id,{x,z,yaw}],index)=>{
  const [color,height,width,hue]=uniforms[id],light=lit(hue)
  light.color.multiplyScalar(id==='shop'?.81:1.6)
  const root=group(scene,x,0,z)
  root.name='Keeper · '+id
  root.rotation.y=yaw;root.scale.set(width,height,1)
  const {rig,arms,hood,chest,elbow,detail}=uniform(root,color,id)
  handTool(elbow,id,metals,light)
  const helmet=id==='storage'||id==='gate'?mask(hood,id,light):null
  const face=helmet?null:id==='training'?preceptor(hood,halo):portraitHead(hood,id,hair)
  const cover=id==='training'?mantle(chest):kit(chest,id,light,metals)
  detail(false);cover(false);helmet?.detail(false);face?.(false,0,0)
  if(!handheld)denLight(root)
  return {id,x,z,yaw,face,helmet,root,rig,arms,hood,chest,elbow,cover,detail,index,attention:0,near:false,eye:height*1.67}
 })
 let last=0
 const v={}
 function animate(t,viewer,speaker,reply,duration=3.6,amplitude){
  const dt=T.MathUtils.clamp(t-last,0,.1)
  last=t
  for(const o of cast){
   const {id,yaw,hood,chest,elbow,index:i}=o
   const dx=viewer.x-o.x,dz=viewer.z-o.z,d=Math.hypot(dx,dz),talk=speaker===id
   const near=talk||(!speaker&&d<(o.near?2.1:1.85))
   if(near!==o.near){o.near=near;o.detail(near);o.cover(near);o.helmet?.detail(near)}
   const a=t*(1.6+i*.12)+i*7,turn=Math.atan2(dx,dz)-yaw
   const watching=talk?1:(1-ease(d,1.6,3.91))*ease(cos(turn),-.18,.33)
   o.attention+=(watching-o.attention)*(1-exp(-dt*(watching>o.attention?6:2.2)))
   work(id,t,v)
   const idle=talk?0:1-o.attention
   const vocal=talk?(amplitude??(reply<duration?sin(reply*12+i)**2*abs(cos(reply*3.6))*
    Math.min(1,reply*6,(duration-reply)*5):0)):0
   const beat=talk?sin(Math.min(PI,reply*(2.3+.26*i)))**2:0
   const gaze=talk?(id==='shop'?.22:id==='training'?-.26:-.13):T.MathUtils.clamp(sin(turn)*.8,-.65,.65)
   const breath=sin(a*.79+.18*cos(.36*a)),shift=sin(.41*a+.48*sin(.61*a))
   const target=gaze*(1-idle)+idle*(v.turn+.062*shift)
   hood.rotation.y+=(target-hood.rotation.y)*(talk?.52:1-exp(-dt*6))
   const pitch=talk?-.028+.062*sin(6*reply)*exp(-reply*1.8):Math.atan2(o.eye-1.65,d)
   hood.rotation.x=.018*cos(a*.75)+pitch*(1-idle)+idle*v.pitch+(o.face?.029:0)+.024*vocal
   hood.rotation.z=.021*sin(a*.8)+beat*(i%2?.048:-.037)+idle*v.roll*.28
   if(o.face){
    const blink=Math.max(0,1-abs((t+i*.7+.23*sin(.55*t))%(3.1+i*.22)-1.5)*10)
    o.face(near,blink,vocal*.37,t,T.MathUtils.clamp((target-hood.rotation.y)*.35,-.13,.13))
   }
   const roll=settle(o,t,v.phase,shift,idle*v.lean)
   chest.position.y=-540+3*breath
   chest.rotation.x=.01*sin(a)+.015+idle*v.lean
   chest.rotation.y=.032*shift+.04*cos(i*4)+idle*v.turn*.26
   chest.rotation.z=.02*shift+idle*v.sweep*.048-roll*.83
   const {working,free,forearm,wrist}=o.arms
   // Lead with the shoulder when bringing a tool into view. Let the
   // unoccupied arm counter the lean and settle in front of the hip.
   working.rotation.x=-.09*idle*v.lift-.06*beat
   working.rotation.z=-.035-.08*idle*v.lift
   free.rotation.x=.125-chest.rotation.x*.74+.05*shift
   free.rotation.z=.036+.02*breath-roll
   forearm.rotation.set(-.22-.066*cos(a*.53)-.1*idle*v.lean,.16+.06*shift,-.093)
   wrist.rotation.set(.065+.04*breath,.13+.05*shift,-.085)
   const [rest,inward,lift]=poses[id]
   o.helmet?.animate(t,Math.max(beat,vocal))
   elbow.rotation.set(-rest+.033*sin(a)-beat*lift-idle*v.lift,
    inward-.17*beat+idle*v.sweep,.045+idle*v.roll,'YXZ')
  }
 }
 return {cast,animate}
}
