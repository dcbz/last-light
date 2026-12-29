import {duel} from './duel.js'
import * as T from './three.js'
import {V,PI,mesh,cyl,line,box,group,lit,std,hardware,limestone,glow,pool,compact} from './scene.js'
import {lords,huntStage} from './contracts.js'
import {sector} from './layout.js'
import {openShaft,floorY} from './abbessberg.js'

// The Abbessberg mission: three sealed orders under a drowned nunnery.
// The sluice wheel tolls and stuns, the canoness rides home to the
// vestibule stone, and the bell-cote sigils open a light shaft over the
// cistern. The marked warden and the supply cache behave as they do in
// St. Vesper. The interface mirrors ritual.js so game.js drives either.
const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d
export function vaultRites({scene,hero,enemies,sound,say,burst,fx,damage,hunters,horde,restore,stats,ally}){
 // Dual-activator rites (co-op polish): the sluice wheel, canoness plinth
 // and home stone answer to either living hunter; solo, no ally accessor,
 // every predicate here is exactly the hero check it always was.
 const seats=()=>{const s=[hero],a=ally&&ally();return a&&!a.down?s.concat(a):s}
 const nearSeat=(p,d)=>seats().some(x=>near(x,p,d))
 let carriedBy=0 // which seat lifted the canoness; hero if the seat is lost
 let hunt=huntStage('abbessberg',0)
 const gate=new V(),arena=new V(),wheel=new V(22.9,1.68,-6)
 const plinth=new V(11.5,1.01,-21.9),home=new V(-3.4,1.5,1),chest=new V(36,.03,-16.5)
 const state={},stone=limestone(0xb2bdc6),iron=hardware(0x54484c),brass=hardware(0xe39b52),gold=lit(0xffdf80),ruby=lit(0xff3034)
 const stand=group(scene,wheel.x,0,wheel.z-.24)
 cyl(stand,iron,0,.83,0,.11,.19,1.66)
 for(const y of [.13,.28,1.18,1.58])cyl(stand,brass,0,y,0,.21,.24,.075)
 cyl(stand,iron,0,1.68,.09,.15,.15,.33).rotation.x=PI/2
 compact(stand)
 const g=group(scene,wheel.x,wheel.y,wheel.z)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  line(g,brass,[0,0,0],[.62*Math.sin(a),.62*Math.cos(a),0],.04)
 }
 cyl(g,iron,0,0,0,.15,.15,.24,12).rotation.x=PI/2
 mesh(g,new T.TorusGeometry(.62,.05,8,36),brass)
 cyl(g,brass,0,0,.13,.1,.1,.05).rotation.x=PI/2
 compact(g)
 const wheelHalo=glow(scene,wheel.x+.05,wheel.y,wheel.z-.2,0xff9427,2.2,2.2,.4)
 const casket=group(scene,plinth.x,plinth.y,plinth.z)
 box(casket,stone,0,.21,0,.96,.35,.52)
 for(const y of [.048,.356])box(casket,brass,0,y,0,1.07,.08,.61)
 for(const i of [-1,1]){
  box(casket,brass,i*.39,.224,0,.057,.42,.6)
  box(casket,iron,0,.212,i*.27,.7,.199,.024)
  box(casket,gold,0,.212,i*.292,.258,.023,.02)
  box(casket,gold,0,.212,i*.292,.027,.17,.02)
  box(casket,brass,0,.46,i*.14,1,.042,.37).rotation.x=i*.48
 }
 compact(casket)
 glow(casket,0,.3,0,0x87dfff,.9,.5,.24)
 const brand=group(scene)
 for(let i=-1;i<=1;i++){
  const x=i*.177
  line(brand,gold,[x*.65,0,0],[x*1.28,i?.18:.31,0],.04,.006,6)
  mesh(brand,new T.OctahedronGeometry(.052),ruby,x*1.28,i?.18:.31,0)
 }
 line(brand,gold,[-.134,0,0],[.134,0,0],.025)
 compact(brand);glow(brand,0,.1,0,0xff5126,1.12,.73,.42)
 const crate=group(scene,chest.x,chest.y,chest.z)
 box(crate,iron,0,.172,0,.95,.344,.57)
 for(const s of [-1,1])box(crate,brass,.383*s,.178,0,.07,.36,.59)
 box(crate,brass,0,.31,0,.99,.042,.601)
 box(crate,gold,0,.229,.303,.138,.132,.031)
 box(crate,iron,0,.385,0,.94,.117,.56)
 compact(crate)
 const crateGlow=glow(crate,0,.45,0,0x87dfff,.88,.54,.2)
 const beam=pool(scene,42,-16,2.1,2.1,0xffe6b0,0)
 // The shaft itself: a column of drowned daylight once the sigils break.
 const shaftLight=mesh(scene,new T.CylinderGeometry(.62,.95,5.6,24,1,true),
  new T.MeshBasicMaterial({color:0xfff0c4,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}),42,2.6,-16)
 // Her crown of drowned candles ring the cellar arena, lit only for the duel.
 const candles=group(scene,29,floorY(29,-22),-22),halos=[],wick=lit(0x8fffe2)
 for(let i=0;i<9;i++){
  const a=i*PI*2/9,x=2.1*Math.sin(a),z=2.1*Math.cos(a)
  cyl(candles,stone,x,.42,z,.07,.09,.84,7)
  cyl(candles,wick,x,.91,z,.006,.058,.19,6)
 }
 compact(candles)
 for(let i=0;i<9;i++){
  const a=i*PI*2/9
  halos.push(glow(candles,2.1*Math.sin(a),.91,2.1*Math.cos(a),0x8ff0e0,.85,1.15,.4))
 }
 candles.visible=false
 const targets=[39.9,44.1].map((x,i)=>{
  const s=group(scene,x,4.9,-16)
  s.rotation.y=i?-.4:.4
  const red=std(0xa31318,.31,.23);red.emissive.setHex(0xb50d00)
  const gem=mesh(s,new T.OctahedronGeometry(.36),red)
  gem.scale.set(.82,1.23,.82);gem.rotation.y=.46
  for(const r of [.49,.55])mesh(s,new T.TorusGeometry(r,.027,6,36),brass)
  compact(s)
  return {id:'shaft',g:s,halo:glow(s,0,0,.12,0xff230f,2.7,2.7,.54),seal:true}
 })
 // Inlaid brass compass beneath the nine candles, just above the water.
 const dress=group(scene,29,floorY(29,-22),-22)
 for(const r of [.69,2.1,2.83,2.99])mesh(dress,new T.TorusGeometry(r,.034,5,90),brass,0,.022,0).rotation.x=PI/2
 for(let i=0;i<9;i++){
  const ray=group(dress);ray.rotation.y=i*PI*2/9
  for(const side of [-1,1])line(ray,brass,[0,.032,2.76],[side*.35,.032,.98],.021,.021,5)
  box(ray,wick,0,.027,2.91,.125,.022,.125).rotation.y=PI/4
 }
 compact(dress)
 pool(dress,0,0,4,4,0x39ffd8,.28,.02)
 dress.visible=false
 const boss=()=>enemies[7]
 const fight=duel({scene,hero,horde,hunters,sound,say,damage,burst,fx},state,boss)
 function reset(contract){
  hunt=huntStage('abbessberg',contract.level)
  const [x,z]=hunt.exit
  gate.set(x,1.3,z);arena.set(hunt.boss[0],1.25+floorY(...hunt.boss),hunt.boss[1])
  dress.visible=hunt.room===4
  casket.position.copy(plinth);casket.rotation.y=0;carriedBy=0
  g.rotation.z=0;beam.material.opacity=0
  Object.assign(state,{level:0,seed:undefined},contract,
   {guards:0,shaft:false,seals:0,wheel:false,casket:false,casketDone:false,carrying:false,
    supplied:false,quarry:false,count:0,awakened:false,escape:false,progress:0,cool:0,beat:3,waypoints:{}})
  state.marked=enemies[(state.seed||1)%7]
  for(const [id,p] of [['wheel',wheel],['casket',plinth],['shaft',targets[0].g.position],
   ['supplied',chest],['quarry',state.marked.g.position]])state.waypoints[id]=p
  const lord=lords[state.lord]||lords[5]
  boss().kind=lord.name;boss().maxHp=Math.round(lord.hp*hunt.bossHp)
  state.warning=lord.warning
  for(const t of targets)t.g.visible=state.required.includes('shaft')
  brand.visible=false
  candles.visible=false;shaftLight.material.opacity=0
  crate.visible=state.required.includes('supplied')
  casket.visible=state.required.includes('casket')
  fight.clear()
  openShaft(false)
  const e=boss();e.hp=0;e.g.visible=false;e.sealed=true;e.chant=0
 }
 function complete(id,p,message){
  state[id]=true;sound('bless');burst(p,2,25,2.6);say(message,1.8)
 }
 function ring(){
  if(state.cool>0||state.wheel&&state.required.includes('wheel'))return
  state.wheel=true;state.cool=10;horde.toll()
  sound('bell');burst(wheel,0,20,2.4);say('The sluice turns  ·  The vault is stunned',2)
  for(const e of enemies)if(e.hp>0&&!e.ward&&e.state!=='down'&&sector(e.g.position.x,e.g.position.z)<3){
   if(e.state==='swarm'){const p=new V();hunters.swarmCenter(e,p);hunters.reform(e,p)}
   e.pin=4.4;e.stun=3.3
  }
 }
 function shatter(t){
  if(!t.g.visible)return
  t.g.visible=false;burst(t.g.position,3,33,2.7);sound('glass')
  const live=targets.find(t=>t.g.visible)
  if(live)state.waypoints.shaft=live.g.position
  if(state.required.includes('shaft')&&++state.seals===2){
   state.shaft=true;openShaft(true);beam.material.opacity=.55;shaftLight.material.opacity=.16
   burst(new V(42,1.4,-16),2,45,3)
   say('The bell-cote opens  ·  Light falls on the cistern',2.4)
  }else if(state.required.includes('shaft'))say('Sigil broken  ·  '+state.seals+' / 2')
 }
 function escaped(){
  state.escape=true;fight.clear()
  sound('bell');sound('escape')
  for(const e of enemies)if(e.hp>0){e.active=true;e.guard=9}
  say('Thrall horde  ·  Run for the '+hunt.exitName.toLowerCase(),3.1)
 }
 function wake(){
  const e=boss()
  state.awakened=true;e.sealed=false;e.g.visible=true;e.hp=e.maxHp;e.active=true;fight.wake()
  candles.visible=hunt.room===4
  fx.smoke(arena,3.4,0x1d4a47,.93);burst(arena,3,36,1.61)
  sound('cantor',e);say(e.kind+'  ·  '+state.warning,2.4)
 }
 function tick(dt,time){
  const room=sector(hero.x,hero.z)
  state.cool=Math.max(0,state.cool-dt)
  if(state.cool>8)g.rotation.z=PI*(1-((state.cool-8)/2)**3)
  wheelHalo.material.opacity=state.cool?.12:.36+.14*Math.sin(time*3)
  if(state.shaft)shaftLight.scale.setScalar(1+.02*Math.sin(time*1.7))
  if(candles.visible)for(const s of halos)s.material.opacity=.35+.25*Math.sin(time*5+s.position.x*9)
  if(state.required.includes('supplied')&&!state.supplied&&nearSeat(chest,2.55)){
   state.supplied=true;crate.visible=false;restore(true)
   sound('bless');burst(chest,2,15,1.6);say('Cache  ·  Supplies and one gadget charge',2.3)
  }
  if(crate.visible)crateGlow.material.opacity=.19+.045*Math.sin(time*3.6)
  if(state.required.includes('casket')&&!state.casketDone){
   if(!state.carrying&&nearSeat(plinth,1.7)){
    state.carrying=true;carriedBy=near(hero,plinth,1.7)?0:1;state.waypoints.casket=home
    say('The canoness rides with you  ·  To the vestibule stone',2.6)
    sound('bell');horde.brood(1,5)
   }
   if(state.carrying){
    const c=carriedBy&&ally&&ally()||hero
    casket.visible=c!==hero
    casket.position.set(c.x,floorY(c.x,c.z)+.78+.05*Math.sin(time*2.8),c.z)
    casket.rotation.y=Math.sin(time)*.12
    if(nearSeat(home,1.8)){
     state.carrying=false;casket.visible=false
     complete('casketDone',home,'The canoness rests  ·  Health and water restored')
     restore()
    }
   }else state.waypoints.casket=plinth
  }
  if(state.required.includes('quarry')){
   const p=state.marked.g.position
   brand.visible=state.marked.hp>0&&state.marked.state!=='swarm'
   brand.position.copy(p);brand.position.y+=state.marked.state==='down'?.84:2.44+.064*Math.cos(time*4)
   brand.rotation.y=Math.atan2(hero.x-p.x,hero.z-p.z)
   state.waypoints.quarry=p
   if(state.marked.hp<=0&&!state.quarry)complete('quarry',p,'The marked warden is dead')
  }
  if(state.shaft)for(const e of horde.crowd)if(e.live&&Math.abs(e.g.position.x-42)<1.2&&Math.abs(e.g.position.z+16)<1.2){
   horde.drop(e,'sun')
  }
  if(state.shaft)for(const f of enemies)if(f.hp>0&&Math.abs(f.g.position.x-42)<1.2&&Math.abs(f.g.position.z+16)<1.2&&f.state!=='swarm')
   f.burning=Math.max(f.burning||0,.34)
  const done=id=>id==='casket'?state.casketDone:state[id]
  const count=state.required.reduce((n,key)=>n+Number(done(key)),0)
  const previous=state.guards,completePack=count===state.required.length
  state.guards=state.level===2?enemies.filter(e=>e.id<7&&e.hp>0).length:0
  if(count>state.count&&state.level)horde.brood(room,3+state.level*2)
  if(completePack&&!state.journey?.locked&&(state.count<count||previous&&!state.guards))
   say(state.guards?'Break the ward  ·  Hunt the remaining wardens':'Rites complete  ·  Enter the '+hunt.arena.toLowerCase(),2.4)
  state.count=count
  if(completePack&&!state.journey?.locked&&!state.guards&&!state.awakened&&room===hunt.room)wake()
  if(state.awakened&&!state.escape)fight.tick(dt,time,room)
  if((state.beat-=dt)<=0){
   const chase=state.escape||state.awakened&&room===hunt.room
   const close=horde.near||enemies.some(f=>f.hp>0&&f.active&&f.state!=='search'&&f.state!=='withdraw'&&Math.hypot(hero.x-f.g.position.x,hero.z-f.g.position.z)<9)
   state.beat=chase?.68:close?1.05:1.45
   sound(chase?'pursuit':close?'pulse':'choir')
  }
 }
 function goal(){
  if(state.escape)return ['Escape  ·  '+hunt.exitName,gate]
  if(state.awakened)return ['Slay '+boss().kind,boss().g.position]
  const done=id=>id==='casket'?state.casketDone:state[id]
  const pending=state.required.filter(id=>!done(id))
  if(!pending.length&&state.guards){
   let t=null
   for(const e of enemies)if(e.id<7&&e.hp>0&&(!t||Math.hypot(hero.x-e.g.position.x,hero.z-e.g.position.z)<Math.hypot(hero.x-t.x,hero.z-t.z)))t=e.g.position
   if(t)return ['Break the ward  ·  '+state.guards+' left',t]
  }
  const progress=state.count+'/'+state.required.length+'  ·  '
  if(!pending.length)return [progress+'Enter the '+hunt.arena.toLowerCase(),arena]
  if(state.carrying)return [progress+'Return the canoness',home]
  if(state.required.includes('shaft')&&!state.shaft){
   const live=targets.find(t=>t.g.visible)
   if(live)return [progress+'Break the bell-cote sigils '+state.seals+'/2',live.g.position]
  }
  const room=sector(hero.x,hero.z)
  const score=id=>Math.hypot(hero.x-state.waypoints[id].x,hero.z-state.waypoints[id].z)+(sector(state.waypoints[id].x,state.waypoints[id].z)===room?-15:0)
  const id=pending.reduce((a,b)=>score(a)<score(b)?a:b)
  const label={wheel:'Turn the sluice wheel',casket:'Take the canoness',shaft:'Break the sigils '+state.seals+'/2',
   quarry:'Slay the marked warden',supplied:'Recover the cache'}[id]
  return [progress+label,state.waypoints[id]]
 }
 return {reset,tick,state,fight,wake,goal,escaped,ring,bell:wheel,gate,targets,shatter,dress,
  splash(){},nearTomb:()=>false,nearFont:()=>false,
  flags:()=>state.required.map(id=>Number(id==='casket'?state.casketDone:state[id])),
  keys:()=>state.required.map(id=>id==='casket'?'casketDone':id),
  nearCord:()=>state.cool<=0&&!(state.wheel&&state.required.includes('wheel'))&&seats().some(x=>Math.hypot(x.x-wheel.x,x.z-wheel.z)<2.1&&sector(x.x,x.z)===2),
  atExit:()=>state.escape&&Math.hypot(hero.x-gate.x,hero.z-gate.z)<2.2}
}
