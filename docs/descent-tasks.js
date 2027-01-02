import {instruments} from './descent-instruments.js'
import * as T from './three.js'
import {PI,group,mesh,cyl,box,lit,glow,hardware,compact} from './scene.js'
import {rooms,sector,floorY,bell,sluice,chalice,lantern,sigils} from './descent.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const route=[[-5.1,1],[-2,1.8],[1.9,1.8],[1.9,-1.6],[4.55,-1.18]]
// Clear of the forge, choir stalls, rifle positions and archive shelves.
const circuit=[[-2.4,-4.7],[2.6,.1],[1.8,5]]
const violet=0xbc79ff,blue=0x68edff,amber=0xffac34
export function rites({scene,horde,sound,burst,say,hero,restore,bless},s,targets,team){
 const brass=hardware(0xc99b53),iron=hardware(0x3e3947),fire=lit(0xff4b13)
 const ring=(g,m,r,w=.035,y=0)=>mesh(g,new T.TorusGeometry(r,w,6,40),m,0,y,0)
 const puzzles=rooms.map(r=>r.suns||r.notes?instruments({scene,hero,burst,sound,say},s,r,targets):null)
 const sequences=rooms.map(r=>{
  const steps=[]
  const plates=r.gallery?[[r.gallery,-1.13],[0,-3.85],[r.gallery,1.13]]:circuit
  function stage(kind,label,[u,v],height=0,seconds=0,shoot=false){
   const x=r.x+u,z=r.z+v,y=floorY(x,z)+(height||.055)
   const g=group(scene,x,y,z),art=group(g)
   const color=kind==='rune'||kind==='lamp'?violet:shoot||kind==='drain'?amber:blue
   const light=lit(color)
   const t={r,g,art,kind,label,seconds,seal:shoot,index:steps.length,y}
   if(shoot)targets.push(t)
   steps.push(t)
   if(!height){
    const size=r.gallery&&(kind==='plate'||kind==='drain')?.64:1
    art.scale.setScalar(size)
    for(const radius of [1.12,1.29])ring(art,light,radius,.022).rotation.x=PI/2
    for(let i=0;i<12;i++){
     const a=i*PI/6
     box(art,brass,1.2*Math.sin(a),0,1.2*Math.cos(a),.073,.03,.27).rotation.y=a
    }
    if(kind==='drain'||kind==='plate'){
     cyl(art,iron,0,-.03,0,.81,.84,.075,16)
     for(let j=-3;j<=3;j++)box(art,brass,.19*j,.018,0,.073,.035,2*Math.sqrt(.56-(j*.19)**2))
    }else if(kind==='rune'){
     for(let j=0;j<3;j++)box(art,light,0,.015,0,.04,.026,1.6).rotation.y=j*PI/3
     ring(art,brass,.63).rotation.x=PI/2
    }
   }else if(kind==='guide'){
    mesh(art,new T.IcosahedronGeometry(.16,2),light)
    for(let i=0;i<9;i++)mesh(art,new T.OctahedronGeometry(.09-i*.008),light,.15*Math.cos(i*2.4),-.17-i*.105,.15*Math.sin(i*2.4))
    for(const side of [-1,1])ring(art,light,.37,.012).rotation.y=side*.7
   }else if(kind==='pump'){
    ring(art,brass,.55,.064)
    for(let j=0;j<4;j++)box(art,light,0,0,0,.056,1.23,.058).rotation.z=PI*j/4
    cyl(art,iron,0,0,0,.15,.16,.3).rotation.x=PI/2
    const pipe=group(g,0,0,u<0?-.22:.22)
    cyl(pipe,iron,0,-.7,0,.14,.14,1.66)
    for(const h of [-1.25,-.88,0])cyl(pipe,brass,0,h,0,.19,.19,.09)
   }else if(kind==='book'){
    for(const side of [-1,1]){
     const page=group(art,side*.22,0,0);page.rotation.z=side*.35
     box(page,iron,0,0,0,.48,.082,.62)
     box(page,light,0,.05,0,.44,.028,.58)
     for(let j=-2;j<=2;j++)box(page,brass,0,.073,j*.094,.33,.012,.026)
    }
    art.rotation.x=.97
   }else if(kind==='casket'){
    box(art,iron,0,0,0,.88,.44,.5)
    for(const h of [-.23,.23])box(art,brass,0,h,0,.94,.05,.55)
    for(const a of [-.32,.32])box(art,brass,a,0,0,.06,.5,.56)
    for(const a of [-.26,.26]){
     box(art,light,0,0,a,.046,.36,.03)
     box(art,light,0,.058,a,.25,.044,.03)
    }
   }else if(kind==='bell'){
    cyl(art,brass,0,.1,0,.23,.43,.68,16)
    cyl(art,brass,0,-.29,0,.44,.59,.17,16)
    ring(art,light,.57,.045,-.37).rotation.x=PI/2
    cyl(art,light,0,-.41,0,.087,.1,.31)
    cyl(art,iron,0,2.5,0,.043,.043,4.2)
   }else if(kind==='heart'){
    for(const sign of [-1,1])mesh(art,new T.IcosahedronGeometry(.23,1),fire,sign*.14,.04,0).scale.y=1.38
    mesh(art,new T.ConeGeometry(.32,.52,8),fire,0,-.23,0).rotation.x=PI
    ring(art,brass,.56,.062)
   }else if(kind==='pyre'){
    cyl(art,iron,0,-1.16,0,.14,.34,1.65,8)
    cyl(art,brass,0,-.42,0,.54,.18,.38,10)
    for(let i=-2;i<=2;i++)mesh(art,new T.OctahedronGeometry(.18),i%2?fire:light,i*.14,.07,0).scale.y=3-Math.abs(i)*.7
   }else{
    for(let j=0;j<3;j++)ring(art,brass,.43).rotation.y=j*PI/3
    mesh(art,new T.OctahedronGeometry(.26,1),light).scale.y=1.34
    if(kind==='lamp')cyl(art,iron,0,2.55,0,.042,.042,4.3)
   }
   compact(art)
   glow(g,0,height?0:.18,0,color,height?2.5:1.8,height?2.5:1.8,.67)
   g.visible=false
   return t
  }
  const shot=(kind,label,site,h)=>stage(kind,label,site,h,0,true)
  switch(r.task){
   case 'tower':
    for(const p of [[-4,-3.17],[4,3.17],[0,-5.75]])shot('seal','Strike or shoot the tower seal',p,2.84)
    break
   case 'relic':
    stage('book','Recover the lost relic',[5.86,5.61],1.3)
    stage('rest','Return the relic to its shrine',[-5.86,-5.61],0,1.75)
    break
   case 'font':
    stage('rune','Consecrate the font',[0,-4],0,4)
    break
   case 'forge':
    shot('seal','Strike or shoot the foundry seal',[0,2],2.3)
    break
   case 'heart':
    shot('heart','Strike or shoot the altar heart',[0,-4.4],2.3)
    break
   case 'cache':
    stage('casket','Recover the archivist’s cache',[r.gallery,0],1.2)
    break
   case 'spirit':
    stage('guide','Walk beside the mourner',route[0],1.55,10)
    stage('rest','Lay the mourner to rest',route.at(-1),0,2)
    break
   case 'pumps':
    for(const a of [-1,1])stage('pump','Stay by the pump to turn it',[a*4.1,a*1.5],1.25,2.6)
    break
   case 'burial':
    stage('casket','Collect the canoness’s casket',[-5.86,-5.61],1.23)
    stage('rest','Return her to the blue tomb',[5.86,5.61],0,2)
    break
   case 'pyres':
    for(const p of [[-4,-1],[4,1],[0,-4.8]])shot('pyre','Strike or shoot the funeral pyre',p,1.95)
    break
   case 'bells':
    for(const [u,v] of [[-3,-4],[3,4],[-3,4],[3,-4],[0,0]]){
     const high=r.gallery*u>0
     shot('bell','Strike or shoot the lit bell',high?[r.gallery,v*.36]:[u,v],high?2.36:3.16)
    }
    break
   case 'witchlight':
    for(const p of [[-2.86,0],[2.86,0],[0,4.3]]){
     stage('rune','Charge the violet circle',p,0,1.65)
     shot('lamp','Strike or shoot the witchlight',[0,-4],3.1)
    }
    break
   case 'orrery':
    for(const p of [[-4.54,-5.18],[4.54,5.18]])stage('book','Recover the star charts',p,1.35)
    stage('orrery','Set the charts under the orrery',[0,0],0,1)
    for(let i=0;i<3;i++)shot('lens','Strike or shoot the moving lens',[0,0],2.95)
    break
   case 'drains':
    for(const p of plates)stage('drain','Run to the brass drain',p)
    break
   case 'rescue':{
    const cage=group(scene,r.x,r.y+4.38,r.z+4.95)
    for(let j=0;j<12;j++)cyl(cage,iron,.73*Math.sin(j*PI/6),0,.73*Math.cos(j*PI/6),.042,.042,2)
    for(const y of [-1,-.74,.74,1])ring(cage,brass,.74,.059,y).rotation.x=PI/2
    cyl(cage,iron,0,1.36,0,.07,.82,.68)
    cyl(cage,brass,0,2.57,0,.04,.04,2.18)
    compact(cage)
    for(const p of plates)stage('plate','Keep the plate clear',p,0,2.3)
    stage('guide','Free the captive spirit',[0,4.95],1.5).cage=cage
    break
   }
  }
  return steps
 })
 const eventFor=(r,bit)=>targets.find(t=>t.r===r&&(t.bit&bit)&&t.g.visible)
 function eventGoal(r){
  let t,label
  if(r.task==='bells'){t=eventFor(r,bell);label='Strike or shoot the first bell  ·  1/6'}
  if(r.task==='pumps'){t=eventFor(r,sluice);label='Strike or shoot the blue sluice wheel'}
  if(r.task==='tithe'){t=eventFor(r,chalice);label='Strike or shoot the blood cup'}
  if(r.task==='sigils'){t=eventFor(r,sigils);label='Break the amber seals'}
  if(r.task==='vigil'){
   t=eventFor(r,lantern);label='Strike or shoot the blue lantern'
   if(!t&&s.vigil<7)return ['Defend the circle  ·  '+Math.ceil(7-s.vigil)+'s',r]
  }
  if(t)return [label,t.g.position]
 }
 function current(r){
  if(!(s.visited>>r.i&1)||r.task==='bells'&&!(s.events&bell))return
  return sequences[r.i][Math.floor(s.stages[r.i])]
 }
 // A hunter or thrall below the gallery cannot hold the plate above.
 const sameLevel=(p,t)=>Math.abs(floorY(p.x,p.z)-floorY(t.g.position.x,t.g.position.z))<.84
 function blocked(t){
  return t.kind==='plate'&&horde.crowd.some(e=>e.live&&distance(e.g.position,t.g.position)<1.55&&sameLevel(e.g.position,t))
 }
 function goal(r){
  if(puzzles[r.i])return puzzles[r.i].goal()
  const t=current(r)
  if(!t)return eventGoal(r)
  const n=t.index,steps=sequences[r.i].length,offset=r.task==='bells'?1:0
  let label=blocked(t)?'Drive thralls off the plate':t.label
  if(steps>1)label+='  ·  '+(n+1+offset)+'/'+(steps+offset)
  if(t.seconds)label+='  ·  '+Math.floor((s.stages[r.i]-n)*100)+'%'
  if(t.kind==='drain'&&n)label+='  ·  '+Math.ceil(s.clock)+'s'
  return [label,t.g.position]
 }
 function draw(t,f,time){
  const {g,art,kind,r}=t
  if(kind==='pump')art.rotation.z=-f*PI*4
  if(kind==='guide'&&t.seconds){
   const a=f*(route.length-1),j=Math.floor(a),p=route[j],q=route[j+1]
   const x=r.x+p[0]+(q[0]-p[0])*(a-j),z=r.z+p[1]+(q[1]-p[1])*(a-j)
   g.position.set(x,floorY(x,z)+1.55+.09*Math.sin(time*3),z)
   art.rotation.y=time
  }
  if(kind==='lens'){
   const a=s.orbit+2*t.index
   g.position.set(r.x+Math.sin(a)*2.35,t.y+.5*Math.sin(a*2),r.z+Math.cos(a)*2.35)
   art.rotation.y=a
  }
  if(kind==='book'||kind==='casket')art.rotation.y=time*.88
 }
 function sync(time=0){
  for(const r of rooms){
   if(puzzles[r.i]){puzzles[r.i].sync();continue}
   const active=current(r)
   for(const t of sequences[r.i]){
    if(t.cage)t.cage.position.y=r.y+4.38+Math.min(3,s.stages[r.i])*.56
    if(t.g.visible&&t!==active&&s.stages[r.i]>t.index){
     burst(t.g.position,2,14,1.6)
     sound(t.kind==='bell'?'bell':t.seal?'glass':'bless',t.g.position)
    }
    t.g.visible=t===active
    if(t.g.visible)draw(t,s.stages[r.i]-t.index,time)
   }
  }
 }
 function advance(t){
  if(t.kind==='drain'&&!t.index)s.clock=12
  if(t.kind==='plate'&&t.index<2)horde.brood(t.r.i,3,5,8)
  if(t.r.task==='cache')restore(true)
  if(t.r.task==='font')bless(15,20)
  if(t.r.task==='forge'||t.r.task==='heart')horde.purge(t.g.position,5)
  s.stages[t.r.i]=t.index+1
 }
 function tick(dt,time){
  for(const r of rooms){
   if(puzzles[r.i]){puzzles[r.i].tick(dt);continue}
   const t=current(r)
   if(!t)continue
   if(t.kind==='lens')s.orbit=(s.orbit+dt*.83)%(PI*2)
   if(t.seal)continue
   if(t.kind==='drain'&&t.index&&(s.clock=Math.max(0,s.clock-dt))===0){
    s.stages[r.i]=0
    if(sector(hero.x,hero.z)===r.i)say('Time ran out  ·  Return to the first drain',2)
    continue
   }
   const range=t.kind==='guide'&&t.seconds?2.75:t.kind==='pump'?1.65:1.29
   if(blocked(t)||!team().some(p=>!p.down&&distance(p,t.g.position)<range&&sameLevel(p,t))){
    if(r.task==='font')s.stages[r.i]=Math.max(0,s.stages[r.i]-dt*.32)
    continue
   }
   if(!t.seconds||(s.stages[r.i]+=dt/t.seconds)>=t.index+1)advance(t)
  }
  sync(time)
 }
 function hit(t){
  if(t.kind==='instrument')return puzzles[t.r.i].hit(t)
  if(t.seal&&t.g.visible&&current(t.r)===t){advance(t);sync()}
 }
 function complete(r){
  if(puzzles[r.i])return puzzles[r.i].complete()
  if(s.stages[r.i]<sequences[r.i].length)return false
  if(r.task==='pumps')return !!(s.events&sluice)
  if(r.task==='vigil')return s.vigil>=7
  if(r.task==='tithe')return !!(s.events&chalice)
  if(r.task==='sigils')return (s.events&sigils)===sigils
  return true
 }
 return {sync,goal,tick,hit,complete,hint:r=>puzzles[r.i]?.hint()}
}
