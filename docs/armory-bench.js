import * as T from './three.js'
import {guns,mods,alternate,modFor} from './gear.js'

const $=id=>document.getElementById(id)
export function bench(renderer,rack){
 const ui=$('inspection'),canvas=renderer.domElement,stage=new T.Scene()
 const camera=new T.PerspectiveCamera(30,1,.025,12),pivot=new T.Group()
 stage.background=new T.Color(0x25282a)
 stage.add(pivot,new T.HemisphereLight(0xfff3dc,0x91897e,1.65))
 function light(color,intensity,x,y,z){
  const l=new T.DirectionalLight(color,intensity)
  l.position.set(x,y,z);stage.add(l)
 }
 light(0xffddaf,3.7,-2,4,2)
 light(0xbcdfff,5,1,2,-3)
 light(0xffbe8a,1.35,3,-1,1)
 // Share the rack's buffers and textures. Transform only the inspection copies.
 const models=rack.map(item=>{
  const model=item.clone()
  model.scale.setScalar(1);model.position.z=.43;pivot.add(model)
  return model
 })
 let id,modified,kit,equip,drag,zoom,frame,bonuses
 function draw(){
  if(ui.hidden)return
  const aspect=canvas.clientWidth/canvas.clientHeight
  if(!Number.isFinite(aspect)||!aspect)return
  camera.aspect=aspect
  camera.position.z=Math.max(1.95,2.98/aspect)/zoom
  camera.updateProjectionMatrix()
  renderer.setRenderTarget(null);renderer.clear();renderer.render(stage,camera)
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 function reset(){
  pivot.rotation.set(id===1?.55:.21,Math.PI/2-.28,-.06,'XYZ')
  zoom=1;schedule()
 }
 function update(){
  const equipped=id===kit.primary&&modified===kit.modified
  const gun=guns[id],mod=mods[id],spec=modFor(id,modified)
  models.forEach((m,i)=>{m.visible=i===id})
  models[id].getObjectByName('Modification').visible=modified===true
  models[id].getObjectByName('Alternate').visible=modified===2
  $('benchType').textContent=modified?spec.label:gun.name
  const seconds=((spec.reload??gun.reload)*(1-bonuses.reload/100)).toFixed(2)
  $('benchNumbers').textContent=(spec.cap??gun.cap)+' loaded   /   '+Math.ceil((spec.stock??gun.stock)*(1+bonuses.extraAmmo/100))+' reserve   /   '+seconds+' s reload'
  $('benchNote').textContent=spec.desc
  $('benchMod').textContent=mod.name
  $('benchMod').setAttribute('aria-pressed',String(modified===true))
  $('benchAlt').textContent=alternate[id].name
  $('benchAlt').setAttribute('aria-pressed',String(modified===2))
  $('benchEquip').disabled=equipped
  $('benchEquip').textContent=equipped?'Equipped':'Equip primary'
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(id===i)))
  schedule()
 }
 function select(i){id=i;modified=kit.primary===id&&kit.modified;reset();update()}
 const tabs=guns.map((g,i)=>{
  const b=document.createElement('button')
  b.textContent=g.name;b.onclick=()=>select(i);$('benchTabs').append(b)
  return b
 })
 $('benchMod').onclick=()=>{modified=modified!==true;update()}
 $('benchAlt').onclick=()=>{modified=modified===2?false:2;update()}
 $('benchEquip').onclick=()=>{equip(id,modified);update()}
 $('benchReset').onclick=reset
 $('benchZoom').onclick=()=>{zoom=zoom===1?1.42:1;schedule()}
 canvas.addEventListener('pointerdown',e=>{
  if(ui.hidden||drag||e.button!==0)return
  canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}
 })
 canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  const speed=5/Math.min(canvas.clientWidth,canvas.clientHeight)
  pivot.rotation.y+=(e.clientX-drag.x)*speed
  pivot.rotation.x=T.MathUtils.clamp(pivot.rotation.x+(e.clientY-drag.y)*speed,-Math.PI,Math.PI)
  drag.x=e.clientX;drag.y=e.clientY;schedule()
 })
 canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===drag?.id)drag=null})
 return {
  open(load,bonus,apply){bonuses=bonus;kit=load;equip=apply;ui.hidden=false;select(kit.primary)},
  close(){ui.hidden=true;drag=null;cancelAnimationFrame(frame)},
  resize:schedule
 }
}
