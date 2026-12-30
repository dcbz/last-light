import {Vector3 as V} from './three.js'
import {floorY} from './layout.js'

// Only the host chooses entrances. Scouts and small packs occupy the
// quiet stretches. Difficulty affects flood size, not time between alarms.
const interval=()=>114+Math.random()*12
const surgeDuration=22,recovery=22
export function incursions({hero,cam,monsters,horde,ally,visible,open,walkable,idx,cx,cz,flood,sun,
 reinforce,flier,sound,say,pressure=1}){
 const field=new Int16Array(walkable.length),cells=new Int32Array(field.length)
 const look=new V(),eye=new V(),guestEye=new V()
 let scout,hatch,wave,number,rest,previous,alarm,pending,follow,noise,elapsed,cell,count
 const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z)
 function reset(grace=0){
  scout=10;hatch=28;wave=120;rest=grace;follow=5;cell=-1
  number=previous=alarm=pending=noise=elapsed=0
 }
 function heard(radius){
  if(radius>8)noise=Math.min(4,noise+(radius>18?1:.45))
 }
 // Cache the reachable ring until the hunter changes cells. Partially
 // shuffle it for each pack so the same doorway doesn't always win.
 function arrivals(n,vampire,vr,rush=false,loud=false){
  const partner=ally(),start=idx(hero.x,hero.z)
  if(start!==cell){
   cell=start;count=0;flood(start,walkable,field)
   for(let i=0;i<field.length;i++)if(field[i]>=19&&field[i]<=54)cells[count++]=i
  }
  cam.getWorldDirection(look).setY(0).normalize()
  if(partner)guestEye.copy(partner)
  let leader=null,spawned=0
  const nest=[]
  for(let j=0;j<Math.min(count,640);j++){
   const k=j+Math.floor(Math.random()*(count-j)),i=cells[k]
   cells[k]=cells[j];cells[j]=i
   const x=cx(i),z=cz(i),d=distance(hero,x,z)
   if(d<8.5||d>22||partner&&distance(partner,x,z)<8.5)continue
   if(leader&&distance(leader.g.position,x,z)>5.5)continue
   if(sun.unsafe(x,z,.45)||vampire&&!open(x,z,.44))continue
   if(monsters.some(e=>e.hp>0&&distance(e.g.position,x,z)<1.2)||
    horde.crowd.some(e=>e.live&&distance(e.g.position,x,z)<.78))continue
   const y=floorY(x,z)
   const exposed=p=>visible(p,eye.set(x,y+1.84,z))||visible(p,eye.set(x,y+.65,z))
   if((vr||(x-hero.x)*look.x+(z-hero.z)*look.z>-.8)&&exposed(hero))continue
   if(partner){
    const behind=(x-partner.x)*Math.sin(partner.yaw)+(z-partner.z)*Math.cos(partner.yaw)>.8
    if(!behind&&exposed(guestEye))continue
   }
   if(vampire==='fledgling'){
    // Test every perch against both players, sunlight and the flood field.
    // Commit together so a cramped entrance never produces a lone attacker.
    if(nest.some(p=>distance(p,x,z)<1.55))continue
    if(nest.length&&distance(nest[0],x,z)>7)continue
    nest.push({x,z})
    if(nest.length===n)break
    continue
   }
   if(vampire)return reinforce(x,z)
   const e=horde.spawn(x,z)
   if(!e)break
   e.surge=rush?14:4
   leader??=e
   if(++spawned>=n)break
  }
  if(nest.length>=2)return flier.spawnPack(nest)
  if(leader&&loud)sound('horde',leader)
  return spawned
 }
 function tick(dt,ms,hp,blocked,vr){
  // The Ninth Choir is a dedicated boss encounter with its own summons.
  if(!horde.ambient||ms.escape||ms.awakened||blocked)return
  const level=ms.level||0
  // Crossing a doorway or completing an objective must never fast-forward
  // the next flood. Let an announced assault play out uninterrupted.
  wave-=dt
  if(ms.count>previous){
   previous=ms.count
   if(!pending&&!alarm)rest=Math.max(rest,6)
  }
  if(rest>0){rest-=dt;return}
  const nightmare=level===2
  const target=Math.min(horde.crowd.length,Math.round((nightmare?78:60+4*level)*pressure))
  follow-=dt
  if(alarm>0){
   alarm=Math.max(0,alarm-dt)
   if(alarm)return
   horde.rally(surgeDuration+recovery)
   pending=Math.round(target*(hp<=35?.45:1.6))
   number++;wave=interval();elapsed=noise=follow=0
  }
  if(pending){
   elapsed+=dt
   // Keep a finite reserve even when the opening rush fills every
   // slot. Fill losses more slowly, then taper out over the last 6s.
   if(elapsed<surgeDuration&&hp>25){
    const peak=Math.min(1,(surgeDuration-elapsed)/6)
    const space=Math.ceil(target*peak)-horde.alive
    if(space>0&&follow<=0){
     const n=elapsed<7?8+Math.floor(Math.random()*4):4
     pending-=arrivals(Math.min(space,pending,n),false,vr,true,elapsed<.5)
     follow=elapsed<7?.58+Math.random()*.36:1.6+Math.random()*.75
    }
    if(pending)return
   }
   pending=0;rest=recovery;follow=2
   return
  }
  if(hp<=25)return
  if(flier&&!flier.hp)hatch-=dt*(nightmare?1.3:1)
  scout-=dt*(nightmare?1.55:1+.08*level)
  const quietCap=horde.quietCap
  if(wave<=noise&&horde.alive<target*.5){
   alarm=2.6
   say('Horde incoming  ·  Ready your defenses',2.5)
   sound('hordeAlarm')
  }else if(flier&&hatch<=0&&wave-noise>12&&hp>40){
   hatch=arrivals(level||ally()?3:2,'fledgling',vr)?62:5
  }else if(scout<=0&&wave-noise>3){
   const scouts=monsters.filter(e=>e.id>7&&e.hp>0).length
   if(scouts<2&&hp>35&&arrivals(1,true,vr)){
    scout=21+Math.random()*9
    say('A vampire is tracking you',1.7)
   }else scout=6
  }else if(follow<=0&&wave-noise>3&&quietCap-horde.alive>=2){
   const n=hp<=35?2:(nightmare?3:2)+Math.floor(Math.random()*2)
   arrivals(Math.min(quietCap-horde.alive,n),false,vr)
   follow=(nightmare?10:15)+Math.random()*7
  }
 }
 return {reset,tick,heard,get waves(){return number},get warning(){return alarm>0}}
}
