import {readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import assert from 'node:assert/strict'
const elements={},events={}
class MockElement {
 style={};getContext(){return {createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}}
 append(){} addEventListener(){} removeEventListener(){}
}
globalThis.document={createElement:()=>new MockElement,createElementNS:()=>new MockElement,querySelector:s=>elements[s]??=new MockElement,addEventListener(){},pointerLockElement:null}
globalThis.matchMedia=()=>({matches:false})
globalThis.innerWidth=1600;globalThis.innerHeight=900;globalThis.devicePixelRatio=1
globalThis.addEventListener=(k,f)=>events[k]=f
globalThis.cancelAnimationFrame=()=>{}
let cb,now=performance.now()
globalThis.requestAnimationFrame=f=>{cb=f;return 1}
const code=readFileSync('docs/game.js','utf8')
 .replace("new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})","{domElement:{},shadowMap:{},setPixelRatio(){},setSize(){},clear(){},clearDepth(){},render(scene){scene.updateMatrixWorld()}}")
 .replace('return {start,pause,resume,stop,resize}', 'return {start,pause,resume,stop,resize,scene,rig,monsters,hero,shutters,fire,cam,change,traps,breaches,deploy,keys,kill,stats:()=>stats,params:()=>({ammo,reserve,hp,trapCount,playing}),aim(x,y,z){cam.lookAt(x,y,z);yaw=cam.rotation.y;pitch=cam.rotation.x},aimHit}')
writeFileSync('docs/test-module.mjs',code)
try{
const {createGame}=await import('./docs/test-module.mjs')
let result,pauses=0
let g=createGame({pref:{quality:1,motion:true,sense:43},sound(){},finish:r=>result=r,onPause(){pauses++}})
function run(t){for(let i=0;i<Math.ceil(t*60)&&g.params().playing;i++)cb(now+=1000/60)}
let stats={meshCount:0,triangles:0}
for(let scene of [g.scene,g.rig])scene.traverse(o=>{if(!o.isMesh)return;stats.meshCount++;stats.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite))})
console.log('Geometry',stats)
g.start([0,13],0,[]);run(.12);assert.equal(g.shutters.length,63);assert.equal(g.monsters.length,8);g.fire();run(.22);assert.equal(g.stats().kills,1);assert.equal(g.params().ammo[0],29)
g.pause();assert(!g.params().playing);assert.equal(pauses,1);g.resume();run(.1)
g.change(1);run(.42);g.aim(0,1.15,-10.5);g.fire();run(1.5);assert.equal(g.params().ammo[1],1);assert.equal(g.params().reserve[1],16);console.log('Rifle, swap, bolt, reload, pause',g.stats())
g.start([-8,8],0,[]);run(.1);g.aim(-9.95,1.95,5);assert(g.aimHit().part);g.fire();run(.3);assert.equal(g.breaches.length,1)
g.monsters[2].g.position.set(-5,0,5);run(.6);assert.equal(g.stats().sun,1);console.log('Sunlight',g.stats())
g.aim(-9.9,2.05,7.5);assert(g.aimHit().part.stone);g.fire();run(.3);assert.equal(g.breaches.length,2);console.log('Stone breach',g.stats())
g.start([0,13],0,[[0,5],[7,-10]]);assert.equal(g.params().trapCount,1);g.deploy();assert.equal(g.params().trapCount,0);g.monsters[0].g.position.set(0,0,5);run(.3);assert(g.stats().trap>=1);console.log('Trap',g.stats())
for(let ent of [[0,13],[-8,8],[8,8]]){g.start(ent,0,[]);result=null;run(75);console.log('Enemy pursuit from',ent,'ended at',result?.time,'health',g.params().hp);assert(result);assert.equal(g.params().hp,0)}
g.start([0,13],1,[]);result=null
for(let attempt=0;attempt<360&&!result;attempt++){
 let live=g.monsters.filter(e=>e.hp>0).sort((a,b)=>a.g.position.distanceTo(g.hero)-b.g.position.distanceTo(g.hero))
 for(let e of live){let p=e.g.position;g.aim(p.x,1.36,p.z);if(g.aimHit().target===e){g.fire();break}}
 run(.15)
}
assert.equal(result?.kills,8);console.log('Crossbow-only victory',result)
}finally{unlinkSync('docs/test-module.mjs')}
