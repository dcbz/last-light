import * as T from './three.js'
import {weather} from './atmosphere.js'
import {floors,floorY,cover,walls,treads,floodLevel as level} from './abbessberg.js'
import {mesh} from './scene.js'

import {handheld} from './touch.js'
// Mirror the camera about the waterline. Reversing the camera's local Y
// a second time keeps winding intact. Project the water vertices using
// this same matrix, including between captures when the viewer moves.
export function reflectedView(camera,mirror){
 camera.updateWorldMatrix(true,false)
 const m=mirror.matrixWorld.copy(camera.matrixWorld),a=m.elements
 a[1]*=-1;a[9]*=-1;a[13]=2*level-a[13]
 a[4]*=-1;a[6]*=-1
 m.decompose(mirror.position,mirror.quaternion,mirror.scale)
 mirror.updateMatrixWorld()
 const projection=mirror.projectionMatrix.copy(camera.projectionMatrix)
 // Move the near plane to just above the submerged floor. Otherwise
 // the reversed camera looks straight at the underside of the vault.
 // In camera coordinates the plane is row Y of the world transform.
 const clip=new T.Vector4(a[1],a[5],a[9],a[13]-level)
 const far=new T.Vector4(Math.sign(clip.x),Math.sign(clip.y),1,1)
 far.applyMatrix4(camera.projectionMatrixInverse)
 const span=clip.dot(far)
 if(span<=.001)return false
 clip.multiplyScalar(2/span)
 const e=projection.elements
 e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
 mirror.projectionMatrixInverse.copy(projection).invert()
 return true
}

// The connected aisles share one target. The regular film pass follows this
// capture, so reflected objects never run through bloom or grading twice.
function planar(scene,water){
 const u=water.uniforms,mirror=new T.PerspectiveCamera()
 const origin=new T.Vector3(),forward=new T.Vector3(),last=new T.Vector3(),direction=new T.Vector3()
 let target,lastTime=-Infinity,justCaptured=false
 water.addEventListener('dispose',()=>{target?.dispose();target=null;u.reflection.value=null})
 return (renderer,cam,w,h,quality,t)=>{
  u.reflecting.value=false
  if(quality<1||renderer.xr?.isPresenting)return
  cam.getWorldPosition(origin);cam.getWorldDirection(forward)
  if(origin.y<=level||forward.y>Math.sin(cam.fov*Math.PI/360)+.05)return
  const high=quality>1,scale=Math.min(high?.67:.44,(high?960:576)/Math.max(w,h))
  const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
  // On Balanced, skip at least one capture between adjacent frames
  // even at low frame rates. Refresh immediately after a large view change.
  const age=t-lastTime
  const reuse=target&&width===target.width&&height===target.height&&age>=0&&
   (age<1/(high?45:24)||(!high&&justCaptured&&age<.1))&&
   direction.dot(forward)>.998&&origin.distanceToSquared(last)<.04
  justCaptured=false
  if(!reuse){
   if(!reflectedView(cam,mirror))return
   if(!target){
    target=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType})
    u.reflection.value=target.texture
   }else target.setSize(width,height)
   const shadows=renderer.shadowMap,auto=shadows.autoUpdate,needs=shadows.needsUpdate
   const visible=water.visible
   try{
    water.visible=false
    shadows.autoUpdate=shadows.needsUpdate=false
    renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,mirror)
   }finally{
    shadows.autoUpdate=auto;shadows.needsUpdate=needs;water.visible=visible
   }
   u.projected.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   last.copy(origin);direction.copy(forward);lastTime=t;justCaptured=true
  }
  u.reflecting.value=true
 }
}

