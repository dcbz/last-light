import * as T from './three.js'
import {weather} from './atmosphere.js'
import {floors} from './abbessberg.js'
import {mesh} from './scene.js'

const level=.009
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

// All six sheets share one target. The regular film pass follows this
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

export function floodwater(scene,lamps){
 const sources=lamps.map(l=>l.position),tints=lamps.map(()=>new T.Color())
 const time={value:0}
 const water=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{projected:{value:new T.Matrix4()},reflection:{value:null},reflecting:{value:false},mist:{value:weather()},time,sources:{value:sources},tints:{value:tints}},
  vertexShader:`varying vec3 p;varying vec4 mirrorCoord;uniform mat4 projected;
   void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    mirrorCoord=projected*vec4(p,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec3 p;
   uniform sampler2D mist,reflection;
   varying vec4 mirrorCoord;uniform bool reflecting;
   uniform float time;
   uniform vec3 sources[${lamps.length}], tints[${lamps.length}];
   void main(){
    vec2 uv=p.xz;
    vec2 drift=vec2(.026,.044)*time;
    float a=texture2D(mist,uv*vec2(.16,.74)+drift).r;
    float b=texture2D(mist,uv.yx*vec2(.63,.23)-drift).r;
    float ripple=texture2D(mist,uv*vec2(.36,1.25)+.13*b-drift).r-.5;
    float crosswave=texture2D(mist,uv*vec2(1.15,.55)+.19*a+drift).r-.5;
    vec3 n=normalize(vec3((a-.5)*.23+.12*crosswave,1.,(b-.5)*.28+.135*ripple));
    vec3 eye=normalize(cameraPosition-p);
    vec3 ray=reflect(-eye,n);
    float rim=pow(1.-max(0.,dot(eye,n)),3.);
    vec3 c=mix(vec3(.009,.058,.064),vec3(.036,.106,.126),rim)*(.73+.36*a+.28*ripple);
    for(int i=0;i<${lamps.length};i++){
     vec3 delta=sources[i]-p;
     float glossy=max(0.,dot(normalize(delta),ray));
     float shine=.03*pow(glossy,11.)+1.7*pow(glossy,180.);
     c+=tints[i]*shine/(2.+dot(delta,delta));
    }
    float opacity=.34+.32*rim;
    if(reflecting&&mirrorCoord.w>.01){
     vec2 q=mirrorCoord.xy/mirrorCoord.w*.5+.5;
     vec2 edge=smoothstep(vec2(0.),vec2(.046),min(q,1.-q));
     float fade=edge.x*edge.y;
     vec2 wave=vec2(n.x,n.z*1.85)*(.025+.065*rim);
     vec3 image=texture2D(reflection,clamp(q+wave*fade,.001,.999)).rgb;
     // Retain the submerged flagstone at steep angles and the small
     // specular lamp streaks even when a reflected window is very bright.
     c*=1.-.41*fade*rim;
     c+=min(image,vec3(3.))*vec3(.78,.93,1.)*(.46+.54*rim)*fade;
     opacity+=fade*(.048+.13*rim);
    }
    gl_FragColor=vec4(c,opacity);
   }`
 })
 for(const [l,t,r,b] of floors){
  const sheet=mesh(scene,new T.PlaneGeometry(r-l,b-t),water,(l+r)/2,level,(t+b)/2)
  sheet.rotation.x=-Math.PI/2;sheet.renderOrder=-1
 }
 scene.userData.reflectWater=planar(scene,water)
 return t=>{
  water.uniforms.reflecting.value=false
  time.value=t
  for(const [i,l] of lamps.entries())tints[i].copy(l.color).multiplyScalar(l.intensity)
 }
}
