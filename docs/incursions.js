import {Vector3 as V} from './three.js'
import {floorY,sector} from './layout.js'

// Only the host chooses entrances. Small hunting parties keep moving
// between alarms. A flood feeds several routes over a few seconds.
export function incursions({hero,cam,monsters,horde,ally,visible,open,walkable,idx,cx,cz,flood,sun,
 reinforce,sound,say,pressure=1}){
 const field=new Int16Array(walkable.length),cells=new Int32Array(field.length)
 const look=new V(),eye=new V(),guestEye=new V()
 let scout,wave,number,rest,previous,alarm,pending,follow,room,noise,lastWave,age,cell,count
 const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z)
 function reset(grace=0){
  scout=10;wave=14;rest=grace;follow=4;cell=-1
  number=previous=alarm=pending=noise=age=0
  lastWave=-99;room=sector(hero.x,hero.z)
 }
 function heard(radius){
  if(radius>8)noise=Math.min(8,noise+(radius>18?1:.45))
 }
 // Cache the reachable ring until the hunter changes cells. Partially
 // shuffle it for each pack so the same doorway doesn't always win.
 function arrivals(n,vampire,vr,loud=false){
  const partner=ally(),start=idx(hero.x,hero.z)
  if(start!==cell){
   cell=start;count=0;flood(start,walkable,field)
   for(let i=0;i<field.length;i++)if(field[i]>=19&&field[i]<=54)cells[count++]=i
  }
  cam.getWorldDirection(look).setY(0).normalize()
  if(partner)guestEye.copy(partner)
  let leader=null,spawned=0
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
   if(vampire)return reinforce(x,z)
   const e=horde.spawn(x,z)
   if(!e)break
   e.surge=14
   leader??=e
   if(++spawned>=n)break
  }
  if(leader&&loud)sound('horde',leader)
  return spawned
 }
 function tick(dt,ms,hp,blocked,vr){
  // The Ninth Choir is a dedicated boss encounter with its own summons.
  if(!horde.ambient||ms.escape||ms.awakened||blocked)return
  age+=dt
  const level=ms.level||0,here=sector(hero.x,hero.z)
  if(here!==room){room=here;wave-=1.5}
  if(ms.count>previous){
   previous=ms.count;rest=Math.max(rest,6);wave-=3
   pending=alarm=0
  }
  if(rest>0){rest-=dt;return}
  const target=Math.min(horde.crowd.length,Math.round((60+4*level)*pressure))
  const pace=(1+.08*level)*(hp<=35?.64:1)
  scout-=dt*pace;wave-=dt*pace;follow-=dt
  if(alarm>0){
   alarm-=dt
   if(alarm>0)return
   // Budget a little more than the live target to replace early losses.
   horde.rally()
   pending=Math.round(target*(hp<=35?.45:1.24))
   number++;lastWave=age;wave=29+Math.random()*6;noise=follow=0
  }
  if(pending){
   const space=target-horde.alive
   if(space<=0||age-lastWave>10||hp<=25){pending=0;follow=3;return}
   if(follow<=0){
    const n=arrivals(Math.min(space,pending,8+Math.floor(Math.random()*4)),false,vr,age-lastWave<.5)
    pending-=n
    follow=.58+Math.random()*.36
   }
   return
  }
  if(hp<=25)return
  if(wave<=noise&&age-lastWave>19&&horde.alive<target*.72){
   alarm=2.6
   say('Horde incoming  ·  Ready your defenses',2.5)
   sound('hordeAlarm')
  }else if(scout<=0&&wave-noise>3){
   const scouts=monsters.filter(e=>e.id>7&&e.hp>0).length
   if(scouts<2&&hp>35&&arrivals(1,true,vr)){
    scout=21+Math.random()*9
    say('A vampire is tracking you',1.7)
   }else scout=6
  }else if(follow<=0&&horde.alive<Math.round(14*pressure)){
   arrivals(hp<=35?2:3+Math.floor(Math.random()*3),false,vr)
   follow=3+Math.random()*2
  }
 }
 return {reset,tick,heard,get waves(){return number},get warning(){return alarm>0}}
}
