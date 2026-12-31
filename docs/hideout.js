import {bench} from './armory-bench.js'
import * as T from './three.js'
import {handheld,bindTouch} from './touch.js'
import {keyName,inputCode} from './controls.js'
import {chapterHouse} from './chapter-house.js'
import {stations,walk,nearby} from './refuge-plan.js'
import {film} from './film.js'
import {hunts} from './contracts.js'
import {entryNames,listBuildings} from './layout.js'
import {track} from './gl.js'
import {keeperVoice} from './keeper-voice.js'
import {keepers} from './keepers.js'
import {conversation,keeperName} from './conversation.js'
import {coop} from './coop-hideout.js'

const $=s=>document.querySelector(s),clamp=T.MathUtils.clamp
export function hideout({pref,display,controls,sound,voiceOutput,visit,pause,fullscreen}){
 // The hunt and the chapter house never render simultaneously. Sharing
 // the canvas also keeps the WebGL context and film buffers on phones.
 const renderer=display.renderer??=track(new T.WebGLRenderer({canvas:display.canvas,antialias:!handheld,powerPreference:'high-performance'}))
 renderer.autoClear=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement,lens=display.lens??=film(renderer,pref)
 $('#world').append(canvas)
 const room=chapterHouse(),cam=new T.PerspectiveCamera(68,1,.04,44),empty=new T.Scene()
 // Co-op boundary: inert solo, live the moment a second tab joins.
 coop.attach({scene:room.scene,hud:$('#coop')})
 const staff=keepers(room.scene),portrait=new T.PerspectiveCamera(33,1,.04,44)
 const keyLight=new T.PointLight(0xffe0bb,0,2.7)
 room.scene.add(keyLight)
 const armory=bench(renderer,room.rack)
 const p=cam.position,move={x:0,z:0},keys=new Set(),k=controls.keys
 const hud=$('#refuge'),use=$('#interact'),guide=$('#guide'),labels=$('#places')
 let live=false,frame,last,yaw,pitch,slot,locked=false,pad,latched,t=0,step=0,bob=0,lost=false
 const voice=keeperVoice(voiceOutput)
 let current,speaker,spoken=0,duration=0,voiced=false
 const dialogue=conversation(()=>finish(true),()=>finish(false),(bell,seconds,clip)=>{
  voiced=!!clip
  voice.play(clip)
  spoken=t;duration=seconds
  if(bell)sound('bell')
 })
 const pins=stations.map(s=>{
  const node=document.createElement('span');node.textContent=s.title;labels.append(node)
  return {s,node,keeper:staff.cast.find(o=>o.id===s.id),pos:new T.Vector3()}
 })
 function resize(){
  if(!live&&!speaker&&$('#inspection').hidden)return
  const {width:w,height:h}=$('#world').getBoundingClientRect()
  if(!w||!h)return
  const ratio=Math.min(devicePixelRatio,pref.quality,Math.sqrt((handheld?850000:4300000)/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);lens.resize(w*ratio,h*ratio)
  cam.aspect=w/h;cam.fov=clamp(68+Math.max(0,1-cam.aspect)*70,68,108);cam.updateProjectionMatrix()
  if(speaker){
   const {x,z,eye,yaw}=speaker,a=yaw+(speaker.id==='shop'?.22:-.13)
   const narrow=w/h<.95
   portrait.position.set(x+1.16*Math.sin(a),eye+.014,z+1.16*Math.cos(a))
   portrait.lookAt(x,eye-.105,z)
   portrait.fov=narrow?54:34
   portrait.setViewOffset(w,h,narrow?0:w*.23,narrow?h*.235:0,w,h)
   keyLight.position.set(x+Math.sin(yaw-.83),eye+.46,z+Math.cos(yaw-.83))
   const {id}=speaker
   room.portrait(id)
   keyLight.color.setHex(id==='training'?0xffebd6:0xffedda)
   keyLight.intensity={training:1.46,shop:2.24,plan:1.75,storage:1.24,gate:1.54}[id]
  }else if(!live)armory.resize()
  pad?.resize()
 }
 function lock(){
  if(handheld||document.pointerLockElement===canvas)return
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
 }
 function stop(){
  if(speaker){
   voice.stop()
   speaker=null;keyLight.intensity=0;room.portrait(null)
   dialogue.close();hud.hidden=false
  }
  live=locked=latched=false;cancelAnimationFrame(frame);keys.clear();pad?.reset()
  if(document.pointerLockElement===canvas)document.exitPointerLock()
 }
 function enter(plan,fresh){
  if(fresh){
   const side=coop.active()?(coop.host?-1:1):0
   p.set(side*1.35,1.65,4.45);yaw=side*(innerWidth<innerHeight?1.18:1.04);pitch=side?-.16:-.09;bob=step=0
  }
  room.update(plan)
  const grounds=listBuildings().find(b=>b.id===(plan.contract.building||'vesper'))
  current={...plan,grounds:grounds?.name||'St. Vesper'}
  $('#nextHunt').textContent=(grounds?grounds.name+'  /  ':'')+hunts[plan.contract.level||0].rank+(grounds?.id==='descent'?'  /  Three seals  /  ':'  /  Sealed orders  /  ')+entryNames[plan.entry]
  $('#funds').textContent='$'+plan.cash+'   ·   '+plan.points+' PT'
 coop.enter((grounds?grounds.name+'  /  ':'')+hunts[plan.contract.level||0].rank)
  guide.textContent=handheld?'Move on the left  ·  Look on the right':
   ['forward','left','back','right'].map(id=>keyName(k[id])).join(' ')+'   Move     /     Mouse   Look     /     '+keyName(k.stake)+'   Interact'
  if(lost){pause();return}
  live=true;last=performance.now();resize();lock();room.refresh();renderer.shadowMap.needsUpdate=true
  tick(last)
 }
 function tick(now){
  if(!live&&!speaker)return
  const dt=Math.min(.06,(now-last)/1000);last=now;t+=dt
  if(speaker){
   coop.animate(dt,p,yaw,pitch,true)
   staff.animate(t,portrait.position,speaker.id,t-spoken,duration,voiced?voice.amplitude():undefined)
   room.animate(t);lens.render(room.scene,portrait,empty,portrait,t,.25)
   frame=requestAnimationFrame(tick)
   return
  }
  const axis=(a,b)=>Number(keys.has(k[a]))-Number(keys.has(k[b]))
  yaw+=1.9*dt*axis('lookLeft','lookRight')
  pitch=clamp(pitch+dt*1.55*axis('lookUp','lookDown'),-1.48,1.46)
  const x=move.x+axis('right','left'),z=move.z+axis('back','forward')
  const sprint=controls.toggleSprint?latched:keys.has(k.sprint)||move.sprint
  const speed=dt*(sprint?5.55:3.12)/Math.max(1,Math.hypot(x,z)),X=p.x,Z=p.z
  walk(p,(x*Math.cos(yaw)+z*Math.sin(yaw))*speed,(z*Math.cos(yaw)-x*Math.sin(yaw))*speed)
  const dist=Math.hypot(X-p.x,Z-p.z)
  step+=dist;bob+=dist*4.36
  if(step>.88){sound(sprint?'step':'softStep');step=0}
  p.y=1.65+(pref.motion?.022*Math.sin(bob):0)
  cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld()
  slot=nearby(p,yaw)
  use.hidden=!slot;guide.hidden=!!slot||(!pref.fullHud&&t>4)
  if(slot){
   const str=(handheld?'':keyName(k.stake)+'   /   ')+keeperName(slot.id)+'  ·  '+slot.title
   if(use.textContent!==str)use.textContent=str
  }
  for(const {s,node,pos,keeper} of pins){
   pos.set(keeper.x,keeper.eye+.35,keeper.z).project(cam)
   node.hidden=s===slot||Math.abs(pos.x)>.87||Math.abs(pos.y)>.77||pos.z>1||pos.z<0||
    (s.id==='gate'&&p.z>1.5&&Math.abs(p.x)<2.2)
   if(!node.hidden)node.style.transform='translate(-50%,-100%) translate('+((pos.x+1)*innerWidth/2)+'px,'+((1-pos.y)*innerHeight/2)+'px)'
  }
  staff.animate(t,p);coop.animate(dt,p,yaw,pitch);room.animate(t);lens.render(room.scene,cam,empty,cam,t,.25)
  frame=requestAnimationFrame(tick)
 }
 function look(dx,dy){
  const speed=handheld?pref.sense/43*2.55/clamp(Math.min(innerWidth,innerHeight),300,570):pref.sense*.000051
  yaw-=dx*speed;pitch=clamp(pitch-dy*speed,-1.48,1.46)
 }
 function interact(){
  if(!live||!slot)return
  sound('ui');stop()
  speaker=staff.cast.find(o=>o.id===slot.id)
  hud.hidden=true
  dialogue.open(slot.id,{...current,guest:coop.lockedOut()})
  last=performance.now();resize();tick(last)
 }
 function finish(service){
  if(!speaker)return
  const {id}=speaker
  stop()
  if(service)visit(id)
  else enter(current,false)
 }
 function press(code){
  if(code===k.stake)return interact()
  if(code===k.pause)return pause()
  if(code===k.fullscreen)return fullscreen()
  if(code===k.sprint)latched=!latched
  keys.add(code)
 }
 use.onclick=interact;$('#refugePause').onclick=pause
 if(handheld)pad=bindTouch({canvas,pad:hud,controls:{stick:$('#refugeStick')},move,look,
  active:()=>live,actions:{sprint(){latched=!latched}}})
 addEventListener('keydown',e=>{
  if(speaker&&!e.repeat&&!e.metaKey&&e.code!=='Escape'&&inputCode(e.code)===k.stake&&!['Enter','Space'].includes(e.code)){
   e.preventDefault();finish(true);return
  }
  if(!live||e.defaultPrevented||e.metaKey||!Object.values(k).includes(inputCode(e.code)))return
  e.preventDefault();if(!e.repeat)press(inputCode(e.code))
 })
 addEventListener('keyup',e=>keys.delete(inputCode(e.code)))
 canvas.addEventListener('mousedown',e=>{
  if(!live||e.sourceCapabilities?.firesTouchEvents)return
  e.preventDefault()
  if(e.button===0&&slot)return interact()
  lock();press('Mouse'+e.button)
 })
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('mouseup',e=>keys.delete('Mouse'+e.button))
 addEventListener('mousemove',e=>{if(live&&(document.pointerLockElement===canvas||e.buttons))look(e.movementX,e.movementY)})
 document.addEventListener('pointerlockchange',()=>{
  if(!live)return
  if(document.pointerLockElement===canvas)locked=true
  else if(locked)pause()
 })
 addEventListener('blur',()=>{if(live)pause()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){voice.stop();if(live)pause()}})
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;if(speaker)finish(false);else if(live)pause()})
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;room.refresh()})
 addEventListener('resize',resize);globalThis.visualViewport?.addEventListener('resize',resize)
 function prepare(progress){
  p.set(0,1.65,4.45);cam.rotation.set(-.09,0,0,'YXZ')
  return lens.prepare(room.scene,cam,empty,cam,progress)
 }
 return {enter,stop,resize,armory,prepare}
}
