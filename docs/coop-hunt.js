import {combatKit,incoming} from './coop-kit.js'
import {floorY} from './layout.js'
import {hunterModel} from './hunter-model.js'
// The host resolves combat and movement. Guests predict local movement,
// send actions on their next frame and reconcile against acknowledged input.
const RATE=1/20,INPUT=1/30,SPEED=3.4,FIRE_CD=.55,REACH=22,CONE=.94
// Seat two dropping off the wire: the chair is HELD this many seconds of
// game time for a rejoin, then the seat is expelled from the hunt.
const HOLD=20
// Mirror of the host's hunt facts for a replica tab (item 3): the snapshot's
// stats{}, ms[] and cred{} decoded into plain values. ms = [bossSlain, escape,
// awakened, ...one bit per rite in contract order]. stats{} is the HOST seat's
// own line (for partner display); cred{} is this seat's kill-class account,
// tallied by the authority at host-side resolution (per-seat credit rule).
// An old snapshot without the fields decodes to the kills-only mirror.
export function readMirror(s){
 const st=s.stats||{}
 return {kills:st.kills,thralls:st.thralls,heads:st.heads,sun:st.sun,
  cred:s.cred||null,
  bossSlain:!!(s.ms&&s.ms[0]),escape:!!(s.ms&&s.ms[1]),awake:!!(s.ms&&s.ms[2]),
  flags:s.ms?s.ms.slice(3):null}
}
const q2=v=>Math.round(v*100)/100
// Both axes share the speed limit, including diagonal corrections.
const approach=(distance,dt,gain,speed)=>Math.min(1-Math.exp(-dt*gain),speed*dt/Math.max(.00001,distance))
function predictPartner(g,snap){
 const [x,,z]=snap.h
 const delta=snap.t-g.sampleTime
 g.sampleTime=snap.t
 g.vx=g.vz=0
 // Derive velocity on the sender's clock. Receiving several packets on
 // one frame must not turn a walking pace into a sprint.
 if(delta>0&&delta<.26){
  const vx=(x-g.x)/delta,vz=(z-g.z)/delta
  if(Math.hypot(vx,vz)<13){g.vx=vx;g.vz=vz}
 }
 g.x=x;g.z=z
}
export function huntDriver(){
 let link=null,contract=null,deployHook=null,figure=null,ally=null
 let host=null,guest=null,bound=null,abortHook=null
 return {
  // wired by the hideout boundary once a session exists
  linkTo(api){link=api},
  bindDeploy(fn){deployHook=fn},
  bindAbort(fn){abortHook=fn},
  active:()=>!!link&&link.active(),
  replica:()=>!!bound?.replica,
  attached:()=>!!(bound&&bound.world),
  // main.js: a guest consumes the host's contract instead of rolling one
  takeContract(){const c=contract;contract=null;return c},
  // main.js: the hunt option for createGame; undefined keeps solo exact
  hook(){
   bound={events:[],dx:0,dz:0,prediction:1,prepare(scene,arsenal){
    const model=hunterModel(scene,false,arsenal)
    scene.userData.partner=model
    model.visible=false
    return model
   },pump:dt=>this.frame(dt),world:null,pressure:1.25,replica:this.active()&&!link.host()}
   if(host)this.wire()
   return this.active()?bound:undefined
  },
  input(seat,i){
   if(!host||seat!==2||host.s2.down||host.s2.lost)return
   // Multiple messages can arrive between frames. Keep unconsumed edges.
   if(i.fire&&Array.isArray(i.shots)){
    for(const [j,rays] of i.shots.entries())if(Array.isArray(rays)&&host.shots.length<24)host.shots.push([rays,i.weapons?.[j]])
   }
   if(Array.isArray(i.events))for(const event of i.events){
    if(['poke','sweep','dodge'].includes(event[0])&&i.pose?.[0]!==5)continue
    if(host.events.length<24)host.events.push(event)
   }
   // Reliable actions can arrive after a newer motion sample. Consume
   // their edges once, without rewinding position, heading or the ack.
   const last=host.rx
   const stale=i.id!=null&&last?.id!=null&&i.id<=last.id
   if(!stale){
    host.age=0
    host.startX=host.s2.x;host.startZ=host.s2.z
   }
   host.rx={...(stale?last:i),push:i.push||last?.push,fire:i.fire&&!i.shots?.length||last?.fire,
    use:i.use||last?.use,stake:i.stake||last?.stake,stakeGun:i.stake?i.pose?.[0]:last?.stakeGun}
  },
  // the session start handshake (both tabs see it)
  announce(c,sealed,launchId){return this.active()&&link.host()&&link.session().deploy({contract:c,sealed,launchId})},
  // Load once per launch, before combat starts. Later roster heartbeats
  // and reconnects cannot refill a shield or re-arm Last Rites.
  loaded(id){
   if(!link.host()){
    const combat=combatKit(bound.world.equipment())
    if(!combat)return false
    link.session().publish({loaded:id,combat})
    return true
   }
   const r=link.session().roster.get(2)
   if(!host||r?.loaded!==id||host.launchId!==id)return false
   const s=host.s2
   if(s.kit)return true
   const kit=combatKit(r.combat||{})
   if(!kit)return false
   s.kit=kit;s.bonuses=kit.bonuses
   s.shield=s.bonuses.startShield||0;s.revive=s.bonuses.revive||0
   return true
  },
  start(c){
   if(!this.active())return
   this.end()
   if(link.host()){
    // The host has just spawned at a valid entry on the selected ground.
    const [x,,z,yaw]=bound?.world?.hero()??[0,0,0,0]
    host={rx:null,launchId:c?.launchId,s2:{x,z,yaw,bonuses:{},shield:0,revive:0,stakes:0,nextDraw:0,hp:100,down:false,rev:0,lost:0,seatMsg:0,expelled:0},
    cd:0,shots:[],events:[],cred:{kills:0,thralls:0,heads:0,sun:0}};this.wire()}
   else if(deployHook){contract=c;deployHook(false)}
  },
  end(retreat=false){
   if(retreat&&host&&this.active())link.session().broadcast({aborted:true},bound.t??0)
   if(bound){
    bound.events.length=0;bound.dx=bound.dz=bound.t=0;bound.prediction=1
    bound.shots=bound.weapons=bound.push=bound.stake=undefined
    bound.guestBonuses=bound.ward=bound.heal=bound.credit=bound.ally=bound.hit=bound.partner=bound.cred=undefined}
   host=null;guest=null
   if(figure)figure.visible=false,figure=null
   if(ally)ally.visible=false,ally=null},
  // Seat two takes damage through the horde's ally hook: it can go down
  // and the host's hero revives it by standing close, per the design. A
  // seat that dropped off the wire reads as present but inert (hp 0, down)
  // so rites and aggro ignore the frozen body during the hold window.
  wire(){if(!bound||!host)return
   bound.credit=host.cred
   bound.heal=n=>{if(!host.s2.down)host.s2.hp=Math.min(100,host.s2.hp+n)}
   bound.ward=n=>{if(!host.s2.down)host.s2.shield=Math.max(host.s2.shield,n||0)}
   bound.guestBonuses=()=>host?.s2.bonuses??{}
   bound.ally=()=>({gun:host.rx?.pose?.[0]||0,low:!!host.rx?.pose?.[4],yaw:host.s2.yaw,pitch:host.rx?.pose?.[1]||0,x:host.s2.x,z:host.s2.z,y:floorY(host.s2.x,host.s2.z)+1.4,
    hp:(host.s2.down||host.s2.lost)?0:host.s2.hp,down:host.s2.down||!!host.s2.lost})
   bound.hit=(n,e)=>{
    const s=host.s2
    if(s.down||s.lost||s.grace>0)return 0
    if(host.age<.32&&bound.world?.defend?.(s,e,host.rx?.pose)){
     bound.world.reward('guard');return 0
    }
    const hit=incoming(n,bound.world?.hitScale?.()??1,s.bonuses)
    const absorbed=Math.min(s.shield,hit),lost=Math.min(s.hp,hit-absorbed)
    s.shield-=absorbed;s.hp-=lost
    if(!s.hp&&s.revive){
     s.hp=s.revive;s.revive=0
     bound.world?.reward?.('revive')
    }else if(!s.hp){
     host.rx=null;host.shots.length=host.events.length=0
     s.down=true;s.rev=0;s.downFor=0
    }
    return lost
   }
   // The pressure valve in words, per the coordinator's ruling: a downed
   // partner reads as a clock. Both states count — the wait to reach them
   // and the second and a half of hands on the stake — so the line is
   // never a dead end. game.js only lends the notice lane to it.
   bound.partner=()=>{const s=host.s2
    if(!s.down||s.lost)return ''
    return (s.rev>0?'Reviving partner — '+Math.max(0,1.2-s.rev).toFixed(1)+' s'
     :'Partner down — '+Math.round(s.downFor||0)+' s, reach them')}
   },
  frame(dt){
   const b=bound;if(!b||!b.world)return
   // Host left the table: the hunt ends for the guest too (COOP_DESIGN).
   // Guest left: the host holds the empty chair for HOLD seconds, then
   // expels the seat; a rejoin inside the hold resumes it where it stood.
   if(!this.active()){
    if(link.host()){
     if(!host)return
     const s=host.s2
     if(!s.lost){bound.world.guestPush?.(null);host.rx=null;host.shots.length=host.events.length=0;s.rev=0;s.lost=dt||Number.EPSILON;const h=bound.world
      if(h&&h.toast)h.toast('SEAT LOST  ·  holding the chair',2.2)}
     else s.lost+=dt
     s.seatMsg=1
     if(s.lost>HOLD&&!s.expelled){
      s.expelled=1
      if(figure)figure.visible=false,figure=null
      const h=bound.world
      if(h&&h.toast)h.toast('Seat expelled  ·  the hunt is yours alone',2.4)
     }
     return
    }
    if(!link.host()&&!(guest??(guest={})).aborted){guest.aborted=1;abortHook&&abortHook()}
    return
   }
   const w=b.world,t=(b.t??0)+dt;b.t=t
   if(link.host()){
    if(!host)return
    const s=host.s2
    if(s.lost){
     if(s.seatMsg&&w.toast)w.toast(s.expelled?'SEAT RETURNS  ·  the chair is filled':'The seat rides back in',2)
     s.lost=0;s.seatMsg=0;s.expelled=0
    }
    if(!figure)figure=hunterModel(w.scene)
    // Let the rescued hunter clear the pack before another swipe lands.
    s.grace=Math.max(0,(s.grace||0)-dt)
    host.age=(host.age||0)+dt
    const pinned=w.latched?.(2)
    const mv=pinned||s.down||host.age>.32?[0,0]:(host.rx?.mv||[0,0])
    if(host.rx?.aim!=null){
     s.yaw=host.rx.aim
     const turn=s.yaw-(host.heading??s.yaw)
     host.heading=(host.heading??s.yaw)+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*35))
    }
    const ax=-Math.sin(s.yaw),az=-Math.cos(s.yaw)
    if(mv[0]||mv[1]){
     // Camera-local input, with -Z forward as in movement.js. Share the
     // hero collision path, including pillars, map limits and route changes.
     const pace=host.rx?.pace
     const coast=Math.min(1,(.32-host.age)/.16)
     const step=coast*(Number.isFinite(pace)?Math.min(12.3,Math.max(0,pace)):SPEED)*dt/Math.max(Number.isFinite(pace)?.001:1,Math.hypot(...mv))
     w.moveBy(s,(-mv[0]*az-mv[1]*ax)*step,(-mv[1]*az+mv[0]*ax)*step,.34)
    }
    if(s.down){
     const h=w.hero()
     s.downFor=(s.downFor||0)+dt
     if(Math.hypot(h[0]-s.x,h[2]-s.z)<2.5){s.rev+=dt;if(s.rev>1.2){s.hp=60;s.grace=1;s.down=false;s.rev=0;s.downFor=0}}else s.rev=0
    }
    // Both seats start on the same tile. Keep the partner's hood and coat
    // out of the first-person view until the two hunters separate.
    const viewer=w.hero()
    const distance=Math.hypot(viewer[0]-s.x,viewer[2]-s.z)
    figure.visible=distance>.48
    figure.position.set(s.x,floorY(s.x,s.z),s.z);figure.userData.pose(dt,(host.heading??s.yaw)+Math.PI,s.down,distance,host.rx?.pose)
    if(pinned){
     host.shots.length=0
     if(host.rx)host.rx.use=host.rx.fire=host.rx.push=host.rx.stake=0
    }
    for(const event of host.events.splice(0))w.remote?.(figure,event,s)
    if(host.rx?.push)figure.userData.gear?.act('push')
    if(w.guestPush){
     host.cred.thralls+=w.guestPush(s,dt,!s.down&&host.rx?.push)
     if(host.rx)host.rx.push=false
    }
    // Carry a bounded amount of unused fire time across packet stalls.
    // Limit catch-up work to two shots per frame and 20/s sustained.
    host.cd=Math.max(-.6,host.cd-dt)
    let missed=false
    for(let n=0;n<2&&host.shots.length&&host.cd<=0;n++){
     const before=w.stats().thralls
     const {landed,head}=w.guestShot(s,...host.shots.shift(),figure)
     host.cred.thralls+=w.stats().thralls-before
     w.stats().thralls=before
     if(head)host.cred.heads++
     // Keep the existing rite/scout aim assist for shots that missed
     // the horde, with its own slower damage cooldown.
     missed||=!landed
     host.cd+=.05
    }
    host.assist=(host.assist||0)-dt
    if((missed||host.rx?.fire)&&host.assist<=0){
     host.assist=FIRE_CD

     // Seat-two shots answer rite hardware: seals and sigils
     // shatter through the authority exactly like a hero's pellet would.
     const marks=[]
     for(const t of(w.riteTargets?.()??[]))if(t.g.visible)marks.push({x:t.g.position.x,z:t.g.position.z,rite:t})
     for(const e of w.scouts||[])if(e.hp>0&&e.state!=='down'&&e.state!=='swarm')
      marks.push({x:e.g.position.x,z:e.g.position.z,scout:e})
     let best=null,bd=REACH
     for(const m of marks){
      const dx=m.x-s.x,dz=m.z-s.z,d=Math.hypot(dx,dz)
      if(d<bd&&d>1&&(dx*ax+dz*az)>CONE*d&&
       (!w.visible||w.visible(s,m.rite?.g.position??{x:m.x,y:floorY(m.x,m.z)+1.2,z:m.z}))){best=m;bd=d}
     }
     if(best?.scout)w.hitScout(best.scout)
     if(best?.rite)w.shatterRite(best.rite)
    }
    if(host.rx)host.rx.fire=false
    if(host.rx?.stake){
     const e=w.enemies?.find(e=>e.id===host.rx.stake-1)
     host.rx.stake=0
     if(e&&w.finishScout(e,s)){
      host.cred.kills++
      const b=s.bonuses
      // Handled by the authority, never by a predicted stake animation
      bound.heal(15+(b.heal||0));bound.ward((b.reprisal||0)+(b.strike||0))
      s.stakes++
      const weapon=host.rx.stakeGun??host.rx.pose?.[0]
      const id=weapon===5?s.kit?.primary:weapon??s.kit?.primary
      w.reward?.('stakeLoot',id??0,Number(b.signatures?.[id]==='choir'),Number(!!b.recycle&&s.stakes%b.recycle===0))
     }
    }
    if(host.rx?.use){if(!s.down&&!pinned)w.riteAct?.(s,host.rx.use);host.rx.use=false}
    if(b.events.length||t-(host.sent??-9)>=RATE-1e-6){
     host.sent=t
     const snap=w.snapshot()
     link.session().broadcast({events:b.events.splice(0),traps:snap.traps,guards:snap.guards,descent:snap.descent,journey:snap.journey,trial:snap.trial,echo:snap.echo,holes:snap.holes,pose:w.pose?.(),ack:host.rx?.id,h:[q2(snap.h[0]),q2(snap.h[1]),q2(snap.h[2]),q2(snap.yaw)],
      travel:host.rx?.id!=null?[q2(s.x-host.startX),q2(s.z-host.startZ)]:undefined,
      s2:[q2(s.x),q2(s.z),q2(s.yaw),q2(s.hp)],shield:s.shield,hp:snap.hp,t:snap.t,
      rests:snap.rests?.map(r=>r.map(q2)),
      climbs:snap.climbs?.map(r=>r.map(q2)),trips:snap.trips?.map(r=>r.map(q2)),
      rows:snap.rows.map(r=>[r[0],q2(r[1]),q2(r[2]),r[3],r[4],r[5],r[6]??0]),scouts:snap.scouts,alarm:snap.alarm,
      casts:snap.casts,wake:snap.wake,flier:snap.flier,cult:snap.cult,den:snap.den,boss:snap.boss&&[q2(snap.boss[0]),q2(snap.boss[1])],
      stats:snap.stats,drops:snap.drops,ms:snap.ms,cred:host.cred,result:snap.result},t)
    }
   }else{
    if(!guest?.snap)return
    const snap=guest.snap,[x,z,,hp=100]=snap.s2
    const [px,,pz]=w.hero()
    // Short gaps are ordinary jitter. Adapt to recently observed gaps,
    // but bound speculation if the host really stops responding.
    if(guest.fresh){
     const late=Math.max(0,(guest.gap||0)+dt-RATE)
     guest.grace=Math.min(.12,Math.max(late,(guest.grace||0)*.93))
     guest.gap=0
     predictPartner(guest,snap)
     const at=guest.history.get(snap.ack)
     // The host can continue using the same input across several ticks.
     // Remove travel it already simulated before replaying pending motion.
     const dx=x-px+(at?b.dx-at[0]-(snap.travel?.[0]||0):0)
     const dz=z-pz+(at?b.dz-at[1]-(snap.travel?.[1]||0):0)
     if(!guest.ready||!hp||Math.hypot(dx,dz)>8){
      w.setHero(x,z)
      guest.error=null;guest.blocked=0
     }else if(at||snap.ack!=null)guest.error={x:dx,z:dz}
     if(guest.pending){w.replica(guest.pending);guest.pending=null}
     guest.fresh=false;guest.ready=true
    }else guest.gap+=dt
    b.prediction=hp?Math.max(0,Math.min(1,(.21+guest.grace-guest.gap)/.12)):0
    if(!hp)w.setHero(x,z)
    else if(guest.error&&w.moveBy){
     const p={x:px,z:pz},e=guest.error
     const length=Math.hypot(e.x,e.z),k=approach(length,dt,10,3.6)
     w.moveBy(p,e.x*k,e.z*k,.34)
     e.x-=p.x-px;e.z-=p.z-pz
     // A changed doorway can strand prediction on the wrong side.
     // Never keep pulling the camera into a wall indefinitely.
     guest.blocked=length>.45&&Math.hypot(p.x-px,p.z-pz)<length*k*.2?(guest.blocked||0)+dt:0
     if(guest.blocked>.35){w.setHero(x,z);guest.error=null;guest.blocked=0}
     else w.setHero(p.x,p.z)
    }
    w.setHp(hp,snap.shield)
    if(!ally)ally=hunterModel(w.scene)
    const [hx,,hz,heading]=snap.h
    // Coast between samples, easing to a stop after a short outage.
    // Only project beyond the known position where the map allows it.
    const pos=ally.position,target={x:hx,z:hz}
    const lead=Math.min(.16,guest.gap+.018)
    const horizon=lead-Math.max(0,lead-.06)**2/.2
    if(w.moveBy&&(guest.vx||guest.vz)){
     const steps=Math.ceil(horizon*12.3/.16)
     for(let i=0;i<steps;i++)w.moveBy(target,guest.vx*horizon/steps,guest.vz*horizon/steps,.34)
    }
    const lag=Math.hypot(pos.x-target.x,pos.z-target.z)
    const warp=guest.heading==null||lag>8
    const k=warp?1:approach(lag,dt,27,13)
    pos.x+=(target.x-pos.x)*k;pos.z+=(target.z-pos.z)*k
    pos.y=floorY(pos.x,pos.z)
    const turn=heading-(guest.heading??heading)
    guest.heading=warp?heading:guest.heading+Math.atan2(Math.sin(turn),Math.cos(turn))*k
    const distance=Math.hypot(pos.x-px,pos.z-pz)
    ally.visible=distance>.48
    ally.userData.pose(dt,guest.heading+Math.PI,false,distance,snap.pose)
    for(const event of guest.events.splice(0))w.remote?.(ally,event)
    const mv=w.move(),aim=w.hero()[3],pose=w.pose?.()
    const change=pose?.[0]===5&&pose[2]!==guest.guard||mv[0]!==guest.mx||mv[1]!==guest.mz||pose?.[0]!==guest.weapon
    if(change||b.shots?.length||b.events.length||b.push||b.stake||t-guest.last>=INPUT-1e-6){
     guest.last=t;guest.mx=mv[0];guest.mz=mv[1];guest.weapon=pose?.[0];guest.guard=pose?.[2]
     const st=w.stats(),fire=(st.shots??0)>(guest.ls??0);guest.ls=st.shots??0
     const id=++guest.id
     guest.history.set(id,[b.dx,b.dz]);guest.history.delete(id-120)
     link.session().input({mv,aim,pose,id,pace:b.pace,events:b.events.splice(0),
      fire,shots:b.shots?.splice(0),weapons:b.weapons?.splice(0),push:b.push,stake:b.stake,use:w.useAct?.()||false},t)
     b.push=false;b.stake=0
    }
   }
  },
  // the session's guest-side snapshot sink
  onSnapshot(world){
   if(!world||!link||link.host())return
   if(world.aborted){abortHook?.();return}
   guest??={last:-9,id:0,history:new Map(),events:[]}
   // Several packets can arrive between two animation frames.
   if(world.events)for(const event of world.events)if(guest.events.length<64)guest.events.push(event)
   if(world.effectsOnly)return
   // A lightweight position sample can overtake a full world between
   // renders. Apply both without ticking the same horde snapshot twice.
   if(!world.motionOnly)guest.pending=world
   else if(!guest.snap)return
   guest.snap=world;guest.fresh=true
  },
  get debug(){return{host,guest,figure,ally,bound}}
 }
}
export const hunt=huntDriver()
