import {cultists} from './cultists.js'
import {incoming,shotPower} from './coop-kit.js'
import {shotCue,reloadCues} from './weapon-audio.js'
import {fledglingHunt} from './fledgling-hunt.js'
import {bloodWake} from './blood-wake.js'
import {covenFX} from './coven-fx.js'
import {attacks,casting,inAttack} from './coven-attacks.js'
import {headset} from './xr.js'
import {transferCount} from './xr-input.js'
import {acoustics} from './spatial.js'
import {lines} from './ambush.js'
import {bloodEffects} from './blood.js'
import {profile,inputCode,keyName} from './controls.js'
import {solidBox,hitSolid} from './solids.js'
import {rollContract,lords,rites,hunts,huntStage,bountyText,curseFor} from './contracts.js'
import {movement} from './movement.js'
import {skillEffects} from './skill-fx.js'
import {shove} from './shove.js'
import {incursions} from './incursions.js'
import {supplies} from './supplies.js'
import {thralls} from './thralls.js'
import {ritual} from './ritual.js'
import {graveRites} from './grave-rites.js'
import {entryYaw as graveYaw} from './graveyard.js'
import {vaultRites} from './vault-rites.js'
import {rifleSites,stairs,landings} from './descent.js'
import {liveMap} from './descent-map.js'
import {descentRun} from './descent-run.js'
import {capstone} from './endgame-mission.js'
import {grapple} from './grapple.js'
import {execution,duration} from './finish.js'
import {diagram} from './plan.js'
import {annex,floorY,heightAboveFloor,inside,spawns,entries,sector,names,lightPath,inLight,useBuilding,currentMap,extent,navclip} from './layout.js'
import {track,disposeWorld} from './gl.js'
import {daylight} from './daylight.js'
import {hunt} from './hunt.js'
import {entryYaw as vaultYaw,greatAisle,treads,inShaft} from './abbessberg.js'
import {readMirror} from './coop-hunt.js'
import {effects} from './ballistics.js'
import {handling} from './handling.js'
import {film} from './film.js'
import * as T from './three.js'
import {V,PI,rand,group,mesh,box,cyl,glow,pool,std,lit,cathedral,sunlight,setPanel} from './scene.js'
import {gadgets} from './gadgets.js'
import {fieldName} from './six-knocks.js'
import {pilgrimage} from './pilgrimage.js'
import {armory,kit,snares,damageFor,guns as catalog} from './gear.js'
import {holyWater} from './holy.js'
import {vampire} from './coven.js'
import {guarded,swordplay,recovery,windup,sweepCos} from './cane.js'
import {weapon,stakeRig,caneRig} from './models.js'
const $=s=>document.querySelector(s),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
import {handheld as touch, bindTouch} from './touch.js'
const compass=['N','NE','E','SE','S','SW','W','NW']
export function createGame({pref,display={},controls=profile(touch),sound:playSound,onPause,onFullscreen,finish,hunt:huntlink}){
 const binds=controls.keys,key=id=>keyName(binds[id])
 const walkKeys=()=>['forward','left','back','right'].map(key).join(' ')
 // Audio can be interrupted by a phone call or route change independently
 // of rendering. A failed audio node must never cancel an attack or frame.
 let speaker=null,spoken=0,panTime=0
 function stopSpeech(){
  if(!speaker)return
  speaker.speech=0;speaker=null;$('#whisper').textContent=''
  sound('silence')
 }
 function followSpeech(dt){
  if(!speaker)return
  spoken+=dt;panTime-=dt
  if(spoken>=2.97||gameOver||speaker.hp<=0||speaker.state==='down'||!speaker.g.visible||victim){
   stopSpeech();return
  }
  speaker.speech=spoken<2.06?.12+.08*Math.sin(spoken*23)+.058*Math.cos(spoken*37):0
  if(panTime<=0){sound('whisperMove',speaker);panTime=.047}
 }
 let audioWarning=false
 function sound(type,e){
  if(type==='whisper'){
   if(victim||grip.enemy||gameOver)return
   speaker=e;spoken=panTime=0
   if(pref.subtitles!==false)$('#whisper').textContent='“'+lines[e.line%lines.length]+'”'
  }else if(type==='shadowTell'||type==='hordeAlarm'||type==='shriek'||type==='snarl'||type==='cantor')stopSpeech()
  try{
   if(type==='stampede'){
    const loc=e.lead?hearing.locate(type,e.lead):{}
    return playSound(type,{pan:loc.pan,blocked:loc.blocked,weight:e.weight})
   }
   if(type==='weather')return playSound(type,{area:e})
   if(!e)return playSound(type)
   playSound(type,hearing.locate(type,e))
  }catch(error){
   if(!audioWarning)console.warn('Game audio unavailable',error)
   audioWarning=true
  }
 }
 // One canvas and one live context for the page (see gl.js): reuse the
// shared renderer, register anything we do construct, and keep the canvas.
const renderer=display.renderer??=track(new T.WebGLRenderer({canvas:display.canvas,antialias:!touch,powerPreference:'high-performance'}))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.autoClear=false
 // Cache static sunlight on mobile. Vampires have their own moving contact shadows.
 if(touch){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true}
 const lens=display.lens??=film(renderer,pref)
 let vr=null,tracked=null
 let canvas=renderer.domElement;$('#world').append(canvas)
 let scene=new T.Scene(),cam=new T.PerspectiveCamera(71,1,.04,65)
 scene.background=new T.Color(0x282e39);scene.fog=new T.FogExp2(0x344352,.031)
 cam.rotation.order='YXZ'
 // The world is assembled from whichever building is active at creation.
 // Deploy-time selection lives in main.js; a hunt never swaps the map under
 // the colliders and props it was built with.
 const builtAs=currentMap(),descent=builtAs==='descent'
 // Every listener this game instance registers is remembered so switching
 // grounds can tear the old one down completely: a rebuilt world must not
 // leave a second keyboard, pointer or resize set answering events.
 const teardown=[]
 const atlas=descent?liveMap($,listen):null
 const mapAlly=()=>scene.userData.partner?.visible?scene.userData.partner.position:null
 function listen(target,type,fn,opts){target.addEventListener(type,fn,opts);teardown.push(()=>target.removeEventListener(type,fn,opts))}
 function destroy(){
  if(vr)return false
  stop()
  for(const off of teardown)off()
  teardown.length=0
  // The touch controls and their canvas live for the page lifetime, so
  // bindTouch's pointer listeners must be released here too; a grounds swap
  // would otherwise stack another input set on the same elements.
  pad?.dispose?.()
  // Reclaim this world's GPU memory on the shared context before the next
  // ground builds; the renderer itself survives for the page lifetime.
  lighting.dispose()
  disposeWorld(scene,rig)
  return true
 }
 const {lights,flamesOut,configureRoutes,colliders,shutters,mounts,weather,lighting,firelight,animate}=cathedral(scene)
 const rig=new T.Scene(),view=new T.PerspectiveCamera(62,1,.01,4),arsenal=catalog.map((_,i)=>weapon(rig,i===1,i===2,false,i)),jab=stakeRig(rig),blade=execution(scene)
 const cane=swordplay(),sword=caneRig(rig)
 const sky=new T.HemisphereLight(0xffedde,0x9b9aaa,1.7);rig.add(sky)
 let rim=new T.DirectionalLight(0xffd5a2,3.9);rim.position.set(-4,6,-4);rig.add(rim)
 let front=new T.DirectionalLight(0xcbd7f3,2.4);front.position.set(3,1,4);rig.add(front)
 const blast=new T.PointLight(0xffae55,0,6),highlight=new T.PointLight(0xff932a,0,4)
 scene.add(blast);rig.add(highlight);highlight.position.set(.16,-.15,-1)
 const weaponMotion=handling(),fx=effects(scene,touch,colliders,sound)
 const inverseEye=new T.Quaternion(),weaponLight=new T.DirectionalLight(0xffdfb1,2.45)
 weaponLight.position.set(-3,1,1);rig.add(weaponLight)
 const hero=cam.position,ray=new T.Ray(),aimDir=new V(),pt=new V(),hitBox=new T.Box3()
 const blood=bloodEffects(scene,touch,hero)
 const keys={},move={x:0,z:0},poolFX=group(scene),breaches=[],traps=[],monsters=[],particles=[]
 let stats,playing=false,frame=0,last=0,yaw,pitch,weaponId,hp,ammo,reserve,trapCount,ads=0,fireWait,reload,swapTime,reloadLength,hitTime,damageTime,messageTime,held=false,aiming=false,pad,hadLock=false,cleared,gameOver,baseFov=71,useAct=0
 let operation=hunts[0],curse,shield=0,revive=0,nextDraw=0
 let bonuses={},guns,loadout,flasks,stab,victim,focus,focusTime
 let firstDraw=true,contextLost=false,frameFailures=0
 let hurtAngle=0,muzzle=0,muzzleMax=1,muzzleSide=false,lastSector=-1,crackle=0
 const barrelMat=std(0x151820,.6),uvMat=lit(0x81eaff)
 const [originX,originZ,maxX,maxZ]=extent,gridW=Math.round((maxX-originX)*2),gridH=Math.round((maxZ-originZ)*2),total=gridW*gridH,dirs=[-1,1,-gridW,gridW,1-gridW,gridW-1,-1-gridW,gridW+1]
 const walkable=new Uint8Array(total),field=new Int16Array(total),queue=new Int32Array(total)
 const sun=daylight(breaches),shade=new Uint8Array(total)
 let cell=-1,revision=0
 function updateShade(path){
  const strip=sun.add(path)
  if(!strip)return
  // Update only cells crossed by this new shaft.
  for(let z=strip.top-.75;z<=strip.bottom+.75;z+=.5)for(let x=strip.left-.75;x<=strip.right+.75;x+=.5){
   const i=idx(x,z)
   if(sun.unsafe(cx(i),cz(i),.39))shade[i]=0
  }
  revision++;cell=-1
 }
 const idx=(x,z)=>clamp(Math.floor((x-originX)*2),0,gridW-1)+gridW*clamp(Math.floor((z-originZ)*2),0,gridH-1)
 const cx=i=>i%gridW*.5+originX+.25,cz=i=>Math.floor(i/gridW)*.5+originZ+.25
 const groundCover=colliders.filter(c=>!c.base)
 function open(x,z,r=.31,walker=null){
  if(x< navclip+r||!inside(x,z))return false
  for(const c of groundCover){
   if(c.raised)continue
   if(walker&&c.locked){
    const axis=c.w<c.d?'x':'z',offset=walker[axis]-c[axis]
    const delta=(axis==='x'?x:z)-walker[axis]
    // Permit entry from the free side and stepping clear of a newly
    // dropped grate, including a hunter exactly on the sector seam.
    if(!(c.locked>>sector(walker.x,walker.z)&1)||delta*(offset<0?-1:1)>=0)continue
   }
   const dx=Math.abs(x-c.x),dz=Math.abs(z-c.z)
   if(c.radius?dx*dx+dz*dz<(c.radius+r)**2:dx<c.w+r&&dz<c.d+r)return false
  }
  return true
 }
 for(let i=0;i<total;i++)walkable[i]=+open(cx(i),cz(i),.32)
 function flow(goal,start=idx(goal.x,goal.z)){
 if(start===cell)return
 cell=start;flood(start,shade,field)
 }
 function flood(start,passable,field){
 field.fill(9999)
 field[start]=0;let n=0,tail=1;queue[0]=start
 while(n<tail){let i=queue[n++];for(let j=0;j<4;j++){let k=i+dirs[j];if(passable[k]&&field[k]===9999){field[k]=field[i]+1;queue[tail++]=k}}}
 }
 function moveBy(p,x,z,r,player=p===hero){
  if(player&&descent&&mission.bound(p===hero?!!huntlink?.replica:!huntlink?.replica))return
  const walker=player?p:null
  if(open(p.x+x,p.z,r,walker))p.x+=x
  if(open(p.x,p.z+z,r,walker))p.z+=z
 }
 function moveHunter(p,x,z,r){
  if(!breaches.length)moveBy(p,x,z,r)
  else{
   if(open(p.x+x,p.z,r)&&sun.retreat(p.x,p.z,p.x+x,p.z))p.x+=x
   if(open(p.x,p.z+z,r)&&sun.retreat(p.x,p.z,p.x,p.z+z))p.z+=z
  }
  // The grid describes both flights in plan. Sample the grade at the
  // accepted step, including when the actor slid along a railing.
  if(p!==hero)p.y=floorY(p.x,p.z)
 }
 function darkGoal(start,p){
  if(shade[start])return start
  let best=Infinity,to=-1
  for(let i=0;i<total;i++)if(shade[i]){
   const cost=(cx(i)-cx(start))**2+(cz(i)-cz(start))**2+.04*((cx(i)-p.x)**2+(cz(i)-p.z)**2)
   if(cost<best){best=cost;to=i}
  }
  return to
 }
 // Follow the gradient past the next half-metre cell to avoid a
 // zigzag on diagonals. Shorten the sightline at masonry or sunlight.
 function lookAhead(p,goal,route,to){
  for(let n=0;n<3&&route[to]>0;n++){
   let next=to,best=Infinity
   for(const dir of dirs){
    const k=to+dir
    if(!shade[k]||route[k]>=route[to])continue
    const cost=route[k]+Math.hypot(cx(k)-goal.x,cz(k)-goal.z)*.09
    if(cost<best){next=k;best=cost}
   }
   if(next===to)break
   const dx=cx(next)-p.x,dz=cz(next)-p.z,count=Math.ceil(Math.hypot(dx,dz)/.19)
   for(let i=1;i<count;i++){
    const x=p.x+dx*i/count,z=p.z+dz*i/count
    if(!open(x,z,.303)||sun.unsafe(x,z,.39))return to
   }
   to=next
  }
  return to
 }
 function navigate(p,goal,distance,e){
  let dx=goal.x-p.x,dz=goal.z-p.z
  const steps=Math.ceil(Math.hypot(dx,dz)/.25)
  for(let j=1;j<=steps;j++){
   const x=p.x+dx*j/steps,z=p.z+dz*j/steps
   if((j===steps||open(x,z,.295))&&!sun.unsafe(x,z,.37))continue
   // Each route stays valid until the goal moves or a new beam opens.
   const start=idx(goal.x,goal.z)
   if(e.routeCell!==start||e.revision!==revision){
    const to=darkGoal(start,p)
    if(to<0)return
    flow(goal,to);e.route??=new Int16Array(total);e.route.set(field);e.routeCell=start;e.revision=revision
   }
   let at=idx(p.x,p.z),best=Infinity,to=at
   if(e.route[at]===0)return
   for(let offset of dirs){
    let k=at+offset
    if(!shade[k]||e.route[k]===9999||!open((p.x+cx(k))*.5,(p.z+cz(k))*.5,.29))continue
    if(sun.unsafe((p.x+cx(k))*.5,(p.z+cz(k))*.5,.29))continue
    let cost=e.route[k]+Math.hypot(cx(k)-goal.x,cz(k)-goal.z)*.09
    if(Math.abs(offset)===gridW-1||Math.abs(offset)===gridW+1)cost+=.34
    if(cost<best){best=cost;to=k}
   }
   if(to===at)return
   // At a tight corner the next cell may be clear from the centre
   // but blocked from one edge. Re-centre before taking an uphill
   // step that would send us straight back on the next frame.
   if(!e.thrall&&e.route[to]>=e.route[at]&&Math.hypot(cx(at)-p.x,cz(at)-p.z)>.02)to=at
   else if(!e.thrall)to=lookAhead(p,goal,e.route,to)
   dx=cx(to)-p.x;dz=cz(to)-p.z;break
  }
  const step=Math.min(1,distance/Math.max(.001,Math.hypot(dx,dz)))
  // Crowd separation can press a thrall closer to a corner than a
  // vampire fits. Keep its normal radius when following a saved trail.
  if(e.thrall)moveBy(p,dx*step,dz*step,.245)
  else moveHunter(p,dx*step,dz*step,.28)
 }
 const grip=grapple(scene),struggle=$('#struggle')
 let nextGrab=0,nextBite=0
 function grab(e){
  const p=e.g.position
  if(gameOver||stab||grip.enemy||flier.attached||stats.time<nextGrab||e.wet||e.stun||e.pin||e.burning||
     dist(hero,p)>1.58||Math.abs(floorY(hero.x,hero.z)-p.y)>.62)return false
  if(cane.blocking&&guarded(hero,yaw,e))return false
  resetInput();stopSpeech();push.reset();reload=swapTime=ads=0
  grip.begin(e,cam,bonuses.struggle);bite(e)
  writeHud('#struggle small','Blood draining')
  writeHud('#struggle strong','Struggle')
  writeHud('#resist',touch?'Tap or hold':'Tap or hold '+key('push'))
  return true
 }
 function bite(e){
  const before=hp
  damage(e,6);e.hp=Math.min(e.maxHp,e.hp+Math.max(0,before-hp))
  grip.bite();sound('bite',e);nextBite=stats.time+.68
 }
 function struggleTick(dt){
  const e=grip.enemy
  if(e&&!gameOver){
   if(grip.effort>=1||e.hp<=0||e.wet||e.pin||e.stun||e.state==='down'){
    const freed=grip.effort>=1
    if(e.hp>0&&e.state!=='down'){
     e.savePose();e.rising=.44;e.state='rush';e.clock=e.duration=2
     e.stun=Math.max(e.stun,1.18+(freed?bonuses.hurl||0:0))
     e.wait=1.5;e.cooldown=3;e.flinch=e.hidden=false
     const p=e.g.position,d=new V().subVectors(p,hero).setY(0).normalize()
     for(let i=0;i<14;i++)moveHunter(p,d.x*.08,d.z*.08,.28)
    }
    if(freed)hp=Math.min(100,hp+(bonuses.wind||0))
    nextGrab=stats.time+10;grip.reset(true);sound('push');sound('thud',e)
   }else if(stats.time>=nextBite)bite(e)
  }
  if(flier.attached)nextGrab=Math.max(nextGrab,stats.time+1.35)
  const pinned=flier.attached||!!grip.enemy
  struggle.hidden=!pinned||!!gameOver
  $('#hud').classList.toggle('grappled',pinned)
  if(pinned)$('#escapeBar').style.transform='scaleX('+(flier.attached?flier.shake:grip.effort)+')'
  return grip.frame(dt,cam,pref.motion)
 }
 let shaking=false
 function shake(held){
  if(held===shaking||held&&!flier.attached)return
  shaking=held
  if(huntlink?.replica)emit('shake',+held)
  else if(held)flier.press()
  else flier.release()
 }
 listen(struggle,'pointerdown',event=>{
  if(!playing||!grip.enemy&&!flier.attached)return
  event.preventDefault();struggle.setPointerCapture?.(event.pointerId)
  if(flier.attached)shake(true);else grip.press()
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(struggle,type,()=>{grip.release();shake(false)})
 let danger=null,streak=0,streakUntil=0
 function damage(e,amount){
  // Harness hook only; shipped code never sets invulnerable.
  if(invulnerable)return
  // Replica tab (co-op): the host resolves all hero damage.
  if(huntlink&&huntlink.replica)return
  if(gameOver||victim||grip.enemy&&grip.enemy!==e)return
  const p=e.g.position
  if(cane.blocking&&guarded(hero,yaw,e)){bladeReward(null,0,8*perk("buckler"));blockImpact();return 0}
  hurtAngle=Math.atan2(p.x-hero.x,hero.z-p.z)
  const collar=grip.enemy===e?(bonuses.shell||0):0
  const hit=incoming(amount,operation.hit*.88**perk("armor"),bonuses,collar)
  const absorbed=Math.min(shield,hit)
  shield-=absorbed
  const lost=Math.min(hp,hit-absorbed)
  hp-=lost
  if(!hp&&revive){
   hp=revive;revive=0;nextGrab=stats.time+4
   if(grip.enemy)e.stun=Math.max(.8,e.stun)
   say('Last rites  ·  Death averted',1.6);sound('bless')
  }else if(absorbed)say('Ward blocked '+absorbed+'  ·  '+shield+' left',.95)
  sound('pain');damageTime=.58
  if(!hp)gameOver=.78
  return lost
 }
 const ally=()=>huntlink?.ally?.()
 function hurtAlly(n,e){
  return huntlink?.hit?.(n,e)||0
 }
 const hunters=hunt({scene,ally,hurtAlly,health:()=>hp,replica:()=>huntlink?.replica,mobile:touch,enemies:monsters,hero,cam,open,moveBy:moveHunter,sun,navigate,colliders,sound,fx,damage,grab,warning:e=>{
  if(e.state!=='ambush'||inAttack(e.cast,hero,hunters.visible))danger=e
 }})
 const wake=bloodWake({hero,ally,visible:hunters.visible,damage,hurtAlly,sound,burst,replica:huntlink?.replica})
 const water=holyWater(scene,colliders,splash,huntlink?.replica)
 const waitingFlasks=[]
 const partnerWater=huntlink&&holyWater(scene,colliders,p=>partnerDamage(()=>splash(p,true)),huntlink.replica)
 if(partnerWater)for(const pool of partnerWater.pools)pool.guest=true
 const pools=partnerWater?[...water.pools,...partnerWater.pools]:water.pools
 function partnerDamage(resolve){
  if(!huntlink?.credit)return resolve()
  const before=stats.thralls
  const result=resolve()
  huntlink.credit.thralls+=stats.thralls-before
  stats.thralls=before
  return result
 }
 const hearing=acoustics(cam,hunters)
 // The second seat, in one accessor: the horde hunts it and the halls
 // answer it, so a two-head hunt can never disagree with itself.
 const horde=thralls({scene,shielded:e=>mission.shielded?.(e),mobile:touch,replica:huntlink?.replica,hero,groundCover,open,walkable,idx,cx,cz,dirs,flood,moveBy,navigate,visible:hunters.visible,damage,
  sound,burst,blood,say,breaches,water:{pools},feedback:trauma,traps,trigger:triggerTrap,
  // Co-op two-heads: ally/hurtAlly/pressure stay undefined solo (huntlink
  // absent) and the horde behaves exactly as it always has.
  ally,
  hurtAlly:(e,n)=>huntlink&&huntlink.hit&&huntlink.hit(n,e),
  pressure:huntlink&&huntlink.pressure,
  onKill(e,guestPool){
   mission.slay?.(e.g.position,e)
   if(guestPool&&huntlink?.credit)huntlink.credit.thralls++
   else stats.thralls++
   streak=stats.time<streakUntil?streak+1:1
   streakUntil=stats.time+1.35
   stats.bestStreak=Math.max(stats.bestStreak,streak)
  }})
 function useGear(){
  if(playing&&hp>0&&!gameOver&&!stab&&!victim&&gear.use()){
   emit('tool',loadout.tool,...cam.getWorldDirection(new V()).toArray())
   stats.gadgets++
   if(!huntlink?.replica&&bonuses.respite)hp=Math.min(100,hp+bonuses.respite)
  }
 }
 const arts=skillEffects(scene),hostile=covenFX(scene)
 const makePush=origin=>shove({hero:origin,radius:()=>2.35+.75*perk("ram"),enemies:monsters,horde,hunters,moveBy,sound,show:arts.show})
 const push=makePush(hero)
 const guestEye=huntlink&&!huntlink.replica?new V():null
 const guestPush=guestEye&&makePush(guestEye)
 let guestPushBuffer=0
 function crouch(){
  if(!gameOver&&!stab)stride.toggle()
 }
 const axisX=()=>+!!keys[binds.right]-!!keys[binds.left]+move.x
 const axisZ=()=>+!!keys[binds.back]-!!keys[binds.forward]+move.z
 function bash(guardCombo=false){
  if(gameOver||stab||grip.enemy||flier.attached)return
  if(cane.equipped&&!guardCombo){
   const x=axisX(),z=axisZ()
   if(Math.hypot(x,z)>.1){
    if(stride.dodge(x,z,yaw))emit('dodge')
    return
   }
  }
  if(cane.action||!push.start())return
  if(cane.equipped)cane.shove=.44
  if(huntlink?.replica)huntlink.push=true
  else {emit('push');mission.parry?.(hero,yaw);flier.shove(hero)}
  aiming=false;syncAim()
 }
 // World-build hook (branch endgame): a mission takes a solid out of the
 // live hall, or drops one in. Movement and the nav grid read the two
 // collider lists, the crowd's routes re-flood on the revision bump, and
 // the hunters rebuild their own filtered views. Precomputed bounds — bolt
 // backing, flask sweeps, sight boxes — share solidBox's routeBox, so a
 // fallen pier stops blocking light and line of sight in the same frame.
 function reshape(test,added=[],changed=[]){
  const gone=test?colliders.filter(test):[]
  for(const c of gone){
   for(const list of [colliders,groundCover]){const i=list.indexOf(c);if(i>=0)list.splice(i,1)}
   if(c.routeBox)c.routeBox.makeEmpty()
  }
  for(const c of added){
   const w=c.radius||c.w,d=c.radius||c.d
   c.routeBox=(c.routeBox??new T.Box3()).set(
    new V(c.x-w,c.low??c.base??0,c.z-d),new V(c.x+w,c.h,c.z+d))
   colliders.push(c)
   if(!c.base)groundCover.push(c)
  }
  if(gone.length||added.length){
   for(let i=0;i<total;i++)walkable[i]=+open(cx(i),cz(i),.32)
  }
  for(const c of changed){
   for(let x=c.x-c.w-.5;x<=c.x+c.w+.5;x+=.25)for(let z=c.z-c.d-.5;z<=c.z+c.d+.5;z+=.25){
    const i=idx(x,z)
    walkable[i]=+open(cx(i),cz(i),.32)
   }
  }
  if(gone.length||added.length||changed.length){
   markerCell=-1
   hunters.rebuild();horde.rebuild()
  }
  shade.set(walkable);cell=-1;revision++
  if(breaches.length)for(let i=0;i<total;i++)if(shade[i]&&sun.unsafe(cx(i),cz(i),.39))shade[i]=0
  return gone
 }
 // The rite hardware answers to either living seat (co-op polish item 1):
 // `ally` above is one accessor, shared with the horde, so both agree.
 const baseMission=(descent?descentRun:builtAs==='graveyard'?graveRites:builtAs==='abbessberg'?vaultRites:builtAs==='choir'?capstone:ritual)({scene,hero,lights,flamesOut,arsenal,gun:()=>cane.equipped?5:weaponId,navigate,view:()=>({yaw,pitch}),health:()=>hp,enemies:monsters,shutters,stats:()=>stats,sound,say,burst,fx,damage,hunters,horde,ally,open,reshape,colliders,wound,huntlink,squads:()=>({flier,cult}),hdr:builtAs==='choir'&&!touch&&renderer.extensions?.has('EXT_color_buffer_float'),bless(heal,ward){
  hp=Math.min(100,hp+heal);shield=Math.max(shield,Math.min(49,ward))
  huntlink?.heal?.(heal);huntlink?.ward?.(Math.min(49,ward))
 },pushLabel:()=>touch||vr?'Push':key('push'),restore(cache=false){
  if(huntlink?.replica)return
  restoreSupplies(cache)
  hp=Math.min(100,hp+45)
  if(huntlink?.credit){huntlink.heal(45);emit('supplies',+cache)}
 }})
 function restoreSupplies(cache){
  if(cache)gear.resupply()
  flasks=4
  for(const id of [loadout.primary,loadout.secondary])reserve[id]+=Math.ceil(guns[id].stock*.25)
 }
 const mission=descent?baseMission:pilgrimage({scene,hero,ally,horde,hunters,stats:()=>stats,collectSeal,refill:()=>cases.refill(),burst,sound,say,huntlink},baseMission,builtAs)
 let viewportHeight=0
 function resize(){
 if(vr||renderer.xr?.isPresenting)return
 const bounds=$('#world').getBoundingClientRect()
 const w=bounds.width||innerWidth,h=bounds.height||innerHeight,aspect=w/h
 viewportHeight=h
 const cap=Math.sqrt((touch?850000:4300000)/(w*h))
 renderer.setPixelRatio(Math.min(devicePixelRatio,Number(pref.quality),cap))
 renderer.setSize(w,h,false)
 lens.resize(w*renderer.getPixelRatio(),h*renderer.getPixelRatio())
 cam.aspect=view.aspect=aspect
 baseFov=touch?clamp(71+Math.max(0,1-aspect)*68,71,109):71
 cam.fov=baseFov-ads*24
 view.fov=touch?clamp(62+Math.max(0,1-aspect)*45,62,88):62
 cam.updateProjectionMatrix();view.updateProjectionMatrix()
 pad?.resize()
 }
 listen(globalThis,'resize',resize);resize()
 function makeEnemy(i,lord){
  const enemy=vampire(scene,i,lord)
  enemy.g.traverse(o=>{
   if(o.castShadow)o.layers.enable(3)
   if(touch)o.castShadow=false
  })
  return {...enemy,id:i}
 }
 for(let i=0;i<8;i++)monsters.push(makeEnemy(i,0))
 const bosses=[monsters[7]]
 // Keep reinforcements out of the seven original seal and ward slots.
 // Reuse their rigs only after the previous death animation has finished.
 const perk=k=>mission.perks?.[k]||0
 const scouts=descent||builtAs==='choir'?[]:[5,2].map((route,i)=>{
  const e=makeEnemy(route,0)
  e.id=i+8;e.patrolId=route;e.g.visible=false;e.hp=e.death=0
  return e
 })
 function reinforce(x,z,e=scouts.find(m=>!m.hp&&m.death<=0&&m!==victim)){
  if(!e)return false
  if(!monsters.includes(e))monsters.push(e)
  e.g.position.set(x,floorY(x,z),z);e.g.visible=true;e.g.scale.setScalar(1);e.burn.visible=false
  const maxHp=Math.round((e.patrolId===5?85:105)*operation.hp)
  Object.assign(e,{hp:maxHp,maxHp,kind:e.patrolId===5?'Ravager':'Stalker',death:0,active:true,
   anim:stats.time,speed:rand(1.61,1.92),stun:0,burning:0,struck:false})
  hunters.reset(e)
  hunters.track(e,hero)
  sound('stalk',e)
  return true
 }
 const wingEye=new V()
 const flier=fledglingHunt({scene,capacity:descent?5:3,mobile:touch,replica:huntlink?.replica,open,visible:hunters.visible,
  navigate,sun,sound,say,burst,fx,health:()=>Math.round(22*operation.hp),
  heading:seat=>seat===1?yaw:ally()?.yaw,
  targets(){
   const a=ally()
   return [hp>0&&!gameOver&&!victim&&!stab&&!grip.enemy?hero:null,
    a?.hp>0?wingEye.set(a.x,floorY(a.x,a.z)+1.65,a.z):null]
  },
  drain(seat,n){
   if(seat===1)damage(flier,n)
   else hurtAlly(n)
  },
  onLatch(){
   resetInput();stopSpeech();push.reset();reload=swapTime=ads=0
   writeHud('#struggle small','Fledgling')
   writeHud('#struggle strong','Shake off')
   writeHud('#resist',touch?'Tap or hold':'Tap or hold Space')
  }
 })
 const cult=descent||builtAs==='abbessberg'?cultists({scene,sites:descent?rifleSites:null,hero,ally,open,visible:hunters.visible,
  damage,hurtAlly,sound,burst,fx,colliders,replica:huntlink?.replica}):null
 const waves=incursions({flier,hero,cam,monsters,horde,ally,visible:hunters.visible,open,walkable,
  idx,cx,cz,flood,sun,reinforce,sound,say,pressure:huntlink?.pressure})
 const cases=supplies({scene,hero,walkable,idx,cx,cz,flood,open,visible:hunters.visible,sound,say})

 const gear=gadgets({show:arts.show,scene,hero,cam,keyHint:()=>key('gadget'),monsters,horde,hunters,open,sound,say,heal(n){if(!huntlink?.replica)hp=Math.min(100,hp+n)}})
 const partnerEye=new V(),forward=new V(0,0,-1),partnerCam=new T.Camera()
 let partnerGearId=-1
 const partnerGear=huntlink&&gadgets({remote:true,show:arts.show,scene,hero:partnerEye,cam:partnerCam,monsters,horde,hunters,open,
  sound:type=>sound(type,partnerEye),say(){},heal:n=>huntlink.heal?.(n)})
 const stride=movement({hero,moveBy,gear,horde,hunters,sound,controls})
 for(let i=0;i<(huntlink?6:3);i++){
 let g=group(scene);cyl(g,barrelMat,0,.044,0,.195,.234,.082);cyl(g,uvMat,0,.091,0,.16,.16,.02);cyl(g,barrelMat,0,.106,0,.12,.12,.02)
 for(let j=0;j<4;j++)box(g,uvMat,Math.cos(j*PI/2)*.079,.121,Math.sin(j*PI/2)*.079,.021,.012,.021)
 let a=mesh(g,new T.RingGeometry(.59,.607,56),uvMat,0,.024,0);a.rotation.x=-PI/2;pool(g,0,0,2,2,0x38baff,.77);glow(g,0,.15,0,0x5bcfff,1.05,.65)
 const spikes=group(g),oak=std(0x996639,.3,.65)
 for(let i=-1;i<=1;i++)cyl(spikes,oak,i*.105,.23,0,.003,.05,.35)
 traps.push({g,spikes,active:false,guest:i>=3})
 }
 const puff=new T.IcosahedronGeometry(1),colors=[0xffaf3a,0x8a1209,0x7deaff,0xff6c14,0x643823,0xb6ada3].map(lit)
 colors[0].color.multiplyScalar(3.7)
 for(let i=0;i<(touch?78:210);i++){let o=mesh(scene,puff,colors[0]);o.visible=false;particles.push({o,v:new V(),life:0})}
 rig.userData.flare=fx.flare
 const barrel=rig.userData.barrel=new T.Vector3()
 const port=new V(),crown=new V(),heat=catalog.map(()=>0)
 let spent=0
 // The view model has its own field of view. Transfer its projected point
 // into the world lens before releasing smoke, tracers or brass.
 function gunPoint(out,local=out){
  if(out!==local)out.copy(local)
  arsenal[weaponId].g.localToWorld(out)
  if(!vr){
   const ratio=view.projectionMatrix.elements[5]/cam.projectionMatrix.elements[5]
   out.x*=ratio;out.y*=ratio
   out.multiplyScalar(.61).applyQuaternion(cam.quaternion).add(hero)
  }
  return out
 }
 function ejectDrum(){
  const mag=arsenal[3].magazine
  while(spent>0){
   port.copy(arsenal[3].cases[--spent].position).applyQuaternion(mag.quaternion).add(mag.position)
   fx.eject(gunPoint(port),vr?.rayRotation||cam.quaternion,3)
  }
 }
 const vertical=new V(0,1,0)
 let pIdx=0
 function burst(p,kind,n=16,strength=1){
 for(let i=0;i<n;i++){let a=particles[pIdx++%particles.length];a.o.visible=true;a.o.position.copy(p);a.o.material=colors[kind===3&&i%2?0:kind];a.life=a.max=rand(.17,.74)
 a.size=kind===1?rand(.004,.017):rand(.007,.032);a.o.scale.setScalar(a.size);a.v.set(rand(-1,1),rand(.1,2.4),rand(-1,1)).multiplyScalar(strength);a.gravity=kind===3?-1.8:7
 a.kind=kind
 if(kind===0)a.o.quaternion.setFromUnitVectors(vertical,a.v.clone().normalize())
 }
 }
 // Each guard can leave one seal. Pickups and the cache reward are
 // shared objectives. Only the host decides which seals have been taken.
 const drops=Array.from({length:7},()=>{
  const root=group(scene),coin=group(root)
  const rim=lit(0xffbc46),face=std(0x53231a,.45,.36)
  mesh(coin,new T.TorusGeometry(.155,.017,6,24),rim)
  cyl(coin,face,0,0,0,.149,.149,.035,24).rotation.x=PI/2
  box(coin,rim,0,0,0,.028,.218,.044)
  box(coin,rim,0,.03,0,.128,.026,.044)
  glow(root,0,0,0,0xffb233,1.24,1.42,.56)
  pool(root,0,0,.92,.92,0xffa030,.48,-.67)
  root.visible=false
  return {root,coin}
 })
 const sealEye=new V()
 function updateSeals(){
  const partner=ally()
  for(const {root,coin} of drops){
   if(!root.visible)continue
   const p=root.position
   coin.rotation.y=stats.time*2.45
   coin.position.y=.072*Math.sin(stats.time*3.7+p.x)
   if(huntlink?.replica)continue
   const near=v=>v&&!v.down&&dist(v,p)<1.65&&Math.abs(v.y-p.y)<2&&hunters.visible(sealEye.copy(v),p)
   if(!near(hero)&&!near(partner))continue
   root.visible=false
   collectSeal()
  }
 }
 function collectSeal(){
  stats.seals++
  hp=Math.min(100,hp+(bonuses.dressing||0))
  if(huntlink?.credit)huntlink.heal(huntlink.guestBonuses().dressing||0)
  sealNotice()
 }
 function sealNotice(){
  sound('bless')
  if(descent)return say(stats.seals===3?'Three seals  ·  Crown open':'Seal claimed  ·  Choose a relic',2)
  say(stats.seals===3?'Named weapon secured  ·  Extract to keep it':'Gold seals  ·  '+stats.seals+(stats.seals<3?' / 3':'')+'  ·  $'+20*stats.seals+' on escape',1.8)
 }
 function trapAt(x,z,guest=false,type=loadout.trap){
 const a=traps.find(t=>t.guest===guest&&!t.active);if(!a||!open(x,z,.15))return false
 a.g.position.set(x,floorY(x,z),z);a.g.visible=a.active=true;a.spikes.visible=!!type;if(!guest)trapCount--;return true
 }
 function deploy(){
 if(gameOver||stab)return
 if(!trapCount)return say('No traps left')
 let x=hero.x-Math.sin(yaw)*1.5,z=hero.z-Math.cos(yaw)*1.5
 if(traps.some(t=>t.active&&dist(t.g.position,{x,z})<1)||!open(x,z,.15))return say('Find clear ground')
 if(huntlink?.replica){
  if(!hp)return
  trapCount--
 }else if(!trapAt(x,z))return say('Find clear ground')
 emit('trap',Number(loadout.trap),x,z)
 sound('ui');say(snares[loadout.trap].name+' armed')
 }
 function say(msg,d=1.45){$('#notice').textContent=msg;messageTime=d}
 function resetInput(){atlas?.expand(false);shake(false);grip.release();for(let k in keys)keys[k]=false;move.x=move.z=0;move.sprint=false;stride.stop();held=aiming=false;cane.cancel();pad?.reset();syncAim()}
 function syncAim(){if(touch)$('#aim').setAttribute('aria-pressed',String(cane.equipped?cane.guard:aiming))}
 function lock(){
 if(vr||touch||document.pointerLockElement===canvas||!canvas.requestPointerLock)return
 try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 function pauseMessage(text){
  const node=$('#pauseStatus')
  if(!node)return
  node.hidden=!text;node.textContent=text
 }
 function resume(){
  if(contextLost)return
  pauseMessage('');frameFailures=0;audioWarning=false
  resetInput();gear.hud()
  if(!touch){
   writeHud('#trapKey',key('trap'));writeHud('#waterKey',key('water'));writeHud('#toolKey',key('gadget'))
   $('#trapIcon').setAttribute('href',loadout.trap?'#stakeIcon':'#mineIcon')
   $('#toolIcon').setAttribute('href','#item'+loadout.tool)
  }
  playing=true;last=performance.now();cancelAnimationFrame(frame)
  if(vr){renderer.xr.setAnimationLoop(loop);return}
  resize();lock();frame=requestAnimationFrame(loop)
 }
 function stop(){if(vr){vr.stop();vr=null}stopSpeech();hearing.reset();playing=false;cancelAnimationFrame(frame);resetInput();hadLock=false;if(document.pointerLockElement===canvas)document.exitPointerLock()} function pause(){
  if(!playing)return
  stop()
  const ms=mission.state
  const flags=descent?ms.required.map((_,i)=>mission.claimed(i)):mission.flags?.()||[]
  const checklist=ms.required.map((id,i)=>(flags[i]?'✓ ':'◇ ')+rites[id].label)
  if(ms.echo?.done)checklist.push('✓ '+ms.echo.title)
  if(ms.journey)checklist.push((ms.journey.locked?'◇ ':'✓ ')+ms.journey.title)
  $('#checklist').textContent=[...checklist,ms.awakened?monsters[7].kind:'Lord unknown'].join('   /   ')
  $('#checklist').textContent+='  /  '+operation.rank+' · '+bountyText(operation,stats)+' · Exit via '+operation.exitName
  if(curse)$('#checklist').textContent+='  /  '+curse.name+' · '+curse.hint
  if(descent)$('#checklist').textContent+='  /  '+mission.summary()
  else if(mission.mother)$('#checklist').textContent+='  /  '+mission.goal()[0]
  else $('#checklist').textContent+='  /  Gold seals '+stats.seals+(stats.seals<3?' of 3':' · Named weapon')
  $('#fieldMap').innerHTML=diagram({hero,yaw,ally:mapAlly(),enemies:cult?[...monsters,...cult.members]:monsters,traps,breaches,mission:mission.state,gear,drops,supplies:cases.sites});onPause()
 }
 // Three restores its WebGL state before our restoration listener runs.
 // Keep the simulation stopped until the player explicitly resumes.
 listen(canvas,'webglcontextlost',event=>{
  event.preventDefault()
  contextLost=true
  pause()
  $('#resume').disabled=true
  pauseMessage('Graphics interrupted. Waiting for the display to recover…')
 })
 listen(canvas,'webglcontextrestored',()=>{
  contextLost=false
  renderer.shadowMap.needsUpdate=true
  $('#resume').disabled=false
  pauseMessage('Graphics restored. Resume to continue your assault.')
 })
 function start(entry,load,placed,progress){
  useBuilding(builtAs)
 $('#runMap').hidden=!descent
 $('#runKey').hidden=!descent
 $('#campaignKey').hidden=descent
 if(contextLost){onPause();return}
 stop()
 flier.reset();grip.reset();nextGrab=0;struggle.hidden=true;$('#hud').classList.toggle('grappled',false)
 hostile.reset();arts.reset();fx.reset();blood.reset();weaponMotion.reset();danger=null;lastSector=-1;crackle=0
 streak=streakUntil=0;markerCell=-1
 for(const d of drops)d.root.visible=false
 stats={escaped:false,seals:0,gadgets:0,thralls:0,bestStreak:0,stake:0,downs:0,shots:0,hits:0,heads:0,kills:0,sun:0,trap:0,holes:0,time:0};useAct=0;hero.set(entry[0],1.65+floorY(...entry),entry[1]);yaw=entry[0]>23?0:entry[0]>10?.21:entry[0]*.029;pitch=.003;hp=100
 $('#boss').classList.toggle('den',!!mission.mother)
 if(mission.mother){pitch=.133;yaw=Math.atan2(hero.x,hero.z+12)}
 if(builtAs==='abbessberg'||builtAs==='graveyard'){
  const door=entries.findIndex(([x,z])=>x===entry[0]&&z===entry[1])
  yaw=(builtAs==='graveyard'?graveYaw:vaultYaw)[door]??yaw
  if(builtAs==='graveyard'||door===greatAisle)pitch=.13
 }
 cleared=gameOver=false;loadout=kit(load);guns=armory(loadout);bonuses=load.bonuses||{};gear.reset(loadout.tool,bonuses.duration)
 if(partnerGear){partnerGear.reset(0);partnerGearId=-1;partnerWater.reset();waitingFlasks.length=0}
 for(const [i,item] of arsenal.entries()){
  item.fitAttachment(loadout.primary===i?loadout.modified:false)
  item.feed=0
 }
 ammo=guns.map(g=>g.cap);reserve=guns.map(g=>Math.ceil(g.stock*(1+(bonuses.extraAmmo||0)/100)));weaponId=loadout.primary;trapCount=3
 cane.cancel();cane.equipped=sword.g.visible=false
 push.reset();guestPush?.reset();guestPushBuffer=0
 blade.reset();jab.g.visible=false;water.reset();flasks=4;victim=focus=null;focusTime=stab=arsenal[2].pump=0
 stride.reset();ads=fireWait=reload=swapTime=hitTime=damageTime=messageTime=muzzle=0
 if(touch)renderer.shadowMap.needsUpdate=true
 for(let a of shutters)setPanel(a,true)
 for(let a of breaches){a.g.traverse(o=>{if(o.isMesh||o.isSprite){if(o.isMesh&&o.geometry.type!=='PlaneGeometry')o.geometry.dispose();o.material.dispose()}});a.g.removeFromParent()}
 if(configureRoutes(load.contract?.seed))for(let i=0;i<total;i++)walkable[i]=+open(cx(i),cz(i),.32)
 breaches.length=0;sun.clear();shade.set(walkable);cell=-1;revision++
 for(let a of traps){a.g.visible=a.active=false;a.spikes.visible=!!loadout.trap}
 spent=0;heat.fill(0);barrel.z=0;for(let a of particles){a.life=0;a.o.visible=false}
 if(!huntlink?.replica)for(let [x,z] of placed)trapAt(x,z)

 const contract=load.contract||rollContract(mission.state.required?mission.state:null,Math.random,builtAs,huntlink?1:0)
 stats.focus=load.focus??0
 stats.level=hunts[contract.level]?contract.level:0
 operation=huntStage(builtAs,stats.level);cult?.reset(operation.hp);shield=bonuses.startShield||0;nextDraw=0;revive=bonuses.revive||0
 for(const e of monsters.splice(8)){
  e.g.visible=e.burn.visible=e.flock.cloud.visible=false
  e.hp=e.death=0
 }
 monsters[7].g.visible=false
 if(monsters[7].flock)monsters[7].flock.cloud.visible=false
 monsters[7]=bosses[contract.lord]??=makeEnemy(7,contract.lord)
 const lord=lords[contract.lord]
 for(let [i,e] of monsters.entries()){
 let [x,z]=i===7?operation.boss:spawns[i];e.g.position.set(x,floorY(x,z),z);e.g.visible=true;e.g.scale.setScalar(1);e.g.rotation.y=0;e.burn.visible=false;e.struck=false
 const elder=i===3||i===7,maxHp=Math.round(i===7?lord.hp*operation.bossHp:(elder?145:100)*operation.hp)
 Object.assign(e,{hp:maxHp,maxHp,kind:i===7?lord.name:elder?'Elder':i===4?'Shadow':i%2?'Ravager':'Stalker',active:false,stun:0,death:0,anim:i*3,speed:rand(1.38,1.88),burning:0})
 hunters.reset(e)
 }
 curse=curseFor(contract)
 wake.reset(curse,builtAs)
 const partnerModel=huntlink?.prepare?.(scene,arsenal)
 const companion=partnerModel?.userData.gear
 if(companion)companion.onReload=(id,before,after)=>{
  // The initial action arrives on the reliable channel. Remaining
  // clicks follow the same progress thresholds as the local weapon.
  const cues=reloadCues[id]
  for(let i=1;i<cues.length;i++){
   const [phase,cue]=cues[i]
   if(before<phase&&phase<=after)sound(cue,companion.muzzle(new V()))
  }
 }
 lighting.prepare()
 mission.reset({...contract,kitKey:load.kitKey,level:stats.level,seats:huntlink?2:1});stats.boss='Unknown lord';horde.reset(stats.level,curse);hunters.quiet()
 waves.reset()
 cases.reset({guns,loadout,reserve,gear,bonus:bonuses.extraAmmo||0,water:()=>flasks,addWater:n=>flasks+=n,
  trap:()=>trapCount+traps.filter(t=>t.active&&t.guest===!!huntlink?.replica).length,addTrap:()=>trapCount++})
 $('#directives').textContent=contract.required.map((id,i)=>'0'+(i+1)+'   '+rites[id].label).join('\n')
 $('#notice').textContent='';$('#marker').style.opacity='0';$('#hurt').style.opacity=0
 if(curse)say(curse.name+'  ·  '+curse.hint,4)
 cam.rotation.set(pitch,yaw,0,'YXZ');updateHud()
 const launch=()=>load.xrSession?enterVR(load.xrSession):resume()
 const ready=()=>load.standby?launch:launch()
 if(progress&&renderer.compileAsync){
  resize()
  for(const [i,item] of arsenal.entries())item.g.visible=i===weaponId
  hostile.prepare();fx.prepare?.(renderer)
  // Upload the hidden ambusher and partner before their first appearance.
  flier.g.position.set(hero.x-Math.sin(yaw),hero.y,hero.z-Math.cos(yaw))
  flier.g.visible=true
  if(partnerModel){
   partnerModel.position.set(hero.x-2*Math.sin(yaw),floorY(hero.x,hero.z),hero.z-2*Math.cos(yaw))
   partnerModel.visible=true
  }
  return lens.prepare(scene,cam,rig,view,progress,()=>weather(renderer,0,hero,false,sound))
   .finally(()=>{flier.g.visible=false;if(partnerModel)partnerModel.visible=false}).then(ready)
 }
 return ready()
 }
 async function enterVR(session){
  // Prime the storm's separate shadow texture before Three owns the headset framebuffer.
  weather(renderer,0,hero,false,sound)
  vr=tracked??=headset(renderer,scene,rig,arsenal,pref)
  try{
   await vr.enter(session,yaw,()=>{vr=null;pause()})
   if(vr)resume()
  }catch(e){vr=null;throw e}
 }
 function swap(){
  if(cane.equipped)change(loadout.primary)
  else if(weaponId===loadout.primary)change(loadout.secondary)
  else change(loadout.primary,!vr)
 }
 function change(n,equip=false){
  if(gameOver||stab||equip&&vr||n!==loadout.primary&&n!==loadout.secondary)return
  if(equip===cane.equipped&&(equip||n===weaponId))return
  cane.cancel();cane.equipped=equip
  if(!equip)weaponId=n
  muzzle=reload=0;swapTime=.36*.55**perk('swap')*(1-(bonuses.swap||0)/100)
  fireWait=.32;held=aiming=false;syncAim();sound(equip?'drawSword':'ui')
 }
 function reloadNow(){
 if(vr)return
 let id=weaponId;if(cane.equipped||stab||reload>0||ammo[id]===guns[id].cap||!reserve[id]||gameOver)return
 const speed=(bonuses.reload||0)+(gear.left?bonuses.surge||0:0)+(aiming?bonuses.steady||0:0)
 reload=reloadLength=guns[id].reload/(1+.2*perk("reload"))*(1-speed/100);emit('reload',id)
 }
 function kill(e,how,partner=false){
 if(e.hp<=0)return
 wake.kill(e.g.position)
 e.hp=0;e.death=1.06;e.savePose();e.burn.visible=how==='sun'
 if(!partner){stats.kills++;stats[how]++}
 if(descent)mission.defeated(e)
 else if(drops[e.id]&&!huntlink?.replica){
  const {root}=drops[e.id],{x,z}=e.g.position
  root.position.set(x,floorY(x,z)+.69,z)
  root.visible=true
 }
 if(how==='stake'&&!partner){
  hp=Math.min(100,hp+15+(bonuses.heal||0))
  shield=Math.max(shield,(bonuses.reprisal||0)+(bonuses.strike||0))
  if(bonuses.signatures?.[weaponId]==='choir'){
   const rounds=Math.min(guns[weaponId].cap-ammo[weaponId],reserve[weaponId])
   ammo[weaponId]+=rounds;reserve[weaponId]-=rounds
  }
  if(bonuses.recycle&&stats.stake%bonuses.recycle===0)gear.resupply()
 }
 e.flock.cloud.visible=false;e.g.visible=true
 e.lastPose=e.g.quaternion.clone();e.lastHeight=e.g.position.y
 const p=how==='stake'&&!partner?blade.heart:e.torso.getWorldPosition(new V())
 burst(p,how==='sun'?3:1,42,1.6)
 if(how!=='sun')blood.hit(p,vTarget.subVectors(p,hero),1.52)
 if(how==='stake'){burst(p,3,12,.75);fx.smoke(p,.53,0x7d2c1e,.48)}
 sound(e.burn.visible?'burn':'stake',e)
 sound(e.burn.visible?'sear':'death',e)
 if(e.id===7&&!huntlink?.replica){stats.bossSlain=true;mission.escaped()}
 if(partner||descent&&(e.id<3||e.id===7))return
 say(({sun:'Sunlight',trap:'Stake trap',stake:'Staked'})[how]+'  ·  '+stats.kills+' slain',1.1)
 if(operation.bounty===how&&stats[how]===operation.goal)say('Bounty met  ·  Extract for bonus gear',2.2)
 }
 function breach(a){
 if(!a.part.visible)return
 setPanel(a,false);if(touch)renderer.shadowMap.needsUpdate=true;let g=group(poolFX)
 const path=lightPath(a.y,a.z,colliders,a.x)
 if(descent){
  g.position.set(path.x0,path.ground,path.z0)
  g.rotation.y=Math.atan2(-path.dz,path.dx)
 }
 sunlight(g,path,1);breaches.push({g,...path});updateShade(path);stats.holes++
 const debris=t=>g.localToWorld(new V(path.start+t,path.y,path.z))
 burst(debris(.18),4,28,2.5);burst(debris(.26),0,24,2)
 sound(a.stone?'impact':'timber');sound('burn');say('Sunlight breached the wall')
 }
 // Continue the actual shot through the struck body part. The closest
 // piece of scenery wins, so furniture cannot act as a wall behind it.
 const pinRay=new T.Ray(),anchorHit=new V()
 const backing=colliders.map(c=>({
  box:solidBox(c),
  solid:c.kind==='wall'
 }))
 for(const box of mounts)backing.push({box,solid:true})
 // The same panel bounds drive both the initial hit and the follow-through.
 for(const panel of shutters){
  const {stone,y,z}=panel
  const center=new V(panel.x??(stone?-9.87:-9.93),y,z)
  const half=stone?new V(.226,.41,.602):new V(.095,.457,.496)
  if(panel.dz)half.set(.496,.457,.095)
  panel.bounds={center,half}
  backing.push({box:new T.Box3(center.clone().sub(half),center.clone().add(half)),solid:true,panel})
 }
 function supportBehind(origin,direction,reach){
  pinRay.set(origin,direction)
  let anchor=null
  for(const c of backing){
   if(c.panel&&!c.panel.part.visible)continue
   if(!hitSolid(pinRay,c.box,anchorHit))continue
   const gap=origin.distanceTo(anchorHit)
   if(gap>reach)continue
   reach=gap
   anchor=c.solid?c:null
  }
  return anchor
 }
 function boltAnchor(e,point){
  // A hanging vampire's chest can be well below its feet. Check the
  // actual handhold when the shot pushes it into the supporting plane.
  if((e.state==='ceiling'||e.state==='wall'||e.state==='warn')&&aimDir.dot(e.normal)<-.1){
   const start=e.g.position.clone().addScaledVector(e.normal,.4)
   const contact=supportBehind(start,e.normal.clone().negate(),.95)
   if(contact)return contact
  }
  return supportBehind(point,aimDir,1)
 }
 const columnNormal=new V()
 const sphere=new T.Sphere()
 // All weapon types use these same live volumes. Include only the active
 // step of a rite, never relic pickups or the art of a spent target.
 function objectives(visit){
  if(mission.bell)visit(mission.bell,.78,.78,.79,mission)
  for(const t of mission.targets)if(t.g.visible&&(!t.sentry||t.hp)){
   if(t.muzzle)visit(t.muzzle,.221,.24,.235,t)
   if(t.bounds)visit(t.g.position,...t.bounds,t)
   else visit(t.g.position,.48,.53,.48,t)
  }
  for(const t of mission.echo?.targets||[])if(t.g.visible)visit(t.g.position,.84,.85,.84,t,'iron')
  const lamp=mission.trial?.target
  if(lamp?.g.visible)visit(lamp.g.position,.43,.54,.43,lamp,'iron')
  for(const a of shutters)if(a.part.visible){
   const {center,half}=a.bounds
   visit(center,half.x,half.y,half.z,null,null,a)
  }
 }
 function aimHit(dispersion=0,origin=vr?.origin||hero,direction=null,shooter){
 const orientation=vr?.rayRotation||cam.quaternion
 if(direction)aimDir.fromArray(direction).normalize()
 else if(vr)aimDir.set(0,0,-1).applyQuaternion(orientation)
 else cam.getWorldDirection(aimDir)
 if(dispersion>0){
  const angle=Math.random()*PI*2,r=Math.sqrt(Math.random())*dispersion
  aimDir.add(new V(r*Math.cos(angle),r*Math.sin(angle),0).applyQuaternion(orientation)).normalize()
 }
 ray.set(origin,aimDir)
 let best=60,target=null,part=null,zone=null,bone=null,surface='stone',normal=new V(0,1,0)
 function test(x,y,z,w,h,d,e,kind){
 hitBox.min.set(x-w,y-h,z-d);hitBox.max.set(x+w,y+h,z+d)
 if(ray.intersectBox(hitBox,pt)){let l=origin.distanceTo(pt);if(l<best){best=l;target=e;part=null;surface=kind==='iron'||kind==='fence'||kind==='niches'?'iron':
   kind==='tree'||kind==='bench'||kind==='crate'||kind==='pew'||kind==='confessional'?'wood':'stone'
 const u=Math.abs((pt.x-x)/w),v=Math.abs((pt.y-y)/h),q=Math.abs((pt.z-z)/d)
 normal.set(0,0,0)
 if(u>v&&u>q)normal.x=Math.sign(pt.x-x)
 else if(v>q)normal.y=Math.sign(pt.y-y)
 else normal.z=Math.sign(pt.z-z)}}
 }
 for(let i=0;i<colliders.length;i++){
  const c=colliders[i],low=c.low??c.base??0
  if(c.raised)continue
  if(!c.sections)test(c.x,(c.h+low)*.5,c.z,c.w,(c.h-low)*.5,c.d,null,c.kind)
  else if(hitSolid(ray,backing[i].box,pt,columnNormal)&&origin.distanceTo(pt)<best){
   best=origin.distanceTo(pt);target=part=null;normal.copy(columnNormal);surface='stone'
  }
 }
 if(descent)for(const c of stairs)test(c.x,(c.h+c.low)/2,c.z,c.w,(c.h-c.low)/2,c.d,null,'stone')
 if(builtAs==='abbessberg')for(const c of treads)test(c.x,c.h/2,c.z,c.w,c.h/2,c.d,null,'stone')
 objectives((p,w,h,d,e,kind,panel)=>{
  const old=best
  test(p.x,p.y,p.z,w,h,d,e,kind)
  if(panel&&best<old)part=panel
 })
 for(const e of monsters){
  if(e.hp<=0||e.state==='swarm')continue
  const model=mission.mother,root=model?.root||e.g
  root.updateWorldMatrix(true,true)
  for(const area of model?.targets||e.zones){
   sphere.center.copy(area.center).applyMatrix4(area.bone.matrixWorld);sphere.radius=area.r*(model?.root.scale.x||1)
   if(!ray.intersectSphere(sphere,pt))continue
   const l=origin.distanceTo(pt)
   if(l<best){best=l;target=e;zone=area.zone||area.part;bone=area.bone;part=null}
  }
 }
 for(const [k,low,high] of [['x',originX,maxX],['z',originZ,maxZ],['y',builtAs==='graveyard'?-5:-4.5,descent?24:14]]){
 let t=((aimDir[k]>0?high:low)-origin[k])/aimDir[k]
 if(t>0&&t<best){best=t;target=part=null;normal.set(0,0,0);normal[k]=-Math.sign(aimDir[k]);surface='stone'}
 }
 // Intersect the stepped floor on each flight and the level landings.
 // Aiming down must not leave a shot or a long trail below the paving.
 if(aimDir.y<.53){
  const ground=descent?landings:builtAs==='graveyard'?[0,-5]:[0,-4.5,5.04]
  if(Math.abs(aimDir.y)>.0001)for(const y of ground){
   const t=(y-origin.y)/aimDir.y
   if(t<=0||t>=best)continue
   ray.at(t,pt)
   if(floorY(pt.x,pt.z)!==y)continue
   best=t;target=part=null;normal.set(0,1,0);surface='stone'
  }
  if(builtAs==='graveyard'){
   const t=(origin.y-(origin.z+7)*.5)/(.5*aimDir.z-aimDir.y)
   if(t>0&&t<best){
    ray.at(t,pt)
    if(inside(pt.x,pt.z)&&annex(pt.x,pt.z)){
     best=t;target=part=null;normal.set(0,1,-.5).normalize();surface='stone'
    }
   }
  }else if(builtAs==='vesper')for(const [slope,start,low,minZ,maxZ] of [[.525,19,0,9.3,13.7],[.45,18,-4.5,-34,-30]]){
   const t=(origin.y-low-(origin.x-start)*slope)/(aimDir.x*slope-aimDir.y)
   if(!(t>0&&t<best))continue
   ray.at(t,pt)
   if(pt.z<minZ||pt.z>maxZ||Math.abs(pt.y-floorY(pt.x,pt.z))>.001)continue
   best=t;target=part=null;normal.set(-slope,1,0).normalize();surface='stone'
  }
 }
 const rifleman=cult?.trace(ray,best)
 if(rifleman){target=rifleman.target;best=rifleman.best;zone=rifleman.zone;part=null}
 const airborne=flier.trace(ray,best,shooter)
 if(airborne){target=airborne.target;best=airborne.best;zone=airborne.zone;part=null}
 const runner=horde.trace(ray,best)
 if(runner){target=runner.target;best=runner.best;zone=runner.zone;part=null}
 return {target,part,zone,bone,normal,surface,point:ray.at(best,new V())}
 }
 // Small, host-only effects. No coordinates or hit claims from a guest
 // decide damage. Slot generations keep stale effects off new arrivals.
 function trauma(e,code,dir){
  if(huntlink&&!huntlink.replica&&huntlink.events?.length<16)
   emit('trauma',e.id,e.thrall?e.spawnId:-1,code,Math.round(Math.atan2(dir.x,dir.z)*100)/100)
 }
 function flesh(e,bone,point,zone,dir,force){
  blood.hit(point,dir,force)
  e.ash.wound(bone,point,dir,force)
  e.react(point,zone,Math.min(1.45,force*(zone==='head'?1.12:.85)))
  sound(zone==='head'?'rend':'flesh',point)
  trauma(e,zone==='head'?4:0,dir)
 }
 const repulse=new V()
 function scorch(e,source,sunlight=false){
  if(!e.ash||e.ward||e.hp<=0||e.state==='swarm')return
  const heat=e.ash.char
  const p=e.g.position
  if(!sunlight&&heat.y>.32)return
  heat.x=Math.min(1,heat.x+(sunlight?.95:.64));heat.y=1
  if(source)repulse.subVectors(p,source).setY(0)
  else repulse.set(0,0,-1).applyQuaternion(e.g.quaternion).setY(0)
  if(repulse.lengthSq()<.01)repulse.set(0,0,-1).applyQuaternion(e.g.quaternion).setY(0)
  repulse.normalize()
  e.jumpX=repulse.x;e.jumpZ=repulse.z
  e.scorchTime=.33
  e.repel=e.id!==7&&!e.anchor&&e.state!=='down'&&Math.abs(heightAboveFloor(p))<.06
  e.react(source,'body',1.22)
  const point=e.torso.getWorldPosition(new V())
  burst(point,3,16,1.2)
  fx.smoke(point,1.28,0x615659,.43)
  sound('scald',e)
  if(!sunlight)sound('sear',e)
  trauma(e,sunlight?-2:-1,repulse)
 }
 function wound(e,amount,stun){
  if(e.hp<=0||e.ward||e.state==='down'||mission.shielded?.(e))return
  if(mission.mother)return mission.hit(amount)
  focus=e;focusTime=2.8;e.active=true;e.memory.copy(hero);e.lost=0
  e.stun=Math.max(e.id===7?Math.min(stun,.055):stun,e.stun)
  e.ignoreLure=2.5;e.hp-=amount
  if(e.id===7&&mission.fight.breakPhase(e))return
  if(e.hp<=0){
   hunters.down(e,8+4*perk("down"));focusTime=8+4*perk("down");stats.downs++;sound('downed',e)
   say(touch?'Downed  ·  Move close and tap Stake':'Downed  ·  Move close and press '+key('stake'))
  }else{
   sound('flinch',e)
   if(e.id!==7&&(e.state==='rush'||e.state==='stalk'))e.flinch=true
  }
 }
 const vTarget=new V(),facing=new V()
 function closeTarget(fallen=true){
  cam.getWorldDirection(facing);facing.y=0;facing.normalize()
  let nearest=fallen?2.25:1.7,target=null
  for(const e of monsters){
   if(e.hp<=0||e.state==='swarm'||heightAboveFloor(e.g.position)>.45)continue
   if(fallen?e.state!=='down'||e.clock>0:e.state==='down')continue
   const p=e.g.position,d=dist(hero,p)
   if(d>=nearest||d>.86&&vTarget.subVectors(p,hero).setY(0).normalize().dot(facing)<.24)continue
   if(!hunters.visible(hero,e.torso.getWorldPosition(vTarget)))continue
   nearest=d;target=e
  }
  return target
 }
 function stake(){
  if(!hp||flier.attached||stab>0||gameOver||push.busy)return
  victim=closeTarget()
  if(!victim){
   if(mission.nearCord()){if(huntlink&&huntlink.replica)useAct=mission.offer?.()?.token||true;else mission.ring();return}
   const live=closeTarget(false)
   if(horde.jab(facing)){
    emit('stake');held=false;aiming=false;syncAim();stab=.64;sound('hit');return
   }
   if(!live)return say('Face an enemy within 2 m')
   if(live.ward)return say('Warded')
   // The butt of the stake can fend off a pursuer if both guns run dry.
   wound(live,16,.21);sound('hit')
   const p=live.g.position
   vTarget.subVectors(p,hero).setY(0).normalize().multiplyScalar(.31)
   if(!live.ward&&live.state!=='down'){moveBy(p,vTarget.x,vTarget.z,.28);p.y=floorY(p.x,p.z)}
  }else{
   if(huntlink?.replica)huntlink.stake=victim.id+1
   stride.stop();blade.begin(victim,cam,hunters.visible)
   victim.down=Math.max(duration,victim.down);sound('draw')
  }
  emit('stake');held=false;aiming=false;syncAim();stab=victim?duration:.64
 }
 function cast(){
  if(!hp||gameOver||water.bottle.visible||stab)return
  if(!flasks)return say('No holy water left')
  const at=vr?.leftPosition||hero
  flasks--;water.cast(at,cam.getWorldDirection(pt))
  emit('water',...pt.toArray(),clamp(at.y-floorY(at.x,at.z),.55,1.85));sound('nock')
 }
 function splashFX(p){
  arts.show('water',p,2.3,7)
  sound('glass');burst(p,2,36,2.05);fx.smoke(p,2.55,0x83d5f3,.5)
 }
 function splash(p,guest=false){
  splashFX(p)
  if(huntlink?.replica)return
  const radius=3.2+perk('splash'),swept=horde.purge(p,radius)
  let caught=cult?.splash(p)??0
  for(const f of flier.members)if(f.hp&&f.g.position.distanceTo(p)<=3.2&&hunters.visible(p,f.g.position)){
   f.hit(36);caught++
  }
  for(const e of monsters){
   if(e.hp<=0||e.state==='down')continue
   e.torso.getWorldPosition(vTarget)
   if(e.state==='swarm')hunters.swarmCenter(e,vTarget)
   if(vTarget.distanceTo(p)>radius||!hunters.visible(p,vTarget))continue
   if(e.id===7&&!mission.fight.soak(e))continue
   if(e.state==='swarm')hunters.reform(e,vTarget)
   if(e.id!==7)e.wet=5
   if(descent)e.wet+=3*perk('soak')
   scorch(e,p)
   wound(e,24+28*perk("salt"),.53+perk("chill"));caught++
  }
  if(!guest)splashNotice(swept,caught)
  emit('splash',+guest,p.toArray(),swept,caught)
  mission.splash(p)
 }
 function splashNotice(swept,caught){
  if(swept)say('Holy water  ·  '+swept+' thralls slain')
  else if(caught)say('Consecrated  ·  '+caught+' soaked')
 }
 // Short-lived effects ride the next reliable packet. Never resolve a hit
 // from a guest-supplied endpoint: the host raycasts guest directions.
 function emit(...event){
  if(huntlink?.events?.length<24)huntlink.events.push(event)
 }
 function blockImpact(){
  cane.impact=.24
  sound('guard')
 }
 function showHit(result='body'){
  hitTime=.24;sound('hit')
  const marker=$('#marker')
  marker.setAttribute('data-hit',result)
  marker.style.opacity='1'
  marker.style.transform='translate(-50%,-50%) scale(1.32)'
 }
 function strike(kind){
  const forward=cam.getWorldDirection(new V())
  sound(kind);emit(kind,...forward.toArray())
  if(!huntlink?.replica&&cut(hero,forward,kind))showHit()
 }
 // Relic choices are shared, but only the hunter who made contact
 // receives the heal or ward. Wards refresh instead of accumulating.
 function bladeReward(seat,heal,ward){
  if(!heal&&!ward)return
  ward=Math.min(49,ward)
  if(seat){
   huntlink.heal(heal)
   huntlink.ward(ward)
  }else{
   hp=Math.min(100,hp+heal)
   shield=Math.max(shield,ward)
  }
 }
 // Resolve the same blade volume for either seat. The point is tested
 // against solid cover before selecting the nearest body for a thrust.
 function cut(origin,forward,kind,seat){
  const wide=kind==='sweep',reach=(wide?2.5:2.25)+.45*perk('reach'),base=wide?82:60
  const health=seat?.hp??hp
  let remaining=1+perk('pierce'),foes=0,finishes=0
  const hits=[],delta=new V()
  function test(e,p,r=.3){
   delta.subVectors(p,origin)
   const d=delta.length()
   if(d>reach+r-.3||!d)return
   const along=delta.dot(forward)
   if(along<=0)return
   // Let the point dip to meet a hunched runner below the reticle.
   // Keep lateral precision, actual blade length and cover checks.
   const below=along*forward.y-delta.y
   const dip=!wide&&e.thrall?clamp(below,0,.4):0
   if(Math.abs(delta.y+dip-d*forward.y)>r+.65)return
   if(wide?along<sweepCos*d:d*d-along*along-dip*(2*below-dip)>(r+.4)**2)return
   if(!hunters.visible(origin,p))return
   hits.push({e,p,d})
  }
  for(const e of monsters){
   if(e.hp<=0||e.state==='down'||e.state==='swarm')continue
   if(mission.mother){
    for(const area of mission.mother.targets)test(e,area.bone.localToWorld(area.center.clone()),area.r)
   }else test(e,e.torso.localToWorld(new V(0,.24,0)))
  }
  // A hunched runner can lead with its face well above its chest.
  for(const e of horde.crowd)if(e.live&&e.age>.53){
   test(e,e.chest)
   test(e,e.head,.22)
  }
  for(const e of flier.members)if(e.hp&&!e.attached)test(e,e.g.position,.2)
  if(cult)for(const e of cult.members)if(e.hp)test(e,e.torso.getWorldPosition(new V()))
  // Aim at the near face, so an overhead bell can be struck on its
  // lower lip. Check the same sight line and reach as a body hit.
  objectives((center,w,h,d,e,material,panel)=>{
   const offset=delta.subVectors(center,origin)
   if(offset.lengthSq()>(reach+1.5)**2||offset.dot(forward)<=0)return
   const p=new V(center.x-clamp(offset.x,-w,w),center.y-clamp(offset.y,-h,h),center.z-clamp(offset.z,-d,d))
   test(panel||e,p.distanceToSquared(origin)<.04?center.clone():p)
  })
  // The nave bell itself is up in the rafters. Strike its hanging pull.
  if(builtAs==='vesper')test(mission,new V(.64,1.48,-4.02),.17)
  hits.sort((a,b)=>a.d-b.d)
  const struck=new Set()
  for(const {e,p} of hits){
   if(struck.has(e))continue
   struck.add(e)
   const dir=delta.subVectors(p,origin).normalize()
   if(e===mission)mission.ring()
   else if(e.seal)mission.shatter(e,seat)
   else if(e.part)breach(e)
   else if(e.ward){burst(p,2,7,1.7);sound('impact')}
   else{
    foes++
    if(e.thrall){
     // Thralls use body-hit units, not the vampire HP scale.
     const units=2+perk(wide?'cleaver':'needle')
     if(horde.shoot(e,'body',p,dir,wide?4.1:3.3,units))finishes++
    }else{
     const amount=base*(mission.bladePower?.(e,wide,health)??1)
     if(e.fledgling||e.cultist||e.sentry){
      if(e.hit(amount,dir))finishes++
     }else{
      if(!mission.mother)flesh(e,e.torso,p,'body',dir,wide?1.35:.98)
      else blood.hit(p,dir,1)
      wound(e,amount,wide?.39:.16)
      if(e.state==='down')finishes++
      else if(!wide&&e.id!==7&&perk('baptism'))e.wet=Math.max(e.wet||0,4*perk('baptism'))
     }
    }
   }
   if(!wide&&(e===mission||e.seal||e.part||e.ward||--remaining<=0))break
  }
  bladeReward(seat,finishes*3*perk('leech'),wide&&foes>=2?12*perk('dance'):0)
  return struck.size
 }
 function shotPoint(point,target,surface){
  return [...point.toArray().map(n=>Math.round(n*100)/100),target?.fledgling?3:target?.hp!=null?1:surface==='wood'?4:surface==='iron'?0:5]
 }
 function remoteShot(actor,id,quiet,points){
  if(!actor||!catalog[id]||!points.length)return
  const gear=actor.userData.gear
  gear?.act('shot',id,quiet)
  const at=gear?gear.muzzle(new V()):actor.position.clone().add(new V(0,1.4,0))
  sound(shotCue(id,quiet),at)
  for(const [x,y,z,color] of points){
   const end=new V(x,y,z)
   fx.trail(at,end,id===1)
   if(at.distanceToSquared(end)<58**2)burst(end,color,points.length>1?3:8,1.25)
  }
  if(id!==1){
   fx.smoke(at,.37,0xc4c1b8,.32)
   if(!quiet)burst(at,0,4,1.6)
  }
 }
 function refillGun(id,limit=Infinity){
  const n=Math.min(guns[id].cap-ammo[id],reserve[id],limit)
  ammo[id]+=n;reserve[id]-=n
 }
 function remote(actor,[kind,a,b,c,d],seat){
  if(seat&&kind==='shake')return a?flier.press(2):flier.release(2)
  if(seat&&flier.latched(2))return
  // Inventory rewards follow confirmed hits. They travel once on the
  // reliable channel, independently of lossy position updates.
  if(!seat){
   if(kind==='rounds')return refillGun(a,b)
   if(kind==='flasks'){flasks=Math.min(4,flasks+a);return}
   if(kind==='supplies')return restoreSupplies(a)
   if(kind==='revive'){sound('bless');say('Last rites  ·  Death averted',1.6);return}
   if(kind==='stakeLoot'){
    stats.stake++
    if(b)refillGun(a)
    if(c)gear.resupply()
    return
   }
   if(kind==='splash'){
    const p=new V(...b),flask=a?water:partnerWater
    flask.impact(p)
    splashFX(p)
    if(a)splashNotice(c,d)
    return
   }
  }
  const at=seat?new V(seat.x,floorY(seat.x,seat.z)+1.65,seat.z):actor.position.clone().add(new V(0,1.65,0))
  if(kind==='guard'&&!seat)return blockImpact()
  if(kind==='bladeHit'&&!seat)return showHit()
  if(kind==='dodge'){sound('dodge',at);actor.userData.gear?.act(kind);return}
  if(kind==='poke'||kind==='sweep'){
   if(seat){
    if(seat.down||stats.time<seat.bladeReady)return
    seat.bladeReady=stats.time+recovery[kind]-.065
    if(partnerDamage(()=>cut(at,new V(a,b,c).normalize(),kind,seat)))emit('bladeHit')
   }
   actor.userData.gear?.act(kind);sound(kind,at);return
  }
  if(kind==='trauma'&&!seat){
   if(b!==-1)return horde.reaction(a,b,c,d)
   const e=monsters[a]
   if(!e?.hp||mission.mother)return
   const dir=new V(Math.sin(d),0,Math.cos(d))
   if(c<0)return scorch(e,e.g.position.clone().sub(dir),c===-2)
   const bone=c===4?e.head:e.torso
   const point=bone.localToWorld(new V(0,c===4?0:.36,0)).addScaledVector(dir,c===4?-.09:-.16)
   flesh(e,bone,point,c===4?'head':'body',dir,1)
   return
  }
  if(kind==='shot'&&!seat)return remoteShot(actor,a,b,c)
  if(kind==='trigger'&&!seat){
   const p=new V(b,c,d)
   arts.show(a?'spike':'mine',p,a?1.25:3.25,a?.44:.64)
   if(!a)burst(p,2,42,2.5)
   sound(a?'stake':'burn',p)
   return
  }
  if(kind==='refund'&&!seat){
   trapCount=Math.min(3,trapCount+1);say('Find clear ground')
   return
  }
  actor.userData.gear?.act(kind)
  if(kind==='trap'){
   if(seat&&(dist(at,{x:b,z:c})>2.6||traps.some(t=>t.active&&dist(t.g.position,{x:b,z:c})<1)||
    !hunters.visible(at,new V(b,floorY(b,c)+.18,c))||!trapAt(b,c,true,a))){
    emit('refund');return
   }
   sound('ui',at)
  }
  if(kind==='water'){
   if(d!=null)at.y=floorY(at.x,at.z)+d
   const dir=new V(a,b,c).normalize()
   // Two reliable throws can arrive in one frame after a packet stall.
   if(partnerWater.bottle.visible){
    if(waitingFlasks.length<3)waitingFlasks.push({at,dir})
    else if(seat)emit('flasks',1)
   }else{partnerWater.cast(at,dir);sound('nock',at)}
  }
  if(kind==='push'&&!seat){arts.show('shove',at,2.35,.39);sound('push',at)}
  if(kind==='stake')sound('draw',at)
  if(kind==='reload')sound(reloadCues[a][0][1],at)
  if(kind==='tool'){
   partnerEye.copy(at)
   partnerCam.quaternion.setFromUnitVectors(forward,new V(b,c,d).normalize())
   if(partnerGear.left>0)return
   if(seat?.kit&&seat.kit.tool!==a)return
   if(partnerGearId!==a){partnerGear.reset(a,seat?.bonuses?.duration||0);partnerGearId=a}
   partnerGear.resupply()
   if(partnerGear.use()&&seat?.bonuses?.respite)huntlink.heal(seat.bonuses.respite)
  }
 }
 function buckshot(){
  return weaponId===2&&!(loadout.modified===true&&loadout.primary===2)
 }
 function shotSpread(outerPellet){
  const gun=guns[weaponId]
  return .75**perk("aim")*(weaponMotion.cone(ads,weaponId===1)*(gun.spread||1)+(outerPellet?(.062-.019*ads)*(gun.pattern||1):0))*(1-ads*(bonuses.accuracy||0)/100)
 }
 function fire(){
 if(cane.equipped||!hp||flier.attached||fireWait>0||reload>0||gameOver||!playing||stab||push.busy)return
 if(vr&&!hunters.visible(hero,vr.origin))return
 if(!ammo[weaponId]){if(vr){held=false;say(reserve[weaponId]?'Grip ammo on your left hip':'Empty · swap weapons');return}if(reserve[weaponId])reloadNow();else say('Empty  ·  switch weapons');return}
 ammo[weaponId]--;stats.shots++
 const bow=weaponId===1,pump=weaponId===2
 const modified=weaponId===loadout.primary?loadout.modified:false
 const gun=guns[weaponId],suppressed=!!gun.quiet
 const signature=bonuses.signatures?.[weaponId]
 fireWait=guns[weaponId].delay+(held?Math.max(-.032,fireWait):0)
 // A wide shotgun ignition burns a moment longer than a rifle; a can
 // holds the fireball but glows through the baffles a touch longer.
 muzzle=muzzleMax=bow?0:suppressed?.044:pump?.083:weaponId===4?.048:.066
 muzzleSide=suppressed
 sound(shotCue(weaponId,suppressed))
 if(!bow){
  const reach=gun.quiet||(pump?22:17)
  hunters.hear(hero,reach);horde.hear(hero,reach);mission.hear?.(hero,reach);waves.heard(reach)
 }
 if(!vr)cam.rotation.set(clamp(pitch+weaponMotion.lift,-1.557,1.557),yaw+weaponMotion.drift,cam.rotation.z,'YXZ')
 const traits=bonuses.weapons?.[weaponId]||{}
 let hit=false,head=false,finishHit=false,impact,reactions=0,drawn=false
 gunPoint(crown,arsenal[weaponId].flash.position)
 const count=buckshot()?10:1
 // A guest sends directions, never target IDs or damage. Preserve recoil
 // and pellet scatter at the instant of firing between network updates.
 const points=huntlink&&!huntlink.replica?[]:null
 const rays=huntlink?.replica?[]:null
 if(rays){
  huntlink.weapons??=[]
  huntlink.weapons.push([weaponId,modified===2?2:!!modified,ammo[weaponId]===gun.cap-1])
  huntlink.shots??=[]
  huntlink.shots.push(rays)
 }
 for(let pellet=0;pellet<count;pellet++){
 const {target:e,part,point,normal,surface,zone,bone}=aimHit(shotSpread(pellet>0))
 rays?.push(aimDir.toArray())
 if(pellet<5){fx.trail(crown,point,bow);if(points)points.push(shotPoint(point,e,surface))}
 if(e===mission){
  if(!pellet){fx.mark(point,normal,'iron');burst(point,0,8,2)}
  if(!huntlink?.replica)mission.ring()
  continue
 }
 if(e?.seal){if(!huntlink?.replica)mission.shatter(e);hit=true;continue}
 if(e){
  if(e.state==='down')continue
  if(e.ward){if(!pellet){burst(point,2,7,1.7);sound('impact')}continue}
  hit=true;head||=zone==='head'
  if(e.fledgling||e.cultist||e.sentry){
   const r=point.distanceTo(hero)
   if(e.sentry){focus=e;focusTime=2.8}
   if(!huntlink?.replica&&e.hit(damageFor(weaponId,zone,r,modified)*
     shotPower(bonuses,weaponId,zone,r,e,ammo[weaponId]===gun.cap-1)*(e.sentry?mission.power(e,r,zone,ammo[weaponId]===gun.cap-1,hp):1),aimDir))finishHit=true
   continue
  }
  if(e.thrall){
   if(horde.shoot(e,zone,point,aimDir,pump?4.3:bow?2.8:3.45))finishHit=true
   continue
  }
  if(huntlink?.replica){
   focus=e;focusTime=2.8
   if(!pellet)burst(point,1,10,1.3)
   continue
  }
  if(!mission.mother&&bow&&modified!==true&&e.state!=='down'){
   const anchor=boltAnchor(e,point)
   if(anchor){e.anchor=anchor;e.pin=e.id===7?.65:3.6}
  }
  if(!(reactions&(1<<e.id))){
   const force=pump?1.48:zone==='head'?1.24:bow?.85:1
   if(!mission.mother)flesh(e,bone,point,zone,aimDir,force)
   else{blood.hit(point,aimDir,force);burst(point,zone==='head'?2:1,7,1.4)}
   reactions|=1<<e.id
  }
  const range=point.distanceTo(hero)
  const power=shotPower(bonuses,weaponId,zone,range,e,ammo[weaponId]===gun.cap-1)
  wound(e,damageFor(weaponId,zone,range,modified)*power*(mission.power?.(e,range,zone,ammo[weaponId]===gun.cap-1,hp)??1),
   (bow?.42:pump?.25:.084)*(1+.65*perk('force')))
  if(zone==='head'&&e.cast?.kind===e.state)e.cast.interrupted=true
  if(signature==='abbessberg'&&zone==='head')e.wet=Math.max(e.wet||0,3)
  if(signature==='graveyard'&&e.state==='down')hp=Math.min(100,hp+12)
  if(zone==='head'&&traits.draught&&!drawn&&stats.time>=nextDraw&&hp<100){
   drawn=true;nextDraw=stats.time+3
   say('Blood draw  ·  +'+Math.min(100-hp,traits.draught)+' HP',.9)
   hp=Math.min(100,hp+traits.draught)
  }
  if(e.state==='down'&&traits.harvest){
   const n=Math.min(guns[weaponId].cap-ammo[weaponId],reserve[weaponId],traits.harvest)
   ammo[weaponId]+=n;reserve[weaponId]-=n
  }
  finishHit||=e.state==='down'
  if(!pellet&&e.id!==7&&!e.anchor&&!casting(e)&&heightAboveFloor(e.g.position)<.01&&e.state!=='down')moveHunter(e.g.position,aimDir.x*.094,aimDir.z*.094,.28)
  burst(point,1,pump?3:12,1.6)
 }else if(part){if(!huntlink?.replica)breach(part)}
 else if(pellet<4){
  const wood=surface==='wood',iron=surface==='iron'
  fx.mark(point,normal,surface)
  burst(point,wood?4:iron?0:5,pump?3:wood?11:6,iron?2.9:1.4)
  impact=wood?'timber':'impact'
 }
 }
 if(points)emit('shot',weaponId,suppressed,points)
 if(hit){
  stats.hits++;if(head){stats.heads++;sound('confirm')}
  showHit(finishHit?'down':head?'head':'body')
 }else if(impact)sound(impact)
 weaponMotion.impulse(bow,ads,pump,gun.recoil)
 if(pump)arsenal[2].pump=.51
 if(!bow){
  if(weaponId===3)spent=Math.min(6,spent+1)
  else if(!pump)fx.eject(gunPoint(port.set(.078,.014,-.35)),vr?.rayRotation||cam.quaternion,weaponId)
  heat[weaponId]=Math.min(1,heat[weaponId]+(pump?.6:.35))
  fx.smoke(crown,suppressed?.44:.31,suppressed?0xcac7c1:0xc4c1b8,suppressed?.38:.26)
  arsenal[weaponId].flashRoll()
  // Unburnt powder leaves the crown alight; a can traps it and vents gas instead.
  if(suppressed)fx.smoke(crown,.15,0xb9b6b0,.3)
  else burst(crown,0,pump?5:3,1.55)
 }
 if(bow){held=false;if(modified===true)arsenal[1].feed=.26}
 if(!vr&&!ammo[weaponId]&&reserve[weaponId])reloadNow()
 }
 function triggerTrap(t,e){
  if(huntlink?.replica||e.ward)return false
  if(t.guest)return partnerDamage(()=>resolveTrap(t,e))
  return resolveTrap(t,e)
 }
 function resolveTrap(t,e){
  const perks=t.guest?huntlink.guestBonuses():bonuses
  if(t.spikes.visible){
   if(e.id===7&&!e.thrall&&mission.state.phase<3)return false
   if(!e.thrall&&e.hp>e.maxHp*(50+(perks.stake||0)+15*perk('digger'))/100)return false
   t.active=t.g.visible=false
   arts.show('spike',t.g.position,1.25,.44)
   if(e.thrall){horde.drop(e,'stake');sound('stake',e)}
   else {kill(e,'trap',t.guest);if(t.guest&&huntlink.credit)huntlink.credit.kills++}
  }else{
   if(e.state==='down')return false
   arts.show('mine',t.g.position,3.25,.64)
   t.active=t.g.visible=false;burst(t.g.position,2,42,2.5);sound('burn',t.g.position)
   const origin=vTarget.copy(t.g.position).setY(t.g.position.y+.28)
   const swept=horde.purge(origin,3.25)
   let resisted=false
   for(const f of monsters)if(f.hp>0&&!f.ward&&f.state!=='swarm'&&f.state!=='down'&&
    f.g.position.distanceTo(t.g.position)<3.25&&hunters.visible(origin,f.torso.getWorldPosition(pt))){
    if(f.id===7&&mission.state.phase<3){
     resisted=true;wound(f,75,.3)
     if(!f.ward)f.pin=.65
     continue
    }
    const seconds=5+(perks.mine||0)+2*perk('digger')
    hunters.down(f,seconds);stats.downs++;focus=f;focusTime=seconds
   }
   say(resisted?'UV burst  ·  Boss wounded':swept?'UV burst  ·  '+swept+' thralls slain':'UV burst  ·  Stake them before they rise')
  }
  if(huntlink)emit('trigger',Number(t.spikes.visible),...t.g.position.toArray())
  if(t.guest){
   huntlink.heal(perks.tithe||0);huntlink.ward(perks.vigil)
   if(perks.font)emit('flasks',perks.font)
   return true
  }
  hp=Math.min(100,hp+(bonuses.tithe||0))
  shield=Math.max(shield,bonuses.vigil||0)
  flasks=Math.min(4,flasks+(bonuses.font||0))
  return true
 }
 function tickEnemy(e,dt){
  if(mission.mother)return
  const p=e.g.position
  if(e.hp<=0){
   if(e.death<=0)return
   e.death-=dt
   const fall=1-Math.max(0,e.death/1.06)
   e.g.quaternion.copy(e.lastPose)
   e.g.rotateX(-.29*fall*fall);e.g.rotateZ(Math.sin(e.id*21)*fall*.28)
   p.y=Math.max(floorY(p.x,p.z),e.lastHeight-7.6*fall*fall)
   e.collapse(fall,e.state!=='down')
   blade.consume(e)
   if(e.ash.value>p.y&&e.ash.value<p.y+1.8){
    pt.copy(p);pt.y=e.ash.value;pt.x+=rand(-.181,.181);pt.z+=rand(-.16,.16)
    burst(pt,3,2,.66)
   }
   e.burn.visible=e.burn.visible&&fall<.47
   if(e.death<=0){e.g.visible=false;fx.smoke(p,1.95,0x50454a,.87);burst(p,4,22,1.4)}
   return
  }
  const heat=e.ash.char
  heat.y=Math.max(0,heat.y-dt*1.27)
  if(e.scorchTime>0){
   const step=Math.min(dt,e.scorchTime)
   if(e.repel&&!huntlink?.replica&&e.state!=='down'&&!e.anchor&&e.state!=='swarm'&&Math.abs(heightAboveFloor(p))<.06){
    const kick=step*e.scorchTime*9.3
    moveHunter(p,e.jumpX*kick,e.jumpZ*kick,.28)
   }
   e.scorchTime-=step
  }
  if(huntlink?.replica&&e.network){hunters.playback(e,dt,stats.time);return}
  e.wet=Math.max(0,e.wet-dt);e.pin=Math.max(0,e.pin-dt)
  if(e.anchor?.panel&&!e.anchor.panel.part.visible)e.pin=0
  if(!e.pin)e.anchor=null
  if(e.state!=='swarm'){
   const height=heightAboveFloor(p)
   if(e.id!==7&&height<.55)for(const a of pools){
    if(a.life>0&&dist(a.g.position,p)<2.3&&hunters.visible(vTarget.copy(a.g.position).setY(a.g.position.y+.35),e.torso.getWorldPosition(pt))){
     if(!e.wet)scorch(e,a.g.position)
     e.wet=Math.max(e.wet,1.6)
    }
   }
   for(let t of traps)if(t.active&&height<.48&&dist(t.g.position,p)<1.32){
    const origin=vTarget.copy(t.g.position).setY(t.g.position.y+.28)
    if(!hunters.visible(origin,e.torso.getWorldPosition(pt)))continue
    if(!triggerTrap(t,e))continue
    return
   }
   const center=e.torso.getWorldPosition(pt)
   // The cistern's vertical shaft is opened by sigils, not window shots.
   // Apply the same exposure time, escape impulse and scorch as a breach.
   const shaft=builtAs==='abbessberg'&&mission.state.shaft&&e.id!==7&&inShaft(p)
   const burning=shaft||descent&&e.id!==7&&mission.flooded(p)||breaches.some(a=>inLight(a,center))
   e.burn.visible=burning||heat.y>.53
   if(burning){
    if(!e.burning||!heat.x)scorch(e,null,true)
    e.pose(e.anim,0,0,1,e.crouch,e.air,0,0,dt)
    if(e.cast)e.cast.interrupted=true
    e.burning+=dt;e.stun=.15;pt.y+=rand(-.4,.72);burst(pt,3,4)
    if(e.burning>.26){kill(e,'sun');return}
    return
   }
   e.burning=0
  }
  if(e===grip.enemy)return
  hunters.step(e,dt,stats.time,reload>0,mission.state.escape,gear.lure||partnerGear?.lure)
 }
 function writeHud(selector,value){
 const el=$(selector),text=String(value)
 if(el.textContent!==text)el.textContent=text
 }
 // Follow the same walkable grid as the crowd, independently of sunlight.
 // The marker leads around blind corners before pointing at the target.
 const route=new Int16Array(total),navPoint=new V()
 let markerCell=-1,markerGoal=-1,markerDirect=false
 function guide(target){
  const from=idx(hero.x,hero.z),goal=idx(target.x,target.z)
  if(from===markerCell&&goal===markerGoal)return markerDirect?target:navPoint
  markerCell=from;markerGoal=goal
  markerDirect=hunters.visible(hero,target)
  if(markerDirect)return target
  let best=Infinity,end=goal
  if(!walkable[goal])for(let i=0;i<total;i++)if(walkable[i]){
   const distance=(cx(i)-target.x)**2+(cz(i)-target.z)**2+.003*((cx(i)-hero.x)**2+(cz(i)-hero.z)**2)
   if(distance<best){best=distance;end=i}
  }
  flood(end,walkable,route)
  let at=from
  for(let j=0;j<12;j++){
   let next=at
   for(const k of dirs)if(walkable[at+k]&&route[at+k]<route[next])next=at+k
   if(next===at)break
   const x=cx(next),z=cz(next)
   if(j>1&&!hunters.visible(hero,offsetGuide.set(x,1.25+floorY(x,z),z)))break
   at=next
  }
  if(at===from){markerDirect=true;return target}
  return navPoint.set(cx(at),1.25+floorY(cx(at),cz(at)),cz(at))
 }
 const offsetGuide=new V()
 function updateHud(){
 $('#hud').classList.toggle('finishing',!!victim)
 const area=sector(hero.x,hero.z)
 if(lastSector!==area){
  if(descent&&lastSector!==-1&&!gameOver&&!mission.state.escape)say(names[area]+(mission.state.locks>>area&1?'  ·  Gates locked':''),1.45)
  if(!descent&&!mission.mother&&lastSector!==-1&&!gameOver&&!mission.state.escape){
   const n=monsters.filter(e=>e.hp>0&&sector(e.g.position.x,e.g.position.z)===area).length
   const guns=cult&&area===8?cult.members.filter(e=>e.hp>0).length:0
   const threat=guns?guns+(guns===1?' cultist':' cultists'):n?n+' vampires':'No vampires'
   say((fieldName(builtAs,hero.x,hero.z)||names[area])+'  ·  '+threat,1.34)
  }
  sound('weather',area)
  lastSector=area
 }
 writeHud('#area',fieldName(builtAs,hero.x,hero.z)||({tower:'Bell tower',vault:'Lower crypt',stair:'Mausoleum stairs'})[annex(hero.x,hero.z)]||names[area])
 const [objective,destination]=mission.goal(),ms=mission.state
 atlas?.update(ms,hero,yaw,mapAlly())
 $('#revelation').hidden=!pref.fullHud||!ms.required.length||stats.time>7||ms.count>0||damageTime>0||stats.shots>0
 if(ms.awakened)stats.boss=monsters[7].kind
 const waypoint=guide(destination)
 writeHud('#objective',objective)
 const delta=Math.atan2(waypoint.x-hero.x,hero.z-waypoint.z)+yaw
 const v=vTarget.copy(waypoint).project(cam)
 const behind=Math.cos(delta)<0
 const marker=$('#waypoint')
 marker.style.left=(behind?(Math.sin(delta)>0?92:8):clamp(50+v.x*50,8,92))+'%'
 marker.style.top=(behind?48:clamp(50-v.y*50,23,73))+'%'
 marker.hidden=destination===hero||!!victim||!!gameOver||ms.awakened&&!ms.escape&&(mission.mother?(!monsters[7].ward||ms.phase===3||hero.distanceTo(destination)<3):!annex(hero.x,hero.z)&&sector(hero.x,hero.z)===sector(monsters[7].g.position.x,monsters[7].g.position.z)&&monsters[7].state!=='down')
 writeHud('#wayDist',Math.ceil(hero.distanceTo(waypoint))+' m')
 writeHud('#wayGlyph',behind||Math.abs(v.x)>.84?(Math.sin(delta)>0?'›':'‹'):'◇')
 const boss=monsters[7]
 const battle=ms.awakened&&!ms.escape&&(mission.mother||sector(hero.x,hero.z)===sector(boss.g.position.x,boss.g.position.z))
 $('#boss').hidden=!battle
 if(battle){
  const title=boss.kind+'  '+['I','II','III'][ms.phase-1]
  writeHud('#bossName',mission.mother&&ms.chant?ms.warning:title+(boss.ward?'  /  Warded':'')+(ms.chant?'  /  '+ms.warning:''))
  $('#boss').classList.toggle('counter',!!ms.parry)
  $('#bossBar').style.background=boss.ward?'#ffe6a2':'#ce3726'
  $('#castBar').style.background=ms.parry?'#56efff':''
  $('#castBar').style.transform='scaleX('+ms.castProgress+')'
  $('#bossBar').style.width=100*boss.hp/boss.maxHp+'%'
 }
 const defending=mission.nearTomb()
 $('#rite').hidden=!mission.nearFont()&&!defending
 writeHud('#riteName',defending?(builtAs==='graveyard'?'Keeping vigil':'Consecrating the tomb'):'Restoring the font')
 $('#riteBar').style.width=100*(defending?ms.hold:ms.progress)+'%'

 writeHud('#hp',shield?hp+' +'+shield:hp);$('.meter div').style.width=hp+'%';writeHud('#remaining',ms.escape||mission.mother?horde.alive:monsters.reduce((n,e)=>n+(e.hp>0),0))
 writeHud('#enemyType',ms.escape||mission.mother?'THRALLS':'VAMPIRES')
 const ready=closeTarget()
 const target=ready||(focusTime>0&&focus?.hp>0?focus:null)
 $('#prey').hidden=!target||gameOver>0
 if(target){
  const down=target.state==='down'
  const status=ready?(touch?'Tap Stake':key('stake')+'  /  Stake'):down?'Close in':target.ward?'Warded':target.wet?'Soaked':target.pin?'Pinned':target.kind
  writeHud('#preyName',status+(down?'  ·  '+Math.ceil(target.down)+'s':''))
  $('#preyBar').style.width=(down?target.down/8:target.hp/target.maxHp)*100+'%'
  $('#preyBar').style.background=ready?'#ffe4a3':target.wet?'#90edff':'#ef5842'
 }
 if(touch){
  $('#stick').classList.toggle('running',stride.sprint)
  $('#stick').classList.toggle('latched',stride.latched)
  writeHud('#crouch',stride.sliding?'Rise':stride.low?'Stand':stride.sprint?'Slide':'Crouch')
  $('#crouch').setAttribute('aria-disabled',String(stride.sprint&&!stride.canSlide))
  $('#crouch').setAttribute('aria-pressed',String(stride.low||stride.sliding))
  const dodge=cane.equipped&&Math.hypot(move.x,move.z)>.1
  writeHud('#aim',cane.equipped?'Block':'Aim')
  writeHud('#push',dodge?'Dodge':'Push')
  $('#aim').setAttribute('aria-label',cane.equipped?'Block':'Aim down sights')
  $('#push').setAttribute('aria-label',dodge?'Dodge':'Push enemies back')
  $('#push').setAttribute('aria-disabled',String((dodge?stride.dodgeWait>0:!push.ready)||stab>0))
  writeHud('#trap','Trap '+trapCount)
  writeHud('#water','Water '+flasks)
  writeHud('#stake',!ready&&mission.nearCord()?(descent?'Take':builtAs==='abbessberg'?'Turn':'Pull'):!ready&&horde.near?'Jab':'Stake')
  $('#stake').setAttribute('aria-pressed',String(!!ready))
 }else writeHud('#stance',stride.sliding?'SLIDING':stride.low?'CROUCHED  ·  '+key('crouch')+' TO STAND':(stride.latched?'SPRINT ON  ':'')+(stride.canSlide?key('crouch')+'  /  SLIDE':''))
 if(!touch&&!pref.fullHud){
  writeHud('#mineQty',trapCount);writeHud('#waterQty',flasks)
  writeHud('#toolQty',gear.left>0?Math.ceil(gear.left)+'s':gear.charges)
 }
 writeHud('#traps',(touch?'':key('trap')+'  /  ')+snares[loadout.trap].name.toUpperCase()+' × '+trapCount+(touch?'':'     '+key('water')+'  /  HOLY WATER × '+flasks))
 if(cane.equipped){
  writeHud('#gun',(touch?'':key('sword')+'  /  ')+'CANE SWORD')
  writeHud('#rounds',cane.blocking?'GUARD':cane.action==='wind'?'DRAW':cane.action==='sweep'?'SWEEP':cane.action==='poke'?'JAB':'')
  writeHud('#reserve',stride.dodgeWait?'Dodge '+stride.dodgeWait.toFixed(1)+'s':'Dodge ready')
 }else{
  writeHud('#gun',(touch?'':key(weaponId===loadout.primary?'primary':'secondary')+'  /  ')+guns[weaponId].name.toUpperCase())
  writeHud('#rounds',String(ammo[weaponId]).padStart(2,'0'));writeHud('#reserve','/ '+reserve[weaponId])
 }
 let angle=(-yaw*180/PI%360+360)%360
 writeHud('#compass',compass[Math.round(angle/45)%8]+'  '+String(Math.floor(angle)).padStart(3,'0')+'°')
 // Project the shot cone into CSS pixels, keeping the dot and ticks a constant size.
 const radius=.5*viewportHeight*cam.projectionMatrix.elements[5]*shotSpread(buckshot())
 $('#reticle').style.setProperty('--gap',Math.round(Math.max(7,radius))+'px')
 if(hitTime>0){
  const m=$('#marker')
  m.style.opacity=String(Math.min(1,hitTime*9))
  m.style.transform='translate(-50%,-50%) scale('+(.86+.46*T.MathUtils.smoothstep(hitTime,.148,.24))+')'
 }
 $('#direction').style.transform='translate(-50%,-50%) rotate('+(hurtAngle+yaw)+'rad)';$('#direction').style.opacity=damageTime*2;$('#reticle').style.opacity=1-ads
 // Keep the brief hit flash legible over a steady warning from 45 to 10 HP.
 $('#hurt').style.opacity=damageTime*1.5
 $('#shade').style.setProperty('--low-health',String(clamp((45-hp)/35,0,1)))
 const warning=$('#warning')
 warning.style.opacity=danger?.hp>0?'1':'0'
 if(danger){
  const from=danger.g.position
  const angle=Math.atan2(from.x-hero.x,hero.z-from.z)+yaw
  warning.style.transform='translate(-50%,-50%) rotate('+angle+'rad)'
 }
 let hint=''
 const tips=pref.fullHud,alert=tips?hunters.alertLevel():0,supplyHint=cases.hint(),trialHint=mission.trial?.hint(),relicHint=descent&&mission.hint(touch?'Tap Take':key('stake'))
 if(wake.danger())hint='Blood wake  ·  Leave the ring'
 else if(danger?.hp>0)hint=attacks[danger.state]?.hint||'Incoming dive  ·  Sidestep'
 else if(ready&&!stab&&tips)hint=touch?'Tap Stake to finish':key('stake')+'   Stake  ·  Restore '+(15+(bonuses.heal||0))+' health'
 else if(tips&&ms.chant>0)hint=!ms.required.length?ms.warning:boss.ward?ms.warning+'  ·  Save your flask':ms.warning+' or interrupt with holy water'
 else if(relicHint)hint=relicHint
 else if(mission.nearCord()&&builtAs==='abbessberg')hint=touch?'Tap Turn to open the sluice':key('stake')+'   Turn the sluice wheel'
 else if(mission.nearCord())hint=touch?'Tap Pull to ring the bell':key('stake')+'   Pull the bell rope'
 else if(mission.nearFont())hint='Hold this ground or throw holy water into the font'
 else if(trialHint&&!messageTime)hint=trialHint
 else if(supplyHint&&(tips||!messageTime))hint=supplyHint
 else if(tips&&mission.mother&&!ms.escape)hint=!boss.ward?'Ward broken  ·  Aim for the glowing heart':[
  'Follow the red threads  ·  Shoot the crystals up close',
  'Stand in gold  ·  Dodge when the red circle appears',
  'Face her  ·  '+(touch||vr?'Push':key('push'))+' when the beam turns blue'
 ][ms.phase-1]
 else if(tips&&!ms.escape&&hunters.noise>=3.1)hint='Gunfire is drawing the coven'
 else if(!ms.escape&&!horde.near&&alert===2)hint='Searching  ·  Move quietly'
 else if(!ms.escape&&alert===1)hint='Suspicious  ·  Stay out of sight'
 else if(tips&&streak>1&&stats.time<streakUntil)hint=streak+' thralls in a row'
 else if(reload>0)hint=weaponId===1?'Loading bolt':'Reloading'
 else if(!cane.equipped&&!ammo[weaponId])hint='Empty · switch weapons'
 else if(!tips){
  // The current objective already guides the route. Keep the centre
  // clear between interactions, threats and time-sensitive prompts.
  if(!cane.equipped&&ammo[weaponId]<7&&!weaponId&&!messageTime)hint=touch?'Tap Reload':key('reload')+'   Reload'
 }
 else if(stats.time<6)hint=touch?'Move on left · Look on right · Drag Fire to aim':document.pointerLockElement?walkKeys()+'  Move    ·    '+key('primary')+' / '+key('secondary')+' / '+key('sword')+'  Weapons    ·    '+key('trap')+'  Trap':key('aim')+' to aim  ·  Drag to look  ·  '+walkKeys()+' to move'
 else if(ms.escape)hint=flasks?'Keep moving  ·  Water clears a path':'Reach the '+(ms.exitName||operation.exitName).toLowerCase()
 else if(ms.count===ms.required.length&&!ms.journey?.locked&&!ms.awakened)hint=ms.guards?'Hunt the remaining guards':'Enter the '+operation.arena.toLowerCase()
 // The two advisories below speak for rite sites: a hall with no rite pack
 // (the capstone) must not be told to cleanse a font or breach a wall.
 else if(builtAs==='vesper'&&!ms.font&&area===1)hint='Hold the tree or cleanse it with holy water'
 else if(ms.bell&&!ms.font)hint='Blue lamps mark the cloister doors'
 else if(flasks===4&&stats.time<10)hint=touch?'Tap Water to scatter bats':key('water')+'  ·  Throw holy water at bats or vampires'
 else if(builtAs==='vesper'&&!stats.holes&&area===0&&stats.time<15)hint='Shoot the west wall as they pass'
 else if(!cane.equipped&&ammo[weaponId]<7&&!weaponId)hint=touch?'Tap Reload':key('reload')+'   Reload'
 $('#tip').classList.toggle('relic',!!relicHint&&hint===relicHint)
 if($('#tip').textContent!==hint)$('#tip').textContent=hint
 }
 function operateXR(input){
  if(input.pause){pause();return}
  held=false
  if(flier.attached){shake(!!input.struggle);return}
  if(grip.enemy){if(input.struggle)grip.press();else grip.release();return}
  if(stab||gameOver)return
  if(input.swap){swap();return}
  if(input.push)bash()
  if(input.trap)deploy()
  if(input.load&&!swapTime&&!push.busy){
   const i=weaponId,n=transferCount(i,ammo[i],reserve[i],guns[i].cap)
   if(n){
    if(i===3)ejectDrum()
    ammo[i]+=n;reserve[i]-=n
    fireWait=Math.max(fireWait,.14*(1-((bonuses.reload||0)+(gear.left?bonuses.surge||0:0)+(aiming?bonuses.steady||0:0))/100))
    sound(i===1?'latch':'rack');say('Loaded  ·  '+ammo[i]+' / '+reserve[i],.65)
   }else say(reserve[i]?'Already loaded':'No ammunition left')
  }
  if(input.use&&hunters.visible(hero,vr.leftPosition)){
   cam.quaternion.copy(vr.leftRotation)
   try{
    if(input.use==='stake')stake()
    if(input.use==='gadget')useGear()
    if(input.use==='water')cast()
   }finally{cam.quaternion.copy(vr.headRotation)}
  }
  // Physical thrust aims with the hand holding the stake, not the head.
  if(input.stab){
   cam.quaternion.copy(vr.leftRotation)
   try{stake()}finally{cam.quaternion.copy(vr.headRotation)}
  }
  held=input.fire&&(weaponId!==1||input.startFire)
 }
 function loop(now,xrFrame){
  if(!playing||contextLost)return
  try{
   updateFrame(now,xrFrame)
   frameFailures=0
  }catch(error){
   console.error('Last Light frame interrupted',error)
   if(++frameFailures>=2){
    pause()
    pauseMessage('Rendering interrupted. Resume to retry from this position.')
   }
  }
  if(playing&&!contextLost&&!vr)frame=requestAnimationFrame(loop)
 }
 function updateFrame(now,xrFrame){
 let dt=clamp((now-last)*.001,0,.05);last=now
 const input=vr?.poll(xrFrame,hero,moveBy,!gameOver&&!victim&&!grip.enemy&&!flier.attached,dt)
 if(vr){
  if(!input){held=false;return}
  if(!vr.ready){
   held=false
   if(input.pause){pause();return}
   vr.pose(hero,weaponId,weaponId===loadout.primary?loadout.secondary:loadout.primary,weaponMotion)
   vr.render(scene,operation.name,0,'','','Tracking required')
   return
  }
  yaw=vr.yaw;move.x=input.x;move.z=input.z;move.sprint=input.sprint
  if(input.startSprint)sprintInput()
  aiming=vr.braced
 }
 stats.time+=dt
 fireWait=held?Math.max(-dt,fireWait-dt):Math.max(0,fireWait-dt);swapTime=Math.max(0,swapTime-dt);muzzle=Math.max(0,muzzle-dt);damageTime=Math.max(0,damageTime-dt)
 if(hitTime>0&&(hitTime-=dt)<=0)$('#marker').style.opacity='0'
 if(messageTime>0&&(messageTime-=dt)<=0)$('#notice').textContent=''
 if(reload>0){
  const before=1-reload/reloadLength
  reload=Math.max(0,reload-dt)
  const after=1-reload/reloadLength
  for(const [phase,cue] of reloadCues[weaponId])if(before<phase&&phase<=after)sound(cue)
  if(!reload){
   const n=Math.min(reserve[weaponId],guns[weaponId].cap-ammo[weaponId])
   ammo[weaponId]+=n;reserve[weaponId]-=n
  }
 }
 const x=axisX(),z=axisZ()
 if(huntlink?.replica){
  const blocked=gameOver||victim||grip.enemy||flier.attached
  huntlink.axes=blocked?[0,0]:[x,z]
 }
 if(!gameOver&&!victim&&!grip.enemy&&!flier.attached){
 yaw+=dt*1.7*(+!!keys[binds.lookLeft]-!!keys[binds.lookRight]);pitch=clamp(pitch+dt*1.3*(+!!keys[binds.lookUp]-!!keys[binds.lookDown]),-1.557,1.557)
 const prevX=hero.x,prevZ=hero.z
 const strideDt=dt*(huntlink?.prediction??1)
 if(strideDt>0)stride.tick(strideDt,x,z,yaw,!!(keys[binds.sprint]||move.sprint),aiming||cane.blocking,!vr&&pref.motion)
 if(huntlink?.replica){
  const dx=hero.x-prevX,dz=hero.z-prevZ
  huntlink.dx+=dx;huntlink.dz+=dz
  const travel=Math.hypot(dx,dz)
  if(strideDt>0)huntlink.pace=Math.round(travel/strideDt*100)/100
  if(travel&&(stride.sliding||stride.dodging))huntlink.axes=[(dx*Math.cos(yaw)-dz*Math.sin(yaw))/travel,(dx*Math.sin(yaw)+dz*Math.cos(yaw))/travel]
 }
 }else if(gameOver){
 gameOver-=dt;if(!cleared)hero.y=Math.max(floorY(hero.x,hero.z)+.34,hero.y-2.5*dt)
 if(gameOver<=0){stop();finish(huntlink&&huntlink.replica&&huntlink.cred
  ?{...stats,kills:huntlink.cred.kills,thralls:huntlink.cred.thralls,heads:huntlink.cred.heads,sun:huntlink.cred.sun}
  :stats);return}
 }
 weaponMotion.tick(dt,stride.moving,stride.sprint,x)
 ads+=((aiming&&reload<=0&&swapTime<=0?1:0)-ads)*(1-Math.exp(-dt*18))
 const slideLean=pref.motion?stride.lean*(1-ads):0
 cam.fov=baseFov-ads*24+(pref.motion?weaponMotion.run*4+slideLean*5:0);cam.updateProjectionMatrix()
 if(vr){
  cam.quaternion.copy(vr.headRotation);pitch=cam.rotation.x
  vr.pose(hero,weaponId,weaponId===loadout.primary?loadout.secondary:loadout.primary,weaponMotion)
  operateXR(input)
  if(!playing)return
  cam.updateMatrixWorld()
 }else cam.rotation.set(clamp(pitch+weaponMotion.lift,-1.557,1.557),yaw+weaponMotion.drift,pref.motion?-.015*x*(1-ads)-.065*slideLean:0,'YXZ')
 let renderCam=cam
 const before=stab
 stab=Math.max(0,stab-dt)
 if(victim){
  const t=duration-stab
  renderCam=blade.frame(victim,t,cam,pref.motion)
  if(blade.touching()&&victim.hp>0)kill(victim,'stake',!!huntlink?.replica)
  if(before>duration-.76&&t>=.76){burst(blade.heart,3,21);sound('ash')}
  if(!stab){blade.release(victim);victim.savePose();victim=null;renderCam=cam}
 }
 jab.pose(!victim&&stab?1-stab/.64:0)
 if(!gameOver)push.tick(dt)
 if(cane.equipped){
  if(gameOver||stab||grip.enemy||flier.attached)cane.cancel()
  else cane.tick(dt,strike)
 }
 if(held)fire()
 const worldDt=victim?dt*.24:dt
 arts.tick(worldDt)
 focusTime-=worldDt;water.tick(worldDt,monsters,hunters.swarmCenter,horde.crowd)
 partnerWater?.tick(worldDt,monsters,hunters.swarmCenter,horde.crowd)
 if(waitingFlasks.length&&!partnerWater.bottle.visible){
  const {at,dir}=waitingFlasks.shift()
  partnerWater.cast(at,dir);sound('nock',at)
 }
 const pumping=arsenal[2].pump
 arsenal[2].pump=Math.max(0,pumping-dt)
 if(weaponId===2&&pumping>.34&&arsenal[2].pump<=.34)
  fx.eject(gunPoint(port.set(.084,.012,-.31)),vr?.rayRotation||cam.quaternion,2)
 if(!gameOver){
  if(partnerGear?.left>0)partnerDamage(()=>partnerGear.tick(worldDt))
  gear.tick(worldDt);hunters.update(worldDt);updateSeals();mission.tick(worldDt,stats.time);stats.rites=mission.state.count+Number(mission.state.journey?.locked===false)
  if(!huntlink?.replica&&mission.atExit()&&!victim&&!grip.enemy&&!flier.attached){
   stats.escaped=cleared=true;gameOver=1.1;sound('bless');say('Extracted')
  }
 }
 if(!gameOver){
  const blocked=victim||grip.enemy||flier.attached||hp<=0
  if(!blocked)cases.tick(worldDt)
  if(!descent&&!huntlink?.replica)waves.tick(worldDt,mission.state,hp,blocked,vr)
  flier.tick(worldDt)
  cult?.tick(worldDt)
  horde.tick(worldDt,mission.state,gear.lure||partnerGear?.lure,vr||grip.enemy?null:renderCam)
 }
 // Keep network updates responsive through local slow-motion finishers.
 if(huntlink)huntlink.pump(dt)
 // Co-op pressure valve (branch endgame): the driver owns the words, this
 // line only lends the notice lane, anywhere in the hall, never solo.
 if(huntlink?.partner&&messageTime<=0){const p=huntlink.partner();if(p)say(p,.8)}
 danger=null;for(let e of monsters)if(e!==victim)tickEnemy(e,worldDt)
 if(!gameOver)wake.tick(dt)
 hostile.tick(monsters,wake.active)
 if(!victim)renderCam=struggleTick(dt)
 if(vr)renderCam=cam
 flier.frame(dt,renderCam,vr)
 for(let a of particles)if(a.life>0){a.life-=dt;a.v.y-=dt*a.gravity;a.o.position.addScaledVector(a.v,dt);const size=Math.max(.001,a.size*a.life/a.max)
  if(a.kind===0)a.o.scale.set(size*.25,size*2.5,size*.25)
  else if(a.kind===4){a.o.scale.set(size*.37,size*2.2,size*.42);a.o.rotation.x+=dt*17}
  else a.o.scale.setScalar(size)
  if(a.life<=0||a.o.position.y<floorY(a.o.position.x,a.o.position.z)){a.o.visible=false;a.life=0}}
 const progress=reload>0?1-reload/reloadLength:0
 const narrow=touch?clamp(cam.aspect,.57,1):1
 for(const [i,item] of arsenal.entries()){
  if(i===1&&weaponId===1&&ammo[i]&&item.feed>.025&&item.feed-dt<=.025)sound('click')
  item.feed=Math.max(0,item.feed-dt);item.rounds=ammo[i]
  heat[i]*=Math.exp(-dt*2.35)
  if(vr){
   item.cycle(0,i===weaponId?weaponMotion.kick:0,ammo[i]>0)
   if(i===weaponId){
    item.g.visible&&=!stab&&!grip.enemy&&!flier.attached
    item.flash.visible=muzzle>0&&i!==1
    if(muzzle>0)item.flashLife(Math.max(0,muzzle/muzzleMax),muzzleSide)
    item.dot.visible=item.halo.visible=item.glint.visible=i!==2
    item.magazine.visible=input.held!=='ammo'&&!(i===0&&item.g.getObjectByName('Alternate').visible)
   }
   continue
  }
  item.g.visible=!cane.equipped&&i===weaponId&&!stab&&!grip.enemy&&!flier.attached
  if(!item.g.visible)continue
  item.flash.visible=muzzle>0&&i!==1
  if(muzzle>0&&i===weaponId)item.flashLife(Math.max(0,muzzle/muzzleMax),muzzleSide)
  weaponMotion.pose(item,ads,stride.bob,stats.time,pref.motion,push.busy?0:progress,swapTime,narrow,ammo[i]>0)
  if(slideLean){
   item.g.rotation.z-=.32*slideLean
   item.g.position.y-=.038*slideLean
   item.g.position.x-=.045*slideLean
  }
  item.arms(push.pose(item,view.aspect))
 }
 sword.g.visible=cane.equipped&&!stab&&!grip.enemy&&!flier.attached
 if(sword.g.visible)sword.pose(cane,dt,stride,swapTime,view.aspect,stats.time,pref.motion)
 if(weaponId===3&&spent&&progress>.385)ejectDrum()
 fx.update(dt);blood.update(dt)
 for(const e of monsters)if(e.g.visible)e.ash.track()
 blast.position.copy(renderCam.position).addScaledVector(renderCam.getWorldDirection(pt),muzzle?.74:.05)
 const muzzlePoint=arsenal[weaponId].flash.position
 if(muzzle)gunPoint(blast.position,muzzlePoint)
 barrel.z=0
 if(!vr&&arsenal[weaponId].g.visible){
  highlight.position.copy(muzzlePoint)
  arsenal[weaponId].g.localToWorld(highlight.position)
  barrel.copy(highlight.position).project(view)
  barrel.set(.5+.5*barrel.x,.5+.5*barrel.y,pref.motion?heat[weaponId]:0)
  highlight.position.z+=.13
 }
 const hot=muzzle>0?Math.min(1,muzzle/muzzleMax):0
 fx.flare.set(blast.position.x,blast.position.y,blast.position.z,hot*(muzzleSide?.13:1))
 blast.color.setHex(victim&&victim.hp<=0?0xff9c5b:muzzle?hot>.7?0xffd9a4:0xff8d3e:0xc6d4ed)
 // Ignition is white-hot for the first frames, then cools to orange embers.
 blast.intensity=flier.attached?.11:victim?1.78:muzzle?hot**(muzzleSide?1.1:1.75)*(muzzleSide?7:25):0
 highlight.color.copy(blast.color)
 highlight.intensity=muzzle?hot**1.4*(muzzleSide?.21:1.08):0
 weaponLight.intensity=1.75+Math.max(0,Math.cos(yaw))*.91
 weaponLight.position.set(-3*Math.cos(yaw),1,3*Math.sin(yaw)+.7)
 const dark=animate(stats.time,mission.state.escape&&!stats.level,dt,renderCam.position,cult?monsters.concat(cult.members):monsters)
 const flash=weather(renderer,stats.time,renderCam.position,!vr&&pref.lightning!==false,sound)
 if(firelight.warm>.13&&(crackle-=dt)<=0){
  sound('torch');crackle=rand(.34,1.14)
 }
 const irradiance=firelight.warm+firelight.cold,local=1-Math.exp(-irradiance*.78)
 sky.intensity=1.7-1.54*dark+.17*local
 front.intensity=2.4-2.22*dark+flash*4.3;rim.intensity=3.9-3.67*dark
 weaponLight.intensity*=1-.87*dark
 weaponLight.color.setHex(0xffdfb1)
 if(irradiance>.001){
  const cold=firelight.cold/irradiance
  pt.copy(firelight.direction).normalize().applyQuaternion(inverseEye.copy(renderCam.quaternion).invert())
  weaponLight.position.normalize().lerp(pt,local)
  weaponLight.intensity+=local*3.8
  weaponLight.color.setRGB(1-.76*cold*local,.74+local*(.26*cold-.4),.46+local*(.89*cold-.38))
 }
 hearing.frame(renderCam,dt);followSpeech(dt);updateHud();gear.readouts()
 // Upload the empty flock buffers and compile their material with the
 // opening scene. All wing vertices are coincident until the first flight.
 if(firstDraw){
  fx.prepare?.(renderer)
  for(const e of monsters)e.flock.cloud.visible=true
 }
 if(vr){
  const [label,destination]=mission.goal(),p=guide(destination)
  const angle=Math.atan2(p.x-hero.x,hero.z-p.z)+yaw
  const order=Math.floor(stats.time/3),pack=mission.state.required
  const briefing=order<pack.length?'0'+(order+1)+' / 0'+pack.length+'    '+rites[pack[order]].label:''
  const notice=flier.attached?'Hold A to shake off  ·  '+Math.round(flier.shake*100)+'%':
    grip.enemy?'Hold A to struggle  ·  '+Math.round(grip.effort*100)+'%':
   !$('#boss').hidden?$('#bossName').textContent:$('#notice').textContent||briefing
  const status='HP '+hp+(shield?' +'+shield:'')+'   /   '+guns[weaponId].name+'  '+ammo[weaponId]+' | '+reserve[weaponId]+'   /   Water '+flasks+'   /   Gear '+gear.charges+'   /   Traps '+trapCount
  vr.render(scene,label,angle,Math.ceil(hero.distanceTo(p))+' m',notice,status)
 }else lens.render(scene,renderCam,rig,view,stats.time,dark)
 if(firstDraw){
  for(const e of monsters)e.flock.cloud.visible=false
  firstDraw=false
 }
 }
 function look(dx,dy){if(victim||grip.enemy||flier.attached)return;let v=(touch?pref.sense/43*2.55/clamp(Math.min(innerWidth,innerHeight),300,570):pref.sense*.000051)*(1-ads*.52);weaponMotion.turn(dx*v,dy*v);yaw-=dx*v;pitch=clamp(pitch-dy*v,-1.557,1.557)}
 function trigger(pressed){
  if(!cane.equipped){held=pressed;if(pressed)fire();return}
  if(!pressed){cane.release();return}
  if(!playing||!hp||gameOver||stab||grip.enemy||flier.attached||push.busy||swapTime>0)return
  if(cane.blocking)bash(true)
  else cane.press()
 }
 function aimInput(pressed=true){
  if(cane.equipped){
   if(touch&&controls.toggleAim){if(pressed)cane.guard=!cane.guard}
   else cane.guard=pressed
   syncAim();return
  }
  if(controls.toggleAim){
   if(!pressed)return
   aiming=!aiming
  }else aiming=pressed
  syncAim()
 }
 function sprintInput(){
  if(victim||gameOver)return
  if(stride.low){aiming=false;syncAim()}
  stride.pressSprint()
 }
 function press(code){
  if(flier.attached){if(code==='Space'||code===binds.push)shake(true);return}
  if(grip.enemy){if(code===binds.push)grip.press();return}
  keys[code]=true
  switch(code){
   case binds.fire:trigger(true);break
   case binds.aim:aimInput();break
   case binds.reload:reloadNow();break
   case binds.trap:deploy();break
   case binds.stake:stake();break
   case binds.water:cast();break
   case binds.primary:change(loadout.primary);break
   case binds.secondary:change(loadout.secondary);break
   case binds.sword:change(weaponId,true);break
   case binds.swap:swap();break
   case binds.gadget:useGear();break
   case binds.push:bash();break
   case binds.sprint:sprintInput();break
   case binds.crouch:crouch();break
  }
 }
 function release(code){
  if(code==='Tab')atlas?.expand(false)
  if(code==='Space'||code===binds.push)shake(false)
  if(code===binds.push)grip.release()
  keys[code]=false
  if(code===binds.fire)trigger(false)
  if(code===binds.aim)aimInput(false)
 }
 listen(globalThis,'keydown',e=>{
  if(!playing||e.defaultPrevented||e.metaKey)return
  const code=inputCode(e.code)
  if(!Object.values(binds).includes(code)&&!(flier.attached&&code==='Space')){
   if(atlas&&code==='Tab'&&!e.altKey&&!e.ctrlKey){
    e.preventDefault?.()
    if(!e.repeat)atlas.expand(true)
   }
   return
  }
  e.preventDefault?.()
  if(!e.repeat)press(code)
 })
 listen(globalThis,'keyup',e=>release(inputCode(e.code)))
 listen(globalThis,'wheel',e=>{if(playing&&!grip.enemy&&!flier.attached&&swapTime<=0)swap()})
 listen(globalThis,'blur',()=>{if(!vr){if(huntlink)resetInput();else pause()}})
 listen(document,'visibilitychange',()=>{if(document.hidden&&!vr)pause()})
 listen(document,'pointerlockchange',()=>{if(document.pointerLockElement===canvas)hadLock=true;else if(hadLock&&playing){if(huntlink){hadLock=false;resetInput()}else pause()}})
 if(touch){
  const controls=Object.fromEntries(['stick','fire','swap','trap','reload','aim','stake','water','push','crouch','gadget'].map(id=>[id,$('#'+id)]))
  pad=bindTouch({canvas,controls,pad:$('#touch'),move,look,active:()=>playing&&!gameOver&&!grip.enemy&&!flier.attached,
   shoot:trigger,
   actions:{swap,crouch,sprint:sprintInput,gadget:useGear,push:()=>bash(),water:cast,stake,trap:deploy,reload:reloadNow,
    aim:aimInput}
  })
  // iOS can change the visible canvas as the address bar expands or collapses.
  if(globalThis.visualViewport)listen(globalThis.visualViewport,'resize',resize)
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onmousedown=e=>{
  if(!playing||e.sourceCapabilities?.firesTouchEvents)return
  const code='Mouse'+e.button
  e.preventDefault?.()
  if(code===binds.pause)return pause()
  if(code===binds.fullscreen)return onFullscreen?.()
  if(!document.pointerLockElement)lock()
  press(code)
 }
 listen(globalThis,'mousemove',e=>{if(playing&&(document.pointerLockElement===canvas||e.buttons||!canvas.requestPointerLock&&!touch))look(e.movementX,e.movementY)})
 listen(globalThis,'mouseup',e=>release('Mouse'+e.button))
 listen(globalThis,'pointercancel',e=>{if(e.pointerType==='mouse')resetInput()})
 // The replication surface for the co-op driver: raw live state in, forced
 // state out. Only built when a hunt driver is present.
 if(huntlink)huntlink.world={
  scene,colliders,horde,stats:()=>stats,latched:flier.latched,
  // The host checks reach and cover at contact from the second hunter.
  guestPush(seat,dt,pressed){
   if(!seat){guestPush.reset();guestPushBuffer=0;return 0}
   guestEye.set(seat.x,floorY(seat.x,seat.z)+1.65,seat.z)
   // Keep an early press through a brief network delay
   // plus a frame, but never shorten the host's recovery timer.
   if(pressed)guestPushBuffer=.11
   if(seat.down||flier.latched(2))guestPushBuffer=0
   if(guestPushBuffer>0){
    if(guestPush.start()){guestPushBuffer=0;mission.parry?.(seat,seat.yaw);flier.shove(guestEye)}
    else guestPushBuffer-=dt
   }
   const before=stats.thralls
   guestPush.tick(dt)
   const kills=stats.thralls-before
   stats.thralls=before
   return kills
  },
  remote,reward:emit,hitScale:()=>operation.hit*.88**perk('armor'),equipment:()=>({...loadout,bonuses}),
  defend(s,e,pose){
   if(pose?.[0]!==5||pose[2]!==1||!guarded(s,s.yaw,e))return false
   bladeReward(s,0,8*perk('buckler'))
   return true
  },
  // Pose 5 carries guard and wind-up in the aim and reload channels.
  pose:()=>cane.equipped
   ?[5,+pitch.toFixed(3),Number(cane.blocking),cane.action==='sweep'&&!cane.contact?1:+(cane.hold/windup).toFixed(2),Number(stride.low||stride.sliding)]
   :[weaponId,+pitch.toFixed(3),+ads.toFixed(2),reload>0?+(1-reload/reloadLength).toFixed(2):0,Number(stride.low||stride.sliding)],
  guestShot(seat,rays,weapon,actor){
   const points=[],gun=Number.isInteger(weapon?.[0])&&catalog[weapon[0]]?weapon[0]:0
   const eye=new V(seat.x,floorY(seat.x,seat.z)+1.65,seat.z)
   let landed=false,head=false,reactions=0,drawn=false
   const kit=seat.kit,b=seat.bonuses||{}
   if(kit&&gun!==kit.primary&&gun!==kit.secondary)return {landed:true,head:false}
   const mod=kit?(kit.primary===gun&&kit.modified):weapon?.[1]===2?2:weapon?.[1]===true
   const signature=b.signatures?.[gun],traits=b.weapons?.[gun]||{}
   const quiet=mod===true&&(gun===0||gun===4)
   if(gun!==1){
    const reach=quiet?(gun===4?6:7):gun===2?22:17
    hunters.hear(eye,reach);horde.hear(eye,reach);mission.hear?.(eye,reach);waves.heard(reach)
   }
   for(const dir of rays.slice(0,gun===2&&mod!==true?10:1)){
    if(!Array.isArray(dir)||dir.length!==3||!dir.every(Number.isFinite))continue
    const {target,zone,point,surface,part,bone}=aimHit(0,eye,dir,2)
    if(points.length<5)points.push(shotPoint(point,target,surface))
    if(part){breach(part);landed=true;continue}
    if(target===mission){mission.ring();landed=true;continue}
    if(target?.seal){mission.shatter(target,seat);landed=true;continue}
    if(target?.fledgling||target?.cultist||target?.sentry){
     landed=true;head||=zone==='head'
     const r=point.distanceTo(eye)
     target.hit(damageFor(gun,zone,r,mod)*shotPower(b,gun,zone,r,target,weapon?.[2])*(target.sentry?mission.power(target,r,zone,weapon?.[2],seat.hp):1),aimDir)
     continue
    }
    if(target?.hp>0&&!target.thrall){
     landed=true
     if(target.ward||target.state==='down')continue
     if(!mission.mother&&!(reactions&(1<<target.id))){
      flesh(target,bone,point,zone,aimDir,gun===2?1.48:zone==='head'?1.24:gun===1?.85:1)
      reactions|=1<<target.id
     }
     if(!mission.mother&&gun===1&&mod!==true){
      const anchor=boltAnchor(target,point)
      if(anchor){target.anchor=anchor;target.pin=target.id===7?.65:3.6}
     }
     const range=point.distanceTo(eye)
     wound(target,damageFor(gun,zone,range,mod)*shotPower(b,gun,zone,range,target,weapon?.[2])*
      (mission.power?.(target,range,zone,weapon?.[2],seat.hp)??1),(gun===1?.42:gun===2?.25:.084)*(1+.65*perk('force')))
     if(zone==='head'){
      head=true
      if(casting(target))target.cast.interrupted=true
      if(signature==='abbessberg')target.wet=Math.max(target.wet||0,3)
      if(traits.draught&&!drawn&&stats.time>=seat.nextDraw&&seat.hp<100){
       drawn=true;seat.nextDraw=stats.time+3;huntlink.heal(traits.draught)
      }
     }
     if(target.state==='down'){
      if(signature==='graveyard')huntlink.heal(12)
      if(traits.harvest)emit('rounds',gun,traits.harvest)
     }
     continue
    }
    if(!target?.thrall)continue
    landed=true
    if(horde.shoot(target,zone,point,aimDir,rays.length>1?4.3:3.45)&&zone==='head')head=true
   }
   remoteShot(actor,gun,quiet,points)
   return {landed,head}
  },
  enemies:monsters,scouts,hitScout:e=>wound(e,36,.18),
  finishScout(e,seat){
   if(e===victim||e.hp<=0||e.state!=='down'||e.clock>0||dist(seat,e.g.position)>2.5)return false
   const p=new V(seat.x,floorY(seat.x,seat.z)+1.65,seat.z)
   if(!hunters.visible(p,e.torso.getWorldPosition(vTarget)))return false
   kill(e,'stake',true)
   return true
  },
  hero:()=>[hero.x,hero.y,hero.z,yaw],
  setHero:(x,z)=>{hero.y+=floorY(x,z)-floorY(hero.x,hero.z);hero.x=x;hero.z=z},
  move:()=>huntlink.axes??[0,0],moveBy:(p,x,z,r)=>moveBy(p,x,z,r,true),
  visible:(seat,to)=>hunters.visible(new V(seat.x,floorY(seat.x,seat.z)+1.65,seat.z),to),
  toast:(m,t)=>say(m,t),
  hp:()=>hp,setHp:(v,ward=shield)=>{
   if(v<hp||ward<shield){damageTime=.58;sound('pain')}
   if(ward<shield)say('Ward blocked '+(shield-ward)+'  ·  '+ward+' left',.95)
   hp=v;shield=ward
  },
  snapshot(){
   const rows=[],climbs=[],trips=[],rests=[]
   for(const e of horde.crowd)if(e.live){
    rows.push([e.id,e.g.position.x,e.g.position.z,e.spawnId,e.hp,Math.ceil(e.surge),Math.round((e.down?-e.down:e.swing)*100)])
    const a=e.climb
    if(e.rest)rests.push([e.id,e.rest.kind,e.rest.weight,e.angle,e.rest.height])
    if(e.trip)trips.push([e.id,e.trip*e.brace,+e.spill,e.angle])
    if(a)climbs.push([e.id,a.t,e.g.position.y-a.base,a.lip,a.height,a.angle])
   }
   return {t:stats.time,hp,h:[hero.x,hero.y,hero.z],yaw,rows,
    rests:rests.length?rests:undefined,
    climbs:climbs.length?climbs:undefined,trips:trips.length?trips:undefined,
    descent:mission.runSnapshot?.(),journey:mission.journeySnapshot?.(),trial:mission.trial?.snapshot(),echo:mission.echo?.snapshot(),
    guards:mission.mother?undefined:monsters.slice(0,8).map(hunters.sample),
    holes:shutters.flatMap((a,i)=>a.part.visible?[]:[i]),
    traps:traps.flatMap((t,i)=>t.active?[[i,t.g.position.x,t.g.position.z,+t.spikes.visible]]:[]),
    scouts:scouts.map(e=>e.hp>0?[e.g.position.x,e.g.position.z,e.hp,e.state==='down'?e.down:0]:null),
    casts:monsters.filter(e=>e.hp>0&&casting(e)&&!e.cast.interrupted).map(e=>{
     const c=e.cast
     return [e.id,c.kind,c.origin.x,c.origin.z,c.wind,c.yaw,c.reach,c.elapsed,c.drained,e.hp]
    }),
    alarm:waves.warning,wake:wake.snapshot(),flier:flier.snapshot(),cult:cult?.snapshot(),
    drops:drops.flatMap(({root},i)=>root.visible?[[i,root.position.x,root.position.z]]:[]),
    stats:{seals:stats.seals,kills:stats.kills,time:stats.time,thralls:stats.thralls,heads:stats.heads,sun:stats.sun},
    den:mission.snapshot?.(),boss:[monsters[7].hp,monsters[7].maxHp],
    result:gameOver?{escaped:stats.escaped,bossSlain:!!stats.bossSlain,rites:stats.rites,boss:stats.boss}:null,
    ms:mission.flags&&mission.state.required&&[Number(!!stats.bossSlain),Number(!!mission.state.escape),
      Number(!!mission.state.awakened),...mission.flags()]}
  },
  replica:s=>{
   flier.mirror(s.flier)
   cult?.mirror(s.cult)
   wake.mirror(s.wake)
   horde.mirror(s.rows,s.climbs,s.trips,s.rests)
   mission.mirrorRun?.(s.descent)
   mission.mirrorJourney?.(s.journey)
   for(const i of s.holes||[])if(shutters[i]?.part.visible)breach(shutters[i])
   if(s.guards&&!mission.mother)for(const [i,row] of s.guards.entries()){
    const e=monsters[i]
    if(e===victim||e.sealed)continue
    if(!row){if(e.hp>0)kill(e,'trap',true);continue}
    hunters.receive(e,row)
   }
   if(s.traps){
    for(const t of traps)t.g.visible=t.active=false
    for(const [i,x,z,type] of s.traps){
     const t=traps[i]
     t.g.position.set(x,floorY(x,z),z);t.spikes.visible=!!type;t.g.visible=t.active=true
    }
   }
   if(s.alarm&&!huntlink.alarm){sound('hordeAlarm');say('Horde incoming  ·  Ready your defenses',2.5)}
   huntlink.alarm=s.alarm
   if(s.scouts)for(const [i,e] of scouts.entries()){
    if(e===victim)continue
    const row=s.scouts[i]
    if(!row){
     if(e.hp>0){e.hp=e.death=0;e.g.visible=e.burn.visible=e.flock.cloud.visible=false}
     continue
    }
    const [x,z,health,down]=row
    if(e.hp<=0||e.state==='down'&&!down)reinforce(x,z,e)
    e.g.position.set(x,floorY(x,z),z)
    if(down&&e.state!=='down')hunters.down(e,down)
    e.hp=health
   }
   if(s.casts)hunters.mirrorAttacks(s.casts)
   // Fuller guest HUD (item 3): counts and mission facts ride readMirror so
   // a tab that predates ms[] simply keeps the old kills-only mirror.
   // Display keeps the host aggregates (hunt progress reads stats.kills);
   // the seat's own account rides huntlink.cred and lands only where the
   // hunt settles — per-seat credit without lying about the partner's board.
   const m=readMirror(s)
   if(s.drops){
    for(const d of drops)d.root.visible=false
    for(const [i,x,z] of s.drops){
     if(!Number.isInteger(i)||!drops[i])continue
     drops[i].root.visible=true
     drops[i].root.position.set(x,floorY(x,z)+.69,z)
    }
    if(s.stats.seals>stats.seals){
     stats.seals=s.stats.seals
     sealNotice()
    }
   }
   stats.kills=m.kills
   if(m.thralls!==undefined)stats.thralls=m.thralls
   if(m.heads!==undefined)stats.heads=m.heads
   if(m.sun!==undefined)stats.sun=m.sun
   if(m.cred)huntlink.cred=m.cred
   stats.bossSlain=m.bossSlain||stats.bossSlain
   if(m.flags&&mission.state.required){
    const keys=mission.keys()
    for(let i=0;i<keys.length;i++)mission.state[keys[i]]=!!m.flags[i]
    mission.state.count=m.flags.filter(Boolean).length
    // Run the same reveal and exit effects when the host finishes a rite
    // outside the guest's room. Assigning the flags alone leaves a sealed lord.
    if(m.awake&&!mission.state.awakened)mission.wake()
    if(m.escape&&!mission.state.escape)mission.escaped()
    mission.state.escape=m.escape
    mission.state.awakened=m.awake
    if(!m.awake||m.bossSlain){
     monsters[7].sealed=!m.awake
     monsters[7].g.visible=false
    }
   }
   mission.trial?.mirror(s.trial)
   mission.echo?.mirror(s.echo)
   // A downed guest waits for revival. Only the host's death or extraction
   // settles the shared hunt, including on grounds without a rite mirror.
   if(s.result&&!gameOver){
    const {escaped,bossSlain,rites,boss}=s.result
    Object.assign(stats,{escaped:!!escaped,bossSlain:!!bossSlain,rites,boss})
    cleared=stats.escaped
    gameOver=cleared?1.1:.78
   }
   if(s.boss){const e=monsters[7];e.maxHp=s.boss[1];e.hp=s.boss[0]}
   if(s.den)mission.mirror?.(s.den)
  },
  // Host side: force a thrall alive at a position (revival of divergent
  // guest writes that the authority never made).
  // Dual-activator rite surface (co-op polish): the host resolves every rite
  // act from either seat here; the replica tab only latches intent into useAct.
  riteAct:(seat,token)=>{if(descent)return mission.ring(seat,token);if(mission.nearCord()){mission.ring();return true}return false},
  useAct:()=>{const v=useAct;useAct=0;return v||false},
  riteTargets:()=>mission.mother||descent?[]:mission.targets,
  shatterRite:t=>mission.shatter(t),
  revive:id=>{const e=horde.crowd[id];if(e&&!e.live){e.live=true;e.down=0}}
 }
 let invulnerable=false
 return {start,pause,resume,stop,destroy,resize,building:()=>builtAs,set invulnerable(v){invulnerable=!!v}}
}