// Bake the submerged stonework into the wave grid. Fields are continuous
// through doors and across room boundaries. The channels store bed depth,
// distance to solid edges and disturbance from the mill and spillways.
function basin(l,t,r,b){
 const density=handheld?2:4
 const geo=new T.PlaneGeometry(r-l,b-t,(r-l)*density,(b-t)*density)
 const positions=geo.attributes.position
 const shore=new T.BufferAttribute(new Float32Array(positions.count*3),3)
 const edges=[...walls,...cover,...treads].filter(c=>!c.base&&c.h>=level&&
  c.x+c.w>=l-1&&c.x-c.w<=r+1&&c.z+c.d>=t-1&&c.z-c.d<=b+1)
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i)+(l+r)*.5,z=(t+b)*.5-positions.getY(i)
  let edge=1
  for(const c of edges){
   const u=Math.abs(x-c.x)-c.w
   if(u>=edge)continue
   const v=Math.abs(z-c.z)-c.d
   edge=Math.min(edge,Math.max(u,v))
  }
  const east=Math.abs(Math.abs(z-14)-8)
  const jet=Math.hypot(x-55.96,Math.max(0,east-1.37))
  const mill=Math.hypot(x-24,(z+12.5)*.56)
  const force=Math.max(0,1-jet*.53,.87-mill*.43)
  shore.setXYZ(i,Math.max(0,level-floorY(x,z)),edge,force)
 }
 geo.setAttribute('basin',shore)
 return geo
}

// Only the nearest moving feet disturb the surface. Recycle rings even
// in a full rush, with two slots reserved for the local hunter.
function wakes(scene,rings,level,floorY){
 const last=new WeakMap()
 let cursor=2,step=0,previous=-1
 function follow(id,p,t,hunter){
  const track=last.get(id)
  if(!track||track.t>t||t-track.t>.6){
   last.set(id,{x:p.x,z:p.z,t})
   return
  }
  const dx=p.x-track.x,dz=p.z-track.z,d=dx*dx+dz*dz
  if(d<(hunter?.37:.81))return
  track.x=p.x;track.z=p.z;track.t=t
  if(d>10||floorY(p.x,p.z)>=level)return
  const i=hunter?step++%2:cursor
  rings[i].set(p.x,p.z,t,hunter?1:.77)
  if(!hunter&&++cursor===rings.length)cursor=2
 }
 return (t,eye,actors)=>{
  if(t<previous)for(const ring of rings)ring.z=-10
  previous=t
  if(!eye)return
  follow(scene,eye,t,true)
  const other=scene.userData.partner
  if(other?.visible)follow(other,other.position,t,false)
  for(const a of actors){
   if(!a.g?.visible||a.hp<=0)continue
   const p=a.g.position
   if(p.y<level&&(p.x-eye.x)**2+(p.z-eye.z)**2<100)follow(a,p,t,false)
  }
 }
}

