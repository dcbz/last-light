import assert from 'node:assert/strict'
import {Scene} from './docs/three.js'
import {session,seatRoll,MAX_SEATS} from './docs/coop.js'
// scene.js builds its glow texture at import; the boundary borrows it.
// Item 1's block runs the real ritual modules, so the stub also covers the
// texture loader (createElementNS image elements that never fire load).
const el=()=>({width:0,height:0,style:{},appendChild(){},setAttribute(){},
 addEventListener(){},removeEventListener(){},dispatchEvent:()=>true,
 getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},putImageData(){},
  getImageData:()=>({data:new Uint8ClampedArray(64)})})})
globalThis.matchMedia=()=>({matches:false})
globalThis.document={createElement:el,createElementNS:el}
let sharedEnv=null // the item-1 fake hunt environment, reused by the item-3 mirror block

// The co-op proof of concept: authoritative worlds on a shared bus. The first
// section is the two-context spike; the second adds the roster rules the owner
// ruled for milestone 3 increment 1 — two hunters, host-only deploy, per-seat
// loot rolls, third tab turned away, silent seat dropped.
const queue=[]
let boxes
function wire(names){
 boxes=Object.fromEntries(names.map(n=>[n,{ch:null,pending:[]}]))
 for(const n of names)boxes[n].ch={
  postMessage:m=>queue.push([n,m]), // addressed to the sender, fanned out on flush
  onmessage:null
 }
 return names.map(n=>boxes[n].ch)
}
function flush(){ // drain reply waves too: an admit is a second hop
 while(queue.length)for(const[from,m]of queue.splice(0))for(const n of Object.keys(boxes))
  if(n!==from&&boxes[n].ch.onmessage)boxes[n].ch.onmessage?.({data:{...m,from:m.from??from}})
}
{
 const [chH,chG]=wire(['h','g'])
 const world={heroes:{1:{x:0},2:{x:0}}}
 const host=session({seat:1,host:true,channel:chH,onInput:(s,i)=>{world.heroes[s].x+=i.dx}})
 let mirrored=null
 const guest=session({seat:2,channel:chG,onSnapshot:(w)=>{mirrored=structuredClone(w)}})
 // An uninvited seat's input moves nothing.
 guest.input({dx:9})
 flush()
 assert.deepEqual(world.heroes,{1:{x:0},2:{x:0}},'input before joining was executed')
 guest.join()
 flush()
 assert(host.up(2),'the host never admitted the guest')
 // Guest input reaches the world only through host authority.
 guest.input({dx:2})
 flush()
 assert.equal(world.heroes[2].x,2,'guest input never reached the authority')
 // Snapshots converge the guest's mirror to the authoritative state.
 host.broadcast(world,1)
 flush()
 assert.deepEqual(mirrored,world,'guest did not converge to the snapshot')
 // A guest claiming world authority is refused outright.
 chG.onmessage?.({data:{from:2,type:'write',world:{1:{x:999},2:{x:999}}}})
 assert.equal(world.heroes[1].x,0,'guest write leaked into the authoritative world')
 // The host's own seat applies input locally, no transport round trip.
 host.input({dx:1})
 assert.equal(world.heroes[1].x,1,'host input failed')
 // A seat silent past the timeout is dropped and its inputs stop landing.
 host.tick(10)
 assert(!host.up(2),'silent seat stayed up')
 guest.input({dx:5})
 flush()
 assert.equal(world.heroes[2].x,2,'input from a dropped seat was still applied')
 console.log('Co-op spike proven: single authority, converging snapshots, guest writes refused, silent seats dropped')
}
{
 // Two-seat roster rules.
 assert.equal(MAX_SEATS,2,'the owner ruled hunts at two hunters')
 assert.equal(seatRoll(9,1),9001)
 assert.equal(seatRoll(9,2),9002)
 assert.notEqual(seatRoll(9,1),seatRoll(9,2),'seats must roll independent loot')
 assert.equal(seatRoll(9,2),seatRoll(9,2),'a seat roll must be reproducible')
 const [chH,chG,chX]=wire(['h','g','x'])
 let hostStarts=0,guestStarts=null,applied=0
 const host=session({seat:1,host:true,channel:chH,onInput:(s,i)=>applied+=i.dx??0,
  onStart:()=>hostStarts++})
 const guest=session({seat:2,channel:chG,onStart:(c)=>{guestStarts=c}})
 let rejected=false
 const third=session({seat:3,channel:chX,onReject:()=>rejected=true})
 guest.join();flush()
 third.join();flush()
 assert(host.up(2),'the second hunter never joined')
 assert(rejected,'a third tab was not turned away')
 assert(!host.known.has(3),'the host admitted an over-cap seat')
 // Deploy is host-only: a guest asking for it changes nothing.
 assert.equal(guest.deploy({seed:9}),false,'deploy must be false off the host')
 assert.equal(hostStarts+ (guestStarts?1:0),0,'a guest deploy started a hunt')
 // The host cannot deploy an unready table.
 assert.equal(host.deploy({seed:9},0),false,'deploy went ahead with an unready seat')
 host.publish({ready:true});guest.publish({ready:true});flush()
 // Inputs reach the authority only for admitted, live seats.
 guest.input({dx:1},0);flush()
 assert.equal(applied,1,'a joined seat\'s input never reached the host')
 third.input({dx:4},0);flush()
 assert.equal(applied,1,'an unadmitted seat moved the world')
 // Host deploy carries the contract to both seats.
 assert.equal(host.deploy({seed:9},1),true,'the host could not deploy a full ready table')
 flush()
 assert.equal(hostStarts,1,'the host did not run its own start')
 assert.deepEqual(guestStarts,{seed:9},'the guest never received the hunt')
 // Presence: the guest beating keeps its seat; silence drops it.
 host.tick(2);guest.beat(2);flush()
 assert(host.up(2),'a beating seat was dropped')
 host.tick(3)
 assert(host.up(2),'a beating seat was dropped')
 host.tick(6)
 assert(!host.up(2),'a silent seat stayed up')
 assert.equal(host.deploy({seed:9},6),false,'deploy went ahead with a silent seat')
 // The dropped seat's inputs stop landing at the authority.
 guest.input({dx:5},6);flush()
 assert.equal(applied,1,'input from a dropped seat was still applied')
 // Snapshot codec budget (design note open question 1): the JSON envelope
 // for a full hunt — both hunters, the lord, 64 thralls, effects — must ride
 // BroadcastChannel at 20 Hz well under one kilobyte per frame per actor.
 {
  const world={t:0,hunt:{seed:9,level:1},heroes:[{p:[1,2,3],y:0.4},{p:[4,5,6],y:1.2}],
   lord:{p:[7,8,9],hp:0.61,state:2},
   thralls:Array.from({length:64},(_,i)=>({p:[i+0.5,i+1.5,i+2.5],hp:(i%10)/10,st:i%6})),
   actors:Array.from({length:16},(_,i)=>({p:[i,i,i],k:i%3})),
   events:[{s:'bell',p:[1,2,3]}]}
  const bytes=JSON.stringify(world).length
  console.log('snapshot envelope: '+bytes+' bytes · '+(bytes*8*20/1000).toFixed(0)+' kbit/s at 20 Hz')
  assert(bytes<4096,'the JSON codec must stay inside the 4 KB frame budget: '+bytes)
 }
 console.log('Co-op increment 1 proven: two-seat roster, host-only deploy, seed×1000+seat loot, third tab turned away, silent seat dropped')
}
{
 // Browser tabs each ask for seat 2 and have unrelated clock origins. A
 // hunt starts its own clock at zero. Neither can be used to age a peer.
 const [a,b,c]=wire(['a','b','c'])
 let actions=0,refused=0
 const host=session({seat:1,host:true,channel:a,onInput:()=>actions++})
 const guest=session({seat:2,channel:b,onReject:()=>assert.fail('original guest rejected')})
 const third=session({seat:2,channel:c,onReject:()=>refused++})
 host.tick(410);guest.tick(2)
 guest.join();flush();third.join();flush()
 assert.equal(refused,1)
 assert(!third.up(1))
 third.input({});guest.input({},.1);host.broadcast({},.1);flush()
 assert.equal(actions,1,'a rejected tab steered seat two')
 host.tick(411);guest.tick(3)
 assert(host.up(2)&&guest.up(1),'hunt-relative timestamps evicted a live seat')
 guest.beat(800);flush()
 host.tick(415)
 assert(!host.up(2),'a future timestamp pinned a silent seat')
 guest.beat(801);flush()
 assert(host.up(2)&&!host.roster.get(2).down,'a resumed seat stayed offline')
 guest.leave();flush();third.join();flush()
 assert(third.up(1),'a fresh tab could not take a vacated seat')
 guest.input({});third.input({});flush()
 assert.equal(actions,2,'the departed seat retained control')
}
{
 // Hideout boundary (increment 2): two tabs of the real module. Solo it is
 // inert — no panel, no figure, no deploy lock. Joined, the table appears
 // in the roster panel, a second hero waits by the chapter-house table,
 // the guest cannot deploy, and silence clears the seat again.
 const [chA,chB]=wire(['a','b'])
 const {boundary}=await import('./docs/coop-hideout.js')
 const {coop}=await import('./docs/coop-hideout.js')
 assert.equal(coop.lockedOut(),false,'the shipped singleton must idle solo')
 const hudA={hidden:true},hudB={hidden:true},sceneA=new Scene(),sceneB=new Scene()
 const A=boundary(),B=boundary(),seats=[]
 A.configure({factory:()=>chA,scene:sceneA,hud:hudA,drive:false})
 B.configure({factory:()=>chB,scene:sceneB,hud:hudB,drive:false,onSeat:s=>seats.push(s)})
 const sleep=ms=>new Promise(r=>setTimeout(r,ms))
 A.start()
 await sleep(320) // A installs host; its claim stays queued unsent
 assert.equal(A.host,true,'the first tab never claimed the table')
 assert.equal(A.active(),false,'a solo tab counted itself cooperative')
 assert(hudA.hidden,'the roster panel woke without a peer')
 assert.equal(sceneA.children.length,0,'the refuge gained a figure uninvited')
 A.step(10);flush() // the initial claim and ping predate the second tab
 B.start()
 flush() // discovery prompts a fresh claim even if the host timer is throttled
 await sleep(320)
 assert.deepEqual(seats,[],'a guest opened the shared save before admission')
 flush() // B has joined; hello and admit exchange hands
 assert.deepEqual(seats,[2],'the admitted guest did not open the seat-two save')
 assert.equal(B.host,false,'the second tab never joined as guest')
 B.step(.01);flush();A.step(10.02);flush()
 assert(A.active()&&B.active(),'the table never joined up')
 assert(!hudA.hidden&&hudA.innerHTML.includes('Seat 2'),'the panel lost the guest')
 assert(hudB.innerHTML.includes('host holds the table'),'the guest was told nothing')
 assert.equal(sceneA.children.length,1,'the second hero never reached the refuge')
 const guest=sceneA.children[0],host=sceneB.children[0]
 assert(!guest.visible&&!host.visible,'a lobby seat spawned a stationary stand-in')
 const a={x:-1.35,z:4.45},b={x:1.35,z:4.45}
 function frame(portrait=false){
  A.animate(.05,a,-.93,-.09,portrait);B.animate(.05,b,.93,.12);flush()
 }
 frame();frame()
 assert(guest.visible&&host.visible)
 assert.equal(guest.position.x,b.x);assert.equal(host.position.x,a.x)
 assert(Math.abs(guest.rotation.y-(Math.PI+.93))<.001)
 b.z-=.35;a.x-=.5;frame();frame()
 assert(guest.position.z>b.z&&guest.position.z<4.45)
 assert(host.position.x>a.x&&host.position.x< -1.35)
 for(let i=0;i<8;i++)frame()
 assert(Math.abs(guest.position.z-b.z)<.001)
 assert(Math.abs(host.position.x-a.x)<.001)
 frame(true);assert(!guest.visible&&host.visible,'partner blocked the dialogue camera')
 frame();assert(guest.visible)
 B.exit();flush();assert(!guest.visible)
 frame();frame();assert(guest.visible)
 Object.assign(b,a);frame();frame()
 assert(!guest.visible&&!host.visible,'overlapping hunters occluded the camera')
 assert.equal(B.lockedOut(),true,'a guest tab could still deploy')
 assert.equal(A.lockedOut(),false,'the host got locked out of its own table')
 // A seat that stops beating leaves: panel, figure and lock all unwind.
 A.step(14)
 assert(A.active(),'a single stalled render frame evicted a live partner')
 flush();A.step(15);flush()
 assert(!A.active(),'a silent guest stayed seated')
 assert(hudA.hidden,'the panel outlived the seat')
 assert.equal(sceneA.children.length,0,'a ghost hero stayed in the refuge')
 A.stop();B.stop()
 console.log('Hideout boundary proven: solo inert, joined table shows roster and second hero, guest deploy locked, silence clears the seat')
}
{
 // Co-op polish item 1 — dual-activator rites. The real ritual modules run
 // against two seats: the cache, font, tomb, relic hardware and the bell
 // cord answer to EITHER living hunter, and the abbessberg wheel too.
 // The drivers resolve acts and seat-two shots host-side; a replica tab
 // only latches intent. Without an ally accessor every predicate is the
 // exact hero-only check it always was (solo assertions inline).
 const {ritual}=await import('./docs/ritual.js')
 const {vaultRites}=await import('./docs/vault-rites.js')
 const {relic,useBuilding}=await import('./docs/layout.js')
 const {V}=await import('./docs/scene.js')
 const mkEnemies=()=>Array.from({length:8},(_,id)=>({id,hp:0,active:false,state:'search',
  wet:0,g:{position:new V(0,1.4,0),visible:false}}))
 const env=over=>{const hero={x:-2.2,y:1.7,z:-.6}
  const e=Object.assign({hero,enemies:mkEnemies(),scene:new Scene(),
   shutters:[{stone:false,y:1.95,z:5,part:{visible:true}}],
   stats:()=>({thralls:0}),
   horde:{crowd:[],brood(){},purge(){},spawn(){},toll(){},jab:()=>false,get near(){}},
   hunters:{visible:()=>true,quiet(){},step(){},hear(){}},
   sound(){},say(){},burst(){},fx:{},damage(){},restore(){}},over,{hero})
  return e}
 sharedEnv=env
 const seat2={x:0,z:0,y:1.4,hp:100,down:false}
 const nave=env({ally:()=>seat2})
 const m=ritual(nave)
 m.reset({required:['supplied','font','vault'],lord:0,seed:1,level:0})
 // The cache sits on the centre sarcophagus in room 3; only seat two stands there.
 seat2.x=relic[0];seat2.z=relic[1]
 for(let i=0;i<20;i++)m.tick(.05,i)
 assert.equal(m.state.supplied,true,'the supply cache ignored a hunter standing on it at seat two')
 // Font: seat two goes down; the hero working alone must be untouched.
 nave.hero.x=16.7;nave.hero.z=-2.4;seat2.down=true
 for(let i=0;i<80;i++)m.tick(.05,i)
 assert.equal(m.state.font,true,'a downed seat two stopped the hero cleansing the font')
 // Tomb: seat two rises and holds the ward while the hero stays put.
 seat2.down=false;seat2.x=11;seat2.z=-32
 for(let i=0;i<120;i++)m.tick(.05,i)
 assert.equal(m.state.vault,true,'the tomb ward ignored seat two holding it')
 // The bell cord answers to either living seat, never to a downed one.
 seat2.x=.64;seat2.z=-3.94
 assert(m.nearCord(),'the cord ignored seat two')
 seat2.down=true;assert(!m.nearCord(),'a downed seat rang the bell')
 seat2.down=false;seat2.x=0;seat2.z=0
 assert(!m.nearCord(),'an empty cord rung by nobody')
 const solo=ritual(env())
 solo.reset({required:['supplied','font','vault'],lord:0,seed:1,level:0})
 assert(!solo.nearCord(),'solo grew a phantom second seat')
 // Abbessberg: the sluice wheel is the same rite mechanic on the other ground.
 useBuilding('abbessberg')
 const cellar=env({ally:()=>seat2})
 const v=vaultRites(cellar)
 v.reset({required:['wheel','supplied','shaft'],lord:5,seed:1,level:0})
 seat2.x=22.9;seat2.z=-6;seat2.down=false
 assert(v.nearCord(),'the sluice wheel ignored seat two')
 v.ring();assert.equal(v.state.wheel,true,'seat two never turned the wheel')
 useBuilding('vesper')
 // Driver authority: a seat-two press rings through riteAct once, and a
 // seat-two shot shatters visible rite hardware. The replica only latches.
 const {huntDriver}=await import('./docs/coop-hunt.js')
 const H=huntDriver()
 H.linkTo({active:()=>true,host:()=>true,session:()=>({broadcast(){},deploy(){}})})
 const hb=H.hook()
 H.start({required:[]})
 let rings=0,shattered=0
 const s=H.debug.host.s2;s.x=49;s.z=-14;s.yaw=Math.atan2(-.5,1.2)
 hb.world={scene:new Scene(),colliders:[],hero:()=>[0,0,0,0],horde:{crowd:[]},move:()=>[0,0],
  snapshot:()=>({h:[0,1,0],yaw:0,rows:[],t:0,hp:100,stats:{kills:0,time:0}}),
  setHero(){},setHp(){},replica(){},
  riteAct:()=>{rings++;return true},
  riteTargets:()=>[{id:'forge',g:{visible:true,position:{x:49.5,y:3,z:-15.2}}}],
  shatterRite:()=>shattered++}
 H.input(2,{fire:true,aim:s.yaw,mv:[0,0]});H.frame(1/15)
 assert.equal(shattered,1,'seat-two fire never reached the rite hardware')
 assert.equal(rings,0,'a shot rang the bell cord')
 H.input(2,{use:true});H.input(2,{use:false});H.frame(1/15);H.frame(1/15);H.frame(1/15)
 assert.equal(rings,1,'the guest act never rang through the authority, or rang twice')
 hb.hit(100);H.input(2,{use:true,fire:true});H.frame(1)
 assert.equal(shattered,1,'a downed hunter kept shooting')
 assert.equal(rings,1,'a downed hunter rang the cord')
 hb.world.hero=()=>[-8,1.65,8,0]
 hb.world.moveBy=(p,x,z)=>{p.x+=x;p.z+=z}
 H.start({required:[]})
 const fresh=H.debug.host.s2
 assert.deepEqual([fresh.x,fresh.z],[-8,8],'seat two did not spawn at the deployment entry')
 H.input(2,{mv:[0,-1],aim:Math.PI/2});H.frame(.1)
 assert(Math.abs(fresh.x+8.34)<1e-6&&fresh.z===8,'forward ignored the camera')
 H.input(2,{mv:[0,-1],aim:0});H.frame(.1)
 assert.equal(fresh.yaw,0,'turning to zero yaw failed')
 assert(Math.abs(fresh.z-7.66)<1e-6,'forward at zero yaw should move toward negative Z')
 const H2=huntDriver();let sent=null,aim=.7
 H2.linkTo({active:()=>true,host:()=>false,session:()=>({input:i=>{sent=i},broadcast(){}})})
 const gb=H2.hook()
 gb.world={scene:new Scene(),colliders:[],hero:()=>[0,0,0,aim],horde:{crowd:[]},move:()=>[0,0],
  stats:()=>({shots:0}),setHero(x,z,yaw){if(yaw!==undefined)aim=yaw},setHp(){},replica(){},
  useAct:(()=>{let l=0;return()=>{if(l++<1)return true;return false}})()}
 H2.onSnapshot({s2:[0,0,0,100],h:[0,0,0,0],rows:[],t:1,hp:100,stats:{kills:0,time:1}})
 H2.frame(1)
 assert.equal(H2.debug.ally.visible,false,'the overlapping host blocks the guest camera')
 assert(sent&&sent.use===true,'the replica act never left the tab')
 assert.equal(sent.aim,.7,'the last snapshot overwrote local aim before delivery')
 assert.equal(gb.world.useAct(),false,'the act latch survived the frame that sent it')
 console.log('Dual-activator rites proven: cache, font, tomb, wheel and cord answer to either living seat; guest acts resolve once through host authority; guest shots shatter seals; solo stays hero-only exact')
}
{
 // Co-op polish item 2 — SEAT LOST hold-then-expel on guest disconnect.
 // The dropped seat is announced, held with word, stops acting while held,
 // is expelled with word after the hold, and returns on rejoin either way.
 const {huntDriver}=await import('./docs/coop-hunt.js')
 const H=huntDriver()
 let up=true
 const toasts=[]
 H.linkTo({active:()=>up,host:()=>true,session:()=>({broadcast(){},deploy(){},up:()=>up})})
 const b=H.hook()
 H.start({required:[]})
 b.world={scene:new Scene(),colliders:[],hero:()=>[0,0,0,0],horde:{crowd:[]},move:()=>[0,0],
  snapshot:()=>({h:[0,1,0],yaw:0,rows:[],t:0,hp:100,stats:{kills:0,time:0}}),
  setHero(){},setHp(){},replica(){},toast:m=>toasts.push(m)}
 H.frame(1/15)
 assert(H.debug.figure,'seat two never stood in the host world')
 assert.equal(H.debug.figure.visible,false,'the overlapping guest blocks the host camera')
 H.debug.host.s2.x=1
 H.frame(1/15)
 assert(H.debug.figure.visible,'the guest stayed hidden after moving away')
 H.input(2,{mv:[1,0],fire:true})
 up=false
 toasts.length=0
 H.frame(.3)
 assert(toasts.some(t=>t.startsWith('SEAT LOST')),'a guest disconnect passed without word')
 const s=H.debug.host.s2
 assert(s.lost>0&&b.ally().down,'the held chair still counted as an acting seat')
 assert.equal(b.ally().hp,0,'a dropped seat still drew the horde')
 up=true
 toasts.length=0
 H.frame(.05)
 assert(!s.lost,'a seat riding back inside the hold stayed expelled-from-play')
 assert.equal(H.debug.host.rx,null,'stale input replayed on reconnect')
 assert(toasts.some(t=>t.includes('rides back')),'the quiet rejoin went unannounced')
 up=false
 for(let i=0;i<400&&!s.expelled;i++)H.frame(.1)
 assert(s.expelled,'the hold never ended in an expulsion')
 assert(!H.debug.figure,'the expelled ghost still stood in the world')
 assert(toasts.some(t=>t.includes('expelled')),'the expulsion happened without word')
 up=true
 toasts.length=0
 H.frame(.05)
 assert(!s.expelled&&!s.lost,'an expelled seat could not return')
 assert(H.debug.figure,'the returning seat stayed invisible')
 assert(toasts.some(t=>t.startsWith('SEAT RETURNS')),'the return after expulsion went unannounced')
 console.log('SEAT LOST proven: disconnect announced, chair held inert, hold ends in a worded expulsion, rejoin retakes the seat during hold and after')
}
{
 const {huntDriver}=await import('./docs/coop-hunt.js')
 const H=huntDriver(),G=huntDriver()
 let aborted=false,result=null
 H.linkTo({active:()=>true,host:()=>true,session:()=>({broadcast:w=>G.onSnapshot(w)})})
 G.linkTo({active:()=>true,host:()=>false,session:()=>({input(){}})})
 G.bindAbort(()=>{aborted=true})
 H.hook().world={scene:new Scene(),hero:()=>[1,1,1,0],
  snapshot:()=>({h:[1,1,1],yaw:0,rows:[],stats:{kills:0},result:{escaped:true,rites:4}})}
 G.hook().world={scene:new Scene(),hero:()=>[0,0,0,0],setHero(){},setHp(){},move:()=>[0,0],
  stats:()=>({}),replica:s=>{result=s.result}}
 H.start({});H.frame(.1);G.frame(.1)
 assert.deepEqual(result,{escaped:true,rites:4},'the host outcome never reached the guest')
 H.end()
 assert(!aborted,'a settled hunt was aborted')
 H.start({});H.end(true)
 assert(aborted,'host retreat left the guest stranded')
}
{
 // Co-op polish item 3 — the fuller guest HUD. The snapshot now carries the
 // host's thrall/head/sun counts and an ms[] bitrow (boss, extraction,
 // awakening, rite completions in contract order); readMirror decodes it for
 // the replica tab, and old wires still decode to the kills-only mirror.
 const {readMirror}=await import('./docs/coop-hunt.js')
 const m=readMirror({stats:{kills:3,time:5,thralls:20,heads:4,sun:2},ms:[1,1,0,1,0,1]})
 assert.deepEqual([m.kills,m.thralls,m.heads,m.sun],[3,20,4,2],'the mirror lost a count')
 assert(m.bossSlain&&m.escape&&!m.awake,'the mirror lost the mission bits')
 assert.deepEqual(m.flags,[1,0,1],'the mirror lost the rite bits')
 const thin=readMirror({stats:{kills:7,time:2}})
 assert(thin.flags===null&&!thin.escape&&thin.kills===7,'an old snapshot mirrored into garbage')
 // The modules emit flags and keys in their own contract order — and the
 // canoness bit lands on casketDone, matching how each module counts.
 const {ritual}=await import('./docs/ritual.js')
 const {vaultRites}=await import('./docs/vault-rites.js')
 const {useBuilding}=await import('./docs/layout.js')
 const rm=ritual(sharedEnv())
 rm.reset({required:['supplied','bell','font'],lord:0,seed:1,level:0})
 rm.state.supplied=true;rm.ring()
 assert.deepEqual(rm.flags(),[1,1,0],'nave rite bits drifted from the contract')
 assert.deepEqual(rm.keys(),['supplied','bell','font'],'nave rite keys drifted')
 useBuilding('abbessberg')
 const vv=vaultRites(sharedEnv())
 vv.reset({required:['casket','wheel','supplied'],lord:5,seed:1,level:0})
 vv.state.casketDone=true
 assert.deepEqual(vv.flags(),[1,0,0],'the canoness bit drifted off casketDone')
 assert.deepEqual(vv.keys(),['casketDone','wheel','supplied'],'abbessberg rite keys drifted')
 useBuilding('vesper')
 // Per-seat credit assignment (owner rule): every kill-class score event is
 // credited host-side to the seat whose input landed it; lord and extraction
 // bonuses stay shared per escaped seat; rites complete ride the ms mirror;
 // drop rolls remain seatRoll. Proven in both directions below.
 const {huntDriver}=await import('./docs/coop-hunt.js')
 const {hunter,settle}=await import('./docs/progression.js')
 const {kit}=await import('./docs/gear.js')
 const load={...kit(0),tool:1,trap:1}
 const rand=(()=>{let s=7;return()=>((s=Math.imul(1664525,s)+1013904223>>>0)>>>0)/4294967296})()
 const hs={kills:8,thralls:40,heads:9,rites:3,bossSlain:true,escaped:true,level:1,sun:2,stake:5,building:'vesper',focus:0}
 // The host-side tally: a guest shot dropping a thrall moves the score event
 // to the seat-two bucket and leaves the host's own counters exactly alone.
 const H=huntDriver()
 H.linkTo({active:()=>true,host:()=>true,session:()=>({broadcast(){},deploy(){}})})
 const hb=H.hook()
 H.start({required:[]})
 const worldStats={kills:2,thralls:40,time:5,heads:3,sun:1}
 hb.world={scene:new Scene(),colliders:[],hero:()=>[0,0,0,0],move:()=>[0,0],
  stats:()=>worldStats,
  horde:{crowd:[]},
  guestShot(){worldStats.thralls++;return {landed:true,head:false}},
  snapshot:()=>({h:[0,1,0],yaw:0,rows:[],t:0,hp:100,stats:worldStats}),
  setHero(){},setHp(){},replica(){},riteTargets:()=>[]}
 const seat=H.debug.host.s2;seat.x=49;seat.z=-14;seat.yaw=Math.atan2(-1.5,1.4)
 H.input(2,{fire:true,shots:[[[0,0,-1]]],aim:seat.yaw,mv:[0,0]});H.frame(1/15)
 assert.equal(H.debug.host.cred.thralls,1,'the guest kill never landed on its seat account')
 assert.equal(worldStats.thralls,40,'the partner play inflated the host tally')
 // Direction one: a host with an idle partner scores exactly as solo —
 // nothing moved through the credit path, the settlement reads the same.
 const hA=hunter(),hB=hunter()
 const withIdle=settle(hA,load,{...hs},rand),soloRun=settle(hB,load,{...hs},rand)
 assert(withIdle.score===soloRun.score&&withIdle.cash===soloRun.cash,
  'a host beside an idle partner scored apart from solo')
 // Direction two: an idle guest banks no kill-class income. Shared lord and
 // extraction bonuses ride the same numbers an escaped seat always gets.
 const idle=settle(hunter(),load,{...hs,kills:0,thralls:0,heads:0,sun:0},rand)
 assert.equal(idle.score-(450+400+500),0,'the idle seat banked kill-class score: '+idle.score)
 const busy=settle(hunter(),load,{...hs,kills:0,thralls:12,heads:0,sun:0},rand)
 assert.equal(busy.score-idle.score,12*5,'a working guest never banked its own drops')
 assert(busy.cash>idle.cash,'kill credit did not reach the guest purse')
 // readMirror passes the seat account through, and old wires still decode.
 const full=readMirror({stats:hs,ms:[1,1,1,1,1,1],cred:{kills:0,thralls:12,heads:0,sun:0}})
 assert(full.cred&&full.cred.thralls===12,'readMirror dropped the seat account')
 assert(readMirror({stats:hs}).cred===null,'a cred-less wire claimed a seat account')
 const bytes=JSON.stringify({stats:{kills:8,time:123.5,thralls:64,heads:9,sun:3},ms:[1,1,0,1,1,1],
  cred:{kills:0,thralls:12,heads:0,sun:0}}).length
 assert(bytes<190,'the credit wire blew the frame budget: '+bytes+' bytes')
 console.log('Per-seat credit proven: guest kills land on the seat account and never the host tally, a host beside an idle partner scores as solo, an idle guest banks no kill-class income while a working one banks its drops, and old wires still decode')
}

