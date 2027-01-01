import {floorY,currentMap} from './layout.js'
import {floodLevel} from './abbessberg.js'

const duration=.68,coast=.18,runSpeed=6.5
export function movement({hero,moveBy,gear,horde,hunters,sound,controls}){
 let low,eye,slide,rest,dirX,dirZ,sprint,moving,bob,foot,lean
 let dash,dodgeWait,side
 let speed,carry,autoRun,latched,scrape
 function reset(){
  low=sprint=moving=autoRun=latched=false;eye=1.65
  dash=dodgeWait=side=slide=rest=dirX=dirZ=bob=foot=lean=speed=carry=scrape=0
 }
 function noise(radius){
  hunters.hear(hero,radius)
  horde.hear(hero,radius)
 }
 function finishSlide(blocked=false,uphill=false){
  slide=0;rest=.28
  carry=blocked?0:uphill?.08:coast
  autoRun=!blocked&&!controls?.toggleSprint
 }
 function toggle(){
  if(dash)return
  // A sprint slide is a one-shot action, independent of the crouch toggle.
  if(slide){finishSlide();return}
  if(sprint){
   if(rest)return
   slide=duration;speed=gear.stim?12.3:10.2
   carry=0;sprint=autoRun=false;scrape=.33
   sound('slide');noise(7.5)
  }else{
   low=!low;autoRun=latched=false;carry=0
  }
 }
 function pressSprint(){
  if(controls?.toggleSprint)latched=!latched
  low=false
 }
 function stop(){
  // Pause and finishers should never resume a stored sprint or slide.
  dash=slide=carry=lean=0;sprint=moving=autoRun=latched=false
 }
 // Capture a world-space heading once. Sweep with the same radius and
 // maximum step as slides so diagonals cannot tunnel through a doorway.
 function dodge(x,z,yaw){
  const d=Math.hypot(x,z)
  if(d<=.1||dodgeWait||slide)return false
  stop();dash=.22;dodgeWait=.84;side=x/d
  dirX=(x*Math.cos(yaw)+z*Math.sin(yaw))/d
  dirZ=(z*Math.cos(yaw)-x*Math.sin(yaw))/d
  sound('dodge');noise(4)
  return true
 }
 function tick(dt,x,z,yaw,run,aiming,motion){
  dodgeWait=Math.max(0,dodgeWait-dt)
  rest=Math.max(0,rest-dt)
  // A slide never overwrites a toggle change made while sliding.
  if(controls?.toggleSprint)run=latched
  if(run&&low&&!aiming)low=false
  const x0=hero.x,z0=hero.z,input=Math.hypot(x,z)
  const dx=x*Math.cos(yaw)+z*Math.sin(yaw),dz=z*Math.cos(yaw)-x*Math.sin(yaw)
  const sliding=slide>0
  const dodging=dash>0
  let left=dt
  while(dash>0&&left>0){
   const t=Math.min(left,dash,.0065),distance=t*(9+3*dash/.22)
   moveBy(hero,dirX*distance,dirZ*distance,.34)
   left-=t;dash-=t
  }
  // Use the actual change in floor height after wall collision. A descending
  // step keeps the slide alive until the landing, even on a diagonal.
  if(sliding){
   const drag=gear.stim?1:horde.stride(dirX,dirZ)
   const minimum=runSpeed*(gear.stim?1.25:1)
   while(slide>0&&left>1e-8){
    const t=Math.min(left,slide,.08/speed),a=hero.x,b=hero.z
    const next=Math.max(0,speed-5.44*t)
    const distance=(speed+next)*.5*drag*t
    moveBy(hero,dirX*distance,dirZ*distance,.34)
    left-=t
    const moved=Math.hypot(hero.x-a,hero.z-b)
    if(moved<distance*.4){finishSlide(true);left=0;break}
    // Shed the component into a rail rather than pushing against it.
    if(moved<distance*.999){
     dirX=(hero.x-a)/moved;dirZ=(hero.z-b)/moved
    }
    const drop=floorY(a,b)-floorY(hero.x,hero.z)
    speed=next
    slide-=t
    // Spend kinetic energy climbing. The rise is measured along the
    // accepted path, so crossing steps sideways costs less than climbing
    // straight up. The stronger uphill resistance models catching treads.
    if(drop<0){
     speed=Math.sqrt(Math.max(0,speed*speed+2*36*drop))
    }else if(drop>moved*.025){
     slide=Math.max(slide,.14)
     speed=Math.max(minimum,Math.min(gear.stim?13:11.8,Math.sqrt(speed*speed+2*14*drop)))
    }
    if(speed<minimum*.82){finishSlide(false,true);break}
    if((scrape-=t)<=0){noise(5);scrape=.45}
    if(slide<1e-8)finishSlide()
   }
   foot=.12
  }
  if(input<=.1||aiming)autoRun=false
  sprint=!dodging&&!slide&&!low&&!aiming&&(run||autoRun)&&input>.1
  if(left>0&&(input>.1||carry)){
   const pace=low?(aiming?1.55:2.05):sprint?runSpeed:aiming?2.35:4.2
   const scale=input>.1?pace*(gear.stim?1.25:1)/Math.max(1,input):0
   // Blend the exit velocity into the requested direction. Looking to
   // the side during the slide never snaps the player sideways on exit.
   const t=Math.min(left,carry),glide=t*(carry-.5*t)/coast
   carry-=t
   const u=dirX*speed*glide+dx*scale*(left-glide)
   const v=dirZ*speed*glide+dz*scale*(left-glide)
   const drag=gear.stim?1:horde.stride(u,v)
   const steps=glide?Math.ceil(Math.hypot(u,v)/.08):1
   for(let i=0;i<steps;i++)moveBy(hero,u*drag/steps,v*drag/steps,.34)
  }
  const moved=Math.hypot(hero.x-x0,hero.z-z0)
  moving=moved>.001
  if(!moving)sprint=false
  if(sprint&&!carry){
   dirX=(hero.x-x0)/moved;dirZ=(hero.z-z0)/moved
  }
  if(moving&&!dodging&&!sliding&&input>.1){
   bob+=dt*(low?6:sprint?13:9)
   if((foot-=dt)<=0){
    const wet=currentMap()==='abbessberg'&&floorY(hero.x,hero.z)<floodLevel
    sound(wet?(low?'wadeSoft':'wade'):(low?'softStep':'step'))
    noise(low?1.2:sprint?8:3.5)
    foot=low?.61:sprint?.29:.43
   }
  }
  const target=slide?.72:low?1.03:1.65
  eye+=(target-eye)*(1-Math.exp(-dt*(slide?23:15)))
  lean+=((slide?slide/duration:0)-lean)*(1-Math.exp(-dt*21))
  const sway=moving&&!sliding&&motion?(low?.009:.027)*Math.sin(bob):0
  hero.y=floorY(hero.x,hero.z)+eye+sway
 }
 reset()
 return {reset,stop,dodge,get dodging(){return dash>0},get dodgeWait(){return dodgeWait},
  get dip(){return Math.sin(Math.PI*dash/.22)},get side(){return side},pressSprint,toggle,tick,get latched(){return latched},get moving(){return moving},get sprint(){return sprint},
  get low(){return low},get sliding(){return slide>0},get canSlide(){return sprint&&!rest},
  get bob(){return bob},get lean(){return lean}}
}
