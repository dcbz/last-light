// A tap commits on release. Crossing the wind-up threshold consumes the
// press, so neither holding through recovery nor releasing can hit twice.
export const windup=.32
export const recovery={poke:.31,sweep:.65}
// Contact falls halfway through a level 160-degree cut. Keep the same
// attack plane for the view model, the other hunter and the hit cone.
export const halfArc=80*Math.PI/180, sweepTime=.32, sweepCos=Math.cos(halfArc), cant=.16
export function sweepProgress(age){
 const u=Math.min(1,Math.max(0,age/sweepTime))
 return u*u*(3-2*u)
}
export function swordplay(){
 const c={equipped:false,guard:false,impact:0,shove:0,action:'',age:0,contact:false,hold:0,
  get blocking(){return c.equipped&&c.guard&&!c.action},
  cancel(){
   c.action='';c.age=c.hold=c.shove=c.impact=0;c.guard=c.contact=false
  },
  press(){
   if(!c.action&&!c.guard)c.action='wind'
  },
  release(){
   if(c.action==='wind'){c.action='poke';c.age=c.hold=0}
  },
  tick(dt,strike){
   c.impact=Math.max(0,c.impact-dt)
   c.shove=Math.max(0,c.shove-dt)
   if(!c.action)return
   if(c.action==='wind'){
    c.hold+=dt
    if(c.hold<windup)return
    c.action='sweep';dt=c.hold-windup;c.hold=0
   }
   c.age+=dt
   if(!c.contact&&c.age>=(c.action==='poke'?.065:sweepTime/2)){
    c.contact=true
    strike(c.action)
   }
   if(c.age>=recovery[c.action]){
    c.age=0;c.action='';c.contact=false
   }
  }
 }
 return c
}

// Guard only against directed attacks. Pools, ongoing drains and blasts
// have no attacker at the point of contact.
export function guarded(origin,yaw,e){
 if(!e?.thrall&&!e?.cultist&&!e?.kind)return false
 const p=e.g.position,x=p.x-origin.x,z=p.z-origin.z
 return -x*Math.sin(yaw)-z*Math.cos(yaw)>.5*Math.hypot(x,z)
}
