// Optional field chapters of the keepers' story. Anyone can discover a
// site. Listening at the hideout gives a lead and a practical advantage.
import * as T from './three.js'
import {V,PI,lit,mesh,group,glow,pool} from './scene.js'
import {sector} from './layout.js'
import {keeperJournal} from './conversation.js'
import {streetSites,streetEvent} from './vesper-street.js'
import {floorY as vaultFloor,floodLevel} from './abbessberg.js'
import {drainSites,drainEvent} from './drain.js'
import {bellSites,bellStart,bellEvent,peal} from './bell-garden.js'

const meters=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const green=0x61ffcd,amber=0xffb35c
const stories={
 vesper:{name:'Clockmakers’ Row',title:'Nell’s shortcut',points:streetSites,animate:streetEvent,
  inside:(x,z)=>x>55&&z< -24,lead:'plan',intro:'Run the brass drains before the clock strikes'},
 abbessberg:{name:'Mercy Lock',title:'Six seats up',points:drainSites,animate:drainEvent,
  inside:(x,z)=>x>38&&z>2,lead:'shop',intro:'Raise the rescue cage. Keep the plates clear.'},
 graveyard:{name:'Knell Court',title:'The answering peal',points:[bellStart,...bellSites],animate:bellEvent,
  inside:(x,z)=>x< -8&&z>14,lead:'training',intro:'Echo the six knocks. Shoot the lit bell twice.'}
}
export const fieldName=(building,x,z)=>{
 const tale=stories[building]
 return tale?.inside(x,z)?tale.name:''
}

