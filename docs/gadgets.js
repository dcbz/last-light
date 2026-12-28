import {floorY} from './layout.js'
import * as T from './three.js'
import {tools} from './gear.js'
import {V,group,compact,mesh,cyl,box,glow,pool,lit,std} from './scene.js'

function beacon(scene,ward){
 const g=group(scene),body=group(g),color=ward?0x85efff:0xff472a
 const iron=std(0x262934,.71),brass=std(0xc18a47,.58),core=lit(color)
 core.color.multiplyScalar(2.8)
 const height=ward?.55:.24
 cyl(body,iron,0,.05,0,.145,.17,.1,8)
 cyl(body,core,0,height/2+.05,0,.081,.083,height,10)
 for(let j=0;j<6;j++){
  const a=Math.PI*j/3
  box(body,iron,.09*Math.sin(a),height/2+.05,.09*Math.cos(a),.019,height,.019)
 }
 for(const y of [.105,height+.06])cyl(body,brass,0,y,0,.114,.114,.044,10)
 cyl(body,iron,0,height+.1,0,.068,.11,.07,8)
 if(ward){
  box(body,brass,0,height+.215,0,.033,.23,.034)
  box(body,brass,0,height+.246,0,.164,.034,.034)
 }
 compact(body)
 const halo=glow(g,0,height*.68,0,color,1.5,1.5)
 const spill=pool(g,0,0,ward?7:2.8,ward?7:2.8,color,.42,.037)
 const ring=mesh(g,new T.RingGeometry(.979,1,80),new T.MeshBasicMaterial({
  color,transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }),0,.045,0)
 ring.rotation.x=-Math.PI/2
 return {g,halo,spill,ring}
}

