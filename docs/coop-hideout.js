import {hunt} from './coop-hunt.js'
import {session} from './coop.js'
import {hunterModel} from './hunter-model.js'
// Online rooms already know their roles. Only local windows elect a host.
const escapeText=value=>typeof value==='string'?value.slice(0,90).replaceAll('&','&amp;').replaceAll('<','&lt;'):''
export function boundary(){
 let online=false,chan=null,me=null,driver=null,election=null,seat=0,host=false,claim=false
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
  me=session({seat,host:isHost,channel,timeout:online?12:2.5,onAdmit:()=>cfg.onSeat?.(seat),onReject:()=>cfg.onFull?.(),
   onSnapshot:(w,t,roster)=>{if(roster)cfg.roster=roster;hunt.onSnapshot(w,t)},
   onInput:(s,i,t)=>hunt.input(s,i,t),onStart:c=>hunt.start(c)})
  if(!isHost)me.join()
  else if(!online)chan.postMessage({claim:true,from:1})
  sync(performance.now()/1000)
 }
 function peerSeat(){return host?2:1}
 const active=()=>!!me&&me.up(peerSeat())
 function hero(on){
  if(!cfg.scene)return
  if(on&&!figure){
   figure=hunterModel(cfg.scene,true)
   figure.position.set(1.96,0,1.03)
   figure.userData.pose(0,-.7)
  }else if(!on&&figure){
   figure.removeFromParent()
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
  panel('<b>CO-OP</b><span>Seat '+peerSeat()+' · '+(escapeText(other.name)||'Hunter')+
   (other.kit?' · '+escapeText(other.kit):'')+down+'</span><span>'+(host?'You hold the table — you deploy':'The host holds the table')+'</span>')
 }
 function run(isHost){
  install(isHost)
  if(cfg.drive!==false){
   const tick=()=>api.step(performance.now()/1000)
   tick()
   driver=setInterval(tick,250)
  }
 }
 const api={
  get online(){return online},
  connect(channel,isHost){
   if(chan)throw Error('Already in a room')
   chan=channel;online=true
   run(isHost)
  },
  disconnected(){
   // Preserve the role while the live hunt handles losing its partner.
   if(online&&me){clearInterval(driver);me.disconnect(peerSeat());sync()}
  },
  attach(o){Object.assign(cfg,o);hero(active())},
  animate(dt,viewer){figure?.userData.pose(dt,-.7,false,viewer.distanceTo(figure.position))},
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
    run(!claim)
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
   hunt.end();me?.leave();me=null;seat=0;host=false;online=false
   if(chan){chan.onmessage=null;chan.close?.();chan=null}
   sync()
  }
 }
 return api
}
export const coop=boundary()
