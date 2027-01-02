import * as T from './three.js'
import {group,cyl,line,lit,glow,compact,PI} from './scene.js'
import {masonry} from './stonework.js'
import {archivolt} from './masonry.js'
import {churchyard} from './churchyard.js'
import {bellCourt} from './bell-garden.js'
import {nest} from './nest.js'
import {bats} from './bats.js'
import {moonrise} from './moonrise.js'
import {walls,portals,stairs,chute,halfSpan,cover,floors,sconces,ceilings,floorY} from './graveyard.js'

export function cemetery(scene){
 const kit=masonry(scene,walls,cover)
 const {solid,torch,light,stone,slates,blocks,brass,dark,flag}=kit
 const assets={...kit,cover,walls,portals,sconces}
 scene.userData.cemetery=true
 scene.fog=new T.FogExp2(0x4c678a,.045)
 scene.add(new T.HemisphereLight(0xa0c4ff,0x594461,.86))
 const moon=new T.DirectionalLight(0xa1cfff,1.7)
 moon.position.set(-.47,.43,-1);scene.add(moon)
 const sky=moonrise(scene)
 // A small flock clears the chapel roofs, silhouetted against the moon.
 const flock=bats(scene,true,9),west=new T.Vector3(-9,8,-9),east=new T.Vector3(41,11,-12)
 flock.cloud.material.fog=false
 flock.cloud.material.color.setScalar(.12)
 const lower=group(scene),steps=group(scene)
 for(let i=3;i<=5;i++){
  const [l,t,r,b]=floors[i],x=(l+r)/2,z=(t+b)/2
  solid(lower,flag,x,-5.16,z,r-l,.32,b-t)
  solid(lower,slates,x,ceilings[i]+.17,z,r-l,.34,b-t)
 }
 for(const {x,z,w,d,h,kind,low} of walls){
  if(kind!=='wall')continue
  solid(lower,stone,x,(low+h)*.5,z,w*2,h-low,d*2)
  for(const y of [-4.81,-4.47,h-.17])solid(lower,blocks,x,y,z,w*2+.18,.22,d*2+.18)
 }
 for(const {x,z,width} of portals){
  const top=x===25?2.5:-.5
  solid(lower,stone,x,(top-1.3)/2,z,.64,top+1.3,width)
 }
 compact(lower)
 const garden=churchyard(scene,assets),brood=nest(lower,assets),court=bellCourt(scene,assets)
 // The inclined roof follows the stairs. Each step stays within ten
 // centimetres of the continuous grade used for movement and aiming.
 for(const x of stairs){
  const r=halfSpan(x),width=2*r
  if(x===chute){
   // The coffin slide is open at its head, with timber retaining walls
   // and a set of iron runners following the grade down into the hill.
   for(const s of [-1,1]){
    const u=x+s*r
    solid(steps,stone,u,-2.07,-12,.64,6.21,10)
    solid(steps,blocks,u,1.05,-12,.69,.18,10)
    for(let i=0;i<6;i++){
     const z=-7.47-i*1.8,y=floorY(x,z),h=1.21-y
     solid(steps,kit.wood,u-s*.35,y+h*.5,z,.21,h,.24)
    }
    for(const a of [.49,.59])line(steps,dark,[x+s*a,.05,-7],[x+s*a,-4.95,-17],.04)
   }
   // The last few steps disappear into the osseous vault.
   for(const z of [-13.9,-16.8]){
    const y=floorY(x,z)
    for(const s of [-1,1])solid(steps,blocks,x+(r-.27)*s,y+1.29,z,.29,2.72,.43)
    archivolt(steps,blocks,x-r+.27,y+2.47,z,x+r-.27,z,1.19,.15)
   }
   solid(steps,slates,x,-.19,-15.34,width+.64,.42,3.89)
   light(x,-1.83,-15.67,13,6,0x5baea0,true)
   light(x,.32,-9.7,9,6,0x84c7f7,true)
  }
  for(let i=0;i<25;i++){
   const z=-7.2-i*.4,y=floorY(x,z)
   solid(steps,blocks,x,y-.18,z,width,.36,.4)
   solid(steps,slates,x,y-.064,z+.193,width-.38,.125,.063)
  }
  if(x!==chute){
   for(const s of [-1,1]){
    const a=x+s*2.5
    solid(steps,stone,a,-.52,-12,.64,4.75,11.18).rotation.x=-Math.atan(.5)
    line(steps,brass,[a-s*.46,.89,-7],[a-s*.46,-4.11,-17],.048)
    for(let j=0;j<=4;j++)cyl(steps,dark,a-s*.46,.44-1.25*j,-7-2.5*j,.04,.074,.91,8)
   }
   solid(steps,slates,x,1.56,-12,5.62,.41,11.24).rotation.x=-Math.atan(.5)
   for(const z of [-8,-11,-14,-17]){
    const y=floorY(x,z)
    for(const s of [-1,1])solid(steps,blocks,x+2.13*s,y+1.19,z,.32,2.73,.44)
    archivolt(steps,blocks,x-2.13,y+2.48,z,x+2.13,z,1.29,.14)
   }
  }
  const h=x===34?2.5:-.5
  solid(steps,stone,x,(h-1.21)/2,-17,width,h+1.21,.64)
 }
 compact(steps)
 // Hooded amber lamps mark the path. Low lights on the steps carry it
 // all the way through the change from moonlight to candlelight.
 const lamps=group(scene),glass=lit(0xffad4c)
 glass.color.multiplyScalar(3)
 for(const [x,z,dx=0,dz=0] of sconces){
  const y=floorY(x,z)+2.08
  const p=group(lamps,x,y,z)
  if(!dx&&!dz){
   cyl(p,dark,0,-1.22,0,.061,.113,1.75,8)
   cyl(p,blocks,0,-1.91,0,.19,.265,.35,8)
   for(const h of [-1.68,-.63])cyl(p,brass,0,h,0,.12,.14,.09,8)
  }else line(p,dark,[-dx*.35,-.68,-dz*.35],[0,-.29,0],.069)
  cyl(p,dark,0,-.297,0,.22,.085,.185,6)
  cyl(p,glass,0,-.17,0,.145,.14,.057,6)
  torch(x,y-.14,z,.59)
  cyl(p,dark,0,.38,0,.04,.27,.29,6)
  for(let i=0;i<6;i++)cyl(p,dark,.17*Math.sin(i*PI/3),0,.17*Math.cos(i*PI/3),.023,.021,.56,5)
  glow(scene,x+.17*dx,y,z+.17*dz,0xff943c,2.35,2.7,.44)
  light(x+.36*dx,y,z+.36*dz,z< -7?10:15,9,0xff964b)
 }
 compact(lamps)
 // Amber pinpoints drift over the grass. Reuse one buffer for the swarm.
 const seeds=new Float32Array(3*140)
 for(let i=0;i<seeds.length;i+=3){
  seeds[i]=16+23*Math.sin(i*7.1);seeds[i+1]=.22+1.2*Math.cos(i*4.2)**2;seeds[i+2]=4+9*Math.sin(i*1.73)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(seeds,3))
 const clock={value:0}
 const motes=new T.Points(geo,new T.ShaderMaterial({
  uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float clock; varying float v;
   void main(){
    vec3 pos=position;
    float t=clock*.65+position.x*6.;
    pos+=vec3(sin(t),.27*sin(t*1.7),cos(t*.8));
    vec4 p=modelViewMatrix*vec4(pos,1.);
    v=pow(.5+.5*sin(3.*t),4.)*smoothstep(0.,2.,-p.z);
    gl_Position=projectionMatrix*p;gl_PointSize=clamp(47./max(.1,-p.z),1.,9.);
   }`,
  fragmentShader:`varying float v;
   void main(){gl_FragColor=vec4(1.,.65,.18,v*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}`
 }))
 scene.add(motes)
 const blue=new T.Color(0x354d70)
 const skyLight=(x,z)=>.19+.48*T.MathUtils.smoothstep(z,-14,-6)
 return kit.build(skyLight,(t,eye)=>{
  const outside=T.MathUtils.smoothstep(eye.z,-16,-6)
  sky(t);clock.value=t
  const crossing=((t+4)%24)/11
  if(eye.z> -6&&crossing<1)flock.fly(t,crossing,west,east,1.5)
  else flock.cloud.visible=false
  garden(t,eye);brood(t,eye);court(eye)
  lower.visible=eye.z< -2
  scene.fog.color.setHex(0x331521).lerp(blue,outside)
  return .77-.17*outside
 })
}