{
 // Stale acknowledgements must preserve pending local travel. Render
 // intermediate poses even when two actions and a newer state arrive together.
 const {huntDriver}=await import('./docs/coop-hunt.js')
 const G=huntDriver(),inputs=[],seen=[]
 G.linkTo({active:()=>true,host:()=>false,session:()=>({input:i=>inputs.push(i)})})
 const b=G.hook(),pos={x:0,z:0}
 b.world={scene:new Scene(),hero:()=>[pos.x,1.65,pos.z,0],move:()=>[1,0],stats:()=>({}),
  setHero(x,z){Object.assign(pos,{x,z})},setHp(){},replica(){},
  moveBy(p,x,z){p.x+=x;p.z+=z},remote:(actor,[name])=>seen.push(name)}
 const snap={h:[3,1.65,0,3.13],s2:[0,0,0,100]}
 G.onSnapshot(snap);G.frame(1/60)
 pos.x=b.dx=.23
 G.onSnapshot({...snap,ack:inputs[0].id,h:[3.1,1.65,0,-3.13],events:[['shot']]})
 G.onSnapshot({effectsOnly:true,events:[['trap']]})
 G.onSnapshot({...snap,ack:inputs[0].id,h:[3.3,1.65,0,-3.1]})
 G.frame(1/60)
 const first=G.debug.ally.position.x
 assert(first>3&&first<3.3)
 assert(Math.abs(G.debug.ally.rotation.y-2*Math.PI)<.1,'partner spun through the yaw seam')
 assert.equal(pos.x,.23,'late acknowledgement rewound the camera')
 G.frame(1/60)
 assert(G.debug.ally.position.x>first&&G.debug.ally.position.x<3.3)
 assert.deepEqual(seen,['shot','trap'])
 assert.equal(inputs.length,2)
 let predicted=0
 for(let i=0;i<120;i++){
  predicted+=b.prediction*4.2/60
  G.frame(1/60)
 }
 assert.equal(b.prediction,0)
 assert(predicted<.8&&inputs.length>50,'a stalled host must limit travel without silencing input')
 G.onSnapshot({...snap,h:[24,1.65,0,0],s2:[10,5,0,100]});G.frame(1/60)
 assert.equal(b.prediction,1)
 assert.deepEqual(pos,{x:10,z:5})
 assert.equal(G.debug.ally.position.x,24)
 console.log('Prediction, smooth packet gaps, turn wrapping and ordered action playback passed')
}
{
 // Simulate two streams arriving in different orders. An old trigger pull
 // must still fire, but its stale movement must not turn the hunter around.
 const {huntDriver}=await import('./docs/coop-hunt.js')
 const H=huntDriver(),G=huntDriver(),dt=1/60,shots=[],samples=[],applied=[]
 const moveBy=(p,x,z)=>{p.x+=x;p.z+=z}
 const scene=new Scene(),stats=()=>({thralls:0}),hero=()=>[0,1.65,0,0]
 H.linkTo({active:()=>true,host:()=>true,session:()=>({broadcast:w=>samples.push(w)})})
 const h=H.hook()
 h.world={scene,moveBy,hero,stats,guestShot(s,rays){shots.push(rays[0][0]);return {landed:true}},
  snapshot:()=>({h:hero(),rows:[],yaw:0,t:0})}
 H.start({})
 H.input(2,{mv:[1,0],aim:0,pace:6,id:15})
 for(let id=1;id<=12;id++)H.input(2,{mv:[-1,0],aim:1,id,fire:true,shots:[[[id,0,0]]]})
 for(let i=0;i<42;i++){
  const last=shots.length
  H.frame(dt)
  assert(shots.length-last<=2)
 }
 assert.deepEqual(shots,Array.from({length:12},(_,i)=>i+1))
 assert(samples.every(s=>s.ack===15&&s.s2[2]===0&&s.travel[0]===s.s2[0]))
 assert(samples[0].s2[0]>0&&samples.at(-1).s2[0]<2)
 G.linkTo({active:()=>true,host:()=>false,session:()=>({input(){}})})
 const g=G.hook(),p={x:0,z:0}
 g.world={scene:new Scene(),moveBy,stats,hero:()=>[p.x,1.65,p.z,0],move:()=>[1,0],
  setHero(x,z){p.x=x;p.z=z},setHp(){},replica:s=>applied.push(s.t)}
 const sample=(t,x,sx)=>({t,h:[x,1.65,0,0],s2:[sx,0,0,100]})
 G.onSnapshot(sample(0,2,0));G.frame(dt)
 p.x=g.dx=.5
 G.onSnapshot({...sample(.05,2.2,.2),ack:1,travel:[.2,0]})
 G.onSnapshot({...sample(.1,2.4,.3),ack:1,travel:[.3,0],motionOnly:true})
 for(let i=0;i<9;i++)G.frame(dt)
 assert.deepEqual(applied,[0,.05])
 assert.equal(p.x,.5,'held input was predicted twice')
 assert(G.debug.ally.position.x>2.4&&G.debug.ally.position.x<2.9,'missing or unlimited coasting')
 const before=G.debug.ally.position.x
 G.onSnapshot({...sample(.72,5.6,3),ack:1,travel:[0,0]});G.frame(dt)
 assert(Math.abs(G.debug.ally.position.x-before)<=13*dt+.0001)
 assert(p.x>.5&&p.x<=.5+3.6*dt+.0001)
 console.log('Reordered motion, burst delivery, held inputs and bounded recovery passed')
}


