import * as T from './three.js'
import {hunt} from './coop-hunt.js'
import {session} from './coop.js'
import {group,cyl,mesh,std,lit,glow} from './scene.js'
// Hideout boundary for co-op (branch-only increment 2). One module owns
// everything a second hunter changes on the shipped screens: the channel,
// the election, the presence loop, the roster panel, the second hero in
// the refuge and the guest's deploy lock-out. With no peer present every
// hook is inert — the panel stays hidden, no figure is ever added, and
// main.js's deploy guard returns false on the first line. BroadcastChannel
// is the v1 final transport; the session layer stays channel-injected so a
// relay could drop in later (see COOP_DESIGN.md's open platform note).
const ROOM_H=1.62
export function boundary(){
 let chan=null,me=null,driver=null,election=null,seat=0,host=false,claim=false
 let cfg={scene:null,hud:null,kit:()=>''}
 let figure=null,lastPublish=-9,lastTick=null,presence=0
 function install(isHost){
  host=isHost;seat=isHost?1:2
  if(host)cfg.onSeat?.(seat)
  const channel={postMessage:m=>chan.postMessage(m),set onmessage(f){chan.onmessage=e=>{
   if(e.data?.discover&&host){chan.postMessage({claim:true,from:1});return}
   if(e.data&&e.data.from!==seat)f({data:e.data})}}
  }
  hunt.linkTo({active:()=>active(),host:()=>host,session:()=>me})
  me=session({seat,host:isHost,channel,timeout:2.5,onAdmit:()=>cfg.onSeat?.(seat),onReject:()=>cfg.onFull?.(),
   onSnapshot:(w,t,roster)=>{if(roster)cfg.roster=roster;hunt.onSnapshot(w,t)},
   onInput:(s,i,t)=>hunt.input(s,i,t),onStart:c=>hunt.start(c)})
  if(isHost)chan.postMessage({claim:true,from:1})
  else me.join()
  sync(performance.now()/1000)
 }
 function peerSeat(){return host?2:1}
 const active=()=>me&&me.up(peerSeat())
 function hero(on){
  if(!cfg.scene)return
  if(on&&!figure){
   // A second hunter waiting by the plan table: dark coat, wide hat,
   // lantern at the hip. Prototype dressing — no behaviour lives here.
   figure=group(cfg.scene,2.15,0,1.35)
   const cloth=std(0x23262d,.05,.7),skin=std(0xfff0e4,.01,.5),iron=std(0x30252a,.6,.4)
   cyl(figure,cloth,0,ROOM_H*.58,0,.16,.33,ROOM_H*.84,10)
   cyl(figure,skin,0,ROOM_H+0.06,0,.085,.095,.17,10)
   cyl(figure,iron,0,ROOM_H+0.16,0,.2,.2,.03,12)
   cyl(figure,iron,0,ROOM_H+0.21,0,.1,.1,.08,10)
   const lamp=glow(figure,.26,ROOM_H*.62,.05,0xffce7a,.5,.5,.2)
   lamp.material.opacity=.5
   figure.rotation.y=-0.7
  }else if(!on&&figure){
   figure.removeFromParent()
   figure.traverse(o=>{if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose()})
   figure=null
  }
 }
 function panel(text){
  if(!cfg.hud)return
  cfg.hud.innerHTML=text
  cfg.hud.hidden=!text
 }
 function sync(t){
  const live=active()
  cfg.onPresence?.(!!live,host,!!me?.roster.get(peerSeat())?.ready)
  hero(live)
  if(!live){panel('');return}
  const other=me.roster.get(peerSeat())||{}
  const down=other.down?' · OFFLINE':''
  panel('<b>CO-OP</b><span>Seat '+peerSeat()+' · '+(other.name||'Hunter')+
   (other.kit?' · '+other.kit:'')+down+'</span><span>'+(host?'You hold the table — you deploy':'The host holds the table')+'</span>')
 }
 return {
  attach(o){Object.assign(cfg,o)},
  configure(o){Object.assign(cfg,o)},
  start(){
   if(chan)return
   const factory=cfg.factory||(()=>typeof BroadcastChannel==='function'?
    new BroadcastChannel('lastlight-hideout'):null)
   chan=factory()
   if(!chan){cfg.onUnavailable?.();return}
   // A background tab's timer can be throttled well past the election
   // window. Prompt the existing host instead of waiting for its next ping.
   claim=false
   chan.onmessage=e=>{if(e.data&&(e.data.claim||e.data.from===1))claim=true}
   chan.postMessage({discover:true})
   election=setTimeout(()=>{
    chan.onmessage=null
    install(!claim)
    if(cfg.drive!==false){
     this.step(performance.now()/1000)
     driver=setInterval(()=>this.step(performance.now()/1000),250)
    }
   },250)
  },
  step(t){
   if(!me)return
   // Compiling the first frame can block this tab past the peer timeout.
   // Give queued heartbeats a chance to run before declaring the host gone.
   presence+=Math.min(1.6,Math.max(0,t-(lastTick??t)));lastTick=t
   me.beat(t);me.tick(presence)
   if(t-lastPublish>1){
    lastPublish=t
    me.publish({name:host?'Host hunter':'Guest hunter',kit:cfg.kit(),ready:true,choirReady:cfg.choirReady?.()},t)
   }
   sync(t)
  },
  enter(kit){cfg.kit=typeof kit==='function'?kit:(()=>String(kit||''));if(me)this.step(performance.now()/1000)},
  get seat(){return seat},get host(){return host},get session(){return me},
  active:()=>active(),
  // Guest tabs may not start a hunt while the table is joined.
  lockedOut:()=>!!me&&!host&&active(),
  refuse(){panel('<b>LOCKED</b><span>The host starts the hunt</span>')},
  stop(){
   clearTimeout(election);clearInterval(driver);lastPublish=-9;lastTick=null;presence=0
   hunt.end();me?.leave();me=null;seat=0;host=false
   if(chan){chan.onmessage=null;chan.close?.();chan=null}
   hero(false);panel('')
  }
 }
}
export const coop=boundary()
