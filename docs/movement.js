import {floorY} from './layout.js'

const duration=.74
// Integrate the speed curve so a full slide travels 4.44 m at any frame rate.
const travel=t=>t*(10.2-4.2*t/duration)

export function movement({hero,moveBy,gear,horde,hunters,sound}){
 let low,eye,slide,rest,dirX,dirZ,sprint,moving,bob,foot,lean
 function reset(){
  low=sprint=moving=false;eye=1.65
  slide=rest=dirX=dirZ=bob=foot=lean=0
 }
 function noise(radius){
  hunters.hear(hero,radius)
  horde.hear(hero,radius)
 }
 function toggle(){
  low=!low
  if(low&&sprint&&!rest){
   slide=duration;rest=duration+.45
   sound('slide');noise(7.5)
  }else slide=0
  sprint=false
 }
 function stop(){
  // Pause and finishers should never resume a stored sprint or slide.
  slide=lean=0;sprint=moving=false
 }
 function tick(dt,x,z,yaw,run,aiming,motion){
  rest=Math.max(0,rest-dt)
  const x0=hero.x,z0=hero.z
  const sliding=slide>0
  const input=Math.hypot(x,z)
  sprint=!low&&!aiming&&run&&input>.1
  if(sliding){
   const before=slide
   slide=Math.max(0,slide-dt)
   // Travel along the launch vector. The camera and weapon can turn freely.
   const distance=(travel(duration-slide)-travel(duration-before))*horde.stride(dirX,dirZ)
   const steps=Math.ceil(distance/.085)
   for(let i=0;i<steps;i++){
    const a=hero.x,b=hero.z
    moveBy(hero,dirX*distance/steps,dirZ*distance/steps,.34)
    if(Math.hypot(hero.x-a,hero.z-b)<.4*distance/steps){slide=0;break}
   }
   if(before>.41&&slide<=.41&&slide>0)noise(5)
   foot=.18
  }else if(input>.1){
   const dx=x*Math.cos(yaw)+z*Math.sin(yaw),dz=z*Math.cos(yaw)-x*Math.sin(yaw)
   const speed=low?(aiming?1.55:2.05):sprint?6.5:aiming?2.35:4.2
   const scale=speed*dt/Math.max(1,input)*(gear.stim?1.25:horde.stride(dx,dz))
   moveBy(hero,dx*scale,dz*scale,.34)
  }
  const moved=Math.hypot(hero.x-x0,hero.z-z0)
  moving=moved>.001
  if(!moving)sprint=false
  if(sprint){
   dirX=(hero.x-x0)/moved;dirZ=(hero.z-z0)/moved
  }
  if(moving&&!sliding){
   bob+=dt*(low?6:sprint?13:9)
   if((foot-=dt)<=0){
    sound(low?'softStep':'step')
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
 return {reset,stop,toggle,tick,get moving(){return moving},get sprint(){return sprint},
  get low(){return low},get sliding(){return slide>0},get canSlide(){return sprint&&!rest},
  get bob(){return bob},get lean(){return lean}}
}