export function gadgets({remote=false,show,scene,hero,cam,keyHint,monsters,horde,hunters,open,sound,say,heal}){
 const lure=beacon(scene,false),lamp=beacon(scene,true)
 const point=new V(),aim=new V(),origin=new V(),target=new V(),launch=new V()
 function marker(){
  const m=document.createElement('span')
  document.querySelector('#readouts').append(m)
  return m
 }
 const markers=remote?[]:monsters.map(marker)
 const status=document.querySelector('#gadgetStatus'),key=document.querySelector('#gadget')
 const sides=[null,null]
 let id,duration,charges,left,flight,pulse,ui='',device
 function reset(choice,extra=0){
  duration=tools[choice].time+extra
  id=choice;charges=tools[id].count;left=flight=pulse=0;ui=''
  device=id===0?lure:id===2?lamp:null
  lamp.g.visible=lure.g.visible=false
  for(const m of markers)m.hidden=true
  hud()
 }
 function resupply(){charges=Math.min(tools[id].count,charges+1);hud()}
 function hud(){
  if(remote)return
  const tool=tools[id],value=left>0?Math.ceil(left)+'s':'×'+charges
  const hint=keyHint()
  if(ui===hint+tool.short+value)return
  ui=hint+tool.short+value
  status.textContent=hint+'  /  '+tool.name.toUpperCase()+'  '+value
  key.textContent=tool.short+' '+value
  key.setAttribute('aria-label',tool.name+' '+value)
  for(const el of [status,key])el.setAttribute('data-state',left>0?'active':charges?'ready':'spent')
  document.querySelector('#hud').setAttribute('data-effect',left>0?tool.short:'')
 }
 // Pick the last clear landing site along the aim ray. The player can
 // shorten a throw by aiming down, or throw over a low pew at a distant mine.
 function landing(){
  cam.getWorldDirection(aim)
  const flat=Math.hypot(aim.x,aim.z)
  if(flat<.05)return false
  const range=Math.min(10,aim.y<0?-(hero.y-floorY(hero.x,hero.z))*flat/aim.y:10)
  for(let d=range;d>=1.15;d-=.24){
   point.set(hero.x+aim.x*d/flat,.22,hero.z+aim.z*d/flat)
   point.y+=floorY(point.x,point.z)
   if(open(point.x,point.z,.22)&&hunters.visible(hero,point))return true
  }
  return false
 }
 function use(){
  const tool=tools[id]
  if(left>0||!charges){say(tool.name+(left>0?' active':' depleted'));return false}
  if(id===0&&!landing()){say('Aim at clear ground');return false}
  left=duration;charges--;pulse=0
  if(device){
   device.g.visible=true
   if(id===0){
    launch.copy(hero);launch.y-=.15;flight=.42
    device.g.position.copy(launch);target.copy(point).setY(point.y-.22)
   }else device.g.position.copy(hero).setY(floorY(hero.x,hero.z))
  }
  if(id===1)show('scan',hero,7,.94)
  if(id===2)show('ward',hero,3.5,duration)
  if(id===3){heal(35);show('stim',hero,1.65,.76)}
  sound(['lure','scan','lantern','stim'][id])
  say(tool.name+'  ·  '+duration+'s',.96);hud()
  return true
 }
 function scan(e){
  if(!left||id!==1||e.hp<=0||e.sealed)return false
  if(e.state==='swarm')hunters.swarmCenter(e,point)
  else e.torso.getWorldPosition(point)
  return point.distanceTo(hero)<=18?point:null
 }
 function readouts(){
  if(id!==1||!left)return
  sides.fill(null)
  for(const [i,e] of monsters.entries()){
   const el=markers[i]??=marker()
   el.hidden=true
   if(!scan(e))continue
   const distance=Math.round(point.distanceTo(hero))
   point.y+=.72
   point.applyMatrix4(cam.matrixWorldInverse)
   const dir=point.x>0?1:0
   point.applyMatrix4(cam.projectionMatrix)
   if(Math.abs(point.z)>=1||Math.abs(point.x)>.8||Math.abs(point.y)>.68){
    if(!sides[dir]||sides[dir].distance>distance)sides[dir]={el,distance}
    continue
   }
   el.hidden=false;el.className=''
   el.style.left=(50+50*point.x)+'%';el.style.top=(50-50*point.y)+'%'
   const text=distance+'m · '+(e.state==='down'?'DOWN':e.state==='swarm'?'BATS':Math.ceil(e.hp/e.maxHp*100)+'%')
   if(el.textContent!==text)el.textContent=text
  }
  for(const [i,edge] of sides.entries()){
   if(!edge)continue
   const {el,distance}=edge
   el.className='edge';el.hidden=false
   el.style.left=i?'92%':'8%';el.style.top='46%'
   const text=i?distance+'m ›':'‹ '+distance+'m'
   if(el.textContent!==text)el.textContent=text
  }
 }
 function tick(dt){
  if(left<=0)return
  if(flight>0){
   flight=Math.max(0,flight-dt)
   const u=1-flight/.42
   lure.g.position.lerpVectors(launch,target,u)
   lure.g.position.y+=1.8*u*(1-u)
   lure.spill.visible=lure.ring.visible=!flight
   if(!flight){sound('lure');show('lure',target,2.2,duration)}
   return
  }
  left=Math.max(0,left-dt);hud()
  if(!left){
   if(device)device.g.visible=false
   for(const m of markers)m.hidden=true
   return
  }
  if(!device)return
  const beat=(duration-left)%1
  device.ring.scale.setScalar(id===2?3.5:.18+beat*2.1)
  device.ring.material.opacity=id===2?.45:.84*(1-beat)
  device.halo.material.opacity=.42+.55*(1-beat)**3
  pulse-=dt
  if(pulse>0)return
  if(id===0){
   pulse=1
   if(hero.distanceTo(target)<13)sound('lurePulse')
   return
  }
  pulse=.12
  origin.copy(lamp.g.position).setY(lamp.g.position.y+.52)
  horde.purge(origin,3.5)
  for(const e of monsters){
   if(e.hp<=0||e.id===7||e.state==='down'||e.sealed)continue
   if(e.state==='swarm')hunters.swarmCenter(e,point)
   else e.torso.getWorldPosition(point)
   if(origin.distanceTo(point)>3.5||!hunters.visible(origin,point))continue
   if(e.state==='swarm')hunters.reform(e,point)
   e.stun=Math.max(e.stun,.32)
   e.pin=Math.max(e.pin,.34)
   e.wait=Math.max(e.wait,.55)
   e.active=true
  }
 }
 return {reset,resupply,use,tick,readouts,scan,hud,
  get charges(){return charges},get left(){return left},
  get lure(){return id===0&&left>0&&!flight?target:null},
  get stim(){return id===3&&left>0},
  get location(){return device&&left>0&&!flight?device.g.position:null}
 }
}
