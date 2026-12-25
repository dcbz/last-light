// Branch endgame — the capstone spike harness. No shipped file is touched by
// anything here: this proves the prototype arena passes the same structural
// gates every ground must pass (texture registration, baked light field,
// connectivity) and that the boss machine + prep gate behave as designed.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import * as T from './docs/three.js'
// scene.js builds its glow texture and touch profile at import.
globalThis.matchMedia=()=>({matches:false})
const mkEl=()=>({width:0,height:0,hidden:true,textContent:'',innerHTML:'',value:'',style:{setProperty(k,v){this[k]=v}},
 classList:{add(){},remove(){},toggle(){},contains:()=>false},dataset:{},children:[],childElementCount:0,inert:false,scrollTop:0,disabled:false,checked:false,
 getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},drawImage(){},save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},putImageData(){},getImageData:()=>({data:new Uint8ClampedArray(256*256*4)})}),
 addEventListener(){},removeEventListener(){},setAttribute(k,v){this[k]=v},getAttribute(){return null},
 append(...k){if(k.length)this.children[this.children.length-1]=k[k.length-1]},appendChild(k){this.children.push(k)},
 appendChild(){},removeChild(){},remove(){},replaceChildren(...k){this.children=k},
 querySelector(){return mkEl()},querySelectorAll(){return []},closest(){return this},focus(){},blur(){},
 getBoundingClientRect(){return {left:0,top:0,width:1600,height:900}},scrollIntoView(){},animate(){return {finished:Promise.resolve()}},
 requestPointerLock(){return null},setPointerCapture(){},releasePointerCapture(){},hasPointerCapture:()=>false})
const els={}
globalThis.addEventListener=()=>{};globalThis.removeEventListener=()=>{};globalThis.innerWidth=1600;globalThis.innerHeight=900;globalThis.devicePixelRatio=1
globalThis.document={createElement:()=>mkEl(),createElementNS:()=>({addEventListener(){},setAttribute(){},style:{}}),
 querySelector:k=>els[k]??=mkEl(),getElementById:k=>els['#'+k]??=mkEl(),querySelectorAll:()=>[],
 addEventListener(){},removeEventListener(){},pointerLockElement:null,fonts:{load:()=>Promise.resolve([])},documentElement:mkEl()}
const arena=await import('./docs/endgame-arena.js')
const hall=await import('./docs/endgame-hall.js')
const {choirBoss,prepCheck,scaling}=await import('./docs/endgame-boss.js')

