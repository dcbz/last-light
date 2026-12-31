// Each extended hunt adds a local story to the randomized orders. Either
// hunter can start it early or return when the orders are finished.
import * as T from './three.js'
import {V,PI,mesh,cyl,box,group,lit,hardware,glow,pool,compact} from './scene.js'
import {sixKnocks} from './six-knocks.js'
import {witchlight} from './witchlight.js'
import {sector,floorY} from './layout.js'

const paths={
 vesper:{title:'The blind astronomer',cache:[83,5],stages:[
  ['Recover the star charts','Chart','book',[[64,-22],[78,-12]]],
  ['Set the charts under the orrery','Orrery','circle',[[70,-1]]],
  ['Shoot the three moving lenses','Lens','lens',[[70,-1],[70,-1],[70,-1]]]
 ]},
 abbessberg:{title:'The drowned choir',cache:[4,28],stages:[
  ['Hold the pump controls','Pump','pump',[[11,5],[11,26]]],
  ['Sound the choir bell','Choir','circle',[[30,27]]],
  ['Kill thralls in the sunken choir','Hunt','hunt',[[30,13]]]
 ]},
 graveyard:{title:'The last mourner',cache:[38,32],stages:[
  ['Find the lost mourner','Spirit','circle',[[-5,28]]],
  ['Walk beside the spirit','Spirit','guide',[[-5,28],[-6,27],[-6,22],[1,22],[1,19],[12,19],[18,19],[22,19]]],
  ['Shoot the three funeral pyres','Pyre','fire',[[19,24],[27,20],[32,25]]],
  ['Lay the mourner to rest','Burial','circle',[[30,31]]]
 ]}
}
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function pilgrimage({scene,hero,ally,horde,hunters,stats,collectSeal,refill,burst,sound,say,huntlink},mission,building){
 const path=paths[building]
 if(!path)return mission
 const {state}=mission,brass=hardware(0xe4b566),iron=hardware(0x425066)
 const gold=lit(0xffc352),ice=lit(0x77eeff),ember=lit(0xff2918)
 for(const mat of [gold,ice,ember])mat.color.multiplyScalar(3.5)
 const shots=[]
 function circle(p,m,r,t=.026){
  return mesh(p,new T.TorusGeometry(r,t,6,40),m)
 }
 function site(kind,[x,z],id){
  const shoot=kind==='lens'||kind==='fire'
  const g=group(scene,x,shoot?2.65:kind==='circle'||kind==='hunt'?.08:1.24,z)
  if(building==='abbessberg')g.position.y+=floorY(x,z)
  const art=group(g),p=g.position
  const color=shoot?0xff361b:kind==='bonus'?0xffac2a:0x6ceaff
  if(shoot){
   for(let i=0;i<3;i++)circle(art,brass,.39,.025).rotation.y=i*PI/3
   mesh(art,new T.OctahedronGeometry(.28,1),ember)
   for(let i=0;i<6;i++){
    const a=i*PI/3
    cyl(art,brass,.45*Math.sin(a),.45*Math.cos(a),0,.002,.064,.26,6).rotation.z=-a
   }
  }else if(kind==='book'){
   for(const s of [-1,1]){
    const page=group(art,s*.19,0,0);page.rotation.z=s*.29
    box(page,iron,0,0,0,.43,.08,.57)
    box(page,gold,0,.05,0,.39,.02,.53)
    for(let i=0;i<5;i++)box(page,brass,0,.068,.08*i-.16,.28,.01,.018)
   }
   art.rotation.x=.88
  }else if(kind==='guide'){
   mesh(art,new T.IcosahedronGeometry(.18,2),ice)
   for(let i=0;i<7;i++){
    const a=i*2.4
    mesh(art,new T.OctahedronGeometry(.1-i*.01),ice,.19*Math.cos(a),-.17-i*.12,.19*Math.sin(a))
   }
  }else if(kind==='bonus'){
   circle(art,brass,.37,.048)
   box(art,gold,0,0,0,.082,.61,.07);box(art,gold,0,.08,0,.42,.075,.07)
  }else if(kind==='pump'){
   circle(art,brass,.49,.061)
   for(let i=0;i<4;i++)box(art,iron,0,0,0,.067,1.31,.067).rotation.z=i*PI/4
   mesh(art,new T.IcosahedronGeometry(.13,1),ice)
  }else{
   for(const r of [1.72,1.92])circle(art,ice,r,.018).rotation.x=PI/2
   for(let i=0;i<16;i++){
    const a=PI*i/8
    box(art,brass,1.82*Math.sin(a),0,1.82*Math.cos(a),.11,.03,.23).rotation.y=a
   }
  }
  compact(art)
  const halo=glow(g,0,.09,0,color,shoot?2.6:1.8,shoot?2.6:1.8,.68)
  if(!shoot)pool(g,0,0,kind==='guide'?5:3.9,kind==='guide'?5:3.9,color,.28,.047-p.y)
  g.visible=false
  const obj={kind,id,g,p,art,halo,seal:shoot}
  if(shoot)shots.push(obj)
  return obj
 }
 const stages=path.stages.map(([label,map,kind,points])=>({
  label,map,kind,points:points.map(([x,z])=>new V(x,1.24,z)),
  sites:(kind==='guide'?points.slice(0,1):points).map((p,i)=>site(kind,p,i))
 }))
 const bonus=site('bonus',path.cache,0)
 let stage,mask,progress,found,started,reinforce,active
 const guest=!!huntlink?.replica
 const echo=sixKnocks({scene,building,hero,ally,guest,horde,hunters,state,sound,burst,say,collectSeal,refill})
 const trial=witchlight({scene,building,hero,ally,guest,horde,hunters,stats,state,sound,burst,say,collectSeal,refill})
 const eye=new V()
 const near=(p,r)=>[hero,ally?.()].some(h=>h&&!h.down&&flat(h,p)<r&&hunters.visible(eye.copy(h),p))
 const quest={title:path.title,locked:true,markers:[]}
 const count=()=>stages[stage].sites.filter(o=>mask&(1<<o.id)).length
 function reset(contract){
  mission.reset(contract)
  trial.reset(contract);echo.reset(contract)
  active=!!contract.journey
  stage=mask=progress=reinforce=0;found=started=false
  state.journey=active?quest:null
  draw(0)
 }
 function draw(t){
  scene.userData.choirBell?.(active&&stage===2,t)
  quest.locked=active&&stage<stages.length
  bonus.g.visible=active&&!found
  bonus.art.rotation.y=t*1.65
  quest.markers.length=0
  for(const [index,s] of stages.entries())for(const o of s.sites){
   const {g,p,art,kind,id}=o
   g.visible=active&&index===stage&&!(mask&(1<<id))
   if(!g.visible)continue
   if(kind==='lens'){
    const a=progress*.61+id*PI*2/3
    p.set(70+3.2*Math.cos(a),2.41+.66*Math.sin(2*a),-1+3.2*Math.sin(a))
   }else if(kind==='guide'){
    const k=Math.min(Math.floor(progress),s.points.length-2)
    p.lerpVectors(s.points[k],s.points[k+1],progress-k)
   }
   if(kind==='circle'||kind==='hunt')art.rotation.y=t*.35
   else{
    art.rotation.y=Math.atan2(hero.x-p.x,hero.z-p.z)
    art.rotation.z=kind==='pump'?progress*PI*2:kind==='book'||kind==='guide'?.12*Math.sin(t):t
   }
   o.halo.material.opacity=.58+.13*Math.sin(t*5)
   quest.markers.push({p,map:s.map})
  }
 }
 function wave(room,n){
  horde.brood(room,n+state.level,0,6+state.level)
 }
 function finish(o){
  if(!quest.locked||!o.g.visible)return
  const s=stages[stage]
  mask|=1<<o.id
  burst(o.p,2,28,2);sound(o.seal?'glass':'bell')
  if(count()===s.sites.length){
   stage++;mask=progress=reinforce=0
   if(stage===stages.length){
    sound('bless');horde.purge(o.p,5)
    say(path.title+'  ·  Ward broken',2)
   }else{
    wave(sector(o.p.x,o.p.z),4)
    say(stages[stage].label,2)
   }
  }else{
   progress=s.kind==='lens'?progress:0
   wave(sector(o.p.x,o.p.z),3)
  }
  draw(stats().time)
 }
 function shatter(o,...rest){
  if(echo.targets.includes(o))return echo.hit(o)
  if(o===trial.target)return trial.hit(...rest)
  if(!shots.includes(o))return mission.shatter(o,...rest)
  if(!guest)finish(o)
 }
 function slay(p){
  if(!guest&&quest.locked&&stages[stage]?.kind==='hunt'&&sector(p.x,p.z)===7)progress++
 }
 function advance(dt){
  if(!found&&near(bonus.p,1.65)){
   found=true;collectSeal();burst(bonus.p,2,28,2)
  }
  if(!quest.locked)return
  const s=stages[stage],first=s.sites[0]
  if(s.kind==='guide'){
   if(near(first.p,3.65)){
    const k=Math.floor(progress)
    progress+=dt*2.5/flat(s.points[k],s.points[k+1])
    if(progress>=s.points.length-1)finish(first)
   }
  }else if(s.kind==='hunt'){
   if(progress>=10+state.level*3)finish(first)
   else if((reinforce-=dt)<=0&&[hero,ally?.()].some(h=>h&&!h.down&&sector(h.x,h.z)===7)){
    wave(7,5);reinforce=9
   }
  }else if(s.kind==='lens')progress+=dt
  else if(s.kind!=='fire'){
   const o=s.sites.find(a=>a.g.visible&&near(a.p,1.93))
   if(!o){progress=0;return}
   started=true
   if(s.kind==='pump'){
    if(quest.pump!==o.id)progress=0
    quest.pump=o.id
    progress=Math.min(1,progress+dt/4)
    if(progress<1)return
   }
   finish(o)
  }
 }
 function tick(dt,time){
  if(active){
   if(!guest)advance(dt)
   draw(time)
  }
  mission.tick(dt,time)
  trial.tick(dt,time);echo.tick(dt,time)
 }
 function goal(){
  const challenge=trial.goal()||echo.goal()
  if(challenge)return challenge
  if(!quest.locked||state.awakened||state.escape||
    (!started&&![6,7].includes(sector(hero.x,hero.z))&&state.count<state.required.length))return mission.goal()
  const s=stages[stage],{p}=quest.markers.reduce((a,b)=>flat(hero,a.p)<flat(hero,b.p)?a:b)
  let text=s.label
  if(s.kind==='hunt')text+='  '+progress+'/'+(10+state.level*3)
  else if(s.kind==='pump'&&progress)text+='  '+Math.floor(progress*100)+'%'
  else if(s.sites.length>1)text+='  '+count()+'/'+s.sites.length
  else if(s.kind==='guide'&&flat(hero,p)>=3.65)text='Return to the spirit'
  return [text,p]
 }
 return {...mission,reset,tick,goal,shatter,slay,trial,echo,targets:[...mission.targets,...shots],
  journeySnapshot:()=>active?[stage,mask,Math.round(progress*1000)/1000,+found,+started]:undefined,
  mirrorJourney(row){
   if(!active||!row)return
   const next=stages[row[0]]
   // The host advances as soon as every site is checked. An all-done
   // mask for a live stage would leave the guest without a waypoint.
   const complete=next?(1<<next.sites.length)-1:1
   if(row[0]>stages.length||row[1]>=complete)return
   if(next?.kind==='guide'&&row[2]>next.points.length-1)return
   ;[stage,mask,progress,found,started]=row
   draw(stats().time)
  }}
}
