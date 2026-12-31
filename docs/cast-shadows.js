import * as T from './three.js'
import {floorY} from './layout.js'
import {handheld} from './touch.js'

const {sin,cos,asin,atan2,acos,max,min,PI,hypot}=Math
const point=new T.Vector3(),inverse=new T.Quaternion()
const flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2)

// The animation follows the smooth stair grade. The rendered treads are
// discrete, so each boot has its own spot at the actual tread height.
export function plantShadows(e){
 const {g,shadow}=e,p=g.position
 const supported=g.visible&&shadow.visible&&Math.abs(p.y-floorY(p.x,p.z))<.16
 const fade=shadow.material.opacity
 const stairs=p.z< -25&&p.x>17.6&&p.x<28.4||p.z>7&&p.x>18.6&&p.x<29
 inverse.copy(g.quaternion).invert()
 for(const {foot,contact} of e.legs){
  contact.visible=supported
  if(!supported)continue
  point.set(0,-.09,.054).applyMatrix4(foot.matrixWorld)
  const x=point.x,z=point.z,start=z< -25?18:19
  const center=stairs?start+Math.floor((x-start)/.4)*.4+.2:x,y=floorY(center,z)
  contact.material.opacity=fade*(1-T.MathUtils.smoothstep(point.y-y,.04,.3))
  contact.position.set(center,y+.016,z).sub(p).applyQuaternion(inverse)
  contact.quaternion.copy(inverse).multiply(flat)
  if(stairs)contact.scale.set(.39,.63,1)
  else{
   contact.scale.set(.48,.71,1)
   point.set(0,0,1).transformDirection(foot.matrixWorld)
   contact.rotateZ(atan2(point.x,point.z))
  }
 }
 shadow.scale.setScalar(!supported||stairs?0:e.state==='down'?1.4:.97)
 if(supported&&!stairs){
  point.setFromMatrixPosition(e.torso.matrixWorld)
  shadow.position.set(point.x,floorY(point.x,point.z)+.012,point.z).sub(p).applyQuaternion(inverse)
  shadow.quaternion.copy(inverse).multiply(flat)
 }
}

// One small spherical depth image per local light. Rasterize the animated
// joints as overlapping spheres, avoiding six scene renders per point light.
// R stores premultiplied distance, G coverage, so interpolation softens the rim.
export function castShadows(count){
 const w=handheld?128:256,h=w/2,unit=h/PI
 const data=new Uint8Array(w*h*count*2)
 const map=new T.DataTexture(data,w,h*count,T.RGFormat)
 map.wrapS=T.RepeatWrapping;map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 const a=new T.Vector3(),b=new T.Vector3()
 let origin,base,scale,opacity,ash
 function sphere(X,Y,Z,r){
  if(Y+r<ash)return
  const x=X-origin.x,y=Y-origin.y,z=Z-origin.z
  const d=hypot(x,y,z),horizontal=hypot(x,z)
  r*=scale
  if(d<r+.055||r<.006)return
  const span=asin(r/d)+.55/unit,mid=atan2(y,horizontal)
  const lo=max(0,Math.floor(h/2+(mid-span)*unit)),hi=min(h-1,Math.floor(h/2+(mid+span)*unit))
  const dot=d*cos(span),u=w/2+atan2(z,x)*unit
  const depth=min(254,Math.round(16*(d+r*.45)))
  for(let j=lo;j<=hi;j++){
   const v=(j+.5-h/2)/unit
   const edge=(dot-y*sin(v))/max(1e-6,horizontal*cos(v))
   if(edge>=1)continue
   const half=acos(max(-1,edge))*unit
   const end=Math.floor(u+half)
   for(let k=Math.floor(u-half);k<=end;k++){
    const alpha=min(1,half+.5-Math.abs(k+.5-u))*opacity
    if(alpha<=0)continue
    const i=base+2*(j*w+(k&(w-1)))
    if(data[i+1]&&data[i+1]>=alpha*255&&data[i]*255<=depth*data[i+1])continue
    data[i]=Math.round(depth*alpha);data[i+1]=Math.round(255*alpha)
   }
  }
 }
 function segment(one,two,r,n){
  a.setFromMatrixPosition(one.matrixWorld)
  b.setFromMatrixPosition(two.matrixWorld).sub(a).multiplyScalar(1/n)
  for(let i=0;i<=n;i++){sphere(a.x,a.y,a.z,r);a.add(b)}
 }
 function silhouette(e){
  if(e.cultist){
   scale=1;opacity=1;ash=-Infinity
   for(const [from,to,radius] of e.silhouette)segment(from,to,radius,4)
   return
  }
  scale=e.g.scale.x;opacity=e.hp>0?1:e.shadow.material.opacity
  ash=e.hp>0?-Infinity:e.ash.value
  segment(e.torso,e.head,.17,4)
  for(const {a,k,foot} of e.legs){
   segment(a,k,.101,4);segment(k,foot,.078,4)
   point.set(0,-.037,.09).applyMatrix4(foot.matrixWorld)
   sphere(point.x,point.y,point.z,.097)
  }
  for(const {b,el,wrist} of e.arms){
   segment(b,el,.086,3);segment(el,wrist,.068,3)
  }
 }
 function update(enemies,lamps,slots){
  let dirty=false
  // A light slot can move to another sconce. Never reuse the previous
  // silhouette, even if all its casters just vanished or became bats.
  for(const slot of slots)slot.w=slot.z>0?1:0
  for(const e of enemies){
   if(!e.g.visible)continue
   if(e.cultist){
    if(!e.hp||!e.torso.parent.visible)continue
    e.g.updateWorldMatrix(true,true)
   }else{
    e.g.updateWorldMatrix(true,false)
    e.torso.updateWorldMatrix(false,false);e.head.updateWorldMatrix(false,false)
    for(const {a,k,foot} of e.legs){
     a.updateWorldMatrix(false,false);k.updateWorldMatrix(false,false);foot.updateWorldMatrix(false,false)
    }
    for(const {b,el,wrist} of e.arms){
     b.updateWorldMatrix(false,false);el.updateWorldMatrix(false,false);wrist.updateWorldMatrix(false,false)
    }
    plantShadows(e)
   }
   if(e.state==='swarm'||e.g.scale.x<.05)continue
   for(let i=0;i<count;i++){
    const l=lamps[i]
    if(l.intensity<.05)continue
    origin=l.position
    point.setFromMatrixPosition(e.torso.matrixWorld)
    if(point.distanceToSquared(origin)>l.distance*l.distance)continue
    if(l.userData.clearPath&&l.userData.clearPath(point.x-origin.x,point.z-origin.z)<.05)continue
    base=i*w*h*2
    if(slots[i].w<1.5){
     slots[i].w+=2
     data.fill(0,base,base+w*h*2);dirty=true
    }
    silhouette(e)
   }
  }
  if(dirty)map.needsUpdate=true
 }
 return {map,update,glsl:`
 uniform sampler2D movingDepth;
 float bodyShadow(vec3 ray,float slot){
  float d=max(.01,length(ray));
  vec3 dir=ray/d;
  float u=.5+atan(dir.z,abs(dir.x)<.000001?.000001:dir.x)*.159154943;
  float v=.5+asin(clamp(dir.y,-1.,1.))*.318309886;
  vec2 mask=texture2D(movingDepth,vec2(u,(slot+clamp(v,${.5/h},${1-.5/h}))/${count}.0)).rg;
  float depth=mask.x*15.9375/max(.001,mask.y);
  return 1.-.84*mask.y*smoothstep(.035,.31,d-depth);
 }`}
}