// auditGround — the item-7 shipping gate, applied to a prototype ground.
function auditGround(scene,name){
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
     misses.push(name+'.'+slot+' bound to a placeholder')
   }
  }
 })
 return {misses,files:[...files]}
}
{
 const scene=new T.Scene()
 const built=hall.choir(scene)
 const a=auditGround(scene,'choir')
 assert.equal(a.misses.length,0,'unregistered arena textures: '+a.misses.join(' | '))
 assert(a.files.length>=3,'the arena renders with fewer than three atlas textures: '+a.files.length)
 assert(scene.userData.lightField,'the arena shipped without a baked light field')
 assert(built.lamps.length===10,'the arena left the fixed lamp budget')
 const lit=new T.Vector3(0,1.65,4)
 const dark=built.animate(1.5,false,.016,lit,[])
 assert(dark>0&&dark<1&&Number.isFinite(built.firelight.warm)&&built.firelight.warm>0,
  'torchlight never reached the shaders')
 console.log('Endgame arena passes the ground gates: '+a.files.length+' registered files, baked field, ten lamps')
}
{
 // Connectivity: a 1-metre flood fill over the floor rectangles; wall boxes
 // block except across a portal opening. Every entry, the pier ring, the
 // chancel dais and both transept doors must be reachable from the nave.
 const cell=(x,z)=>arena.inside(x,z)&&!arena.walls.some(c=>c.h>1&&Math.abs(x-c.x)<c.w+.45&&Math.abs(z-c.z)<c.d+.45&&
  !arena.portals.some(p=>Math.abs(p.x-c.x)<.01&&Math.abs(p.z-c.z)<.01&&
   (p.across?Math.abs(x-p.x)<p.width/2&&Math.abs(z-p.z)<1.6:Math.abs(z-p.z)<p.width/2&&Math.abs(x-p.x)<1.6)))
 const [l0,t0,,b0]=arena.extent
 const W=Math.ceil(arena.extent[2]-arena.extent[0]),H=Math.ceil(arena.extent[3]-arena.extent[1])
 const start=[12,20],seen=new Set([start.join()]),q=[start]
 while(q.length){
  const [x,z]=q.pop()
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const n=[x+dx,z+dz],k=n.join()
   if(!seen.has(k)&&cell(arena.extent[0]+n[0],arena.extent[1]+n[1]))seen.add(k),q.push(n)
  }
 }
 const targets=[...arena.entries,[0,-16],[6,-8],[-6,8],[24,-4],[-24,10],[0,16]]
 for(const [x,z] of targets)
  assert(seen.has(Math.round(x-l0)+','+Math.round(z-t0)),'unreachable point in the choir hall: '+x+','+z)
 assert(seen.size>1200,'the flood barely moved: '+seen.size+' cells')
 console.log('Endgame arena connectivity proven: all doors, the chancel and the pier ring flood from the nave ('+seen.size+' cells)')
}
{
 // Boss machine: run the fight out under a scripted hunter, solo and duo.
 function run(seats){
  const b=choirBoss({seats,seed:11})
  let t=0,phaseLog=[],summons=0,collapses=0,grieves=0,headEvery=0,fire=0,poke=0
  const dps=seats>1?1.85:1
  const dt=1/10
  while(!b.state.dead&&t<4000){
   headEvery++
   const ev=b.update(dt)
   for(const x of ev){
    if(x.e==='phase')phaseLog.push(x.to)
    if(x.e==='summon')summons+=x.n
    if(x.e==='collapse')collapses++
    if(x.e==='grieve')grieves++
   }
   // hunter doctrine: half-second shots, one stake into each grieve window
   if((fire-=dt)<=0&&!b.state.ward){fire=.5
    b.hit({dmg:11*dps,head:headEvery++%4===0})}
   if(!b.state.ward&&b.state.grieve>4&&(poke-=dt)<=0){poke=19;b.hit({dmg:10,stake:true})}
   t+=dt
   if(t>3600)break
  }
  return {t,phaseLog,summons,collapses,grieves,dead:b.state.dead,seats}
 }
 const solo=run(1),duo=run(2)
 assert(solo.dead&&duo.dead,'the boss machine never died: solo '+solo.t+'s duo '+duo.t+'s')
 assert.deepEqual(solo.phaseLog,[2,3],'phase order wrong: '+solo.phaseLog)
 assert.equal(solo.collapses,2,'the arena must collapse twice (one per late phase)')
 assert(solo.summons>20&&solo.t>120&&solo.t<2400,'solo pacing off-band: '+solo.t+'s '+solo.summons+' summons')
 assert(duo.t>=solo.t*.55&&duo.t<=solo.t*1.35,'duo pacing must absorb the hp scale, not double it: '+solo.t+' vs '+duo.t)
 assert.deepEqual(duo.phaseLog,[2,3])
 const s=scaling(1),d=scaling(2)
 assert(d.hp>s.hp&&d.hp<s.hp*2&&d.cadence===1,'scaling rule broken: solo and team share every telegraph')
 console.log('Boss machine proven: '+solo.t.toFixed(0)+'s solo vs '+duo.t.toFixed(0)+'s duo, phases 2-3 in order, '+solo.collapses+' collapses, timers identical per seat count')
}
{
 const weak=prepCheck({spent:4,armor:1,weapon:2,secondary:1,stakes:2,cash:40})
 assert(!weak.ok&&weak.missing.length>=5,'an unprepared hunter sailed through the gate')
 const ready=prepCheck({spent:15,armor:3,weapon:4,secondary:3,stakes:8,cash:300})
 assert(ready.ok,'a fully prepared hunter was turned away: '+JSON.stringify(ready.missing))
 console.log('Prep gate proven: '+weak.missing.length+' shortfalls named for a green kit, clean pass for a deep one')
}
{
 // Shipping path: the capstone as a real registered ground. The debug game
 // module is rebuilt from verify.mjs's own builder expression so the two can
 // never drift, then the hunt is driven frame by frame through game.js.
 globalThis.localStorage={_s:{},getItem(k){return this._s[k]??null},setItem(k,v){this._s[k]=v},removeItem(k){delete this._s[k]}}
 globalThis.makeRenderer=()=>({domElement:{addEventListener(){},removeEventListener(){},setPointerCapture(){},releasePointerCapture(){},hasPointerCapture:()=>false,style:{}},shadowMap:{},setRenderTarget(){},getPixelRatio(){return 1},setPixelRatio(){},setSize(){},clear(){},clearDepth(){},dispose(){},forceContextLoss(){},render(sc){sc.updateMatrixWorld()}})
 const {useBuilding,currentMap,entries}=await import('./docs/layout.js')
 assert(useBuilding('choir'),'the capstone never registered')
 assert(currentMap()==='choir')
 {const c=(await import('./docs/contracts.js')).rollContract(null,()=>.5,'choir')
  assert.deepEqual(c.required,[],'the capstone draw carries rites')
  assert.equal(c.lord,6,'the capstone pinned the wrong lord')}
 const src=readFileSync('verify.mjs','utf8')
 const from=src.indexOf("const code=readFileSync('docs/game.js','utf8')")+6
 const to=src.indexOf("writeFileSync('docs/test-module.mjs',code)")
 assert(from>6&&to>from,'the test-module builder vanished from verify.mjs')
 globalThis.code=undefined
 const gameCode=eval(src.slice(from,to).trim().replace(/;+$/,''))
 writeFileSync('docs/test-choir.mjs',gameCode)
 let cb,now=performance.now()
 const raf=globalThis.requestAnimationFrame
 globalThis.requestAnimationFrame=f=>{cb=f;return 1};globalThis.cancelAnimationFrame=()=>{}
 const {createGame:ashore}=await import('./docs/test-choir.mjs')
 const {kit}=await import('./docs/gear.js')
 const g=ashore({pref:{quality:0,sense:43,motion:true},sound(){},finish(){},onPause(){}})
 assert.equal(g.building(),'choir')
 assert(g.scene.userData.lightField,'the capstone shipped without a light field')
 let lampN=0;g.scene.traverse(o=>{if(o.isPointLight)lampN++})
 assert(lampN>=10,'the capstone left the lamp budget')
 g.start(entries[0],{...kit(0),bonuses:{},contract:{seed:5,level:2,building:'choir',required:[],lord:6}},[])
 const run=t=>{for(let i=0;i<Math.ceil(t*60)&&g.params().playing;i++){now+=1000/60;cb(now)}}
 const boss=g.monsters[7]
 assert(Math.abs(boss.g.position.z+18)<1&&Math.abs(boss.g.position.x)<1,'the choir never took the dais')
 assert(boss.hp>3000,'the capstone lord did not scale to the hall: '+boss.hp)
 run(.1)
 assert(boss.ward,'the choir opened unwarded')
 const hp0=boss.hp;g.wound(boss,60)
 assert.equal(boss.hp,hp0,'the ward let a straight wound through')
 g.invulnerable=true // the harness pins boss and swarm; the loop under test is the machine
 const phases=new Set([g.mission.state.phase]);let t=0
 while(boss.hp>0&&t<3000){
  boss.g.position.set(0,1.25,-14);boss.escaped=false;boss.hidden=false // pin: fixture, not flight
  run(.1);t+=.1
  phases.add(g.mission.state.phase)
  for(const thr of g.horde.crowd)if(thr.live)g.horde.drop(thr,'sun') // swarm kept out; stake
  if(boss.state==='down'){g.hero.set(0,1.65,-12.4);g.stake()} // then closes on the lord only
   else{g.hero.set(24,1.65,-16);if(!boss.ward){g.woundCount=(g.woundCount||0)+1;g.wound(boss,1200)}} // volley in the grieve window
 
 }
 assert(boss.hp<=0,'the choir never died: '+boss.hp+' simtime '+g.stats().time.toFixed(0)+' wounds '+(g.woundCount||0))
 assert([...phases].sort().join()==='1,2,3','phase walk wrong: '+[...phases])
 assert(g.mission.state.escape,'killing the choir never opened extraction')
 g.destroy()
 unlinkSync('docs/test-choir.mjs')
 globalThis.requestAnimationFrame=raf
 console.log('Capstone shipping path proven: registered ground, dais, ward-gated wounds, phase walk I-II-III, extraction open')
}
