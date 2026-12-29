// Multi-step rites publish their live destination to the field map and
// the waypoint system. Nothing here is created or rerolled on pause.
import * as T from './three.js'
import {V,PI,group,mesh,cyl,box,line,oval,glow,lit,hardware,limestone,compact} from './scene.js'
import {sector} from './layout.js'
const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d
export function relics({scene,hero,enemies,horde,shutters,stats,burst,sound,say,ally},state,ground){
 // Dual-activator (co-op polish): relic stand, altar and chalice answer to
 // either living hunter; solo, with no ally accessor, this is hero-only exact.
 const seats=()=>{const s=[hero],a=ally&&ally();return a&&!a.down?s.concat(a):s}
 const nearSeat=(p,d)=>seats().some(x=>near(x,p,d))
 const brass=hardware(0xffc064),gold=lit(0xffdf80),ruby=lit(0xff3034)
 const altar=new V(0,1.42,-10.57),stand=new V(49,1.52,1.63)
 const cross=group(scene),chalice=group(scene,20.53,1.56,-9.78),brand=group(scene)
 // A processional cross set with garnets. After collection a ghost of
 // the same cross hovers at the hand-in point.
 box(cross,brass,0,0,0,.098,.97,.077)
 box(cross,brass,0,.149,0,.627,.111,.078)
 for(const [x,y] of [[0,.15],[0,.47],[0,-.48],[.314,.15],[-.314,.15]]){
  mesh(cross,new T.OctahedronGeometry(.104),gold,x,y,0)
  oval(cross,ruby,x,y,0,.052,.065,.118)
 }
 mesh(cross,new T.TorusGeometry(.245,.021,6,32),brass,0,.15,0)
 compact(cross);glow(cross,0,.1,0,0xffba4c,1.6,1.8,.34)
 // Open chalice on a basalt plinth. The blood drains as the pack falls.
 const stone=limestone(0x786567)
 for(const [top,base,y,h] of [[.38,.49,.1,.2],[.246,.31,.49,.6],[.425,.298,.87,.19]]){
  cyl(chalice,stone,0,y,0,top,base,h,8)
  cyl(chalice,brass,0,y+h/2,0,top+.013,top+.013,.032,8)
 }
 cyl(chalice,brass,0,1.04,0,.068,.236,.17)
 cyl(chalice,brass,0,1.24,0,.326,.078,.253,24)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  oval(chalice,ruby,.296*Math.sin(a),1.313,.296*Math.cos(a),.029,.056,.029)
 }
 compact(chalice)
 const wine=cyl(chalice,ruby,0,1.375,0,.31,.31,.014,24)
 const mist=glow(chalice,0,1.43,0,0xff1021,1.6,1.32,.52)
 const cup=new V(20.53,2.97,-9.78)
 // A three-pronged blood crown follows the selected guard, even when
 // they change perches. Swarm flight temporarily obscures it.
 for(let i=-1;i<=1;i++){
  const x=i*.177
  line(brand,gold,[x*.65,0,0],[x*1.28,i?.18:.31,0],.04,.006,6)
  mesh(brand,new T.OctahedronGeometry(.052),ruby,x*1.28,i?.18:.31,0)
 }
 line(brand,gold,[-.134,0,0],[.134,0,0],.025)
 compact(brand);glow(brand,0,.1,0,0xff5126,1.12,.73,.42)
 const suns=[0,1].map(()=>{
  const g=group(scene)
  for(let i=0;i<12;i++){
   const a=i*PI/6
   line(g,gold,[0,.196*Math.sin(a),.196*Math.cos(a)],[0,.35*Math.sin(a),.35*Math.cos(a)],.032,.005,5)
  }
  mesh(g,new T.TorusGeometry(.15,.029,5,28),gold).rotation.y=PI/2
  mesh(g,new T.OctahedronGeometry(.095),ruby)
  compact(g);glow(g,.062,0,0,0xffb438,1.1,1.1,.33)
  return {g}
 })
 const has=id=>state.required.includes(id)&&!state[id]
 let marked,firstKill,reinforce
 function reset(){
  Object.assign(state,{dawn:false,relic:false,quarry:false,tithe:false,carrying:false,offering:false,paid:0,suns:0,waypoints:{}})
  firstKill=reinforce=0
  const seed=state.seed||1
  marked=enemies[seed%7]
  cross.visible=has('relic');cross.position.copy(stand)
  chalice.visible=has('tithe');brand.visible=false
  wine.scale.set(1,1,1)
  const panels=shutters.filter(p=>!p.stone&&Math.abs(p.y-1.95)<.01&&p.z%5===0)
  for(const [i,s] of suns.entries()){
   const p=s.panel=panels[(seed+i*(2+seed%2))%panels.length]
   s.g.position.set(-9.78,p.y,p.z);s.g.visible=has('dawn')
  }
  Object.assign(ground,{relic:stand,tithe:cup,dawn:suns[0].g.position,quarry:marked.g.position})
  for(const id of ['relic','quarry','dawn','tithe'])state.waypoints[id]=ground[id]
 }
 function complete(id,p,message){
  state[id]=true;sound('bless');burst(p,2,25,2.6);say(message,1.8)
 }
 function tick(dt,time){
  const points=state.waypoints
  if(has('relic')){
   if(!state.carrying&&nearSeat(stand,1.64)){
    state.carrying=true
    points.relic=ground.relic=altar
    say('Relic taken  ·  Return it to the nave altar',2.6)
    sound('bell');horde.brood(5,5)
   }
   const destination=state.carrying?altar:stand
   cross.position.copy(destination);cross.position.y+=.37+.067*Math.sin(time*2.8)
   cross.rotation.y=time*1.37
   if(state.carrying&&nearSeat(altar,1.73)){
    cross.visible=false;complete('relic',altar,'Relic restored  ·  The altar burns')
   }
  }
  if(has('quarry')){
   const p=marked.g.position
   brand.visible=marked.hp>0&&marked.state!=='swarm'
   brand.position.copy(p);brand.position.y+=marked.state==='down'?.84:2.44+.064*Math.cos(time*4)
   brand.rotation.y=Math.atan2(hero.x-p.x,hero.z-p.z)
   if(marked.hp<=0)complete('quarry',p,'The marked guard is dead')
  }
  if(has('dawn')){
   let nearest=null
   for(const s of suns){
    if(!s.g.visible)continue
    if(!s.panel.part.visible){s.g.visible=false;state.suns++;continue}
    s.g.rotation.x=time*.42
    if(!nearest||s.g.position.distanceToSquared(hero)<nearest.distanceToSquared(hero))nearest=s.g.position
   }
   if(nearest)points.dawn=ground.dawn=nearest
   else complete('dawn',ground.dawn,'Both sun sigils broken')
  }
  if(has('tithe')){
   if(!state.offering&&nearSeat(cup,2.25)){
    state.offering=true;firstKill=stats().thralls
    sound('bell');say('Blood tithe  ·  Kill six thralls',2.3)
   }
   if(state.offering){
    state.paid=Math.min(6,stats().thralls-firstKill)
    const level=1-state.paid/6
    wine.scale.set(level,1,level);mist.material.opacity=.4*level
    if(!level){
     chalice.visible=false;complete('tithe',cup,'The blood tithe is paid')
    }else if((reinforce-=dt)<=0){
     horde.brood(sector(hero.x,hero.z),state.paid?3:6,0,8);reinforce=9
    }
   }
  }
 }
 return {reset,tick}
}
