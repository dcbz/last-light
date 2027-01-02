import {clear,walk,nearby,stations,piers,shelves} from './docs/refuge-plan.js'
import {assign,profile,inputCode} from './docs/controls.js'
import {lords,rollContract} from './docs/contracts.js'
import {kit as makeKit} from './docs/gear.js'
import {floorY} from './docs/layout.js'
import {entries,spots,spawns,inTorchlight,inLight,lightPath,sector,currentMap} from './docs/layout.js'
import {diagram} from './docs/plan.js'
import {readFileSync,writeFileSync,unlinkSync,readdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {report,attackSample,makeSoundBank} from './docs/report.js'
// Stabilize patrol choices and shot dispersion so failures can be replayed.
let simulationSeed=Number(process.env.LAST_LIGHT_SEED||917)
Math.random=()=>((simulationSeed=Math.imul(1664525,simulationSeed)+1013904223|0)>>>0)/4294967296
const mobile=process.argv.includes('--phone')
const {execFileSync}=await import('node:child_process')
execFileSync(process.execPath,['versions.mjs','--check'])
// Walk from the south aisle, past the map table, to each station. Check
// both the interaction cone and long steps across the solid footprints.
{
 const p={x:0,z:4.45}
 assert.equal(nearby(p,0),undefined)
 walk(p,0,-9)
 assert.ok(p.z>=1.25&&p.z<1.35)
 assert.equal(nearby(p,0)?.id,'plan')
 assert.equal(nearby(p,Math.PI),undefined)
 for(const b of [...stations,...piers,...shelves])assert.ok(!clear(b.x,b.z))
 for(const s of stations.slice(1)){
  const sign=Math.sign(s.x)||1,q={x:0,z:4.45}
  walk(q,sign*3,0)
  walk(q,0,(s.x?s.z:-5)-q.z)
  walk(q,s.x?s.x: -3,0)
  const yaw=-Math.sign(s.x)*Math.PI/2
  assert.ok(clear(q.x,q.z))
  assert.equal(nearby(q,yaw)?.id,s.id)
  assert.notEqual(nearby(q,yaw+Math.PI)?.id,s.id)
 }
}
const elements={},events={},captures=new Map()
class MockElement {
 style={setProperty(k,v){this[k]=v}}
 getContext(){return {quadraticCurveTo(){},createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillText(){},fillRect(){},
  measureText:()=>({width:960,actualBoundingBoxAscent:440}),getImageData:()=>({data:new Uint8ClampedArray(64)}),
  putImageData(){},save(){},restore(){},rotate(){},strokeRect(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}}}
 append(...kids){if(kids.length)this.child=kids[kids.length-1]}
 get lastElementChild(){return this.child??=new MockElement()}
 replaceChildren(...kids){if(kids.length)this.child=kids[kids.length-1]}
 closest(){return this}
 showModal(){};close(){};focus(){};remove(){};animate(){return {finished:Promise.resolve()}}
 add(){}
 dataset={}
 listeners={};hooks={};firstElementChild={style:{}};classList={add(){},remove(){},toggle(){}}
 get parentElement(){return this}
 getBoundingClientRect(){return {left:0,top:0,width:innerWidth,height:innerHeight}}
 scrollIntoView(){}
 addEventListener(type,f){(this.hooks[type]??=[]).push(f);this.listeners[type]=e=>{for(const g of this.hooks[type].slice())g(e)}}
 removeEventListener(type,f){const a=this.hooks[type];if(a){const i=a.indexOf(f);if(i>=0)a.splice(i,1)}}
 setAttribute(k,v){this[k]=v}
 setPointerCapture(id){captures.set(id,this)}
 hasPointerCapture(id){return captures.get(id)===this}
 releasePointerCapture(id){captures.delete(id)}
 pointer(type,id,x,y){
  this.listeners['pointer'+type]({pointerType:'touch',pointerId:id,clientX:x,clientY:y,preventDefault(){}})
 }
}
globalThis.document={createElement:()=>new MockElement,createElementNS:()=>new MockElement,querySelector:s=>elements[s]??=new MockElement,getElementById:s=>elements['#'+s]??=new MockElement,
 addEventListener(k,f){if(!handlers.has('doc:'+k))handlers.set('doc:'+k,new Set());handlers.get('doc:'+k).add(f)},
 removeEventListener(k,f){handlers.get('doc:'+k)?.delete(f)},
 pointerLockElement:null,querySelectorAll:()=>[],fonts:{load:()=>Promise.resolve([])},documentElement:new MockElement}
globalThis.matchMedia=()=>({matches:mobile})
globalThis.innerWidth=mobile?390:1600;globalThis.innerHeight=mobile?844:900;globalThis.devicePixelRatio=mobile?3:1
const handlers=new Map()
globalThis.addEventListener=(k,f)=>{if(!handlers.has(k))handlers.set(k,new Set());handlers.get(k).add(f);events[k]=f}
globalThis.removeEventListener=(k,f)=>handlers.get(k)?.delete(f)
const liveFrames=new Map()
globalThis.cancelAnimationFrame=id=>liveFrames.delete(id)
globalThis.window=globalThis
globalThis.Option=class{constructor(t,v){this.text=t;this.value=v}}
const storage=new Map()
globalThis.localStorage={getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)}
let cb,cbId=0,now=performance.now(),failedDraws=0,interrupt=false
for(const kind of ['wings','shriek']){
 const samples=attackSample(32000,kind)
 assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
 assert(samples.some(v=>Math.abs(v)>.05))
}
// Safari rejects non-finite Web Audio times. Exercise the real cue code
// even in the headless simulation, including climb with its omitted delay.
let sources=0,filters=0
const pacePans=[]
const checkTime=t=>assert(Number.isFinite(t)&&t>=.75,'Invalid audio time '+t)
const schedule=(value,t)=>{assert(Number.isFinite(value));checkTime(t)}
const param={setValueAtTime:schedule,exponentialRampToValueAtTime:schedule}
const node=()=>({
 frequency:param,gain:param,playbackRate:{},connect(dest){return dest},
 start(t=.75){checkTime(t);sources++},stop:checkTime
})
const bank=makeSoundBank({
 currentTime:.75,createBuffer(){return {copyToChannel(){}}},
 createBufferSource:node,createGain:node,createOscillator:node,
 createStereoPanner(){const pan={};pacePans.push(pan);return {...node(),pan}},
 createBiquadFilter(){filters++;return node()}
},{},{})
for(const kind of ['wings','shriek'])bank(kind)
assert.equal(sources,2)
bank('climb')
assert.equal(filters,1)
for(const kind of ['bellDrag','drip','guard','dodge','drawSword','sweep','poke','shadowSlip','shadowTell','shadowCut','rakeWind','bloodCall','quakeWind','bloodRush','bell','choir','bless','cantor','escape','ash','curse','wardBreak','broodCall','stormCall','thunderclap','pulse','pursuit','draw','shot','revolver','smg','shotgun','brass','hull','glass','stake','bow','impact','timber','confirm','nock','ui','start','hit','reload','burn','pain','growl','step','softStep','slide','land','thud','claw','recoil','strideL','strideR','push','paceL','paceR','torch']){
 const before=sources;bank(kind);assert(sources>before)
}
bank('paceL',{distance:6,pan:-.8})
bank('paceR',{distance:4,pan:.75})
assert(pacePans.at(-2).value<-.5&&pacePans.at(-1).value>.5)
console.log('Web Audio scheduling passed for every cue, including the no-delay climb')
globalThis.requestAnimationFrame=f=>{const id=++cbId;liveFrames.set(id,f);cb=(...a)=>{liveFrames.delete(id);f(...a)};return id}
globalThis.makeRenderer=(opts)=>({domElement:(opts&&opts.canvas)||new MockElement(),shadowMap:{},setRenderTarget(){},getPixelRatio(){return 1},setPixelRatio(){},setSize(){},clear(){},clearDepth(){},dispose(){},forceContextLoss(){},render(scene){if(failedDraws>0){failedDraws--;throw Error("Test display interruption")}scene.updateMatrixWorld()}})
const {handling}=await import('./docs/handling.js')
const {bats}=await import('./docs/bats.js')
const {V}=await import('./docs/scene.js')
function verifySurfaces(scene,expected){
 const root='assets/'+(mobile?'mobile/':'')+'prop-'
 const found=new Set()
 scene.traverse(o=>{
  const m=o.material,file=m?.map?.userData.path
  if(!file?.includes('prop-'))return
  assert(file.startsWith(root),file)
  const name=file.slice(root.length,-5)
  found.add(name)
  assert.equal(m.map.colorSpace,'srgb')
  assert.equal(m.normalMap.userData.path,root+name+'-n.webp')
  assert.equal(m.roughnessMap.userData.path,root+name+'-orm.webp')
  assert.equal(m.aoMap,m.roughnessMap)
  if(['patina','binding','folio'].includes(name))assert.equal(m.metalnessMap,m.roughnessMap)
  for(const t of [m.map,m.normalMap,m.aoMap]){
   assert(t.userData.shared&&existsSync('docs/'+t.userData.path))
   if(t!==m.map)assert.equal(t.colorSpace,'')
  }
  assert(o.geometry.attributes.uv.array.every(Number.isFinite))
  if(name==='memorial')assert.equal(o.geometry.index.count%3,0)
 })
 for(const name of expected)assert(found.has(name),'missing prop surface '+name)
}
{
 const {chapterHouse}=await import('./docs/chapter-house.js')
 const {Box3}=await import('./docs/three.js')
 const {guns}=await import('./docs/gear.js')
 const {scene,rack}=chapterHouse()
 verifySurfaces(scene,['patina','binding','leaves','folio','wax'])
 // Compare the front silhouettes in the wall plane, ignoring hidden mods.
 assert.equal(rack.length,guns.length)
 scene.updateMatrixWorld(true)
 const bounds=rack.map(gun=>{
  const box=new Box3()
  gun.traverseVisible(part=>{if(part.isMesh)box.expandByObject(part,true)})
  assert(!box.isEmpty())
  box.min.x=box.max.x=0
  return box.expandByScalar(.02)
 })
 for(const [i,box] of bounds.entries())for(let j=0;j<i;j++){
  assert(!box.intersectsBox(bounds[j]),guns[i].name+' too close to '+guns[j].name+' on the armory wall')
 }
 console.log('Armory wall clearance passed for all five weapons')
 console.log('Chapter house PBR materials, atlas paths and texture channels passed')
}
{
 const {illumination,skylight}=await import('./docs/illumination.js')
 const {Scene,ShaderLib,MeshStandardMaterial,Mesh}=await import('./docs/three.js')
 // Daylight reaches further through the open door than through its jambs.
 assert.ok(skylight(24,4.5)>skylight(24,2)+.4)
 assert.ok(skylight(18,4.5)>.95&&skylight(31,4.5)<.02)
 assert.ok(skylight(31,10)>.95&&skylight(12,-32)<.06)
 for(const [z,x0,x1] of [[4.5,18,31],[-20,14,28],[-32,12,30]]){
  for(let x=x0;x<x1;x+=.05)assert.ok(Math.abs(skylight(x,z)-skylight(x+.05,z))<.014)
 }
 const test=new Scene(),lamp={x:0,y:2,z:0,r:6,flame:[0,2,0]}
 const mask=illumination(test,[lamp],[{x:2,z:0,w:.36,d:1,h:4}])
 assert.equal(lamp.visible(1,0),1)
 assert.equal(lamp.visible(3,0),0)
 assert.equal(lamp.visible(3,3),1)
 const m=new MeshStandardMaterial(),shader={uniforms:{},fragmentShader:ShaderLib.standard.fragmentShader}
 test.add(new Mesh(undefined,m));mask.prepare();mask.prepare()
 m.onBeforeCompile(shader)
 assert.equal(shader.uniforms.lightField.value,test.userData.lightField)
 assert.match(shader.fragmentShader,/directLight.color \*= area.g/)
 assert.match(shader.fragmentShader,/texture2D\(lampShadow/)
 console.log('Local daylight, both doorways, fire occlusion and shader bindings passed')
}
{
 const {lightning}=await import('./docs/storm.js')
 const {weatherSamples,weatherRate}=await import('./docs/weather-audio.js')
 const samples=weatherSamples()
 for(const [channels,seconds] of [[samples.rain,6],[samples.thunder,4]]){
  assert.equal(channels.length,2)
  for(const c of channels){
   assert.equal(c.length,seconds*weatherRate)
   assert(c.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
   assert(c.some(v=>Math.abs(v)>.1))
  }
 }
 for(const hz of [20,60,120]){
  const strike=lightning(),flashes=[],rolls=[]
  let previous=0
  for(let frame=0;frame<60*hz;frame++){
   const t=frame/hz
   const {intensity}=strike(t,true,kind=>{assert.equal(kind,'thunder');rolls.push(t)})
   assert(intensity>=0&&intensity<=1)
   if(intensity>0&&!previous)flashes.push(t)
   previous=intensity
  }
  assert(flashes.length>=4)
  for(const [i,t] of flashes.entries()){
   if(i)assert(t-flashes[i-1]>8)
   if(t<58)assert(rolls[i]-t>.5&&rolls[i]-t<1.8)
  }
  // Rewinding for a new assault cancels pending strikes and their echoes.
  const silence=()=>assert.fail('Unexpected thunder on restart')
  for(const t of [0,3.12,3.21,0,1])assert.equal(strike(t,false,silence).intensity,0)
 }
 console.log('Storm timing, restart, flash setting and stereo samples passed')
}
{
 // Exercise the real post-processing order with both cameras and quality tiers.
 // The weapon must never contribute to the depth buffer used for the mist.
 const {film}=await import('./docs/film.js')
 const {PerspectiveCamera,Scene}=await import('./docs/three.js')
 const world=new Scene(),rig=new Scene(),pref={quality:1},renderer=makeRenderer()
 const {illumination,lampCount}=await import('./docs/illumination.js')
 const {PointLight}=await import('./docs/three.js')
 const lighting=illumination(world,[{x:0,y:2,z:0,r:6,flame:[0,2,0]}],[])
 const lamps=Array.from({length:lampCount},()=>new PointLight(0xffb053,14,8))
 lamps[0].position.set(1,2,3)
 lighting.project([],lamps)
 const order=[],blur=[]
 let target,worldDepth,air,grade
 renderer.extensions={has:()=>true}
 renderer.setRenderTarget=t=>{target=t}
 renderer.clearDepth=()=>order.push('clear')
 renderer.render=o=>{
  if(o.isScene&&o!==rig){worldDepth=target.depthTexture;order.push('world')}
  else if(o===rig)order.push('weapon')
  else if(o.material.uniforms.depthMap){
   air=o.material.uniforms
   assert(worldDepth&&air.depthMap.value===worldDepth)
   assert.notEqual(target.depthTexture,worldDepth)
   order.push('mist')
  }else if(o.material.uniforms.threshold){
   assert.notEqual(o.material.uniforms.source.value,target.texture)
   blur.push(target)
  }else if(o.material.uniforms.halo)grade=o.material.uniforms
 }
 const lens=film(renderer,pref)
 for(const [quality,near,far,dark] of [[1,.04,65,0],[.75,.025,2000,1]]){
  const eye=new PerspectiveCamera(71,16/9,near,far)
  pref.quality=quality;order.length=blur.length=0
  lens.resize(960,540);lens.render(world,eye,rig,eye,12,dark)
  assert.deepEqual(order,['world','mist','clear','weapon'])
  assert.equal(air.occlusion.value,!mobile&&quality>=1)
  assert.equal(air.scatter.value,quality>=1)
  assert.equal(air.lampTiles.value,world.userData.lampMist.shadows)
  assert.equal(air.lampCenter.value[0].y,2)
  assert(air.lampFlux.value[0].r>air.lampFlux.value[0].b)
  assert.deepEqual(blur.map(t=>t.width),quality>=1?[240,240,80,80]:[])
  if(quality>=1){
   assert.equal(grade.glowTex.value,blur[1].texture)
   assert.equal(grade.halo.value,blur[3].texture)
  }else assert.equal(grade.strength.value,0)
  assert.equal(air.darkness.value,dark)
  assert.equal(air.viewWorld.value,eye.matrixWorld)
  for(const depth of [.1,1.6,15,35]){
   const z=new V(0,0,-depth).project(eye).z,m=air.inverseLens.value.elements
   assert(Math.abs(1/(m[11]*z+m[15])-depth)<.00001)
  }
 }
 lens.render(new Scene(),new PerspectiveCamera(),rig,new PerspectiveCamera(),13)
 assert(!air.scatter.value&&air.lampTiles.value===air.mist.value)
 // Only the second hunter gets an extra depth pass. The rim must be
 // composited after the fog and before the local weapon at both tiers.
 const beforeOutline=simulationSeed
 const {Mesh,BoxGeometry}=await import('./docs/three.js')
 const part=new Mesh(new BoxGeometry()),eye=new PerspectiveCamera(71,16/9,.04,65)
 part.userData.silhouette=[part]
 world.userData.partner=part
 const render=renderer.render
 let exposed
 renderer.render=(o,c)=>{
  if(o.isScene&&o!==world&&o!==rig){
   assert.notEqual(target.depthTexture,worldDepth)
   assert.equal(o.children.length,1)
   assert.equal(o.children[0].matrixWorld,part.matrixWorld)
   order.push('partner')
  }else if(o.material?.uniforms?.body){
   assert.equal(o.material.uniforms.walls.value,worldDepth)
   assert.notEqual(o.material.uniforms.body.value,worldDepth)
   exposed=o.material.uniforms.exposed.value
   order.push('outline')
  }else render(o,c)
 }
 for(const [quality,x,visible] of [[1,0,true],[.75,0,true],[1,0,false],[1,30,true]]){
  order.length=0;pref.quality=quality
  part.visible=visible;part.position.set(x,0,-7);part.updateMatrixWorld()
  lens.render(world,eye,rig,eye,14)
  assert.deepEqual(order,['world','mist',...(visible&&!x?['clear','partner','outline']:[]),'clear','weapon'])
 }
 // A clear view up close leaves only a hint. Range restores the
 // original rim even with bloom off. The mask still runs behind cover.
 for(const quality of [1,.75]){
  pref.quality=quality
  const strength=(x,z)=>{
   exposed=undefined
   part.position.set(x,0,z);part.updateMatrixWorld()
   lens.render(world,eye,rig,eye,14)
   return exposed
  }
  const close=strength(0,-2),middle=strength(0,-8)
  assert(close>0&&close<.03)
  assert(middle>close&&middle<1)
  assert(Math.abs(strength(4,-Math.sqrt(48))-middle)<1e-6)
  assert.equal(strength(0,-15),1)
 }
 simulationSeed=beforeOutline
 console.log('Shadowed mist, bloom, camera depth, co-op outline, weapon separation and quality changes passed')
}
{
 const {floodwater,reflectedView}=await import('./docs/floodwater.js')
 const {floodLevel,floorY,lockPlates,floors}=await import('./docs/abbessberg.js')
 assert(floodLevel>.32&&floodLevel<.46)
 for(const [x,z] of [[24,-5.67],...lockPlates,[11,-12],[44.5,-3]])assert(floorY(x,z)>floodLevel+.08)
 assert(floorY(10.4,-28)>0&&floorY(10.4,-28)<floodLevel)
 assert(floorY(49.9,-3)===0&&floorY(44.5,-3)>1.5)
 const {Scene,PerspectiveCamera,PointLight,ShaderLib}=await import('./docs/three.js')
 const {film}=await import('./docs/film.js')
 const cam=new PerspectiveCamera(71,1.8,.04,65),mirror=new PerspectiveCamera()
 cam.position.set(10,1.65,1);cam.rotation.set(-.29,-.17,.036,'YXZ')
 assert(reflectedView(cam,mirror))
 assert(Math.abs(mirror.position.y+cam.position.y-2*floodLevel)<1e-6)
 for(const x of [9,11,13]){
  const point=new V(x,floodLevel,-4),a=point.clone().project(cam),b=point.clone().project(mirror)
  assert(Math.abs(a.x-b.x)<1e-6&&Math.abs(a.y+b.y)<1e-6)
  assert(Math.abs(b.z+1)<1e-6)
  assert(point.clone().setY(-.1).project(mirror).z< -1)
  assert(point.clone().setY(1).project(mirror).z> -1)
 }
 const world=new Scene(),rig=new Scene(),pref={quality:1}
 const renderer=makeRenderer(),lamps=[new PointLight()]
 const tick=floodwater(world,lamps),water=world.children[0].material
 assert.equal(world.children.length,floors.length)
 for(const plane of world.children){
  assert.equal(plane.position.y,floodLevel)
  const {basin,position}=plane.geometry.attributes
  assert(basin.count===position.count&&basin.count>50)
 }
 const foot=new V(5,1.65,-7),rings=water.uniforms.rings.value
 tick(0,foot);foot.x++;tick(.2,foot)
 assert(rings.some(v=>v.z===.2&&v.x===6))
 foot.set(11,2.7,-12);tick(.3,foot);foot.z++;tick(.5,foot)
 assert(!rings.some(v=>v.z>=.3),'dry landing made a wake')
 world.userData.flooded=true
 let captures=0,target,buffer
 renderer.extensions={has:()=>true}
 renderer.shadowMap.autoUpdate=true
 renderer.setRenderTarget=t=>{target=t}
 renderer.render=(o,c)=>{
  if(o===world&&c!==cam){
   captures++;buffer=target
   assert(!water.visible&&!renderer.shadowMap.autoUpdate)
  }
 }
 const lens=film(renderer,pref)
 lens.resize(1200,700)
 function frame(t){tick(t);lens.render(world,cam,rig,cam,t)}
 frame(1);frame(1.01)
 assert.equal(captures,mobile?0:1)
 assert.equal(water.uniforms.reflecting.value,!mobile)
 if(!mobile){
  assert.equal(buffer.width,528)
  assert(water.visible&&renderer.shadowMap.autoUpdate)
  pref.quality=1.5;frame(1.02)
  assert.equal(buffer.width,804)
  assert.equal(captures,2)
 }
 pref.quality=.75;frame(2);assert(!water.uniforms.reflecting.value)
 pref.quality=1;cam.rotation.x=1.35;frame(3)
 assert(!water.uniforms.reflecting.value)
 cam.rotation.x=0;renderer.xr={isPresenting:true};frame(4)
 assert.equal(captures,mobile?0:2)
 water.dispose();assert.equal(water.uniforms.reflection.value,null)
 const {vampire}=await import('./docs/coven.js')
 const {illumination}=await import('./docs/illumination.js')
 const face=vampire(world,0).face,other=vampire(world,1).face,{mask}=face
 const {facial,position}=mask.geometry.attributes
 assert.equal(facial.count,position.count)
 for(const sample of facial.array)assert(sample>=0&&sample<=1)
 for(const channel of ['getX','getY','getZ']){
  assert(Math.max(...Array.from({length:facial.count},(_,i)=>facial[channel](i)))>.53)
 }
 illumination(world,[],[]).prepare()
 const shader={...ShaderLib.standard,uniforms:{}}
 mask.material.onBeforeCompile(shader)
 const second={...ShaderLib.standard,uniforms:{}}
 other.mask.material.onBeforeCompile(second)
 assert.equal(shader.uniforms.sight.value,face.sight)
 assert.equal(second.uniforms.sight.value,other.sight)
 assert.notEqual(face.sight,other.sight)
 assert(!shader.uniforms.irisTint.value.equals(second.uniforms.irisTint.value))
 for(const bit of ['eyeLight','cavity','sight.z','tissue.x','tissue.y','tissue.z','through*through','bodyShadow','ashLine'])
  assert(shader.fragmentShader.includes(bit),'missing skin shader component '+bit)
 console.log('Water reflection alignment, clipping, budgets, fallback, disposal and facial shading passed')
}
{
 // A previous release of the AI calls fly without the optional path bend.
 // Replaying that call used to throw on the first frame of every swarm.
 const flock=bats({add(){}},mobile)
 const pos=flock.cloud.geometry.attributes.position.array
 const from=new V(0,1,2),to=new V(3,4,8)
 for(const u of [0,.1,.5,.8,1]){
  flock.fly(1.9,u,from,to,1.24)
  const previous=pos.slice()
  assert(previous.every(Number.isFinite))
  flock.fly(1.9,u,from,to,1.24,new V())
  assert.deepEqual(pos,previous)
 }
 console.log('Cached five-argument swarm calls and current flight paths agree')
}
for(let i=0;i<3;i++){
 const [left,right]=report(32000,i)
 assert.notDeepEqual(left,right)
 for(const ch of [left,right]){
  const rms=(a,b)=>Math.sqrt(ch.slice(a,b).reduce((s,v)=>s+v*v,0)/(b-a))
  assert(ch.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
  assert(rms(0,800)>.17&&rms(4800,9600)>.003&&rms(43500,45000)<.002)
 }
}
for(const rate of [30,60,120]){
 const motion=handling()
 const base=motion.cone(0,0)
 for(let shot=0;shot<5;shot++){
  motion.impulse(false,0)
  for(let frame=0;frame<Math.round(rate*.092);frame++)motion.tick(1/rate,false,false,0)
 }
 assert(motion.lift>.06&&motion.cone(0,0)>base*2)
 assert(motion.cone(1,0)<motion.cone(0,0)*.12)
 for(let frame=0;frame<rate;frame++)motion.tick(1/rate,false,false,0)
 assert(Math.abs(motion.lift)<.0001&&Math.abs(motion.drift)<.0001&&motion.kick<.0001)
}
console.log('Recoil and recovery at 30, 60 and 120 Hz, ADS spread and stereo report envelopes passed')
const code=readFileSync('docs/game.js','utf8')
 .replace(/new T\.WebGLRenderer\((\{[^}]*\})\)/,'globalThis.makeRenderer($1)')
 .replace('return {start,pause,resume,stop,destroy,resize,building:()=>builtAs,set invulnerable(v){invulnerable=!!v}}', 'return {start,pause,resume,stop,destroy,resize,building:()=>builtAs,set invulnerable(v){invulnerable=!!v},cut,cane,sword,trigger,aimInput,flier,cult,partnerGear,tickEnemy,cases,waves,drops,grip,grab,triggerTrap,aimDir,blood,stride,gear,damage,useGear,horde,sun,moveBy,moveHunter,arsenal,weaponMotion,water,stake,cast,splash,closeTarget,wound,blade,mission,hunters,view,open,flow,field,walkable,idx,cx,cz,colliders,navigate,breach,scene,rig,monsters,hero,shutters,fire,cam,change,traps,breaches,deploy,keys,kill,stats:()=>stats,params:()=>({ammo,reserve,shield,hp,trapCount,flasks,weaponId,playing}),aim(x,y,z){cam.lookAt(x,y,z);yaw=cam.rotation.y;pitch=cam.rotation.x},aimHit}')
writeFileSync('docs/test-module.mjs',code)
// main.js deployed through the same stub renderer: its game.js imports resolve
// to the test module, optionally through the GPU-failure injector below.
writeFileSync('docs/test-main.mjs',readFileSync('docs/main.js','utf8')
 .replace(/import\('\.\/game\.js'\)/g,"(globalThis.__gameModule??=import('./test-module.mjs'))"))
try{
const {createGame}=await import('./docs/test-module.mjs')
let result,pauses=0
const controls=profile(mobile),calls=[],settings={quality:1,motion:true,sense:43}
 // Test the new wings using the live navigation grid and combat targets.
 for(const ground of ['vesper','abbessberg','graveyard']){
  const L=await import('./docs/layout.js')
  L.useBuilding(ground)
  let partner
  const game=createGame({controls,pref:settings,sound(){},finish(){},onPause(){},hunt:{ally:()=>partner,pump(){}}})
  const {mission:m,hero,horde}=game
  const contract={...rollContract(null,()=>.25,ground),level:0,building:ground,seed:22}
  const start=()=>game.start(L.entries[1],{...makeKit(0),contract},[])
  start()
  game.flow(hero)
  const tick=(n=1)=>{for(let i=0;i<n;i++)m.tick(.05,i*.05)}
  function stand(x,z){
   assert(game.open(x,z,.34)&&game.field[game.idx(x,z)]<9999,'Unreachable '+ground+' site '+[x,z])
   hero.set(x,1.65+L.floorY(x,z),z)
  }
  const q=m.state.journey
  assert(q?.locked&&L.names.length===(ground==='abbessberg'?9:8))
  if(ground==='abbessberg'){
   const before=m.goal()[0]
   stand(-5,-10.5);tick(2)
   assert.equal(m.goal()[0],before,'Entering Thornwood redirected the hunt to the pumps')
  }
  for(const [x,z] of L.spots.slice(-7))stand(x,z)
  for(const s of game.cases.sites.slice(6))stand(s.x,s.z)
  for(const p of L.graves.slice(6).flat())stand(p.x,p.z)
  const treasure={vesper:[83,5],graveyard:[38,32],abbessberg:[4,28]}[ground]
  stand(...treasure);tick(2);assert.equal(game.stats().seals,1)
  function shoot(kind){
   const targets=m.targets.filter(o=>o.kind===kind)
   assert.equal(targets.length,3)
   for(const o of targets){
    assert(o.g.visible)
    const p=o.g.position
    if(kind==='lens')stand(70,-1)
    else stand(p.x+2,p.z)
    game.aim(...p.toArray())
    assert(game.aimHit().target===o,'Unshootable '+kind+' at '+p.toArray())
    m.shatter(o)
   }
  }
  if(ground==='vesper'){
   // Keep the arched ceiling above the walkable chapel aisle.
   const {Raycaster}=await import('./docs/three.js')
   game.scene.updateMatrixWorld()
   const ray=new Raycaster(new V(57,1.65,-1),new V(1,0,0),0,13)
   const masonry=game.scene.children.flatMap(o=>{
    const meshes=[]
    o.traverseVisible(m=>{if(m.isMesh&&m.material.color?.getHex()===0x978e83)meshes.push(m)})
    return meshes
   })
   assert(masonry.length&&!ray.intersectObjects(masonry,false).length,'Chapel arches obstruct the aisle')
   stand(64,-22);tick()
   assert.equal(q.markers.length,1)
   partner={x:78,y:1.65,z:-12,down:true};tick()
   assert.equal(q.markers[0].map,'Chart')
   partner.down=false;tick();partner=null
   assert.equal(q.markers[0].map,'Orrery')
   stand(70,-1);tick(16);shoot('lens')
  }else if(ground==='abbessberg'){
   stand(11,5);tick(40)
   assert.equal(q.markers.length,2)
   stand(11,26);tick(81)
   assert.equal(q.markers.length,1)
   stand(11,5);tick(81)
   assert(q.markers[0].p.y>1.3,'Choir bell is buried under the sanctuary')
   stand(30,27);tick()
   assert.equal(q.markers[0].map,'Hunt')
   tick(560)
   assert(horde.crowd.filter(e=>e.live&&L.sector(e.g.position.x,e.g.position.z)===7).length<=6,
    'Repeated hunt summons should only top up a small local pack')
   for(let i=0;i<10;i++){
    const e=horde.spawn(30,13)
    assert(e);horde.drop(e,'hit')
   }
   tick()
  }else{
   stand(-5,28);tick();stand(-5,32);tick(12)
   assert.match(m.goal()[0],/Return/)
   for(let i=0;i<450&&q.markers[0].map==='Spirit';i++){
    const p=q.markers[0].p
    stand(p.x,p.z);tick()
   }
   shoot('fire');stand(30,31);tick()
  }
  assert(!q.locked,ground+' ward never broke')
  start();assert(m.state.journey.locked&&game.stats().seals===0)
  // Six Knocks is optional. Visit each new site via the real flood
  // grid and test timing, contested plates and actual weapon sightlines.
  const echo=m.echo,lead=m.state.echo
  const visit=()=>{stand(lead.point.x,lead.point.z);tick()}
  assert.equal(echo.snapshot()[0],0)
  visit()
  assert.equal(echo.snapshot()[0],1,ground)
  if(ground==='vesper'){
   tick(410)
   assert.equal(echo.snapshot()[0],0,'Time up must allow another attempt')
   stand(58,-22);tick();visit()
   for(let i=0;i<3;i++)visit()
  }else if(ground==='abbessberg'){
   visit()
   const blocker=horde.spawn(hero.x,hero.z)
   assert(blocker)
   const before=echo.snapshot()[1]
   tick(30)
   assert.equal(echo.snapshot()[1],before)
   horde.drop(blocker,'hit');tick(100)
   assert.equal(echo.snapshot()[0],2)
   for(let i=0;i<2;i++){visit();tick(100)}
  }else{
   m.shatter(echo.targets[2]);tick(7)
   assert.equal(echo.snapshot()[0],1)
   for(const i of [0,0,2,2,1,1]){
    const o=echo.targets[i]
    assert(o.g.visible)
    game.aim(...o.g.position.toArray())
    assert.equal(game.aimHit().target===o,true,'Blocked bell '+i)
    const step=echo.snapshot()[0]
    m.shatter(o);m.shatter(o);tick(7)
    assert.equal(echo.snapshot()[0],step+1,'Single shot must count once')
   }
  }
  assert(lead.done&&!lead.point&&m.state.journey.locked)
  tick(20);assert.equal(game.stats().seals,1)
  start();assert(!m.state.echo.done&&game.stats().seals===0)
  console.log(ground,'Six Knocks field encounter passed')
  // Cross real scenery in each building, including a below-grade coffin.
  // Keep the two-dimensional walk mask solid to everyone else.
  const saved=simulationSeed
  horde.ambient=false
  const dt=mobile?1/30:1/60
  const tests=ground==='vesper'?[['pew',2.18,7.5]]:ground==='abbessberg'?[['bench',26,-3.5]]:
   [['tomb',8,3],['coffin',6,-26],['headstone',10,5]]
  for(const [kind,x,z] of tests){
   const c=game.colliders.find(o=>o.kind===kind&&o.x===x&&o.z===z)
   const dx=+(c.w<c.d),dz=1-dx,depth=Math.min(c.w,c.d),base=L.floorY(x,z)
   hero.set(x+dx*(depth+1.5),base+1.65,z+dz*(depth+1.5))
   horde.reset()
   const runner=horde.spawn(x-dx*(depth+.7),z-dz*(depth+.7))
   runner.age=1;runner.surge=5
   const p=runner.g.position
   let over=false,hand=false
   for(let frame=0;frame<2/dt;frame++){
    horde.tick(dt,{building:'choir'})
    if(!runner.climb)break
    assert(!runner.swing)
    if(!game.open(p.x,p.z,.24)){
     assert(p.y>=c.h-.001,kind+' penetration')
     over=true
    }
    if(runner.limbs.some(l=>Math.abs(l.hand.y-c.h)<.09&&Math.abs((l.hand.x-x)*dx+(l.hand.z-z)*dz+depth)<.22))hand=true
   }
   assert(over&&hand&&!runner.climb&&game.open(p.x,p.z,.3)&&p.y===base&&
    (p.x-x)*dx+(p.z-z)*dz>depth,kind+' climb failed '+[over,hand,...p.toArray()])
  }
  if(ground==='vesper'){
   // A runner that reached melee can still fall behind. The host cannot
   // silently retire it while the other seat has a clear sightline.
   horde.reset()
   hero.set(0,1.65,10)
   const survivor=horde.spawn(0,9)
   survivor.age=1;survivor.surge=.1
   for(let i=0;i<12;i++)horde.tick(.05,{building:'choir'})
   assert(!survivor.surge&&survivor.live)
   partner={x:0,y:1.65,z:10,hp:100}
   hero.set(70,1.65,-1)
   for(let i=0;i<180;i++)horde.tick(.05,{building:'choir'})
   assert(survivor.live)
   partner=null
   for(let i=0;i<200;i++)horde.tick(.05,{building:'choir'})
   assert(!survivor.live&&!survivor.fall,'Lost runners must retire without kill credit or a corpse')
   // Place the exact same rig on a real nave wall, a pew and open paving.
   hero.set(16,1.65,3)
   horde.reset()
   const idle=(x,z,drag)=>{
    const e=horde.spawn(x,z)
    e.track=0;e.age=2;e.drag=drag
    return e
   }
   const wall=idle(8.85,-8,.4),pew=idle(2.18,-6.48,.3)
   const seated=idle(0,6.2,.23),prone=idle(0,-9.75,.84)
   function advanceHorde(seconds){
    for(let i=0;i<seconds/dt;i++)horde.tick(dt,{building:'choir'})
   }
   advanceHorde(3)
   for(const [i,e] of [wall,pew,seated,prone].entries()){
    assert(e.rest?.kind===i+1&&e.rest.weight===1,'idle pose '+i+' '+JSON.stringify([e.rest?.kind,e.rest?.weight,e.rest?.support?.kind,e.g.position]))
    assert(game.open(e.g.position.x,e.g.position.z,.245))
   }
   assert(Math.abs(wall.head.x-9.68)<.21&&wall.rest.support.kind==='wall')
   const hand=pew.limbs[pew.side===1?1:0].hand
   assert(Math.abs(hand.y-1)<.09&&Math.abs(hand.z+7.12)<.11&&pew.rest.support.kind==='pew')
   assert(seated.head.y<1&&prone.head.y<.4&&seated.limbs.some(l=>l.knee.y>.35))
   const {Ray}=await import('./docs/three.js')
   const ray=new Ray(prone.head.clone().add(new V(0,1,0)),new V(0,-1,0))
   assert.equal(horde.trace(ray,2)?.zone,'head')
   ray.origin.copy(prone.chest);ray.origin.y++
   assert.equal(horde.trace(ray,2)?.zone,'body')
   partner={x:0,y:1.65,z:4,hp:100}
   advanceHorde(.6)
   assert(!seated.rest&&seated.head.y>1&&wall.rest&&prone.rest)
   partner=null
   horde.hear(new V(0,1.65,-8),6)
   advanceHorde(.55)
   assert(!prone.rest&&!pew.rest&&wall.rest)
   horde.rally()
   // A regular alarm only recruits ambient drifters.
   assert(!wall.surge)
   wall.surge=4
   advanceHorde(.4)
   assert(!wall.rest&&wall.pace>0)
   // A shove interrupts the crossing without dropping the runner inside the pew.
   const {shove}=await import('./docs/shove.js')
   hero.set(2.18,1.65,8.9)
   horde.reset()
   const vault=horde.spawn(2.18,6.45)
   vault.age=2;vault.surge=4
   for(let i=0;i<.4/dt;i++)horde.tick(dt,{building:'choir'})
   assert(vault.climb&&vault.g.position.y>.8)
   const push=shove({hero,horde,hunters:game.hunters,moveBy:game.moveBy,enemies:[],sound(){}})
   push.start();push.tick(.12)
   for(let i=0;i<.3/dt;i++)horde.tick(dt,{building:'choir'})
   assert(!vault.climb&&vault.stun>0&&vault.g.position.z<7&&game.open(vault.g.position.x,vault.g.position.z))
   // An occupied landing keeps the next runner on the walking field.
   horde.reset()
   const guard=horde.spawn(2.18,8.5),waiting=horde.spawn(2.18,6.45)
   guard.age=waiting.age=2;guard.stun=2;waiting.surge=4
   horde.tick(dt,{building:'choir'})
   assert(!waiting.climb)
   hero.set(0,1.65,12)
   horde.reset()
   const front=horde.spawn(0,7),rear=horde.spawn(0,6.34),third=horde.spawn(0,5.49)
   for(const e of [front,rear,third]){e.age=2;e.surge=4}
   front.down=front.stun=1
   rear.pace=1;rear.vz=4
   let reacted=false,braced=false
   for(let i=0;i<1.4/dt;i++){
    horde.tick(dt,{building:'choir'})
    if(rear.trip){
     assert(!rear.swing)
     braced||=rear.limbs.some(l=>l.hand.y<.14)
    }
    reacted||=!!third.trip
   }
   assert(braced&&reacted&&!rear.trip&&rear.live&&rear.hp===2,'A trip must propagate locally, then recover')
  }
  // The Witchlight is optional. Exercise each actual shot lane, the
  // shared charge, wrong-side fire, one-time reward and a fresh timeout.
  start()
  const {trial}=m,lamp=trial.target,at=lamp.g.position
  assert(lamp.g.visible&&m.state.witchlight.equals(at))
  assert(!m.targets.includes(lamp),'missed shots must not auto-assist into an optional trial')
  const enter=p=>hero.set(p.x,1.65+L.floorY(p.x,p.z),p.z)
  enter(at);hero.x-=1.8
  assert.match(trial.hint(),/gold seal/,ground+" sightline "+[...hero.toArray(),game.open(hero.x,hero.z,.35),...at.toArray()])
  m.shatter(lamp)
  const reserve=game.params().reserve
  reserve[0]=0
  const lanes=new Set()
  for(let step=1;step<=3;step++){
   const rune=m.state.witchlight
   assert.equal(trial.snapshot()[0],step)
   assert(horde.crowd.some(e=>e.live&&e.surge),'no Witchlight rush')
   horde.reset()
   assert(game.open(rune.x,rune.z,1.25),ground+' blocked rune '+rune.toArray())
   lanes.add(rune);enter(rune)
   tick(10);m.shatter(lamp)
   assert.equal(trial.snapshot()[0],step)
   tick(24)
   assert.match(m.goal()[0],/Shoot the lantern/)
   game.aim(...at.toArray())
   assert.equal(game.aimHit().target===lamp,true,ground+' blocked lamp '+rune.toArray())
   const seat={x:hero.x,y:hero.y,z:hero.z,hp:100}
   enter(at);m.shatter(lamp)
   assert.equal(trial.snapshot()[0],step)
   m.shatter(lamp,seat)
  }
  assert.equal(lanes.size,3)
  assert(!lamp.g.visible&&reserve[0]>0&&game.stats().seals===1&&m.state.journey.locked)
  reserve[0]=0;m.shatter(lamp);tick()
  assert.equal(reserve[0],0)
  assert.equal(game.stats().seals,1)
  start();enter(at);m.shatter(lamp);tick(721)
  assert(!lamp.g.visible&&!game.stats().seals&&trial.snapshot()[0]===5)
  start();assert(lamp.g.visible&&!trial.snapshot())
  horde.reset();horde.ambient=true;simulationSeed=saved
  game.destroy()
 }
 ;(await import("./docs/layout.js")).useBuilding("vesper")
 console.log('Three extended hunts passed navigation, gold seals, co-op pickups, shooting, escort, pumps, kill credit and restart')
const shadowSounds=[]
let g=createGame({controls,pref:settings,sound(type,location){if(type.startsWith('shadow'))shadowSounds.push(type);if(type.startsWith('whisper')||type==='silence')calls.push({type,...location});if(interrupt&&['wings','shriek','pain'].includes(type))throw Error('Test audio interruption');bank(type,location)},finish:r=>result=r,onPause(){pauses++}})
assert.equal(g.building(),'vesper') // the test world is the active building
function run(t){for(let i=0;i<Math.ceil(t*60)&&g.params().playing;i++)cb(now+=1000/60)}
if(mobile){
 const {layout}=await import('./docs/touch.js')
 const devices=[[320,480],[360,640],[390,844],[414,896],[430,932],[375,565],[768,1024],[344,882],[320,568],[360,760]]
 for(const [w,h] of devices){
  for(const [width,height] of [[w,h-74],[h-80,w-70]]){
   const all=Object.values(layout(width,height))
   for(const [index,{x,y,size}] of all.entries()){
    assert(size>=44&&x-size/2>=0&&x+size/2<=width&&y-size/2>=0&&y+size/2<=height,'outside '+width+'x'+height)
    for(const b of all.slice(index+1))assert(Math.hypot(x-b.x,y-b.y)>(size+b.size)/2,'overlap '+width+'x'+height)
   }
  }
 }
 const surface=elements['#world'].child, fire=elements['#fire'],stick=elements['#stick']
 const tap=selector=>{const el=elements[selector];el.pointer('down',10,0,0);el.pointer('up',10,0,0)}
 // Keep the reload and ADS timing test independent of melee interruptions.
 g.start([0,13],0,[])
 for(const e of g.monsters){e.hp=0;e.g.visible=false}
 run(.1)
 assert(g.cam.fov>90&&g.cam.aspect<1)
 surface.pointer('down',1,85,600);surface.pointer('move',1,85,525)
 fire.pointer('down',2,336,668);fire.pointer('move',2,374,666)
 run(.42)
 assert(g.hero.z<10.7);assert(g.cam.rotation.y<-.18);assert(g.params().ammo[0]<=27)
 fire.pointer('cancel',2,374,666)
 const ammo=g.params().ammo[0],z=g.hero.z
 run(.2);assert(g.hero.z<z);assert.equal(ammo,g.params().ammo[0])
 surface.pointer('up',1,85,525)
 const pos=g.hero.clone();run(.2);assert.equal(g.hero.z,pos.z)
 tap('#reload');run(1.8);assert.equal(g.params().ammo[0],30)
 tap('#aim');run(.5);assert(g.cam.fov<88);assert.equal(elements['#aim']['aria-pressed'],'true')
 tap('#aim');tap('#trap');assert.equal(elements['#notice'].textContent,'Find clear ground');assert.equal(g.params().trapCount,3)
 g.start([0,13],0,[]);run(.1);tap('#trap');assert.equal(g.params().trapCount,2)
 tap('#swap');run(.4);assert.equal(elements['#gun'].textContent,'CROSSBOW')
 fire.pointer('down',3,336,668);assert.equal(g.params().ammo[1],0)
 globalThis.innerWidth=844;globalThis.innerHeight=390;events.resize()
 assert.equal(captures.size,0);run(.3);assert(g.cam.fov===71&&g.cam.aspect>2)
 const before=g.cam.rotation.y
 surface.pointer('down',4,490,170);surface.pointer('move',4,565,170)
 stick.pointer('down',5,80,260);run(.05)
 assert(g.cam.rotation.y<before-.25);assert.equal(captures.size,2)
 g.pause();assert.equal(captures.size,0);g.resume();run(.2);g.stop();pauses=0
 console.log('Phone checks passed: 20 layouts, move + fire + aim, sprint, cancel, reload, trap, swap, rotation and pause')
}
if(!mobile){
 // Right and left buttons can be held together. The optic must converge
 // on the centre of the camera, including while the mechanism cycles.
 g.start([0,13],0,[]);run(.1)
 const surface=elements['#world'].child
 surface.onmousedown({button:2});run(.52)
 const optic=g.arsenal[0].dot,projected=optic.position.clone()
 const aligned=()=>{optic.getWorldPosition(projected).project(g.view);assert(Math.hypot(projected.x,projected.y)<.002)}
 aligned()
 surface.onmousedown({button:0});run(.32);aligned()
 assert.equal(g.stats().shots,4);assert(g.cam.fov<49)
 events.mouseup({button:0});run(.7);assert.equal(g.stats().shots,4)
 events.mouseup({button:2});run(.45);assert(g.cam.fov>70)
 events.keydown({code:'KeyR'});run(.72)
 assert(g.arsenal[0].magazine.position.y<-.35)
 run(1);assert.equal(g.params().ammo[0],30);assert.equal(g.params().reserve[0],146)
 console.log('Dual mouse buttons, optic alignment through recoil and magazine exchange passed')
}
// Long guns have buttpads. The revolver ends at the walnut grip.
// A shove changes the pose alone, including when launched from the sights.
{
 const {shove}=await import('./docs/shove.js')
 const {Box3,PerspectiveCamera}=await import('./docs/three.js')
 const motion=handling()
 for(const item of g.arsenal){
  const {g:root,bow,flash}=item
  const receiver=root.getObjectByName('Receiver')
  for(const mod of [false,true]){
   root.position.set(0,0,0);root.quaternion.identity();root.updateMatrixWorld(true)
   item.fitAttachment(mod)
   const body=new Box3().setFromObject(receiver,true)
   if(item===g.arsenal[3]){
    assert(body.max.z<0&&body.min.y<-.24,'Revolver needs a pistol grip and no shoulder stock')
    item.cycle(0,0,true)
    assert(item.support.position.z>-.29,'Support hand must stay behind the cylinder')
   }else assert(body.max.z>.225,'First-person gun missing its buttpad')
   if(!bow){
    const bound=mod?new Box3().setFromObject(item.attachment,true):body
    assert(flash.position.z<bound.min.z&&bound.min.z-flash.position.z<.012,'Muzzle flash must meet the crown')
   }
   for(const aspect of [390/844,4/3,16/9,844/390]){
    const cam=new PerspectiveCamera(aspect<1?86:62,aspect,.01,4)
    const push=shove({cam,enemies:[],horde:{crowd:[]},sound(){}})
    const hold=()=>motion.pose(item,+mod,0,0,false,0,0,Math.min(1,aspect),true)
    hold()
    const rest=root.position.clone(),rotation=root.quaternion.clone()
    push.start()
    for(const dt of [.05,.065,.11,.28]){
     push.tick(dt);hold();item.arms(push.pose(item,aspect))
     const pad=root.localToWorld(new V(0,-.074,.226))
     const tip=root.localToWorld(new V(0,0,bow?-.91:flash.position.z))
     assert(Math.abs(tip.distanceTo(pad)-Math.hypot(.074,.226-(bow?-.91:flash.position.z)))<1e-6)
     if(dt===.065){
      assert(tip.x<0&&pad.x>0&&pad.z<-.24,'Left hand leads without crossing the grip')
      if(aspect>=1.7)assert(Math.abs(tip.project(cam).x)<1&&Math.abs(pad.project(cam).x)<1,'Shove cropped at contact')
     }
    }
    assert(root.position.equals(rest)&&root.quaternion.equals(rotation))
   }
  }
  item.fitAttachment(false)
 }
 console.log('Complete stocks, fixed lengths, muzzle alignment and shove recovery passed')
}
// These effects use the same world space and clocks as a live hunt.
{
 const {Scene,Quaternion}=await import('./docs/three.js')
 const {effects}=await import('./docs/ballistics.js')
 const world=new Scene(),contacts=[]
 const fx=effects(world,mobile,[],(type,p)=>contacts.push([type,p.clone()]))
 const start=new V(0,1.6,5)
 for(const id of [0,2])fx.eject(start,new Quaternion(),id)
 fx.trail(start,new V(0,1.2,-3),false)
 for(const type of ['wood','stone','iron'])fx.mark(start,new V(0,0,1),type)
 fx.update(.016)
 const casings=world.children.filter(o=>o.name==='Spent case'&&o.visible)
 assert.equal(casings.length,2)
 assert(casings.every(o=>o.position.x>0&&o.rotation.x>0))
 assert.equal(new Set(world.children.filter(o=>o.visible&&o.material?.map).map(o=>o.material.map)).size,3)
 for(let i=0;i<90;i++)fx.update(1/60)
 assert.deepEqual(contacts.map(([t])=>t).sort(),['brass','hull'])
 assert(contacts.every(([,p])=>p.y>0&&p.y<.015))
 assert.equal(world.children.filter(o=>o.visible).length,5)
 fx.reset()
 assert(!world.children.some(o=>o.visible))
 const drum=g.arsenal[3]
 drum.rounds=4;drum.cycle(0,0,true)
 const home=drum.magazine.position.clone()
 assert(home.z>-.29&&home.z<-.22&&home.x===0)
 drum.cycle(.42,0,true)
 assert(drum.magazine.position.x<-.125&&drum.cases.filter(o=>o.visible).length===4)
 drum.cycle(.56,0,true)
 assert(drum.cases.every(o=>o.visible))
 drum.cycle(1,0,true)
 assert(drum.magazine.position.distanceTo(home)<1e-6)
 const maps=new Set()
 for(const item of g.arsenal){
  item.g.traverse(o=>{
   const m=o.material
   if(m?.map?.userData.path?.includes('/arm-')){
    assert(m.normalMap&&m.metalnessMap&&m.metalnessMap===m.roughnessMap)
    maps.add(m.map)
   }
  })
  if(item.bow)continue
  item.flashRoll();item.flashLife(1,false)
  const cards=item.flash.children.filter(o=>o.material?.uniforms?.gas)
  assert.equal(cards.length,3)
  item.flashLife(.5,false)
  assert(cards.every(o=>o.material.uniforms.phase.value===3.5))
  item.flashLife(.5,true)
  assert.equal(cards.filter(o=>o.visible).length,1)
 }
 assert.equal(maps.size,6)
 for(const item of g.arsenal){
  const {leftHand,rightHand,support}=item
  assert.equal(leftHand.parent,support)
  assert.equal(rightHand.parent,item.g)
  assert.equal(leftHand.material.map.userData.path,'assets/arm-glove.webp')
  const grip=rightHand.position.clone()
  item.cycle(0,0,true)
  const closed=leftHand.morphTargetInfluences[0]
  item.cycle(.105,0,true)
  assert(leftHand.morphTargetInfluences[0]>closed+.3)
  item.cycle(0,1,true)
  assert(rightHand.morphTargetInfluences[0]>.8)
  for(const hz of [30,60,120])for(let i=0;i<=hz;i++){
   item.cycle(i/hz,0,true);item.arms(0)
   assert(rightHand.position.equals(grip))
   assert(leftHand.morphTargetInfluences[0]>=0&&leftHand.morphTargetInfluences[0]<=1)
   for(const name of ['Left cuff','Right cuff']){
    const sleeve=item.g.getObjectByName(name)
    assert(sleeve&&Math.abs(sleeve.quaternion.length()-1)<1e-5)
   }
  }
  item.cycle(0,0,true)
  assert.equal(leftHand.morphTargetInfluences[0],closed)
 }
 console.log('Glove grip, finger release, trigger flex and cuff tracking passed at 30, 60 and 120 Hz')
 console.log('Baked weapon maps, flash frames, cylinder travel, hull and brass contact, decals and cleanup passed')
}
// Mobile uses cached sunlight, but opaque vampire meshes must still
// participate in the lightning depth pass. Exclude the contact decal.
for(const e of g.monsters){
 let casters=0
 e.g.traverse(o=>{
  if(!o.isMesh||!o.layers.isEnabled(3))return
  assert(!o.material.transparent)
  assert.equal(o.castShadow,!mobile)
  casters++
 })
 assert(casters>10&&!e.shadow.layers.isEnabled(3))
}
{
 const {castShadows}=await import('./docs/cast-shadows.js')
 const {PointLight,Vector4}=await import('./docs/three.js')
 const {acoustics}=await import('./docs/spatial.js')
 const e=g.monsters[0],light=new PointLight(0xffffff,8,7),tile=new Vector4(0,0,0,0)
 const {map,update}=castShadows(1)
 const trace=()=>update([e],[light],[tile])
 light.position.set(0,2,0)
 const {data,width,height}=map.image
 const shadowAt=u=>{
  const i=Math.floor(u*width)
  for(let j=0;j<height;j++)if(data[(j*width+i)*2+1])return true
  return false
 }
 e.g.position.set(0,0,2);e.g.visible=e.shadow.visible=true;e.state='idle';e.hp=100
 trace()
 assert(tile.w===2&&shadowAt(.75)&&!shadowAt(.25))
 e.g.position.z=-2;trace()
 assert(shadowAt(.25)&&!shadowAt(.75))
 e.state='swarm';e.g.visible=false;trace()
 assert(tile.w===0,'No ghost silhouette after turning to bats')
 const audio=acoustics(g.cam,g.hunters)
 g.cam.position.set(0,1.6,0);g.cam.rotation.set(0,0,0)
 Object.assign(e,{source:new V(-3,1.6,-4),sink:new V(3,1.6,-4),bend:new V(),arc:.6,duration:2,clock:2})
 const wings=audio.locate('wings',e)
 assert(wings.pan<-.59)
 let pan
 wings.track(loc=>{pan=loc?.pan},2)
 e.clock=1;audio.frame(g.cam,.05)
 assert(Math.abs(pan)<.001,'Bat audio should cross the middle of the flight path')
 e.clock=.05;audio.frame(g.cam,.05);assert(pan>.59)
 audio.reset();assert.equal(pan,undefined)
 e.g.visible=e.shadow.visible=true;e.state='rush'
 for(const [x,z] of [[23,11.5],[24.8,-32]]){
  e.g.position.set(x,floorY(x,z),z);e.resetMotion();e.pose(.7,0,0,0)
  trace()
  for(const {contact,foot} of e.legs){
   const sole=new V(0,-.09,.054).applyMatrix4(foot.matrixWorld)
   const spot=contact.getWorldPosition(new V())
   assert(contact.visible&&Math.abs(sole.x-spot.x)<=.201&&Math.abs(sole.z-spot.z)<.001)
   assert(Math.abs(spot.y-floorY(spot.x,spot.z)-.016)<.001)
  }
 }
 console.log('Moving lamp silhouettes, both stairways, disappearing casters and live bat audio passed')
}
let stats={meshCount:0,triangles:0}
for(let scene of [g.scene,g.rig])scene.traverse(o=>{if(!o.isMesh)return;stats.meshCount++;stats.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite))})
console.log('Geometry',stats)
g.start([0,13],0,[]);run(.12);assert.equal(g.shutters.length,63);assert.equal(g.monsters.length,8);pointAt(g.monsters[0].torso);g.fire();run(.22);assert.equal(g.stats().kills,0);assert(g.monsters[0].hp<100);assert.equal(g.params().ammo[0],29)
g.pause();assert(!g.params().playing);assert.equal(pauses,1);g.resume();run(.1)
g.change(1);run(.42);g.aim(0,1.15,-10.5);g.fire();run(1.5);assert.equal(g.params().ammo[1],1);assert.equal(g.params().reserve[1],22);console.log('Rifle, swap, bolt, reload, pause',g.stats())
g.start([-8,8],0,[]);run(.05)
{
 // Approach the corner from the outer edge of the cell between the
 // crypt tomb and the pier. This used to oscillate across x=14.
 const p=new V(13.96235,1.65,-18.25),exit={x:0,z:13.5},path={}
 for(let i=0;i<650&&Math.hypot(p.x,p.z-exit.z)>1;i++)g.navigate(p,exit,.077,path)
 assert(Math.hypot(p.x,p.z-exit.z)<=1,'Crypt route stalled at the tomb')
}
{
 const flames=g.scene.getObjectByName('Candle flames')
 assert(flames.isInstancedMesh&&flames.count>200)
 const {time}=flames.material.uniforms,previous=time.value
 const west=g.scene.children.find(l=>l.isPointLight&&l.position.x===-9.1&&l.position.z===9)
 assert(west&&west.intensity>0)
 const brightness=west.intensity
 run(.05)
 assert(time.value>previous)
 const next=g.scene.children.find(l=>l.isPointLight&&l.position.x===-9.1&&l.position.z===9)
 assert.notEqual(next.intensity,brightness)
 const {ShaderLib}=await import('./docs/three.js')
 let floor
 g.scene.traverse(o=>{
  if(o.material?.map?.userData.path?.endsWith('/flagstone.webp')&&o.material.userData.tile)floor=o.material
 })
 assert(floor.map.anisotropy>=(mobile?4:8))
 const shader={fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}}
 floor.onBeforeCompile(shader)
 assert(shader.uniforms.grainMap.value.generateMipmaps&&shader.uniforms.lightField)
 assert.match(shader.fragmentShader,/mapN.xy\+=grain/)
 console.log('St. Vesper wick animation, flickering light and layered floor material passed')
}
g.aim(-9.95,1.95,5);assert(g.aimHit().part);g.fire();run(.3);assert.equal(g.breaches.length,1)
g.monsters[2].g.position.set(-5,0,5);run(.6);assert.equal(g.stats().sun,1);console.log('Sunlight',g.stats())
g.aim(-9.9,2.05,7.5);assert(g.aimHit().part.stone);g.fire();run(.3);assert.equal(g.breaches.length,2);console.log('Stone breach',g.stats())
if(mobile){
 const broken=g.shutters.filter(a=>!a.part.visible)
 assert.equal(broken.length,2)
 for(const panel of broken)for(const {index,start,original} of panel.ranges){
  assert(index.array.slice(start,start+original.length).every(v=>v===0))
 }
 g.start([0,13],0,[])
 for(const panel of broken)for(const {index,start,original} of panel.ranges){
  assert.deepEqual(index.array.slice(start,start+original.length),original)
 }
 console.log('Mobile wall geometry restored after restart')
}
g.start([0,13],0,[[0,5],[7,-10]]);assert.equal(g.params().trapCount,1);g.deploy();assert.equal(g.params().trapCount,0);g.monsters[0].g.position.set(0,0,5);run(.3);assert(g.stats().downs>=1&&g.monsters[0].state==='down');console.log('Trap',g.stats())
// Isolate one hunter for state transitions, shot registration and dodging.
{
 const load={primary:3,secondary:4,modified:2,trap:0,bonuses:{extraAmmo:30,startShield:8,dressing:6}}
 g.start([0,13],load,[]);run(.1)
 assert.equal(g.params().shield,8)
 assert.equal(g.params().reserve[3],71)
 assert.match(elements['#gun'].textContent,/FAN REVOLVER$/)
 g.fire();run(.23);g.fire();assert.equal(g.params().ammo[3],4)
 const ejected=()=>g.scene.children.filter(o=>o.name==='Spent case'&&o.visible)
 assert.equal(ejected().length,0)
 g.change(4);run(.45);g.fire();assert.equal(g.params().ammo[4],35)
 assert.equal(ejected().length,1)
 g.damage(g.monsters[3],30)
 const hp=g.params().hp
 for(const e of g.monsters.slice(0,3)){
  e.g.position.set(0,0,12)
  g.kill(e,'trap')
  assert(g.drops[e.id].root.visible)
 }
 run(.12)
 assert.equal(g.stats().seals,3)
 assert.equal(g.params().hp,Math.min(100,hp+18))
 g.kill(g.monsters[4],'sun')
 g.pause();assert.match(elements['#fieldMap'].innerHTML,/aria-label="Gold seal"/);g.resume()
 g.start([0,13],{...load,primary:0},[]);run(.05)
 assert.equal(g.stats().seals,0);assert(g.drops.every(d=>!d.root.visible))
 assert.equal(g.params().ammo[0],60)
 console.log('Fan revolver, SMG, drum, reserve ammo, shield and field dressing pickups passed')
}
function solo(id=0,weapon=0){
 g.start([0,13],weapon,[])
 g.waves.reset(Infinity) // Test a single guard without a reinforcement interrupting it.
 for(const f of g.monsters)if(f.id!==id){f.hp=0;f.g.visible=false}
 return g.monsters[id]
}
{
 const button=elements['#struggle']
 const press=()=>mobile?button.pointer('down',43,22,33):events.keydown({code:'Space'})
 const release=()=>mobile?button.pointer('up',43,22,33):events.keyup({code:'Space'})
 function takeHold(){
  const e=solo(1)
  e.g.position.set(0,0,11.67);e.active=true;e.state='strike';e.hp=61
  e.clock=e.duration=.48;e.struck=false
  run(.43)
  assert.equal(g.grip.enemy,e);assert.equal(g.params().hp,94);assert.equal(e.hp,67)
  assert.equal(button.hidden,false)
  return e
 }
 // A late sidestep beats the locked dive at low and high frame rates.
 for(const hz of [10,30,60,120]){
  const {fledgling}=await import('./docs/fledgling.js')
  const eye=new V(0,1.65,0)
  const f=fledgling({targets:()=>[eye,null],open:()=>true,visible:()=>true,
   floorY:()=>0,sun:g.sun,onState(){},drain(){assert.fail('dodged dive landed')}})
  assert(f.spawn(0,-3))
  for(let i=0;i<3*hz&&f.state!=='dive';i++)f.tick(1/hz)
  assert.equal(f.state,'dive')
  eye.x=2
  for(let i=0;i<hz;i++)f.tick(1/hz)
  assert.equal(f.state,'reel')
 }
 // A brood may surround one hunter but can never stack grabs or
 // wind up while the player is pinned. Releasing buys a recovery beat.
 solo(-1)
 const brood=g.flier,positions=[{x:0,z:10},{x:1.55,z:11},{x:-1.55,z:11}]
 assert(brood.spawnPack(positions))
 assert(!brood.spawnPack(positions))
 const committed=()=>brood.members.filter(f=>['wind','dive','latch'].includes(f.state))
 for(let i=0;i<50&&!brood.attached;i++){
  run(.06)
  assert(committed().length<=1)
 }
 assert(brood.attached)
 const holder=committed()[0]
 const sisters=brood.members.filter(f=>f!==holder)
 assert(sisters.every(f=>f.state==='fly'))
 assert(sisters[0].g.position.distanceTo(sisters[1].g.position)>.8)
 const detail=brood.members.map(f=>f.g.getObjectByName('Fledgling face'))
 assert.equal(detail[0].geometry,detail[1].geometry)
 assert(holder.g.getObjectByName('Portrait detail').visible)
 const eyeLight=f=>f.g.children.find(o=>o.visible).getObjectByName('Fledgling eyes').material.emissive.r
 assert(eyeLight(holder)>1&&sisters.every(f=>eyeLight(f)<eyeLight(holder)))
 assert(sisters.some(f=>f.g.getObjectByName('Flight detail').visible))
 assert.notEqual(detail[1].morphTargetInfluences,detail[2].morphTargetInfluences)
 for(const f of brood.members)f.g.traverse(o=>{
  if(!o.isMesh)return
  const geo=o.geometry
  assert(geo.attributes.position.array.every(Number.isFinite))
  for(const a of geo.morphAttributes.position||[])assert(a.array.every(Number.isFinite))
 })
 for(let i=0;i<4;i++){press();release()}
 run(.85)
 assert(!brood.attached&&!committed().length)
 run(1.85)
 assert(brood.attached&&committed().length===1&&committed()[0]!==holder)
 solo(-1)
 assert(brood.spawnPack(positions))
 run(.1)
 g.aim(...brood.members[1].g.position.toArray());g.fire()
 assert.equal(brood.members[1].state,'fall')
 assert(brood.members[0].hp&&brood.members[2].hp)
 run(.22)
 assert.equal(eyeLight(brood.members[1]),0)
 assert(eyeLight(brood.members[0])>1)
 solo(-1)
 assert(brood.spawnPack(positions))
 g.splash(new V(0,1.65,11))
 assert(brood.members.every(f=>!f.hp&&f.state==='fall'))
 console.log('Brood spacing, staggered grabs, recovery, shared sculpt and group splash passed')
 // The new aerial attack uses the ordinary movement controls and the
 // same HUD slot as a grapple. An escape must leave both usable.
 solo(-1)
 assert(g.flier.spawn(0,10))
 run(3.05)
 assert(g.flier.attached&&!button.hidden&&g.params().hp<100)
 assert.equal(elements['#struggle strong'].textContent,'Shake off')
 const life=g.params().hp
 press();run(1.55);release()
 assert.equal(g.flier.state,'reel');assert(button.hidden)
 assert(g.params().hp<life)
 const after=g.params().hp
 run(.5)
 assert.equal(g.params().hp,after)
 g.aim(...g.flier.g.position.toArray());g.fire()
 assert.equal(g.flier.hp,0)
 assert.equal(g.flier.state,'fall')
 const falling=g.flier.g
 const from=falling.position.clone()
 assert(!g.flier.members[0].hit(999)&&!g.flier.trace(null,100))
 run(.32)
 assert(falling.visible&&falling.position.distanceTo(from)>.3&&Math.abs(falling.rotation.x)>.1)
 run(.38)
 assert(falling.visible&&falling.position.y<.19)
 run(.8)
 assert(!falling.visible&&g.flier.state==='off')
 assert(g.flier.spawn(0,10));run(.1)
 g.splash(g.flier.g.position.clone())
 assert.equal(g.flier.hp,0)
 assert(falling.visible&&g.flier.state==='fall')
 console.log('Fledgling drain, escape, lethal tumble, landing, cleanup and holy water passed')
 const e=takeHold()
 assert(!falling.visible&&g.flier.state==='off')
 assert.equal(elements['#struggle strong'].textContent,'Struggle')
 g.damage(g.monsters[3],21);assert.equal(g.params().hp,94)
 press();run(.18);g.pause();const before=g.grip.effort
 g.resume();run(.62);assert.equal(g.grip.effort,before);assert.equal(g.params().hp,88)
 release();for(let i=0;i<4;i++){press();release()}
 run(.08);assert(!g.grip.enemy&&button.hidden&&e.stun>0)
 e.stun=0;e.g.position.z=11.67;assert(!g.grab(e))
 takeHold();press();run(1.95);release()
 assert(!g.grip.enemy&&g.params().hp===82)
 takeHold().wet=3;run(.05);assert(!g.grip.enemy)
 console.log('Feeding, escape, pause, cooldown and holy water interruption passed')
}
// Exercise the selected hardware via its real controls and the live AI.
{
 const {plans,kit,armory,damageFor}=await import('./docs/gear.js')
 const activate=()=>{
  if(mobile){
   const key=elements['#gadget']
   key.pointer('down',11,100,300);key.pointer('up',11,100,300)
  }else{
   events.keydown({code:'KeyQ'});events.keyup({code:'KeyQ'})
  }
 }
 const custom=(tool,primary=0,modified=false)=>({tool,primary,secondary:primary===1?0:1,trap:0,modified})
 {
  const seed=simulationSeed,e=solo(1,custom(3))
  const tint=()=>Number(elements['#shade'].style['--low-health'])
  e.stun=5
  g.damage(e,55);run(.1)
  assert.equal(tint(),0)
  assert(+elements['#hurt'].style.opacity>0)
  g.damage(e,20);run(.8)
  assert.equal(+elements['#hurt'].style.opacity,0)
  assert(tint()>0&&tint()<1)
  g.damage(e,15);run(.1)
  assert.equal(tint(),1)
  activate();run(.1)
  assert.equal(tint(),0)
  g.damage(e,30);run(.1)
  assert(tint()>0)
  solo()
  assert.equal(tint(),0)
  simulationSeed=seed
  console.log('Low-health edges, independent hit flash, healing and reset passed')
 }
 for(const p of plans){
  g.start(entries[p.entry],p,p.sites.map(i=>spots[i]));run(.06)
  assert.equal(g.params().trapCount,1)
  assert.equal(g.params().weaponId,p.primary)
  assert.equal(g.traps.filter(t=>t.active).length,2)
 }
 assert.equal(kit({primary:0,secondary:1,trap:1}).tool,0)
 assert.equal(armory(custom(0,0,true))[1].cap,1)
 assert.equal(damageFor(2,'body',17,true),54)
 assert.equal(damageFor(0,'head',5,true),24*.8)
 let e=solo(1,custom(0))
 e.g.position.set(0,0,8.7);run(.08)
 g.aim(0,0,5);activate();activate()
 assert.equal(g.gear.charges,1);assert.equal(g.stats().gadgets,1)
 run(.56);assert(g.gear.lure&&Math.abs(g.gear.lure.z-5)<.3)
 assert.equal(e.state,'search')
 assert(e.memory.distanceTo(g.gear.lure)<.1)
 const runner=g.horde.spawn(.22,9)
 runner.age=1;runner.angle=Math.PI
 run(.33)
 assert(runner.trail.distanceTo(g.gear.lure)<.1&&runner.g.position.z<9)
 g.wound(e,5,.1);run(.3);assert(e.ignoreLure>1.8)
 e=solo(0,custom(1));run(.08);activate();run(.1)
 assert(g.gear.scan(e)&&!g.gear.scan(g.monsters[7]))
 assert.equal(g.gear.charges,2)
 g.hero.set(31.8,1.65,-8.1);run(.1)
 assert(g.mission.state.supplied&&g.gear.charges===3)
 assert(!g.gear.scan(e));run(10.1);assert.equal(g.gear.left,0)
 e=solo(1,custom(2))
 e.g.position.set(0,0,10.65)
 const near=g.horde.spawn(.35,11.6)
 run(.08);activate();run(.3)
 assert(!near.live&&e.stun>0&&e.hp===100&&g.gear.location)
 assert.equal(g.gear.charges,0)
 e=solo(1,custom(3))
 g.damage(e,57);activate();assert.equal(g.params().hp,78)
 assert(g.gear.stim&&!g.gear.location)
 e.hp=0;g.keys.KeyW=true;run(.5);g.keys.KeyW=false
 assert(g.hero.z<10.52)
 run(4.6);assert(!g.gear.stim)
 e=solo(0,custom(1,1,true));e.hp=0;run(.1)
 assert.equal(g.params().ammo[1],3)
 for(let n=0;n<3;n++){g.fire();run(.34)}
 assert.equal(g.stats().shots,3);assert.equal(g.params().ammo[1],0)
 run(1.6);assert.equal(g.params().ammo[1],3)
 e=solo(0,custom(1,0,true));e.hp=0;run(.1)
 for(let n=0;n<4;n++){g.fire();run(.1)}
 assert.equal(g.hunters.noise,0)
 g.start([0,13],0,[])
 assert.equal(g.params().ammo[1],1);assert.equal(g.gear.left,0)
 console.log('Quick plans, lure tracking, lens, cache, lantern, stim, custom primary and reset passed')
}
// The same window is harmless to a hunter that sees it ahead of time,
// but fatal if it opens right across the moving body.
{
 function approach(){
  const e=solo(1)
  g.hero.set(-7.54,1.65,8.23)
  e.g.position.set(-5.09,0,3.77);e.g.rotation.set(0,-.49,0)
  e.state='rush';e.active=true;e.speed=1.68;e.guard=e.dodge=e.cooldown=e.clock=30
  e.resetMotion();g.aim(-9.95,1.95,5)
  return e
 }
 let e=approach()
 run(.06);g.fire();run(.18)
 assert.equal(g.breaches.length,1)
 assert(e.fear>0&&e.g.position.z<3.66)
 const head=e.head.getWorldPosition(new V())
 assert(e.arms.some(a=>a.wrist.getWorldPosition(new V()).distanceTo(head)<.35))
 const beam=g.breaches[0]
 let passedTip=false
 for(let i=0;i<300&&g.params().hp===100;i++){
  run(1/60)
  assert.equal(e.hp,e.maxHp)
  assert(!inLight(beam,e.torso.getWorldPosition(new V())))
  if(Math.abs(e.g.position.z-5)<.5&&e.g.position.x>beam.end)passedTip=true
 }
 assert(passedTip&&g.params().hp===94&&g.grip.enemy===e)
 assert.equal(g.stats().sun,0)
 e=approach();run(.4)
 assert(!g.breaches.length&&!e.fear&&e.g.position.z>4.65)
 g.fire();run(.5)
 assert.equal(g.stats().sun,1);assert.equal(e.hp,0)
 // A high opening doesn't close the entire floor lane. Recompute cached
 // routes for both a second, lower opening and the following restart.
 e=approach()
 const panel=y=>g.shutters.find(a=>a.z===5&&Math.abs(a.y-y)<.01)
 g.breach(panel(2.86))
 assert(!g.sun.unsafe(-7,5))
 g.breach(panel(1.95));assert(g.sun.unsafe(-7,5))
 const p=new V(-5.25,0,3.82),goal=new V(-6,0,8)
 g.navigate(p,goal,.04,e);const revision=e.revision
 g.breach(g.shutters.find(a=>a.z===5.99&&Math.abs(a.y-1.95)<.01))
 g.navigate(p,goal,.04,e);assert(e.revision>revision)
 // Even a lateral dodge cannot slip into the beam. The player can.
 const at=new V(-5.25,0,3.86)
 for(let i=0;i<15;i++)g.moveHunter(at,0,.09,.28)
 assert(at.z<4.32)
 for(let i=0;i<12;i++)g.moveBy(at,0,.09,.28)
 assert(Math.abs(at.z-5)<.2)
 e=approach();assert(!g.sun.unsafe(-7,5))
 console.log('Shading eyes, routing around light, timed window shot, overhead clearance and restart passed')
}
// Exercise all four facial rigs independently of the tactical director.
{
 const atlas=new Set()
 for(const id of [0,1,2,3]){
  const e=solo(id),{mask}=e.face,uv=mask.geometry.attributes.uv
  atlas.add(Math.floor(uv.getX(0)*2)+2*Math.floor(uv.getY(0)*2))
  e.state='idle';e.g.rotation.set(0,0,0);e.resetMotion()
  e.pose(1,0,0,0)
  let narrow=1,wide=0
  for(let frame=0;frame<310;frame++){
   e.pose(frame/60,0,0,0,0,0,0,0,1/60)
   const {sight}=e.face
   assert(sight.toArray().every(Number.isFinite))
   narrow=Math.min(narrow,sight.z);wide=Math.max(wide,sight.z)
  }
  assert(narrow<.1&&wide>.9)
  e.resetMotion();e.pose(1,0,0,0)
  const headAtRest=e.head.getWorldPosition(new V()).sub(e.g.position)
  const shoulder=e.arms[0].b.getWorldPosition(new V()).sub(e.g.position)
  if(id===1){
   assert(headAtRest.y>1.4&&headAtRest.y<1.56&&headAtRest.z>.38)
   assert(shoulder.y>1.29&&headAtRest.y-shoulder.y<.17)
   assert(e.arms[1].b.position.x-e.arms[0].b.position.x>.6)
  }else{
   assert(headAtRest.y>1.7&&headAtRest.y<1.86&&Math.abs(headAtRest.z)<.18)
   assert(shoulder.y>1.43&&headAtRest.y-shoulder.y>.22)
  }
  for(const l of e.legs){
   const boot=l.foot.getWorldPosition(new V())
   assert(Math.abs(boot.y-.094)<.003)
   const angle=l.k.quaternion.angleTo(e.g.quaternion)
   assert(id===1?angle>.65&&angle<1.09:angle<.55)
  }
  e.state='rush'
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<48;i++){
   e.g.position.z+=.041;e.pose(i*.14,1,0,0,0,0,0,0,1/60)
   const y=e.legs[0].foot.getWorldPosition(new V()).y
   lo=Math.min(lo,y);hi=Math.max(hi,y)
  }
  assert(hi-lo>.15&&lo>.07&&lo<.13)
  const wrist=e.arms[id%2?0:1].wrist,rest=wrist.getWorldPosition(new V()),curl=e.arms[0].flex[0].morphTargetInfluences[0]
  e.state='strike';e.duration=.6
  for(let i=0;i<=36;i++){
   e.clock=(36-i)/60
   e.pose(7+i*.05,0,Math.sin(i*Math.PI/36),0,0,0,0,0,1/60)
   if(i===18){
    assert(mask.morphTargetInfluences.every(x=>x>.86))
    assert(e.face.lower.position.y<-.033&&e.face.lower.position.z<-.011)
    assert(e.face.sight.z>.8&&e.face.sight.w>1.8)
    assert(e.arms[0].flex[0].morphTargetInfluences[0]<curl-.16)
    assert(wrist.getWorldPosition(new V()).distanceTo(rest)>.16)
   }
  }
  e.state='recover'
  for(let i=0;i<26;i++)e.pose(10,0,0,0,0,0,0,0,1/60)
  const head=e.head.quaternion.clone()
  e.react(e.g.position.clone().add(new V(.1,1,0)),'head',1)
  for(let i=0;i<6;i++)e.pose(10,0,0,0,0,0,0,0,1/60)
  assert(e.head.quaternion.angleTo(head)>.4)
  e.savePose();e.collapse(.5,true);assert(e.ash.value>.5)
  assert.equal(e.face.sight.z,0);assert.equal(e.face.sight.w,0)
  assert(e.face.eyesFX.every(eye=>eye.material.opacity===0))
  e.g.updateMatrixWorld(true)
  e.g.traverse(b=>assert(b.matrixWorld.elements.every(Number.isFinite)))
  e.resetMotion();assert.equal(e.ash.value,-100)
  assert.equal(e.face.sight.z,1);assert.equal(e.face.lower.position.length(),0)
 }
 assert.equal(atlas.size,4)
 console.log('Four faces, eyelids, animated teeth, snarl, claws, foot planting, directional flinch and collapse passed')
}
// The second hunter should split off on the side the player is moving
// toward. Once the player breaks sight it cannot follow later turns.
{
 const seed=simulationSeed
 for(const sign of [-1,1]){
  const e=solo(6),ally=g.monsters[1]
  e.g.position.set(0,0,6.7);e.g.rotation.set(0,0,0);e.resetMotion()
  Object.assign(e,{active:true,state:'rush',clock:4,dodge:2})
  for(let i=0;i<=14;i++){
   g.hero.set(sign*i*.05,1.65,13)
   g.hunters.step(e,1/60,1+i/60,false,false)
  }
  assert(e.trailSpeed.x*sign>2)
  Object.assign(ally,{hp:100,active:true,state:'rush'})
  ally.g.position.set(0,0,10)
  g.hunters.step(e,1/60,1.25,false,false)
  assert.equal(e.prowl,'cutoff')
  assert(sign*(e.goal.x-g.hero.x)>1.35&&g.open(e.goal.x,e.goal.z,.4))
  const last=e.memory.clone()
  g.hero.set(15,1.65,4)
  g.hunters.step(e,1/60,1.27,false,false)
  assert(e.memory.equals(last)&&!e.trailSpeed.lengthSq()&&e.state==='search')
 }
 simulationSeed=seed
 console.log('Pack intercepts on both sides and lost sight behind cover passed')
}
// Sample both legs through contact and swing on every build of the
// rig. A planted boot alone won't catch a permanent crouch or a nod.
for(const hz of [30,60,120])for(const id of [6,1,2,3]){
 const seed=simulationSeed,e=solo(id),dt=1/hz
 e.g.position.set(0,0,0);e.g.rotation.set(0,0,0);e.resetMotion();e.state='stalk'
 let lo=Infinity,hi=-Infinity,steps=0,support=0
 const p=new V(),sides=e.legs.map(()=>({extended:0,flexed:0,near:Infinity,far:-Infinity}))
 for(let i=0;i<hz*3;i++){
  e.g.position.z+=dt*1.48
  e.pose(7.4*i*dt,.59,0,0,0,0,0,0,dt)
  if(i<hz)continue
  const y=e.head.getWorldPosition(p).y
  lo=Math.min(lo,y);hi=Math.max(hi,y)
  for(const [j,leg] of e.legs.entries()){
   const side=sides[j],bend=leg.k.quaternion.angleTo(e.g.quaternion)
   if(leg.planted&&bend<.26)side.extended++
   if(!leg.planted&&bend>.7)side.flexed++
   const z=e.arms[j].wrist.getWorldPosition(p).z-e.g.position.z
   side.near=Math.min(side.near,z);side.far=Math.max(side.far,z)
  }
  if(e.footfall)steps++
  if(e.legs.some(l=>l.planted&&l.foot.getWorldPosition(p).distanceTo(l.plant)<.02))support++
 }
 const summary=JSON.stringify({hz,id,lo,hi,sides,support,steps})
 assert(hi-lo<.022&&support>hz*1.65&&steps>=4&&steps<=6,summary)
 for(const {near,far,extended,flexed} of sides){
  assert(extended>hz*.28&&flexed>hz*.18,summary)
  assert(id===1?far-near>.31&&far-near<.43:far-near>.11&&far-near<.30,summary)
 }
 simulationSeed=seed
}
console.log('Stalking knee extension, swing clearance, head stability and wrist travel passed')
// A planted foot must stay put while the hip travels. Sample both claw
// arcs at the damage beat and verify their range in a close encounter.
for(const hz of [30,60,120]){
 const e=solo(1),dt=1/hz
 e.g.rotation.set(0,0,0);e.g.position.set(0,0,0);e.resetMotion();e.state='rush'
 let contacts=0,previousStep=0,steps=0
 for(let i=0;i<hz*2;i++){
  e.g.position.z+=dt*3.1
  e.pose(i*dt,1,0,0,0,0,0,0,dt)
  if(e.footfall){
   assert.notEqual(e.footfall,previousStep)
   previousStep=e.footfall;steps++
  }
  if(i<hz*.5)continue
  for(const l of e.legs)if(l.planted){
   const pos=l.foot.getWorldPosition(new V())
   assert(pos.distanceTo(l.plant)<.012)
   contacts++
  }
 }
 assert(contacts>hz*.8&&steps>=5&&steps<=8)
 for(let strike=0;strike<2;strike++){
  const wrist=e.arms[strike].wrist
  e.state='strike';e.duration=.48;e.reachLimit=strike?.66:.98
  let start,impact,end
  const sample=u=>{
   e.clock=(1-u)*e.duration
   e.pose(u,0,Math.sin(Math.PI*u),0,0,0,0,0,dt)
   return wrist.getWorldPosition(new V()).sub(e.g.position)
  }
  for(let i=0;i<=Math.ceil(hz*e.duration);i++) {
   const u=Math.min(1,i*dt/e.duration)
   if(!start&&u>=.39)start=sample(.39)
   if(!impact&&u>=.61)impact=sample(.61)
   if(!end&&u>=.8)end=sample(.8)
   sample(u)
  }
  assert((strike?1:-1)*start.x>.38&&(strike?1:-1)*end.x<-.2)
  assert(strike?start.y<1.19:start.y>1.56)
  assert(Math.abs(impact.x)<.13&&impact.y>1.43&&impact.y<1.76)
  assert(Math.abs(impact.z-e.reachLimit)<.06)
  e.state='recover'
  for(let i=0;i<hz*.5;i++)e.pose(1,0,0,0,.12,0,0,0,dt)
  assert(e.torso.position.y>.78&&e.torso.position.y<.89&&e.torso.rotation.x>.29)
 }
}
console.log('Planted soles, mirrored claw arcs, close reach and recovery at 30, 60 and 120 Hz passed')
function until(e,state,max=19){
 for(let n=0;n<60*max&&e.state!==state&&g.params().playing;n++)run(1/60)
 assert.equal(e.state,state)
}
function pointAt(bone){
 const p=bone.getWorldPosition(g.hero.clone())
 g.aim(p.x,p.y,p.z)
 return g.aimHit()
}
{
 g.horde.ambient=false // Isolate dive damage from roaming thralls.
 let e=solo()
 until(e,'swarm');run(.43)
 assert(e.flock.cloud.visible&&!e.g.visible)
 const vertices=e.flock.cloud.geometry.attributes.position.array
 assert(vertices.every(Number.isFinite))
 const initial=vertices.slice();run(.1)
 assert(vertices.some((n,i)=>Math.abs(n-initial[i])>.1))
 assert.notEqual(pointAt(e.torso).target,e)
 until(e,'wall');run(.4)
 assert(e.g.visible&&!e.flock.cloud.visible&&e.g.position.y>3)
 assert(Math.abs(e.normal.x)>.99)
 assert.equal(pointAt(e.head).zone,'head')
 assert.equal(pointAt(e.torso).target,e)
 const y=e.g.position.y;run(.29);assert(Math.abs(e.g.position.y-y)>.1)
 // Exclude airborne targets from the floor sensor.
 const trap=g.traps[0];trap.g.position.copy(e.g.position).setY(0)
 trap.active=trap.g.visible=true;run(.06)
 assert(trap.active&&e.hp===100)
 until(e,'jump');run(.22);assert.equal(pointAt(e.torso).target,e)
 until(e,'ceiling',23);run(.42)
 assert(e.normal.y<-.99&&e.g.position.y>11)
 assert.equal(pointAt(e.head).zone,'head')
 assert.equal(pointAt(e.torso).target,e)
 until(e,'warn');run(.13)
 assert.equal(elements['#warning'].style.opacity,'1')
 const locked=e.goal.clone()
 g.hero.x=locked.x<0?3:-3
 until(e,'dive');until(e,'recover')
 assert(e.g.position.distanceTo(locked)<.001)
 assert.equal(g.params().hp,100)
 // From spawn, allow for the new detour and the pause in cover.
 e=solo();until(e,'warn',23);until(e,'recover');assert.equal(g.params().hp,78)
 run(.14);assert(e.arms.some(a=>a.wrist.getWorldPosition(new V()).y<.32))
 // Move through an exit during a wind-up. The hunter must find a safe
 // landing instead of locking up or following us through the wall.
 e=solo();until(e,'warn',23);g.hero.set(13.72,1.65,4.6)
 until(e,'drop',2.5);until(e,'recover',1.4)
 assert.equal(g.params().hp,100)
 assert.equal(sector(e.g.position.x,e.g.position.z),0)
 assert(g.open(e.g.position.x,e.g.position.z,.3))
 // Simulate the cached caller in a full encounter, including movement
 // while the swarm is visible, the dive warning and the landing.
 e=solo()
 const fly=e.flock.fly
 e.flock.fly=(t,u,from,to,arc)=>fly(t,u,from,to,arc)
 try{
  until(e,'swarm');g.keys.KeyD=true;run(.2);g.keys.KeyD=false
  assert(g.hero.x>.5&&e.flock.cloud.visible)
  until(e,'dive');until(e,'recover')
  assert.equal(g.params().hp,78)
  const elapsed=g.stats().time;run(.2);assert(g.stats().time>elapsed)
 }finally{e.flock.fly=fly}
 g.horde.ambient=true
 console.log('Cached swarm through pounce, continued input, and interrupted dive passed')
 // iOS may interrupt audio separately from WebGL. An effect failure
 // should not stop the simulation, and a lost context must pause time.
 const errors=[],originalWarn=console.warn,originalError=console.error
 console.warn=console.error=(...args)=>errors.push(args[0])
 try{
  e=solo();interrupt=true
  const normalFlight=e.flock.fly
  e.flock.fly=()=>{throw Error('Test flock error')}
  until(e,'swarm');run(.23)
  e.flock.fly=normalFlight
  assert(e.skipFlock&&!e.flock.cloud.visible)
  until(e,'dive')
  const surface=elements['#world'].child
  let prevented=false
  const frozenAt=g.stats().time,remaining=e.clock
  surface.listeners.webglcontextlost({preventDefault(){prevented=true}})
  assert(prevented&&!g.params().playing&&elements['#resume'].disabled)
  g.resume();run(.5)
  assert(!g.params().playing&&g.stats().time===frozenAt&&e.clock===remaining)
  surface.listeners.webglcontextrestored()
  assert(!elements['#resume'].disabled&&!g.params().playing)
  g.resume();until(e,'recover');assert.equal(g.params().hp,78)
  interrupt=false
  failedDraws=1;run(.11)
  assert(g.params().playing)
  failedDraws=2;run(.1)
  assert(!g.params().playing&&!elements['#pauseStatus'].hidden)
  g.resume();run(.1)
  assert(g.params().playing&&elements['#pauseStatus'].hidden)
  assert(errors.includes('Game audio unavailable'))
  assert(errors.includes('Skipping this bat effect'))
  assert.equal(errors.filter(m=>m==='Last Light frame interrupted').length,3)
 }finally{
  console.warn=originalWarn;console.error=originalError;interrupt=false
 }
 console.log('Audio, swarm, frame failure and mid-pounce WebGL restoration checks passed')
 e=solo();until(e,'wall');run(.35)
 assert.equal(pointAt(e.head).zone,'head');g.fire();run(.1)
 assert.equal(g.stats().heads,1);assert.equal(g.stats().kills,0);assert.equal(e.hp,76)
 e=solo();until(e,'warn',23)
 trap.g.position.copy(e.goal);trap.active=trap.g.visible=true
 run(2.4);assert.equal(g.stats().downs,1);assert.equal(g.params().hp,100)
 e=solo(2);e.active=true;until(e,'stalk')
 assert(e.goal&&Math.abs(e.goal.x)>2)
 const origin=e.g.position.clone();run(.43);assert(e.g.position.distanceTo(origin)>.16)
 e=solo();until(e,'swarm');run(.6)
 g.start([0,13],0,[])
 for(const f of g.monsters)assert(f.g.visible===!f.sealed&&f.state==='idle'&&!f.flock.cloud.visible&&f.g.scale.x===1)
 console.log('Stalking, bat flight, wall crawl, ceiling, aerial hit zones, dodge, dive damage, UV interception and restart passed')
}
{
 let e=solo()
 g.wound(e,110,.1);run(.6);g.stake();assert.equal(g.stats().kills,0)
 assert.equal(e.state,'down');g.fire();run(.1);assert.equal(e.state,'down')
 run(7.8);assert(e.hp>50&&e.state!=='down')
 e=solo();e.g.position.set(0,0,11.5);run(.1)
 if(mobile)elements['#water'].pointer('down',61,0,0)
 else events.keydown({code:'KeyG'})
 run(.2)
 assert(e.wet>4&&e.hp===76);assert.equal(g.params().flasks,3)
 assert(g.water.pools.some(a=>a.life>0))
 assert(g.scene.children.some(m=>m.visible&&m.userData.skill==='water'))
 g.wound(e,100,.1);run(.4)
 assert(g.closeTarget()===e)
 if(mobile)elements['#stake'].pointer('down',62,0,0)
 else events.keydown({code:'KeyE'})
 run(.15);assert(g.blade.g.visible);run(.21);assert.equal(g.stats().stake,0)
 assert(!g.blade.touching()&&g.blade.shaft.position.distanceTo(g.blade.heart)>.1)
 run(.12);assert.equal(g.stats().stake,1);assert(g.blade.g.parent===g.scene)
 assert(e.arms[0].flex[0].morphTargetInfluences[0]>.6)
 run(.08)
 const heart=g.blade.heart.clone(),inside=g.blade.shaft.position.clone()
 const end=new V(0,0,.145).applyQuaternion(g.blade.shaft.quaternion).add(inside)
 assert(g.blade.touching()&&end.distanceTo(heart)<.001&&inside.distanceTo(heart)>.14)
 const projected=heart.project(g.blade.camera)
 assert(Math.abs(projected.x)<.42&&Math.abs(projected.y)<.52)
 run(.75);assert(!g.blade.g.visible)
 e=solo();until(e,'ceiling',23);g.wound(e,120,0);run(1.4)
 assert(g.open(e.g.position.x,e.g.position.z)&&e.g.position.y===0)
 g.start([0,13],{primary:2,secondary:1,trap:1},[[0,5]])
 e=g.monsters[0];e.g.position.set(0,0,5);run(.1)
 assert(g.traps[0].active&&e.hp===100);g.wound(e,51,0);run(.1)
 assert.equal(g.stats().trap,1)
 e=g.monsters[1];e.g.position.set(0,0,11);e.g.rotation.set(0,0,0);run(.1)
 pointAt(e.torso);g.fire();run(.1)
 assert(g.arsenal[2].pump>0&&e.hp<63&&e.hp>0)
 assert.equal(g.stats().hits,1)
 events.keydown({code:'Digit2'});run(.45);assert.equal(g.params().weaponId,1)
 g.change(0);assert.equal(g.params().weaponId,1)
 events.keydown({code:'Digit1'});run(.45);assert.equal(g.params().weaponId,2)
 e=solo();until(e,'swarm');run(.42)
 const center=new V()
 g.hunters.swarmCenter(e,center)
 g.splash(center);run(.1)
 assert(!e.flock.cloud.visible&&e.g.visible&&e.wet>4&&e.hp===76)
 assert.notEqual(e.state,'swarm')
 e=solo();e.g.position.set(0,0,11);run(.07)
 g.cast();run(.22);pointAt(e.torso);g.fire()
 assert(e.hp<60&&e.hp>50,'Holy water boosts a body shot')
 e=solo();e.g.position.set(0,0,11.5);run(.08)
 g.stake();assert.equal(e.hp,84);assert.equal(g.stats().kills,0)
 e=solo();e.g.position.set(0,0,11);run(.07)
 g.change(1);run(.42);pointAt(e.torso);g.fire();run(1.2)
 assert.equal(e.pin,0)
 g.start([0,13],{primary:2,secondary:0,trap:0},[])
 e=g.monsters[0];e.g.position.set(0,0,11.2);run(.1)
 g.cast();run(.27);pointAt(e.torso);g.fire();run(.52)
 assert.equal(e.state,'down')
 g.stake();run(.46);assert.equal(g.stats().stake,1)
 console.log('Recovery, water, staking, falls, spring traps, shotgun and weapon slots passed')
}
// One shove, one contact beat. Test the actual keyboard and touch bindings,
// including overlap with a swipe and a runner coming from behind.
{
 function shove(){
  if(mobile){
   elements['#push'].pointer('down',48,5,5)
   elements['#push'].pointer('up',48,5,5)
  }else{
   events.keydown({code:'Space',preventDefault(){}})
   events.keyup({code:'Space'})
  }
 }
 const e=solo(1)
 e.g.position.set(0,0,11.58);e.active=true;e.state='strike'
 e.clock=e.duration=.48;e.struck=false
 run(.05)
 assert.equal(g.horde.allyCell,-1,'a solo crowd flooded the two-head field')
 const front=g.horde.spawn(.64,11.64),rear=g.horde.spawn(0,14.25)
 front.age=rear.age=1;front.swing=.56;rear.wait=1.5
 g.aim(0,1.65,7);shove();run(.05)
 assert.equal(g.stats().shots,0)
 assert.equal(e.state,'strike')
 run(.20)
 assert(e.stagger&&front.stagger&&rear.stagger&&rear.stagger.dz>0)
 assert(g.scene.children.some(m=>m.visible&&m.userData.skill==='shove'))
 assert(e.torso.rotation.x<-.31,'Vampire did not recoil')
 assert(front.head.z<front.chest.z-.08,'Thrall did not recoil')
 const highHip=e.torso.position.y,highHead=front.head.y
 assert(e.arms.some(a=>Math.abs(a.b.rotation.z)>.7))
 run(.11)
 assert(e.stun>0&&e.g.position.z<10.5&&e.state==='rush'&&e.hp===100)
 assert(front.live&&front.stun>0&&front.swing===0&&front.g.position.z<10.5)
 assert(rear.stun>0&&rear.live&&rear.g.position.z>14.25&&g.params().hp===100)
 assert.equal(g.params().ammo[0],30)
 run(.16)
 assert(e.torso.rotation.x>.22&&e.torso.position.y<highHip-.035,'Missing vampire catch step')
 assert(front.head.y<highHead-.07,'Thrall did not bend to recover')
 shove();run(.2)
 assert(e.stun<.14&&g.stats().shots===0)
 run(.26);assert(!e.stagger&&!front.stagger)
 const wall=solo(1)
 wall.g.position.set(9.12,0,-1);wall.stun=1
 g.hero.set(7.54,1.65,-1);g.aim(10,1.65,-1)
 shove();run(.41);assert(g.open(wall.g.position.x,wall.g.position.z,.28))
 assert(wall.stagger&&wall.stagger.travel<.9)
 g.wound(wall,200,.1);run(.04);assert(!wall.stagger&&wall.state==='down')
 const blocked=solo(1)
 blocked.g.position.set(10.76,0,-1);blocked.stun=1.4
 g.hero.set(9.12,1.65,-1);g.aim(12,1.65,-1)
 shove();run(.41);assert.equal(blocked.g.position.x,10.76)
 // A surrounding ring can be staggered again before their first stun
 // expires. Pin the pack against a tight boundary so they stay in reach.
 const {shove:makePush}=await import('./docs/shove.js')
 for(const hz of [30,60,120]){
  solo(0).hp=0
  g.hero.set(0,1.65,10)
  const ring=Array.from({length:12},(_,i)=>{
   const a=i*Math.PI/6
   const f=g.horde.spawn(1.55*Math.sin(a),10+1.55*Math.cos(a))
   f.age=1;f.swing=.56
   return f
  })
  const far=g.horde.spawn(0,12.6);far.age=1;far.stun=3
  const pulse=makePush({hero:g.hero,enemies:[],horde:g.horde,hunters:g.hunters,
   moveBy(){},sound(){}})
  const frames=Math.ceil(hz*.75)
  for(let n=1;n<=3;n++){
   assert(pulse.start())
   for(let i=1;i<=frames;i++){
    pulse.tick(1/hz);g.horde.tick(1/hz,{})
    if(i===frames-1)assert(!pulse.start(),'shove rearmed too soon')
    if(n>1)assert(ring.every(f=>!f.live||f.stun>0),'gap between staggers')
   }
   assert(pulse.ready&&!far.pushes)
   if(n<3)assert(ring.every(f=>f.pushes===n&&f.stun>0&&!f.swing))
  }
  assert(ring.every(f=>!f.live)&&g.stats().thralls===12)
 }
 console.log('360-degree shove, uninterrupted chain at 30/60/120 Hz, range and solid cover passed')
}
// Shoving thralls: a full follow-through flattens them and they haul back
// up; the third shove folds them for good. Unnoticed drifters roam the far
// halls between alarms and melt away without bodies.
{
 const push=()=>{events.keydown({code:'Space',preventDefault(){}});events.keyup({code:'Space'})}
 g.horde.ambient=false
 const e=solo(1)
 g.hero.set(0,1.65,10.2);g.aim(0,1.65,11.1)
 const th=g.horde.spawn(0,11.1);th.age=1;th.stun=.4
 push();run(.2)
 assert(th.live&&th.down>0&&th.pushes===1,'a close shove must topple')
 const slid=th.g.position.z
 run(.6)
 assert(th.g.position.z>slid+.35&&th.down>0&&th.rise===0,'the toppled runner must slide and lie flat')
 assert(th.head.y<.42&&th.chest.y<.3&&th.limbs.every(l=>l.foot.y>-.04&&l.foot.y<.2),'A knocked down thrall must lie on the floor')
 run(.5);assert(th.rise>0&&th.rise<1&&th.live,'missing the struggle up')
 run(.25);assert(!th.down&&th.rise===1&&th.live&&th.pushes===1)
 th.g.position.set(0,0,11.1);th.stun=1 // the hunter closes in and plants the shove
 push();run(.2);assert(th.down>0&&th.pushes===2)
 run(1.9);assert(!th.down&&th.live)
 th.g.position.set(0,0,11.1);th.stun=1
 push();run(.2)
 assert(!th.live&&th.pushes===0,'the third shove must fold them for good')
 assert(g.stats().thralls>0,'a shove kill must count')
 const th2=g.horde.spawn(-1.4,11.85);th2.age=1;th2.stun=2.2
 run(1.5);push();run(.2)
 assert(th2.live&&!th2.down&&th2.pushes===1&&th2.stun>0,'a distant shove only staggers')
 // Drifters: spawn pairs keep the wings busy and leave quietly.
 g.horde.ambient=true;solo(1)
 g.hero.set(0,1.65,10.2)
 run(4)
 assert(g.horde.crowd.some(f=>f.live&&f.roaming),'drifters must roam the wings')
 const before=g.stats().thralls
 g.hero.set(0,1.65,-24);g.horde.ambient=false
 run(8)
 assert(!g.horde.crowd.some(f=>f.live&&f.roaming),'unseen drifters must melt away')
 assert.equal(g.stats().thralls,before,'despawning cannot score')
 assert(!g.horde.crowd.some(f=>f.fall>0),'despawning cannot leave a body')
 g.horde.ambient=true
 console.log('Thrall shoves, topple with recovery, three-shove finish and roaming drifters passed')
}
// Impacts use this shot's result, including ADS fire and wounded thralls.
// A miss or a round fired into an already downed vampire gives no credit.
{
 const marker=elements['#marker']
 const e=solo(1)
 e.g.position.set(0,0,9);e.stun=3;e.g.rotation.y=0
 pointAt(e.torso);g.fire();run(.05)
 assert.equal(marker['data-hit'],'body');assert.equal(marker.style.opacity,'1')
 assert.equal(g.blood.spray.count,1);assert(g.blood.drops.count>=10)
 run(.09);pointAt(e.head);g.fire();run(.03)
 assert.equal(marker['data-hit'],'head');assert.equal(marker.style.opacity,'1')
 run(.27);assert.equal(marker.style.opacity,'0')
 g.aim(3,4,12);g.fire();run(.21)
 assert.equal(marker.style.opacity,'0');assert.equal(g.stats().hits,2)
 e.hp=1;pointAt(e.torso);g.fire();run(.04)
 assert.equal(marker['data-hit'],'down');assert.equal(e.state,'down')
 run(.4);pointAt(e.torso);g.fire();run(.05)
 assert.equal(marker.style.opacity,'0');assert.equal(g.stats().hits,3)
 assert(g.blood.stains.count>0)
 solo(0);g.monsters[0].hp=0
 assert.equal(g.blood.stains.count+g.blood.spray.count+g.blood.drops.count,0)
 const runner=g.horde.spawn(0,10);runner.age=1;runner.stun=2
 run(.04);g.aim(0,.78,10);g.fire();run(.04)
 assert.equal(marker['data-hit'],'body');assert.equal(runner.hp,1);assert(runner.live)
 assert.equal(g.stats().thralls,0)
 run(.09);g.aim(0,.78,10);g.fire();run(.04)
 assert.equal(marker['data-hit'],'down');assert.equal(marker.style.opacity,'1');assert(!runner.live)
 assert(g.blood.spray.count>=1)
 assert(g.blood.drops.count>=14)
 console.log('Body, head, knockdown, thrall, miss and repeated hit markers passed')
}
// Fire actual bolts through the weapon and hit-zone code. A nearby
// wall only counts on the far side of the body along the shot.
{
 function target(x,z,fromX,fromZ){
  const e=solo(1,1)
  g.hero.set(fromX,1.65,fromZ)
  e.g.position.set(x,0,z)
  e.g.rotation.y=Math.atan2(fromX-x,fromZ-z)
  return e
 }
 function shoot(e){
  assert.equal(pointAt(e.torso).target,e)
  g.fire()
  assert(e.hp<100&&e.stun>0)
 }
 for(const ePos of [
  [0,11,0,13],           // Open nave
  [8.12,-1,6,-1],        // Beyond reach of the wall
  [9.19,-1,9.19,1.6],    // Parallel to a wall
  [9.19,5,6.4,5],        // Open door
  [6.8,.76,6.8,-1.7],   // Stone tomb, not a wall
  [23.4,4.5,21,4.5]      // Through the old map boundary
 ]){
  const e=target(...ePos)
  shoot(e);assert.equal(e.pin,0)
 }
 let e=target(38.15,1.45,36,1.45)
 shoot(e);assert(e.pin>3)
 e=target(9.19,-1,6,-1)
 shoot(e)
 const start=e.g.position.clone()
 run(1.2)
 assert(e.pin>2&&e.g.position.distanceTo(start)<.001)
 assert.equal(elements['#preyName'].textContent,'Pinned')
 run(2.5);assert.equal(e.pin,0);assert(!e.anchor)
 e=target(-9.19,5,-7,5)
 shoot(e);assert(e.anchor?.panel)
 const panel=e.anchor.panel
 g.breach(panel);run(.04);assert.equal(e.pin,0)
 e=target(-9.19,5,-7,5)
 g.breach(panel);shoot(e);assert.equal(e.pin,0)
 e=solo(0,1)
 until(e,'ceiling',23);run(.24)
 const perch=e.g.position.clone()
 shoot(e);run(1.15)
 assert(e.pin>2&&e.state==='ceiling'&&e.g.position.distanceTo(perch)<.001)
 run(2.6);assert.equal(e.pin,0)
 until(e,'dive',5)
 console.log('Crossbow damage, wall direction, range, doors, breaches, ceiling pin and release passed')
}
// All advertised starts, spawns and trap sites must belong to one
// reachable component. A solid wall must stop both rounds and light.
g.start(entries[1],0,[])
g.flow(g.hero)
let islands=0
for(const [i,ok] of g.walkable.entries())if(ok&&g.field[i]===9999)islands++
assert.equal(islands,0)
for(const [x,z] of [...entries,...spots,...spawns]){
 assert(g.open(x,z,.32),'Blocked marker '+[x,z])
 assert(g.field[g.idx(x,z)]<9999,'Unreachable marker '+[x,z])
}
// Check the actual post faces, not just the centre of the room. Several
// supports sit on the edge of a landing and must stop lateral movement
// without cutting off the passage on the other side.
{
 const posts=g.colliders.filter(c=>c.kind==='pier'||c.kind==='jamb'||c.kind==='buttress'||c.radius)
 for(const c of posts)assert(!g.open(c.x,c.z,.1),'Hollow support '+[c.x,c.z])
 for(const [x,z] of [[28.39,-29.55],[33.61,-26.08],[18.71,13.05],[28.6,7.5],[38.5,15.5],
  [8.84,-35.3],[16.16,-28.7],[18.6,-30.24],[19.6,9.55],[38.3,-5.68],[12,-36.55]]){
  assert(!g.open(x,z,.1),'Missing masonry at '+[x,z])
 }
 for(const [x,z] of [[12.65,-5],[12.65,5],[20.7,4.5],[31,-32],[28,-32],[15,-34.25],[15,-29.75]]){
  assert(g.open(x,z,.34),'Blocked lane '+[x,z])
 }
 for(const [x,z,dx,dz] of [[31,-29.55,-1,0],[31,-26.08,1,0],[12.65,-5,0,1],[12.65,-5,0,-1],[11,-35.3,-1,0]]){
  const p=new V(x,0,z)
  for(let i=0;i<18;i++)g.moveBy(p,.31*dx,.31*dz,.34)
  assert(Math.hypot(p.x-x,p.z-z)<2.5,'Walked through pillar '+[x,z])
 }
 // At shoulder height the fluted shaft is narrower than the foot.
 assert(!g.open(4.82,7.5,.03)&&g.open(4.72,8.22,.03))
 assert(!g.hunters.visible(new V(5.6,1.65,7.5),new V(2.6,1.65,7.5)))
 assert(g.hunters.visible(new V(5.6,1.65,8.25),new V(2.6,1.65,8.25)))
 assert(!g.hunters.visible(new V(5.6,.14,8.25),new V(2.6,.14,8.25)))
 g.hero.set(5.6,1.65,7.5);g.aim(4,1.65,7.5)
 assert(Math.abs(g.aimHit().point.x-4.63)<.01)
 const skulls=g.scene.children.filter(o=>o.isInstancedMesh&&o.name==='Burial shelf')
 assert(skulls.length&&skulls.reduce((sum,o)=>sum+o.count,0)>300)
 console.log('Column footprints, shaft clearance, wall niches, tunnel and stairs, textured skulls passed')
}
assert(!g.open(10,0)&&g.open(10,5)&&g.open(10,-5))
assert(!g.open(0,-15)&&g.open(4.5,-15)&&g.open(-4.5,-15)&&g.open(16,-15))
assert(!g.open(-8,-20)&&g.open(15,9)&&!g.open(12,9))
const plan=diagram({entry:1,selected:new Set([0,1,2])})
assert.equal(plan.match(/role="button"/g).length,spots.length+entries.length)
assert.equal(plan.match(/aria-pressed="true"/g).length,4)
g.hero.set(6.8,1.65,-1)
g.aim(15,1.65,-1);assert(Math.abs(g.aimHit().point.x-9.68)<.02)
g.hero.set(6.8,1.65,5)
g.aim(15,1.65,5);assert(g.aimHit().point.x>19)
for(const panel of g.shutters)g.breach(panel)
assert.equal(g.breaches.length,63)
const beam=lightPath(1.95,0,g.colliders)
assert(beam.end< -4&&inLight(beam,{x:-5,y:.96,z:0})&&!inLight(beam,{x:-3.9,y:.96,z:0}))
assert(lightPath(1.04,10,g.colliders).end< -8)
for(const b of g.breaches){
 assert(b.end< -3&&b.end>b.start)
 assert(!inLight(b,{x:0,y:.89,z:b.z}))
 assert(!inLight(b,{x:-6,y:5,z:b.z}))
}
g.monsters[0].g.position.set(-5,0,0);g.monsters[1].g.position.set(-3,0,0)
run(.4)
assert.equal(g.monsters[0].hp,0);assert.equal(g.monsters[1].hp,100)
assert(g.monsters.slice(4).every(e=>(e.hp===e.maxHp||e.sealed)&&!e.active))
console.log('Connected floor plan, doors, '+spots.length+' trap sites, bullet cover and all 63 simultaneous breaches passed')
// The layout facade forwards the live geometry of the registered building,
// so a future second map can swap in before the next mission is assembled.
{
 const v=await import('./docs/vesper.js'),L=await import('./docs/layout.js')
 assert.equal(L.currentMap(),v.id)
 assert(L.walls===v.walls&&L.portals===v.portals&&L.cover===v.cover&&L.sector(44,-2)===v.sector(44,-2))
 assert(!L.useBuilding('harbor')&&L.currentMap()===v.id)
 assert(L.useBuilding(v.id))
 const list=L.listBuildings()
 assert.deepEqual(list[0],{id:v.id,name:v.name,playable:true})
 assert(list.some(b=>b.id==='abbessberg'&&b.playable),'the vault must stand open now its coven is here')
}
for(let ent of entries){
 g.start(ent,0,[]);result=null;run(75)
 console.log('Enemy pursuit from',ent,'ended at',result?.time,'health',g.params().hp)
 assert(result);assert.equal(g.params().hp,0)
 assert(g.monsters.slice(0,8).filter(e=>e.home!==sector(...ent)).every(e=>!e.active))
}
// Walk the loop with the actual collision map, including the north link.
const path=[{x:15,z:4.4},{x:16,z:-17.6},{x:4.5,z:-13.9},{x:7,z:5},{x:0,z:13}]
const route={}
g.start(entries[1],0,[])
for(const f of g.monsters){f.hp=0;f.g.visible=false}
for(const goal of path){
 for(let i=0;i<1400&&Math.hypot(g.hero.x-goal.x,g.hero.z-goal.z)>.16;i++){
  g.navigate(g.hero,goal,.075,route)
  assert(g.open(g.hero.x,g.hero.z,.28))
 }
 assert(Math.hypot(g.hero.x-goal.x,g.hero.z-goal.z)<.16,'Unreachable '+JSON.stringify(goal)+' from '+g.hero.toArray())
}
console.log('Traversed nave → cloister → crypt → nave')
// Keep the same sightline, first in the black aisle, then in firelight.
{
 const guard=solo(5)
 guard.g.position.set(31.8,0,-2.25);guard.g.rotation.y=0;guard.patrol=2
 g.hero.set(31.8,1.65,5.35)
 run(.35);assert.equal(guard.awaken,0)
 g.hero.set(29.25,1.65,4.4)
 run(.35);assert(guard.awaken>.2,'A torch should expose a player beyond close range')
}
// Traverse the torchlit flank through the side passages.
// Exercise the alternate door in each vault, both exits and the one-use chest.
{
 g.start(entries[3],{...makeKit(0),contract:{required:['bell','font','supplied'],lord:0}},spots.slice(20,23))
 assert.equal(g.traps.filter(t=>t.active).length,3)
 assert(!inTorchlight(31.8,5.35)&&inTorchlight(29.25,4.4))
 assert.deepEqual([0,1,2,3].map(room=>g.monsters.filter(e=>e.hp>0&&e.home===room).length),[3,1,1,2])
 assert.equal(g.mission.goal()[1].x,31.8)
 for(const e of g.monsters){e.hp=0;e.g.visible=false}
 assert(g.open(23,4.5)&&g.open(19,-20)&&!g.open(23,0)&&!g.open(19,-17))
 assert(!g.hunters.visible(new V(28,1.6,-2),new V(28,1.6,-6)))
 assert(g.hunters.visible(new V(31.8,1.6,-2),new V(31.8,1.6,-6)))
 const walker={}
 function walk(x,z){
  const target={x,z}
  for(let j=0;j<750&&Math.hypot(g.hero.x-x,g.hero.z-z)>.14;j++){
   g.navigate(g.hero,target,.075,walker)
   assert(g.open(g.hero.x,g.hero.z,.275))
  }
  assert(Math.hypot(g.hero.x-x,g.hero.z-z)<.15,'No route to '+[x,z])
 }
 walk(21,4.5);walk(25.35,-4);walk(31.8,-7.67)
 const stock=g.params().reserve[0]
 run(.2)
 assert(g.mission.state.supplied&&g.params().reserve[0]>stock)
 const refill=g.params().reserve[0]
 walk(31.8,-4);walk(31.8,-7.75);run(.2);assert.equal(g.params().reserve[0],refill)
 g.mission.ring();g.mission.splash(g.mission.font)
 assert.equal(g.mission.goal()[1].x,12.3)
 walk(36.65,-15);walk(27.75,-15);walk(17.55,-20);run(.1)
 assert(g.mission.state.awakened&&sector(g.hero.x,g.hero.z)===2)
 g.kill(g.monsters[7],'trap');walk(26.7,-20);run(.24)
 assert.equal(g.mission.goal()[1].z,14.42)
 assert(g.horde.crowd.some(e=>e.live&&sector(e.g.position.x,e.g.position.z)===3))
 g.start(entries[3],0,[]);assert(!g.mission.state.supplied)
 console.log('Ossuary flanking routes, cover, resupply, crypt approach and horde passed')
}
// Leave the player in a different room. Each guard should still make
// a full round on the map and perform three distinct actions en route.
{
 g.start([0,13],0,[])
 for(const e of g.monsters.slice(0,7)){
  g.hero.set(e.home===0?16:0,1.65,5)
  const last=e.g.position.clone(),actions=new Set(),head=new V(),hand=new V()
  let distance=0,raised=false,scanned=false
  for(let i=0;i<1620;i++){
   g.hunters.step(e,1/30,i/30,false,false)
   const p=e.g.position,step=p.distanceTo(last)
   assert(!e.active&&sector(p.x,p.z)===e.home&&g.open(p.x,p.z,.276))
   assert(step<.08)
   distance+=step;last.copy(p)
   assert.equal(e.crouch,0)
   assert(e.torso.position.y>(e.kind==='Ravager'?.78:.93),'Guard '+e.id+' sank during '+(e.activity||'patrol'))
   if(e.gesture>.65)actions.add(e.activity)
   if(e.listen>.6&&Math.abs(e.glance)>.28)scanned=true
   if(Math.max(e.inspect,e.scent)>.84){
    e.head.getWorldPosition(head)
    if(e.arms.some(a=>a.wrist.getWorldPosition(hand).distanceTo(head)<.58))raised=true
   }
  }
  assert(e.lap>=1&&distance>14&&actions.size>=3&&raised&&scanned,'Incomplete patrol for guard '+e.id)
 }
 const guard=solo(0)
 run(.8)
 assert(!guard.active&&guard.awaken===0,'The guard at vigil saw behind its back')
 run(4)
 assert(!guard.active,'Distant guard attacked before approaching')
 run(5)
 assert(guard.active,'The guard failed to notice the player after turning around')
 console.log('Seven patrol circuits, hand gestures, head turns and directional detection passed')
}
// Noise behind the east wall draws a guard to the last known gunshot,
// without revealing a silent player's subsequent movement.
{
 const e=solo(5)
 e.g.position.set(12,0,0);g.hero.set(8,1.65,0)
 g.hunters.hear(g.hero,17);g.hero.set(7,1.65,-1.4)
 run(.86)
 assert.equal(e.state,'search');assert.equal(e.memory.x,8);assert.equal(e.memory.z,0)
 const guard=solo(4);g.hero.set(17.62,1.65,5.94)
 const p=guard.g.position.clone();run(1.18)
 assert(guard.g.position.distanceTo(p)>.25)
 console.log('Off-screen patrols and last-known-position search passed')
}
// A noisy burst escalates the response. Both listeners lose the trail
// behind masonry, and a quiet player gets a window to reposition.
{
 g.start([0,13],0,[])
 run(4);assert.equal(g.hunters.alertLevel(),0)
 run(4.2);assert.equal(g.monsters.filter(e=>e.active).length,1)
 g.start([0,13],0,[]);g.mission.ring();run(1.2)
 assert(!g.monsters.some(e=>e.active),'Bell disclosed the player to every guard')
 g.start([0,13],0,[])
 const [a,b]=g.monsters
 for(const f of g.monsters.slice(2))f.hp=0
 a.g.position.set(11.38,0,0);b.g.position.set(11.56,0,-1.63)
 g.hero.set(8,1.65,0);g.hunters.hear(g.hero,17)
 run(.8);assert.equal(a.state,'search');assert(!b.active)
 for(let i=0;i<4;i++)g.hunters.hear(g.hero,17)
 g.hero.set(-7.4,1.65,12.6);run(.84)
 assert(a.active&&b.active&&g.hunters.alertLevel()===2)
 assert(a.memory.x===8&&b.memory.x===8)
 run(5.1)
 assert(!a.active&&!b.active&&g.hunters.noise===0)
 const runner=g.horde.spawn(11.48,0)
 runner.age=1;g.horde.hear(new V(8,1.65,0),17);run(3.2)
 assert.equal(runner.track,0);assert.equal(runner.trail.x,8)
 const guard=solo(1)
 guard.g.position.set(0,0,11.3);guard.state='recover';guard.active=true
 guard.g.rotation.y=0;guard.clock=guard.duration=.1;guard.landed=false;guard.connected=true
 run(.25);assert.equal(guard.state,'withdraw')
 g.hero.set(17.62,1.65,5.94);run(10)
 assert(!guard.active&&guard.state==='idle')
 console.log('Quiet opening, single investigator, burst response, withdrawal, lost trail and return to patrol passed')
}
// Use the real scene, aim ray and weapon code, isolating runners from the
// eight vampires so we can attribute hits and damage to the right enemy.
{
 const h=g.horde
 function clearRoom(weapon=0,trap=0,placed=[]){
  g.start([0,10],{primary:weapon,secondary:weapon===0?1:0,trap},placed)
  for(const f of g.monsters){f.hp=0;f.g.visible=false}
  g.horde.ambient=false // exact rite-pack counts follow; drifters have their own block
  assert.equal(h.alive,0);assert.equal(g.stats().thralls,0);assert.equal(g.stats().bestStreak,0)
 }
 function stand(x,z){
  const e=h.spawn(x,z)
  e.age=1;e.stun=1.2
  return e
 }
 for(const weapon of [0,1,2,3,4]){
  clearRoom(weapon)
  const e=stand(0,7);run(.05)
  g.aim(0,.78,7);assert.equal(g.aimHit().target,e)
  g.fire()
  if(weapon!==2){
   assert(e.live&&e.hp===1&&e.hurt>0)
   assert.equal(g.stats().thralls,0)
   e.stun=3
   run(weapon===1?1.35:.51);g.aim(0,.69,7);g.fire()
  }
  assert(!e.live&&e.fall>0)
  assert.equal(g.stats().thralls,1);assert.equal(g.stats().hits,weapon===2?1:2)
  assert.equal(g.stats().kills,0);assert.equal(g.stats().downs,0)
  const impact=e.head.clone()
  run(.13);assert(e.head.distanceTo(impact)>.04&&e.fall>0)
  // A low shot can roll the head up on a bounce. Check at the end
  // of the 1.3-second physics window, before the pose is pooled.
  run(1.16);assert(e.fall>0&&e.head.y<.36)
  assert(e.rag.joints.every(p=>Number.isFinite(p.length())&&p.y>=.035))
  run(.88);assert.equal(e.fall,0)
 }
 const fresh=stand(0,7);run(.05)
 assert.equal(fresh.hp,2)
 g.aim(...fresh.head.toArray());assert.equal(g.aimHit().zone,'head')
 g.fire();assert(!fresh.live&&g.stats().heads===1)
 // Start the same stride at different frame rates. Direction must
 // follow the shot, and feet and mask must stay on the paving.
 function collapse(rate,x,part){
  clearRoom()
  const e=stand(0,7)
  e.stun=0;e.pace=.78;e.phase=1.1;h.tick(0,g.mission.state)
  const at=part==='head'?e.head:e.limbs[0].knee
  h.drop(e,'hit',at,g.hero.clone().set(x,0,-.35).normalize(),4.3)
  for(let i=0;i<rate/3;i++)h.tick(1/rate,g.mission.state)
  const pos=e.head.clone()
  for(let i=0;i<rate;i++)h.tick(1/rate,g.mission.state)
  assert(!e.live&&e.fall>0&&e.head.y<.36)
  assert(e.rag.joints.every(p=>p.y>.03&&Number.isFinite(p.length())))
  return pos
 }
 const right=collapse(60,1,'head'),left=collapse(60,-1,'head')
 assert(right.x>left.x+.4)
 assert(right.distanceTo(collapse(60,1,'knee'))>.25)
 for(const fps of [30,120])assert(right.distanceTo(collapse(fps,1,'head'))<.001)
 clearRoom()
 const blocked=stand(5,5);run(.05)
 g.hero.set(2,1.65,5)
 g.aim(...blocked.chest.toArray());assert.notEqual(g.aimHit().target,blocked)
 g.fire();assert(blocked.live)
 clearRoom()
 for(const x of [-.58,0,.58])stand(x,8.95)
 run(.04);g.aim(0,1,9);g.stake()
 assert.equal(g.stats().thralls,3);assert.equal(g.stats().bestStreak,3);assert.equal(h.alive,0)
 for(const trap of [0,1]){
  clearRoom(0,trap,[[0,5]])
  stand(0,5);stand(1.64,5);stand(-1.68,5);run(.06)
  assert.equal(g.stats().thralls,trap?1:3);assert(!g.traps[0].active)
 }
 clearRoom()
 stand(0,6);stand(1.23,6);stand(-1.34,6)
 run(.04);g.aim(0,1.1,6);g.cast();run(.63)
 assert.equal(g.stats().thralls,3)
 const pool=g.water.pools.find(a=>a.life>0)
 assert(pool);stand(pool.g.position.x,pool.g.position.z);run(.04)
 assert.equal(g.stats().thralls,4)
 clearRoom()
 g.hero.set(-8,1.65,8);g.aim(-9.95,1.95,5);g.fire()
 stand(-5,5);run(.07)
 assert.equal(g.stats().thralls,1)
 clearRoom()
 g.mission.ring();run(2.5)
 assert.equal(h.alive,4)
 g.mission.state.cool=0;g.mission.ring()
 assert(h.crowd.filter(e=>e.live).every(e=>e.stun>3))
 run(2.5);assert.equal(h.alive,4)
 // Local gunfire advances the next group. A sprint alone doesn't.
 h.hear(g.hero,8);run(.8);assert.equal(h.alive,4)
 h.hear(g.hero,22);run(.8);assert.equal(h.alive,7)
 g.mission.splash(g.mission.font);run(2.9)
 assert.equal(h.alive,14)
 run(4.95);assert.equal(h.alive,18)
 clearRoom()
 const boss=g.monsters[7];boss.hp=1;g.kill(boss,'trap')
 run(.2);assert.equal(h.alive,33)
 run(4);const cap=mobile?56:80
 assert.equal(h.alive,cap)
 for(const e of h.crowd){
  assert(e.live)
  const p=e.g.position
  if(!g.open(p.x,p.z,.24)){
   const c=e.climb?.c
   assert(c&&p.y>=c.h-1e-5,'Crowd clipped through cover')
   assert(g.colliders.every(o=>o===c||o.base||Math.abs(p.x-o.x)>=o.w+.24||Math.abs(p.z-o.z)>=o.d+.24))
  }
 }
 const before=g.params().hp
 run(1.5);assert(g.params().hp<before&&g.params().hp>=before-24)
 assert(h.crowd.some(e=>e.g.position.z>6))
 assert(h.crowd.every(e=>Math.hypot(e.g.position.x-g.hero.x,e.g.position.z-g.hero.z)>.72))
 for(const e of h.crowd.slice(0,9))h.drop(e,'hit')
 assert.equal(h.alive,cap-9)
 run(2.9);assert.equal(h.alive,cap)
 assert.equal(g.stats().thralls,9);assert.equal(g.stats().kills,1)
 g.hero.set(0,1.65,13.9);run(.12);assert(g.stats().escaped)
 clearRoom();run(3);assert.equal(h.alive,0)
 // Freeze more than a whole wave, recycle the same slots, and verify
 // that the oldest poses are recycled while the newest remain.
 const bodies=()=>g.scene.children.filter(m=>m.name==='Fallen thralls')
 assert.equal(bodies().length,0)
 for(let wave=0;wave<3;wave++){
  for(let i=0;i<30;i++){
   const e=stand(i%6-2.5,2+Math.floor(i/6))
   e.phase=i;e.angle=0;h.drop(e,'hit',e.chest,g.hero.clone().set(0,0,-1),1)
  }
  run(1.54)
  assert(!h.crowd.some(e=>e.live||e.fall))
 }
 run(3)
 h.tick(0,g.mission.state)
 const pages=bodies()
 assert.equal(h.bodyLimit,mobile?12:24)
 assert.equal(h.bodies,h.bodyLimit)
 assert.equal(pages.slice(0,5).reduce((n,m)=>n+m.count,0),h.bodyLimit)
 assert.equal(pages.at(-1).count,h.bodyLimit*2)
 assert.equal(h.alive,0);assert.equal(g.stats().thralls,90)
 for(let i=0;i<cap;i++)assert(h.spawn(0,5))
 assert.equal(h.bodies,h.bodyLimit)
 clearRoom();assert.equal(bodies().length,0);assert.equal(h.bodies,0)
 console.log('90 deaths, bounded corpse pool, full live pool reuse and mission cleanup passed')
 // A doorway can receive repeated kills or a whole blast in one tick.
 // Check the actual frozen instance transforms as well as the solver.
 for(const batch of [1,30]){
  clearRoom()
  const dir=g.hero.clone().set(0,0,-1)
  for(let i=0;i<90;i+=batch){
   const fallen=[]
   for(let j=0;j<batch;j++){
    const e=stand(0,7)
    e.angle=0;e.phase=1.1;e.side=1
    h.drop(e,'hit',e.chest,dir,1)
    fallen.push(e)
   }
   for(let frame=0;frame<85;frame++)h.tick(1/60,g.mission.state)
   for(const e of fallen){
    assert.equal(e.fall,0)
    for(const p of e.rag.joints)assert(p.y-floorY(p.x,p.z)<.6,'corpse tower')
   }
   const hips=bodies().slice(5,10).flatMap(m=>Array.from({length:m.count},(_,i)=>m.instanceMatrix.array[16*i+13]))
   assert.equal(hips.length,h.bodies)
   assert(hips.length<=3&&Math.min(...hips)<.17&&Math.max(...hips)<.4,'floating or stacked bodies')
  }
 }
 clearRoom()
 console.log('Doorway kills and simultaneous blasts keep a grounded, shallow pile')
 console.log('Thrall body hits, buckshot, headshots, cover, jab, traps, water, sunlight, both rites, bell stun, '+cap+' runners, reinforcement, extraction and reset passed')
}
// Exercise every draw and all five signature attacks without relying on
// the random source or on the combat director's choice of approach.
{
 let previous,seed=917
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const draws=new Set()
 for(let i=0;i<1000;i++){
  const c=rollContract(previous,rng)
  assert.equal(c.required.length,3);assert.equal(new Set(c.required).size,3)
  assert(c.required.some(id=>['tower','vault','forge','relic'].includes(id)))
  assert.notDeepEqual(previous?.required,c.required);assert.notEqual(previous?.lord,c.lord)
  previous=c;draws.add(c.required.join(',')+'/'+c.lord)
 }
 assert(draws.size>450)
 const begin=lord=>{
  g.start([0,13],{...makeKit(0),tool:2,contract:{required:['tower','vault','heart'],lord}},[])
  for(const e of g.monsters.slice(0,7)){e.hp=0;e.g.visible=false}
  g.horde.ambient=false // this block counts rite packs to the runner
  return g.mission.state
 }
 const m=begin(1)
 const walker={}
 function walk(x,z){
  for(let i=0;i<1300&&Math.hypot(g.hero.x-x,g.hero.z-z)>.15;i++)g.navigate(g.hero,{x,z},.09,walker)
  assert(Math.hypot(g.hero.x-x,g.hero.z-z)<.16,'Unreachable '+[x,z])
  run(.04);assert(Math.abs(g.hero.y-1.65-floorY(x,z))<.1)
 }
 walk(16,11.5);walk(24,11.5);walk(31,11.5)
 assert.equal(g.horde.alive,5)
 for(const t of g.mission.targets.filter(t=>t.id==='tower')){
  g.aim(...t.g.position.toArray());assert.equal(g.aimHit().target,t)
  g.fire();run(.17)
 }
 assert(m.tower&&m.count===1)
 g.useGear();run(.15)
 assert.equal(g.gear.location.y,5.04)
 walk(31.8,-31.8);walk(22,-32);walk(13.45,-32)
 assert(m.defend&&m.hold>0&&!m.vault)
 run(1.1);const before=m.hold
 walk(16.5,-32);run(.6);assert(m.hold<before)
 walk(13.3,-32);g.aim(13.4,-4.5,-33);g.cast();run(1.1)
 assert(g.water.pools.some(a=>a.life&&a.g.position.y===-4.5))
 run(4);assert(m.vault&&m.count===2)
 walk(11.2,-20.7);assert(!m.awakened)
 walk(0,-10);g.aim(0,2.58,-12.23);g.fire();run(.2);assert(m.heart)
 walk(11.2,-20.7);assert(m.awakened&&m.count===3)
 for(const [lord,definition] of lords.entries()){
  if(definition.building)continue // the Abbess haunts only her own ground; tested on the vault
  const ms=begin(lord),boss=g.monsters[7]
  assert(!ms.awakened&&ms.count===0&&ms.seals===0&&boss.sealed)
  g.hero.set(11.2,1.65,-20.7)
  Object.assign(ms,{heart:true,tower:true,vault:true,next:0})
  const tick=dt=>g.mission.tick(dt,1)
  tick(.01)
  assert(ms.awakened&&ms.chant>0&&boss.hp===definition.hp&&boss.kind===definition.name)
  // The first flask and a lethal burst must bounce off the opening ward.
  const point=boss.torso.getWorldPosition(g.hero.clone())
  g.splash(point);g.wound(boss,9999,8)
  assert(boss.ward&&ms.chant>0&&!boss.wet&&boss.hp===definition.hp)
  tick(1.51);assert(!boss.ward&&ms.chant>0)
  g.splash(point);assert.equal(ms.chant,0);assert(boss.wet>0)
  const health=boss.hp;g.splash(point);assert.equal(boss.hp,health)
  boss.wet=boss.stun=0;ms.next=0;tick(.01);tick(2.1)
  if(lord===1)assert.equal(g.horde.alive,4)
  assert.equal(g.params().hp,[74,80,66,78,65][lord])
  if(lord===2){
   ms.next=0;tick(.02);g.hero.set(16,1.65,-19);tick(2.1)
   assert.equal(g.params().hp,66)
  }
  if(lord===3||lord===4){
   const hp=g.params().hp
   ms.next=0;tick(.02)
   if(lord===3)g.hero.set(7,1.65,-21.9)
   else g.hero.set(11.2,1.03,-20.7)
   tick(2.1);assert.equal(g.params().hp,hp)
   g.hero.set(11.2,1.65,-20.7)
  }
  // Walk through both breaks with actual AI, including flight and
  // landing. A volley cannot remove two health segments in one frame.
  for(const phase of [2,3]){
   const origin=boss.g.position.clone()
   for(let i=0;i<10;i++)g.wound(boss,1000,.5)
   assert.equal(ms.phase,phase);assert.equal(boss.hp,Math.ceil(definition.hp*(4-phase)/3))
   assert(boss.ward&&boss.state==='swarm'&&!boss.wet&&!boss.pin,JSON.stringify({phase,lord,origin,state:boss.state,ward:boss.ward,hero:g.hero}))
   if(phase===3)assert(ms.chant>0,'Fleeing as bats must not cancel a marked strike')
   for(let i=0;i<240&&boss.ward;i++)run(1/60)
   assert(!boss.ward&&ms.chant>0&&boss.g.position.distanceTo(origin)>1.9)
   assert(g.open(boss.g.position.x,boss.g.position.z,.31))
  }
  // The last phase adds two freshly aimed strikes, or a larger brood.
  const brood=g.horde.alive
  tick(2.2)
  assert(!ms.chant)
  if(lord===1)assert.equal(g.horde.alive,brood+8)
  else if(lord===0||lord===2){
   for(let i=0;i<2;i++){
    tick(.86);assert(ms.chant>1)
    const hp=g.params().hp
    const left=g.hero.x<14
    g.hero.set(left?17.2:10.8,1.65,left?-18.6:-21.7)
    tick(1.2);assert(!ms.chant)
    if(lord===0)assert.equal(g.params().hp,hp)
   }
   tick(.86);assert(!ms.chant)
  }
  g.wound(boss,1000,.1)
  assert.equal(boss.state,'down')
  g.kill(boss,'trap');assert(ms.escape)
 }
 g.horde.ambient=true
 console.log('Randomized mission draws, both stairs, seal shots, tomb defence, holy water and five boss powers passed')
}
// Both orders work. A ranged splash saves the exposure of standing at
// the tree, and ringing the bell is also possible with an empty weapon.
{
 g.start(entries[2],{...makeKit(0),contract:{required:['bell','font','heart'],lord:0}},[])
 const ms=g.mission.state,boss=g.monsters[7]
 g.hero.set(16.7,1.65,.6);run(1)
 assert(ms.progress>0&&!ms.font)
 g.hero.set(17,1.65,5);run(1);assert.equal(ms.progress,0)
 g.aim(16.7,1.2,-2.4);g.cast();run(.8)
 assert(ms.font&&!ms.bell&&g.params().flasks===4)
 g.hero.set(12,1.65,-20);run(.08);assert(boss.sealed&&!boss.g.visible)
 g.hero.set(.64,1.65,-3.3);g.stake();run(.1);assert(ms.bell&&ms.cool>9)
 assert(g.monsters[0].stun>2)
 g.hero.set(11,1.65,-20);run(.1);assert(!ms.awakened&&ms.count===2)
 g.hero.set(0,1.65,-10);run(.06);g.aim(0,2.58,-12.23);g.fire();run(.12);assert(ms.heart)
 g.hero.set(11,1.65,-20);run(.1);assert(ms.awakened&&boss.hp===lords[0].hp)
 ms.next=0;run(.1);assert(ms.chant>0)
 const pool=g.water.pools[0];pool.life=7;pool.g.position.copy(boss.g.position)
 run(1.38);assert(!boss.ward&&!boss.wet&&ms.chant>0)
 g.splash(boss.torso.getWorldPosition(g.hero.clone()));assert.equal(ms.chant,0)
 boss.wet=boss.stun=0;ms.next=0;run(.1)
 const hp=g.params().hp
 g.hero.set(16,1.65,-19);run(2.1)
 assert.equal(g.params().hp,hp)
 g.kill(boss,'trap');assert(ms.escape&&!g.stats().escaped)
 g.hero.set(0,1.65,13.7);run(.1);assert(g.stats().escaped)
 console.log('Font first, ritual gate, curse cancellation, dodge and extraction passed')
}
g.start([0,13],{...makeKit(1),tool:3,contract:{required:['bell','font','tower'],lord:0}},[]);result=null
g.aim(0,5.58,-4.95);g.fire();run(.12)
assert(g.mission.state.bell)
const visited=new Set(),walker={}
for(let attempt=0;attempt<1000&&!result;attempt++){
 const room=sector(g.hero.x,g.hero.z),ms=g.mission.state
 visited.add(room)
 if(g.flier.attached){
  if(mobile){
   const button=elements['#struggle']
   button.pointer('down',43,22,33);button.pointer('up',43,22,33)
  }else{events.keydown({code:'Space'});events.keyup({code:'Space'})}
  run(.15);continue
 }
 if(g.flier.hp&&g.hunters.visible(g.hero,g.flier.g.position)){
  g.aim(...g.flier.g.position.toArray());g.fire()
 }
 if(ms.awakened&&g.params().hp<=65&&!g.gear.left)g.useGear()
 let live=g.monsters.filter(e=>e.hp>0).sort((a,b)=>a.g.position.distanceTo(g.hero)-b.g.position.distanceTo(g.hero))
 const down=live.find(e=>e.state==='down'&&e.clock<=0&&e.g.position.distanceTo(g.hero)<12)
 let target=live.find(e=>e.state!=='down'&&(pointAt(e.head).target===e||pointAt(e.torso).target===e))
 if(target&&!target.ward){
  if(target.chant&&g.params().flasks&&target.g.position.distanceTo(g.hero)<8){
   pointAt(target.torso);g.cast()
  }
  if(pointAt(target.head).target!==target)pointAt(target.torso)
  g.fire()
 }
 if(down){
  pointAt(down.torso)
  if(g.closeTarget())g.stake()
 }
 const next=down||live.find(e=>e.home===room)
 let goal=next?.g.position
 if(ms.escape)goal={x:0,z:13.5}
 else if(!next&&!ms.tower){
  goal={x:30.7,z:11.5}
  if(g.hero.x>29&&g.hero.z>7){
   const t=g.mission.targets.find(t=>t.g.visible)
   if(t){g.aim(...t.g.position.toArray());g.fire()}
  }
 }
 else if(!next)goal=!ms.font?{x:16.7,z:.55}:!ms.awakened?{x:16,z:-17}:g.monsters[7].g.position
 if(goal&&(!target||down||ms.escape)){
  for(let i=0;i<9&&Math.hypot(g.hero.x-goal.x,g.hero.z-goal.z)>.86;i++)g.navigate(g.hero,goal,.077,walker)
 }
 run(.15)
}
// Pursuit can take a detour into the ossuary. All three objectives still matter.
assert([0,1,2].every(room=>visited.has(room)))
assert(result?.escaped&&result.bossSlain,JSON.stringify({result,hero:g.hero,stats:g.stats(),boss:g.monsters[7].hp}));console.log('Crossbow and stake extraction via the direct route',result)
{
 const seed=simulationSeed
 g.horde.ambient=false
 const visible=()=>g.scene.children.some(o=>o.name==='Vampire attack'&&o.visible)
 function windup(id,d,kind,bonuses={}){
  const e=solo(id,{primary:0,secondary:1,trap:0,tool:0,bonuses})
  assert(!visible())
  e.g.position.set(0,0,13-d)
  Object.assign(e,{active:true,state:'rush',clock:3,dodge:2,specialWait:0,hp:60})
  e.resetMotion()
  run(.1)
  assert.equal(e.state,kind)
  run(e.cast.wind-.2)
  assert(visible())
  assert.equal(g.params().hp,100)
  return e
 }
 let e=windup(1,5,'pounce')
 assert(e.g.position.z>10&&e.g.position.z<12.32)
 run(.28)
 assert(Math.abs(e.g.position.z-12.32)<.02)
 assert.equal(g.params().hp,75)
 run(.46);assert.equal(g.params().hp,75)
 e=windup(5,5,'pounce')
 g.hero.x+=2.1
 run(.31)
 assert(Math.abs(e.g.position.x)<.01&&g.params().hp===100,'Leap tracked a dodging hunter')
 e=windup(1,5,'pounce')
 // A guest joining mid-leap must keep the interpolated body position
 // while displaying the same stationary destination as the host.
 const copy=g.monsters[5],c=e.cast
 copy.hp=60;copy.g.position.copy(e.g.position)
 g.hunters.mirrorAttacks([[5,c.kind,c.origin.x,c.origin.z,c.wind,c.yaw,c.reach,c.elapsed,0,60],
  [1,c.kind,c.origin.x,c.origin.z,c.wind,c.yaw,c.reach,c.elapsed,0,60]])
 assert(copy.g.position.equals(e.g.position)&&copy.cast.origin.equals(c.origin))
 assert.equal(copy.state,'pounce')
 copy.hp=0;copy.g.visible=false
 e.pin=1;run(.4)
 assert(!visible()&&g.params().hp===100&&e.g.position.z<12.32,'Pin failed to cancel leap')
 // A sunbeam in an otherwise visible lane blocks the leap.
 e=solo(1)
 e.g.position.set(0,0,8)
 Object.assign(e,{active:true,state:'rush',clock:3,dodge:2,specialWait:0})
 const unsafe=g.sun.unsafe
 g.sun.unsafe=(x,z)=>z>9.6&&z<9.9
 try{run(.1);assert.equal(e.state,'rush')}finally{g.sun.unsafe=unsafe}
 e=windup(5,1.9,'maul')
 run(.23);assert.equal(g.params().hp,87)
 run(.42);assert.equal(g.params().hp,74)
 run(.35);assert.equal(g.params().hp,74)
 e=windup(1,1.85,'maul')
 run(.24);g.hero.z=e.g.position.z-1
 run(.5);assert.equal(g.params().hp,87)
 console.log('Ravager leap, locked landing, pin interrupt and two independent claw hits passed')
 e=windup(1,3.1,'sweep')
 run(.5);assert.equal(g.params().hp,77)
 e=windup(1,3.1,'sweep')
 g.hero.z=e.g.position.z-2
 run(.24);assert.equal(g.params().hp,100)
 e=windup(3,2.82,'rupture')
 g.hero.z=e.g.position.z-2
 run(.45);assert.equal(g.params().hp,74)
 e=windup(2,6,'funnel')
 const {inAttack}=await import('./docs/coven-attacks.js')
 assert(!inAttack(e.cast,g.hero,()=>false))
 run(.18);assert.equal(e.hp,67)
 run(.6);assert.equal(e.hp,81);assert.equal(g.params().hp,79)
 e=windup(2,6,'funnel')
 g.hero.x+=1.4
 run(.76);assert.equal(e.hp,60);assert.equal(g.params().hp,100)
 e=windup(2,6,'funnel',{startShield:40})
 run(.76);assert.equal(e.hp,60);assert.equal(g.params().hp,100)
 e=windup(2,6,'funnel')
 g.wound(e,10,.3);run(.33)
 assert(!visible());assert.equal(g.params().hp,100)
 g.horde.ambient=true
 simulationSeed=seed
 console.log('Vampire wind-ups, melee sectors, siphon healing, cover, ward, evasion and interruption passed')
}
// Shadow smoke and the fixed, audible dodge window.
{
 const seed=simulationSeed
 g.horde.ambient=false
 function flank(){
  const e=solo(4)
  shadowSounds.length=0
  assert.equal(e.kind,'Shadow')
  g.hero.set(0,1.65,7);g.aim(0,1.6,1)
  e.g.position.set(0,0,1);e.g.rotation.set(0,0,0)
  Object.assign(e,{active:true,state:'rush',clock:3,wait:0,cooldown:0})
  until(e,'swarm',.4);run(.32)
  assert(e.flock.cloud.visible&&!e.g.visible)
  assert.equal(g.hunters.sample(e).length,27)
  assert(e.sink.z>8.3)
  assert.deepEqual(shadowSounds,['shadowSlip'])
  return e
 }
 const e=flank(),smoke=g.hunters.sample(e)
 until(e,'ambush',2)
 assert(!e.flock.cloud.visible&&e.g.visible)
 assert.deepEqual(shadowSounds,['shadowSlip','shadowTell'])
 const c=e.cast,cast=[4,'ambush',c.origin.x,c.origin.z,c.wind,c.yaw,c.reach,.1,0,e.hp]
 run(.35);g.keys.KeyD=true;run(c.wind-.24);g.keys.KeyD=false
 assert.equal(g.params().hp,100)
 assert.deepEqual(shadowSounds,['shadowSlip','shadowTell','shadowCut'])
 const f=flank()
 until(f,'ambush',2);run(f.cast.wind-.1)
 assert.equal(g.params().hp,100)
 run(.5);assert.equal(g.params().hp,64)
 const h=flank()
 until(h,'ambush',2);g.wound(h,10,.3);run(1.25)
 assert.equal(g.params().hp,100);assert(!shadowSounds.includes('shadowCut'))
 const soaked=flank(),center=g.hero.clone()
 g.hunters.swarmCenter(soaked,center)
 g.splash(center);run(.25)
 assert(soaked.wet>4&&soaked.g.visible&&!soaked.flock.cloud.visible)
 assert(!shadowSounds.includes('shadowTell'))
 // Duplicated guest snapshots must not replay the cue or run local damage.
 const guest=solo(4)
 shadowSounds.length=0
 for(let i=0;i<2;i++){
  g.hunters.receive(guest,smoke);g.hunters.playback(guest,.016,i*.016)
  assert(guest.flock.cloud.visible&&!guest.g.visible)
 }
 for(const elapsed of [.1,.2,c.wind,c.wind+.1]){
  cast[7]=elapsed;g.hunters.mirrorAttacks([cast])
 }
 assert(guest.g.visible&&!guest.flock.cloud.visible)
 assert.deepEqual(shadowSounds,['shadowSlip','shadowTell','shadowCut'])
 assert.equal(g.params().hp,100)
 g.horde.ambient=true
 simulationSeed=seed
 console.log('Shadow smoke, locked sidestep, heavy hit, interrupt and guest cue passed')
}
// The sword has an independent input lifecycle and no ammunition pool.
{
 const seed=simulationSeed
 g.horde.ambient=false
 const surface=elements['#world'].child
 const down=code=>events.keydown({code}),up=code=>events.keyup({code})
 const press=button=>surface.onmousedown({button}),release=button=>events.mouseup({button})
 const tap=code=>{down(code);up(code)}
 const e=solo(),wing=g.monsters[1],back=g.monsters[2]
 g.hero.set(0,1.65,7);g.aim(0,1.6,2)
 for(const [f,x,z] of [[e,0,5.5],[wing,1.2,5.8],[back,0,8.5]]){
  f.hp=150;f.g.visible=true;f.g.position.set(x,0,z);f.stun=10
 }
 const rounds=g.params().ammo.slice()
 tap('Digit3');run(.45)
 assert(g.cane.equipped&&g.sword.g.visible&&g.arsenal.every(a=>!a.g.visible))
 press(0);run(.05);release(0);run(.4)
 assert.deepEqual([e.hp,wing.hp,back.hp],[90,150,150])
 press(0);run(.3)
 assert.equal(e.hp,90)
 run(1.1);release(0);run(.22)
 assert.deepEqual([e.hp,wing.hp,back.hp],[8,68,150])
 assert.deepEqual(g.params().ammo,rounds)
 assert.equal(g.stats().shots,0)
 press(2);run(.1)
 assert(g.cane.blocking)
 g.damage(e,20);assert.equal(g.params().hp,100)
 g.damage(back,20);assert(g.params().hp<100)
 press(0);release(0);run(.2)
 assert(back.stagger&&e.stagger&&wing.stagger)
 assert.equal(e.hp,8)
 release(2);if(mobile){press(2);release(2)}
 run(.6);assert(!g.cane.blocking)
 const p=g.hero.clone()
 down('KeyD');tap('Space');up('KeyD');run(.25)
 // The wall beside this aisle stops a sideways dodge.
 assert(g.hero.x-p.x>.55&&g.hero.x-p.x<.78&&Math.abs(g.hero.z-p.z)<.01)
 down('KeyA');tap('Space');up('KeyA');run(.65)
 assert(g.hero.x-p.x>.55)
 g.hero.copy(p)
 down('KeyW');tap('Space');up('KeyW');run(.25)
 assert(p.z-g.hero.z>2.2&&p.z-g.hero.z<2.4)
 press(0);run(.16);tap('Digit1');release(0);run(.5)
 assert(!g.cane.equipped&&!g.sword.g.visible&&g.arsenal[0].g.visible)
 assert.deepEqual(g.params().ammo,rounds)
 const blocked=solo(1)
 blocked.g.position.set(10.76,0,-1);blocked.stun=2
 g.hero.set(9.12,1.65,-1);g.aim(12,1.65,-1)
 tap('Digit3');run(.46)
 const hp=blocked.hp
 press(0);run(.65);release(0)
 assert.equal(blocked.hp,hp,'blade passed through a wall')
 solo().hp=0
 const button=(id,phase)=>elements['#'+id].pointer(phase,55,5,5)
 if(mobile){
  for(let i=0;i<2;i++){button('swap','down');button('swap','up');run(.45)}
 }else{tap('Digit3');run(.45)}
 assert(g.cane.equipped)
 const pair=[g.horde.spawn(0,11.6),g.horde.spawn(.88,11.7)]
 for(const f of pair){f.age=1;f.stun=3}
 g.aim(0,1.5,7)
 if(mobile){button('fire','down');button('fire','up')}
 else{press(0);release(0)}
 run(.4)
 assert.deepEqual(pair.map(f=>f.hp),[0,2])
 if(mobile)button('fire','down')
 else press(0)
 run(.6)
 if(mobile)button('fire','up')
 else release(0)
 assert(pair.every(f=>!f.live)&&g.stats().thralls===2)
 // Enemies at both shoulders are inside a wide cut. A third just
 // behind the hunter is safe. Check the rendered blade axis throughout.
 solo().hp=0
 g.hero.set(0,1.65,10);g.aim(0,1.65,7)
 tap('Digit3');run(.45)
 const flanks=[g.horde.spawn(-1.55,9.56),g.horde.spawn(1.55,9.56),g.horde.spawn(1.55,10.6)]
 for(const f of flanks){f.age=1;f.stun=4}
 press(0)
 const path=[],heights=[]
 for(let i=0;i<39;i++){
  run(.016)
  if(g.cane.action!=='sweep')continue
  const grip=g.sword.g.children[0],axis=new V(0,1,0).applyQuaternion(grip.quaternion)
  heights.push(grip.position.y+axis.y)
  path.push(axis.x)
  if(!g.cane.contact)assert(flanks.every(f=>f.live),'damage before contact')
 }
 release(0)
 assert(Math.max(...heights)-Math.min(...heights)<.025,'sweep climbed out of its horizontal plane')
 assert(path[0]>.96&&path.at(-1)<-.96&&path.every((x,i)=>!i||x<=path[i-1]))
 assert.deepEqual(flanks.map(f=>f.live),[false,false,true])
 g.horde.ambient=true
 simulationSeed=seed
 console.log('Cane sword thrust, single held sweep, frontal guard, radial shove, dodge and cancellation passed')
}
// A connected grid alone doesn't prove actors can use a flight. Run the
// chase around each bend in both directions and require an actual hit.
{
 const routes=[
  [16,5,31,11.5],[31,11.5,16,5],
  [31.8,-23.9,16,-32],[16,-32,31.8,-23.9]
 ]
 for(const [x,z,X,Z] of routes)for(const kind of ['guard','escape','thrall']){
  const e=solo(4),runner=kind==='thrall'
  g.hero.set(X,1.65+floorY(X,Z),Z)
  if(runner)e.hp=0
  const p=runner?g.horde.spawn(x,z).g.position:e.g.position
  p.set(x,floorY(x,z),z)
  e.active=true;e.state='rush';e.clock=2;e.memory.copy(g.hero)
  e.g.rotation.y=Math.atan2(X-x,Z-z)
  const dt=mobile?1/30:1/60
  for(let t=0;t<13&&g.params().hp===100;t+=dt){
   if(runner)g.horde.tick(dt,{})
   else g.hunters.step(e,dt,t,false,kind==='escape')
   assert(Math.abs(p.y-floorY(p.x,p.z))<1e-6,'Off the stairs '+[kind,p.x,p.y,p.z])
  }
  assert(g.params().hp<100,'Failed stair pursuit '+[kind,x,z,X,Z,p.x,p.z])
 }
 // The lead runner can be pushed into the inside corner of the tower
 // landing. Check every pack member, including the rear rank.
 solo(4).hp=0;g.hero.set(31,1.65+floorY(31,11.5),11.5)
 const pack=[[16,5],[15,5],[17,5],[15,4],[16,4],[17,4]].map(([x,z])=>g.horde.spawn(x,z))
 const arrived=new Set(),dt=mobile?1/30:1/60
 for(let t=0;t<14&&arrived.size<pack.length;t+=dt){
  g.horde.tick(dt,{})
  for(const e of pack)if(e.swing)arrived.add(e)
 }
 assert.equal(arrived.size,pack.length,'Crowded tower landing blocked a runner')
 for(const [x,z,dir] of [[21,11.5,1],[26,-32,-1]]){
  const e=solo(1),p=e.g.position
  e.stun=2
  p.set(x,floorY(x,z),z)
  const start=x-dir*1.36
  g.hero.set(start,1.65+floorY(start,z),z);g.aim(x,p.y+1,z)
  if(mobile){
   elements['#push'].pointer('down',48,5,5)
   elements['#push'].pointer('up',48,5,5)
  }else{
   events.keydown({code:'Space',preventDefault(){}});events.keyup({code:'Space'})
  }
  run(.55)
  assert((p.x-x)*dir>1&&p.y===floorY(p.x,p.z))
  const level=p.y
  g.wound(e,200,.2);run(.44)
  assert(e.clock<=0&&p.y===level)
  g.hero.set(x,1.65+floorY(x,z),z);g.aim(p.x,level+.8,z);run(.04)
  assert.equal(g.closeTarget()?.id,e.id)
  g.stake();run(.46)
  assert.equal(g.stats().stake,1)
  assert(Math.abs(g.blade.camera.position.y-level-1.27)<.18)
  run(1.04);assert.equal(p.y,level)
 }
 console.log('Tower and crypt pursuit, return trips, shoves, knockdowns and stake contact passed')
}
// Use the actual keyboard or a second touch while the stick is captured.
{
 const surface=elements['#world'].child
 const press=code=>events.keydown({code,preventDefault(){}})
 const release=code=>events.keyup({code})
 const toggle=()=>{
  if(mobile){
   const button=elements['#crouch']
   button.pointer('down',14,0,0);button.pointer('up',14,0,0)
  }else{press('KeyC');release('KeyC')}
 }
 function sprint(){
  if(mobile){surface.pointer('down',12,95,210);surface.pointer('move',12,95,135)}
  else{press('KeyW');press('ShiftLeft')}
 }
 function halt(){
  if(mobile)surface.pointer('up',12,95,135)
  else{release('KeyW');release('ShiftLeft')}
 }
 for(const low of [false,true]){
  const sentry=solo(1)
  sentry.g.position.set(0,0,9.9);sentry.stun=2;run(.05)
  if(low)toggle()
  press('KeyW');run(.1)
  assert.equal(sentry.heard>0,!low,'Footstep heard at three metres')
  run(.4);release('KeyW')
  assert(Math.abs(13-g.hero.z-(low?1.025:2.1))<.04)
  assert(Math.abs(g.hero.y-(low?1.03:1.65))<.035)
  if(mobile)assert.equal(elements['#crouch']['aria-pressed'],String(low))
 }
 // A sprint request should stand the hunter up without starting a slide.
 solo().hp=0;toggle();run(.3)
 assert(g.stride.low)
 const crouchedZ=g.hero.z
 sprint();run(.32)
 assert(!g.stride.low&&!g.stride.sliding&&g.stride.sprint)
 assert(crouchedZ-g.hero.z>1.98&&g.hero.y>1.6)
 if(mobile)assert.equal(elements['#crouch'].textContent,'Slide')
 halt();run(.08);assert(!g.stride.sprint)
 toggle();run(.18);press('ShiftRight');run(.25)
 assert(!g.stride.low&&!g.stride.moving&&g.hero.y>1.6)
 release('ShiftRight')
 solo().hp=0
 g.hero.set(12.76,1.65,-8.62)
 const gaze=new V(12.76,1.55,-11.1)
 assert(g.hunters.visible(gaze,g.hero))
 toggle();run(.42);assert(!g.hunters.visible(gaze,g.hero))
 toggle();run(.4);assert(g.hunters.visible(gaze,g.hero))
 solo().hp=0
 sprint();run(.24)
 const start=g.hero.clone()
 if(mobile)assert.equal(elements['#crouch'].textContent,'Slide')
 toggle();halt();run(.15)
 assert(g.hero.y<.8&&start.z-g.hero.z>1.3)
 g.aim(5,g.hero.y,g.hero.z)
 g.fire();run(.65)
 assert.equal(g.params().ammo[0],29)
 assert(Math.abs(g.hero.x)<.001&&start.z-g.hero.z>6)
 run(.3);assert(Math.abs(g.hero.y-1.65)<.003)
 const stopped=g.hero.z
 run(.25);assert.equal(g.hero.z,stopped)
 // A held direction resumes a sprint without a second Shift press. On a
 // phone, ease off the sprint threshold without releasing the left stick.
 solo().hp=0;sprint();run(.2);toggle()
 if(mobile)surface.pointer('move',12,95,164)
 else release('ShiftLeft')
 for(let i=0;i<62;i++){
  const z=g.hero.z
  run(1/60)
  assert((z-g.hero.z)*60>6.49,'Lost forward momentum at frame '+i+' at '+(z-g.hero.z)*60+' m/s')
 }
 assert(g.stride.sprint&&!g.stride.low&&!g.stride.sliding)
 assert(g.hero.y>1.61)
 halt();run(.1)
 assert(!g.stride.sprint)
 press('KeyW');run(.1);assert(!g.stride.sprint);release('KeyW')
 // Release all input before the crest. A slide must still reach the bottom
 // of the actual stairwell, without standing on an intermediate tread.
 for(const [x,z,end] of [[31.6,11.5,19],[31.2,-32,18]]){
  solo().hp=0
  g.hero.set(x,1.65+floorY(x,z),z);g.aim(x-1,g.hero.y,z+.04)
  sprint();run(.2);toggle();halt()
  if(mobile){run(.03);assert.equal(elements['#crouch'].textContent,'Rise')}
  let frames=0
  while(g.hero.x>end&&frames++<140){
   assert(g.stride.sliding,'Rose before reaching the landing at '+end)
   if(frames>12)assert(g.hero.y-floorY(g.hero.x,g.hero.z)<.8)
   run(1/60)
   assert(g.open(g.hero.x,g.hero.z,.34))
  }
  assert(g.hero.x<=end)
  run(.64)
  assert(!g.stride.low&&!g.stride.sliding&&!g.stride.moving)
  assert(Math.abs(g.hero.y-floorY(g.hero.x,g.hero.z)-1.65)<.005)
  assert(g.hero.x>end-3.2)
 }
 // Slide into the shrine, then uphill on both flights.
 for(const [x,z,dx,dz] of [[0,0,0,-1],[18,11.5,1,0],[16.75,-32,1,0]]){
  solo().hp=0
  g.hero.set(x,1.65+floorY(x,z),z);g.aim(x+dx,g.hero.y,z+dz)
  sprint();run(.17);toggle();halt()
  for(let i=0;i<60;i++){
   run(1/60)
   assert(g.open(g.hero.x,g.hero.z,.34))
   assert(g.hero.y-floorY(g.hero.x,g.hero.z)>.70)
  }
  assert(Math.abs(g.hero.y-floorY(g.hero.x,g.hero.z)-1.65)<.015)
  if(!dx)assert(g.hero.z> -3.8&&g.hero.z< -3.6)
  else{
   const distance=g.hero.x-Math.max(z>0?19:18,x+6.5*.17)
   assert(distance>1.4&&distance<2.1,'Climbed too far or stalled on stairs '+distance)
  }
 }
 solo().hp=0;sprint();run(.2);toggle();run(.18)
 const z=g.hero.z;g.pause();g.resume();run(.4)
 assert.equal(g.hero.z,z)
 solo().hp=0;run(.1);assert.equal(g.hero.y,1.65)
 // Cover frame lengths that divide the slide exactly as well as those
 // that leave a partial frame for the transition back to running.
 const {movement}=await import('./docs/movement.js')
 for(const hz of [20,24,25,30,50,60,90,120,144]){
  const hero={x:0,y:1.65,z:12}
  const motion=movement({hero,gear:{},moveBy(p,x,z){p.x+=x;p.z+=z},
   hunters:{hear(){}},horde:{stride:()=>1,hear(){}},sound(){}})
  const step=run=>motion.tick(1/hz,0,-1,0,run,false,false)
  step(true);motion.toggle()
  const from=hero.z
  for(let i=0;i<hz;i++){
   const before=hero.z
   step(false)
   assert((before-hero.z)*hz>6.49,'Slide stalled at '+hz+' Hz')
  }
  assert(Math.abs(from-hero.z-7.7584)<.002&&motion.sprint&&!motion.low)
 }
 // Sample the same motion across a flight at different angles.
 // Only the uphill component should shorten the coast.
 for(const hz of [20,30,60,90,144]){
  function slideDistance(x,z,uphill,stim=false){
   const hero={x,y:floorY(x,z)+1.65,z}
   const m=movement({hero,gear:{stim},moveBy(p,x,z){p.x+=x;p.z+=z},
    hunters:{hear(){}},horde:{stride:()=>1,hear(){}},sound(){}})
   m.tick(1/hz,uphill,Math.sqrt(1-uphill*uphill),0,true,false,false)
   const start={...hero};m.toggle()
   for(let i=0;i<hz;i++)m.tick(1/hz,0,0,0,false,false,false)
   assert(!m.sliding&&!m.moving&&!m.low)
   return Math.hypot(hero.x-start.x,hero.z-start.z)
  }
  const steep=slideDistance(19,11.5,1),mild=slideDistance(18,-32,1)
  const across=slideDistance(19,11.5,.34),level=slideDistance(19,11.5,0)
  assert(steep>1.5&&steep<mild&&mild<2&&across>3&&across<4&&level>6.2)
  assert(slideDistance(19,11.5,1,true)>steep)
 }
 console.log('Crouch to sprint, momentum at 20–144 Hz, terrain angle, both descents, landing and collision passed')
}
// Change settings on the same live profile the pause dialog edits.
{
 const {keys}=controls
 assert.equal(controls.toggleAim,mobile)
 assert.equal(controls.toggleSprint,false)
 assert.equal(profile(mobile,{toggleSprint:'false'}).toggleSprint,false)
 assert.equal(inputCode('ShiftRight'),'ShiftLeft')
 assert.equal(assign(keys,'water','Escape'),false)
 assert.equal(assign(keys,'trap','KeyG'),'water')
 assert.equal(keys.water,'KeyF')
 assert.deepEqual(profile(mobile,JSON.parse(JSON.stringify(controls))),controls)
 const legacy={...keys,forward:'Digit3'}
 delete legacy.sword
 const upgraded=profile(mobile,{keys:legacy})
 assert.equal(upgraded.keys.forward,'Digit3')
 assert(!Object.values(legacy).includes(upgraded.keys.sword))
 const corrupt=profile(mobile,{keys:{...keys,aim:'Mouse0'}})
 assert.deepEqual(corrupt.keys,profile(mobile).keys)
 const surface=elements['#world'].child
 const down=code=>events.keydown({code,preventDefault(){}})
 const up=code=>events.keyup({code})
 const tap=code=>{down(code);up(code)}
 solo().hp=0;run(.1)
 const normal=g.cam.fov
 controls.toggleAim=true
 surface.onmousedown({button:2});events.mouseup({button:2});run(.37)
 assert(g.cam.fov<normal-22)
 surface.onmousedown({button:2});events.mouseup({button:2});run(.4)
 assert(Math.abs(normal-g.cam.fov)<.1)
 g.pause()
 assign(keys,'fire','KeyB');assign(keys,'aim','KeyV')
 assign(keys,'forward','KeyI');assign(keys,'gadget','KeyJ')
 assign(keys,'crouch','KeyZ')
 g.resume();run(.1)
 const z=g.hero.z,rounds=g.params().ammo[0]
 down('KeyW');tap('KeyC');surface.onmousedown({button:0});events.mouseup({button:0})
 run(.25);assert.equal(z,g.hero.z);assert(!g.stride.low);assert.equal(g.params().ammo[0],rounds)
 up('KeyW');down('KeyI');run(.2);up('KeyI');assert(g.hero.z<z-.75)
 tap('KeyZ');run(.21);assert(g.stride.low)
 tap('KeyV');run(.31);assert(g.cam.fov<normal-22)
 tap('KeyB');run(.15);assert.equal(g.params().ammo[0],rounds-1)
 if(!mobile){
  assert(elements['#traps'].textContent.startsWith('G  /  '))
  assert(elements['#gadgetStatus'].textContent.startsWith('J  /  '))
  assert(elements['#stance'].textContent.includes('Z TO STAND'))
 }
 g.pause();controls.toggleAim=false;g.resume();run(.4)
 assert(Math.abs(normal-g.cam.fov)<.1)
 down('KeyV');run(.4);assert(g.cam.fov<normal-22)
 up('KeyV');run(.4);assert(Math.abs(normal-g.cam.fov)<.1)
 if(mobile){
  const button=elements['#aim']
  button.pointer('down',22,40,110);run(.4)
  assert(g.cam.fov<normal-22&&button['aria-pressed']==='true')
  button.pointer('cancel',22,40,110);run(.4)
  assert(button['aria-pressed']==='false'&&Math.abs(normal-g.cam.fov)<.1)
 }
 console.log('Live key changes, swaps, saved controls, HUD prompts and hold / toggle aim passed')
}
// Toggle mode uses a press edge, independent of repeats, release and ADS.
{
 const {keys}=controls
 const down=(code,repeat=false)=>events.keydown({code,repeat,preventDefault(){}})
 const up=code=>events.keyup({code})
 const tap=code=>{down(code);up(code)}
 const surface=elements['#world'].child
 solo().hp=0;g.pause()
 controls.toggleSprint=true
 assign(keys,'sprint','KeyX')
 assert.deepEqual(profile(mobile,JSON.parse(JSON.stringify(controls))),controls)
 g.resume();tap(keys.crouch);run(.12)
 assert(g.stride.low)
 down(keys.forward);down('KeyX');down('KeyX',true);up('KeyX');run(.15)
 assert(g.stride.sprint&&!g.stride.low)
 if(!mobile)assert(elements['#stance'].textContent.includes('SPRINT ON'))
 down(keys.aim);run(.09);assert(!g.stride.sprint)
 up(keys.aim);run(.08);assert(g.stride.sprint)
 up(keys.forward);run(.08);assert(!g.stride.moving)
 down(keys.forward);run(.08);assert(g.stride.sprint)
 tap('KeyX');run(.06);assert(!g.stride.sprint)
 tap('KeyX');run(.1);tap(keys.crouch);run(.18)
 assert(g.stride.sliding);tap('KeyX');run(.62)
 assert(!g.stride.sliding&&!g.stride.sprint&&!g.stride.low)
 g.hero.set(0,1.65,13)
 tap('KeyX');run(.12);tap(keys.crouch);run(.78)
 assert(g.stride.sprint&&!g.stride.sliding)
 g.pause();g.resume();down(keys.forward);run(.1)
 assert(!g.stride.sprint&&!g.stride.latched)
 up(keys.forward)
 if(mobile){
  // A little jitter at the edge of the sprint threshold is still one push.
  surface.pointer('down',21,95,210)
  for(const y of [135,155,161,150])surface.pointer('move',21,95,y)
  run(.08);assert(g.stride.sprint)
  surface.pointer('move',21,95,175);run(.08);assert(g.stride.sprint)
  surface.pointer('move',21,95,135);run(.08);assert(!g.stride.sprint)
  surface.pointer('up',21,95,135)
 }
 g.pause();controls.toggleSprint=false;g.resume()
 down(keys.forward);down('KeyX');run(.08);assert(g.stride.sprint)
 up('KeyX');run(.08);assert(!g.stride.sprint)
 up(keys.forward)
 console.log('Sprint hold, toggle, rebind, saved mode, crouch, aiming, slide exit and pause passed')
}
// Compare actual shot rays with no player correction, at the same aim point.
{
 Object.assign(controls.keys,profile(mobile).keys)
 controls.toggleAim=false
 const gap=()=>parseFloat(elements['#reticle'].style['--gap'])
 function burst(aimed,weapon=0){
  solo(0,weapon).hp=0
  if(aimed)elements['#world'].child.onmousedown({button:2})
  run(.5)
  g.aim(0,g.hero.y,0)
  const initial=gap(),shots=weapon===0?5:1
  let error=0
  for(let i=0;i<shots;i++){
   g.fire()
   const {x,y,z}=g.aimDir
   error+=10*Math.hypot(x,y)/-z
   run(.1)
  }
  assert.equal(g.stats().shots,shots)
  const lift=g.weaponMotion.lift,expanded=gap()
  assert(Math.abs(g.cam.rotation.x-lift)<.001)
  run(1)
  assert(g.weaponMotion.lift<.0001&&Math.abs(g.weaponMotion.drift)<.0001)
  assert.equal(gap(),initial)
  return {lift,error,initial,expanded}
 }
 const hip=burst(false),aimed=burst(true)
 assert(hip.lift>.13&&hip.lift<.16&&aimed.lift<.045)
 assert(hip.lift>aimed.lift*3&&hip.error>aimed.error*2)
 assert(hip.expanded>hip.initial*1.5)
 const pump=burst(false,2),braced=burst(true,2)
 assert(pump.lift>braced.lift*3)
 solo(0,{primary:2,secondary:0,trap:0,modified:true}).hp=0
 run(.1)
 assert.equal(gap(),hip.initial)
 assert(pump.initial>gap()*2)
 console.log('Five-shot rifle climb in degrees, hip / aimed',...[hip,aimed].map(b=>(b.lift*180/Math.PI).toFixed(1)))
 console.log('Shot direction, camera climb, recovery, buckshot and silver slug reticles passed')
}
// Test slow patrols separately from the sprint. Feet should alternate
// support and push off, with the opposite arm passing the advancing leg.
for(const hz of [30,60,120]){
 const e=solo(6),dt=1/hz
 e.g.position.set(0,0,0);e.g.rotation.set(0,0,0);e.resetMotion()
 let steps=0,contacts=0,swings=0,opposed=0
 const p=new V(),q=new V()
 for(let i=0;i<3*hz;i++){
  e.g.position.z+=1.22*dt
  e.pose(i*dt,1.22/2.24,0,0,0,0,0,0,dt)
  if(i<hz/2)continue
  if(e.footfall)steps++
  for(let j=0;j<2;j++){
   const leg=e.legs[j],foot=leg.foot.getWorldPosition(p).sub(e.g.position)
   if(leg.planted&&Math.abs(foot.z)<.08){
    assert(Math.abs(foot.y-.094)<.018)
    contacts++
   }
   if(!leg.planted&&foot.y>.139)swings++
   if(foot.z>.21&&e.arms[1-j].wrist.getWorldPosition(q).z>e.g.position.z+.12)opposed++
  }
 }
 assert(steps>=4&&steps<=7)
 assert(contacts>hz*.32&&swings>hz*.32&&opposed>hz*.19)
}
{
 const {Matrix4}=await import('./docs/three.js')
 const {spray,drops,stains,hit,update,reset}=g.blood
 const p=new V(23,0,11),d=new V(0,0,-1)
 p.y=floorY(p.x,p.z)+1.42
 // A dense swarm can recycle airborne droplets before they land.
 for(let i=0;i<90;i++){hit(p,d,1.4);update(1/30)}
 // Follow with full-auto rifle fire so enough drops reach the slope
 // to exercise wraparound in the persistent stain pool.
 for(let i=0;i<60;i++){hit(p,d);for(let j=0;j<6;j++)update(1/60)}
 assert(spray.count<=spray.instanceMatrix.count&&drops.count<=drops.instanceMatrix.count)
 for(let i=0;i<60;i++)update(1/30)
 assert.equal(spray.count+drops.count,0)
 assert.equal(stains.count,stains.instanceMatrix.count)
 for(let i=0;i<stains.count;i++){
  const m=new Matrix4();stains.getMatrixAt(i,m)
  const at=new V().setFromMatrixPosition(m)
  assert(Math.abs(at.y-floorY(at.x,at.z)-.021)<.001)
 }
 reset()
 console.log('Patrol support, arm swing, spray, bounded droplets, stair stains and cleanup passed')
}
// The first watcher can slip behind the nave screen, speak and emerge
// at a different bearing. Turning the camera moves the same spoken line.
{
 const {lines}=await import('./docs/ambush.js')
 const e=solo(0)
 e.speed=1.38 // Slowest generated guard must also reach the screen.
 calls.length=0
 for(let i=0;i<60*15&&e.prowl!=='listen';i++)run(1/60)
 assert.equal(e.prowl,'listen')
 const source=e.g.position.clone()
 assert(Math.abs(source.x)>2&&!g.hunters.visible(g.hero,e.torso.getWorldPosition(new V())))
 const [heard]=calls
 assert(heard.type==='whisper'&&heard.line<2&&Math.abs(heard.pan)>.28)
 assert.equal(elements['#whisper'].textContent,'“'+lines[heard.line]+'”')
 g.aim(0,1.65,20);run(.38)
 assert(calls.at(-1).pan*heard.pan<0)
 assert(e.g.position.distanceTo(source)<.05&&e.speech>0)
 run(1.05)
 assert.equal(e.prowl,'listen')
 // Waiting behind cover used to bend both knees by about 80 degrees.
 assert.equal(e.crouch,0)
 assert(e.torso.position.y>.96)
 assert(e.legs.every(l=>2*Math.acos(Math.abs(l.k.quaternion.w))<.6))
 assert(!g.hunters.visible(g.hero,e.head.getWorldPosition(new V())))
 run(1.55)
 assert.equal(e.crouch,0)
 assert(e.torso.position.y>.93)
 assert(e.g.position.distanceTo(source)>.45)
 assert.equal(calls.filter(c=>c.type==='whisper').length,1)
 assert.equal(elements['#whisper'].textContent,'')
 // A visible reload breaks the approach and is audible even with
 // subtitles disabled. Wet, decoyed and distant enemies stay quiet.
 settings.subtitles=false
 const f=solo(2)
 f.g.position.set(0,0,7);f.g.rotation.set(0,0,0);f.active=true;f.state='rush';f.clock=3
 calls.length=0
 f.wet=1;g.hunters.step(f,1/60,0,true,false)
 assert.equal(calls.length,0)
 f.wet=0;g.hunters.step(f,1/60,.1,true,false)
 assert(calls[0].line===22||calls[0].line===23)
 assert.equal(elements['#whisper'].textContent,'')
 g.pause();assert.equal(calls.at(-1).type,'silence')
 console.log('Hidden approach, ambush pause, stereo tracking, reload taunts, subtitles and pause passed')
}
{
 const {hunter,bonuses}=await import('./docs/progression.js')
 const h=hunter({ranks:[2,2,2]})
 const kit={primary:0,secondary:1,trap:1,tool:1}
 for(const [id,stat] of [[0,32],[1,32],[3,30],[5,60],[9,16]]){
  const key=100+id*6+5
  h.gear[key]={key,id,t:5,stat,traits:{}};h.worn[id]=key
 }
 const equipped={...kit,bonuses:bonuses(h,kit)}
 let e=solo(2,equipped)
 g.damage(e,50);assert.equal(g.params().hp,65)
 g.useGear();assert.equal(g.gear.left,16)
 e.hp=67;assert(!g.triggerTrap(g.traps[0],e))
 e.hp=66;assert(g.triggerTrap(g.traps[0],e));assert.equal(e.hp,0)
 e=solo(2,equipped)
 g.damage(e,50);g.kill(e,'stake');assert.equal(g.params().hp,90)
 e=solo(2,kit);g.damage(e,50);assert.equal(g.params().hp,50)
 g.useGear();assert.equal(g.gear.left,10)
 console.log('Armor, gadget duration, stake trap threshold, stake healing and issue fallback passed')
}
{
 const {hunts}=await import('./docs/contracts.js')
 for(const level of [1,2,0])for(const lord of lords.keys()){
  if(lords[lord].building)continue // tagged lords belong to their own ground's draws
  const operation=hunts[level],contract={required:[level===1?'forge':'bell','vault','tower'],lord,level}
  g.start([0,13],{...makeKit(0),contract,focus:3},[])
  const m=g.mission.state,boss=g.monsters[7]
  const landing=level?operation.exit:[0,13.6] // South door is inset into the wall.
  assert(g.open(...landing,.32)&&g.open(...operation.boss,.32),operation.name+' anchors')
  assert.equal(boss.maxHp,Math.round(lords[lord].hp*operation.bossHp))
  assert.equal(g.monsters[1].hp,Math.round(100*operation.hp))
  const [x,z]=operation.boss,[ex,ez]=landing
  assert.equal(g.stats().level,level)
  assert.equal(g.stats().focus,3)
  if(level===1){
   for(let u=37;u<=51;u+=.25)assert(g.open(u,-17.4,.33),'Foundry passage '+u)
   g.hero.set(45,1.65,-17.4);run(.05)
   const gem=g.mission.targets.find(t=>t.id==='forge')
   g.aim(...gem.g.position.toArray());assert.equal(g.aimHit().target,gem)
   g.fire();assert(m.forge&&!m.tower&&!gem.g.visible)
  }
  Object.assign(m,{bell:true,vault:true,tower:true})
  g.hero.set(x,1.65,z+.9)
  g.mission.tick(.01,1)
  if(level===2){
   assert(!m.awakened&&m.guards===7)
   for(const guard of g.monsters.slice(0,7))g.kill(guard,'sun')
   g.mission.tick(.01,1)
  }
  assert(m.awakened&&boss.ward&&boss.hp===boss.maxHp)
  if(level)assert(g.horde.alive>0)
  g.hero.set(x,1.65,z)
  g.flow(g.hero)
  assert(g.field[g.idx(ex,ez)]<9999,'Unreachable exit '+operation.name)
  g.kill(boss,'stake')
  assert(m.escape)
  if(level){g.hero.set(0,1.65,13.8);assert(!g.mission.atExit())}
  const walker={}
  for(let i=0;i<1900&&!g.mission.atExit();i++)g.navigate(g.hero,{x:ex,z:ez},.09,walker)
  assert(g.mission.atExit(),'No escape route '+operation.name)
  run(.05);assert(g.stats().escaped)
 }
 console.log('All fifteen hunt and lord pairings, seals, reinforcements, escape routes and reset passed')
}
{
 const kit={...makeKit(0),tool:1,trap:0,bonuses:{reprisal:19,revive:23,respite:12,recycle:1,vigil:10,tithe:6,font:1,surge:20}}
 let e=solo(2,kit)
 g.damage(e,50);g.useGear();assert.equal(g.params().hp,62)
 assert.equal(g.gear.charges,2)
 g.kill(e,'stake');assert.equal(g.gear.charges,3)
 g.damage(e,20);assert.equal(g.params().hp,76)
 g.damage(e,120);assert.equal(g.params().hp,23)
 g.damage(e,120);assert.equal(g.params().hp,0)
 e=solo(2,kit)
 g.damage(e,41);g.cast();assert.equal(g.params().flasks,3)
 g.triggerTrap(g.traps[0],e)
 assert.equal(g.params().flasks,4);assert.equal(g.params().hp,65)
 g.damage(e,11);assert.equal(g.params().hp,64)
 e=solo(2,{...makeKit(0),bonuses:{shell:50}})
 e.g.position.set(0,0,11.65);assert(g.grab(e));assert.equal(g.params().hp,97)
 e=solo(2,{...makeKit(0),bonuses:{weapons:{0:{harvest:2,draught:5,douse:30}}}})
 e.g.position.set(0,0,10.5);e.wet=4;e.stun=4;run(.2)
 g.damage(e,10);pointAt(e.head);g.fire()
 assert.equal(g.params().hp,95)
 assert(Math.abs(e.hp-(100-24*1.6*1.3))<.01)
 e.hp=2;run(.14);pointAt(e.head);g.fire()
 assert.equal(g.params().hp,95);assert.equal(e.state,'down')
 assert.equal(g.params().ammo[0],30);assert.equal(g.params().reserve[0],148)
 for(const ground of ['vesper','abbessberg','graveyard','choir']){
  const e=solo(2,{...makeKit(0),bonuses:{headshot:15,close:6,signatures:{0:ground}}})
  e.g.position.set(0,0,10.5);e.stun=4;run(.2)
  g.damage(e,30)
  if(ground==='graveyard')e.hp=2
  pointAt(e.head);g.fire()
  if(ground==='vesper')assert(Math.abs(e.hp-(100-24*1.21*1.35))<.01)
  if(ground==='abbessberg')assert.equal(e.wet,3)
  if(ground==='graveyard')assert.equal(g.params().hp,82)
  if(ground==='choir'){
   assert.equal(g.params().ammo[0],29);g.kill(e,'stake')
   assert.equal(g.params().ammo[0],30);assert.equal(g.params().reserve[0],149)
  }
 }
 console.log('Four signature powers, Deadeye and Point blank passed')
 console.log('Vampire headshot, soaked damage, reserve transfer, fatal hit, bite, stake and trap traits passed')
}
{
 const mission={required:['quarry','dawn','relic'],lord:4,seed:23,level:0}
 const sealed=diagram({mission,entry:0,selected:new Set()})
 assert(!sealed.includes('HEADSMAN')&&!sealed.includes('RELIC')&&!sealed.includes('MARK<'))
 const start=contract=>g.start(entries[1],{...makeKit(0),contract},[])
 start(mission)
 const m=g.mission.state
 assert.equal(g.stats().boss,'Unknown lord')
 assert(!m.awakened&&!m.carrying&&!m.dawn&&!m.quarry)
 const guard=g.monsters[mission.seed%7]
 g.kill(guard,'sun')
 g.mission.tick(.01,1)
 assert(m.quarry&&m.count===1)
 for(let i=0;i<2;i++){
  const p=m.waypoints.dawn
  g.hero.set(-7,1.65,p.z)
  g.aim(p.x,p.y,p.z);assert(g.aimHit().part)
  g.fire();run(.17);assert.equal(m.suns,i+1)
 }
 assert(m.dawn&&m.count===2)
 g.hero.set(49,1.65,.625);g.mission.tick(.01,2)
 assert(m.carrying&&!m.relic&&m.waypoints.relic.x===0)
 g.hero.set(0,1.65,-10.5);g.mission.tick(.01,3)
 assert(m.relic&&m.count===3&&!m.awakened)
 assert(!diagram({mission:m,hero:g.hero,yaw:0,enemies:g.monsters,traps:[],breaches:[]}).includes('HEADSMAN'))
 const layout=g.walkable.slice()
 start({...mission,seed:385,required:['tithe','tower','bell']})
 assert(!m.quarry&&!m.relic&&!m.dawn&&!m.carrying&&!m.suns)
 assert.notDeepEqual(g.walkable,layout)
 g.hero.set(18.9,1.65,-9.1);g.mission.tick(.01,1)
 assert(m.offering&&g.horde.alive>=6)
 for(const e of g.horde.crowd.filter(e=>e.live).slice(0,6))g.horde.drop(e,'hit')
 g.mission.tick(.01,2);assert(m.tithe&&m.paid===6&&m.count===1)
 start(mission)
 assert.deepEqual(g.walkable,layout)
 console.log('Sealed orders, live quarry, sun breaches, relic transport, blood tithe and layout resets passed')
}
// A duo must finish all four rites. Entering at three must neither wake
// the lord early nor leave the summoning permanently sealed at four.
function fourRites(game,building,required,lord,x,z){
 game.start(entries[0],{...makeKit(0),contract:{building,seed:7,level:0,required,lord}},[])
 game.hero.set(x,1.65,z)
 const m=game.mission
 for(const key of m.keys().slice(0,3))m.state[key]=true
 m.tick(.01,1)
 assert.equal(m.state.count,3)
 assert.match(m.goal()[0],/^3\/4/)
 assert(!m.state.awakened,building+' summoned with an unfinished fourth rite')
 m.state[m.keys()[3]]=true
 m.tick(.01,2)
 assert.equal(m.state.count,4)
 assert(m.state.awakened,building+' failed to summon after four rites')
}
fourRites(g,'vesper',['bell','font','supplied','tower'],0,11,-20)
// The Abbess haunts her own ground: wheel, canoness, sigils and shaft all
// bite under the vault, and her flood finds a hunter standing too close.
{
 const L=await import('./docs/layout.js')
 assert(L.useBuilding('abbessberg'))
 const {createGame:ashore}=await import('./docs/test-module.mjs')
 const g2=ashore({controls,pref:settings,sound(){},finish(){},onPause(){}})
 // The iPhone symptom behind item 7: a ground without a baked light field
 // leaves film.js binding its `field` sampler to null — desktop GL tolerates
 // it, WebKit renders the aerial pass as dark garbage.
 assert(g2.scene.userData.lightField,'Abbessberg shipped without a baked light field')
 assert(g2.scene.userData.roseLight?.isTexture)
 const tick2=t=>{for(let i=0;i<Math.ceil(t*60)&&g2.params().playing;i++)cb(now+=1000/60)}
 g2.start([-2.2,-.6],{...makeKit(0),tool:2,bonuses:{},contract:{seed:7,level:0,building:'abbessberg',required:['wheel','casket','shaft'],lord:5}},[])
 const ms=g2.mission.state
 assert.equal(ms.building,'abbessberg')
 // Exercise the player's actual weapon trace, including the stone in
 // front of the rifleman, then flank him and fire through the clear lane.
 const sentry=g2.cult.members[0],life=sentry.hp
 assert(g2.cases.sites[8].root.visible)
 g2.hero.set(-5,2.33,-9)
 const aimAtGuard=()=>g2.aim(sentry.x,2.1,sentry.z)
 aimAtGuard();assert(!g2.aimHit().target?.cultist,'Shot penetrated a rune stone')
 g2.hero.set(-10,2.33,-9)
 aimAtGuard();assert(g2.aimHit().target===sentry&&g2.aimHit().zone==='head')
 g2.fire();assert(sentry.hp<life,'Player fire missed an exposed rifleman')
 g2.splash(sentry.g.position.clone().setY(1.65))
 assert(!sentry.hp&&ms.count===0,'Cultist death advanced an abbey rite')
 g2.cult.reset(1)
 g2.hero.set(-2.2,1.65,-.6)
 // Collision can be correct even when a riser pokes through the cap.
 // Sample inside each tread, off the quad diagonal and clear of the next step.
 const {Raycaster}=await import('./docs/three.js')
 const {treads}=await import('./docs/abbessberg.js')
 const masonry=[]
 g2.scene.updateMatrixWorld()
 g2.scene.traverseVisible(o=>{if(o.isMesh&&o.material.userData.tile)masonry.push(o)})
 const probe=new Raycaster(new V(),new V(0,-1,0),.049,.051)
 for(const {x,z,w,h} of treads){
  probe.ray.origin.set(x+w-.1,h+.05,z+.071)
  assert.equal(probe.intersectObjects(masonry,false).length,1,'Expected one exposed tread surface at '+[x,h,z])
 }
 for(const [x,z] of [[11,-8],[29,-22],[30,27],[48,27],[44.5,-3],[48,7],[48,21],[54,14]]){
  const y=L.floorY(x,z)
  g2.cam.position.set(x,y+1.65,z)
  g2.aim(x+.14,y,z)
  assert(Math.abs(g2.aimHit(0,g2.cam.position).point.y-y)<.001,'Bullet passed through vault landing at '+[x,z])
 }
 assert.equal(g2.horde.alive,0)
 tick2(.05)
 g2.hero.set(21.5,1.65,-6);tick2(.05);g2.mission.ring();tick2(.05)
 assert(ms.wheel&&ms.cool>0,'the sluice wheel never turned')
 g2.hero.set(11.5,1.65,-22);tick2(.05);assert(ms.carrying,'the canoness stayed in the vault')
 g2.hero.set(-3.4,1.65,1);tick2(.05);assert(ms.casketDone,'the canoness never came to rest')
 assert(g2.mission.targets.every(t=>t.g.visible))
 const sigil=g2.mission.targets[0],gem=sigil.g.position
 const poke=at=>g2.cut(at,gem.clone().sub(at).normalize(),'poke')
 poke(new V(gem.x,1.65,gem.z+4))
 assert(sigil.g.visible,'out of reach blade broke the sigil')
 poke(new V(gem.x,1.65,gem.z+1.35))
 assert(!sigil.g.visible,'point of the cane missed the sigil')
 assert.equal(ms.waypoints.shaft,g2.mission.targets[1].g.position,'map still points to a broken sigil')
 g2.mission.shatter(g2.mission.targets[1]);tick2(.05)
 assert(ms.shaft&&ms.count===3,'three orders did not close')
 const drowned=g2.horde.spawn(42,-16)
 g2.mission.tick(.01,9);assert(!drowned.live&&drowned.charred,'the shaft missed a thrall in the well')
 const exposed=g2.monsters[5]
 exposed.g.position.set(42,0,-16);exposed.g.updateMatrixWorld(true)
 g2.tickEnemy(exposed,.02)
 assert(exposed.scorchTime>0&&exposed.ash.char.x>.8&&exposed.burn.visible)
 for(let j=0;j<16;j++)g2.tickEnemy(exposed,.02)
 assert(!exposed.hp,'prolonged cistern exposure did not burn the guard')
 g2.hero.set(29,1.65,-22);g2.mission.tick(.01,9);assert(ms.awakened,'the Abbess slept through the completion')
 assert.equal(g2.monsters[7].kind,'The Abbess')
 // Isolate the cast from unrelated warden hits. The opening chant lasts
 // 2.24 seconds, so stopping after 2.2 could pass on a guard hit alone.
 const beforeFlood=g2.params().hp
 assert(ms.chant>0)
 g2.hero.x+=3.11;g2.mission.tick(.01,9)
 assert.equal(ms.warning,'Clear of the flood')
 g2.hero.x-=.02;g2.mission.tick(.01,9)
 assert.equal(ms.warning,'Leave the flood ring')
 g2.mission.tick(ms.chant+.01,11.3)
 assert.equal(g2.params().hp,beforeFlood-24,'the flood missed a hunter inside the ring')
 g2.mission.fight.wake()
 g2.hero.x-=3.12
 g2.mission.tick(ms.chant+.01,13.6)
 assert.equal(g2.params().hp,beforeFlood-24,'the flood hit a hunter outside the ring')
 assert(g2.mission.dress.visible&&g2.mission.dress.children.length,'the cellar was never dressed for her office')
 assert.deepEqual(g2.mission.dress.position.toArray(),[29,L.floorY(29,-22),-22],'cellar seal is off the summoning site')
 g2.mission.escaped()
 g2.hero.set(-2.2,1.65,-1.3);g2.mission.tick(.01,10)
 assert(g2.mission.atExit(),'the grate did not open')
 const {diagram}=await import('./docs/plan.js')
 const svg=diagram({entry:0,selected:new Set(),mission:ms})
 assert(svg.includes('CISTERN')&&svg.includes('SOUTH GRATE'),'rite map lost the vault or its drowned exit')
 fourRites(g2,'abbessberg',['wheel','casket','shaft','supplied'],5,29,-22)
 const cache=ms.waypoints.supplied
 assert.equal(L.sector(cache.x,cache.z),4,'cache waypoint is outside the salt cellar')
 assert(cache.y>=0&&cache.y<1,'cache is off the ground')
 assert(g2.destroy())
 assert.equal(L.currentMap(),'abbessberg')
 L.useBuilding('vesper')
 assert.equal(g.building(),'vesper')
}
console.log('Abbessberg hunt passed: wheel toll, canoness ride, sigils, shaft and the Abbess herself')
{
 const L=await import('./docs/layout.js')
 const {diagram}=await import('./docs/plan.js')
 assert(L.useBuilding('graveyard'))
 let partner
 const yard=createGame({controls,pref:settings,sound(){},finish(){},onPause(){},hunt:{ally:()=>partner,pump(){}}})
 const m=yard.mission,p=yard.hero
 // A stack of capped logs can touch at every joint and still leave gaps.
 // Count stems whose triangles connect below ground all the way to the crown.
 const yews=yard.scene.getObjectByName('Blackthorn yews')
 assert(yews.material.normalMap.userData.path.endsWith('/yew-n.webp'))
 const bark=yews.geometry,verts=bark.attributes.position
 for(const attr of Object.values(bark.attributes))assert(attr.array.every(Number.isFinite))
 const parent=Int32Array.from({length:verts.count},(_,i)=>i)
 function root(i){
  while(i!==parent[i])i=parent[i]=parent[parent[i]]
  return i
 }
 const ix=bark.index.array
 for(let i=0;i<ix.length;i+=3){
  const a=root(ix[i])
  parent[root(ix[i+1])]=a
  parent[root(ix[i+2])]=a
 }
 const bases=new Set(),crowns=new Set()
 for(let i=0;i<verts.count;i++){
  if(verts.getY(i)<0)bases.add(root(i))
  if(verts.getY(i)>5.5)crowns.add(root(i))
 }
 assert.equal([...bases].filter(i=>crowns.has(i)).length,28)
 console.log('All 16 cemetery trunks and 12 perimeter trees have continuous bark')
 let mud
 yard.scene.traverse(o=>{if(o.material?.bumpMap?.isDataTexture) mud=o.material})
 assert(mud&&mud.map!==mud.bumpMap&&mud.roughnessMap===mud.bumpMap)
 assert.equal(mud.roughnessMap.colorSpace,'')
 const start=(level,extra)=>{
  const contract={building:'graveyard',level,seed:17,...rollContract(null,()=>.6,'graveyard',extra)}
  yard.start(L.entries[1],{...makeKit(0),contract},[])
  assert.equal(m.state.required.length,3+extra)
  for(const e of yard.monsters)assert.equal(e.g.position.y,L.floorY(e.g.position.x,e.g.position.z))
 }
 start(0,0)
 const svg=diagram({entry:1,selected:new Set(),mission:m.state})
 assert(svg.includes('VAMPIRE NEST')&&!svg.includes('UNDEFINED'))
 // Walk in and out through both mausoleums, using the player's live collision code.
 for(const x of [16,34]){
  p.set(x,1.65,-6)
  for(const dir of [-1,1])for(let i=0;i<180;i++){
   yard.stride.tick(1/60,0,dir,0,false,false,false)
   assert(Math.abs(p.y-L.floorY(p.x,p.z)-1.65)<.15)
  }
  assert(Math.abs(p.z+6)<.1)
 }
 p.set(16,.15,-10);yard.aim(16,-2,-11)
 const floor=yard.aimHit().point
 assert(Math.abs(floor.y-L.floorY(floor.x,floor.z))<.01,'a shot missed the sloped floor')
 for(const [level,extra] of [[0,0],[1,1],[2,0]]){
  start(level,extra)
  const ms=m.state
  assert(!ms.lantern&&!ms.awakened&&!ms.escape&&!ms.hold)
  p.set(2,1.65,3);m.tick(.05,1)
  assert(ms.lantern)
  for(const t of m.targets)if(t.g.visible){
   const a=t.g.position
   p.set(a.x+2,a.y,a.z);yard.aim(a.x,a.y,a.z)
   assert.equal(yard.aimHit().target===t,true,'the grave seal cannot be shot')
   m.shatter(t)
  }
  p.set(17,-3.35,-29);m.tick(.02,2)
  assert(m.nearTomb()&&ms.hold>0)
  for(let i=0;i<51;i++)m.tick(.1,2+i*.1)
  assert(ms.vigil&&ms.count===ms.required.length)
  p.set(33,-3.35,-24);m.tick(.05,8)
  assert(!ms.awakened&&ms.journey.locked,'the nest opened before the lost mourner was at rest')
  p.set(-5,1.65,28);m.tick(.05,8)
  for(let i=0;i<380&&ms.journey.markers[0].map==='Spirit';i++){
   const point=ms.journey.markers[0].p
   p.set(point.x,1.65,point.z);m.tick(.05,8+i*.05)
  }
  for(const t of m.targets)if(t.kind==='fire')m.shatter(t)
  p.set(30,1.65,31);m.tick(.05,30)
  assert(!ms.journey.locked)
  p.set(34,-.85,-12.1);m.tick(.05,8)
  assert(!ms.awakened,'the boss woke on the stairs')
  if(extra){
   partner={x:33,y:-3.35,z:-24,down:true}
   m.tick(.05,8)
   assert(!ms.awakened,'a downed hunter woke the nest')
   partner.down=false
  }else p.set(33,-3.35,-24)
  m.tick(.05,8)
  partner=undefined
  if(level===2){
   assert(!ms.awakened&&ms.guards===7)
   for(const e of yard.monsters.slice(0,7))e.hp=0
   m.tick(.05,8.1)
  }
  assert(ms.awakened&&yard.monsters[7].g.position.y===-5)
  m.escaped();p.copy(m.gate);assert(m.atExit())
 }
 yard.destroy();L.useBuilding('vesper')
 console.log('Blackthorn Cemetery passed: both stairs, sloped shots, two seals, lantern, vigil, nest and three escapes')
}
 // Rebuilding for a different ground tears the old input set down: exactly
 // one keyboard, pointer, visibility and resize live set remains per game.
 {
  const {createGame:again}=await import('./docs/test-module.mjs')
  const g2=again({controls,pref:settings,sound(){},finish(){},onPause(){}})
  const live=k=>handlers.get(k)?.size??0
  assert.equal(live('keydown'),2,'two games, two keyboards')
  assert.equal(live('doc:visibilitychange'),2)
  g.destroy()
  assert.equal(live('keydown'),1,'destroy left a stale keyboard')
  assert.equal(live('doc:visibilitychange'),1)
  events.keydown({code:'KeyE',preventDefault(){}})
  events.keyup({code:'KeyE',preventDefault(){}})
  assert.equal(live('keydown'),1,'an event re-registered a dead listener')
  assert(g2.destroy())
  assert.equal(live('keydown'),0)
  assert.equal(live('resize'),0)
  g=null
 }
 console.log('Ground rebuild teardown left exactly one live input set')
 // Increment 4 stress: the teardown must survive repetition. Deploy, hunt a
 // few frames, and tear down on the other ground twenty times over; every
 // swap must leave exactly one live input set and one animation loop, never
 // one more than the last.
 {
  const L=await import('./docs/layout.js')
  const {liveContexts,retireGL}=await import('./docs/gl.js')
  const {createGame:swapped}=await import('./docs/test-module.mjs')
  const live=k=>handlers.get(k)?.size??0
  const docLive=k=>handlers.get('doc:'+k)?.size??0
  const shared={} // one canvas and one context for the whole run, like the page
  const base=liveContexts()
  const liveBase=()=>[...handlers.values()].reduce((n,s)=>n+s.size,0)
  const baseline=liveBase(),frameBase=liveFrames.size
  let game=null,context=null
  for(let i=0;i<20;i++){
   const id=i%2?'abbessberg':'vesper'
   if(game){
    game.destroy()
    assert.equal(liveBase(),baseline,'the retired game must return the handler registry to baseline before swap '+i)
    assert.equal(liveFrames.size,frameBase,'the retired game must return the frame map to baseline before swap '+i)
   }
   assert(L.useBuilding(id))
   game=swapped({display:shared,controls,pref:settings,sound(){},finish(){},onPause(){}})
   assert.equal(game.building(),id)
   if(!context)context=shared.renderer
   assert.equal(shared.renderer,context,'swap '+i+' built a second renderer')
   assert.equal(liveContexts(),base+1,'swap '+i+' left the registry off one live context')
   game.start(L.entries[1],{...makeKit(0),bonuses:{},contract:id==='abbessberg'
    ?{seed:31+i,level:0,building:id,required:['wheel','casket','shaft'],lord:5}
    :{seed:31+i,level:0,building:id,required:['bell','vault','tower'],lord:i%4}},[])
   for(let f=0;f<4&&game.params().playing;f++)cb(now+=1000/60)
   assert(game.params().playing,'the game died between swaps on '+id)
   assert.equal(liveFrames.size,1,'exactly one animation loop after swap '+i)
   for(const k of ['keydown','keyup','wheel','blur','resize','mousemove','mouseup','pointercancel'])
    assert.equal(live(k),1,'stale window '+k+' after swap '+i)
   for(const k of ['visibilitychange','pointerlockchange'])
    assert.equal(docLive(k),1,'stale document '+k+' after swap '+i)
   for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture'])
    assert.equal((elements['#struggle'].hooks[type]||[]).length,1,'stale struggle '+type+' after swap '+i)
   const canvas=shared.renderer.domElement
   for(const type of ['webglcontextlost','webglcontextrestored'])
    assert.equal((canvas.hooks[type]||[]).length,1,'stale canvas '+type+' after swap '+i)
   if(mobile)for(const el of [elements['#stick'],elements['#fire'],canvas])
    for(const type of ['pointerdown','pointermove','pointerup'])
     assert.equal((el.hooks[type]||[]).length,1,'stale touch '+type+' after swap '+i)
  }
  game.destroy()
  assert.equal(liveFrames.size,0,'a retired game must leave no frame scheduled')
  assert.equal(live('keydown')+live('resize')+docLive('visibilitychange'),0,'a retired game must leave no input listeners')
  assert(retireGL(shared),'the swap run must return its WebGL context')
  assert.equal(liveContexts(),base,'the swap run must return the context registry to baseline')
  assert(L.useBuilding('vesper'))
  game=null
 }
 console.log('Twenty grounds switches left one live input set, one animation loop and no second context')
 // iOS/WebKit caps live WebGL contexts per page (iPhone Brave surfaced it
 // as "Unable to load OpenGL" when Abbessberg was selected). The page
 // Item 7 shipping gate: every texture slot a built ground binds must resolve
 // to a real file the loader can fetch, never a 1x1 placeholder or a name only
 // one ground registered; and every ground must actually request atlas files —
 // the Abbessberg once shipped as flat std() boxes and a constant-darkness air
 // veil (unbound baked field), which reads as a blurry dark mess on every
 // platform. auditGround walks the live scene graph and names each miss.
 const auditGround=(scene,name)=>{
  const misses=[],files=new Set()
  const slots=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','lightMap']
  scene.traverse(o=>{
   if(!o.isMesh&&!o.isSprite&&!o.isPoints)return
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m)continue
    for(const slot of slots){
     const t=m[slot]
     if(!t||!t.isTexture)continue
     const path=t.userData&&t.userData.path
     if(path){if(!existsSync('docs/'+path)){misses.push(name+'.'+slot+' '+path+' missing');continue}
      if(/\.(jpg|webp|png)$/.test(path))files.add(path)
     }else if(t.source&&Number.isFinite(t.source.data?.width)&&t.source.data.width<2&&t.source.data.height<2)
      misses.push(name+'.'+slot+' bound to a '+(t.source.data.width|0)+'x'+(t.source.data.height|0)+' placeholder')
    }
   }
  })
  return {misses,files:[...files]}
 }
 // contract: one canvas, at most one live context, across 20 ground swaps.
 {
  const {liveContexts,retireGL}=await import('./docs/gl.js')
  const {createGame:swapped}=await import('./docs/test-module.mjs')
  const {Texture}=await import('./docs/three.js')
  const L4=await import('./docs/layout.js')
  const realDispose=Texture.prototype.dispose
  let sharedDrops=0
  Texture.prototype.dispose=function(){if(this.userData&&this.userData.shared)sharedDrops++;return realDispose.apply(this,arguments)}
  const gl={},base=liveContexts()
  for(let i=0;i<20;i++){
   assert(L4.useBuilding(['vesper','abbessberg','graveyard','choir'][i%4]),'swap '+i+' ground missing')
   const gs=swapped({display:gl,controls,pref:settings,sound(){},finish(){},onPause(){}})
   assert(gs.scene.userData.lightField,'swap '+i+' shipped without a light field')
   if(i<4)for(const [name,limit] of [['Ground detail',mobile?60000:85000],['Architecture',mobile?75000:105000]]){
    const detail=gs.scene.getObjectByName(name)
    assert(detail?.children.length&&detail.children.length<=24,name+' must stay batched')
    let triangles=0
    for(const part of detail.children){
     assert(!part.castShadow&&part.frustumCulled)
     const geo=part.geometry
     assert(Number.isFinite(geo.boundingSphere.radius)&&geo.index.count%3===0)
     assert.equal(geo.attributes.position.count,geo.attributes.color.count)
     if(name==='Architecture')assert.equal(geo.attributes.position.count,geo.attributes.uv.count)
     triangles+=geo.index.count/3
    }
    assert(triangles>1000&&triangles<limit,currentMap()+' '+name+' budget '+triangles)
    console.log(currentMap()+' '+name,triangles,'triangles in',detail.children.length,'batches')
   }
   {let lamps=0;gs.scene.traverse(o=>{if(o.isPointLight)lamps++})
    assert(lamps>=10,'swap '+i+' shipped under the fixed lamp budget: '+lamps)}
   {const g=currentMap(),a=auditGround(gs.scene,g)
    assert.equal(a.misses.length,0,'unregistered textures: '+a.misses.join(' | '))
    assert(a.files.length>=2,g+' binds only '+a.files.length+' atlas files: '+a.files.join(','))
    if(i<4)verifySurfaces(gs.scene,g==='graveyard'?['memorial','limestone','wax','patina']:g==='choir'?['patina']:['limestone','patina'])
    if(i<2)console.log('Texture registration audit '+g+': '+a.files.join(', '))}
   assert.equal(liveContexts(),base+1,'ground swap '+i+' opened a second live WebGL context')
   gs.stop();gs.destroy()
   assert(retireGL(gl),'ground swap '+i+' had no context to retire')
   assert.equal(liveContexts(),base,'ground swap '+i+' left its context live')
   assert.equal(gl.renderer,null,'ground swap '+i+' left a renderer reference behind')
  }
  assert.equal(retireGL(gl),false,'retireGL must be inert with no context')
 }
 // No shipping module may construct a WebGLRenderer except the two page
 // sites, and both must do it through the gl.js registry on the page canvas.
 for(const f of readdirSync('docs').filter(n=>n.endsWith('.js')&&n!=='three.js')){
  const src=readFileSync('docs/'+f,'utf8')
  if(f==='game.js'||f==='hideout.js')assert(/display\.renderer\?\?=track\(new T\.WebGLRenderer\(\{canvas:display\.canvas/.test(src),f+' must build the page renderer through the gl.js registry')
  else assert(!src.includes('new T.WebGLRenderer'),f+' constructs a second WebGLRenderer')
 }
 // Deploy through the shipped path: main.js's own boot/run helpers must roll
 // the contract for the active building, activate the ground before assembly,
 // retry once with a retired context, and fall back to the last good ground
 // with the GPU error surfaced. Nothing here calls the module API directly.
 {
  const {liveContexts}=await import('./docs/gl.js')
  const base=liveContexts()
  const real=await import('./docs/test-module.mjs')
  let glFail=0
  globalThis.__gameModule=Promise.resolve({createGame:o=>{
   if(glFail===1){glFail=0;throw Error('Simulated GPU context failure')}
   if(glFail===2)throw Error('Simulated GPU context failure')
   return real.createGame(o)
  }})
  const kit0=localStorage.getItem('lastLightKit')
  const original=localStorage.getItem('lastLightHunter1')
  localStorage.setItem('lastLightHunter1',JSON.stringify({version:5,wins:{vesper:[1,1,1],abbessberg:[1,1,1],graveyard:[1,1,1]}}))
  localStorage.setItem('lastLightKit',JSON.stringify({primary:1,secondary:0,trap:1,entry:3,building:'choir',sites:[20,21,22]}))
  const {deployment}=await import('./docs/test-main.mjs')
  assert.equal(deployment.building,'choir','the saved ground was checked before the hunter loaded')
  const settle=()=>new Promise(r=>setImmediate(r))
  async function deploy(){
   const before=deployment.game
   deployment.deploy(false)
   for(let i=0;i<400;i++){
    if(!deployment.loading)break
    if(cb)cb(now+=1000/60)
    await settle()
   }
   assert(!deployment.loading,'the deploy handler never finished')
   return !!(deployment.game&&deployment.game!==before&&deployment.game.params().playing)
  }
  // The saved Vesper entry and trap sites do not exist in the hall.
  const prepared=deployment.locker.profile()
  prepared.ranks.fill(3);prepared.spec.fill(0);prepared.specRanks.fill(1)
  for(const id of [0,1,3,9]){
   const key=100+id*6+3
   prepared.worn[id]=key
   prepared.gear[key]={id,key,t:3,stat:15,traits:{}}
  }
  assert(await deploy(),'a saved plan with foreign sites blocked the Choir')
  assert.equal(deployment.game.building(),'choir')
  assert.equal(deployment.game.params().trapCount,3)
  assert.equal(deployment.game.mission.state.required.length,0)
  deployment.ground('abbessberg')
  assert(await deploy(),'the shipped deploy path never started the hunt')
  assert.equal(deployment.game.building(),'abbessberg','the deploy path assembled the wrong ground')
  assert.equal((await import('./docs/layout.js')).currentMap(),'abbessberg','the deploy path skipped building activation')
  {
   const ms=deployment.game.mission.state
   assert.equal(ms.building,'abbessberg','the contract lost its building through the real spread')
   assert(ms.journey?.locked,"deployment skipped the extended quest")
   assert(ms.required.every(id=>['quarry','supplied','wheel','casket','shaft'].includes(id)),'the UI deployed foreign rites: '+ms.required)
   assert(ms.required.some(id=>['wheel','casket','shaft'].includes(id)),'the UI draw skipped the vault anchor rule')
   assert.equal(ms.lord,5,'the UI rolled a Vesper lord into the vault')
  }
  assert.equal(liveContexts(),base+1,'the first shipped deploy opened more than one context')
  // A failed build retries once after a full retire; the canvas survives.
  glFail=1
  deployment.ground('vesper')
  assert(await deploy(),'the fail-soft retry never recovered the hunt')
  assert.equal(deployment.game.building(),'vesper','the retry rebuilt the foreign ground')
  assert(deployment.display.renderer.domElement===deployment.display.canvas,'the retired page lost its one canvas')
  assert.equal(liveContexts(),base+1,'the retry left a second live context')
  // A ground that never boots falls back, says so, and leaks nothing.
  glFail=2
  deployment.ground('abbessberg')
  assert.equal(await deploy(),false,'a doomed deploy pretended to start a hunt')
  assert.equal(deployment.game,null,'a doomed deploy left a half-built game')
  assert.equal(liveContexts(),base,'a doomed deploy leaked its context')
  const banner=elements['#deploymentError']
  assert.equal(banner.hidden,false,'the GPU failure was never surfaced')
  assert(String(banner.textContent).includes('Simulated GPU context failure'),'the banner lost the GPU error string')
  assert.equal(deployment.building,'vesper','the fallback stayed on the doomed ground')
  // And the page plays again from the fallback ground.
  glFail=0
  deployment.ground('vesper')
  assert(await deploy(),'the page never recovered after a fallback')
  assert.equal((await import('./docs/layout.js')).currentMap(),'vesper','the facade ended on the wrong ground')
  deployment.game.stop()
  // Exercise the shipped plan and locker callbacks in both directions.
  // Stand in for the button rows normally created via innerHTML.
  for(const [id,count] of [['buildings',4],['hunts',3],['plans',4],['entry',4]]){
   document.querySelector('#'+id).children=Array.from({length:count},()=>Object.assign(new MockElement(),{querySelector:()=>new MockElement()}))
  }
  elements['#plan'].onclick()
  const savedKit=()=>JSON.parse(localStorage.getItem('lastLightKit'))
  elements['#plans'].children[0].onclick()
  const route=savedKit()
  assert.deepEqual(route.sites,[3,14])
  elements['#kitPreset'].value='1';elements['#kitPreset'].onchange()
  elements['#kitMod'].value='2';elements['#kitMod'].onchange()
  const equipped=savedKit()
  assert.equal(equipped.modified,2)
  assert.equal(equipped.entry,route.entry)
  assert.deepEqual(equipped.sites,route.sites)
  elements['#plans'].children[3].onclick()
  const rerouted=savedKit()
  assert.notDeepEqual(rerouted.sites,route.sites)
  for(const field of ['primary','secondary','modified','trap','tool'])assert.equal(rerouted[field],equipped[field])
  console.log('Route and loadout presets preserve each other across saves')
  elements['#dismiss'].onclick()
  elements['#descent'].onclick()
  assert.equal(deployment.building,'descent')
  assert.equal(elements['#modeTitle'].textContent,'The Descent')
  assert(elements['#planTabs'].hidden&&elements['#assaultGrounds'].hidden&&elements['#routePage'].hidden)
  assert.equal(elements['#deploy span'].textContent,'Begin descent')
  elements['#bountyTarget'].onchange()
  assert.deepEqual(savedKit(),rerouted)
  elements['#dismiss'].onclick()
  elements['#plan'].onclick()
  assert.equal(deployment.building,rerouted.building)
  assert.equal(elements['#deploy span'].textContent,'Begin assault')
  assert(!elements['#assaultGrounds'].hidden&&!elements['#planTabs'].hidden)
  assert(!elements['#buildings'].children.some(b=>b.innerHTML.includes('Descent')))
  elements['#dismiss'].onclick()
  elements['#coopDescent'].onclick()
  assert.equal(deployment.building,'descent')
  assert(await deploy())
  assert.equal(deployment.game.mission.state.building,'descent')
  assert.equal(deployment.game.params().trapCount,3)
  deployment.game.stop()
  deployment.ground('vesper')
  console.log('Direct Descent launch, paired lobby shortcut and assault route isolation passed')
  if(kit0===null)localStorage.removeItem('lastLightKit');else localStorage.setItem('lastLightKit',kit0)
  console.log('Shipped deploy path proven: per-building contract draw, ground activation, one-context retry and GPU fail-soft fallback')

 // The locker itself, through the shipped stash closure: the training panel
 // must render all four talent lines, and its mark buttons must move the
 // profile through the shipped click router. No harness ever drew this
 // corner of the page before, and a fourth line no page can show is a
 // ledger entry, not a feature.
 {
  const profile=deployment.locker.profile()
  profile.points=1
  profile.ranks[4]=0
  elements['#locker'].showModal=()=>{}
  deployment.locker.open('training')
  const train={dataset:{train:'4'},closest:()=>train}
  elements['#locker'].listeners.click({target:train})
  assert.equal(profile.ranks[4],1)
  assert.equal(profile.points,0)
  profile.points=18;profile.ranks.fill(3);profile.spec=[0,1,0];profile.specRanks=[1,1,1]
  profile.wins={vesper:[1,3,24],abbessberg:[1,3,10],choir:[0,0,9]}
  deployment.locker.open('training')
  const drawn=String(elements['#skills'].innerHTML)
  assert.equal((drawn.match(/data-train=/g)||[]).length,5,'missing base talent rows')
  assert.equal((drawn.match(/data-spec=/g)||[]).length,3,'the specialization rows lost their train buttons')
  assert(/Marks of the long hunt/.test(drawn),'the fourth line never rendered')
  assert.equal((drawn.match(/data-mark=/g)||[]).length,6,'the long hunt did not draw six marks')
  assert(/34 Nightmare clears/.test(drawn),'the panel lost the record read-out')
  // Locked by ladder, honest about it: rank one of Last breath needs 12
  // choirs and the profile has nine, so the button names the number and
  // the router refuses the click even if one finds its way there.
  assert(/3 Choir clears left/.test(drawn),'Last breath must show the missing Choir clears')
  profile.marks=[1,3,1,3,1,0]
  deployment.locker.open('training')
  assert(/3 Choir clears left/.test(elements['#skills'].innerHTML))
  assert(/1 Choir clear left/.test(elements['#skills'].innerHTML),'Loose grip rank two needs one more clear')
  const btn=el=>({dataset:{mark:String(el)},closest:s=>s==='button'?btn(el):null})
  const before=profile.points
  elements['#locker'].listeners.click({target:btn(5)}) // Last breath rank 1: three choirs short
  assert.equal(profile.points,before,'a locked rank took points anyway')
  elements['#locker'].listeners.click({target:btn(0)}) // Salt routes rank 2: open at 2 clears
  assert.equal(profile.marks[0],2,'the mark button never trained anything')
  assert.equal(profile.points,before-1,'the mark button miscounted points')
  const hostSave=localStorage.getItem('lastLightHunter1')
  deployment.locker.guest()
  deployment.locker.finish({building:'abbessberg',level:0,escaped:true,kills:0,thralls:0,heads:0},()=>.5)
  assert.equal(localStorage.getItem('lastLightHunter1'),hostSave,'guest settlement overwrote the host')
  assert.equal(JSON.parse(localStorage.getItem('lastLightHunter1:guest')).points,before)
  localStorage.removeItem('lastLightHunter1:guest')
  if(original===null)localStorage.removeItem('lastLightHunter1');else localStorage.setItem('lastLightHunter1',original)
  console.log('Training panel proven: five paths and marks drawn, the long hunt locked by record and honest about it, one purchase routed')
 }
 } // Co-op increment 3 (branch-only): the shared hunt. One host authority
 // steps the world; the guest sends inputs only, enters through the host's
 // contract, and renders the host's replicated state. The drivers are
 // huntDriver() instances, not the shipped page singleton; both games run
 // through the same test module as every other live-hunt block in this file.
 {
  const {session}=await import('./docs/coop.js')
  const {huntDriver}=await import('./docs/coop-hunt.js')
  const {createGame:CG}=await import('./docs/test-module.mjs')
  let cqueue=[];const cboxes={}
  const {decodePacket}=await import('./docs/rtc.js')
  const cw=n=>n.map(k=>{
   const ch={postMessage:m=>{
    if(m.type==='snapshot'||m.type==='input'||m.type==='roster'){
     const decoded=decodePacket(JSON.stringify(m),k==='b')
     assert(decoded,'Online transport rejected '+JSON.stringify(m))
     m=decoded
    }
    cqueue.push([k,m])
   },onmessage:null}
   cboxes[k]=ch
   return ch
  })
  const cf=()=>{let guard=0;while(cqueue.length&&guard++<80)for(const[f,m]of cqueue.splice(0))for(const k of Object.keys(cboxes))
   if(k!==f&&cboxes[k].onmessage)cboxes[k].onmessage?.({data:{...m,from:m.from??f}})}
  const [chA,chB]=cw(['a','b'])
  let lastSnap=null
  {const p=chA.postMessage.bind(chA);chA.postMessage=m=>{if(m.type==='snapshot')lastSnap=m.world;p(m)}}
  const HA=huntDriver(),HB=huntDriver()
  const SA=session({seat:1,host:true,channel:chA,onInput:(s2,i)=>HA.input(s2,i),onStart:c=>HA.start(c)})
  const SB=session({seat:2,channel:chB,onSnapshot:w=>HB.onSnapshot(w),onStart:c=>HB.start(c)})
  HA.linkTo({active:()=>true,host:()=>true,session:()=>SA})
  let coopUp=true,aborted=0
  HB.linkTo({active:()=>coopUp,host:()=>false,session:()=>SB})
  HB.bindAbort(()=>aborted++)
  SB.join();cf();SA.publish({ready:true});SB.publish({ready:true});cf()
  const glC={},glD={}
  const raf=globalThis.requestAnimationFrame;let pumps=[]
  globalThis.requestAnimationFrame=f=>{pumps.push(f);return 0}
  const cycle=(n=6)=>{for(let i=0;i<n;i++){const q=pumps.splice(0);now+=1000/60;for(const f of q)f(now)}cf();const q=pumps.splice(0);now+=1000/60;for(const f of q)f(now)}
  const contract={seed:31,level:0,building:'vesper',...rollContract(null,()=>.5,'vesper')}
  const ga=CG({display:glC,controls,pref:settings,sound(){},finish(){},onPause(){},hunt:HA.hook()})
  const gb=CG({display:glD,controls,pref:settings,sound(){},finish(){},onPause(){},hunt:HB.hook()})
  ga.start([-2.2,-.6],{...makeKit(0),tool:2,bonuses:{},contract},[])
  gb.start([-2.2,-.6],{...makeKit(0),tool:2,bonuses:{},contract},[])
  cycle(4)
  HA.announce(contract,{required:[]})
  cycle(30)
  for(let i=0;i<8;i++)ga.horde.spawn(-6+(i%4)*4,-2+(i/4|0)*4) // the authority wakes the horde
  cycle(20) // and the wire carries it
  assert(HA.debug.host,'the host never took authority')
  assert(ga.horde.allyCell>=0,'the host crowd never built the field that hunts seat two')
 assert(HA.debug.figure,'seat two never stood in the host world')
  assert.equal(ga.scene.userData.partner,HA.debug.figure)
  assert.equal(gb.scene.userData.partner,HB.debug.ally)
  assert.deepEqual(lastSnap.journey,gb.mission.journeySnapshot())
  assert(lastSnap&&lastSnap.rows.length>4,'no replicated horde rode the wire: '+(lastSnap?.rows.length??0))
  const la=ga.horde.crowd.filter(e=>e.live).map(e=>e.id).sort((x,y)=>x-y)
  const lb=gb.horde.crowd.filter(e=>e.live).map(e=>e.id).sort((x,y)=>x-y)
  assert(la.length>4,'the host horde never woke: '+la.length)
  const held=new Set(lastSnap.rows.map(r=>r[0]))
  assert(lb.every(id=>held.has(id)||la.includes(id))&&la.filter(id=>!held.has(id)).length<=3,
   'the guest crowd diverged from the authority: host '+la.length+' guest '+lb.length+' snap '+held.size)
  for(const [id,x,z] of lastSnap.rows){const e=gb.horde.crowd[id]
   assert.equal(e.spawnId,ga.horde.crowd[id].spawnId)
   assert(e&&e.live,'snapshot thrall '+id+' never stood in the guest world')
   assert(Math.abs(e.g.position.x-x)<.005&&Math.abs(e.g.position.z-z)<.005,
    'guest thrall '+id+' ignored the authority bytes')}
  const sx=HA.debug.host.s2.x
  SB.input({mv:[1,0],aim:HA.debug.host.s2.yaw,fire:false});cf()
  cycle(18)
  assert(HA.debug.host.s2.x>sx+.6,'a guest input never reached the authority')
  const victim=ga.horde.crowd.find(e=>e.live&&ga.open(e.g.position.x,e.g.position.z+2,.34)&&HA.debug.bound.world.visible({x:e.g.position.x,z:e.g.position.z+2},e.chest))
  assert(victim,'no thrall to shoot')
  const s2=HA.debug.host.s2,p=victim.g.position
  s2.x=p.x;s2.z=p.z+2 // two metres behind the thrall, facing north along the camera's -Z axis
  const shootAt=target=>{
   const eye=new V(s2.x,floorY(s2.x,s2.z)+1.65,s2.z)
   const aim=target.clone().sub(eye).normalize().toArray()
   SB.input({mv:[0,0],aim:0,fire:true,shots:[[aim]]});cf();cycle(8)
  }
  shootAt(p.clone().setY(p.y+.7))
  assert(victim.live&&victim.hp===1)
  assert.equal(gb.horde.crowd[victim.id].hp,1)
  shootAt(p.clone().setY(p.y+.7))
  assert(!victim.live,'seat two never dropped the thrall')
  cycle(24)
  assert(!gb.horde.crowd[victim.id].live,'the kill never reached the guest')
  const alive=gb.horde.crowd.find(e=>e.live&&ga.horde.crowd[e.id].live)
  gb.horde.drop(alive,'hit')
  assert(!alive.live,'the guest write never happened')
  cycle(24)
  assert(alive.live,'the authority failed to revive what it still held')
  // Increment 3b: two-head scaling, ally aggro, down/revive, host-loss abort.
  assert.equal(ga.horde.crowd.length,Math.round((mobile?56:80)*1.25),'the table did not raise the horde cap')
  assert.equal(gb.horde.crowd.length,ga.horde.crowd.length,'the seats disagree on capacity')
  {const so=rollContract(null,()=>.5,'vesper'),co=rollContract(null,()=>.5,'vesper',1)
   assert(so.required.length===3&&co.required.length===4&&new Set(co.required).size===4,
    'the rite pack did not scale with the second head: '+so.required+' vs '+co.required)
   assert(so.required.every(r=>co.required.includes(r)),'the scaled pack lost the solo draw')}
  const lone=ga.horde.spawn(16,5)
  lone.age=1;lone.stun=1
  s2.x=16;s2.z=7
  cycle(5)
  shootAt(lone.head)
  assert(!lone.live&&HA.debug.host.cred.heads===1,'guest headshot missed')
  const shared=ga.horde.spawn(16,5)
  shared.age=1;shared.stun=1;shared.swing=.38
  assert(!ga.horde.shoot(shared,'limb')&&shared.swing===0)
  cycle(10)
  assert.equal(gb.horde.crowd[shared.id].hp,1)
  gb.aim(16,.75,5);gb.fire();cycle(14)
  assert(!shared.live&&HA.debug.host.cred.thralls===3,'guest did not finish host wound')
  // Guest faces north, with a runner behind each shoulder. Only the
  // second hunter is close enough to reach them.
  gb.grip.reset() // Space would otherwise struggle against the local guard.
  const behind=[ga.horde.spawn(15,8),ga.horde.spawn(17,8)]
  for(const e of behind){e.age=1;e.stun=1}
  events.keydown({code:'Space',preventDefault(){}});events.keyup({code:'Space'})
  for(let i=0;i<5;i++)cycle(4)
  assert(behind.every(e=>e.pushes===1&&e.stun>0),'guest shove did not reach both attackers')
  // An early packet must wait for host recovery, then connect.
  for(let i=0;i<4;i++)cycle(4)
  for(const [i,e] of behind.entries()){
   e.g.position.set(15+2*i,0,8);e.stun=1
  }
  SB.input({mv:[0,0],aim:0,push:true});cf();cycle(4)
  assert(behind.every(e=>e.pushes===1))
  cycle(10)
  assert(behind.every(e=>e.pushes===2),'guest follow-up was lost to network timing')
  const near=ga.horde.spawn(16,5)
  assert(near.g.position.distanceTo(ga.hero)>14)
  const seat2=HA.debug.host.s2
  seat2.x=near.g.position.x+.8;seat2.z=near.g.position.z
  cycle(120)
  assert(seat2.hp<100,'the horde never touched seat two')
  const hunterFigure=HA.debug.figure,hood=hunterFigure.getObjectByName('head')
  const knee=hunterFigure.getObjectByName('boot.L')
  const headHeight=()=>hood.getWorldPosition(hunterFigure.position.clone()).y-hunterFigure.position.y
  const standing=headHeight()
  HA.debug.bound.hit(1e4)
  assert(seat2.down,'seat two did not go down at zero hp')
  cycle(20)
  assert(standing-headHeight()>.32&&knee.rotation.x>1,'the downed hunter did not sink to his knees')
  const sx2=seat2.x
  SB.input({mv:[1,0],aim:0,fire:false});cf();cycle(12)
  assert(Math.abs(seat2.x-sx2)<.01,'a downed hunter kept walking')
  ga.hero.set(seat2.x+1.5,1.65,seat2.z)
  cycle(90)
  assert(!seat2.down&&seat2.hp===60,'the host never revived seat two from beside it')
  cycle(20)
  assert(Math.abs(standing-headHeight())<.06&&knee.rotation.x<.25,'the revived hunter stayed down')
  assert(Math.abs(gb.params().hp-60)<1,'the guest hero did not inherit seat-two hp: '+gb.params().hp+' snap '+JSON.stringify(HB.debug.guest?.snap?.s2))
  // The host can summon in another room and finish without the replica
  // reaching the local trigger. The guest still sees a live, unsealed lord.
  // A fresh reinforcement uses its own slot and does not replace a seal carrier.
  for(let i=0;i<360&&!ga.monsters[8]?.hp;i++)ga.waves.tick(.1,ga.mission.state,100,false,false)
  const snapshot=HA.debug.bound.world.snapshot()
  assert(snapshot.scouts.some(Boolean))
  HB.debug.bound.world.replica(snapshot)
  assert(gb.monsters[8]?.hp>0&&gb.monsters[8].hp===ga.monsters[8].hp)
  assert(gb.monsters[8].g.position.distanceTo(ga.monsters[8].g.position)<.001)
  // Exercise real fire, deployment and trigger code in both game instances.
  ga.horde.reset();ga.horde.ambient=false
  for(const e of ga.monsters.slice(0,7)){e.g.position.set(-4,0,-4);e.stun=2}
  ga.hero.set(-1.5,1.65,13);seat2.x=1.5;seat2.z=13
  for(let i=0;i<4;i++)cycle(4)
  // Verify action packets on the real guest, including a slot that first
  // becomes visible while already climbing.
  const climber=ga.horde.spawn(2.18,6.4),fallen=ga.horde.spawn(0,7),chaser=ga.horde.spawn(0,6.34)
  for(const e of [climber,fallen,chaser]){e.age=2;e.surge=5}
  fallen.down=fallen.stun=1;chaser.vz=4;chaser.pace=1
  const resting=ga.horde.spawn(2.18,-6.585)
  resting.age=2;resting.angle=Math.PI;resting.track=0
  for(let i=0;i<5;i++)cycle(4)
  const replica=gb.horde.crowd[climber.id],stumbling=gb.horde.crowd[chaser.id]
  assert(lastSnap.climbs?.length&&replica.climb&&replica.g.position.y>.55&&replica.head.y>1.45)
  assert(lastSnap.trips?.length&&stumbling.spill&&stumbling.trip>0&&stumbling.brace===chaser.brace)
  for(let i=0;i<10;i++)cycle(4)
  assert(!replica.climb&&replica.g.position.z>8&&!stumbling.trip)
  const leaning=gb.horde.crowd[resting.id]
  assert(lastSnap.rests?.length&&leaning.rest?.kind===2&&leaning.rest.weight===1)
  assert(leaning.limbs[leaning.side===1?1:0].hand.distanceTo(resting.limbs[resting.side===1?1:0].hand)<.05)
  ga.horde.hear(new V(2,1.65,-5),4)
  for(let i=0;i<5;i++)cycle(4)
  assert(!leaning.rest&&!resting.rest)
  ga.horde.reset();gb.horde.reset()
  const received=[[],[]]
  for(const [i,actor] of [HA.debug.figure,HB.debug.ally].entries()){
   const gear=actor.userData.gear,perform=gear.act
   gear.act=(...args)=>{received[i].push(args[0]);perform(...args)}
   assert(actor.getObjectByName('Partner weapon'))
  }
  for(const game of [ga,gb]){
   game.aim(game.hero.x,2,8)
   game.deploy();game.fire();game.cast()
  }
  for(let i=0;i<5;i++)cycle(4)
  for(const list of received)for(const type of ['shot','water','trap']){
   assert.equal(list.filter(k=>k===type).length,1,'missing or repeated '+type+' '+JSON.stringify(received))
  }
  for(const game of [ga,gb]){
   assert.equal(game.traps.filter(t=>t.active).length,2)
   assert.equal(game.params().trapCount,2)
  }
  const mine=ga.traps.find(t=>t.active&&t.guest)
  const startCredit=HA.debug.host.cred.thralls
  const caught=ga.horde.spawn(mine.g.position.x,mine.g.position.z)
  caught.age=1;caught.stun=1
  for(let i=0;i<4;i++)cycle(4)
  assert(!caught.live&&!mine.active)
  assert.equal(HA.debug.host.cred.thralls,startCredit+1)
  assert(!gb.traps.some(t=>t.active&&t.guest))
  assert(gb.scene.children.some(m=>m.visible&&m.userData.skill==='mine'))
  console.log('Two-way gunfire, water, trap placement, mine detonation and guest kill credit passed')
  // Guard zero is a valid target even though the input uses zero for no stake.
  const guard=ga.monsters[0],mirror=gb.monsters[0]
  guard.g.position.set(seat2.x,0,seat2.z-1.65)
  guard.hp=1;guard.stun=2;guard.ward=false
  const zone=guard.zones.find(z=>z.zone==='head')||guard.zones[0]
  shootAt(zone.bone.localToWorld(zone.center.clone()))
  for(let i=0;i<8;i++)cycle(4)
  assert.equal(guard.state,'down')
  assert.equal(mirror.state,'down')
  const kills=HA.debug.host.cred.kills
  gb.aim(guard.g.position.x,.7,guard.g.position.z);gb.stake()
  for(let i=0;i<8;i++)cycle(4)
  assert.equal(guard.hp,0)
  assert.equal(mirror.hp,0)
  assert.equal(HA.debug.host.cred.kills,kills+1)
  for(let i=0;i<18;i++)cycle(4) // let the stake animation release the hands
  ga.useGear();gb.useGear()
  for(let i=0;i<3;i++)cycle(4)
  for(const list of received)assert.equal(list.filter(k=>k==='tool').length,1)
  console.log('Guest shot, shared vampire knockdown, guest stake and two-way gadgets passed')
  // Seat two can start, charge and finish the optional encounter. Host
  // and guest receive their own supply refill only once per hunt.
  const witch=ga.mission.trial,ghostTrial=gb.mission.trial,beacon=witch.target.g.position
  const initialSeals=ga.stats().seals
  ga.horde.reset()
  s2.x=beacon.x-2;s2.z=beacon.z
  shootAt(beacon)
  for(const hunt of [ga,gb])hunt.params().reserve[0]=0
  for(let phase=1;phase<=3;phase++){
   assert.equal(witch.snapshot()[0],phase)
   ga.horde.reset()
   const rune=ga.mission.state.witchlight
   s2.x=rune.x;s2.z=rune.z
   for(let i=0;i<22;i++)cycle(4)
   assert.equal(ghostTrial.snapshot()[0],phase)
   assert.equal(ghostTrial.snapshot()[2],1.6)
   shootAt(beacon)
  }
  cycle(6)
  assert.equal(ghostTrial.snapshot()[0],4)
  for(const hunt of [ga,gb]){
   assert.equal(hunt.stats().seals,initialSeals+1)
   assert(hunt.params().reserve[0]>0)
   hunt.params().reserve[0]=0
  }
  cycle(12)
  assert.equal(gb.params().reserve[0],0)
  console.log('Guest Witchlight shots, timed runes and one shared reward passed')
  // Seat two can also drive the clock trial without pulling the host
  // off the main route. Exercise the real serialized snapshot transport.
  for(let step=0;step<4;step++){
   ga.horde.reset()
   const point=ga.mission.state.echo.point
   s2.x=point.x;s2.z=point.z
   for(let i=0;i<4;i++)cycle(4)
   assert.equal(ga.mission.echo.snapshot()[0],step+1)
   assert.equal(gb.mission.echo.snapshot()[0],step+1)
  }
  for(const hunt of [ga,gb]){
   assert.equal(hunt.stats().seals,initialSeals+2)
   assert(hunt.mission.state.echo.done&&hunt.params().reserve[0]>0)
   hunt.params().reserve[0]=0
  }
  cycle(12)
  assert.equal(gb.params().reserve[0],0)
  console.log('Guest clock race and one shared Six Knocks reward passed')
  const wire=HB.debug.bound.world
  const ms=[0,0,1,...contract.required.map(()=>1)]
  wire.replica({...snapshot,ms,boss:[100,200]})
  assert(gb.monsters[7].g.visible&&!gb.monsters[7].sealed)
  assert.equal(gb.mission.state.count,contract.required.length)
  wire.replica({...snapshot,ms:[1,1,1,...ms.slice(3)],boss:[0,200],
   result:{escaped:true,bossSlain:true,rites:contract.required.length}})
  assert(gb.stats().escaped&&gb.stats().bossSlain)
  coopUp=false
  cycle(6)
  assert(aborted===1,'losing the host did not end the hunt for the guest')
  console.log('Co-op hunt proven: host authority, replicated horde, seat-two fire and aggro, down/revive, scaled cap and pack, host-loss abort')
  ga.stop();gb.stop();HA.end();HB.end();pumps=[];cqueue=[];coopUp=true
  {
   // Use two distinct kits and the actual loading acknowledgement. Keep
   // the host away from the impact so avatar ownership is unambiguous.
   const bonus={armor:25,startShield:24,revive:21,damage:{0:30},close:12,
    weapons:{0:{douse:39,harvest:2}},signatures:{0:'vesper'},duration:3,
    respite:8,mine:3,tithe:8,vigil:14,font:2,heal:12,strike:12,reprisal:17,recycle:1}
   ga.start([0,13],{...makeKit(0),bonuses:{mine:1},contract},[])
   gb.start([0,13],{...makeKit(0),tool:3,bonuses:bonus,contract},[])
   HA.announce(contract,{required:[]},31);cf()
   assert(HB.loaded(31));cf()
   assert(!HA.loaded(30)&&HA.loaded(31))
   for(const g of [ga,gb]){
    g.horde.ambient=false;g.waves.reset(Infinity)
    for(const e of g.monsters){e.hp=0;e.g.visible=false}
   }
   ga.hero.x=3
   const e=ga.monsters[0],host=HA.debug.host,seat=host.s2
   Object.assign(e,{hp:100,stun:8,active:true,state:'rush',clock:20})
   e.g.visible=true;e.g.position.set(0,0,10)
   const advance=n=>{for(let i=0;i<n;i++)cycle(3)}
   advance(5)
   const {bound}=HA.debug
   assert.equal(bound.hit(20),0);advance(3)
   assert.equal(gb.params().hp,100);assert.equal(gb.params().shield,9)
   assert(HA.loaded(31));assert.equal(seat.shield,9)
   assert.equal(bound.hit(20),6);advance(3)
   assert.equal(gb.params().hp,94);assert.equal(gb.params().shield,0)
   assert.equal(ga.params().shield,0)
   const first=ga.horde.spawn(.61,10.6);first.stun=4;first.age=2
   gb.aim(0,1.18,10);gb.cast();advance(8)
   assert(!first.live&&host.cred.thralls===1)
   assert.equal(e.hp,76);assert(e.wet>3&&gb.monsters[0].wet>3)
   assert.equal(gb.params().flasks,3)
   assert(gb.water.pools.some(a=>a.life>6))
   const late=ga.horde.spawn(.3,10.7);late.age=2;late.stun=2;advance(3)
   assert(!late.live&&host.cred.thralls===2&&ga.stats().thralls===0)
   // One full-magazine rifle hit. Confirmed damage includes First Light,
   // Consecrated, close range and the guest's own rifle roll.
   const aim=()=>e.torso.localToWorld(new V(0,.41,.018))
   gb.aim(...aim().toArray());gb.fire();advance(5)
   assert(Math.abs(e.hp-(76-12*1.42*1.6*1.39*1.35))<.001,'wrong guest shot '+e.hp)
   assert.equal(gb.params().ammo[0],29)
   gb.aim(...aim().toArray());gb.fire();advance(5)
   assert.equal(e.state,'down')
   assert.equal(gb.params().ammo[0],30)
   assert.equal(ga.params().ammo[0],30)
   // Reliable actions may arrive in one packet after a network stall.
   SB.input({mv:[0,0],aim:0,events:[['water',0,-1,0],['water',0,-1,0]]});cf();advance(10)
   assert.equal(gb.water.pools.filter(a=>a.life>0).length,3)
   bound.hit(80);advance(3)
   gb.useGear();advance(4)
   assert.equal(gb.params().hp,77)
   assert(ga.partnerGear.left>7&&gb.gear.charges===1)
   const trap=ga.traps.find(t=>t.guest)
   trap.active=true;trap.spikes.visible=false;trap.g.position.set(0,0,11)
   e.hp=11;e.state='rush';e.stun=3
   assert(ga.triggerTrap(trap,e))
   assert.equal(e.down,8);advance(4)
   assert.equal(gb.params().hp,85);assert.equal(gb.params().shield,14)
   assert.equal(gb.params().flasks,4)
   assert.equal(ga.params().hp,100);assert.equal(ga.params().shield,0)
   e.clock=0;seat.z=11.4
   SB.input({mv:[0,0],aim:0,stake:1});cf();advance(4)
   assert.equal(gb.params().hp,100);assert.equal(gb.params().shield,29)
   assert.equal(gb.gear.charges,2)
   bound.hit(200);advance(3)
   assert.equal(gb.params().hp,21);assert(!seat.down)
   bound.hit(200);advance(3)
   assert.equal(gb.params().hp,0);assert(seat.down)
   console.log('Guest loadout, armor, ward, Last Rites, flasks, pool credit, damage, magazine, gadget, trap and stake rewards passed')
  }
  {
   // One deployment seed controls the whole lobby. The host resolves a
   // delayed blast against both seats after the body has disappeared.
   const before=simulationSeed
   const {curseFor}=await import('./docs/contracts.js')
   const restart=(seed,level=2)=>{
    ga.stop();gb.stop();HA.end();HB.end();pumps=[];cqueue=[]
    const c={...contract,level,seed}
    for(const game of [ga,gb]){
     game.start([0,13],{...makeKit(0),contract:c},[])
     if(level===2)assert(elements['#notice'].textContent.includes(curseFor(c).name))
     game.horde.ambient=false;game.waves.reset(Infinity)
     for(const e of game.monsters)e.stun=20
    }
    HA.announce(c,{required:[]},seed);cf()
    assert(HB.loaded(seed));cf();assert(HA.loaded(seed))
   }
   restart(3)
   const {horde}=ga
   assert.equal(horde.quietCap,14)
   assert.equal(horde.packSize(10),16)
   assert.equal(ga.monsters[0].maxHp,165)
   const runner=horde.spawn(0,10),baseSpeed=runner.speed
   assert(!horde.shoot(runner,'body')&&!horde.shoot(runner,'body'))
   assert(horde.shoot(runner,'body')&&!runner.live)
   assert(horde.shoot(horde.spawn(0,10),'head'))
   restart(4)
   assert.equal(horde.packSize(10),13)
   assert.equal(horde.spawn(0,10).speed,baseSpeed*1.2)
   restart(5)
   const advance=n=>{for(let i=0;i<n;i++)cycle(3)}
   const ring=g=>g.scene.children.some(o=>o.name==='Vampire attack'&&o.visible)
   const kill=i=>{
    const e=ga.monsters[i];e.g.position.set(0,0,11);ga.kill(e,'trap')
   }
   kill(0);advance(24)
   assert(lastSnap.wake[0][3]<0&&ring(ga)&&ring(gb))
   assert.equal(ga.params().hp,100);assert.equal(gb.params().hp,100)
   ga.hero.z=5
   advance(25)
   assert.equal(ga.params().hp,100);assert.equal(gb.params().hp,68)
   assert(!lastSnap.wake&&!ring(ga)&&!ring(gb))
   kill(1);advance(2)
   restart(5,0);advance(46)
   assert.equal(ga.params().hp,100);assert.equal(gb.params().hp,100)
   assert.equal(horde.spawn(0,10).hp,2)
   assert.equal(horde.packSize(10),10)
   // Pick the nearer hunter and use that seat's facing. Both clients see
   // the smoke and fixed swing, only the hunter in its cone takes damage.
   restart(7,0);advance(3)
   {
    const shade=ga.monsters[4],mirror=gb.monsters[4],target=HA.debug.host.s2
    ga.hero.set(0,1.65,13)
    target.x=0;target.z=7;target.yaw=0
    gb.hero.set(0,1.65,7);gb.aim(0,1.65,1)
    SB.input({mv:[0,0],aim:0});cf()
    shade.g.position.set(0,0,1);shade.g.rotation.set(0,0,0)
    Object.assign(shade,{stun:0,active:true,state:'rush',clock:3,wait:0,cooldown:0})
    advance(6)
    assert(shade.followGuest&&shade.sink.z>8.3&&shade.sink.z<9.1)
    assert(shade.flock.cloud.visible&&mirror.flock.cloud.visible)
    advance(15)
    assert.equal(shade.state,'ambush');assert.equal(mirror.state,'ambush')
    assert(Math.abs(mirror.cast.yaw-shade.cast.yaw)<.01)
    assert.equal(gb.params().hp,100)
    advance(15)
    assert.equal(gb.params().hp,64);assert.equal(ga.params().hp,100)
    console.log('Shadow guest targeting, smoke, warning and single authoritative hit passed')
   }
   restart(5,0);advance(4)
   {
    const e=ga.monsters[0],s=HA.debug.host.s2
    ga.hero.set(0,1.65,13)
    s.x=0;s.z=7;s.yaw=0
    gb.hero.set(0,1.65,7);gb.aim(0,1.65,2)
    e.g.position.set(0,0,5.4);e.hp=150
    gb.change(0,true);advance(9)
    assert.equal(HA.debug.host.rx.pose[0],5)
    gb.trigger(true);gb.trigger(false);advance(7)
    assert.equal(e.hp,90)
    gb.trigger(true);advance(18);gb.trigger(false)
    assert.equal(e.hp,8)
    gb.aimInput(true);advance(3)
    s.grace=0
    const hp=s.hp
    HA.debug.bound.hit(12,e)
    assert.equal(s.hp,hp)
    gb.trigger(true);gb.trigger(false);advance(4)
    assert(e.stagger)
    e.g.position.set(0,0,8)
    HA.debug.bound.hit(12,e)
    assert(s.hp<hp)
    console.log('Guest blade attacks, guard direction, replicated stance and guard shove passed')
   }
   restart(5,0);advance(3)
   ga.hero.x=3
   const seat=HA.debug.host.s2
   assert(ga.flier.spawn(seat.x,seat.z-3))
   advance(47)
   assert(gb.flier.attached&&ga.flier.latched(2)&&!ga.flier.attached)
   assert(gb.params().hp<100&&ga.params().hp===100)
   const shakes=Array.from({length:4},()=>[['shake',1],['shake',0]]).flat()
   SB.input({mv:[0,0],aim:0,events:shakes});cf();advance(3)
   assert.equal(ga.flier.state,'reel');assert.equal(gb.flier.state,'reel')
   restart(5,0);advance(3)
   ga.hero.x=3
   assert(ga.flier.spawn(0,10));advance(46)
   assert(gb.flier.attached)
   ga.aim(...ga.flier.g.position.toArray());ga.fire();advance(4)
   assert(!gb.flier.attached&&!ga.flier.hp&&!gb.flier.hp)
   assert(ga.flier.state==='fall'&&gb.flier.state==='fall')
   const savedLife=gb.params().hp
   advance(10)
   assert(ga.flier.g.visible&&gb.flier.g.visible)
   assert(ga.flier.g.position.distanceTo(gb.flier.g.position)<.05)
   advance(12)
   assert(!ga.flier.g.visible&&!gb.flier.g.visible)
   assert.equal(gb.params().hp,savedLife)
   restart(5,0);advance(3)
   HA.debug.host.s2.x=3
   assert(ga.flier.spawn(0,10));advance(46)
   assert(ga.flier.attached&&gb.flier.latched(1))
   gb.aim(...gb.flier.g.position.toArray());gb.fire();advance(5)
   assert(!ga.flier.attached&&!ga.flier.hp&&!gb.flier.hp)
   assert(ga.flier.state==='fall'&&gb.flier.state==='fall')
   restart(5,0);advance(3)
   ga.hero.x=3
   const points=[{x:3,z:10},{x:0,z:10},{x:-1.6,z:11}]
   assert(ga.flier.spawnPack(points))
   advance(4)
   assert(gb.flier.members.every(f=>f.hp>0))
   ga.flier.members[1].hit(99)
   advance(4)
   assert.equal(gb.flier.members[1].state,'fall')
   assert(gb.flier.members[0].hp&&gb.flier.members[2].hp)
   advance(24)
   assert.equal(gb.flier.members[1].state,'off')
   assert(gb.flier.members[2].hp)
   console.log('Brood survives middle-slot death on both peers')
   restart(5,0);advance(3)
   // Keep the two hunters in the open aisle, clear of the pews.
   ga.hero.x=1.2
   assert(ga.flier.spawnPack([{x:1.2,z:10},{x:-.75,z:10}]))
   advance(48)
   assert(ga.flier.attached&&gb.flier.attached)
   assert(ga.flier.latched(2)&&gb.flier.latched(1))
   SB.input({mv:[0,0],aim:0,events:shakes});cf();advance(3)
   assert(ga.flier.attached&&!gb.flier.attached)
   assert(!ga.flier.latched(2)&&gb.flier.latched(1))
   console.log('Two simultaneous grabs with independent escape inputs passed')
   console.log('Fledgling guest latch, shake input and both partner rescues passed')
   simulationSeed=before
   console.log('Seeded Nightmare curses, three-hit thralls, shared death warnings, evasion and reset passed')
  }
  ga.stop();ga.destroy();gb.stop();gb.destroy()
  // Launch a fresh pair on a seeded Descent. Force positions and lethal
  // damage, but run interactions, gate collision and settlement over the wire.
  {
   HA.end();HB.end();cqueue=[];pumps=[]
   const L=await import('./docs/layout.js'),D=await import('./docs/descent.js')
   const publicPlan={building:'descent',level:0,seed:45678,entry:0,sites:[]}
   const sealed=rollContract(null,()=>.8,'descent',1)
   const launch={contract:publicPlan,sealed,launchId:987}
   const parsed=decodePacket(JSON.stringify({type:'start',id:'run',from:1,contract:launch,roster:[[1,{ready:true}],[2,{ready:true}]]}),false)
   assert.deepEqual(parsed.contract,launch)
   L.useBuilding('descent',parsed.contract.contract.seed)
   const [host,guest]=[HA,HB].map(link=>{
    const run=CG({controls,pref:settings,sound(){},finish(){},onPause(){},hunt:link.hook()})
    run.start(L.entries[0],{...makeKit(0),contract:{...publicPlan,...sealed}},[])
    run.invulnerable=true
    return run
   })
   assert(HA.announce(publicPlan,sealed,987));cf();assert(HB.loaded(987));cf();assert(HA.loaded(987))
   const seat=HA.debug.host.s2
   const move=(x,z)=>{seat.x=x;seat.z=z;guest.hero.set(x,1.65+D.floorY(x,z),z)}
   const sync=()=>{cycle(4);cycle(4);cycle(4)}
   sync()
   // Both seats must sample the same grade and climate. Check raised
   // floors, flights, the flooded basin and outdoor plots in world space.
   const {airMap,descentOrigin,groves,lampMist}=host.scene.userData
   const {width,data}=airMap.image
   assert.equal(groves.length,3)
   assert.deepEqual(data,guest.scene.userData.airMap.image.data)
   assert.equal(lampMist.centers.length,10)
   const tile=lampMist.shadows.image
   assert.equal(tile.data.length,2*tile.width*tile.height)
   assert(tile.data.some((v,i)=>i%2&&v===0&&tile.data[i-1]===255),'low cover casts no floor shadows')
   for(const r of D.rooms)for(const u of [-6,0,3])for(const v of [-6,0,3]){
    const x=r.x+u+.125,z=r.z+v+.125
    const k=4*(Math.floor((z+descentOrigin.y)*4)*width+Math.floor((x+descentOrigin.x)*4))
    assert(Math.abs(D.floorY(x,z)+2-data[k]/10)<.051)
    assert.equal(!!data[k+1],r.outside)
    assert.equal(!!data[k+2],r.type===15)
    assert.equal(!!data[k+3],r.type===3||r.type===14)
   }
   for(const run of [host,guest]){
    const fire=run.scene.getObjectByName('Torch fire and smoke')
    assert(fire.material.uniforms.clock.value>0)
    assert(run.scene.getObjectByName('Candle flames').count>0)
   }
   console.log('Paired Descent terrain fog, fire batches and low-cover shadows passed')
   const gate=D.doors.find(d=>d.j===D.throne),secret=D.doors.find(d=>d.j===D.hidden)
   for(const run of [host,guest])assert(!run.open(gate.x,gate.z)&&!run.open(secret.x,secret.z))
   const threshold=D.rooms[D.start]
   move(...D.altarSite(threshold,3));sync()
   assert(!host.mission.ring(seat,1+4*D.start),'accepted another plinth from across the room')
   guest.stake();sync()
   assert.equal(host.mission.state.picks[12],3)
   assert.deepEqual(host.mission.perks,guest.mission.perks)
   assert.equal(guest.mission.perks.leech,1)
   assert(!host.mission.ring(seat,4+4*D.start))
   seat.hp=71
   const runner=host.horde.spawn(seat.x,seat.z-1.45)
   runner.age=1;runner.stun=5;sync()
   // A level thrust still catches the runner as its shoulders drop.
   SB.input({mv:[0,0],aim:0,pose:[5,0,0,0,0],events:[['poke',0,0,-1]]});cf();sync()
   assert(!runner.live)
   assert.equal(seat.hp,74)
   assert.equal(guest.params().hp,74)
   assert.equal(host.params().hp,100)
   seat.hp=100
   // Test combinations in the empty entry before starting the first rite.
   const buffs=host.mission.perks
   const bladeTarget=(x,d)=>{
    const f=host.horde.spawn(x,seat.z-d)
    f.hp=3;f.age=1
    return f
   }
   const far=bladeTarget(0,2.52),ahead=new V(0,0,-1)
   assert.equal(host.cut(guest.hero,ahead,'poke'),0)
   buffs.reach=1
   assert.equal(host.cut(guest.hero,ahead,'poke'),1)
   assert.equal(far.hp,1)
   const near=bladeTarget(0,1.4)
   buffs.pierce=buffs.needle=1
   assert.equal(host.cut(guest.hero,ahead,'poke'),2)
   assert(!near.live&&!far.live)
   const pair=[bladeTarget(-1,1),bladeTarget(1,1)]
   buffs.cleaver=buffs.dance=1
   host.cut(guest.hero,ahead,'sweep',seat)
   assert(pair.every(f=>!f.live))
   assert.equal(seat.shield,12)
   assert.equal(host.params().shield,0)
   for(const k of ['reach','pierce','needle','cleaver','dance'])delete buffs[k]
   seat.shield=0
   const rune=host.mission.targets[0].g.position,from=D.rooms[secret.i]
   move(rune.x+(from.x-rune.x)*.25,rune.z+(from.z-rune.z)*.25);sync()
   const dir=rune.clone().sub(guest.hero).normalize().toArray()
   assert(host.hunters.visible(guest.hero,rune))
   // Try the same rune from the far side of the still-solid secret door.
   const behind=new V(2*secret.x-guest.hero.x,guest.hero.y,2*secret.z-guest.hero.z)
   behind.lerp(rune,.4)
   host.cut(behind,rune.clone().sub(behind).normalize(),'sweep')
   assert(!host.mission.state.secret,'a blade reached through the gate')
   SB.input({mv:[0,0],aim:0,fire:true,shots:[[dir]]});cf();sync()
   for(const run of [host,guest])assert(!run.open(secret.x,secret.z)&&run.mission.state.secret,'the chamber lock still covers the opened passage')
   const clearSpecialists=()=>{for(const e of host.mission.targets)if(e.specialist&&e.hp)e.hit(1000)}
   const clearThralls=()=>{
    clearSpecialists()
    for(const e of host.horde.crowd)if(e.live)host.horde.drop(e,'sun')
   }
   const solve=r=>{
    for(let j=0;j<60;j++){
     clearThralls();sync()
     const [label,p]=guest.mission.goal()
     if(!guest.mission.state.locks||!(guest.mission.state.locks>>r.i&1)||/^(Clear|Slay)/.test(label))return
     assert.equal(D.sector(p.x,p.z),r.i,label)
     if(label.startsWith('Strike or shoot')){
      const t=host.mission.targets.find(t=>t.g.visible&&t.r===r&&t.g.position.distanceTo(p)<.45)
      assert(t,label)
      if(t.kind==='bell'||t.kind==='lens'||t.kind==='lamp'||t.kind==='pyre'||t.bit===D.bell){
       const at=Array.from({length:16},(_,k)=>{
        const x=p.x+1.35*Math.cos(k*Math.PI/8),z=p.z+1.35*Math.sin(k*Math.PI/8)
        return new V(x,D.floorY(x,z)+1.65,z)
       }).find(a=>host.open(a.x,a.z,.34)&&host.hunters.visible(a,p))
       assert(at,'no melee approach to '+label)
       host.cut(at,p.clone().sub(at).normalize(),'poke')
       assert(!t.g.visible,'melee missed '+label)
      }else host.mission.shatter(t)
     }else{
      move(p.x,p.z)
      host.mission.tick(.52,host.stats().time)
     }
     sync()
    }
    assert.fail('Unfinished rite '+r.task)
   }
   // The guest enters the chapel first. The host must be able to cross
   // the closed east gate, then neither player can back out of the task.
   const chapel=D.rooms[13]
   move(11,24);sync()
   for(const g of [host,guest]){
    assert(!g.open(8,24))
    assert(!g.walkable[g.idx(8,24)])
    assert(!g.hunters.visible(new g.hero.constructor(7,D.rooms[12].y+1.6,24),new g.hero.constructor(9,D.rooms[12].y+1.6,24)))
    const ai={x:7,z:24}
    for(let j=0;j<30;j++)g.moveBy(ai,.08,0,.34)
    assert(ai.x<8)
    g.hero.set(7,D.rooms[12].y+1.65,24)
    for(let j=0;j<30;j++)g.moveBy(g.hero,.08,0,.34)
    assert(g.hero.x>9)
    for(let j=0;j<30;j++)g.moveBy(g.hero,-.08,0,.34)
    assert(g.hero.x>8)
    assert(g.cases.sites[13].root.visible)
   }
   solve(chapel);sync()
   for(const g of [host,guest])assert(g.open(8,24)&&g.walkable[g.idx(8,24)])
   move(...D.altarSite(chapel,3));sync()
   guest.stake();sync()
   assert.equal(host.mission.perks.needle,1)
   assert.equal(guest.mission.perks.needle,1)
   host.hero.set(0,D.rooms[12].y+1.65,24)
   for(const i of [0,1,2]){
    const e=host.monsters[i],p=e.g.position
    move(p.x,p.z+1.6);sync()
    assert(e.hp>150&&!guest.monsters[i].sealed&&e.followGuest)
    if(!i){
     clearThralls()
     const before=e.hp,direction=e.torso.getWorldPosition(new V()).sub(guest.hero).normalize()
     SB.input({mv:[0,0],aim:0,pose:[5,0,0,0,0],events:[['poke',...direction.toArray()]]});cf();sync()
     assert.equal(before-e.hp,81,'guest jab missed the shared Needlepoint bonus')
     console.log('Fourth plinth, shared melee bonuses and attacker-only healing passed')
    }
    host.wound(e,1000,.1)
    e.clock=0
    SB.input({mv:[0,0],aim:0,stake:i+1});cf();sync()
    const room=D.rooms.find(r=>r.guard===i)
    assert.equal(host.mission.state.count,i,'a kill alone must not earn a seal')
    clearThralls();solve(room);sync()
    assert.equal(host.mission.state.count,i+1)
    assert.equal(guest.mission.state.count,i+1)
    for(const run of [host,guest])assert.equal(run.open(gate.x,gate.z),i===2)
   }
   const shop=D.rooms.find(r=>r.kind==='shop'),before=host.mission.state.coins
   move(shop.x-2.85,shop.z+.6);sync()
   guest.stake();sync()
   assert.equal(host.mission.state.picks[shop.i],0)
   assert.equal(guest.mission.state.coins,before-3+Number(shop.choices[0]===22))
   assert.deepEqual(host.mission.perks,guest.mission.perks)
   const crown=D.rooms[D.throne]
   move(crown.x,crown.z+2.4);sync()
   assert(host.mission.state.awakened&&guest.mission.state.awakened)
   const lord=host.monsters[7]
   for(let i=0;i<10;i++)cycle(4)
   assert(guest.mission.state.chant>0)
   const initialHp=seat.hp+seat.shield
   host.mission.tick(host.mission.state.chant+.01,host.stats().time)
   assert(seat.hp+seat.shield<initialHp,'A cast locked onto the guest must damage the guest')
   for(const phase of [2,3]){
    lord.ward=0
    host.wound(lord,5000,.2);sync()
    assert.equal(guest.mission.state.phase,phase)
   }
   host.kill(lord,'stake');sync()
   assert(guest.mission.state.escape)
   const well=D.rooms.find(r=>r.type===8)
   host.splash(new host.hero.constructor(well.x,well.y+1,well.z-4));sync()
   assert(guest.mission.state.events&D.font)
   // Split the party. Both packs must retain their slot IDs while the
   // guest moves away and returns, including through a death animation.
   const [a,b]=D.rooms.filter(r=>r.brood)
   const visit=r=>{move(r.x,r.z+6.3);sync()}
   host.hero.set(a.x,1.65+D.floorY(a.x,a.z+6.3),a.z+6.3)
   visit(b)
   for(const g of [host,guest]){
    assert.equal(g.flier.members.filter(f=>f.hp).length,5)
    assert.equal(g.mission.state.visited,host.mission.state.visited)
   }
   for(const f of host.flier.members)f.hit(1000)
   const grove=D.rooms.find(r=>r.type===11)
   visit(grove)
   const rifle=g=>g.cult.members.filter(e=>e.room===grove.i&&e.hp)
   for(const g of [host,guest])assert.equal(rifle(g).length,grove.rifles)
   for(const e of rifle(host))e.hit(1000)
   visit(b);visit(grove)
   assert.equal(rifle(guest).length,0)
   assert.equal(guest.flier.hp,0)
   const shoot=point=>{
    const ray=point.clone().sub(guest.hero).normalize().toArray()
    SB.input({mv:[0,0],aim:0,fire:true,shots:[[ray]]});cf();sync()
   }
   const panel=host.shutters[0]
   move(panel.x+1.42*panel.dx,panel.z+1.42*panel.dz);sync()
   shoot(panel.bounds.center)
   for(const g of [host,guest]){
    assert.equal(g.breaches.length,1)
    assert(g.sun.unsafe(panel.x+.7*panel.dx,panel.z+.7*panel.dz))
    assert(!g.shutters[0].part.visible)
   }
   const activate=bit=>{
    const item=host.mission.targets.find(t=>t.bit===bit),p=item.g.position
    const d=Math.hypot(item.r.x-p.x,item.r.z-p.z)||1
    move(p.x+(item.r.x-p.x)*1.45/d,p.z+(item.r.z-p.z)*1.45/d);sync()
    // Isolate the ray from the chamber's roaming enemies.
    for(const e of host.horde.crowd)if(e.live)host.horde.drop(e,'sun')
    if(bit===32||bit===64){
     const direction=p.clone().sub(guest.hero).normalize()
     if(bit===32){
      SB.input({mv:[0,0],aim:0,pose:[5,0,0,1,0],events:[['sweep',...direction.toArray()]]});cf();sync()
      assert(host.horde.crowd.some(e=>e.live&&e.encounter===item.r.i),'first crystal did not trigger reinforcements')
      clearThralls();sync()
      assert(!host.horde.crowd.some(e=>e.live&&e.encounter===item.r.i),'reinforcements repeated')
     }else{
      assert(!host.cut(guest.hero,direction.clone().negate(),'poke'))
      assert(item.g.visible)
      assert(host.cut(guest.hero,direction,'poke'));sync()
     }
    }else shoot(p)
    for(const g of [host,guest])assert(g.mission.state.events&bit,'interaction '+bit)
   }
   activate(D.sluice)
   const wet=D.rooms.find(r=>r.type===15)
   for(const g of [host,guest]){
    assert(g.mission.flooded({x:wet.x+2.8,z:wet.z+5,y:wet.y-.28}))
    assert(!g.mission.flooded({x:wet.x,z:wet.z+5,y:wet.y}))
   }
   activate(D.chalice);clearSpecialists()
   const hall=D.rooms.find(r=>r.trial==='tithe')
   assert(!D.earned(hall,host.mission.state))
   for(const e of host.horde.crowd)if(e.live)host.horde.drop(e,'sun')
   for(const e of host.cult.members)if(e.hp)e.hit(1000)
   for(const id of hall.guards)host.kill(host.monsters[id],'stake')
   sync()
   assert(D.earned(hall,guest.mission.state))
   activate(D.lantern)
   const yard=D.rooms.find(r=>r.type===12)
   move(yard.x,yard.z);sync()
   host.mission.tick(7,host.stats().time);sync()
   assert(D.earned(yard,guest.mission.state))
   for(const bit of [32,64,128])activate(bit)
   const henge=D.rooms.find(r=>r.type===13)
   assert(D.earned(henge,guest.mission.state))
   for(const id of henge.guards)if(host.monsters[id].hp)host.kill(host.monsters[id],"stake")
   clearThralls();sync()
   move(...D.altarSite(henge,1));sync()
   guest.stake();sync()
   assert.equal(host.mission.state.picks[henge.i],1)
   assert.deepEqual(host.mission.perks,guest.mission.perks)
   assert.equal(host.mission.state.cleared,guest.mission.state.cleared)
   for(const task of ['pumps','rescue','drains','orrery','spirit']){
    const r=D.rooms.find(r=>r.task===task)
    visit(r);clearThralls()
    for(const id of r.guards)if(host.monsters[id].hp)host.kill(host.monsters[id],'stake')
    for(const e of host.cult.members)if(e.hp)e.hit(1000)
    sync()
    for(const g of [host,guest])assert(g.mission.state.locks>>r.i&1,task)
    solve(r);sync()
    for(const g of [host,guest])assert(g.mission.state.cleared>>r.i&1,task)
   }
   for(const g of [host,guest]){
    assert.equal(g.mission.state.locks,0)
    for(const d of D.doors)assert(g.open(d.x,d.z))
   }
   // Traverse both staircases and the covered lane, using the actual
   // player radius. The gallery gives a line of fire over its parapet.
   for(const run of [host,guest]){
    for(const r of D.rooms.filter(r=>r.gallery)){
     const x=r.x+r.gallery,p=new V(x,r.y,r.z+5.15)
     for(let j=0;j<103;j++){
      run.moveBy(p,0,-.1,.34,true)
      const h=D.floorY(p.x,p.z)
      assert(Math.abs(p.y-h)<.061)
      p.y=h
     }
     assert(Math.abs(p.z-r.z+5.15)<.001)
     const low=new V(r.x,r.y+1.45,r.z),high=new V(x,D.floorY(x,r.z)+1.65,r.z)
     assert(!run.hunters.visible(low,high.clone().setY(low.y)))
     assert(run.hunters.visible(high,low.clone().setY(high.y)))
     assert(!run.hunters.visible(low,low.clone().setY(r.y+6)))
     for(let j=0;j<30;j++)run.moveBy(high,-Math.sign(r.gallery)*.08,0,.34,true)
     assert(Math.abs(high.x-x)<.7,'Stepped through a gallery wall')
    }
    const crypt=D.rooms.find(r=>r.type===4)
    const p=new V(crypt.x-5,crypt.y+1.65,crypt.z)
    assert(run.hunters.visible(p,p.clone().setX(crypt.x+5)))
    for(let j=0;j<100;j++)run.moveBy(p,.1,0,.34,true)
    assert(Math.abs(p.x-crypt.x-5)<.001)
   }
   console.log('Both hunters can cross the covered walk, climb the galleries and shoot over cover')
   console.log('Co-op gate entry, containment, pathfinding, 12 room rites, unlocks and backtracking passed')
   console.log('Shared map, separate broods, rifle patrol, sunlight, bell, sluice, vigil and sigil rewards passed')
   console.log('Guest sweep, host thrust, overhead objectives, closed gate and one-shot counterattack passed')
   move(...D.exit);sync()
   assert(host.stats().escaped&&guest.stats().escaped&&guest.stats().bossSlain)
   assert.equal(guest.stats().rites,3)
   host.destroy();guest.destroy();HA.end();HB.end();pumps=[]
   const inversions=new Map()
   for(let mask=0;mask<16;mask++){
    const moves=[0,1,2,3].filter(k=>mask>>k&1)
    inversions.set(moves.reduce((lit,k)=>lit^D.eclipseMasks[k],0),moves)
   }
   assert.equal(inversions.size,16,'some eclipse states have no solution')
   // A second contract deals both new wings. Use real seat-two rays
   // and blade input, with the authority holding the only puzzle state.
   {
    const plan={...publicPlan,seed:45680}
    L.useBuilding('descent',plan.seed)
    const [a,b]=[HA,HB].map(link=>{
     const g=CG({controls,pref:settings,sound(){},finish(){},onPause(){},hunt:link.hook()})
     g.start(L.entries[0],{...makeKit(0),contract:{...plan,...sealed}},[])
     g.invulnerable=true
     return g
    })
    assert(HA.announce(plan,sealed,988));cf();assert(HB.loaded(988));cf();assert(HA.loaded(988))
    const seat=HA.debug.host.s2
    const stand=(x,z)=>{seat.x=x;seat.z=z;b.hero.set(x,1.65+D.floorY(x,z),z)}
    const aim=p=>p.clone().sub(b.hero).normalize().toArray()
    const fire=p=>{SB.input({mv:[0,0],aim:0,fire:true,shots:[[aim(p)]]});cf();sync()}
    sync()
    for(const r of D.rooms.filter(r=>r.suns||r.notes)){
     stand(r.x,r.z+4.85);sync()
     for(const e of a.horde.crowd)if(e.live)a.horde.drop(e,'sun')
     for(const id of r.guards)a.kill(a.monsters[id],'stake')
     sync()
     const sentry=g=>g.mission.targets.find(t=>t.r===r&&t.sentry)
     const foe=sentry(a)
     assert(foe.hp>0&&foe.hp===sentry(b).hp)
     const before=foe.hp
     fire(foe.g.position)
     assert(foe.hp<before&&foe.hp===sentry(b).hp,'guest shot missed '+foe.kind)
     const hp=seat.hp+seat.shield
     for(let i=0;i<16&&!foe.casting;i++)sync()
     assert(foe.casting)
     stand(r.x+3,r.z+2.2)
     for(let i=0;i<8;i++)sync()
     assert.equal(seat.hp+seat.shield,hp,foe.kind+' tracked a dodge after lock')
     stand(r.x,r.z+4.85)
     for(let i=0;i<22;i++)sync()
     assert(seat.hp+seat.shield<hp,foe.kind+' never hit its mark')
     a.splash(foe.g.position.clone())
     assert(foe.hp<before-40)
     foe.hit(999);sync()
     assert.equal(sentry(b).hp,0)
     assert(b.mission.state.locks>>r.i&1)
     const controls=a.mission.targets.filter(t=>t.r===r&&t.kind==='instrument')
     function strike(k,blade=false){
      const p=controls[k].g.position
      stand(p.x,p.z+Math.sign(r.z-p.z)*1.41);sync()
      if(blade){
       SB.input({mv:[0,0],aim:0,pose:[5,0,0,0,0],events:[['poke',...aim(p)]]});cf();sync()
      }else fire(p)
      assert.equal(a.mission.state.stages[r.i],b.mission.state.stages[r.i])
     }
     if(r.notes){
      strike(r.notes[0]);assert.equal(a.mission.state.stages[r.i],1)
      strike(r.notes[0]);assert.equal(a.mission.state.stages[r.i],0)
      for(const [j,k] of r.notes.entries())strike(k,j%2)
     }else{
      for(const k of inversions.get(r.suns))strike(k,k%2)
     }
     for(const g of [a,b]){
      assert(g.mission.state.cleared>>r.i&1,'stuck in '+r.label)
      assert(!(g.mission.state.locks>>r.i&1))
     }
    }
    assert.equal(a.mission.runSnapshot().length,60)
    for(const t of a.mission.targets.filter(t=>t.specialist)){
     const r=t.r,copy=b.mission.targets.find(u=>u.specialist&&u.r===r)
     stand(r.x,r.z+5.77);sync()
     assert(t.hp>0&&t.hp===copy.hp&&a.open(t.g.position.x,t.g.position.z,.28),t.kind)
     assert(b.mission.state.locks>>r.i&1)
     for(const e of a.horde.crowd)if(e.live)a.horde.drop(e,'sun')
     for(const id of r.guards)if(a.monsters[id].hp)a.kill(a.monsters[id],'stake')
     if(t.id==='bearer'){
      const locks=g=>g.mission.targets.filter(t=>t.unlock&&t.g.visible)
      t.g.position.set(r.x,r.y+1.12,r.z)
      stand(r.x,r.z+2.9);sync()
      for(const i of [1,0]){
       const pad=locks(a)[0].g.position
       const first=a.aimHit(0,b.hero,aim(pad),2).target
       assert(first?.unlock,'armour blocked a lock')
       fire(pad)
       assert.equal(locks(a).length,i,'guest failed to break a lock')
       assert.equal(locks(b).length,i)
      }
      assert.equal(t.locks,0)
     }
     t.hit(999);sync()
     assert.equal(copy.hp,0)
     assert(b.mission.state.locks>>r.i&1,'death bypassed an unfinished rite')
    }
    console.log('Five paired specialist spawns, guest lock shots, deaths and rite locks passed')
    a.destroy();b.destroy();HA.end();HB.end();pumps=[]
    console.log('Co-op Eye, Weaver, guest fire, pipe reset, sun inversions and both gates passed')
   }
   // Both chairs must see the same independently targetable devices.
   {
    const plan={...publicPlan,seed:7}
    L.useBuilding('descent',plan.seed)
    const [a,b]=[HA,HB].map(link=>{
     const g=CG({controls,pref:settings,sound(){},finish(){},onPause(){},hunt:link.hook()})
     g.start(L.entries[0],{...makeKit(0),contract:{...plan,...sealed}},[])
     g.invulnerable=true
     return g
    })
    assert(HA.announce(plan,sealed,989));cf();assert(HB.loaded(989));cf();assert(HA.loaded(989))
    const seat=HA.debug.host.s2
    const stand=(x,z)=>{seat.x=x;seat.z=z;b.hero.set(x,1.65+D.floorY(x,z),z)}
    const devices=g=>g.mission.targets.filter(t=>t.unlock&&t.g.visible)
    sync()
    for(const id of ['procession','seamstress']){
     const foe=g=>g.mission.targets.find(t=>t.id===id),e=foe(a),r=e.r
     stand(r.x,r.z+4.95);sync()
     assert(e.hp&&foe(b).hp)
     for(const f of a.horde.crowd)if(f.live)a.horde.drop(f,'sun')
     for(const n of r.guards)if(a.monsters[n].hp)a.kill(a.monsters[n],'stake')
     e.g.position.set(r.x,D.floorY(r.x,r.z)+e.height,r.z-1.6)
     e.g.rotation.y=0
     stand(r.x,r.z+1.72)
     for(let i=0;i<28&&!devices(a).length;i++)sync()
     sync()
     assert.equal(devices(a).length,2,id)
     assert.equal(devices(b).length,2,id)
     const pin=devices(a)[id==='procession'?1:0],p=pin.g.position
     stand(p.x,p.z+1.07)
     const ray=p.clone().sub(b.hero).normalize().toArray()
     assert.equal(a.aimHit(0,b.hero,ray,2).target===pin,true,id+' device occluded')
     SB.input({mv:[0,0],aim:0,fire:true,shots:[[ray]]});cf();sync()
     assert.equal(devices(a).length,0,id+' guest shot missed')
     assert.equal(devices(b).length,0,id+' guest still sees broken target')
     e.hit(999);sync();assert.equal(foe(b).hp,0)
    }
    a.destroy();b.destroy();HA.end();HB.end();pumps=[]
    console.log('Guest shots broke the Procession relic and cut the Seamstress wire on both seats')
   }
   // Exercise alternate contracts without spawning another full hunt.
   // This uses the actual task geometry and checks proximity sites against
   // the seeded cover. These plans together deal every room variant.
   const {Scene,Vector3}=await import('./docs/three.js')
   const {rites}=await import('./docs/descent-tasks.js')
   {
    D.generate(45680)
    const {specialists}=await import('./docs/descent-hunters.js')
    const {validHunters}=await import('./docs/descent-bestiary.js')
    const hero=new Vector3(),guest=new Vector3(),targets=[],spawned=[],hits=[]
    let visible=true,yaw=0
    const pack=specialists({scene:new Scene(),hero,view:()=>({yaw}),health:()=>100,
     huntlink:{hit:n=>hits.push(n)},damage:(e,n)=>hits.push(n),
     hunters:{visible:()=>visible},burst(){},sound(){},open:()=>true,
     horde:{crowd:[],spawn(x,z){spawned.push([x,z]);return {}},brood(){spawned.push('wave')}},
     navigate(p,to,v){p.lerp(to,Math.min(1,v/(Math.hypot(to.x-p.x,to.z-p.z)||1)))}
    },{level:1,seats:2},targets,()=>[hero,guest])
    const run=n=>{for(let i=0;i<n;i++)pack.tick(.02)}
    function start(id){
     const e=targets.find(t=>t.id===id),{x,y,z}=e.r
     hits.length=spawned.length=0
     pack.reset();pack.enter(e.r)
     e.g.position.set(x,y+e.height,z);hero.set(x,y+1.65,z+2);guest.copy(hero)
     guest.hp=35;guest.yaw=0
     assert(validHunters(pack.snapshot()))
     assert(!validHunters([...pack.snapshot(),...pack.snapshot()]))
     return e
    }
    const saint=start('saint'),p=saint.g.position.clone()
    yaw=Math.PI;run(75)
    assert(saint.frozen&&p.equals(saint.g.position),'guest gaze must halt the Saint')
    guest.yaw=Math.PI;run(34)
    assert(!saint.frozen&&saint.casting&&!p.equals(saint.g.position))
    yaw=0;run(65);assert(!hits.length&&saint.frozen,'gaze failed to cancel an attack')
    visible=false;run(40);assert(!saint.frozen);visible=true
    const witch=start('witch'),body=hero.clone().add(new Vector3(2,0,1))
    pack.fell(body);run(250)
    assert.deepEqual(spawned,[[body.x,body.z]])
    pack.fell(body);run(233);assert(witch.casting)
    pack.splash(body);run(110)
    assert.equal(spawned.length,1,'raised a purged corpse')
    const bearer=start('bearer')
    run(190);assert.equal(spawned.length,2)
    bearer.breakLock(1);bearer.breakLock(2);run(400);assert.equal(spawned.length,2)
    const knight=start('confessor')
    run(155);assert(knight.cloud&&hits.length===2)
    run(40);assert(hits.length===4&&hits[2]<hits[0])
    hero.z+=4;guest.z+=4;run(90);assert.equal(hits.length,4)
    const dog=start('hound')
    guest.x+=1;run(56);assert(dog.casting&&dog.mark.x===guest.x)
    hero.x-=3;guest.x-=4;run(70);assert.equal(hits.length,0,'pounce tracked a dodge')
    console.log('Saint gaze, Witch resurrection, broken chains, incense and Bloodhound dodge passed')
    // Exercise the same joints the renderer uses, including the hidden
    // alternate indices. The co-op target for the locks is tested above.
    function budget(root){
     let triangles=0,draws=0
     root.updateWorldMatrix(true,true)
     root.traverseVisible(o=>{
      assert(o.matrixWorld.elements.every(Number.isFinite),'nonfinite '+o.name)
      if(!o.isMesh)return
      const g=o.geometry
      triangles+=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)/3
      draws++
     })
     return {triangles,draws}
    }
    for(const id of ['hound','bearer','confessor','saint','witch']){
     const e=start(id),rig=e.g.getObjectByName(e.kind)
     yaw=0;guest.yaw=0;run(2)
     const near=budget(rig)
     const find=name=>rig.getObjectByName(name)
     const joint=find(id==='hound'?'Mandible':id==='saint'?'Scapula 1':id==='bearer'?'Lid':id==='confessor'?'Thurible':'Vesper bell 3')
     const before=joint.matrix.clone()
     if(id==='saint'){
      run(20);budget(rig)
      assert(before.equals(joint.matrix),'observed Saint moved')
      yaw=guest.yaw=Math.PI
     }
     for(let j=0;j<180&&!e.casting;j++)run(1)
     assert(e.casting,id+' never wound up')
     run(Math.round(50*e.wind)+8);budget(rig)
     assert(!before.equals(joint.matrix),id+' attack only moved the root')
     hero.x+=11;run(2)
     const far=budget(rig)
     console.log(id,'detail',near,far)
     assert(far.triangles<near.triangles*.63&&far.triangles>1000,id+' detail range')
     assert(near.draws<110,id+' draw budget')
     e.hit(999);run(18)
     assert(e.g.visible&&rig.scale.x===.001,id+' missing collapse')
     run(46);assert(!e.g.visible,id+' never settled')
    }
    // Exercise both sides of each specialist row without injecting a new
    // roster into the generator. Use the same world targets as gun and cane.
    const tested=new Set()
    for(const seed of [1,7,12,13,4]){
     D.generate(seed)
     const lamps=D.rooms.map(({x,z})=>({x,z,burning:true}))
     const build=replica=>{
      const items=[]
      const ai=specialists({scene:new Scene(),hero,gun:()=>1,lights:lamps,
       huntlink:{replica,hit:n=>{hits.push(n);return n}},damage:(e,n)=>{hits.push(n);return n},
       hunters:{visible:()=>true},view:()=>({yaw}),health:()=>100,open:()=>true,sound(){},burst(){},
       navigate(p,to,v){p.lerp(to,Math.min(1,v/(Math.hypot(to.x-p.x,to.z-p.z)||1)))}
      },{level:2,seats:2},items,()=>[hero,guest])
      return {ai,items}
     }
     const host=build(false),client=build(true)
     for(const e of host.items.filter(t=>t.specialist&&t.mark&&t.trap)){
      const {id,r}=e
      if(tested.has(id))continue
      tested.add(id)
      const twin=client.items.find(t=>t.id===id)
      const start=(distance=1)=>{
       hits.length=0
       host.ai.reset();client.ai.reset()
       hero.set(r.x,r.y+1.65,r.z+distance);guest.copy(hero);guest.gun=3
       host.ai.enter(r);e.g.position.set(r.x,r.y+e.height+e.lift,r.z);e.g.rotation.y=0
      }
      const advance=n=>{
       for(let i=0;i<n;i++){
        host.ai.tick(.02)
        if(i%5===0||i===n-1){
         const row=host.ai.snapshot()
         assert(validHunters(row),id+' invalid '+JSON.stringify(row))
         client.ai.mirror(row)
         for(const k of ['mode','gun','line','guard','snared','ammo'])assert.equal(e[k],twin[k],id+' '+k)
        }
        client.ai.tick(.02)
       }
      }
      const until=fn=>{
       for(let j=0;j<240&&!fn();j++)advance(1)
       assert(fn(),id+' stuck in '+e.mode)
      }
      start()
      if(id==='penitent'){
       start(5);host.ai.hear(hero,7);advance(90);assert.equal(e.g.position.z,r.z)
       host.ai.hear(guest,17);advance(40);assert(e.g.position.z>r.z+1)
      }
      if(id==='mimic'){
       start(5);advance(125);assert(e.disguised)
       guest.z=r.z+1;advance(2);assert(!e.disguised&&!twin.disguised)
      }
      if(id==='hollow'){
       e.hit(20,new Vector3(0,0,-1));assert(e.hp>e.maxHp-4)
       until(()=>e.exposed)
       const n=e.hp;e.hit(20,new Vector3(0,0,-1));assert.equal(e.hp,n-20)
      }
      if(id==='double'){advance(3);assert.equal(e.gun,3);assert.equal(twin.gun,3)}
      if(id==='seamstress'){
       start(4);until(()=>e.line)
       const pins=host.items.filter(t=>t.unlock&&t.g.visible)
       assert.equal(pins.length,2);pins[0].unlock();assert(!e.line)
       until(()=>e.line);guest.copy(e.trap);guest.y+=1.4
       advance(43);assert(host.ai.bound(true)&&client.ai.bound(true)&&!host.ai.bound(false))
       advance(45);assert(!host.ai.bound(true))
      }
      if(id==='procession'){
       assert(host.ai.shielded(e));host.items.find(t=>t.unlock&&t.g.visible).unlock()
       advance(1);assert(!host.ai.shielded(e)&&!twin.guard)
      }
      if(id==='widow'){
       advance(2);assert(lamps[r.i].shade<.1)
       until(()=>e.mode===3);assert.equal(lamps[r.i].shade,1)
      }
      if(id==='leech'){
       until(()=>e.mode===4);assert(e.growth>0&&twin.growth>0&&hits.length===2)
      }
      if(id==='cathedral'){
       until(()=>e.casting);hero.x+=3;hero.z+=3
       until(()=>e.mode===3);assert.equal(hits.length,1)
       const axis=e.growth;until(()=>e.casting);assert.notEqual(axis,e.growth)
      }
      if(id==='huntsman'){
       start(5);until(()=>e.ammo===5)
       assert(e.line);e.cut()
       e.hit(e.hp*.64);until(()=>e.mode===5);e.hit(1)
       const hp=e.hp
       advance(99);assert.equal(e.hp,hp)
       for(let i=0;i<1250&&e.gun!==5;i++)advance(1)
       assert.equal(e.ammo,0);assert.equal(e.gun,5)
      }
      const near=budget(e.g)
      assert(near.draws>0&&near.draws<160,id+' draw count '+near.draws)
      assert(!twin.hit(999),'guest caused local death')
      assert(e.hit(999));advance(2)
      assert(!twin.hp&&twin.g.visible)
      advance(55);assert(!twin.g.visible&&!e.g.visible&&!host.ai.bound(true))
      console.log(id,'paired',near)
     }
    }
    assert.equal(tested.size,10)
   }
   const done=new Set()
   for(const seed of [1,2,4,5,6,7,9,21]){
    D.generate(seed)
    const hero=new Vector3(),shots=[],quiet=()=>{}
    const s={stages:Array(16).fill(0),visited:65535,events:255,vigil:7,clock:0,orbit:0}
    const trial=rites({scene:new Scene(),hero,horde:{crowd:[],brood:quiet,purge:quiet},
     burst:quiet,sound:quiet,restore:quiet,bless:quiet,say:quiet},s,shots,()=>[hero])
    trial.sync()
    for(const r of D.rooms)if(r.task&&!r.trial){
     assert(trial.goal(r),r.task)
     if(r.suns||r.notes){
      const list=shots.filter(t=>t.r===r&&t.kind==='instrument')
      for(const k of r.notes||inversions.get(r.suns)){
       trial.hit(list[k])
       trial.tick(.24,.24)
      }
      assert(trial.complete(r));done.add(r.task);continue
     }
     if(r.task==='drains'){
      hero.copy(trial.goal(r)[1]);trial.tick(.1,.1)
      assert.equal(s.stages[r.i],1)
      trial.tick(13,13)
      assert.equal(s.stages[r.i],0)
     }
     for(let j=0;j<140&&trial.goal(r);j++){
      const [,p]=trial.goal(r)
      assert.equal(D.sector(p.x,p.z),r.i)
      const t=shots.find(t=>t.g.visible&&t.g.position===p)
      if(t)trial.hit(t)
      else{
       assert(!D.cover.some(c=>Math.abs(p.x-c.x)<c.w+.34&&Math.abs(p.z-c.z)<c.d+.34),r.task+' inside cover on seed '+seed)
       hero.copy(p)
       trial.tick(.1,j*.1)
      }
     }
     assert(!trial.goal(r),r.task)
     done.add(r.task)
    }
   }
   assert.equal(done.size,17,[...done].join())
   console.log('Alternate Descent rites, escort clearance and timed drain retry passed')
   L.useBuilding('vesper')
   console.log('Descent co-op launch, guest claim, hidden wall, three guest stakes, purchase, boss phases and guest extraction passed')
  }
  globalThis.requestAnimationFrame=raf
 }
{
 const L=await import('./docs/layout.js')
 for(const ground of ['vesper','graveyard','abbessberg','choir']){
  L.useBuilding(ground)
  let alarms=0,steps=0,pressure=0
  const hunt=createGame({controls,pref:settings,sound(type,loc){
   if(type==='hordeAlarm')alarms++
   if(type==='runnerStep')steps++
   if(type==='stampede')pressure=Math.max(pressure,loc.weight)
  },finish(){},onPause(){}})
  const {waves,cases,horde,monsters,hero,mission}=hunt
  const start=()=>hunt.start(L.entries[1],{...makeKit(0),tool:2,contract:rollContract(null,()=>.4,ground)},[])
  start()
  assert.equal(cases.sites.length,L.names.length)
  assert(cases.sites.every(c=>c.root.visible&&hunt.open(c.x,c.z,.5)))
  const cache=cases.sites[0]
  hero.copy(cache.eye);hero.y+=1.13
  cases.tick(.1)
  assert.equal(cache.cool,0)
  const {reserve}=hunt.params()
  reserve[0]=0;reserve[1]=50
  hunt.useGear()
  cases.tick(.1)
  assert.equal(reserve[0],98);assert.equal(reserve[1],50)
  assert.equal(hunt.gear.charges,1)
  const active=()=>hunt.scene.children.filter(o=>o.visible&&o.name==='Hunter ability')
  assert(active().some(m=>m.userData.skill==='ward'))
  assert(!cache.mark.visible&&cache.cool===28)
  cases.tick(26);assert.equal(reserve[0],98)
  cases.tick(3);assert.equal(reserve[0],150)
  start()
  assert(cases.sites.every(c=>!c.cool))
  assert.equal(active().length,0)
  if(ground!=='choir'){
   hunt.invulnerable=true
   let warned=false,peak=0,near=0
   const advance=seconds=>{
    for(let i=0;i<seconds*20;i++){
     const previous=waves.waves
     waves.tick(.05,mission.state,100,false,false)
     if(waves.waves>previous)assert(!horde.crowd.some(e=>e.live&&e.roaming))
     warned||=waves.warning
     for(const e of horde.crowd)if(e.live&&e.surge&&!e.age){
      assert(hero.distanceTo(e.g.position)>8)
      assert(hunt.open(e.g.position.x,e.g.position.z,.31))
     }
     horde.tick(.05,mission.state,null,hunt.cam)
     peak=Math.max(peak,horde.alive)
     near=Math.max(near,horde.crowd.filter(e=>e.live&&hero.distanceTo(e.g.position)<7).length)
    }
   }
   advance(8)
   assert(horde.crowd.some(e=>e.live&&e.surge)&&!warned)
   // Even sustained gunfire must leave long gaps between full hordes.
   for(let i=0;i<50;i++)waves.heard(24)
   advance(100)
   const brood=hunt.flier.members.filter(f=>f.hp)
   assert(brood.length>=2&&brood.length<=3,ground+' missing brood')
   for(const f of brood)assert(f.g.position.distanceTo(hero)>8)
   assert(!warned&&peak<=7&&peak>=2,'Oversized or missing patrols in '+ground)
   let first=108
   while(!waves.warning&&first<127){advance(1);first++}
   assert(first>=110&&first<=127&&waves.warning)
   steps=pressure=0
   advance(17)
   console.log(ground,{peak,near,first})
   assert(peak>=50&&near>=50,ground+' flood did not converge')
   assert(warned&&waves.waves===1,ground+' missing horde')
   assert.equal(alarms,1)
   assert(pressure>.55&&steps>10&&steps<390,ground+' moving horde audio')
   const gear=hunt.scene.children.filter(o=>o.visible&&o.name==='Running thralls')
   assert(gear.some(o=>o.material.bumpMap&&o.material.vertexColors))
   assert(gear.some(o=>o.material.normalMap))
   const scout=monsters[8]
   assert(scout?.hp>0&&scout.state==='search',ground+' missing scout')
   const pack=horde.crowd.filter(e=>e.live)
   assert(new Set(pack.map(e=>e.stride)).size>=40)
   for(const key of ['rhythm','hitch','drag','flail','space'])assert(new Set(pack.map(e=>e[key])).size>=40)
   hunt.kill(scout,'sun')
   assert(hunt.drops.every(d=>!d.root.visible))
   const clear=()=>{for(const e of horde.crowd)if(e.live)horde.drop(e,'hit')}
   clear();advance(4)
   assert(horde.alive>0,'Rush should replenish early losses')
   advance(5);clear()
   peak=0;advance(18)
   assert.equal(peak,0,'Missing recovery after the horde')
   advance(64)
   assert(alarms===1&&peak<=7,'Only small groups between floods')
   advance(40)
   assert(waves.waves===2&&alarms===2&&peak>=50,ground+' second flood '+peak)
   start()
   assert.equal(monsters.length,8);assert.equal(horde.alive,0);assert.equal(waves.waves,0)
   const runner=horde.spawn(hero.x,hero.z-6)
   runner.age=1
   const visible=()=>hunt.scene.children.some(m=>m.name==='Running thralls'&&m.visible&&m.count)
   hunt.cam.lookAt(hero.x,hero.y,hero.z-6)
   horde.tick(0,mission.state,null,hunt.cam)
   assert(visible())
   hunt.cam.lookAt(hero.x,hero.y,hero.z+6)
   horde.tick(0,mission.state,null,hunt.cam)
   assert(!visible()&&runner.live&&runner.head.y>runner.chest.y)
   horde.tick(0,mission.state,null,null)
   assert(visible())
  }
  hunt.stop();hunt.destroy()
 }
 console.log('Resupply, reserve limits, cooldown, scout isolation, repeated waves and clean restart passed')
}
}finally{unlinkSync('docs/test-module.mjs');unlinkSync('docs/test-main.mjs')}
