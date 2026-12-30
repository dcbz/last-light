import {choirBoss,scaling} from './endgame-boss.js'
import {mouths} from './endgame-arena.js'
import {huntStage} from './contracts.js'
import {V,box,group,std} from './scene.js'
import {handheld} from './touch.js'
import {denLight} from './den-light.js'
import {denMother} from './den-mother.js'
import {rites,altarRadius,blastRadius} from './den-rites.js'

const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function capstone({scene,hero,enemies,sound,say,burst,damage,horde,ally,open,reshape,stats,huntlink,pushLabel,hdr}){
 const state={building:'choir',required:[],phase:1,escape:false,level:0,count:0,guards:0,hold:0,
  font:false,bell:false,chant:0,castProgress:0,progress:0,awakened:false,warning:'',exitName:'Narthex doors'}
 const mother=denMother(handheld),art=rites(scene),{targets}=art
 mother.root.scale.setScalar(1.46)
 if(hdr)denLight(mother.root)
 scene.add(mother.root);scene.userData.denMother=mother.root
 state.anchors=targets.map(t=>t.g.position)
 const gate=new V(),heart=new V(),points=[]
 const heartBone=mother.targets.find(t=>t.zone==='head').bone
 const rubble=group(scene),stone=std(0x6c737c,.28,.92)
 const standing=[],fallen=[],piers=[]
 scene.traverse(o=>{if(o.userData.pier!==undefined)piers.push(o)})
 const replica=()=>huntlink?.replica
 let machine,s,boss
 function collapse(z){
  const gone=reshape(c=>c.kind==='pier'&&c.z===z)
  const debris=[]
  for(const c of gone){
   for(const o of piers)if(o.userData.pier===c.pier)o.visible=false
   const r={kind:'rubble',x:c.x-Math.sign(c.x)*.6,z,w:.85,d:.85,h:1.05}
   debris.push(r)
   box(rubble,stone,r.x,.5,z,1.7,1.05,1.7).rotation.y=c.pier%6*.1
   const p=new V(c.x,1,z)
   burst(p,4,32,3)
   if(!replica())for(const e of horde.crowd)if(e.live&&range(e.g.position,p)<2.1)horde.drop(e,'crush',e.chest)
  }
  standing.push(...gone);fallen.push(...debris)
  if(debris.length)reshape(null,debris)
  sound('thud')
 }
 // Light one approach first, then threaten a second flank as each
 // ward falls. Lock the warning in place so hunters can vacate or trap it.
 let lanes=[],lastLane=-1
 function forecast(){
  const other=ally(),posts=other?.hp>0?[hero,other]:[hero]
  const selected=[]
  for(let i=0;i<Math.max(s.phase,posts.length);i++){
   const p=posts[i%posts.length]
   let best=Infinity,index=-1
   for(const [j,[x,z]] of mouths.entries()){
    if(selected.includes(j)||posts.some(a=>Math.hypot(a.x-x,a.z-z)<6))continue
    const score=Math.hypot(p.x-x,p.z-z)+(lastLane===j?9:0)
    if(score<best){best=score;index=j}
   }
   if(index>=0)selected.push(index)
  }
  lanes=selected
  lastLane=lanes[0]
  sound('broodCall')
 }
 function summon(n){
  const partner=ally(),posts=partner?.hp>0?[hero,partner]:[hero]
  if(!lanes.length)forecast()
  for(let i=0;i<n;i++){
   for(let j=0;j<lanes.length*9;j++){
    const [a,b]=mouths[lanes[(i+Math.floor(j/9))%lanes.length]]
    const x=a+(j%3-1)*.95,z=b+(Math.floor(j%9/3)-1)*.77
    if(!open(x,z,.32)||posts.some(p=>range(p,{x,z})<4)||horde.crowd.some(e=>e.live&&range(e.g.position,{x,z})<.67))continue
    const thrall=horde.spawn(x,z)
    if(thrall)thrall.surge=10
    break
   }
  }
  lanes=[]
 }
 function sync(dt){
  if(state.phase<s.phase||s.dead)lanes=[]
  const mask=lanes.reduce((m,i)=>m|1<<i,0)
  scene.userData.broodWarning?.(mask,1-s.waveIn/1.6)
  if(state.phase<s.phase){
   for(let phase=state.phase+1;phase<=s.phase;phase++)collapse(phase===2?-6:6)
   say(s.phase===2?'II  ·  Lure her strikes into the gold circles':'III  ·  Face her and push when the beam turns blue',3)
  }
  if(boss.ward&&!s.ward&&!s.dead){
   burst(heart,2,38,2.5);sound('wardBreak');say('Ward broken  ·  Shoot her heart',2)
  }
  boss.hp=s.hp;boss.ward=s.ward;boss.wet=Math.max(0,(boss.wet||0)-dt)
  state.phase=s.phase;state.progress=1-s.hp/s.max
  state.chant=s.chant;state.castProgress=s.chant?1-s.chant/s.duration:0
  const ready=!!(s.beam&&s.chant&&s.chant<=.65)
  if(ready&&!state.parry)sound('bell')
  state.parry=ready
  state.mask=s.mask
  state.warning=s.beam?(s.chant<=.65?pushLabel()+' now!':'Face her  ·  Prepare to push'):'Blood strike  ·  Dodge!'
  if(s.dead&&!state.escape){
   state.escape=true;boss.state='down';boss.death=1.06
   stats().bossSlain=true
   if(!replica())stats().kills++
   burst(heart,3,80,4);sound('death',boss);sound('bless')
   say('The Ninth Choir falls  ·  Extract for Red loot',3)
  }
  if(s.dead){
   boss.death=Math.max(0,boss.death-dt)
   mother.root.visible=boss.death>0
  }
  const p=boss.g.position
  if(!s.dead)p.z+=([-12,-6,0][s.phase-1]-p.z)*(1-Math.exp(-dt*1.25))
  mother.root.position.z=p.z
  if(!replica()&&!s.dead){
   const yaw=Math.atan2(hero.x-p.x,hero.z-p.z)
   const gap=yaw-mother.root.rotation.y
   mother.root.rotation.y+=Math.atan2(Math.sin(gap),Math.cos(gap))*(1-Math.exp(-dt*5))
  }
  mother.tick(dt,boss,state)
  heartBone.getWorldPosition(heart)
  art.tick(dt,s,heart,points)
 }
 function smash(t,phase){
  if(!machine.breakSeal(t.i,phase))return
  sound('bell');burst(t.g.position,2,25,2)
  if(s.ward)say(phase===1?'Reliquary shattered':'Altar shattered',1)
  sync(0)
 }
 function impact(){
  const partner=ally()
  art.flash();sound('thunderclap')
  for(const p of points){
   burst(p,1,25,3)
   if(s.phase===2)for(const t of targets)if(range(t.g.position,p)<=altarRadius)smash(t,2)
  }
  // Overlapping circles hurt a hunter once. A reflected gaze protects both seats.
  const caught=p=>s.beam||points.some(q=>range(q,p)<=blastRadius)
  const hit=s.beam?29:18+s.phase*3
  if(caught(hero))damage(boss,hit)
  if(partner?.hp>0&&caught(partner))huntlink.hit(hit)
 }
 return {
  state,targets,mother,
  reset(contract){
   const hunt=huntStage('choir',contract.level)
   Object.assign(state,{level:contract.level,lord:contract.lord,escape:false,phase:1,awakened:true})
   gate.set(hunt.exit[0],1.3,hunt.exit[1])
   boss=enemies[7]
   for(const e of enemies){e.g.visible=false;e.hp=0}
   horde.ambient=false
   boss.maxHp=Math.round(scaling(contract.seats).hp*(contract.level===2?1.15:1))
   machine=choirBoss({seats:contract.seats,max:boss.maxHp});s=machine.state
   boss.g.position.set(hunt.boss[0],1.25,hunt.boss[1])
   boss.ward=true;boss.sealed=false
   mother.root.rotation.y=Math.atan2(hero.x-boss.g.position.x,hero.z-boss.g.position.z)
   mother.root.visible=true;mother.root.position.copy(boss.g.position).setY(0)
   if(fallen.length)reshape(c=>fallen.includes(c),standing.splice(0))
   fallen.length=0
   for(const o of piers)o.visible=true
   lanes=[];lastLane=-1
   rubble.clear();points.length=0;art.reset();sync(0)
  },
  tick(dt){
   if(!replica())for(const x of machine.update(dt)){
    if(x.e==='summon')summon(horde.packSize(x.n))
    if(x.e==='mark'){
     points.length=0
     const partner=ally()
     points.push(hero.clone())
     if(partner?.hp>0)points.push(new V(partner.x,partner.y,partner.z))
     sound(s.beam?'stormCall':'growl',boss)
    }
    if(x.e==='impact')impact()
   }
   if(!replica()&&!s.dead&&s.waveIn<=1.6&&!lanes.length)forecast()
   if(s.beam&&s.chant&&!replica()){
    points[0]?.copy(hero)
    const p=ally()
    if(p&&points[1])points[1].set(p.x,p.y,p.z)
   }
   sync(dt)
  },
  hit(dmg){
   if(!replica()&&machine.hit(dmg))sync(0)
  },
  parry(p,yaw){
   if(replica()||!s.beam||!s.chant)return
   const angle=Math.atan2(p.x-heart.x,p.z-heart.z)
   if(Math.cos(yaw-angle)<.67)return say('Face the Den Mother',1)
   if(!machine.reflect())return say('Wait for the blue flash',.7)
   art.flash(true);sound('bless');burst(heart,2,40,3)
   say(s.returns>2?'Gaze reflected':'Gaze reflected  ·  '+s.returns+' / 2',1.5);sync(0)
  },
  shatter(t,p=hero){
   if(replica()||s.phase!==1)return
   if(range(p,t.g.position)>6)return say('Move within 6 m of the reliquary',1.5)
   smash(t,1)
  },
  snapshot:()=>[s.phase,s.ward,s.mask,s.returns,s.chant,s.duration,s.beam,s.cast,points.map(p=>[p.x,p.z]),mother.root.rotation.y,s.waveIn,lanes.slice()],
  mirror(row){
   const [phase,ward,mask,returns,chant,duration,beam,cast,marks,yaw,waveIn,warning]=row
   if(Number.isFinite(waveIn)&&Array.isArray(warning)){
    s.waveIn=waveIn
    if(!lanes.length&&warning.length)sound('broodCall')
    lanes=warning.slice(0,3).filter(i=>Number.isInteger(i)&&i>=0&&i<mouths.length)
   }
   mother.root.rotation.y=yaw
   if(cast!==s.cast)sound(beam?'stormCall':'growl',boss)
   if(!chant&&s.chant)art.flash(returns>s.returns)
   Object.assign(s,{phase,ward,mask,returns,chant,duration,beam,cast,hp:boss.hp,max:boss.maxHp,dead:!boss.hp})
   points.length=0
   for(const [x,z] of marks)points.push(new V(x,1.5,z))
   sync(0)
  },
  atExit:()=>state.escape&&range(hero,gate)<(state.level?1.9:2.45),
  goal(){
   if(state.escape)return ['Reach the '+state.exitName,gate]
   if(!s.ward)return ['Shoot her heart',heart]
   if(s.phase===3)return ['Reflect her gaze  ·  '+s.returns+' / 2',heart]
   let count=0,p
   for(const t of targets){
    if(s.mask&(1<<t.i))count++
    else if(!p||range(hero,t.g.position)<range(hero,p))p=t.g.position
   }
   const text=s.phase===1?'Shoot crystals ≤ 6 m':range(hero,p)<=altarRadius?'Hold until marked':'Bait strike into gold'
   return [text+'  ·  '+count+' / 3',p]
  },
  nearCord:()=>false,nearFont:()=>false,nearTomb:()=>false,
  splash(){},fight:{soak:()=>false}
 }
}
