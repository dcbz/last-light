import {floorY} from './layout.js'
import {group,cyl,std,glow} from './scene.js'
// Co-op increment 3: the shared hunt. The host tab alone steps the world;
// the guest tab enters the host's hunt through onStart with the host's
// contract, sends only inputs, and renders from the host's snapshots. On
// the host, the guest's hunter is simulated here — kinematics against the
// live collider boxes and aimed shots that drop thralls — and every other
// seat-2 effect on the hunt screen lives in this module. The game seam is
// one `if(hunt)hunt.pump(dt)` line plus a guarded world API in game.js;
// with no session joined, hook() returns undefined and the shipped solo
// frame is byte-identical.
const RATE=1/15,SPEED=3.4,FIRE_CD=.55,REACH=22,CONE=.94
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
function heroFigure(scene,x,z,yaw){
 // Same prototype hunter the hideout figure uses: dark coat, wide hat,
 // lantern at the hip.
 const H=1.62,g=group(scene,x,0,z)
 const cloth=std(0x23262d,.05,.7),skin=std(0xfff0e4,.01,.5),iron=std(0x30252a,.6,.4)
 cyl(g,cloth,0,H*.58,0,.16,.33,H*.84,10)
 cyl(g,skin,0,H+.06,0,.085,.095,.17,10)
 cyl(g,iron,0,H+.16,0,.2,.2,.03,12)
 cyl(g,iron,0,H+.21,0,.1,.1,.08,10)
 const lamp=glow(g,.26,H*.62,.05,0xffce7a,.5,.5,.2)
 lamp.material.opacity=.5
 g.rotation.y=yaw
 return g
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
  hook(){bound={pump:dt=>this.frame(dt),world:null,pressure:1.25,replica:this.active()&&!link.host()};if(host)this.wire();return this.active()?bound:undefined},
  input(seat,i){
   if(!host||seat!==2||host.s2.down||host.s2.lost)return
   // Multiple messages can arrive between frames. Keep unconsumed edges.
   if(i.fire&&Array.isArray(i.shots)){
    for(const [j,rays] of i.shots.entries())if(Array.isArray(rays)&&host.shots.length<4)host.shots.push([rays,i.weapons?.[j]])
   }
   host.rx={...i,push:i.push||host.rx?.push,fire:i.fire&&!i.shots?.length||host.rx?.fire,use:i.use||host.rx?.use,stake:i.stake||host.rx?.stake}
  },
  // the session start handshake (both tabs see it)
  announce(c,sealed,launchId){return this.active()&&link.host()&&link.session().deploy({contract:c,sealed,launchId})},
  start(c){
   if(!this.active())return
   this.end()
   if(link.host()){
    // The host has just spawned at a valid entry on the selected ground.
    const [x,,z,yaw]=bound?.world?.hero()??[0,0,0,0]
    host={rx:null,s2:{x,z,yaw,hp:100,down:false,rev:0,lost:0,seatMsg:0,expelled:0},
    cd:0,shots:[],cred:{kills:0,thralls:0,heads:0,sun:0}};this.wire()}
   else if(deployHook){contract=c;deployHook(false)}
  },
  end(retreat=false){
   if(retreat&&host&&this.active())link.session().broadcast({aborted:true},bound.t??0)
   if(bound){bound.ally=bound.hit=bound.partner=bound.cred=undefined}
   host=null;guest=null
   if(figure)figure.removeFromParent(),figure=null
   if(ally)ally.removeFromParent(),ally=null},
  // Seat two takes damage through the horde's ally hook: it can go down
  // and the host's hero revives it by standing close, per the design. A
  // seat that dropped off the wire reads as present but inert (hp 0, down)
  // so rites and aggro ignore the frozen body during the hold window.
  wire(){if(!bound||!host)return
   bound.ally=()=>({yaw:host.s2.yaw,x:host.s2.x,z:host.s2.z,y:floorY(host.s2.x,host.s2.z)+1.4,
    hp:(host.s2.down||host.s2.lost)?0:host.s2.hp,down:host.s2.down||!!host.s2.lost})
   bound.hit=n=>{const s=host.s2;if(s.down||s.lost||s.grace>0)return;s.hp=Math.max(0,s.hp-n);if(s.hp<=0){host.rx=null;host.shots.length=0;s.hp=0;s.down=true;s.rev=0;s.downFor=0}}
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
     if(!s.lost){bound.world.guestPush?.(null);host.rx=null;host.shots.length=0;s.rev=0;s.lost=dt||Number.EPSILON;const h=bound.world
      if(h&&h.toast)h.toast('SEAT LOST  ·  holding the chair',2.2)}
     else s.lost+=dt
     s.seatMsg=1
     if(s.lost>HOLD&&!s.expelled){
      s.expelled=1
      if(figure)figure.removeFromParent(),figure=null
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
    if(!figure)figure=heroFigure(w.scene,s.x,s.z,0)
    // Let the rescued hunter clear the pack before another swipe lands.
    s.grace=Math.max(0,(s.grace||0)-dt)
    const mv=s.down?[0,0]:(host.rx?.mv||[0,0])
    if(host.rx?.aim!=null)s.yaw=host.rx.aim
    const ax=-Math.sin(s.yaw),az=-Math.cos(s.yaw)
    if(mv[0]||mv[1]){
     // Camera-local input, with -Z forward as in movement.js. Share the
     // hero collision path, including pillars, map limits and route changes.
     const step=SPEED*dt/Math.max(1,Math.hypot(...mv))
     w.moveBy(s,(-mv[0]*az-mv[1]*ax)*step,(-mv[1]*az+mv[0]*ax)*step,.34)
    }
    if(s.down){
     const h=w.hero()
     s.downFor=(s.downFor||0)+dt
     if(Math.hypot(h[0]-s.x,h[2]-s.z)<2.5){s.rev+=dt;if(s.rev>1.2){s.hp=60;s.grace=1;s.down=false;s.rev=0;s.downFor=0}}else s.rev=0
    }
    // Both seats start on the same tile. Keep the partner's hat and coat
    // out of the first-person view until the two hunters separate.
    const viewer=w.hero()
    figure.visible=Math.hypot(viewer[0]-s.x,viewer[2]-s.z)>.48
    figure.position.set(s.x,floorY(s.x,s.z),s.z);figure.rotation.y=s.yaw;figure.rotation.x=s.down?-1.45:0
    if(w.guestPush){
     host.cred.thralls+=w.guestPush(s,dt,!s.down&&host.rx?.push)
     if(host.rx)host.rx.push=false
    }
    host.cd-=dt
    let missed=false
    if(host.shots.length&&host.cd<=0){
     const before=w.stats().thralls
     const {landed,head}=w.guestShot(s,...host.shots.shift())
     host.cred.thralls+=w.stats().thralls-before
     w.stats().thralls=before
     if(head)host.cred.heads++
     // Keep the existing rite/scout aim assist for shots that missed
     // the horde, with its own slower damage cooldown.
     missed=!landed
     host.cd=.05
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
     const e=w.scouts?.find(e=>e.id===host.rx.stake)
     host.rx.stake=0
     if(e&&w.finishScout(e,s)){
      host.cred.kills++
      s.hp=Math.min(100,s.hp+15)
     }
    }
    if(host.rx?.use){host.rx.use=false;if(w.riteAct)w.riteAct()}
    if(t-(host.sent??-9)>=RATE){
     host.sent=t
     const snap=w.snapshot()
     link.session().broadcast({h:[q2(snap.h[0]),q2(snap.h[1]),q2(snap.h[2]),q2(snap.yaw)],
      s2:[q2(s.x),q2(s.z),q2(s.yaw),q2(s.hp)],hp:snap.hp,t:snap.t,
      rows:snap.rows.map(r=>[r[0],q2(r[1]),q2(r[2]),r[3],r[4],r[5]]),scouts:snap.scouts,alarm:snap.alarm,
      casts:snap.casts,den:snap.den,boss:snap.boss&&[q2(snap.boss[0]),q2(snap.boss[1])],
      stats:snap.stats,drops:snap.drops,ms:snap.ms,cred:host.cred,result:snap.result},t)
    }
   }else{
    if(!guest)guest={seen:new Set(),last:-9}
    if(!guest.snap)return
    w.replica(guest.snap)
    // Position is authoritative, but the local camera owns aim. Echoing the
    // last host yaw here would erase every mouse turn before input is sent.
    w.setHero(guest.snap.s2[0],guest.snap.s2[1])
    w.setHp(guest.snap.s2[3]??100)
    if(!ally)ally=heroFigure(w.scene,guest.snap.h[0],guest.snap.h[2],0)
    ally.visible=Math.hypot(guest.snap.h[0]-guest.snap.s2[0],guest.snap.h[2]-guest.snap.s2[1])>.48
    ally.position.set(guest.snap.h[0],floorY(guest.snap.h[0],guest.snap.h[2]),guest.snap.h[2]);ally.rotation.y=guest.snap.h[3]
    // Thin client: the guest's own fire/move leave the tab as inputs and
    // nothing else; the authoritative positions snap back on each tick.
    if(t-guest.last>=RATE){
     guest.last=t
     const st=w.stats(),fire=(st.shots??0)>(guest.ls??0);guest.ls=st.shots??0
     // Rite acts latch locally (stake near a cord, replica-guarded) and ride
     // the input frame to the authority; nothing about a rite resolves here.
     link.session().input({mv:w.move(),aim:w.hero()[3],fire,shots:b.shots?.splice(0),weapons:b.weapons?.splice(0),push:b.push,stake:b.stake,use:!!(w.useAct&&w.useAct())},t)
     b.push=false;b.stake=0
    }
   }
  },
  // the session's guest-side snapshot sink
  onSnapshot(world){
   if(!world||!link||link.host())return
   if(world.aborted){abortHook?.();return}
   guest??={last:-9};guest.snap=world
  },
  get debug(){return{host,guest,figure,ally,bound}}
 }
}
export const hunt=huntDriver()