export function waterSurface(scene,lamps,level,floorY){
 const sources=lamps.map(l=>l.position),tints=lamps.map(()=>new T.Color())
 const time={value:0},rings=Array.from({length:handheld?4:8},()=>new T.Vector4(0,0,-10,0))
 const wake=wakes(scene,rings,level,floorY)
 const water=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{projected:{value:new T.Matrix4()},reflection:{value:null},reflecting:{value:false},
   mist:{value:weather()},time,holy:{value:0},rings:{value:rings},sources:{value:sources},tints:{value:tints}},
  vertexShader:`varying vec3 p,bed;varying vec4 mirrorCoord;uniform mat4 projected;
   attribute vec3 basin;uniform float time;
   varying vec3 slope;
   uniform vec4 rings[${rings.length}];
   void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    bed=basin;
    mirrorCoord=projected*vec4(p,1.);
    vec2 k=vec2(1.46,2.64),j=vec2(-3.48,1.62);
    vec2 phase=vec2(dot(k,p.xz)-time*2.04,dot(j,p.xz)-time*2.72);
    vec2 grad=cos(phase)*vec2(.021,.014);
    float height=dot(sin(phase),vec2(.021,.014));
    slope=vec3(grad.x*k+grad.y*j,0.);
    for(int i=0;i<${rings.length};i++){
     vec4 ring=rings[i];
     float age=time-ring.z;
     if(age<0.||age>1.38)continue;
     vec2 delta=p.xz-ring.xy;
     float d=length(delta),offset=d-age*1.66;
     float pulse=ring.w*(1.-age*.724)*max(0.,1.-abs(offset)*1.74);
     height+=pulse*.043*sin(offset*9.);
     slope.xy+=delta/max(.04,d)*pulse*.48*cos(offset*9.);
     slope.z+=pulse;
    }
    p.y+=height*(1.+.58*bed.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec3 p,bed,slope;
   uniform sampler2D mist,reflection;uniform float holy;
   varying vec4 mirrorCoord;uniform bool reflecting;
   uniform float time;
   uniform vec3 sources[${lamps.length}],tints[${lamps.length}];
   void main(){
    vec2 uv=p.xz;
    float churn=bed.z;
    vec2 drift=vec2(.046,-.071)*time;
    vec2 flow=vec2(-uv.x,uv.y)*vec2(.24,.52)+drift;
    float a=texture2D(mist,flow).r-.5;
    float b=texture2D(mist,uv.yx*vec2(.38,.61)-drift+.14*a).r-.5;
    vec2 small=uv*vec2(1.08,1.85)+.29*vec2(a,b);
    float r=texture2D(mist,small+drift*1.7).r-.5;
    float s=texture2D(mist,small.yx*.84-drift*1.3).r-.5;
    vec2 tangent=vec2(a,b)*.29+vec2(r,s)*(.215+.42*churn)-slope.xy;
    vec3 n=normalize(vec3(tangent.x,1.,tangent.y));
    vec3 eye=normalize(cameraPosition-p);
    vec3 ray=reflect(-eye,n);
    float incidence=clamp(dot(eye,n),0.,1.);
    float rim=pow(1.-incidence,3.);
    float depth=clamp((bed.x+p.y-(${level}))/.4,0.,1.);
    float murk=1.-exp(-depth*.49/(.24+incidence));
    vec3 c=mix(vec3(.037,.143,.124),vec3(.006,.046,.057),murk)*(.94+.27*a+.14*b);
    for(int i=0;i<${lamps.length};i++){
     vec3 delta=sources[i]-p;
     float glossy=max(0.,dot(normalize(delta),ray));
     float shine=.042*pow(glossy,16.)+1.42*pow(glossy,147.);
     c+=tints[i]*shine/(2.+dot(delta,delta));
    }
    float opacity=.26+.69*murk+.13*rim;
    if(reflecting&&mirrorCoord.w>.01){
     vec2 q=mirrorCoord.xy/mirrorCoord.w*.5+.5;
     vec2 edge=smoothstep(vec2(0.),vec2(.066),min(q,1.-q));
     float fade=edge.x*edge.y;
     vec3 viewNormal=mat3(viewMatrix)*vec3(tangent.x,0.,tangent.y);
     vec2 wave=vec2(viewNormal.x,viewNormal.y+viewNormal.z*1.55)*(.118+.072*rim);
     vec3 image=texture2D(reflection,clamp(q+wave*fade,.001,.999)).rgb;
     c*=1.-.41*fade*rim;
     c+=min(image,vec3(2.6))*vec3(.73,.88,1.)*(.17+.72*rim)*fade;
     opacity+=fade*.057*rim;
    }
    // Ragged foam collects on the upstream edges of plinths and breaks
    // away from the two falls. Keep open water mostly clear.
    float froth=texture2D(mist,small*2.8+vec2(r,s)+drift*1.2).r;
    float seam=bed.y+.105*a+.143*r+.21*(p.y-(${level}));
    float wash=1.-smoothstep(.04,.34,seam);
    float foam=smoothstep(.58,.94,froth+.32*r+.22*b+.32*churn+.18*wash);
    foam*=clamp(.66*wash+churn*1.35+slope.z,0.,1.);
    foam+=.28*(1.-smoothstep(.01,.056,abs(seam-.07)))*max(.0,.68+r);
    c+=vec3(.018,.12,.14)*churn;
    c=mix(c,vec3(.46,.68,.69),foam*.86);
    // The opened sluice carries light along the crests and foam.
    c+=holy*vec3(1.,.49,.065)*(.45+.55*foam+.28*rim+.37*a+.46*b+3.1*slope.z);
    gl_FragColor=vec4(c,min(.97,opacity+.46*foam));
   }`
 })
 function tick(t,eye,actors=[],holy=false){
  water.uniforms.holy.value=+holy
  water.uniforms.reflecting.value=false
  time.value=t
  wake(t,eye,actors)
  for(const [i,l] of lamps.entries())tints[i].copy(l.color).multiplyScalar(l.intensity)
 }
 return {water,tick}
}

export function floodwater(scene,lamps){
 const {water,tick}=waterSurface(scene,lamps,level,floorY)
 for(const [l,t,r,b] of floors){
  const sheet=mesh(scene,basin(l,t,r,b),water,(l+r)/2,level,(t+b)/2)
  sheet.rotation.x=-Math.PI/2;sheet.renderOrder=-1
 }
 scene.userData.reflectWater=planar(scene,water)
 return tick
}
