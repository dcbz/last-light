import assert from 'node:assert/strict'
import {pockets,pocket,trackedInput,transferCount} from './docs/xr-input.js'

// Input protocol tests are independent of the graphics stack.
const pad=()=>({mapping:'xr-standard',axes:[0,0,0,0],buttons:Array.from({length:6},()=>({pressed:false}))})
const l=pad(),r=pad(),read=trackedInput()
for(const [id,x,y,z] of pockets)assert.equal(pocket({x,y,z},id==='swap'),id)
assert.equal(pocket({x:0,y:.1,z:-.2}),null)
assert.equal(transferCount(0,4,200,30),26)
assert.equal(transferCount(1,0,1,3),1)
assert.equal(transferCount(2,0,6,6),1)
assert.equal(transferCount(2,6,10,6),0)
assert.equal(transferCount(0,0,0,30),0)
r.axes[2]=1
assert.equal(read.sample(l,r).turn,-Math.PI/6)
assert.equal(read.sample(l,r).turn,0)
r.axes[2]=0;read.sample(l,r)
r.axes[2]=-1;assert.equal(read.sample(l,r).turn,Math.PI/6)
r.axes[2]=0;read.reset()
l.buttons[1].pressed=true
assert(!read.sample(l,r,'ammo',null,.05,true).load)
assert(!read.sample(l,r,'ammo',null,.31,true).load)
assert(read.sample(l,r,null,null,.12,true).load)
assert(!read.sample(l,r,null,null,.12,true).load)
assert(!read.sample(null,null,null,null,.12,true).held)
l.buttons[1].pressed=false
// Smooth turning streams the stick at degrees per second.
read.reset();read.setup({turn:1,speed:120})
r.axes[2]=1
assert(Math.abs(read.sample(l,r,null,null,.1,false,0.1).turn+120*Math.PI/180*.1)<1e-9)
assert(Math.abs(read.sample(l,r,null,null,.1,false,0.05).turn+120*Math.PI/180*.05)<1e-9)
assert.equal(read.sample(l,r,null,null,.1,false,.1).turn,-120*Math.PI/180*.1)
r.axes[2]=0;assert.equal(read.sample(l,r,null,null,.1,false,.1).turn,0)
// Motion stake: a forward push only fires after a backswing with the stake in hand.
read.reset();l.buttons[1].pressed=true
assert.equal(read.sample(l,r,'stake',null,.3,true).held,'stake')
assert(!read.sample(l,r,null,null,.3,true,1/90,-2).stab)
assert(read.sample(l,r,null,null,.3,true,1/90,3).stab)
assert(!read.sample(l,r,null,null,.3,true,1/90,3).stab)
read.reset();l.buttons[1].pressed=true
assert(!read.sample(l,r,'stake',null,.3,true,1/90,3).stab)
l.buttons[1].pressed=false
assert(!read.sample(l,r,null,null,.3,true,1/90,-2).stab)
console.log('Holster selection, snap turn, smooth turn, stake thrust, magazine, bolt and shell transfer passed')

