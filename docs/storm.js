import * as T from './three.js'
import {handheld} from './touch.js'
import {skylight} from './illumination.js'

const smooth=T.MathUtils.smoothstep
function randomSequence(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
}

// All timing uses the mission clock. Pausing between the flash and the
// thunder holds the sound until the player resumes.
export function lightning(){
 let next,previous=Infinity,age,delay,side,power,rng
 return (t,enabled,sound)=>{
  if(t<previous){
   rng=randomSequence(126)
   next=3.12;age=Infinity;delay=Infinity;side=-1;power=1
  }
  if(t>=next){
   age=0;side=rng()<.5?1:-1;power=.77+.23*rng()
   delay=.61+1.12*rng()
   next=t+8.2+6.4*rng()
  }else if(t>previous)age+=t-previous
  previous=t
  if(delay<Infinity&&age>=delay){delay=Infinity;sound('thunder')}
  // One rolling pulse per strike. A quick rise gives way to a long afterglow.
  const intensity=enabled?power*smooth(age,0,.062)*(1-smooth(age,.105,.78)):0
  return {intensity,side}
 }
}

// Sample the gaps left by each broken roof slab. Drops start at those gaps,
// descend in world space and leave expanding rings on exposed flagstones.
function rainfall(scene,gaps){
 const rng=randomSequence(335),spots=[],params=[],uv=[],indices=[]
 function drop(x,z,top,ripple){
  const id=spots.length/3,seed=rng(),speed=.61+.53*rng()
  for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
   spots.push(x,top,z);params.push(seed,speed,ripple);uv.push(u,v)
  }
  indices.push(id,id+1,id+2,id,id+2,id+3)
 }
 const count=handheld?2700:5100
 for(let i=0;i<count;i++){
  const ring=i%6===0?1:0
  if(i%10<5){
   const j=Math.floor(rng()*20),[a,b]=gaps[j]
   drop(a+.08+rng()*(b-a-.16),-14.25+j*1.5+(rng()-.5)*1.32,12.38,ring)
  }else if(i%10<9)drop(13.12+rng()*7.1,-11.55+18.02*rng(),16,ring)
  else drop(-5+rng()*10,15.65+rng()*14,15,ring)
 }
 const geo=new T.BufferGeometry()
 for(const [key,values,n] of [['position',spots,3],['parameters',params,3],['uv',uv,2]])
  geo.setAttribute(key,new T.Float32BufferAttribute(values,n))
 geo.setIndex(indices)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{clock:{value:0},flash:{value:0}},
  vertexShader:`attribute vec3 parameters;
   uniform float clock,flash;
   varying vec2 coord;
   varying float age,ring,opacity;
   void main(){
    vec3 p=position;
    float seed=parameters.x,speed=parameters.y;
    ring=parameters.z;
    float high=p.y;
    vec2 drift=vec2(.062,.022)+.017*vec2(sin(clock*.9),cos(clock*.71));
    age=fract(seed+clock*speed*(ring>.5?2.1:13./high));
    float dist=length(cameraPosition.xz-p.xz);
    if(ring>.5){
     p.y=.019;
     p.xz+=drift*high+vec2(uv.x,2.*uv.y-1.)*(.078+seed*.068);
    }else{
     float fall=clamp(high*age-uv.y*(.24+seed*.27),0.,high);
     p.y-=fall;
     p.xz+=drift*fall;
     p+=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*uv.x*(.006+dist*.00125);
    }
    coord=vec2(uv.x,uv.y*2.-1.);
    opacity=(.32+.68*seed)*(.45+.48*flash)*smoothstep(.58,2.,dist)*(1.-smoothstep(9.,21.,dist));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec2 coord;
   varying float age,ring,opacity;
   void main(){
    float a;
    if(ring>.5){
     float r=length(coord);
     float circle=abs(r-.08-age*.86);
     float crest=.56+.44*sin(13.*coord.x+5.*coord.y+age*5.);
     a=(1.-smoothstep(.016,.106+age*.07,circle))*(1.-age)*.62*crest;
     a+=.75*(1.-smoothstep(0.,.31,r))*(1.-smoothstep(0.,.3,age));
    }else{
     a=(1.-abs(coord.x))*(1.-abs(coord.y))*(.62+.38*coord.y);
    }
    gl_FragColor=vec4(.47,.69,.95,opacity*a);
   }`
 })
 mat.forceSinglePass=true
 const rain=new T.Mesh(geo,mat)
 rain.frustumCulled=false
 scene.add(rain)
 return (t,flash,dry)=>{
  rain.visible=!dry
  mat.uniforms.clock.value=t;mat.uniforms.flash.value=flash
 }
}