// The online transport must survive real serialization, reject packets for
// the wrong role, and keep the room live across a blocking shader upload.
{
 const {roomCode,decodePacket}=await import('./docs/rtc.js')
 const {boundary}=await import('./docs/coop-hideout.js')
 assert.equal(roomCode(' abcd-23fg '),'ABCD23FG')
 for(const bad of ['','123','<script>','AAAA-0000','ABCDEFGHI'])assert.equal(roomCode(bad),'')
 const wire=({from=2,...m},host=true)=>decodePacket(JSON.stringify({from,id:'abc',...m}),host)
 for(const receivingHost of [true,false]){
  const packet={type:'refuge',from:receivingHost?2:1,pose:[1.2,3,-.93,.12]}
  assert.deepEqual(wire(packet,receivingHost).pose,packet.pose)
  assert(wire({...packet,pose:null},receivingHost))
  for(const pose of [[4,2],[12,0,1,0],[0,0,0,90],[null,5,0,0]])assert(!wire({...packet,pose},receivingHost))
 }
 assert.equal(wire({type:'write'}),undefined)
 assert.equal(wire({type:'start'}),undefined)
 assert.equal(wire({type:'input',i:{mv:[1,2,3],aim:1}}),undefined)
 assert.equal(wire({type:'input',i:{mv:[1,0],aim:1}}).i.mv[0],1)
 const i={mv:[1,0],aim:0,id:7,pose:[2,.4,.5,0,0],events:[['water',0,0,-1],['trap',1,2,3]],shots:[[[0,0,-1]]]}
 assert.deepEqual(wire({type:'input',i}).i,i)
 const sword={mv:[0,0],aim:0,pose:[5,.1,1,0,0],events:[['poke',0,0,-1],['sweep',1,0,0],['dodge']]}
 assert.deepEqual(wire({type:'input',i:sword}).i,sword)
 assert.equal(wire({type:'input',i:{...sword,use:64}}).i.use,64)
 assert(!wire({type:'input',i:{...sword,use:65}}))
 for(const event of [['poke',1,0,-1],['sweep',0,0,-1,99],['bladeHit'],['guard']])
  assert(!wire({type:'input',i:{...sword,events:[event]}}))
 assert(!wire({type:'input',i:{...i,weapons:[[5,false,true]]}}))
 assert(!wire({type:'input',i:{...i,shots:[[[0,0,0]]]}}))
 assert(!wire({type:'input',i:{...i,events:[['trigger',1,0,0,0]]}}))
 assert(!wire({type:'input',i:{...i,pose:[77,0,0,0,0]}}))
 const combat={primary:0,secondary:1,modified:false,tool:3,trap:0,bonuses:{armor:30,startShield:24}}
 const ack={type:'roster',r:{loaded:42,combat}}
 assert.deepEqual(wire(ack).r.combat,combat)
 combat.bonuses.armor=500
 assert(!wire(ack))
 assert(wire({type:'input',i:{...i,weapons:[[0,false,true]]}}))
 assert(!wire({type:'input',i:{...i,weapons:[[0,false,5]]}}))
 const rewards=[['bladeHit'],['guard'],['splash',1,[2,0,3],1,0],['stakeLoot',0,1,1],['rounds',1,3],['flasks',2],['revive'],['supplies',1]]
 assert.deepEqual(wire({type:'effects',from:1,events:rewards},false).world.events,rewards)
 for(const e of rewards)assert(!wire({type:'input',i:{...i,events:[e]}}))
 const effects=[['shot',3,false,[[1,2,3,1]]],['trigger',1,0,0,0]]
 assert.deepEqual(wire({type:'effects',from:1,events:effects},false).world.events,effects)
 assert(!wire({type:'effects',events:effects}))
 assert.equal(wire({type:'snapshot',from:1,world:{rows:[]}},false),undefined)
 const motion={type:'motion',from:1,world:{t:1,h:[0,1,0,0],s2:[2,0,0,100],travel:[.1,0],ack:8}}
 assert.equal(wire({...motion,world:{...motion.world,shield:24}},false).world.shield,24)
 assert(!wire({...motion,world:{...motion.world,shield:500}},false))
 const world={...motion.world,events:[],rows:[],scouts:[],drops:[],boss:[100,100],stats:{},cred:{}}
 assert(wire({type:'input',i:{...i,events:[['shake',1],['shake',0]]}}))
 assert(!wire({type:'input',i:{...i,events:[['shake',9]]}}))
 const cult=Array.from({length:3},()=>[34,-10.83,1.2,2,.6,.04,1,-5,2.33,-10.5,-8.45])
 const forest=rows=>wire({type:'snapshot',from:1,world:{...world,casts:[],cult:rows}},false)
 assert.deepEqual(forest(cult).world.cult,cult)
 assert(!forest(cult.slice(1)))
 cult[0][3]=4;cult[0][10]=-22
 assert(forest(cult))
 cult[0][10]=100
 assert(!forest(cult))
 cult[0][10]=-22;cult[0][3]=5
 assert(!forest(cult))
 const flier=['latch',1,1.6,2,.24,2,0,.75,22]
 const brood=rows=>wire({type:'snapshot',from:1,world:{...world,casts:[],flier:rows}},false)
 const flight=row=>brood([null,row,null])
 assert(!brood([flier])&&!brood([null,null,null,flier]))
 assert.deepEqual(flight(flier).world.flier[1],flier)
 const fall=['fall',1,1.6,2,.24,1.22,.137,3.24,.31]
 assert.deepEqual(flight(fall).world.flier[1],fall)
 for(const age of [-.5,null,99])assert(!flight([...fall.slice(0,8),age]))
 for(const [k,v] of [[0,'unknown'],[1,null],[5,3],[6,1.5],[7,-1],[8,1000]])assert(!flight(flier.map((n,j)=>j===k?v:n)))
 for(const kind of ['maul','pounce','ambush']){
  const casts=[[1,kind,0,5,1.14,0,4.32,.71,0,90]]
  assert.deepEqual(wire({type:'snapshot',from:1,world:{...world,casts}},false).world.casts,casts)
  casts[0][6]=null
  assert(!wire({type:'snapshot',from:1,world:{...world,casts}},false))
 }
 assert(wire(motion,false).world.motionOnly)
 assert(!wire(motion))
 motion.world.travel=[null,0]
 assert(!wire(motion,false))
 const contract={contract:{seed:33,building:'vesper',entry:0,sites:[1,2],level:0},
  sealed:{required:['tower','vault','quarry','forge'],lord:0,journey:true},launchId:91}
 const start={type:'start',from:1,contract,roster:[[1,{ready:true}],[2,{ready:true}]]}
 assert.deepEqual(wire(start,false).contract,contract)
 contract.sealed.required.push('unknown')
 assert.equal(wire(start,false),undefined)
 const a=boundary(),b=boundary(),hud={hidden:true},queue=[]
 const channel=host=>({postMessage(m){
  const msg=decodePacket(JSON.stringify(m),!host)
  if(msg)queue.push(()=>channels[host?1:0].onmessage({data:msg}))
 }})
 const channels=[channel(true),channel(false)]
 const flush=()=>{while(queue.length)queue.shift()()}
 a.configure({drive:false,hud})
 b.configure({drive:false,kit:()=>'<b>bad</b>'})
 a.connect(channels[0],true)
 b.connect(channels[1],false)
 flush()
 a.step(1);b.step(1);flush();a.step(1)
 assert(a.online&&b.online&&a.active()&&b.lockedOut())
 assert(hud.innerHTML.includes('&lt;b>bad'))
 b.session.publish({loading:true});flush()
 a.session.tick(22)
 assert(a.active(),'shader upload dropped an online partner')
 b.session.publish({loading:false,loaded:91});flush()
 assert.equal(a.session.roster.get(2).loaded,91)
 a.session.tick(36)
 assert(!a.active(),'normal heartbeat timeout was not restored')
 b.disconnected()
 assert(!b.active())
 a.stop();b.stop()
 assert(!a.online&&!b.online)
 console.log('Online code parsing, packet roles, roster, loading grace and disconnect passed')
}

