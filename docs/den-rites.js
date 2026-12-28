import * as T from './three.js'
import {V,group,mesh,cyl,box,compact,std,glow,pool} from './scene.js'
import {floorY} from './layout.js'

export const blastRadius=3.2,altarRadius=2.25
const tau=Math.PI*2
function light(color,opacity=1){
 return new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
}
function seal(parent,material,r){
 const g=group(parent)
 for(const size of [1,.9])mesh(g,new T.RingGeometry(size-.016,size,80),material).rotation.x=-tau/4
 for(let i=0;i<24;i++){
  const a=i*tau/24
  if(i%3===0){
   const nested=mesh(g,new T.RingGeometry(.058,.066,4),material,.73*Math.sin(a),0,.73*Math.cos(a))
   nested.rotation.order='YXZ';nested.rotation.set(-tau/4,a,0)
  }
  box(g,material,.942*Math.sin(a),0,.942*Math.cos(a),.014,.005,i%3?.042:.21).rotation.y=a
 }
 compact(g);g.scale.setScalar(r)
 return g
}
// A camera-facing ribbon follows the link in world space. Each strand
// narrows at both ends, with ripples flowing toward the receiving end.
function link(parent,color){
 const geometry=new T.PlaneGeometry(1,1,1,40)
 const uniforms={start:{value:new V()},end:{value:new V()},tint:{value:color},clock:{value:0},width:{value:0}}
 const shader=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec2 coord;
   uniform vec3 start,end;
   uniform float clock,width;
   void main(){
    vec3 p=mix(start,end,uv.y);
    vec3 right=normalize(cross(end-start,cameraPosition-p)+vec3(.000001));
    float warp=sin(uv.y*31.-clock*5.)*.06+sin(uv.y*11.+clock*2.)*.14;
    p+=right*(uv.x-.5+warp*sin(uv.y*3.14159))*width;
    coord=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 coord;
   uniform float clock;
   uniform vec3 tint;
   void main(){
    float y=coord.y,x=coord.x*2.-1.;
    float wave=sin(y*32.-clock*7.);
    float d=abs(x-.34*wave*sin(3.14159*y));
    float a=exp(-abs(x)*22.)+exp(-d*29.)*.67+exp(-x*x*6.)*.16;
    a*=.63+.52*pow(.5+.5*cos(39.*y-clock*9.),5.);
    gl_FragColor=vec4(tint*2.2,a);
   }`
 })
 const ribbon=mesh(parent,geometry,shader)
 ribbon.frustumCulled=false
 return (a,b,width,time)=>{
  ribbon.visible=!!width
  if(!width)return
  uniforms.start.value.copy(a);uniforms.end.value.copy(b)
  uniforms.width.value=width;uniforms.clock.value=time
 }
}
// Orbiting embers share one draw and a single time uniform per cloud.
function embers(parent,count,color){
 const phases=new Float32Array(count*3)
 for(let i=0;i<count;i++)phases.set([i*2.39996,(i*.618)%1,(i*.423)%1],i*3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(phases,3))
 const mat=new T.ShaderMaterial({
  uniforms:{clock:{value:0},tint:{value:color},power:{value:0}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float clock,power;
   varying float intensity;
   void main(){
    float t=fract(position.y+clock*(.13+.12*position.z));
    float a=position.x+clock*.93+1.8*t;
    float r=(.45+.58*position.z)*(1.-.53*t);
    vec3 p=vec3(r*cos(a),t*2.6-1.3,r*sin(a));
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    intensity=sin(t*3.14159)*power;
    gl_PointSize=clamp(55.*(1.+position.z)*intensity/max(1.,-v.z),1.,18.);
   }`,
  fragmentShader:`
   uniform vec3 tint;
   varying float intensity;
   void main(){
    vec2 p=gl_PointCoord-.5;
    gl_FragColor=vec4(3.*tint,intensity*exp(-24.*dot(p,p)));
   }`
 })
 const cloud=new T.Points(geo,mat)
 cloud.frustumCulled=false;parent.add(cloud)
 return (time,power)=>{cloud.visible=power>0;mat.uniforms.clock.value=time;mat.uniforms.power.value=power}
}
export function rites(scene){
 const gold=light(0xffba40),ruby=std(0xbf0318,.43,.21),bronze=std(0xde9c52,.78,.32)
 ruby.emissive.setHex(0xff0612)
 const aura=group(scene),hue=new T.Color(),stars=embers(aura,248,hue)
 const glint=glow(aura,0,0,0,0xff3120,4,4,.4)
 const sigil=seal(aura,light(0xff4217,.74),1)
 const thread=new T.Color(0xff1030)
 const targets=[[3,9],[-13,-7],[13,-7]].map(([x,z],i)=>{
  const g=group(scene,x,1.6,z),circle=seal(scene,gold,altarRadius)
  circle.position.set(x,.065,z)
  const gem=mesh(g,new T.OctahedronGeometry(.45),ruby)
  gem.scale.y=1.56
  const crown=group(g)
  for(let j=0;j<2;j++){
   const ring=mesh(crown,new T.TorusGeometry(.79,.028,6,48),bronze)
   ring.rotation.y=j*tau/4
   for(let k=-1;k<=1;k+=2){
    if(!j)cyl(crown,gold,0,k*.81,0,.012,.094,.35,5).rotation.x=k<0?Math.PI:0
    for(let n=0;n<9;n++){
     const a=(n+1)*tau/20
     const barb=cyl(crown,n%2?bronze:gold,0,0,0,0,.036,n%2?.13:.21,5)
     barb.rotation.order='YXZ';barb.rotation.y=j*tau/4;barb.rotation.z=-a*k
     barb.translateY(.819)
    }
   }
  }
  compact(crown)
  glow(g,0,0,0,0xff320a,2.8,3.4,.64)
  const halo=pool(scene,x,z,6,6,0xffad2c,.62,.057)
  return {i,g,seal:true,gem,crown,circle,halo,sparks:embers(g,74,thread),tether:link(scene,thread)}
 })
 const marks=[0,1].map(()=>{
  const g=group(scene),rim=light(0xff143a),ink=light(0xff4815,.72)
  const circle=seal(g,rim,blastRadius),clock=seal(g,ink,blastRadius)
  pool(g,0,0,7,7,0xff1122,.94,.02)
  const spikes=group(g)
  for(let i=0;i<15;i++){
   const a=i*tau/15
   cyl(spikes,rim,2.6*Math.sin(a),1,2.6*Math.cos(a),0,.17,2+.8*Math.cos(3*a),5)
  }
  compact(spikes)
  return {g,circle,clock,spikes,ray:link(scene,ink.color),rim,ink,eye:new V()}
 })
 let time=0,flash=0,reflected=false
 return {
  targets,
  reset(){flash=0},
  flash(back=false){flash=.38;reflected=back},
  tick(dt,s,heart,points){
   time+=dt;flash=Math.max(0,flash-dt)
   const charge=s.chant?1-s.chant/s.duration:0
   const ready=s.beam&&s.chant>0&&s.chant<=.65
   hue.setHex(ready||flash&&reflected?0x45deff:s.ward?0xff1e36:0xffae38)
   aura.visible=!s.dead;aura.position.copy(heart)
   aura.scale.setScalar(1.23+charge+.2*Math.sin(time*4))
   glint.material.color.copy(hue);glint.material.opacity=.16+.5*charge+flash
   stars(time,.78+charge)
   sigil.visible=!!charge
   sigil.children[0].material.color.copy(hue)
   sigil.rotation.y=time*2
   ruby.emissiveIntensity=1.7+.8*Math.sin(time*5)
   for(const t of targets){
    const active=s.ward&&!(s.mask&(1<<t.i))
    t.g.visible=active&&s.phase===1
    t.circle.visible=t.halo.visible=active&&s.phase===2
    t.circle.rotation.y=time*.29
    t.g.position.y=1.6+.13*Math.cos(time*3+t.i)
    t.g.rotation.y=time;t.crown.rotation.z=.41*Math.sin(time*2)
    t.sparks(time,.81)
    t.tether(t.g.position,heart,t.g.visible?.31:0,time)
   }
   for(const [i,m] of marks.entries()){
    const p=points[i],impact=flash>0
    const active=p&&!s.dead&&(impact||s.chant>0)
    m.g.visible=!!active&&!s.beam
    if(!active){m.ray(null,null,0);continue}
    m.g.position.set(p.x,floorY(p.x,p.z)+.09,p.z)
    m.eye.copy(m.g.position);m.eye.y+=s.beam?1.23:0
    m.circle.rotation.y=-time;m.clock.rotation.y=time
    m.clock.scale.setScalar(blastRadius*s.chant/s.duration)
    m.spikes.visible=impact;m.spikes.scale.y=flash*4
    m.ink.color.setHex((s.beam&&(impact?reflected:s.chant<=.65))?0x65faff:0xff310e)
    m.ray(heart,m.eye,impact?6*flash:s.beam?.43+charge*.71:.32,reflected&&impact?-time:time)
   }
  }
 }
}
