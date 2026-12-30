import {Vector3 as V} from './three.js'
import {floorY} from './layout.js'
import {floodLevel} from './abbessberg.js'

// Even a guest whose stake is still playing has time to leave the ring.
// Keep the origin independent of the sinking corpse and recyclable scouts.
const fuse=2.65,radius=4.2
export function bloodWake({hero,ally,visible,damage,hurtAlly,sound,burst,replica}){
 const active=[],eye=new V()
 let serial=0,enabled=false,flooded=false
 function arm(x,z,id,beat){
  const y=floorY(x,z)
  const p=new V(x,flooded?Math.max(y,floodLevel+.04):y,z)
  const a={id,p,beat,radius,fuse,origin:new V(x,y+.72,z),spent:false}
  active.push(a)
  if(beat<0)sound('quakeWind',p)
  return a
 }
 function exposed(a,target){
  const {x,z}=target
  if(Math.hypot(a.p.x-x,a.p.z-z)>radius||Math.abs(floorY(x,z)+.72-a.origin.y)>1.65)return false
  return visible(a.origin,eye.copy(target))
 }
 function detonate(a){
  a.spent=true
  burst(a.origin,1,42,2.65)
  sound('thunderclap',a.p)
  if(replica)return
  if(exposed(a,hero))damage({g:{position:a.p}},24)
  const partner=ally()
  if(partner?.hp>0&&exposed(a,partner))hurtAlly(24)
 }
 return {
  active,
  reset(curse,building){
   active.length=serial=0;enabled=!!curse?.wake;flooded=building==='abbessberg'
  },
  kill({x,z}){if(enabled&&!replica)arm(x,z,++serial,-fuse)},
  danger:()=>active.some(a=>!a.spent&&exposed(a,hero)),
  tick(dt){
   for(let i=active.length-1;i>=0;i--){
    const a=active[i]
    // Let the warning ring fill smoothly on a replica. Only a host
    // sample crossing zero can play the actual detonation.
    if(replica&&!a.spent){a.beat=Math.min(-.001,a.beat+dt);continue}
    a.beat+=dt
    if(!a.spent&&a.beat>=0)detonate(a)
    if(!replica&&a.beat>.4)active.splice(i,1)
   }
  },
  // A dropped packet must not lose an entire warning. Resend the
  // remaining time, including the brief shockwave after detonation.
  snapshot:()=>active.length?active.map(a=>[a.id,a.p.x,a.p.z,a.beat]):undefined,
  mirror(rows=[]){
   if(!replica||!enabled)return
   for(let i=active.length-1;i>=0;i--)if(!rows.some(r=>r[0]===active[i].id))active.splice(i,1)
   for(const [id,x,z,beat] of rows){
    const a=active.find(a=>a.id===id)||arm(x,z,id,beat)
    a.beat=Math.max(a.beat,beat)
    if(!a.spent&&a.beat>=0)detonate(a)
   }
  }
 }
}
