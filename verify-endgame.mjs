// Branch endgame — the capstone spike harness. No shipped file is touched by
// anything here: this proves the prototype arena passes the same structural
// gates every ground must pass (texture registration, baked light field,
// connectivity) and that the boss machine + prep gate behave as designed.
import assert from 'node:assert/strict'

// Remove only this harness's output. verify.mjs may be running alongside it.
const generated='docs/test-choir.mjs'
process.once('exit',()=>{if(existsSync(generated))unlinkSync(generated)})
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
const {choirBoss,prepCheck,prepFrom,refuse,scaling}=await import('./docs/endgame-boss.js')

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
 // Every opening in the hall's shell has to be a real gap: a portal whose
 // centre a full-height wall covers is a door painted onto stone, and the
 // connectivity proof below would simply route around it.
 for(const p of arena.portals){
  const blocked=[...arena.walls,...arena.cover].some(c=>!c.base&&
   Math.abs(p.x-c.x)<(c.w||c.radius||0)+.01&&Math.abs(p.z-c.z)<(c.d||c.radius||0)+.01)
  assert(!blocked,'portal at '+p.x+','+p.z+' is not an opening')
 }
 // No grave, spawn point or entry may sit inside a solid of its own hall:
 // a thrall birthed in furniture cannot path, and the connectivity proof
 // would simply route around the buried cell.
 const solids=[...arena.walls,...arena.cover].filter(c=>!c.base&&!c.floor)
 const openAt=(x,z)=>!solids.some(c=>Math.abs(x-c.x)<(c.radius||c.w)+.34&&Math.abs(z-c.z)<(c.radius||c.d)+.34)
 for(const [i,room] of arena.graves.entries())for(const s of room){
  assert(openAt(s.x,s.z),'a grave site sits inside a solid at '+s.x+','+s.z)
  assert.equal(arena.sector(s.x,s.z),i,'grave reported in wrong room')
 }
 for(const route of arena.patrols)for(const s of route)
  assert(openAt(s.x,s.z),'a patrol leads into furniture at '+s.x+','+s.z)
 for(const s of arena.spawns)assert(openAt(s[0],s[1]),'a spawn sits inside a solid')
 for(const [x,z] of arena.entries){
  assert(openAt(x,z),'an entry sits inside a solid')
  assert(arena.spawns.every(([a,b])=>Math.hypot(a-x,b-z)>2),'a guard spawns on the player')
 }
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
 // The gate reads the shipped save, so the proof reads the shipped save:
 // the same profile object the armory and the talent tree write, at the
 // totals the balance harness says a finished campaign owns.
 const {hunter,code}=await import('./docs/progression.js')
 const piece=(id,t)=>({id,t,key:100+code(id,t),stat:4,traits:{},source:'hunt'})
 const save=(deep)=>{
  const h=hunter({version:5,cash:deep?400:40,ranks:deep?[3,3,3]:[1,1,1],
   spec:deep?[0,0,0]:[-1,-1,-1],specRanks:deep?[3,3,0]:[0,0,0],
   wins:{vesper:[1,1,1],abbessberg:[1,1,1]}})
  for(const [id,t] of (deep?[[0,3],[1,2],[3,3],[9,2]]:[[0,1],[1,0],[3,1],[9,0]])){
   const p=piece(id,t);h.gear[p.key]=p;h.worn[id]=p.key}
  return h}
 const KIT={primary:0,secondary:1,tool:0,trap:1}
 const marked=save(true)
 marked.specRanks=[2,0,0]
 assert(!prepCheck(prepFrom(marked,KIT)).ok,'eleven points were enough')
 marked.marks[0]=1
 assert.equal(refuse(marked,KIT),'','the gate ignored the twelfth point spent on a mark')
 const deep=prepFrom(save(true),KIT)
 assert(prepCheck(deep).ok,'a campaign-complete save was turned away: '+JSON.stringify(prepCheck(deep).missing))
 assert.equal(deep.snare,1,'the gate missed the stake trap in the loadout')
 assert.equal(deep.spent,15,'the gate miscounted trained points: '+deep.spent)
 const green=prepCheck(prepFrom(save(false),{...KIT,trap:0}))
 assert(!green.ok&&green.missing.length>=5,'an unprepared hunter sailed through the gate')
 assert(green.missing.some(t=>/stake trap/.test(t)),'the gate never named the snare')
 assert(green.missing.some(t=>/Talents/.test(t)),'the gate never named the talent points')
 assert(!/Blessed|Warded/.test(green.missing.join()),'the gate named a tier the armory does not sell')
 const mine=prepCheck(prepFrom(save(true),{...KIT,trap:0}))
 assert(!mine.ok&&mine.missing.length===1,'the gate let the UV mine through: '+JSON.stringify(mine.missing))
 assert.equal(refuse(save(true),KIT),'','a prepared save was refused in the page words')
 assert(refuse(save(false),{...KIT,trap:0}).startsWith('The Ninth Choir turns you away — '),
  'the refusal lost its banner wording')
 // Same-class audit of every field the capstone brief and settlement read:
 // the stage row must speak for THIS hall, and the bonus rule must count
 // something the hunt can actually do.
 const {hunts,huntStage,bountyText}=await import('./docs/contracts.js')
 const arena=await import('./docs/endgame-arena.js')
 for(const [i,h] of hunts.entries()){
  const st=huntStage('choir',i)
  assert.equal(st.name,'The Ninth Choir','the choir brief keeps row '+i+'\'s name')
  assert(arena.inside(...st.exit),'the choir exit '+st.exit+' is outside the hall')
  assert(arena.inside(...st.boss),'the choir lord spawns outside the hall')
  assert.equal(st.bounty,'bossSlain','the choir bonus still counts rite work')
  assert.equal(st.goal,1)
  assert(/Silence the choir/.test(st.rule),'the choir rule line is another hunt\'s: '+st.rule)
  assert(/lord falls/.test(bountyText(st)),'the bounty line misnames the hunt: '+bountyText(st))
  for(const key of ['pay','drops','points','odds','hp','bossHp','hit','tempo'])
   assert.deepEqual(st[key],h[key],'the capstone invented its own economy at '+key)
 }
 {
  // And the payout path itself: a capstone escape with the lord dead but no
  // rite work credited must land the bounty, and the same stats on Vesper
  // must still be gated by hand stakes, untouched.
  const {settle}=await import('./docs/progression.js')
  const choir=save(true)
  const before=Object.fromEntries(Object.entries(choir.wins).map(([b,w])=>[b,[...w]]))
  const r=settle(choir,{primary:0,secondary:1,tool:0,trap:1},{kills:20,thralls:5,heads:2,rites:0,
   stake:0,sun:0,bossSlain:true,escaped:true,level:2,building:'choir',focus:0},()=>.42)
  assert(!!r.bounty,'the choir paid no bounty with the lord dead')
  assert.equal(r.points,3,'the capstone paid another row\'s points: '+r.points)
  assert.equal(choir.wins.choir[2],((before.choir||[0,0,0])[2]||0)+1,'the capstone win did not land on its own ground')
  for(const b of Object.keys(before))if(b!=='choir')assert.deepEqual(choir.wins[b],before[b],
   'a choir clear credited '+b)
  const deep=hunter({version:5,cash:400})
  assert(!settle(deep,{primary:0,secondary:1,tool:0,trap:1},{kills:20,thralls:5,heads:2,rites:0,
   stake:0,sun:0,bossSlain:true,escaped:true,level:2,building:'vesper',focus:0},()=>.42).bounty,
   'Vesper\'s bounty gate changed under the audit')
 }
 console.log('Prep gate proven against the shipped save: '+green.missing.length+' shortfalls named for a green kit, points and tiers and snare all read, banner wording exact')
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
 writeFileSync(generated,gameCode)
 let cb,now=performance.now()
 const raf=globalThis.requestAnimationFrame
 globalThis.requestAnimationFrame=f=>{cb=f;return 1};globalThis.cancelAnimationFrame=()=>{}
 const {createGame:ashore}=await import('./docs/test-choir.mjs')
 const {kit}=await import('./docs/gear.js')
 const {V}=await import('./docs/scene.js')
 const choirKit={...kit(0),bonuses:{},contract:{seed:5,level:2,building:'choir',required:[],lord:6}}
 const g=ashore({pref:{quality:0,sense:43,motion:true},sound(){},finish(){},onPause(){}})
 assert.equal(g.building(),'choir')
 assert(g.scene.userData.lightField,'the capstone shipped without a light field')
 let lampN=0;g.scene.traverse(o=>{if(o.isPointLight)lampN++})
 assert(lampN>=10,'the capstone left the lamp budget')
 g.start(entries[0],choirKit,[])
 const run=t=>{for(let i=0;i<Math.ceil(t*60)&&g.params().playing;i++){now+=1000/60;cb(now)}}
 const boss=g.monsters[7]
 assert(boss.ward,'the lord was vulnerable until the first tick')
 assert.equal(g.mission.state.level,2)
 assert.equal(g.mission.goal()[1],boss.g.position,'the waypoint lost the moving lord')
 const checkMarker=()=>{
  assert.match(document.querySelector('#wayDist').textContent,/^\d+ m$/)
  assert(Number.isFinite(parseFloat(document.querySelector('#waypoint').style.left)))
 }
 checkMarker()
 assert(Math.abs(boss.g.position.z+18)<1&&Math.abs(boss.g.position.x)<1,'the choir never took the dais')
 assert(boss.hp>3000,'the capstone lord did not scale to the hall: '+boss.hp)
 run(.1)
 assert(boss.ward,'the choir opened unwarded')
 const hp0=boss.hp;g.wound(boss,60)
 assert.equal(boss.hp,hp0,'the ward let a straight wound through')
 // The room before the phases rewrite it: the pier ring and every aisle
 // mouth stand, and the crowd's grid knows it.
 const shaft=[-10.1,-6],door=[-12,-17],mouth=[-19,14]
 assert(!g.open(...shaft,.32),'the nave pier did not block the hall')
 assert(g.open(...door,.32),'the chancel door stood shut before the screen fell: '+JSON.stringify(g.colliders.filter(c=>!c.base&&Math.abs(door[0]-c.x)<(c.w||c.radius||0)+.32&&Math.abs(door[1]-c.z)<(c.d||c.radius||0)+.32)))
 assert(g.open(...mouth,.32),'the aisle mouth stood shut before the screen fell')
 const sight=[new V(-9,1.4,-3),new V(-9,1.4,-9)]
 assert(!g.hunters.visible(sight[0],sight[1]),'a pier did not break the line of sight')
 g.invulnerable=true // the harness pins boss and swarm; the loop under test is the machine
 const phases=new Set([g.mission.state.phase]);const tips=new Set();let t=0
 // A pillar that falls has to fall ON something. Park a thrall and a wounded
 // elder under the west end of the middle row, bring the row down with the
 // phase II threshold, and read the room afterwards.
 const row=arena.cover.filter(c=>c.kind==='pier'&&c.z===-6)
 assert.equal(row.length,2,'the middle row does not hold one pier per side')
 const spy=row[0]
 const standing=g.horde.spawn(spy.x,spy.z)
 assert(standing&&standing.live,'no crowd slot to bury')
 const elder=g.monsters.find(e=>e.id===3)
 elder.g.position.set(spy.x+.4,0,spy.z+.4);elder.hp=100;elder.state='idle'
 // Survivable before: the row stands until its phase line, so four seconds
 // under a standing pier — with the hall ticking, waves falling and the lord
 // fighting — hurt nobody. Then the line falls, and the very same spot
 // stops being survivable. The lord is pinned every tick exactly as the
 // fight loop below does it: unpinned it wanders out of the stake's reach
 // and the hunt never closes, which is the lesson this control taught.
 boss.hp=Math.round(boss.maxHp*.71) // three percent above the phase II line
 for(let i=0;i<20;i++){
  boss.g.position.set(0,1.25,-14);boss.escaped=false;boss.hidden=false
  standing.g.position.set(spy.x,0,spy.z);standing.head.set(spy.x,1.53,spy.z)
  run(.2)}
 assert.equal(g.mission.state.phase,1,'the hall collapsed before its threshold')
 assert(standing.live&&elder.state!=='down',
  'standing under a pier was already lethal before it fell: live '+standing.live)
 boss.hp=Math.round(boss.maxHp*.68) // the phase II line, crossed on the next tick
 run(.2)
 assert(!standing.live,'a thrall standing under a falling pier walked away from it')
 assert(elder.state==='down'&&elder.hp===1,'the crush left the elder standing: state '+elder.state+' hp '+elder.hp)
 assert(g.stats().thralls>0,'a crush kill was credited to nothing')
 standing.fall=0 // free the slot for the blocks below

 while(boss.hp>0&&t<3000){
  boss.g.position.set(0,1.25,-14);boss.escaped=false;boss.hidden=false // pin: fixture, not flight
  run(.1);t+=.1
  phases.add(g.mission.state.phase)
  tips.add(String(document.querySelector('#tip').textContent))
  for(const thr of g.horde.crowd)if(thr.live)g.horde.drop(thr,'sun') // swarm kept out; stake
  if(boss.state==='down'){g.hero.set(0,1.65,-12.4);g.stake()} // then closes on the lord only
   else{g.hero.set(24,1.65,-16);if(!boss.ward){g.woundCount=(g.woundCount||0)+1;g.wound(boss,1200)}} // volley in the grieve window
 }
 assert(boss.hp<=0,'the choir never died: '+boss.hp+' simtime '+g.stats().time.toFixed(0)+' wounds '+(g.woundCount||0))
 assert([...phases].sort().join()==='1,2,3','phase walk wrong: '+[...phases])
 assert(g.mission.state.escape,'killing the choir never opened extraction')
 assert.equal(g.mission.state.progress,1)
 assert.deepEqual(g.mission.goal()[1].toArray(),[0,1.3,18])
 // The lord must stop attacking while the hunter still has to reach the door.
 for(let i=0;i<300;i++){
  g.mission.tick(.1)
  assert.equal(g.mission.state.chant,0,'the dead lord telegraphed a lunge')
 }
 assert(!g.horde.crowd.some(e=>e.live),'the dead lord summoned a wave')
 // A door, not a flag: the hall is silent and the hunt still runs until the
 // hunter stands at the narthex. The old atExit copied ritual's shape but
 // dropped its distance, so this is the assertion that keeps it honest.
 g.hero.set(24,1.65,-16);run(2)
 checkMarker()
 g.hero.set(2.1,1.65,18)
 assert(!g.mission.atExit(),'Nightmare used the wider Standard extraction radius')
 assert(!g.stats().escaped,'the capstone ended the hunt wherever it found you')
 // The roster walks with the lord: a surviving elder reaches the narthex and
 // takes a hold, and a held frame waits on input no machine run can give it.
 // The hall is silent only when the hall is empty, so clear it — the way the
 // shipping fight's own stake path does, entity by entity.
 for(const e of g.monsters)if(e.hp>0&&e.id!==7)g.kill(e,'sun')
 g.hero.set(0,1.65,18)
 assert(g.mission.atExit(),'the narthex reads closed while the hunter stands on it')
 run(.4)
 assert(g.stats().escaped,'the narthex doors never opened for the choir')
 assert(![...tips].some(x=>/west wall|cleanse it|cloister doors/.test(x)),
  'the choir HUD advised a Vesper rite site: '+JSON.stringify([...tips].filter(x=>/wall|cleanse|cloister/.test(x))))
 {const ms=g.mission.state
  for(const [k,ty] of [['required','object'],['phase','number'],['count','number'],
   ['chant','number'],['castProgress','number'],['progress','number'],
   ['awakened','boolean'],['escape','boolean'],['warning','string'],['exitName','string']])
   assert.equal(typeof ms[k],ty,'the capstone state field '+k+' is not the unit the panel reads')
  assert(ms.castProgress>=0&&ms.castProgress<=1,'castProgress left the panel range')
  assert(ms.progress>=0&&ms.progress<=1,'progress is not a fraction of the lord')
  assert.equal(ms.exitName,'Narthex doors','the escape tip lost the hall\'s own door')}
 // The phases rewrote the room for real, not in the pixels alone: the two
 // rows of piers are out of the collider list, their rubble stands in the
 // middle, the grid opened around it, sight passes over it, and phase III's
 // screen shut the chancel doors and both aisle mouths.
 const piers=g.colliders.filter(c=>c.kind==='pier')
 assert.equal(piers.length,4,'a fallen pier stayed in the world: '+piers.length+' left')
 assert.equal(g.colliders.filter(c=>c.kind==='rubble').length,4,'a fallen pier left no rubble')
 assert(g.open(...shaft,.32),'the fallen pier still blocked movement')
 assert.equal(g.walkable[g.idx(shaft[0],shaft[1])],1,'the swarm grid never learned the pier had fallen')
 assert(g.hunters.visible(sight[0],sight[1]),'line of sight still hits a pier that is on the floor')
 assert(!g.open(...door,.32),'the choir screen did not shut the chancel door')
 assert(!g.open(...mouth,.32),'the choir screen did not shut the aisle mouth')
 let sealN=0;g.scene.traverse(o=>{if(o.userData&&o.userData.seal!==undefined&&o.visible)sealN++})
 assert.equal(sealN,4,'a dropped screen was invisible')
 const rubbleMeshes=()=>{
  let n=0
  g.scene.traverseVisible(o=>{if(o.isMesh&&o.scale.equals(new V(1.7,1.05,1.7)))n++})
  return n
 }
 assert.equal(rubbleMeshes(),4)
 // And the next deployment stands the hall up again.
 g.start(entries[0],choirKit,[])
 assert.equal(g.mission.state.progress,0)
 assert.equal(g.mission.state.chant,0)
 assert.equal(g.mission.state.castProgress,0)
 assert.equal(g.colliders.filter(c=>c.kind==='pier').length,8,'a re-deployed hall kept its piers down')
 assert.equal(g.colliders.filter(c=>c.kind==='rubble').length,0,'rubble survived into the next hunt')
 assert(!g.colliders.some(c=>c.kind==='screen'),'the choir screen stayed dropped')
 assert(g.open(...door,.32)&&g.open(...mouth,.32),'the second hall was still sealed')
 // The slab has to blind the hall as well as block it. A thrall waits in the
 // west aisle with a hunter in the transept across the open mouth; it hunts
 // through the gap until the screen falls, and afterwards it cannot see far
 // enough to keep hunting at all.
 const eye=arena.seals.find(s=>s.z===14&&s.x<0)
 // Across sectors the swarm sees four metres. Start just inside that
 // range and leave enough space for the slab to fall between them.
 const watcher=g.horde.spawn(eye.x,11.8)
 assert(watcher&&watcher.live,'no crowd slot for the watcher')
 g.hero.set(eye.x,1.65,15.65)
 run(.05)
  assert(g.hunters.visible(watcher.chest,g.hero),'the aisle never saw the transept at all')
 const near=p=>Math.hypot(p.x-eye.x,p.z-15.65)
 const before=near(watcher.g.position)
 run(.81)
 const closed=before-near(watcher.g.position)
 assert(closed>0.7,'the watcher never hunted through an open mouth: '+closed.toFixed(2)+' m')
 boss.hp=Math.round(boss.maxHp*.34);run(.2) // phase III: the screen drops
 assert.equal(g.colliders.filter(c=>c.kind==='screen').length,4,'the screen did not drop')
 // A late snapshot can cross both thresholds at once.
 assert.equal(g.colliders.filter(c=>c.kind==='rubble').length,4,'a skipped frame spared a row of piers')
 assert.equal(rubbleMeshes(),4,'the previous deployment left extra rubble meshes')
 assert(!g.hunters.visible(watcher.chest,g.hero),
  'the choir screen sealed the path but not the sight')
 run(6) // the memory of the last sighting goes cold behind the slab
 const held=near(watcher.g.position);run(3)
 assert(near(watcher.g.position)>held-0.4,'a thrall behind a sealed mouth kept hunting through it: '
  +(held-near(watcher.g.position)).toFixed(2)+' m')
 assert(near(watcher.g.position)>2.2,'a thrall reached the hunter through a sealed mouth: '
  +near(watcher.g.position).toFixed(2)+' m')
 assert(closed>0.7,'the open-mouth control never closed before the drop either')
 for(const thr of g.horde.crowd)if(thr.live)g.horde.drop(thr,'sun')
 // At a corner much of a summon ring is outside the playable floor.
 g.start(entries[0],choirKit,[])
 g.hero.set(-27,1.65,-21)
 for(let i=0;i<201;i++)g.mission.tick(.1)
 const wave=g.horde.crowd.filter(e=>e.live)
 assert.equal(wave.length,3,'a blocked spawn cost the lord a runner')
 for(const e of wave){
  const {x,z}=e.g.position
  assert(g.open(x,z,.32),'summon appeared outside the floor or in cover')
 }
 g.destroy()
 globalThis.requestAnimationFrame=raf
 console.log('Capstone shipping path proven: registered ground, dais, ward-gated wounds, phase walk I-II-III, geometry rewritten for real and burying what stood under it, extraction only at the narthex, HUD units honest, no borrowed rite advisories, the screen sealing sight as well as path, hall restored on redeploy')
}

