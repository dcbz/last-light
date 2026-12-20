import * as T from './three.js'
import {V,PI,mesh,cyl,line,box,oval,group,lit,std,glow,pool,compact,tex} from './scene.js'
import {sector,relic} from './layout.js'

const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const bell=new V(0,5.58,-4.95),font=new V(16.7,1.34,-2.4),gate=new V(0,1.3,14.42)
const crypt=new V(12.3,1.25,-21.8)
const door=(x,z)=>new V(x,1.65,z)
const north=[door(-4.5,-15.5),door(4.5,-15.5)],east=[door(10,5),door(10,-5)]
const passage=door(16,-14),sideDoor=door(22.3,4.5),cryptLink=door(18.6,-20)
const cache=new V(relic[0],1.63,relic[1])
const closest=(p,list)=>flat(p,list[0])<flat(p,list[1])?list[0]:list[1]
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
 const gleam=glow(chest,0,.45,0,0x87dfff,2.2,1.2,.66)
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
 const curse=group(scene),ruby=lit(0xff301a)
 for(const r of [1.88,2.09])mesh(curse,new T.RingGeometry(r-.037,r,72),ruby,0,.056,0).rotation.x=-PI/2
 for(let i=0;i<24;i++){
  const a=i*PI/12
  box(curse,ruby,Math.sin(a)*1.99,.063,Math.cos(a)*1.99,.023,.026,i%3?.12:.35).rotation.y=a
 }
 compact(curse)
 const aura=pool(curse,0,0,5.9,5.9,0xff1503,.98,.04)
 const shroud=glow(curse,0,.26,0,0xff2106,4.8,1.56,.48)
 const flare=glow(scene,crypt.x,1.64,crypt.z,0xeb1900,5,4,.9)
 const boss=()=>enemies[7]
 function reset(){
  chest.visible=true
  Object.assign(state,{supplied:false,bell:false,font:false,progress:0,cool:0,awakened:false,escape:false,chant:0,next:3.8,beat:3})
  wave.visible=curse.visible=escape.visible=flare.visible=false
  assembly.rotation.x=0
  surface.color.setHex(0x970d10);light.material.color.setHex(0xff2408);court.material.color.setHex(0xff3422)
  const e=boss();e.hp=0;e.g.visible=false;e.sealed=true;e.chant=0
 }
 function ring(){
  if(state.cool>0)return
  state.bell=true;state.cool=10;horde.toll()
  sound('bell');burst(bell,0,24,2.6);say('The bell tolls  ·  The nave is stunned',2)
  for(const e of enemies)if(e.hp>0&&e.state!=='down'&&sector(e.g.position.x,e.g.position.z)===0){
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
  state.escape=escape.visible=true;state.chant=0;curse.visible=false
  sound('bell');sound('escape')
  for(const e of enemies)if(e.hp>0){e.active=true;e.guard=9}
  say('Thrall horde  ·  Run for the south doors',3.1)
 }
 function wake(){
  const e=boss()
  state.awakened=true;e.sealed=false;e.g.visible=true;e.hp=e.maxHp;e.active=true;e.stun=1.15
  flare.visible=true;fx.smoke(crypt,3.4,0x581119,.93);burst(crypt,3,36,1.61)
  sound('cantor',e);say('The Cantor  ·  Evade the red circle',2.4)
 }
 function tick(dt,time){
  const room=sector(hero.x,hero.z),e=boss()
  if(!state.supplied&&room===3){
   gleam.material.opacity=.58+.14*Math.sin(time*3.6)
   if(flat(hero,cache)<2.55){
    state.supplied=true;chest.visible=false;restore()
    sound('bless');burst(cache,2,15,1.6);say('Ossuary cache  ·  Health, water and ammunition',2.3)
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
  }else for(const f of enemies)if(f.hp>0&&f.g.position.y<1&&flat(f.g.position,font)<5.5)f.wet=Math.max(f.wet,1.9)
  if(state.bell&&state.font&&!state.awakened&&room===2)wake()
  if(state.awakened&&!state.escape){
   flare.visible=e.stun>0&&e.state==='idle'
   const rage=e.hp<e.maxHp*.5
   if(e.wet||e.state==='down'||room!==sector(e.g.position.x,e.g.position.z)){
    if(state.chant)sound('glass')
    state.chant=0;state.next=3.25;curse.visible=false
   }else if(state.chant){
    state.chant=Math.max(0,state.chant-dt)
    curse.rotation.y=time*2.6;aura.material.opacity=.75+.25*Math.sin(time*16)
    shroud.material.opacity=.13+.47*(1-state.chant/2)
    if(!state.chant){
     curse.visible=false;burst(curse.position,3,52,2.6);sound('burn')
     fx.smoke(curse.position,3,0x912211,.9)
     if(flat(hero,curse.position)<2.09)damage(e,26)
     state.next=rage?3.7:5
    }
   }else if((state.next-=dt)<=0){
    state.chant=rage?1.48:2;curse.visible=true;curse.position.copy(hero).setY(0)
    sound('curse');say('Move out of the circle',1.4)
   }
  }
  e.chant=state.chant
  if((state.beat-=dt)<=0){
   const chase=state.escape||state.awakened&&room===2
   const near=horde.near||enemies.some(f=>f.hp>0&&f.active&&f.state!=='search'&&f.state!=='withdraw'&&flat(hero,f.g.position)<9)
   state.beat=chase?.68:near?1.05:1.45
   sound(chase?'pursuit':near?'pulse':'choir')
  }
 }
 function goal(){
  const room=sector(hero.x,hero.z)
  if(room===3){
   if(state.escape)return ['Escape via cloister',sideDoor]
   if(state.bell&&state.font)return state.awakened?['Slay the Cantor',boss().g.position]:['Enter the crypt',cryptLink]
   if(!state.font)return ['Cleanse the font',sideDoor]
   return ['Shoot the bell',hero.z< -14?cryptLink:sideDoor]
  }
  const approach=room===1?passage:closest(hero,north)
  if(state.escape)return ['Escape south',room===2?closest(hero,north):room===1?closest(hero,east):gate]
  if(state.bell&&state.font){
   if(!state.awakened)return ['Enter the crypt',room===2?crypt:approach]
   return ['Slay the Cantor',boss().g.position]
  }
  if(!state.font&&(room===1||state.bell))return ['Cleanse the font',room===1?font:room===0?closest(hero,east):passage]
  return ['Shoot the bell',room===0?bell:room===1?closest(hero,east):closest(hero,north)]
 }
 return {reset,tick,state,goal,ring,escaped,bell,font,gate,
  splash(p){if(flat(p,font)<2.55&&p.y<3.5)bless()},
  nearCord:()=>flat(hero,{x:.64,z:-3.94})<1.55&&hero.z>bell.z&&!state.cool,
  nearFont:()=>!state.font&&flat(hero,font)<3.85,
  atExit:()=>state.escape&&flat(hero,gate)<2.45}
}
