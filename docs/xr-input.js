// Belt offsets in metres from the viewer. The belt stays level when the
// hunter looks down. Grips use the actual palm pose, not the pointing ray.
export const pockets=[
 ['ammo',-.321,-.49,-.184],['water',-.232,-.49,-.335],
 ['stake',-.04,-.49,-.388],['gadget',.16,-.49,-.344],['swap',.321,-.49,-.184]
]
export function pocket(point,right=false){
 let nearest=null,range=right?.25:.175
 for(const [item,x,y,z] of pockets){
  if((item==='swap')!==right)continue
  const d=Math.hypot(point.x-x,point.y-y,point.z-z)
  if(d<range){nearest=item;range=d}
 }
 return nearest
}
export const transferCount=(id,clip,reserve,capacity)=>Math.max(0,Math.min(reserve,capacity-clip,id===2?1:capacity))
export const stickCenter=.19
const axis=v=>Math.sign(v||0)*Math.max(0,(Math.min(1,Math.abs(v||0))-stickCenter)/(1-stickCenter))
const button=(pad,n)=>!!pad?.buttons[n]?.pressed
// Metres per second along the view's forward axis. A deliberate stab
// draws the hand back first, so one push cannot repeat-fire.
const cockAt=-.55,stabAt=1.4
// Edge-trigger grips prevent a single motion or a held trigger from
// consuming several shells, flasks or tool charges.
export function trackedInput(){
 let old=0,snapped=false,held=null,armed=false,smooth=false,rate=130*Math.PI/180,cocked=false,gripped=false
 const out={stab:false}
 function reset(){old=0;held=null;gripped=false;armed=snapped=cocked=false}
 // turn 0 keeps the 30° snaps, turn 1 streams the stick as degrees
 // per second. Settings changes apply on the next sample.
 function setup(o={}){smooth=o.turn===1;rate=(o.speed??130)*Math.PI/180}
 function sample(l,r,leftPocket,rightPocket,distance,canLoad,dt=1/90,thrust=0,forend=Infinity){
  const x=r?.axes[2]||0
  out.turn=0
  if(smooth){
   if(Math.abs(x)>stickCenter)out.turn=-axis(x)*rate*dt
  }
  else{
   if(Math.abs(x)<.35)snapped=false
   if(Math.abs(x)>.72&&!snapped){out.turn=-Math.sign(x)*Math.PI/6;snapped=true}
  }
  const bits=+button(l,1)|button(l,0)<<1|button(r,1)<<2|button(r,4)<<3|
   button(l,4)<<4|button(r,5)<<5|button(l,3)<<6|button(r,0)<<7
  const edge=bits&~old
  old=bits
  out.x=axis(l?.axes[2]);out.z=axis(l?.axes[3]);out.sprint=!!(bits&64);out.startSprint=!!(edge&64)
  out.swap=!!(edge&4)&&rightPocket==='swap'
  out.push=!!(edge&8);out.struggle=!!(bits&8)
  out.trap=!!(edge&16);out.pause=!!(edge&32)
  out.fire=!!(bits&128);out.startFire=!!(edge&128)
  if(!(bits&1)||out.swap){held=null;armed=false}
  if(edge&1&&!out.swap){held=leftPocket;armed=distance>.18}
  if(distance>.21)armed=true
  out.load=held==='ammo'&&armed&&distance<.164&&canLoad
  if(out.load)held=null
  out.held=held;out.use=edge&2&&held!=='ammo'?held:null
  // A squeeze at the weapon's forend joins both hands and holds while the
  // button stays down, because a two-handed weapon swings its own grip
  // point around. The same squeeze at the belt draws an item instead,
  // and any carried item or belt contact frees the left hand again.
  if(!(bits&1)||held!=null||leftPocket!=null)gripped=false
  else if(gripped||(edge&1&&forend<.165))gripped=true
  out.grip=gripped
  out.stab=false
  if(held==='stake'&&dt>0){
   if(thrust<cockAt)cocked=true
   if((out.stab=cocked&&thrust>stabAt))cocked=false
  }else cocked=false
  return out
 }
 return {reset,sample,setup}
}
