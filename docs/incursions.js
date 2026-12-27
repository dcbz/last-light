import {Vector3 as V} from './three.js'
import {floorY,sector} from './layout.js'

// Between scripted fights, send a scout and then a pack. Only the host
// chooses entrances. The distance field accounts for walls and both stairs.
export function incursions({hero,cam,monsters,horde,ally,visible,open,walkable,idx,cx,cz,flood,sun,
 reinforce,sound,say,pressure=1}){
 const field=new Int16Array(walkable.length),look=new V(),eye=new V(),guestEye=new V()
 let scout,wave,number,rest,previous,alarm,pending,follow,room,noise,lastWave,age
 const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z)
 function reset(grace=0){
  scout=13;wave=28;rest=grace;number=previous=alarm=pending=follow=noise=age=0
  lastWave=-99;room=sector(hero.x,hero.z)
 }
 function heard(radius){
  if(radius>8)noise=Math.min(8,noise+(radius>18?1:.45))
 }
 // Prefer a corner or doorway within running distance. With no cover,
 // use the space behind a hunter. Test both seats and avoid the sun.
 function arrivals(n,vampire,vr){
  const partner=ally(),start=idx(hero.x,hero.z)
  flood(start,walkable,field)
  cam.getWorldDirection(look).setY(0).normalize()
  if(partner)guestEye.copy(partner)
  const cells=[]
  for(let i=0;i<field.length;i++){
   if(field[i]<19||field[i]>52||!walkable[i])continue
   const x=cx(i),z=cz(i),d=distance(hero,x,z)
   if(d<8.5||d>20||partner&&distance(partner,x,z)<8.5)continue
   cells.push({x,z,cost:Math.abs(field[i]-27)+Math.random()*16})
  }
  cells.sort((a,b)=>a.cost-b.cost)
  let leader=null,spawned=0
  for(const {x,z} of cells.slice(0,320)){
   if(leader&&distance(leader.g.position,x,z)>4.5)continue
   if(sun.unsafe(x,z,.45)||!open(x,z,vampire?.44:.32))continue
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
   e.surge=11
   leader??=e
   if(++spawned>=n)break
  }
  if(leader)sound('horde',leader)
  return spawned
 }
 function tick(dt,ms,hp,blocked,vr){
  // The Ninth Choir is a dedicated boss encounter with its own summons.
  if(!horde.ambient||ms.escape||ms.awakened||blocked)return
  age+=dt
  const level=ms.level||0,here=sector(hero.x,hero.z)
  if(here!==room){room=here;wave-=1.5}
  if(ms.count>previous){previous=ms.count;rest=Math.max(rest,9);wave-=3}
  if(rest>0){rest-=dt;return}
  let engaged=0,scouts=0
  for(const e of monsters)if(e.hp>0){
   if(e.id>7)scouts++
   if(e.active&&e.state!=='down'&&distance(e.g.position,hero.x,hero.z)<7)engaged++
  }
  const crowded=horde.alive>=16+level*4||engaged>=3
  if(pending){
   follow-=dt
   if(follow<=0){
    if(!crowded&&hp>25)arrivals(pending,false,vr)
    pending=0;rest=9
   }
   return
  }
  if(alarm>0){
   alarm-=dt
   if(alarm>0)return
   const size=Math.round((8+3*level+Math.min(number,4))*pressure*(hp<=35?.6:1))
   const first=arrivals(Math.ceil(size*.65),false,vr)
   if(!first){wave=noise+6;return}
   number++;lastWave=age;wave=24+Math.random()*10;noise=0
   pending=size-first;follow=2.8
   return
  }
  if(crowded||hp<=25&&age-lastWave<45)return
  const pace=(1+.08*level)*(hp<=35?.64:1)
  scout-=dt*pace;wave-=dt*pace
  if(wave<=noise&&age-lastWave>19){
   alarm=2.6
   say('Horde incoming  ·  Ready your defenses',2.5)
   sound('growl')
  }else if(scout<=0&&wave-noise>5){
   if(scouts<2&&hp>30&&arrivals(1,true,vr)){
    scout=21+Math.random()*9
    say('A vampire is tracking you',1.7)
   }else scout=6
  }
 }
 return {reset,tick,heard,get waves(){return number},get warning(){return alarm>0}}
}