// One moving indicator per level. The lit arc is a countdown on the
// street and a pressure gauge in the lock. Bells have their own light.
function indicator(scene,street,lock){
 const root=group(scene),gold=lit(amber),ice=lit(green),red=lit(0xff3522)
 for(const m of [gold,ice,red])m.color.multiplyScalar(2.6)
 const ring=mesh(root,new T.RingGeometry(1.75,1.8,72),ice,0,.064)
 const dial=mesh(root,new T.RingGeometry(1.6,1.71,72),gold,0,.066)
 ring.rotation.x=dial.rotation.x=-PI/2
 pool(root,0,0,5,5,green,.24,.04)
 const lamp=glow(root,0,.62,0,green,1.75,1.75,.62)
 const trail=street?new T.InstancedMesh(new T.OctahedronGeometry(.09),gold,26):null
 if(trail){
  trail.frustumCulled=false
  scene.add(trail)
 }
 const mat=new T.Matrix4()
 return (p,prev,value,blocked,t)=>{
  root.visible=!!p
  if(trail)trail.visible=!!(prev&&p)
  if(!p)return
  root.position.set(p.x,lock?Math.max(floodLevel,vaultFloor(p.x,p.z)):0,p.z)
  lamp.position.y=.64+.14*Math.sin(3*t)
  ring.material=blocked?red:ice
  dial.geometry.setDrawRange(0,6*Math.ceil(72*value))
  if(trail?.visible)for(let i=0;i<26;i++){
   const u=(i+t*4)%26/26
   mat.makeScale(.7,1+Math.sin(u*PI),.7).setPosition(
    prev.x+(p.x-prev.x)*u,.17+.04*Math.sin(i+t*5),prev.z+(p.z-prev.z)*u)
   trail.setMatrixAt(i,mat)
  }
  if(trail?.visible)trail.instanceMatrix.needsUpdate=true
 }
}
export function sixKnocks({scene,building,hero,ally,horde,hunters,state,guest,say,sound,burst,collectSeal,refill}){
 const story=stories[building],street=building==='vesper',lock=building==='abbessberg'
 const bells=!street&&!lock,end=bells?7:4
 const sites=story.points.map(([x,z],i)=>new V(x,bells&&i?2.5:1.15,z))
 const animate=story.animate(scene),mark=indicator(scene,street,lock)
 const targets=bells?sites.slice(1).map((p,id)=>{
  const g=group(scene,...p.toArray())
  g.name='Answer bell '+id
  return {g,id,seal:true}
 }):[]
 const eye=new V()
 const nearby=(p,r)=>[hero,ally?.()].some(h=>h&&!h.down&&h.hp!==0&&meters(p,h)<r&&hunters.visible(eye.copy(h),p))
 const echo={name:story.name,title:story.title,point:sites[0],done:false}
 let enabled,step,progress,blocked,help,book,wait,retry,clock
 const seconds=()=>help?19:14
 const live=()=>enabled&&!state.awakened&&!state.escape&&step<end
 const current=()=>bells&&step?sites[1+peal[step-1]]:sites[step]
 function draw(t){
  const shown=live(),p=shown?current():null
  echo.done=step===end
  echo.point=p
  for(const target of targets)target.g.visible=shown&&step>0
  mark(bells&&step?null:p,street&&step?sites[step-1]:null,step?progress:0,blocked,t)
  animate(t,step,progress,bells&&shown&&step?peal[step-1]:-1)
 }
 function reset(contract){
  enabled=!!contract.journey
  step=progress=wait=clock=0;blocked=retry=false
  book=keeperJournal(contract.kitKey||'lastLightKit')
  help=book.has(story.lead)||lock&&book.has('storage')||bells&&book.has('bell')
  state.echo=enabled?echo:null
  draw(0)
 }
 function effects(){
  const p=bells&&step>1?sites[1+peal[step-2]]:sites[step-1]
  burst(p,2,step===end?48:15,1.8)
  if(bells&&step>1)sound(['courtLow','courtHigh','courtMid'][peal[step-2]],p)
  if(step===end){
   book.record('field-'+building)
   refill()
   sound('bless')
   say(story.title+'  ·  Gold seal and supplies',2.45)
  }else if(step===1){
   say(story.intro,2.6)
   sound('bell')
  }else if(!bells)sound(street?'thud':'liftCatch',p)
 }
 function advance(){
  const p=current()
  step++
  blocked=false
  if(bells)progress=step===1?1:0
  else if(lock)progress=0
  else if(step===1)progress=1
  if(step===end){
   horde.purge(p,8)
   collectSeal()
  }else if(lock||step===1||bells&&step===5&&!help){
   horde.brood(sector(p.x,p.z),(lock?4:7)+state.level,12,8+state.level)
  }
  effects()
 }
 function hit(target){
  if(guest||!live()||!step||wait>0||!target.g.visible)return
  wait=.29 // Count a shotgun blast as one strike.
  if(target.id!==peal[step-1]){
   sound('thud');say('Follow the lit bell',1)
   return
  }
  advance()
  if(step===end)for(const o of targets)o.g.visible=false
 }
 function update(dt){
  wait=Math.max(0,wait-dt)
  if(!step){
   if(!nearby(sites[0],1.8))retry=false
   else if(!retry)advance()
   return
  }
  const p=current()
  if(street){
   const before=progress
   progress=Math.max(0,progress-dt/seconds())
   if(!progress){
    step=0;retry=true;sound('bell')
    say('Midnight  ·  Return to the first drain',2)
   }else if(nearby(p,1.8))advance()
   else if(Math.ceil(before*seconds())!==Math.ceil(progress*seconds()))sound('thud')
  }else if(lock){
   blocked=horde.crowd.some(e=>e.live&&meters(e.g.position,p)<1.8)
   if(!blocked&&nearby(p,1.8)){
    progress=Math.min(1,progress+dt/(help?3:4.5))
    if(progress===1)advance()
   }
  }else progress=Math.min(1,progress+dt*1.7)
 }
 function tick(dt,t){
  if(!enabled)return
  clock=t
  if(!guest&&live())update(dt)
  else if(bells&&step===end)progress=Math.min(1,progress+dt*1.7)
  draw(t)
 }
 function goal(){
  if(!live()||!story.inside(hero.x,hero.z))return
  if(!step)return [story.title+'  ·  Optional',sites[0]]
  const p=current()
  if(street)return ['Run to drain '+step+'/3  ·  '+Math.ceil(progress*seconds())+'s',p]
  if(lock){
   const task=blocked?'Clear the':meters(hero,p)<1.8?'Hold':'Reach'
   return [task+' plate '+step+'/3  ·  '+Math.floor(100*progress)+'%',p]
  }
  return ['Shoot the lit bell  ·  '+(step-1)+'/6',p]
 }
 // Replicate absolute state, including a failed race. Guest clients can
 // recover after a gap without replaying a reward or spawning a wave.
 function mirror(row){
  if(!guest||!enabled||!row||step===end||row[0]>end)return
  const previous=step
  ;[step,progress,blocked,help]=row
  if(step>previous)effects()
  draw(clock)
 }
 return {targets,reset,tick,hit,goal,mirror,
  snapshot:()=>enabled?[step,+progress.toFixed(3),+blocked,+help]:undefined}
}