// Branching ribbons at sky distance, with a very narrow core inside a
// softer electric halo. Reuse a small set of silhouettes between strikes.
function fork(seed){
 const rng=randomSequence(seed),points=[],coords=[],indices=[]
 function branch(x,y,length,width,lean,n){
  const steps=Math.ceil(length*2.6)
  for(let j=0;j<steps;j++){
   const a=x,b=y
   y-=length/steps;x+=lean*length/steps+(rng()-.5)*.9
   const w=width*(1-.69*j/steps),k=points.length/3
   for(const dir of [-1,1]){
    points.push(a+dir*w,b,-32,x+dir*w,y,-32)
    coords.push(dir,dir)
   }
   indices.push(k,k+1,k+2,k+1,k+3,k+2)
   if(n&&rng()<.102)branch(x,y,(.11+.23*rng())*length,width*.48,(rng()-.5)*2.5,n-1)
  }
 }
 branch(0,40,32,1.18,.052,2)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('edge',new T.Float32BufferAttribute(coords,1));g.setIndex(indices)
 const mat=new T.ShaderMaterial({
  uniforms:{power:{value:0}},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float edge; varying float u,fade;
   void main(){u=edge;fade=1.-smoothstep(33.,40.,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float power; varying float u,fade;
   void main(){
    float x=abs(u);
    gl_FragColor=vec4(.59,.76,1.,fade*power*(3.9*exp(-x*15.)+.34*exp(-x*3.8)));
   }`
 })
 mat.forceSinglePass=true
 return new T.Mesh(g,mat)
}

export function storm(scene,gaps,sky){
 const rain=rainfall(scene,gaps),strike=lightning()
 const forks=[fork(371),fork(513)]
 const bolt=new T.DirectionalLight(0xb5d8ff,0)
 scene.add(bolt,bolt.target,...forks)
 // Use the normal Three.js directional light shadow lookup. Render only
 // vampires and furnishings into its packed depth map. The roof must not
 // block light entering through the windows, or invalidate the cached sun.
 bolt.castShadow=true
 const shadow=bolt.shadow,size=handheld?768:1536
 shadow.autoUpdate=false
 shadow.mapSize.set(size,size);shadow.normalBias=.014;shadow.bias=-.00068
 shadow.map=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const camera=shadow.camera,depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 Object.assign(camera,{left:-17,right:17,bottom:-17,top:17,near:.5,far:73})
 camera.layers.set(3)
 camera.updateProjectionMatrix()
 const white=new T.Color(0xffffff),litFog=new T.Color(0x9bbfea)
 let primed=false
 function shadows(renderer){
  bolt.updateMatrixWorld();bolt.target.updateMatrixWorld();shadow.updateMatrices(bolt)
  const bg=scene.background,override=scene.overrideMaterial
  try{
   scene.background=white;scene.overrideMaterial=depth
   renderer.setRenderTarget(shadow.map)
   renderer.clear();renderer.render(scene,camera)
   primed=true
  }finally{
   scene.overrideMaterial=override;scene.background=bg
   renderer.setRenderTarget(null)
  }
 }
 return (renderer,t,eye,enabled,sound)=>{
  const {side,intensity}=strike(t,enabled,sound)
  // Rain stays in the courtyard when seen through the ossuary doorway.
  // The local sky mask handles shelter on each receiver, not a room switch.
  const north=smooth(-eye.z,13,20)
  const power=intensity*(1-.81*north)*(1-smooth(eye.x,28,36)*(1-smooth(eye.z,6,8)))
  scene.fog.color.lerp(litFog,power*.65)
  rain(t,power,eye.z< -33||eye.x>42)
  sky.material.uniforms.flash.value=power
  sky.material.uniforms.sideSign.value=side
  for(const [i,arc] of forks.entries()){
   arc.visible=power>0&&i===(side<0?0:1)
   if(arc.visible){
    arc.position.copy(eye);arc.rotation.y=-side*.21
    arc.material.uniforms.power.value=power
   }
  }
  bolt.intensity=power*10.6
  bolt.target.position.set(16*smooth(eye.x,7,15),2,-20*north)
  bolt.position.set(side*.69,.46,-.85).multiplyScalar(30).add(bolt.target.position)
  // Warm the depth shader on the first draw, well before the first flash.
  if(!primed||power>.005)shadows(renderer)
  return power*skylight(eye.x,eye.z)
 }
}