{
 // Two heads, through the actual modules: host authority, thin guest, and
 // both halls rewriting themselves off the one hp stream the wire carries.
 const {session}=await import('./docs/coop.js')
 const {huntDriver}=await import('./docs/coop-hunt.js')
 const src=readFileSync('verify.mjs','utf8')
 const from=src.indexOf("const code=readFileSync('docs/game.js','utf8')")+6
 const to=src.indexOf("writeFileSync('docs/test-module.mjs',code)")
 globalThis.code=undefined
 writeFileSync(generated,eval(src.slice(from,to).trim().replace(/;+$/,'')))
 let now=performance.now(),pumps=[]
 const raf=globalThis.requestAnimationFrame
 globalThis.requestAnimationFrame=f=>{pumps.push(f);return 1};globalThis.cancelAnimationFrame=()=>{}
 const {createGame:ashore}=await import('./docs/test-choir.mjs')
 const {kit}=await import('./docs/gear.js')
 const {useBuilding,entries}=await import('./docs/layout.js')
 assert(useBuilding('choir'),'the duo landed on the wrong ground')
 let cqueue=[];const cboxes={}
 const cw=n=>n.map(k=>{const ch={postMessage:m=>cqueue.push([k,m]),onmessage:null};cboxes[k]=ch;return ch})
 const cf=()=>{let guard=0;while(cqueue.length&&guard++<80)for(const[f,m]of cqueue.splice(0))for(const k of Object.keys(cboxes))
  if(k!==f&&cboxes[k].onmessage)cboxes[k].onmessage?.({data:{...m,from:m.from??f}})}
 const [chA,chB]=cw(['a','b'])
 const HA=huntDriver(),HB=huntDriver()
 const SA=session({seat:1,host:true,channel:chA,onInput:(s2,i)=>HA.input(s2,i),onStart:c=>HA.start(c)})
 const SB=session({seat:2,channel:chB,onSnapshot:w=>HB.onSnapshot(w),onStart:c=>HB.start(c)})
 HA.linkTo({active:()=>true,host:()=>true,session:()=>SA})
 HB.linkTo({active:()=>true,host:()=>false,session:()=>SB})
 SB.join();cf();SA.publish({ready:true});SB.publish({ready:true});cf()
 const cycle=(n=6)=>{for(let i=0;i<n;i++){const q=pumps.splice(0);now+=1000/60;for(const f of q)f(now)}
  cf();const q=pumps.splice(0);now+=1000/60;for(const f of q)f(now)}
 const contract={seed:9,level:2,building:'choir',required:[],lord:6}
 const ga=ashore({pref:{quality:0,sense:43,motion:true},sound(){},finish(){},onPause(){},hunt:HA.hook()})
 const gb=ashore({pref:{quality:0,sense:43,motion:true},sound(){},finish(){},onPause(){},hunt:HB.hook()})
 assert.equal(ga.building(),'choir');assert.equal(gb.building(),'choir')
 ga.start(entries[0],{...kit(0),bonuses:{},contract},[])
 gb.start(entries[0],{...kit(0),bonuses:{},contract},[])
 cycle(4);HA.announce(contract,{required:[]});cycle(30)
 const lord=ga.monsters[7],echo=gb.monsters[7]
 assert.equal(lord.maxHp,Math.round(3400*1.55),'two heads did not scale the lord: '+lord.maxHp)
 ga.invulnerable=true;gb.invulnerable=true
 // Stage one: hold the lord at full health for a minute and a half and let
 // the hall do the work — waves, grave fields, patrol routes — so the second
 // seat's claim on the swarm is measured, not assumed. Seat two stands in the
 // east aisle: an open bay with its own graves, twenty metres from the door
 // the other hunter came in through.
 const s2=HA.debug.host.s2
 s2.x=20;s2.z=10
 let t=0,nearAlly=false,allyPressure=false
 while(t<90){
  cycle(6);t+=.1
  for(const e of ga.horde.crowd)if(e.live&&Math.hypot(e.g.position.x-s2.x,e.g.position.z-s2.z)<9)nearAlly=true
  if(s2.hp<100)allyPressure=true
 }
 assert(nearAlly,'no grave, route or wave ever came within reach of the second seat')
 assert(allyPressure,'the horde never touched the second hunter: s2 hp '+s2.hp)
 // Stage two: the fight itself, on both tabs.
 const hostPhases=new Set(),guestPhases=new Set()
 while(lord.hp>0&&t<3090){
  lord.g.position.set(0,1.25,-14);lord.escaped=false;lord.hidden=false // pin: fixture, not flight
  cycle(6);t+=.1
  hostPhases.add(ga.mission.state.phase);guestPhases.add(gb.mission.state.phase)
  if(lord.state==='down'){
   for(const thr of ga.horde.crowd)if(thr.live)ga.horde.drop(thr,'sun') // cleared only here,
   ga.hero.set(0,1.65,-12.4);cycle(2);ga.stake();cycle(2) // so the stake sees one lord
  }else if(!lord.ward)ga.wound(lord,900) // volley in the grieve window
 } assert(lord.hp<=0,'the duo never silenced the choir: '+lord.hp)
 for(let i=0;i<12&&!gb.mission.state.escape;i++)cycle(5) // let the last wire land
 assert(ga.mission.state.escape,'extraction never opened for the host')
 assert(gb.mission.state.escape,'extraction never opened for the guest seat: guest lord '+echo.hp)
 assert.equal(echo.maxHp,lord.maxHp,'the guest never learned the scaled lord')
 assert(echo.hp<=1,'the guest tracked pixels, not numbers: '+echo.hp)
 assert([...hostPhases].sort().join()==='1,2,3','the host hall never walked its phases: '+[...hostPhases])
 assert([...guestPhases].sort().join()==='1,2,3','the guest hall never walked its phases: '+[...guestPhases])
 for(const tab of [ga,gb]){
  assert(!tab.colliders.some(c=>c.kind==='pier'&&Math.abs(c.z)===6),'a hall kept its middle piers standing')
  assert.equal(tab.colliders.filter(c=>c.kind==='screen').length,4,'the choir screen fell on one tab only')
 }
 // The set piece the ruling asked for: a partner down at the far end of the
 // sealed transept reads as a clock, in the notice lane and not the lord's
 // panel, and standing beside them turns the clock into a countdown.
 Object.assign(s2,{hp:100,down:false,rev:0,downFor:0}) // the set piece starts on its feet
 ga.hero.set(-4,1.65,19);s2.x=-24;s2.z=17 // stay clear of the extraction radius
 cycle(12)
 HA.debug.bound.hit(1e4)
 assert(s2.down,'seat two never went down')
 const lane=[],read=()=>lane.push(document.querySelector('#notice').textContent)
 for(let i=0;i<90;i++){read();cycle(2)}
 assert(lane.some(x=>/Partner down — \d+ s, reach them/.test(x)),'a downed partner never read as a clock: '+JSON.stringify(lane.slice(-3)))
 assert(!/Warded|III/.test(lane.filter(x=>/partner/i.test(x)).join()),'the clock rode the lord panel')
 const x0=s2.x,z0=s2.z
 // Sample the revival frame itself. The live horde can hit the partner
 // again as soon as the next frame begins.
 for(let i=0;i<180&&s2.down;i++){read();ga.hero.set(x0+1.2,1.65,z0);cycle(0)}
 assert(lane.some(x=>/Reviving partner — \d\.\d s/.test(x)),'the revive never counted down')
 assert(!s2.down&&s2.hp===60,'the host never raised its partner: '+s2.hp)
 ga.stop();gb.stop();ga.destroy();gb.destroy()
 globalThis.requestAnimationFrame=raf
 console.log('Duo capstone proven through the game modules: scaled lord, one hp stream, both halls rewritten in phase, partner clock in the notice lane, revive set piece ends on its feet')
}
