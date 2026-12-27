import * as T from './three.js'
import {rand,PI,V} from './scene.js'
const limit=T.MathUtils.clamp
const damp=(value,target,speed,dt)=>target+(value-target)*Math.exp(-dt*speed)

export function handling(){
 const center=new V()
 let velocity=0,frequency=38
 let lift=0,drift=0,heat=0,kick=0,twist=0,wait=0,burst=0,run=0,pace=0,lean=0,pan=0,tilt=0
 return {
  reset(){velocity=lift=drift=heat=kick=twist=wait=burst=run=pace=lean=pan=tilt=0},
  get lift(){return lift},get drift(){return drift},get kick(){return kick},
  get run(){return run},
  cone(ads,bow){
   if(bow)return .0025*(1-ads)**2+(.009*pace+.014*run+.019*heat)*(1-.92*ads)
   return .016*(1-ads)**2+(.016*pace+.024*run+.038*heat)*(1-.96*ads)
  },
  turn(x,y){pan=limit(pan+x*.13,-.055,.055);tilt=limit(tilt+y*.1,-.042,.042)},
  impulse(bow,ads,pump=false,recoil=1){
   const hip=1-ads
   const pattern=[.18,-.22,-.53,-.26,.12,.39,.41,.31,.14,-.38,-.56,-.34]
   const side=pattern[burst%pattern.length]+rand(-.17,.17)
   if(bow){
    lift=Math.min(.136,lift+.4*(.014+heat*.006))
    drift=limit(drift+side*.0056,-.054,.054)
    kick=.6
   }else{
    const climb=pump?.023+.053*hip:.0066+.0174*hip+heat*(.0028+.0092*hip)
    const sway=pump?.022+.052*hip:.0055+.0225*hip
    // Ease into the recoil limit. Raising the sights mid-burst preserves existing climb.
    const ceiling=.112+.133*hip
    lift+=Math.min(climb*recoil,Math.max(0,ceiling-lift)*.34)
    drift=limit(drift+side*sway*recoil,-.077,.077)
    kick=recoil*(pump?1.6:1)*(1+.31*hip)
   }
   // Immediate impact followed by a short inertial push. A heavier action
   // travels farther before the return spring catches it.
   frequency=bow?32:pump?24:recoil>1.2?29:recoil<1?46:38
   velocity=kick*frequency*1.25
   kick*=.74
   twist=side;heat=Math.min(1,heat+(bow?.1:.176));burst++;wait=.116
  },
  tick(dt,moving,sprint,strafe){
   wait-=dt
   if(wait<0){
    const elapsed=Math.min(dt,-wait)
    lift=damp(lift,0,10,elapsed);drift=damp(drift,0,9,elapsed);heat=damp(heat,0,7.8,elapsed)
    if(wait<-.18)burst=0
   }
   // Closed-form critically damped spring, independent of render rate.
   const decay=Math.exp(-frequency*dt),k=velocity+frequency*kick
   kick=(kick+k*dt)*decay
   velocity=(velocity-frequency*k*dt)*decay
   pan=damp(pan,0,12,dt);tilt=damp(tilt,0,12,dt)
   pace=damp(pace,+moving,13,dt);run=damp(run,moving&&sprint&&wait<-.1?1:0,12,dt)
   lean=damp(lean,limit(strafe,-1,1),9,dt)
  },
  pose(item,ads,bob,time,motion,progress,swap,narrow,loaded){
   const {g,cycle,dot,halo,bow,glint,revolver}=item
   // Ease the shoulder and cheek weld without delaying the actual aim ray.
   ads=ads*ads*(3-2*ads)
   const hip=1-ads
   const sway=motion?hip:0
   const t=progress, smooth=T.MathUtils.smoothstep
   const reload=smooth(t,0,.18)*(1-smooth(t,.74,1))*(bow?.42:1)
   // Keep the hand on the magazine in frame through the extraction.
   const exchange=(bow||revolver||item.shotgun)?0:smooth(t,.12,.38)*(1-smooth(t,.54,.78))
   const slap=Math.sin(PI*smooth(t,.67,.77))
   const down=swap/.36, running=run*hip
   const dx=sway*(Math.sin(bob*.5)*pace*(.009+.008*running)+Math.cos(time*1.65)*.002-pan*.37)
   const dy=sway*(Math.sin(bob)*pace*(.008+.007*running)+Math.sin(time*2.01)*.002-tilt*.36)
   const pitch=hip*.124+kick*(.012+(bow?.041:.063)*hip)+reload*.15-slap*.04-down*.47-running*.27+tilt*sway
   const yaw=hip*(revolver?.205:.167)+reload*.39+running*.43+kick*twist*.014*hip+pan*sway
   const roll=hip*(-.042-.048*lean)+sway*(pan*.37+.009*pace*Math.sin(bob*.5+.5))-reload*.97-exchange*.24-running*.64+twist*kick*.045*hip
   g.rotation.set(pitch,yaw,roll,'YXZ')
   g.position.set((revolver?.281:.233)*narrow*hip+dx+reload*.028,
     -(revolver?.329:.307)*hip-dot.position.y*ads+dy+reload*.136+exchange*.044-down*.27-running*.053,
     -.228+.096*ads-(revolver?.206:0)+kick*.047-reload*.066-exchange*.12)
   // Counter the sight motion around its actual optical centre in ADS.
   if(ads>.01){
    center.copy(dot.position).applyQuaternion(g.quaternion)
    g.position.x-=ads*center.x
    g.position.y-=ads*(center.y-dot.position.y)
   }
   dot.visible=halo.visible=glint.visible=ads>.5
   cycle(progress,kick,loaded)
  }
 }
}
