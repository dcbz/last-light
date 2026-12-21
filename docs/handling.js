import * as T from './three.js'
import {group,mesh,cyl,box,lit,std,rand,PI,V} from './scene.js'
const limit=T.MathUtils.clamp
const damp=(value,target,speed,dt)=>target+(value-target)*Math.exp(-dt*speed)

export function handling(){
 let lift=0,drift=0,heat=0,kick=0,twist=0,wait=0,burst=0,run=0,pace=0,lean=0,pan=0,tilt=0
 return {
  reset(){lift=drift=heat=kick=twist=wait=burst=run=pace=lean=pan=tilt=0},
  get lift(){return lift},get drift(){return drift},get kick(){return kick},
  get run(){return run},
  cone(ads,bow){
   if(bow)return .0025*(1-ads)**2+(.009*pace+.014*run+.019*heat)*(1-.92*ads)
   return .016*(1-ads)**2+(.016*pace+.024*run+.038*heat)*(1-.96*ads)
  },
  turn(x,y){pan=limit(pan+x*.13,-.055,.055);tilt=limit(tilt+y*.1,-.042,.042)},
  impulse(bow,ads,pump=false){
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
    lift+=Math.min(climb,Math.max(0,ceiling-lift)*.34)
    drift=limit(drift+side*sway,-.077,.077)
    kick=(pump?1.6:1)*(1+.31*hip)
   }
   twist=side;heat=Math.min(1,heat+(bow?.1:.176));burst++;wait=.116
  },
  tick(dt,moving,sprint,strafe){
   wait-=dt
   if(wait<0){
    const elapsed=Math.min(dt,-wait)
    lift=damp(lift,0,10,elapsed);drift=damp(drift,0,9,elapsed);heat=damp(heat,0,7.8,elapsed)
    if(wait<-.18)burst=0
   }
   kick=damp(kick,0,21,dt);pan=damp(pan,0,12,dt);tilt=damp(tilt,0,12,dt)
   pace=damp(pace,+moving,13,dt);run=damp(run,moving&&sprint&&wait<-.1?1:0,12,dt)
   lean=damp(lean,limit(strafe,-1,1),9,dt)
  },
  pose(item,ads,bob,time,motion,progress,swap,narrow,loaded){
   const {g,flash,cycle,dot,halo,bow,glint}=item
   const hip=1-ads
   const sway=motion?hip:0
   const t=progress, smooth=T.MathUtils.smoothstep
   const reload=smooth(t,0,.18)*(1-smooth(t,.74,1))*(bow?.42:1)
   const slap=Math.sin(PI*smooth(t,.67,.77))
   const down=swap/.36, running=run*hip
   const dx=sway*(Math.sin(bob*.5)*pace*.012+Math.cos(time*1.65)*.002-pan*.37)
   const dy=sway*(Math.sin(bob)*pace*.01+Math.sin(time*2.01)*.002-tilt*.36)
   const pitch=hip*.124+kick*(.012+(bow?.041:.063)*hip)+reload*.15-slap*.04-down*.47-running*.27+tilt*sway
   const yaw=hip*.167+reload*.39+running*.43+kick*twist*.014*hip+pan*sway
   const roll=hip*(-.042-.048*lean)-reload*.97-running*.64+twist*kick*.045*hip
   g.rotation.set(pitch,yaw,roll,'YXZ')
   g.position.set(.233*narrow*hip+dx+reload*.028,
     -.307+.165*ads+dy+reload*.136-down*.27-running*.053,
     -.228+.096*ads+kick*.047-reload*.066)
   // Counter the sight motion around its actual optical centre in ADS.
   if(ads>.01){
    const center=dot.position.clone().applyQuaternion(g.quaternion)
    g.position.x-=ads*center.x
    g.position.y-=ads*(center.y-dot.position.y)
   }
   dot.visible=halo.visible=glint.visible=ads>.5
   cycle(progress,kick,loaded)
   flash.scale.setScalar(.57+.14*Math.sin(time*237))
  }
 }
}

export function effects(scene,rig,small){
 const brass=std(0xe0a852,.56,.28),dark=std(0x402719,.26,.5)
 const shells=[],holes=[],clouds=[]
 const holeGeo=new T.CircleGeometry(1,13)
 for(let i=0;i<(small?4:8);i++){
  const g=group(rig)
  cyl(g,brass,0,0,0,.006,.0065,.039)
  cyl(g,brass,0,-.022,0,.007,.007,.003)
  cyl(g,dark,0,.02,0,.0049,.0049,.001)
  g.visible=false;shells.push({g,v:new V(),age:1,spin:0})
 }
 const mark=new T.MeshBasicMaterial({color:0x160f0a,transparent:true,opacity:.91,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 for(let i=0;i<(small?24:60);i++){
  const o=mesh(scene,holeGeo,mark);o.visible=false;holes.push(o)
 }
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d')
 for(let j=0;j<34;j++){
  const x=rand(25,71),y=rand(25,71),r=rand(10,25),grad=ctx.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,'rgba(255,255,255,.24)');grad.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
 }
 const soft=new T.CanvasTexture(c)
 for(let i=0;i<(small?8:18);i++){
  const o=new T.Sprite(new T.SpriteMaterial({map:soft,color:0xd0bc9f,transparent:true,depthWrite:false}))
  scene.add(o);o.visible=false;clouds.push({o,v:new V(),age:1})
 }
 let index=0,shell=0,puff=0
 function smoke(p,size,color,opacity){
  const a=clouds[puff++%clouds.length]
  a.o.position.copy(p);a.o.visible=true;a.age=0;a.size=size;a.alpha=opacity
  a.o.material.rotation=rand(-PI,PI);a.o.material.color.setHex(color)
  a.v.set(rand(-.21,.21),rand(.28,.6),rand(-.16,.16))
 }
 return {
  smoke,
  prepare(renderer){renderer.initTexture?.(soft)},
  reset(){for(const a of shells)a.g.visible=false;for(const m of holes)m.visible=false;for(const a of clouds)a.o.visible=false},
  eject(ads){
   const a=shells[shell++%shells.length]
   a.age=0;a.spin=rand(13,29);a.g.visible=true
   a.g.position.set(.238-.169*ads,-.235+.122*ads,-.532)
   a.v.set(rand(1.32,1.86),rand(1.12,1.72),rand(.29,.62))
  },
  mark(p,normal,wood){
   const m=holes[index++%holes.length]
   m.visible=true;m.position.copy(p).addScaledVector(normal,.004)
   m.quaternion.setFromUnitVectors(new V(0,0,1),normal);m.rotateZ(rand(-PI,PI))
   m.scale.set(rand(.024,.044),rand(.025,.043),1)
   smoke(p,.57,wood?0xaa7851:0xbaa998,.58)
  },
  update(dt){
   for(const a of shells)if(a.g.visible){
    a.age+=dt;a.v.y-=6.45*dt;a.g.position.addScaledVector(a.v,dt)
    a.g.rotation.set(a.age*a.spin,a.age*22,.85+a.age*17)
    if(a.age>.52)a.g.visible=false
   }
   for(const a of clouds)if(a.o.visible){
    a.age+=dt*1.58;a.o.position.addScaledVector(a.v,dt)
    a.o.scale.setScalar(a.size*(.31+a.age));a.o.material.rotation+=dt*.63
    a.o.material.opacity=a.alpha*(1-a.age)**2
    if(a.age>1)a.o.visible=false
   }
  }
 }
}
