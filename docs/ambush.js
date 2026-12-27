import {floorY,sector,inTorchlight,annex} from './layout.js'
import {Vector3} from './three.js'

// Two takes per situation, in the order of the three-second slots in
// whispers.mp3. The second speaker has the same lines in the same order.
export const lines=[
 'I can hear your heart.', 'You came here alone?',
 'Where did you go?', 'Hold your breath. Go on.',
 'Look up, little one.', 'Don’t look up.',
 'Your blood is warm.', 'You’re shaking.',
 'Empty already?', 'Quickly. Reload.',
 'That almost hurt.', 'You’ll need a stake.',
 'The bells won’t save you.', 'There’s room in the crypt.'
]
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pairs={cover:0,search:2,high:4,retreat:6,reload:8,wound:10,lord:12}

export function ambushes({enemies,hero,open,sun,visible,colliders,sound}){
 const cover=[]
 // Ambush sites follow the geometry: game.js's world-build hook calls this
 // when a mission drops a choir screen or brings a pier down.
 function rebuild(){cover.length=0;cover.push(...colliders.filter(c=>!c.base&&c.h-(c.low??0)>=1.36&&c.kind!=='wall'&&c.kind!=='tree'))}
 rebuild()
 const candidate=new Vector3(),edge=new Vector3(),takes=new Map()
 let delay=0
 function speak(e,situation){
  if(delay>0||e.hush>0||e.stun||e.pin||e.wet||e.fear||!e.g.visible)return false
  const p=e.g.position
  if(sector(p.x,p.z)!==sector(hero.x,hero.z)||range(p,hero)>11.5)return false
  const first=pairs[situation]
  let take=takes.has(first)?1-takes.get(first):Math.floor(Math.random()*2)
  if(situation==='retreat'&&!e.connected)take=1
  takes.set(first,take)
  const second=e.id===2||e.id===4||e.kind==='The Widow'
  e.line=first+take+(second?lines.length:0)
  delay=7.8+take*1.1;e.hush=14+e.id%4;e.breath=4.1
  sound('whisper',e)
  return true
 }
 // Evaluate hiding places only at a decision point. A guard needs
 // actual masonry between its crouched torso and the last sighting.
 function sheltered(h,p){
  const d=range(h,p)||1,x=(p.z-h.z)*.16/d,z=(h.x-p.x)*.16/d
  const y=floorY(p.x,p.z)+.99
  return !visible(h,edge.set(p.x+x,y,p.z+z))&&!visible(h,edge.set(p.x-x,y,p.z-z))
 }
 function hide(e){
  const p=e.g.position,h=e.memory,room=sector(p.x,p.z)
  const d=range(p,h)||1,dx=(p.x-h.x)/d,dz=(p.z-h.z)/d
  let best=-Infinity,goal
  for(const c of cover){
   if(sector(c.x,c.z)!==room||range(c,p)>6.4)continue
   const r=range(c,h)
   if(r<1.85||r>11.7)continue
   const x=(c.x-h.x)/r,z=(c.z-h.z)/r
   const width=c.radius||Math.min(c.w/Math.max(.01,Math.abs(x)),c.d/Math.max(.01,Math.abs(z)))
   for(const n of [0,.46,-.46]){
    const X=c.x+x*(width+.83)+n*z,Z=c.z+z*(width+.83)-n*x
    if(annex(X,Z)||sector(X,Z)!==room||!open(X,Z,.36)||sun.unsafe(X,Z,.52))continue
    candidate.set(X,floorY(X,Z)+1.1,Z)
    const route=range(candidate,p),distance=range(candidate,h)
    if(route>6.9||distance<3||distance>d+3.2||visible(h,candidate)||!sheltered(h,candidate))continue
    if(enemies.some(f=>f!==e&&f.hp>0&&f.goal&&['stalk','withdraw'].includes(f.state)&&range(f.goal,candidate)<1.9))continue
    const lateral=(X-p.x)*dz-(Z-p.z)*dx
    const score=-.83*route-.43*Math.abs(distance-5.5)+.55*Math.min(3,Math.abs(lateral))+
     .69*Math.sign(lateral)*e.side-(inTorchlight(X,Z)?2.1:0)
    if(score>best){best=score;goal=candidate.clone()}
   }
  }
  return goal
 }
 // Curve across the last known bearing. Do not steer toward the
 // player's current position through a screen or after a silent escape.
 function circle(e){
  const p=e.g.position,h=e.memory,d=range(p,h)||1
  const dx=(p.x-h.x)/d,dz=(p.z-h.z)/d
  const r=Math.max(2.7,Math.min(d-.75,5.8))
  let best=-Infinity,goal
  for(const s of [e.side,-e.side])for(const angle of [.83,.56,.34]){
   const x=h.x+r*(dx*Math.cos(angle)+s*dz*Math.sin(angle))
   const z=h.z+r*(dz*Math.cos(angle)-s*dx*Math.sin(angle))
   if(annex(x,z)||sector(x,z)!==sector(p.x,p.z)||!open(x,z,.4)||sun.unsafe(x,z,.52))continue
   candidate.set(x,floorY(x,z)+1.2,z)
   if(range(p,candidate)>6.2||range(p,candidate)<1.1)continue
   const score=(visible(h,candidate)?2:0)+angle+(s===e.side?.38:0)-.12*range(candidate,p)
   if(score>best){best=score;goal=candidate.clone()}
  }
  return goal
 }
 // Estimate a short lead from consecutive sightings only. A switch
 // between co-op hunters or a teleport must never look like a sprint.
 function observe(e,dt,seen){
  const v=e.trailSpeed
  if(!seen||!e.observing||dt<=0||range(hero,e.memory)>dt*9)v.set(0,0,0)
  else{
   const k=1-Math.exp(-dt*8)
   v.x+=((hero.x-e.memory.x)/dt-v.x)*k
   v.z+=((hero.z-e.memory.z)/dt-v.z)*k
  }
  e.observing=seen
 }
 function approach(e,d){
  const h=e.memory,v=e.trailSpeed
  if(d<2||v.lengthSq()<.16||annex(h.x,h.z))return h
  // Lead lateral motion, but keep closing directly on a retreating player.
  const p=e.g.position,x=(h.x-p.x)/d,z=(h.z-p.z)/d
  const lead=Math.max(-1.35,Math.min(1.35,(v.x*z-v.z*x)*Math.min(.4,(d-2)*.14)))
  candidate.set(h.x+z*lead,h.y,h.z-x*lead)
  if(!open(candidate.x,candidate.z,.36)||sun.unsafe(candidate.x,candidate.z,.45)||
     sector(candidate.x,candidate.z)!==sector(h.x,h.z)||!visible(h,candidate))return h
  return candidate
 }
 // A second pursuer can take the exit on the far side of a moving
 // target. Commit to one clear lane instead of swapping sides every tick.
 function cutOff(e,ally){
  const p=e.g.position,h=e.memory,v=e.trailSpeed,a=ally.g.position
  const d=range(p,h)||1,dx=(p.x-h.x)/d,dz=(p.z-h.z)/d
  let best=-Infinity,goal
  for(const sign of [e.side,-e.side])for(const width of [2.45,1.65]){
   const x=h.x+dx*1.52+sign*dz*width,z=h.z+dz*1.52-sign*dx*width
   if(annex(x,z)||sector(x,z)!==sector(p.x,p.z)||!open(x,z,.41)||sun.unsafe(x,z,.53))continue
   candidate.set(x,floorY(x,z)+1.1,z)
   if(!visible(h,candidate)||range(p,candidate)>6.6||range(p,candidate)<1.3)continue
   if(enemies.some(f=>f!==e&&f.hp>0&&f.state==='stalk'&&f.goal&&range(f.goal,candidate)<1.9))continue
   const score=.86*range(a,candidate)-.69*range(p,candidate)+.53*sign*(v.x*dz-v.z*dx)
   if(score>best){best=score;goal=candidate.clone()}
  }
  return goal
 }
 return {hide,circle,sheltered,speak,observe,approach,cutOff,rebuild,update(dt){delay=Math.max(0,delay-dt)},reset(){delay=0}}
}
