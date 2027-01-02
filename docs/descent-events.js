import * as T from './three.js'
import {V,PI,group,mesh,cyl,box,lit,glow,hardware,compact,limestone} from './scene.js'
import {rooms,sector,floorY} from './descent.js'

// One bit per persistent interaction. A snapshot is enough to reconstruct
// the room even if the hunter missed the shot that changed it.
import {earned,bell,sluice,lantern,chalice,font} from './descent.js'
const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d
const roomOf=p=>sector(p.x,p.z)
export function encounters({scene,shutters,hero,enemies,horde,hunters,sound,say,burst,restore,bless},state,targets,team){
 const gold=hardware(0xc39649),iron=hardware(0x423740),stone=limestone(0x927e6d)
 const fire=lit(0xff8131),sky=lit(0x76efff),blood=lit(0xf43316)
 const items=[],well=rooms.find(r=>r.type===8),yard=rooms.find(r=>r.trial==='vigil')
 const basin=new V(well.x,well.y+1,well.z-4),circle=group(scene,yard.x,yard.y+.045,yard.z)
 const hoop=(g,m,y,r,w=.04)=>mesh(g,new T.TorusGeometry(r,w,6,36),m,0,y,0)
 const idle=group(scene,basin.x,well.y,basin.z)
 cyl(idle,stone,0,.44,0,.35,.59,.88,12)
 cyl(idle,gold,0,.85,0,1,.33,.38,24)
 cyl(idle,sky,0,1.05,0,.91,.92,.05,24)
 glow(idle,0,1.15,0,0x60ceff,2,2,.64)
 for(const rad of [2.55,2.7])hoop(circle,sky,0,rad,.023).rotation.x=PI/2
 for(const r of rooms){
  const {x,z,type}=r
  function item(bit,u,y,v,label){
   const g=group(scene,x+u,floorY(x+u,z+v)+y,z+v)
   const t={bit,r,g,label,seal:true}
   items.push(t);targets.push(t)
   return g
  }
  if(r.sun){
   const {x:u,z:v,dx,dz}=r.sun,y=r.y+1.94
   const frame=group(scene,u-.13*dx,y,v-.13*dz),part=group(scene,u,y,v)
   frame.rotation.y=part.rotation.y=Math.atan2(-dz,dx)
   box(frame,fire,0,0,0,.04,.94,1.05)
   for(const s of [-1,1]){
    box(frame,stone,.03,.57*s,0,.29,.21,1.54)
    box(frame,gold,.03,0,.61*s,.27,.96,.16)
   }
   for(let j=-2;j<=2;j++)box(part,iron,0,j*.18,0,.14,.15,1.04)
   const dial=hoop(part,fire,0,.26,.032);dial.rotation.y=PI/2;dial.position.x=.09
   for(let j=0;j<8;j++){
    const a=j*PI/4
    box(part,fire,.09,.34*Math.cos(a),.34*Math.sin(a),.04,.13,.04).rotation.x=a
   }
   compact(frame);compact(part)
   shutters.push({part,x:u,y,z:v,dx,dz,room:r.i})
  }
  if(type===5){
   const g=item(bell,0,3.16,0,'Bell  ·  The chamber is stunned')
   mesh(g,new T.LatheGeometry([[.13,.54],[.32,.45],[.42,.26],[.47,-.21],[.64,-.4],[.67,-.47],[.57,-.47],[.38,-.23],[.3,.24],[.08,.44]].map(a=>new T.Vector2(...a)),24),gold)
   for(const y of [-.39,.3])hoop(g,fire,y,y<0?.63:.41).rotation.x=PI/2
   cyl(g,iron,0,-.29,0,.07,.1,.62)
   cyl(g,gold,0,1.18,0,.045,.045,1.55)
   glow(g,0,-.4,0,0xffb836,2,2,.55)
  }
  if(type===15){
   const side=r.links.includes(r.i-4)
   const g=item(sluice,side?-7.34:0,1.6,side?4:-7.34,'Sluice opened  ·  The flood is holy')
   if(side)g.rotation.y=PI/2
   hoop(g,gold,0,.62,.083);hoop(g,sky,0,.52)
   for(let j=0;j<4;j++)box(g,gold,0,0,0,.067,1.14,.07).rotation.z=j*PI/4
   cyl(g,iron,0,0,-.17,.17,.2,.45).rotation.x=PI/2
   box(g,sky,0,0,.07,.16,.16,.08).rotation.z=PI/4
   glow(g,0,0,.2,0x69e5ff,2,2,.63)
  }
  if(r.trial==='sigils')for(const [j,[u,v]] of [[-3.6,-3],[3.6,3],[3.6,-3]].entries()){
   const g=item(32<<j,u*.78,1.92,v*.76,'Thorn seal broken')
   mesh(g,new T.OctahedronGeometry(.31),fire).scale.y=1.61
   hoop(g,gold,0,.51).rotation.y=Math.atan2(u,v)
   glow(g,0,0,0,0xff8441,2,2,.66)
  }
  if(r.trial==='vigil'||r.trial==='tithe'){
   const vigil=r.trial==='vigil'
   const g=vigil?item(lantern,2.4,2.12,-4.36,'Vigil begun  ·  Hold the blue circle'):item(chalice,0,1.5,3.14,'Blood tithe  ·  Kill the ambush for a relic')
   if(vigil){
    cyl(g,sky,0,0,0,.21,.22,.65,8)
    for(const s of [-1,1])cyl(g,gold,0,.39*s,0,.13,.36,.19,8)
    cyl(g,iron,0,-.71,0,.066,.11,.66)
   }else{
    cyl(g,stone,0,-1.03,0,.26,.46,.94,8)
    cyl(g,gold,0,-.37,0,.09,.24,.48)
    cyl(g,gold,0,0,0,.42,.13,.43)
    cyl(g,blood,0,.24,0,.41,.4,.061)
    mesh(g,new T.OctahedronGeometry(.17),blood,0,.57,0)
   }
   glow(g,0,.13,0,vigil?0x60e6ff:0xff260a,2.8,2.8,.83)
  }
 }
 function sync(previous=state.events){
  scene.userData.consecrated=!!(state.events&sluice)
  idle.visible=!(state.events&font)
  circle.visible=!!(state.events&lantern)&&state.vigil<7
  for(const t of items){
   t.g.visible=!(state.events&t.bit)
   if(!t.g.visible&&!(previous&t.bit)){
    const p=t.g.position
    burst(p,2,24,2.5);sound(t.bit===bell?'bell':t.bit===chalice?'broodCall':'glass',p)
    if(roomOf(hero)===t.r.i)say(t.label,2)
   }
  }
 }
 function activate(t){
  if(!t.g.visible||!(state.visited>>t.r.i&1))return
  const prev=state.events
  state.events|=t.bit
  if(t.bit===bell){
   horde.toll(t.r.i)
   for(const e of enemies)if(e.hp>0&&!e.ward&&e.state!=='down'&&roomOf(e.g.position)===t.r.i){
    if(e.state==='swarm'){const p=new V();hunters.swarmCenter(e,p);hunters.reform(e,p)}
    e.pin=4.4;e.stun=3.3
   }
  }
  if(t.bit===chalice||t.bit===lantern){
   state.cleared&=~(1<<t.r.i)
   horde.brood(t.r.i,(t.bit===chalice?12:8)+3*state.level,7)
  }
  sync(prev)
 }
 function tick(dt){
  if(circle.visible&&team().some(p=>near(p,yard,2.7))){
   state.vigil=Math.min(7,state.vigil+dt)
   if(state.vigil===7){circle.visible=false;bless(0,25);sound('bless');say('Vigil kept  ·  Ward and relic',2)}
  }
  if(state.events&sluice){
   for(const e of horde.crowd)if(e.live&&flooded(e.g.position))horde.drop(e,'sun')
  }
 }
 function flooded(p){
  if(!(state.events&sluice))return false
  const r=rooms[roomOf(p)]
  return r.type===15&&floorY(p.x,p.z)<r.y-.1&&p.y<r.y+.25
 }
 function splash(p){
  if(!idle.visible||!near(p,basin,2.2))return
  state.events|=font;sync();restore(true);sound('bless');say('Font restored  ·  Supplies replenished',2)
 }
 function hint(r){
  if(r.type===5&&!(state.events&bell))return 'Strike or shoot the hanging bell to stun the room'
  if(r.type===15)return state.events&sluice?'Lure undead into the holy flood':'Strike or shoot the blue wheel to bless the flood'
  if(r.trial&&!earned(r,state)){
   if(r.trial==='vigil')return circle.visible?'Hold the blue circle  ·  '+Math.ceil(7-state.vigil)+' s':'Strike or shoot the blue lantern to start a vigil for a relic'
   if(r.trial==='tithe')return state.events&chalice?'Defeat the ambush for a relic':'Strike or shoot the blood cup to risk an ambush for a relic'
   return 'Strike or shoot the amber crystals  ·  '+items.filter(t=>t.r===r&&t.g.visible).length+' left'
  }
  if(r.sun&&shutters.some(s=>s.room===r.i&&s.part.visible))return 'Strike or shoot the sun grille on the '+r.sun.wall+' wall'
  if(r===well&&idle.visible)return 'Throw holy water into the blue font to resupply'
 }
 return {activate,tick,sync,flooded,splash,hint}
}
