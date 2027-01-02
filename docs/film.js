import {partnerGlow} from './partner-glow.js'
import {textureReady} from './scene.js'
import * as T from './three.js'
import {handheld} from './touch.js'
import {lampCount} from './illumination.js'
import {weather,air} from './atmosphere.js'

// Render the cathedral and the close-focus weapon on separate depth layers.
// All tiers use one world depth sample for the air. Only desktop adds AO.
export function film(renderer,pref){
 const full=!handheld && renderer.extensions?.has('EXT_color_buffer_float')
 // Eight-bit linear targets lose almost all shadow gradations. sRGB attachments
 // encode on write and decode on sampling, leaving the lighting math linear.
 const format=full?{type:T.HalfFloatType}:{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace}
 const combined=new T.WebGLRenderTarget(1,1,format)
 const world=new T.WebGLRenderTarget(1,1,{...format,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 let outline
 const divisors=[4,4,12,12],bloom=divisors.map(()=>new T.WebGLRenderTarget(1,1,{...format,depthBuffer:false}))
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false
 const px={value:new T.Vector2()},time={value:0},direction={value:new T.Vector2()}
 const vertexShader='varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const pass=(uniforms,code)=>new T.ShaderMaterial({
  vertexShader,depthTest:false,depthWrite:false,uniforms:{px,time,...uniforms},
  fragmentShader:'varying vec2 uv0;uniform vec2 px; uniform float time;\n'+code
 })
 const empty=Array.from({length:lampCount},()=>new T.Vector4())
 const unlit=empty.map(()=>new T.Color(0))
 const blankGroves=Array.from({length:3},()=>new T.Vector3())
 const aerial=pass({
  groves:{value:blankGroves},
  flare:{value:new T.Vector4(0,0,0,0)},barrel:{value:new T.Vector3()},roseLight:{value:null},scatter:{value:false},lampTiles:{value:null},lampMask:{value:empty},lampCenter:{value:empty},
  lampFlux:{value:unlit},
  frame:{value:world.texture},depthMap:{value:world.depthTexture},mist:{value:weather()},
  inverseLens:{value:null},viewWorld:{value:null},darkness:{value:0},field:{value:null},descent:{value:false},airMap:{value:null},fieldOrigin:{value:new T.Vector2()},localLight:{value:false},choir:{value:false},cemetery:{value:false},flooded:{value:false},occlusion:{value:false}
 },`
  #define LAMP_COUNT ${lampCount}
  uniform vec4 flare;
  ${air}
  uniform vec3 barrel;
  uniform bool occlusion;
  uniform sampler2D frame;
  uniform highp sampler2D depthMap;
  // The finisher camera and normal sight use different clip planes.
  float depth(vec2 uv){
   float z=texture2D(depthMap,uv).r*2.-1.;
   return 1./(inverseLens[2][3]*z+inverseLens[3][3]);
  }
  void main(){
   vec2 uv=uv0;
   // Refract only the scene behind the hot air. The separate weapon layer
   // keeps the sights and reticle stable even after a sustained burst.
   if(barrel.z>.012){
    vec2 h=(uv0-barrel.xy)*vec2(px.y/px.x,1.);
    float plume=(1.-smoothstep(.0,.066,abs(h.x)))*smoothstep(-.02,.035,h.y)*(1.-smoothstep(.06,.23,h.y));
    vec2 waves=sin(vec2(124.,167.)*h.yx-vec2(14.,19.)*time+sin(77.*h.xy-time*9.));
    uv+=vec2(.0024,.0016)*waves*plume*barrel.z;
   }
   vec3 c=clamp(texture2D(frame,uv).rgb,0.,24.);
   float d=depth(uv0);
   float occ=0.;
   if(occlusion){
    vec2 stepUV=px*clamp(72./max(d,.1),2.,20.);
    vec2 axis=vec2(.71934,.69466);
    for(int i=0;i<6;i++){
     vec2 s=stepUV*axis*(.3+.13*float(i));
     float a=d-depth(uv0+s),b=d-depth(uv0-s);
     float nearEdge=smoothstep(.009,.14,min(a+b,.55))*(1.-smoothstep(.26,.85,max(abs(a),abs(b))));
     occ+=nearEdge;
     axis=mat2(.866,.5,-.5,.866)*axis;
    }
   }
   gl_FragColor=vec4(atmosphere(c*max(.49,1.-occ*.102),d),1.);
  }`)
 const blur=pass({source:{value:combined.texture},direction,threshold:{value:1}},`
  uniform sampler2D source;uniform vec2 direction;uniform float threshold;
  vec3 bright(vec2 uv){
   // Extract before averaging so thin flames survive minification.
   vec3 v=min(texture2D(source,uv).rgb,vec3(6.));
   return v*smoothstep(.34,1.12,max(v.r,max(v.g,v.b)));
  }
  vec3 light(vec2 uv){
   if(threshold>.5){
    vec2 d=vec2(px.x,-px.y);
    return .25*(bright(uv+px)+bright(uv-px)+bright(uv+d)+bright(uv-d));
   }
   return texture2D(source,uv).rgb;
  }
  void main(){
   vec3 c=light(uv0)*.227;
   c+=(light(uv0+direction*1.385)+light(uv0-direction*1.385))*.316;
   c+=(light(uv0+direction*3.231)+light(uv0-direction*3.231))*.0705;
   gl_FragColor=vec4(c,1.);
  }`)
 const grade=pass({frame:{value:combined.texture},glowTex:{value:bloom[1].texture},halo:{value:bloom[3].texture},strength:{value:0},wood:{value:0},toneMappingExposure:{value:1.06}},`
  #ifndef TONE_MAPPING
   #include <tonemapping_pars_fragment>
  #endif
  uniform sampler2D frame,glowTex,halo;uniform float strength,wood;
  float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
  void main(){
   vec3 c=clamp(texture2D(frame,uv0).rgb,0.,24.);
   vec3 up=texture2D(frame,uv0+vec2(0.,px.y)).rgb;
   vec3 dn=texture2D(frame,uv0-vec2(0.,px.y)).rgb;
   vec3 rt=texture2D(frame,uv0+vec2(px.x,0.)).rgb;
   vec3 lt=texture2D(frame,uv0-vec2(px.x,0.)).rgb;
   vec3 avg=clamp((up+dn+rt+lt)*.25,0.,24.);
   float diff=abs(lum(avg)-lum(c));
   // Limit sharpening to low contrast detail. Preserve tiny highlights,
   // without punching black pinholes into the light beside them.
   vec3 detail=clamp((c-avg)*.12,-c*.10,c*.12);
   c=mix(c+detail,avg,.28*smoothstep(.06,.33,diff));
   if(strength>0.)c+=strength*(texture2D(glowTex,uv0).rgb+.76*texture2D(halo,uv0).rgb);
   vec2 mid=uv0-.5;
   c*=1.15-.64*dot(mid,mid);
   c=mix(vec3(lum(c)),c,.86);
   c=max(c,vec3(0.));
   vec3 base=c*(2.36*c+.17)/(c*(2.26*c+.83)+.178);
   if(wood>0.){
    // Preserve detail in deep crimson and the black folds under the hood.
    vec3 toe=.024*smoothstep(.0,.023,c)*(1.-smoothstep(.026,.16,c));
    c=mix(base,ACESFilmicToneMapping(c+toe),wood);
   }else c=base;
   c+=vec3(.00055,.00078,.00125)*(1.-smoothstep(0.,.12,lum(c)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+floor(time*24.)*.139));
   gl_FragColor.rgb+=(noise-.5)*.005*(1.-smoothstep(.28,.78,lum(c)));
  }`)
 function draw(mat,target){
  quad.material=mat;renderer.setRenderTarget(target);renderer.render(quad,camera)
 }
 return {
  prepare(scene,cam,rig,view,progress,prime){
   if(!renderer.compileAsync)return
   return warm(renderer,scene,cam,rig,view,world,combined,progress,()=>{
    prime?.()
    this.render(scene,cam,rig,view,0)
   })
  },
  resize(w,h){
   const x=Math.max(1,Math.round(w)),y=Math.max(1,Math.round(h))
   px.value.set(1/x,1/y)
   combined.setSize(x,y);world.setSize(x,y)
   for(const [i,d] of divisors.entries())bloom[i].setSize(Math.max(1,Math.round(x/d)),Math.max(1,Math.round(y/d)))
  },
  render(scene,cam,rig,view,t,dark=0){
   const {lampMist,roseLight,cemetery,flooded,lightField}=scene.userData,u=aerial.uniforms
   // The lens survives ground changes. Rebind every sampler, including
   // unused ones, so a retired ground cannot bleed into the next render.
   if(rig.userData.flare)u.flare.value.copy(rig.userData.flare)
   else u.flare.value.w=0
   u.barrel.value.copy(rig.userData.barrel||empty[0])
   u.roseLight.value=roseLight??u.mist.value
   u.scatter.value=!!lampMist&&pref.quality>=1
   u.lampTiles.value=lampMist?.shadows??u.mist.value
   u.lampMask.value=lampMist?.slots??empty
   u.lampCenter.value=lampMist?.centers??empty
   u.lampFlux.value=lampMist?.radiance??unlit
   u.choir.value=!!scene.userData.choir
   u.cemetery.value=!!cemetery
   u.flooded.value=!!flooded
   u.groves.value=scene.userData.groves??blankGroves
   u.descent.value=!!scene.userData.airMap
   u.airMap.value=scene.userData.airMap??u.mist.value
   u.localLight.value=!!lightField
   if(scene.userData.descentOrigin)u.fieldOrigin.value.copy(scene.userData.descentOrigin)
   else u.fieldOrigin.value.set(scene.userData.choir||cemetery||flooded?38:16,40)
   u.field.value=lightField??u.mist.value
   time.value=t
   if(full&&flooded)scene.userData.reflectWater?.(renderer,cam,world.width,world.height,pref.quality,t)
   renderer.setRenderTarget(world);renderer.clear();renderer.render(scene,cam)
   u.occlusion.value=!!full&&pref.quality>=1
   u.inverseLens.value=cam.projectionMatrixInverse
   u.viewWorld.value=cam.matrixWorld
   u.darkness.value=dark
   draw(aerial,combined)
   const partner=scene.userData.partner
   if(partner?.visible){
    outline??=partnerGlow(renderer,world,combined)
    outline(partner,cam)
   }
   renderer.clearDepth();renderer.render(rig,view)
   if(pref.quality>=1){
    // Preserve the narrow glow and spread a second, diffuse halo.
    for(let i=0;i<4;i++){
     const radius=Math.max(i<2?3.4:11,(i<2?.005:.021)/px.value.y)
     direction.value.set(i%2?0:radius*px.value.x,i%2?radius*px.value.y:0)
     blur.uniforms.source.value=i?bloom[i-1].texture:combined.texture
     blur.uniforms.threshold.value=i?0:1
     draw(blur,bloom[i])
    }
   }
   // Ease between the existing vault grade and Thornwood across either
   // entrance. Never apply the outdoor exposure to the other grounds.
   const wood=flooded?T.MathUtils.smoothstep(Math.min(2-cam.position.x,-2-cam.position.z),0,3):0
   grade.uniforms.wood.value=wood
   grade.uniforms.strength.value=pref.quality>=1?(full?.33:.5)*(1-.24*wood):0
   draw(grade,null)
  }
 }
}
// Compile against the same linear targets that the film uses in play.
// Three walks hidden meshes too, including holstered weapons and dormant FX.
async function warm(renderer,scene,cam,rig,view,world,combined,progress,preview){
 const original=renderer.getRenderTarget()
 const textures=new Set()
 function collect(o){
  if(!o.material)return
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   for(const t of Object.values(m))if(t?.isTexture&&!t.isRenderTargetTexture)textures.add(t)
   for(const u of Object.values(m.uniforms||{})){
    const t=u.value
    if(t?.isTexture&&!t.isRenderTargetTexture)textures.add(t)
   }
  }
 }
 progress('Compiling shaders',2)
 scene.traverse(collect);rig.traverse(collect)
 try{
  for(const [root,camera,target] of [[scene,cam,world],[rig,view,combined]]){
   renderer.setRenderTarget(target)
   await renderer.compileAsync(root,camera)
  }
  progress('Preparing textures',3)
  let loaded=0,uploaded=0
  await Promise.all([...textures].map(async t=>{
   await textureReady(t)
   progress('Preparing textures',3+.45*(++loaded/textures.size))
  }))
  let last=performance.now()
  for(const t of textures){
   if(t.image&&!t.isDepthTexture)renderer.initTexture(t)
   uploaded++
   if(performance.now()-last>32){
    progress('Uploading textures',3.45+.55*uploaded/textures.size)
    await new Promise(r=>setTimeout(r,0))
    last=performance.now()
   }
  }
  progress('Lighting the scene',4)
  preview()
  // Wait for the actual shadow, post-process and geometry uploads without
  // blocking the UI thread on gl.finish(). Never spin on a lost context.
  const gl=renderer.getContext(),sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(sync){
   gl.flush()
   try{
    const end=performance.now()+8000
    while(performance.now()<end&&!gl.isContextLost()&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED)
     await new Promise(r=>setTimeout(r,16))
   }finally{gl.deleteSync(sync)}
  }
  if(gl.isContextLost())throw Error('Context lost while loading')
 }finally{renderer.setRenderTarget(original)}
}
