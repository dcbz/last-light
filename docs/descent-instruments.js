import * as T from './three.js'
import {group,mesh,box,cyl,lit,glow,compact,PI,hardware} from './scene.js'
import {chimes,suns,eclipseMasks,floorY,sector} from './descent.js'

// All controls remain hittable, including an unlit sun. The stage is
// either a prefix length or the accumulated four-bit inversion mask.
export function instruments({scene,hero,burst,sound,say},s,r,targets){
 const brass=hardware(0xd39d54),iron=hardware(0x383344),on=lit(0xffa322),off=lit(0x5dbbda)
 const chime=!!r.notes
 const controls=(chime?chimes:suns).map(([u,v],index)=>{
  const x=r.x+u,z=r.z+v
  const g=group(scene,x,floorY(x,z)+1.56,z),frame=group(g),dial=group(g)
  cyl(frame,iron,0,-1.08,0,.09,.18,1)
  for(const y of [-1.49,-.67])cyl(frame,brass,0,y,0,.31,.41,.16)
  for(const side of [-1,1])box(frame,brass,side*.56,-.26,0,.073,1.13,.092)
  mesh(frame,new T.TorusGeometry(.58,.043,6,36),brass)
  if(chime){
   // The number of luminous pipes is legible from either face.
   for(let j=0;j<=index;j++){
    const dx=(j-index*.5)*.265
    cyl(dial,off,dx,0,0,.081,.092,.77)
    for(const y of [-.38,.38])cyl(dial,brass,dx,y,0,.115,.115,.1)
   }
  }else{
   mesh(dial,new T.SphereGeometry(.34,20,14),on)
   for(let i=0;i<12;i++){
    const a=i*PI/6
    box(dial,on,.43*Math.sin(a),.43*Math.cos(a),0,.061,.163,.054).rotation.z=-a
   }
  }
  compact(dial);compact(frame)
  const halo=glow(g,0,0,0,chime?0x6affe5:0xff8422,2.4,2.4,.42)
  g.visible=false
  const t={r,g,dial,halo,index,seal:true,kind:'instrument'}
  targets.push(t)
  return t
 })
 let prior=0,delay=0
 const progress=()=>s.stages[r.i]
 const complete=()=>chime?progress()===r.notes.length:progress()===r.suns
 const active=()=>!!(s.visited>>r.i&1)&&!complete()
 function sync(){
  const value=progress(),changed=prior^value
  if(!(s.visited>>r.i&1))delay=0
  for(const t of controls){
   const {g,dial,index,halo}=t
   const bright=chime?index===r.notes[value-1]:!!((value^r.suns)>>index&1)
   if(g.visible&&changed&&(chime?index===r.notes[Math.max(0,value-1)]:changed>>index&1)){
    burst(g.position,bright?3:2,10,1.7)
   }
   g.visible=active()
   if(!g.visible)continue
   g.rotation.y=Math.atan2(hero.x-g.position.x,hero.z-g.position.z)
   halo.material.opacity=bright?.68:.12
   if(!chime){
    dial.children[0].material=bright?on:iron
    halo.visible=bright
   }
  }
  if(changed&&s.visited>>r.i&1){
   const wrong=chime&&value<prior
   const index=chime?r.notes[Math.max(0,value-1)]:eclipseMasks.indexOf(changed)
   const source=controls[index]?.g.position??hero
   sound(wrong?'curse':chime?['courtLow','courtMid','courtHigh'][index]:'impact',source)
   if(complete())sound('bless',source)
   if(wrong&&sector(hero.x,hero.z)===r.i)say('Discord  ·  Start the sequence again',1.2)
  }
  prior=value
 }
 function hit(t){
  if(!active()||!t.g.visible||delay>0)return
  // One shotgun blast or sweeping blade must never flip a switch twice.
  delay=.19
  const n=progress()
  if(chime&&r.notes[n]!==t.index){
   if(!n){sound('curse',t.g.position);if(sector(hero.x,hero.z)===r.i)say('Count the glowing pipes',1.2)}
   s.stages[r.i]=0
  }else s.stages[r.i]=chime?n+1:n^eclipseMasks[t.index]
  sync()
 }
 function goal(){
  if(!active())return
  const n=progress()
  const label=chime?'Strike pipes  ·  '+r.notes.map((a,j)=>j<n?'✓':a+1).join('   '):
   'Darken all suns  ·  '+controls.filter(t=>(r.suns^n)>>t.index&1).length+' lit'
  // A waypoint on the nearest dial would suggest a move, often the wrong one.
  return [label,hero]
 }
 return {hit,goal,sync,complete,tick(dt){delay=Math.max(0,delay-dt)},
  hint:()=>chime?'Count the pipes  ·  Strike or shoot in order':'A hit flips that sun and both neighbours'}
}