{
 const {hunterModel}=await import('./docs/hunter-model.js')
 const scene=new Scene(),actor=hunterModel(scene)
 const pose=actor.userData.pose
 const maps=new Set()
 let joints=0
 actor.traverse(o=>{
  if(o.isBone)joints++
  if(!o.geometry)return
  const {attributes,index}=o.geometry
  for(const key of ['position','normal','uv'])assert(attributes[key].array.every(Number.isFinite),key)
  assert(index.array.every(i=>i<attributes.position.count))
  for(const map of Object.values(o.material))if(map?.userData?.path)maps.add(map.userData.path.split('/').pop())
 })
 assert(joints>=12)
 for(const channel of ['hide','wool','metal','skin']){
  for(const suffix of ['-orm','-n'])assert(maps.has('hunter-'+channel+suffix+'.webp'))
 }
 assert(maps.has('hunter-face.webp'))
 function triangles(distance){
  pose(1/60,0,false,distance)
  let count=0
  actor.traverse(({geometry:g})=>{
   if(!g)return
   const {start,count:n}=g.drawRange
   const size=Math.min(n,g.index.count)
   assert(start+size<=g.index.count)
   count+=size/3
  })
  return count
 }
 const near=triangles(1),far=triangles(15)
 assert(far<near*.4&&far>0)
 assert.equal(triangles(1),near)
 // The hem, facing and piping must stay together across pose and LOD changes.
 const cloth=[]
 actor.getObjectByName('tails').traverse(mesh=>{
  if(!mesh.isMesh)return
  cloth.push(mesh)
  const {attributes:{position},morphAttributes,morphTargetsRelative}=mesh.geometry
  assert(morphTargetsRelative)
  for(const key of ['position','normal']){
   assert.equal(morphAttributes[key].length,4)
   for(const delta of morphAttributes[key]){
    assert.equal(delta.count,position.count)
    assert(delta.array.every(Number.isFinite))
    if(key==='position')for(let i=0;i<position.count;i++){
     if(position.getY(i)>-600)assert.equal(Math.abs(delta.getX(i))+Math.abs(delta.getY(i))+Math.abs(delta.getZ(i)),0)
    }
   }
  }
 })
 assert(cloth.length>=2)
 const weights=cloth[0].morphTargetInfluences
 let left=false,right=false
 for(let i=0;i<120;i++){
  actor.position.z+=.04
  pose(1/60,i*.015,false,i>60?15:1)
  left||=weights[0]>.4
  right||=weights[0]<-.4
  assert(weights.every(Number.isFinite))
  for(const mesh of cloth)assert.deepEqual(mesh.morphTargetInfluences,weights)
 }
 assert(left&&right&&weights[1]>.8)
 for(let i=0;i<60;i++)pose(1/60,1.8,true)
 assert(weights[3]>.99&&Math.abs(weights[0])<.01)
 for(let i=0;i<60;i++)pose(1/60,1.8,false)
 assert(weights[3]<.01)
 assert.equal(hunterModel(scene),actor)
 assert.equal(scene.children.length,1)
 console.log('Hunter geometry, texture sets, rig and distance detail passed',{joints,near,far})
}

