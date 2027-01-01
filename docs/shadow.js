import * as T from './three.js'
import {tex} from './scene.js'

// Billboards trail the same curved path used by the host, positional audio,
// holy water and guest playback. One draw call, no history buffer to replay.
export function shadowSmoke(scene,mobile){
 const count=mobile?29:49
 const geo=new T.PlaneGeometry(2,2)
 const uniforms={mist:{value:tex('arm-mist.webp',false)},clock:{value:0}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock;
   varying vec2 st;
   varying float fade,phase;
   void main(){
    float age=instanceMatrix[0].x;
    phase=instanceMatrix[1].y;
    vec4 center=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    float r=(.56+.19*age+.21*cos(phase*6.))*(1.-.48*age);
    float turn=phase*19.+clock*(phase-.5)*3.;
    st=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy;
    fade=(1.-age*age)*smoothstep(.23,1.14,-center.z);
    center.xy+=r*position.xy*vec2(1.,1.25);
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   uniform sampler2D mist;
   uniform float clock;
   varying float fade,phase;
   varying vec2 st;
   void main(){
    float r=dot(st,st);
    if(r>1.)discard;
    vec2 p=.33*st+vec2(phase,-clock*.16);
    float billow=texture2D(mist,p).r;
    float swirl=texture2D(mist,p.yx*2.8+vec2(.14*clock,billow*.25)).r;
    float body=1.-r+.68*(billow-.5)+.36*(swirl-.5);
    float rim=pow(max(0.,1.-abs(body-.28)*4.),2.);
    vec3 ink=vec3(.001,.001,.002)+vec3(.096,.053,.183)*rim*swirl;
    gl_FragColor=vec4(ink,fade*smoothstep(.06,.64,body)*.85*(1.-smoothstep(.7,1.,r)));
    #include <colorspace_fragment>
   }`
 })
 const cloud=new T.InstancedMesh(geo,mat,count),m=new T.Matrix4(),p=new T.Vector3()
 cloud.instanceMatrix.setUsage(T.DynamicDrawUsage)
 cloud.name='Shadow smoke';cloud.visible=false;cloud.frustumCulled=false
 scene.add(cloud)
 return {cloud,fly(t,u,source,sink,arc,bend){
  cloud.visible=true;uniforms.clock.value=t
  for(let i=0;i<count;i++){
   const age=(count-1-i)/count,phase=i*.618034%1
   const v=Math.max(0,u-age*.52),w=v*v*(3-2*v),curve=4*w*(1-w)
   p.lerpVectors(source,sink,w).addScaledVector(bend,curve)
   const turn=t*4+i*2.4,r=.08+age*.29
   p.x+=r*Math.cos(turn);p.z+=r*Math.sin(turn)
   p.y+=arc*curve+.31*curve+age*.36+r*Math.sin(turn*.73)
   m.makeScale(age,phase,1).setPosition(p)
   cloud.setMatrixAt(i,m)
  }
  cloud.instanceMatrix.needsUpdate=true
 }}
}