// Real game, rig, controller poses and frame loop. No XR device or GPU required.
const ui={},calls=[],labels=[]
class Element{
 style={setProperty(){}}
 firstElementChild={style:{}}
 classList={add(){},remove(){},toggle(){}}
 append(){} addEventListener(){} removeEventListener(){}
 getBoundingClientRect(){return {width:1280,height:720}}
 setAttribute(k,v){this[k]=v}
 getContext(){return {createRadialGradient:()=>({addColorStop(){}}),fillText:s=>labels.push(s),fillRect(){},clearRect(){}}}
}
let flatFrames=0,paused=0
Object.assign(globalThis,{
 innerWidth:1280,innerHeight:720,devicePixelRatio:1,addEventListener(){},matchMedia:()=>({matches:false}),
 cancelAnimationFrame(){},requestAnimationFrame(){return ++flatFrames},
 document:{createElement:()=>new Element,createElementNS:()=>new Element,addEventListener(){},querySelector:s=>ui[s]??=new Element}
})
const {createGame}=await import('./docs/game.js')
const {Vector3,Quaternion}=await import('./docs/three.js')
const pose=(x,y,z)=>({transform:{position:new Vector3(x,y,z),orientation:new Quaternion()}})
const eye=pose(0,1.4,0),left=pose(-.14,1.17,-.46),right=pose(.19,1.25,-.37)
const source=(handedness,gamepad,space)=>({handedness,gamepad,targetRayMode:'tracked-pointer',gripSpace:space,targetRaySpace:space})
class Session extends EventTarget{
 visibilityState='visible'
 inputSources=[source('left',l,left),source('right',r,right)]
 async end(){this.dispatchEvent(new Event('end'))}
}
const frame={getViewerPose:()=>eye,getPose:x=>x}
let callback,head,draws=0,now=performance.now()
const xr={
 enabled:false,isPresenting:false,
 setReferenceSpaceType(t){assert.equal(t,'local')},
 setFramebufferScaleFactor(n){assert(n<=1)},
 async setSession(session){
  this.session=session;this.isPresenting=true
  session.addEventListener('end',()=>{this.isPresenting=false;this.session=null})
 },
 getSession(){return this.session},getReferenceSpace(){return {}},
 setAnimationLoop(fn){callback=fn}
}
const renderer={
 xr,domElement:new Element,shadowMap:{autoUpdate:true},toneMapping:0,
 setRenderTarget(){},getPixelRatio(){return 1},setSize(){},setPixelRatio(){},clear(){},
 render(scene,cam){
  scene.updateMatrixWorld()
  if(xr.isPresenting){
   draws++;viewYaw=cam.parent.rotation.y
   head=cam.parent.localToWorld(eye.transform.position.clone())
  }
 }
}
const display={renderer,lens:{resize(){},render(){assert.fail('Monoscopic film in headset')}}}
let viewYaw
const pref={quality:1,motion:true,sense:43,vrTurn:0,vrSpeed:130}
const game=createGame({display,pref,sound:id=>calls.push(id),onPause:()=>paused++})
const launch=async session=>game.start([0,13],{
 primary:0,secondary:2,tool:1,trap:0,xrSession:session,
 contract:{lord:0,required:['bell','vault','font'],level:0,seed:102}
},[])
const session=new Session()
await launch(session)
const step=(n=1,ms=1000/90)=>{for(let i=0;i<n;i++)callback(now+=ms,frame)}
step()
assert.equal(flatFrames,0);assert.equal(draws,1);assert(xr.enabled)
assert(head.distanceTo(new Vector3(0,1.65,13))<.001)
assert(labels.some(s=>s.includes('Water 4')))
eye.transform.position.x=.09;eye.transform.position.y=1.24;step()
assert(Math.abs(head.y-1.49)<.001&&Math.abs(head.x-.09)<.001)
eye.transform.position.set(0,1.4,0)
l.axes[3]=-1;step(8);l.axes[3]=0
assert(head.z<12.8)
const before=head.clone()
r.axes[2]=1;step(3);r.axes[2]=0;step()
assert(head.distanceTo(before)<.001)
assert.match(ui['#compass'].textContent,/30°|29°/)
const reset=()=>{for(const p of [l,r])for(const b of p.buttons)b.pressed=false;step()}
r.buttons[0].pressed=true;step();reset()
assert.equal(ui['#rounds'].textContent,'29')
assert(calls.includes('shot'))
const draw=(id,side=left)=>{
 const [,x,y,z]=pockets.find(p=>p[0]===id)
 side.transform.position.set(x,y+1.4,z)
 ;(side===left?l:r).buttons[1].pressed=true
 step()
}
draw('ammo')
left.transform.position.copy(right.transform.position).add(new Vector3(-.02,0,-.17));step()
assert.equal(ui['#rounds'].textContent,'30')
assert.equal(ui['#reserve'].textContent,'/ 149')
reset();draw('water')
left.transform.position.set(-.19,1.21,-.38);l.buttons[0].pressed=true;step(3)
assert.match(ui['#traps'].textContent,/HOLY WATER × 3/)
reset();draw('gadget')
l.buttons[0].pressed=true;step();assert(labels.some(s=>s.includes('Gear 2')))
reset();draw('swap',right);step(5)
assert.match(ui['#gun'].textContent,/SHOTGUN/)
reset()
// Motion stake: draw the stake, then backswing and push the left hand.
// A stab with nothing in reach prints the face-an-enemy notice, which
// also proves the draw and the held==='stake' gate worked.
draw('stake');step(2)
left.transform.position.z+=.06;step()
left.transform.position.z-=.13;step()
assert.match(ui['#notice'].textContent,/Face an enemy within 2 m/)
ui['#notice'].textContent=''
pref.vrStab=false
left.transform.position.z+=.06;step()
left.transform.position.z-=.13;step()
assert.equal(ui['#notice'].textContent,'')
pref.vrStab=true
left.transform.position.z+=.06;step()
left.transform.position.z-=.13;step()
assert.match(ui['#notice'].textContent,/Face an enemy within 2 m/)
reset()
session.visibilityState='hidden'
const pausedDraws=draws;step(3)
assert.equal(draws,pausedDraws)
session.visibilityState='visible';step()
await session.end()
assert.equal(paused,1);assert.equal(callback,null);assert.equal(xr.enabled,false)
assert.equal(renderer.toneMapping,0);assert(renderer.shadowMap.autoUpdate)
game.resume();assert.equal(flatFrames,1);game.stop()
const second=new Session()
await launch(second);step()
assert(labels.at(-1).includes('Ring the bell'))
second.inputSources.pop()
step(8)
assert(labels.at(-1).includes('Connect both'))
second.inputSources.push(source('right',r,right))
step(64,50);assert(labels.some(s=>s.includes('02 / 03    Defend the tomb')))
step(64,50);assert(labels.some(s=>s.includes('03 / 03    Cleanse the font')))
step(64,50);assert(!labels.at(-1).includes('/ 03'))
assert.equal(ui['#notice'].textContent,'')
r.buttons[5].pressed=true;step()
assert.equal(paused,2);assert.equal(callback,null);assert(!xr.isPresenting)
console.log('Tracked viewpoint, joystick, weapon, manual reload, flask, gadget, swap, motion stake, session exit, resume and restart passed')

