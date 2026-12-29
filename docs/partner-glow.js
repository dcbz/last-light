import * as T from './three.js'

// Draw a cropped depth image of just the moving hunter, independent of
// the level's depth test. Compare to world depth only for the faint fill.
// The rim stays visible through cover, even with post-process bloom off.
export function partnerGlow(renderer,world,combined){
 const size=512,mask=new T.WebGLRenderTarget(size,size,{
  format:T.RedFormat,depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)
 })
 const masks=new WeakMap(),camera=new T.PerspectiveCamera()
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 const center=new T.Vector3(),rect=new T.Vector4(),crop=new T.Matrix4()
 const radius={value:0},inverseLens={value:null}
 const rim=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{rect:{value:rect},radius,inverseLens,body:{value:mask.depthTexture},walls:{value:world.depthTexture}},
  vertexShader:`
   varying vec2 vUv,screen;
   uniform vec4 rect;
   void main(){
    vUv=uv;
    vec2 p=rect.xy+position.xy*rect.zw;
    screen=p*.5+.5;
    gl_Position=vec4(p,0.,1.);
   }`,
  fragmentShader:`
   varying vec2 vUv,screen;
   uniform highp sampler2D body,walls;
   uniform float radius;
   uniform mat4 inverseLens;
   float distanceToEye(float z){
    return 1./(inverseLens[2][3]*(z*2.-1.)+inverseLens[3][3]);
   }
   float sampleBody(vec2 p){return 1.-step(1.,texture2D(body,p).x);}
   void main(){
    float z=texture2D(body,vUv).x;
    float inside=1.-step(1.,z);
    float inner=0.,outer=0.;
    vec2 d=vec2(radius,0.);
    for(int i=0;i<8;i++){
     inner+=sampleBody(vUv+d);
     outer+=sampleBody(vUv+d*2.35);
     d=mat2(.707107,.707107,-.707107,.707107)*d;
    }
    float edge=abs(inside-inner*.125);
    float haze=abs(inside-outer*.125);
    float gap=distanceToEye(z)-distanceToEye(texture2D(walls,screen).x);
    float hidden=smoothstep(.1,.32,gap);
    float a=clamp(edge*2.3+haze*.5,0.,1.);
    vec3 sky=vec3(.105,.72,1.45);
    gl_FragColor=vec4(sky*(.55+.72*a),max(a,inside*hidden*.21));
   }`
 }))
 rim.frustumCulled=false
 return (hunter,cam)=>{
  // Share geometry, joint matrices and cloth weights. Omit weapon effects
  // and ground shadows. No second rig or per-frame skeleton updates.
  let scene=masks.get(hunter)
  if(!scene){
   scene=new T.Scene()
   masks.set(hunter,scene)
   for(const part of hunter.userData.silhouette){
    const proxy=new T.Mesh(part.geometry,material)
    proxy.matrixAutoUpdate=proxy.matrixWorldAutoUpdate=false
    proxy.matrixWorld=part.matrixWorld
    proxy.morphTargetInfluences=part.morphTargetInfluences
    scene.add(proxy)
   }
  }
  center.setFromMatrixPosition(hunter.matrixWorld)
  center.y+=.92
  center.applyMatrix4(cam.matrixWorldInverse)
  if(center.z>1.25)return
  const focal=cam.projectionMatrix.elements[5]
  const extent=1.35*focal/Math.max(.1,-center.z-1.22)
  // At close range cover the whole viewport, including near-plane cuts.
  if(extent>=1)rect.set(0,0,1,1)
  else{
   center.applyMatrix4(cam.projectionMatrix)
   const w=extent*world.height/world.width
   if(Math.abs(center.x)>1+w||Math.abs(center.y)>1+extent)return
   rect.set(center.x,center.y,w,extent)
  }
  inverseLens.value=cam.projectionMatrixInverse
  camera.matrixWorld.copy(cam.matrixWorld)
  camera.matrixWorldInverse.copy(cam.matrixWorldInverse)
  camera.matrixWorldAutoUpdate=false
  const {x,y,z,w}=rect
  crop.makeScale(1/z,1/w,1).setPosition(-x/z,-y/w,0)
  camera.projectionMatrix.multiplyMatrices(crop,cam.projectionMatrix)
  radius.value=T.MathUtils.clamp(Math.max(1.45,world.height*.0022)/(world.height*w),1/size,.085)
  renderer.setRenderTarget(mask);renderer.clearDepth();renderer.render(scene,camera)
  renderer.setRenderTarget(combined);renderer.render(rim,cam)
 }
}
