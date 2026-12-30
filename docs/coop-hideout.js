import {clear} from './refuge-plan.js'
import {hunt} from './coop-hunt.js'
import {session} from './coop.js'
import {hunterModel} from './hunter-model.js'
// Online rooms already know their roles. Only local windows elect a host.
const escapeText=value=>typeof value==='string'?value.slice(0,90).replaceAll('&','&amp;').replaceAll('<','&lt;'):''
export function boundary(){
 let online=false,chan=null,me=null,driver=null,election=null,seat=0,host=false,claim=false
 let cfg={scene:null,hud:null,kit:()=>''}
 let figure=null,lastPublish=-9,lastTick=null,presence=0
 let local=null,target=null,sent=null,elapsed=0,heading=0
 const stance=[0,0,0,0,0]
 function receive(pose){
  if(pose!==null&&(!Array.isArray(pose)||pose.length!==4||!pose.every(Number.isFinite)||
     !clear(pose[0],pose[1])||Math.abs(pose[2])>Math.PI||Math.abs(pose[3])>1.5))return
  target=pose
  if(!target&&figure)figure.visible=false
 }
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
   onRefuge:receive,onInput:(s,i,t)=>hunt.input(s,i,t),onStart:c=>hunt.start(c)})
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
   figure.visible=false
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
  if(!live){target=sent=null;panel('');return}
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
  attach(o){
   if(o.scene&&o.scene!==cfg.scene)hero(false)
   Object.assign(cfg,o);hero(active())
  },
  animate(dt,viewer,yaw,pitch,portrait=false){
   if(!active())return
   // This is the walk camera, never the cinematic conversation camera.
   // Send changes at most 20 times/s. A resting pose rides the next heartbeat.
   local=[viewer.x,viewer.z,Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch]
   elapsed+=dt
   if(!sent||elapsed>=.05&&local.some((v,i)=>v!==sent[i])){
    me.refuge(local);sent=local;elapsed=0
   }
   if(!figure)return
   if(!target||portrait){figure.visible=false;return}
   const [x,z,turn,tilt]=target,p=figure.position
   const jump=!figure.visible||Math.hypot(x-p.x,z-p.z)>1.6
   const k=jump?1:1-Math.exp(-dt*21)
   const nx=p.x+(x-p.x)*k,nz=p.z+(z-p.z)*k
   if(clear(nx,nz))p.set(nx,0,nz)
   else p.set(x,0,z)
   heading+=Math.atan2(Math.sin(turn-heading),Math.cos(turn-heading))*k
   stance[1]+=(tilt-stance[1])*k
   const distance=Math.hypot(viewer.x-p.x,viewer.z-p.z)
   figure.visible=distance>.48
   figure.userData.pose(dt,heading+Math.PI,false,distance,stance)
  },
  exit(){
   if(local&&active())me.refuge(null)
   local=sent=null;elapsed=0
   if(figure)figure.visible=false
  },
  configure(o){Object.assign(cfg,o)},
  start(){
   if(chan)return
   const factory=cfg.factory||(()=>typeof BroadcastChannel==='function'?
    new BroadcastChannel('lastlight-hideout-v4'):null)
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
    if(local&&active())me.refuge(local)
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
   api.exit();hunt.end();me?.leave();me=null;seat=0;host=false;online=false
   if(chan){chan.onmessage=null;chan.close?.();chan=null}
   sync()
  }
 }
 return api
}
export const coop=boundary()