// Exercise the listener's actual pose, not just the input calculation.
// One second at full tilt should produce the same turn on every device.
r.buttons[5].pressed=false;pref.vrTurn=1
const checkYaw=degrees=>assert(Math.abs(-viewYaw*180/Math.PI-degrees)<.0001,'Expected '+degrees+'°, got '+(-viewYaw*180/Math.PI))
for(const [hz,speed] of [[60,90],[72,130],[90,180],[120,130],[144,90]]){
 pref.vrSpeed=speed
 const session=new Session()
 await launch(session);step()
 const pivot=head.clone()
 r.axes[2]=1;step(hz,1000/hz);checkYaw(speed)
 r.axes[2]=.18;step();checkYaw(speed)
 r.axes[2]=-.595;step(hz,1000/hz);checkYaw(speed/2)
 r.axes[2]=0;step();checkYaw(speed/2)
 assert(head.distanceTo(pivot)<.001)
 await session.end()
}
pref.vrSpeed=130
const resumed=new Session()
await launch(resumed);step()
r.axes[2]=1
const missing=resumed.inputSources.shift()
step(45);checkYaw(0)
resumed.inputSources.unshift(missing);step();checkYaw(0)
r.axes[2]=0;step()
r.axes[2]=1;step(9);checkYaw(13)
resumed.visibilityState='hidden';step(2,1000)
resumed.visibilityState='visible';step(1,900);checkYaw(13)
r.axes[2]=0;step()
r.axes[2]=-1;step(9);checkYaw(0)
await resumed.end()
console.log('Smooth turning at 60–144 Hz, head pivot, dead zone and tracking recovery passed')