// Keepers remain separate from the partner model and each seat's journal.
{
 const {keepers}=await import('./docs/keepers.js')
 const {exchange,keeperName,keeperJournal}=await import('./docs/conversation.js')
 const {stations,posts,nearby,clear}=await import('./docs/refuge-plan.js')
 const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),save=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>save.get(key)??null,setItem:(key,v)=>save.set(key,v)
 }})
 const scene=new Scene(),staff=keepers(scene)
 const plan={contract:{building:'vesper',level:0},grounds:'St. Vesper',kitKey:'host',cash:300,points:2,primary:3}
 assert.equal(staff.cast.length,stations.length)
 assert.equal(new Set(stations.map(s=>keeperName(s.id))).size,5)
 const gate=()=>exchange('gate',plan).speak
 const ready=ask=>ask('home').choices.some(([,key])=>key==='answer')
 assert(!ready(gate()))
 // Sample actual skinned soles through a whole work cycle at both detail
 // levels. Knee flexion and planted feet must survive camera transitions.
 const {Vector3}=await import('./docs/three.js')
 const probes=staff.cast.map(({rig,root,id})=>{
  const soles=[]
  root.traverse(m=>{
   if(!m.isSkinnedMesh||m.skeleton!==rig.skeleton)return
   const {position:p,skinIndex}=m.geometry.attributes
   for(let i=0;i<p.count;i++){
    if(p.getY(i)>-1448)continue
    const side=p.getX(i)<0?0:1
    const toe=p.getZ(i)>80
    const k=side*2+Number(toe)
    assert.equal(skinIndex.getY(i),side?7:4)
    if(!soles[k]||p.getZ(i)*(toe?1:-1)>soles[k].extent)
     soles[k]={m,i,extent:p.getZ(i)*(toe?1:-1),point:new Vector3()}
   }
  })
  assert.equal(soles.filter(Boolean).length,4)
  return {rig,id,soles,peak:[0,0],knee:rig.legs.map(l=>l.shin.position.clone()),bend:[0,0]}
 })
 for(let frame=0;frame<=360;frame++){
  const viewer=staff.cast[Math.floor(frame/72)]
  staff.animate(frame/30,viewer?{x:viewer.x+Math.sin(viewer.yaw),z:viewer.z+Math.cos(viewer.yaw)}:{x:0,z:5})
  scene.updateMatrixWorld(true)
  for(const {id,rig,soles,peak,knee,bend} of probes){
   let floor=Infinity
   for(const [i,{m,i:index,point}] of soles.entries()){
    const y=m.localToWorld(m.getVertexPosition(index,point)).y
    floor=Math.min(y,floor)
    if(i%2===0)peak[i/2]=Math.max(peak[i/2],y)
   }
   assert(floor>-.001&&floor<.002,id+' grounded sole '+floor)
   for(const [j,{thigh,shin,foot}] of rig.legs.entries()){
    assert(Math.abs(thigh.position.distanceTo(shin.position)-324)<.001)
    assert(Math.abs(shin.position.distanceTo(foot.position)-308)<.001)
    if(frame)bend[j]=Math.max(bend[j],shin.position.distanceTo(knee[j]))
    knee[j].copy(shin.position)
   }
  }
 }
 for(const {id,peak,bend} of probes){
  assert(Math.min(...peak)>.009&&Math.max(...peak)>.023,id+' immobile feet '+peak)
  assert(Math.min(...bend)>.5&&Math.max(...bend)<30,id+' knee discontinuity '+bend)
 }
 console.log('All five keeper stances, weight shifts, heel lifts and skinned boot contacts passed')
 for(const {id} of stations){
  const {x,z,yaw}=posts[id]
  assert(!clear(x,z))
  const viewer={x:x+Math.sin(yaw),z:z+Math.cos(yaw)}
  // The cartographer speaks across the map table.
  if(id==='plan'){viewer.x=0;viewer.z=1.5}
  assert(clear(viewer.x,viewer.z))
  assert.equal(nearby(viewer,yaw)?.id,id)
  const actor=staff.cast.find(o=>o.id===id)
  const count=()=>{
   let n=0
   actor.root.traverseVisible(o=>{if(o.isMesh&&o.geometry.index)n+=Math.min(o.geometry.drawRange.count,o.geometry.index.count)/3})
   return n
  }
  staff.animate(1,{x:0,z:5})
  const far=count()
  staff.animate(2,viewer,id,.07)
  const near=count()
  assert(near>far*2&&near>200000)
  // Keep the room within the original combined portrait budget. The
  // two masks spend part of the geometry saved by the uncovered faces.
  let meshes=0
  actor.root.traverseVisible(o=>{
   if(!o.isMesh)return
   meshes++
   const g=o.geometry,n=g.attributes.position.count
   if(o.material.vertexColors)assert(g.attributes.color)
   if(o.userData.near){
    const indices=g.index.array
    assert.equal(indices.length%3,0)
    assert(indices.every(i=>i<n))
    assert.equal(g.drawRange.count,o.userData.near)
    assert(g.attributes.normal.array.every(Number.isFinite))
   }
  })
  assert(near<=432666&&meshes<=38)
  console.log(id,'detail levels',{far,near,meshes})
  assert.equal(Boolean(actor.helmet),id==='gate'||id==='storage')
  assert.equal(Boolean(actor.face),!actor.helmet)
  const {working,forearm,wrist}=actor.arms
  const armPose=[working,forearm,wrist].map(b=>b.quaternion.clone())
  const pitch=actor.hood.rotation.x
  staff.animate(2.4,viewer,id,.47)
  assert.notEqual(actor.hood.rotation.x,pitch)
  for(const [j,bone] of [working,forearm,wrist].entries())
   assert(bone.quaternion.angleTo(armPose[j])>1e-5,id+' frozen arm joint '+bone.name)
  assert(actor.arms.elbow.parent===working)
  actor.root.traverse(o=>{
   if(!o.isSkinnedMesh)return
   const {normal,skinWeight}=o.geometry.attributes
   for(let i=0;i<normal.count;i++){
    const n=normal.getX(i)**2+normal.getY(i)**2+normal.getZ(i)**2
    assert(Number.isFinite(n),id+' invalid fitted normal')
    assert(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6)
   }
  })
  if(actor.face){
   actor.face(true,1,.2)
   let levels=0
   actor.root.traverse(o=>{
    const g=o.geometry
    if(!o.material?.normalMap||!g.morphAttributes.position)return
    assert.equal(o.name,id+' · facial skin')
    levels++
    assert.deepEqual(o.morphTargetInfluences,[.2,1])
    const poses=[g.attributes.position,...g.morphAttributes.position]
    const normals=[g.attributes.normal,...g.morphAttributes.normal]
    for(const attr of [...poses,...normals])assert(attr.array.every(Number.isFinite))
    assert.equal(o.material.map.userData.path,id==='training'?'assets/iona.webp':'assets/keepers.webp')
    assert(Math.abs(actor.chest.position.y+540)<=3)
    assert.equal(poses.length,3)
    // Blink and speech must not pull the opposite features. Cheek
    // strips are continuous, sharing an index on both sides of a join.
    let blinks=0,words=0
    const [rest,voice,blink]=poses
    for(let i=0;i<rest.count;i++){
     const dy=Math.abs(rest.getY(i)-blink.getY(i))
     if(dy>1){blinks++;assert(Math.abs(rest.getY(i))<20)}
     if(rest.getY(i)-voice.getY(i)>3){words++;assert(rest.getY(i)<-44)}
    }
    assert(blinks>20&&words>20)
    assert.equal(new Set(Array.from(g.index.array)).size,rest.count)
   })
   assert.equal(levels,2)
  }
  const ask=exchange(id,plan).speak
  assert(ask('home').line&&ask('advice').line)
  assert.equal(ask('story').choices[0][1],'clue')
  if(id!=='gate')ask('clue')
 }
 assert(ready(gate()))
 assert(!ready(exchange('gate',{...plan,kitKey:'guest',guest:true}).speak))
 assert(gate()('bell').bell)
 assert(!gate()('bell').bell)
 const journal=keeperJournal(plan.kitKey)
 const choice=(ask,k)=>ask('home').choices.find(([,key])=>key===k)?.[0]
 const mara=exchange('plan',plan).speak
 assert.match(choice(mara,'field'),/Nell/)
 assert(!choice(gate(),'lamps'))
 for(const g of ['vesper','abbessberg','graveyard'])journal.record('field-'+g)
 assert.match(choice(mara,'field'),/drain/)
 assert(choice(gate(),'lamps'))
 assert(!choice(exchange('plan',{...plan,kitKey:'guest'}).speak,'field'))
 const fresh=await import('./docs/conversation.js?reload')
 assert(choice(fresh.exchange('gate',plan).speak,'lamps'))
 assert.match(fresh.exchange('gate',plan).speak('home').line,/rain/)
 if(originalStorage)Object.defineProperty(globalThis,'localStorage',originalStorage)
 else delete globalThis.localStorage
 console.log('All five keeper conversations, approach paths, face seams, detail levels and separate journals passed')
}
