import {duel} from './duel.js'
import * as T from './three.js'
import {V,PI,mesh,cyl,line,box,oval,group,lit,std,glow,pool,compact,tex} from './scene.js'
import {rites,lords} from './contracts.js'
import {sector,relic,annex} from './layout.js'

const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const bell=new V(0,5.58,-4.95),font=new V(16.7,1.34,-2.4),gate=new V(0,1.3,14.42)
const crypt=new V(12.3,1.25,-21.8)
const cache=new V(relic[0],1.63,relic[1])
export function ritual({scene,hero,enemies,sound,say,burst,fx,damage,restore,hunters,horde}){
 const state={},brass=std(0xb6773e,.54,.44),iron=std(0x30252a,.63,.38)
 brass.normalMap=tex('leather-n.webp',false)
 const assembly=group(scene,0,6.65,bell.z),bowl=group(assembly),runes=lit(0xffc36a)
 const profile=[[.1,0],[.31,-.11],[.51,-.18],[.55,-.24],[.52,-.3],[.58,-.89],[.68,-1.21],[.86,-1.46],[.89,-1.57],[.77,-1.6],[.53,-1.3],[.41,-.47],[.12,-.25]]
 brass.side=T.DoubleSide
 mesh(bowl,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),48),brass)
 for(const [r,y] of [[.525,-.32],[.556,-.62],[.612,-.99],[.676,-1.19],[.877,-1.49]]){
  mesh(bowl,new T.TorusGeometry(r,.022,6,44),y===-1.49?runes:iron,0,y,0).rotation.x=PI/2
 }
 for(let i=0;i<12;i++){
  const a=i*PI/6,x=Math.sin(a)*.59,z=Math.cos(a)*.59
  box(bowl,runes,x,-.806,z,.034,.26,.035).rotation.y=a
  box(bowl,runes,x,-.752,z,.173,.033,.035).rotation.y=a
 }
 cyl(bowl,iron,0,-.95,0,.05,.05,1.64)
 oval(bowl,brass,0,-1.72,0,.139,.182,.139)
 compact(bowl)
 const support=group(scene)
 for(const s of [-1,1])line(support,iron,[0,6.65,bell.z],[s*2.3,12,bell.z],.048)
 line(support,iron,[.64,6.49,bell.z],[.64,1.1,-3.95],.025)
 cyl(support,brass,.64,1.15,-3.95,.074,.074,.45)
 compact(support)
 const halo=glow(scene,0,5.35,-4.94,0xff9427,4,4,.5)
 const surface=lit(0x970d10),light=glow(scene,font.x,1.65,font.z,0xff2408,5,3,.6)
 cyl(scene,surface,font.x,1.297,font.z,1.53,1.53,.017,36)
 const court=pool(scene,font.x,font.z,9,9,0xff3422,.81,.032)
 // A one-use supply chest on the centre sarcophagus. The cross and
 // vials disappear when collected, leaving the tomb in place for cover.
 const chest=group(scene,cache.x,1.36,cache.z),glass=lit(0x8adaff)
 box(chest,iron,0,.172,0,.95,.344,.57)
 for(const s of [-1,1]){
  box(chest,brass,.383*s,.178,0,.07,.36,.59)
  box(chest,runes,0,.16,.293*s,.055,.245,.018)
  box(chest,runes,0,.2,.293*s,.174,.045,.018)
  box(chest,brass,0,.28,.292*s,.95,.022,.017)
 }
 for(let i=-1;i<=1;i++){
  cyl(chest,glass,i*.176,.46,0,.065,.063,.236,8)
  cyl(chest,brass,i*.176,.59,0,.045,.046,.058,8)
 }
 compact(chest)
 const gleam=glow(chest,0,.45,0,0x87dfff,.88,.54,.2)
 const escape=group(scene,0,0,14.5)
 for(let s of [-1,1]){
  box(escape,runes,s*2.84,2,0,.046,4,.06)
  glow(escape,s*2.84,2,.01,0xffac47,1,6,.88)
 }
 pool(escape,0,-1.3,7,5,0xffbe63,.88)
 const ash=group(scene),sparks=lit(0xffbf63)
 for(let i=0;i<98;i++){
  const a=i*2.4,r=1+2*Math.sin(i*.37)**2
  oval(ash,sparks,r*Math.sin(a),i%18*.17,r*Math.cos(a),.012,.032,.013)
 }
 compact(ash)
 const wave=mesh(scene,new T.RingGeometry(.94,1,64),new T.MeshBasicMaterial({color:0xffd380,transparent:true,depthWrite:false}),0,.08,bell.z)
 wave.rotation.x=-PI/2
 const boss=()=>enemies[7]
 // Shootable reliquaries exist only on their assigned runs.
 const targets=[]
 for(const [id,x,y,z] of [['heart',0,2.58,-12.23],['tower',33.5,7.53,8.15],['tower',37.75,8.14,11.5],['tower',33.5,7.53,14.85]]){
  const g=group(scene,x,y,z),red=std(0xa31318,.31,.23)
  red.emissive.setHex(0xb50d00)
  if(id==='tower')for(const side of [-1,1]){
   const a=[side*.36,.41,0],b=[side*(z===11.5?1.33:1.65),9.15-y,z===11.5?-.75:-.65]
   line(g,iron,a,b,.024)
   for(let k=1;k<12;k++){
    const u=k/12
    oval(g,brass,a[0]*(1-u)+b[0]*u,a[1]*(1-u)+b[1]*u,b[2]*u,.042,.067,.042)
   }
  }
  g.rotation.y=z===11.5?-PI/2:z===14.85?PI:0
  const gem=mesh(g,new T.OctahedronGeometry(.36),red)
  gem.scale.set(.82,1.23,.82);gem.rotation.y=.46
  for(const r of [.49,.55])mesh(g,new T.TorusGeometry(r,.027,6,36),brass)
  for(let i=0;i<8;i++){
   const a=i*PI/4
   box(g,runes,.57*Math.sin(a),.57*Math.cos(a),0,.04,.22,.05).rotation.z=-a
  }
  compact(g)
  const halo=glow(g,0,0,.12,0xff230f,2.7,2.7,.54)
  targets.push({id,g,halo,seal:true})
 }
 const tomb=new V(11,-2.75,-32),ward=group(scene,11,-4.46,-32)
 for(const r of [3.2,3.35])mesh(ward,new T.RingGeometry(r-.047,r,64),glass).rotation.x=-PI/2
 for(let i=0;i<32;i++){
  const a=i*PI/16
  box(ward,glass,3.25*Math.sin(a),0,3.25*Math.cos(a),.032,.019,i%4?.23:.6).rotation.y=a
 }
 compact(ward)
 const fight=duel({scene,hero,horde,hunters,sound,say,damage,burst,fx},state,boss)
 const ground={heart:targets[0].g.position,tower:targets[1].g.position,vault:tomb,supplied:cache,bell,font}
 function reset(contract){
  Object.assign(state,contract,{heart:false,tower:false,vault:false,seals:0,hold:0,ambush:false,defend:false,count:0})
  const lord=lords[state.lord]
  boss().kind=lord.name;boss().maxHp=lord.hp
  state.warning=lord.warning
  for(const t of targets)t.g.visible=state.required.includes(t.id)
  fight.clear();ward.visible=state.required.includes('vault')
  chest.visible=true
  Object.assign(state,{supplied:false,bell:false,font:false,progress:0,cool:0,awakened:false,escape:false,chant:0,next:3.8,beat:3})
  wave.visible=escape.visible=false
  assembly.rotation.x=0
  surface.color.setHex(0x970d10);light.material.color.setHex(0xff2408);court.material.color.setHex(0xff3422)
  const e=boss();e.hp=0;e.g.visible=false;e.sealed=true;e.chant=0
 }
 function shatter(t){
  if(!t.g.visible)return
  t.g.visible=false;burst(t.g.position,3,33,2.7);sound('glass')
  if(t.id==='heart'){
   state.heart=true;say('Heart destroyed  ·  The choir stirs')
   horde.spawn(-4.5,-13.8);horde.spawn(4.5,-13.8)
  }else{
   state.tower=++state.seals===3
   say(state.tower?'Tower seals shattered':state.seals+' / 3 seals shattered')
   if(state.tower)sound('bell')
  }
 }
 function ring(){
  if(state.cool>0)return
  state.bell=true;state.cool=10;horde.toll()
  sound('bell');burst(bell,0,24,2.6);say('The bell tolls  ·  The nave is stunned',2)
  for(const e of enemies)if(e.hp>0&&!e.ward&&e.state!=='down'&&sector(e.g.position.x,e.g.position.z)===0){
   if(e.state==='swarm'){const p=new V();hunters.swarmCenter(e,p);hunters.reform(e,p)}
   // The bell stuns the nave without identifying who rang it.
   e.pin=4.4;e.stun=3.3
  }
 }
 function bless(){
  if(state.font)return
  state.font=true;state.progress=1
  sound('bless');burst(font,2,45,3);restore()
  surface.color.setHex(0x78cfff);light.material.color.setHex(0x6defff);court.material.color.setHex(0x63c9ff)
  say('Font restored  ·  Health, water and ammunition',2.3)
 }
 function escaped(){
  state.escape=escape.visible=true;fight.clear()
  sound('bell');sound('escape')
  for(const e of enemies)if(e.hp>0){e.active=true;e.guard=9}
  say('Thrall horde  ·  Run for the south doors',3.1)
 }
 function wake(){
  const e=boss()
  state.awakened=true;e.sealed=false;e.g.visible=true;e.hp=e.maxHp;e.active=true;fight.wake()
  fx.smoke(crypt,3.4,0x581119,.93);burst(crypt,3,36,1.61)
  sound('cantor',e);say(e.kind+'  ·  '+state.warning,2.4)
 }
 function spawnWave(sites){
  let leader
  for(const [x,z] of sites){
   const e=horde.spawn(x,z)
   if(e&&(!leader||flat(e.g.position,hero)<flat(leader.g.position,hero)))leader=e
  }
  if(leader)sound('horde',leader)
 }
 function tick(dt,time){
  const room=sector(hero.x,hero.z)
  if(!state.supplied&&room===3){
   gleam.material.opacity=.19+.045*Math.sin(time*3.6)
   if(flat(hero,cache)<2.55){
    state.supplied=true;chest.visible=false;restore(true)
    sound('bless');burst(cache,2,15,1.6);say('Cache  ·  Supplies and one gadget charge',2.3)
   }
  }
  state.cool=Math.max(0,state.cool-dt)
  const age=10-state.cool
  assembly.rotation.x=Math.sin(age*5.6)*.76*Math.exp(-age*.51)
  wave.visible=age<1.37;wave.scale.setScalar(.4+age*12);wave.material.opacity=Math.max(0,.78-age*.57)
  halo.material.opacity=state.cool?.13:.49+.16*Math.sin(time*3)
  light.material.opacity=.51+.19*Math.sin(time*3.75)
  ash.position.copy(state.escape?gate:font).setY(state.escape?.1:1.22+.21*Math.sin(time*1.85))
  ash.rotation.y=time*.38
  sparks.color.setHex(state.escape?0xffc259:state.font?0x81eaff:0xff3a11)
  if(!state.font){
   state.progress=T.MathUtils.clamp(state.progress+dt*(flat(hero,font)<3.85?.355:-.48),0,1)
   if(state.progress>=1)bless()
  }else for(const f of enemies)if(f.id!==7&&f.hp>0&&f.g.position.y<1&&flat(f.g.position,font)<5.5)f.wet=Math.max(f.wet,1.9)
  for(const t of targets)if(t.g.visible)t.halo.material.opacity=.49+.18*Math.sin(5*time)
  if(!state.ambush&&annex(hero.x,hero.z)==='tower'&&hero.x>24){
   state.ambush=true
   spawnWave([[31.4,9],[31.4,14],[35,10],[35,13],[37,11.5]])
  }
  if(ward.visible){
   ward.rotation.y=time*.16
   const near=flat(hero,tomb)<3.35
   if(!state.defend&&near){
    state.defend=true;say('Stay inside the blue circle',1.8)
    spawnWave([[16.9,-32],[15,-35.6],[14.3,-28.2],[8,-34],[8,-30],[18.4,-32]])
   }
   state.hold=T.MathUtils.clamp(state.hold+dt*(near?.2:-.095),0,1)
   if(state.hold===1){
    state.vault=true;ward.visible=false;sound('bless');burst(tomb,2,45,3);say('Tomb consecrated')
    horde.purge(tomb,5)
   }
  }
  const count=state.required.reduce((n,key)=>n+Number(state[key]),0)
  if(count===3&&state.count<3)say('Rites complete  ·  Enter the upper crypt',2.4)
  state.count=count
  if(count===3&&!state.awakened&&room===2)wake()
  if(state.awakened&&!state.escape)fight.tick(dt,time,room)
  if((state.beat-=dt)<=0){
   const chase=state.escape||state.awakened&&room===2
   const near=horde.near||enemies.some(f=>f.hp>0&&f.active&&f.state!=='search'&&f.state!=='withdraw'&&flat(hero,f.g.position)<9)
   state.beat=chase?.68:near?1.05:1.45
   sound(chase?'pursuit':near?'pulse':'choir')
  }
 }
 function goal(){
  if(state.escape)return ['Escape south',gate]
  if(state.awakened)return ['Slay '+boss().kind,boss().g.position]
  const pending=state.required.filter(id=>!state[id])
  if(!pending.length)return ['3/3  ·  Enter the upper crypt',crypt]
  const area=annex(hero.x,hero.z),room=sector(hero.x,hero.z)
  const score=id=>flat(hero,ground[id])+(area===id?-100:rites[id].room===room?-15:0)
  const id=pending.reduce((a,b)=>score(a)<score(b)?a:b)
  const seals=id==='tower'?targets.find(t=>t.id===id&&t.g.visible):null
  const pos=seals?.g.position||ground[id]
  const label=seals&&area===id?'Shoot seals '+state.seals+'/3':rites[id].label
  return [state.count+'/3  ·  '+label,pos]
 }
 return {reset,tick,state,fight,goal,ring,escaped,bell,font,gate,targets,shatter,
  nearTomb:()=>ward.visible&&flat(hero,tomb)<3.35,
  splash(p){if(flat(p,font)<2.55&&p.y<3.5)bless()},
  nearCord:()=>flat(hero,{x:.64,z:-3.94})<1.55&&hero.z>bell.z&&!state.cool,
  nearFont:()=>!state.font&&flat(hero,font)<3.85,
  atExit:()=>state.escape&&flat(hero,gate)<2.45}
}
