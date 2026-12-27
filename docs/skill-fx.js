import * as T from './three.js'
import {floorY} from './layout.js'
import {handheld} from './touch.js'

// Ground engraving, a moving veil at the perimeter and sparks share one
// clock. Radii are supplied by the skill that actually resolves the hit.
const looks={
 // hue, height, ground pattern, flash power
 water:[0x38ceff,1.13,0,12], ward:[0x867aff,1.62,1,10],
 lure:[0xff3922,.69,2,5], shove:[0xffb965,1.72,3,11],
 mine:[0x897bff,1.94,4,22], spike:[0xff7332,.93,5,9],
 scan:[0xffad46,1.96,6,4], stim:[0x5affb1,1.86,7,5]
}
const common=`
 uniform float time,beat,fade,kind,reach,crest;
 uniform vec3 ink;
 varying vec2 st;
 const float tau=6.2831853;
 float line(float d,float w){return 1.-smoothstep(0.,w+min(.027,fwidth(d)),abs(d));}
 float wave(float d,float u){return exp(-abs(d-u)*24.);}
 vec3 shine(float light){return ink*light+vec3(.7,.83,1.)*max(0.,light-1.1)*.44;}
`
const floorShader=common+`
 void main(){
  vec2 p=st*2.-1.;
  float r=length(p),a=atan(p.y,p.x);
  if(r>1.02)discard;
  float light;
  if(kind<2.5){
   float spin=a+time*(kind>1.5?-.5:.135);
   float n=kind<.5?8.:kind<1.5?12.:6.;
   float sector=mod(spin+3.141593/n,tau/n)-3.141593/n;
   vec2 q=vec2(sin(sector),cos(sector))*r-vec2(0.,.785);
   float crossbar=line(q.y-.017,.008)*step(abs(q.x),.042);
   float post=line(q.x,.008)*step(abs(q.y),.067);
   float symbols=kind>1.5?line(abs(q.x)+abs(q.y)*.62-.034,.007):max(post,crossbar);
   float petal=.485+.171*cos(spin*n*.5);
   float petal2=.485-.171*cos(spin*n*.5);
   float knot=max(line(r-petal,.006),line(r-petal2,.006));
   float ticks=step(.922,r)*step(r,.971)*line(sin(a*n*3.),.14);
   float foamy=sin(19.*r+2.*sin(a*5.+time*2.)-time*5.);
   float ring=line(r-.986,.009)+.54*line(r-.899,.004);
   light=.115*(1.-r)+.27*wave(r,.935)+ring+ticks+.76*knot+1.64*symbols;
   if(kind<.5)light+=.29*pow(.5+.5*foamy,4.)*(1.-r);
   if(kind>.5&&kind<1.5)light+=.48*line(sin(4.*spin),.018)*smoothstep(.15,.5,r);
   float u=kind>1.5?1.-beat:beat;
   light+=wave(r,u)*(1.-beat)*1.55+wave(r,u*.7)*.37;
  }else{
   float front=1.-pow(1.-beat,3.);
   float rag=.013*sin(17.*a+time*4.)+.009*sin(29.*a);
   float d=r-front+rag;
   light=1.8*line(d,.018)+.71*wave(d,0.)+.86*line(d+.079,.008);
   float rays=pow(max(0.,cos(31.*a+2.*sin(8.*a))),8.);
   light+=rays*step(r,front)*smoothstep(front-.4,front,r);
  }
  gl_FragColor=vec4(shine(light),fade);
 }`
const veilShader=common+`
 void main(){
  float a=st.x*tau,h=st.y;
  float ridge=.55+.19*sin(a*5.+time*3.)+.11*cos(13.*a-time*5.)+.08*sin(24.*a+time);
  float streak=pow(.5+.5*sin(a*47.+sin(a*15.-time*4.)+h*2.),6.);
  float light=(.34+streak*.72)*(1.-smoothstep(.0,ridge,h));
  if(kind==3.)light+=line(h-ridge*.71,.02)*.83+.18*wave(h,ridge*.74);
  if(kind==6.){
   float sweep=.51+.42*beat;
   light=.08*light+line(h-sweep,.012)+.23*line(sin(96.*a),.03)*wave(h,sweep);
  }
  if(kind==7.)light+=.45*line(sin(13.*a+2.*h-time*5.),.12)*sin(h*3.14);
  if(kind==0.){
   light+=.17*line(h-.21-.08*cos(7.*a+time*5.),.033);
   float spray=max(0.,1.-time*1.6);
   light+=spray*2.*streak*(1.-smoothstep(0.,ridge,h));
  }
  if(kind==1.)light+=.5*pow(max(0.,sin(12.*a+time)),18.)*(1.-h);
  if(kind==4.)light+=1.8*streak*(1.-h);
  gl_FragColor=vec4(shine(light),fade*(kind<2.5?.54:1.));
 }`
const plain=`varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const sparkVertex=`
 uniform float time,beat,kind,reach,crest;
 varying vec2 st;
 attribute float seed;
 varying float alpha;
 void main(){
  st=uv;
  float u=fract(seed*13.71+time*(.66+fract(seed*5.27)*.52));
  float a=seed*19.784+time*.56;
  float radius=reach*(.32+.64*fract(seed*7.41));
  float height=crest*u;
  if(kind==2.)radius*=1.-u;
  if((kind==0.&&time<.65)||kind>=3.){
   u=clamp((kind==0.?time/.65:beat)*1.27-.26*fract(seed*6.97),0.,1.);
   radius=reach*(.09+u*(.52+.49*fract(seed*1.42)));
   height=crest*4.*u*(1.-u)*(.36+.67*fract(seed*4.71));
   if(kind==7.){radius=reach*.82;height=crest*u;}
  }
  alpha=sin(u*3.14159);
  vec4 v=modelViewMatrix*vec4(sin(a)*radius,height+.035,cos(a)*radius,1.);
  float len=kind==4.?.34:kind==7.?.27:.11;
  v.xy+=position.xy*vec2(.034,len)*(.6+fract(seed*3.44));
  gl_Position=projectionMatrix*v;
 }`
const sparkShader=common+`
 varying float alpha;
 void main(){
  vec2 d=abs(2.*st-1.);
  float f=1.-smoothstep(0.,1.,d.x+d.y*.93);
  gl_FragColor=vec4(shine(4.*f),alpha*fade);
 }`
function sparks(){
 const geo=new T.BufferGeometry(),pos=[],seeds=[],uv=[],indices=[]
 for(let i=0;i<(handheld?42:80);i++){
  const k=i*4
  for(const [x,y] of [[0,0],[1,0],[0,1],[1,1]]){
   pos.push(x-.5,y-.5,0);uv.push(x,y);seeds.push(i+1+.4*Math.sin(i*73.32))
  }
  indices.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 geo.setIndex(indices)
 for(const [name,a,n] of [['position',pos,3],['uv',uv,2],['seed',seeds,1]])
  geo.setAttribute(name,new T.Float32BufferAttribute(a,n))
 return geo
}
export function skillEffects(scene){
 const pool=[],dust=sparks(),rim=new T.CylinderGeometry(1,1,1,64,1,true).translate(0,.5,0)
 const lamp=new T.PointLight(0xffffff,0,6,2)
 lamp.name='Hunter cast light';scene.add(lamp)
 function make(){
  const root=new T.Group(),u={ink:{value:new T.Color()}}
  root.name='Hunter ability';scene.add(root)
  for(const name of ['time','beat','fade','kind','reach','crest'])u[name]={value:0}
  function layer(geo,vertexShader,fragmentShader){
   const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true}))
   m.frustumCulled=false;root.add(m);return m
  }
  const floor=layer(new T.PlaneGeometry(2,2,12,12).rotateX(-Math.PI/2),plain,floorShader)
  const veil=layer(rim,plain,veilShader)
  layer(dust,sparkVertex,sparkShader)
  const slot={root,u,floor,veil}
  pool.push(slot)
  return slot
 }
 function show(name,at,radius,seconds){
  const s=pool.find(q=>!q.root.visible)??(pool.length<10?make():pool.reduce((a,b)=>a.left<b.left?a:b))
  const {root,u,floor}=s,[color,height,kind,power]=looks[name]
  root.visible=true;root.position.set(at.x,floorY(at.x,at.z)+.042,at.z)
  root.userData.skill=name
  s.left=s.seconds=seconds;s.power=power
  u.ink.value.setHex(color);u.kind.value=kind;u.crest.value=height;u.reach.value=radius
  // Project the engraving onto the local grade at cast time, including
  // stair landings. A reused slot may previously have been on a ramp.
  const p=floor.geometry.attributes.position
  floor.scale.set(radius,1,radius)
  for(let i=0;i<p.count;i++){
   const y=floorY(at.x+p.getX(i)*radius,at.z+p.getZ(i)*radius)
   p.setY(i,Math.abs(y-root.position.y)<radius*.7?y-root.position.y+.042:0)
  }
  p.needsUpdate=true
  update(s,0)
 }
 function update(s,dt){
  const {root,u,veil}=s
  s.left-=dt
  if(s.left<=0){root.visible=false;return}
  const t=u.time.value=s.seconds-s.left,k=u.kind.value,burst=k>=3
  const beat=u.beat.value=burst?t/s.seconds:t%1
  const fade=u.fade.value=burst?1-T.MathUtils.smoothstep(beat,.42,1):Math.min(1,t*7+.12,s.left*3)
  const r=u.reach.value*(burst?1-(1-beat)**3:.984)
  veil.scale.set(r,u.crest.value*(burst?.65+.35*beat:.76+.24*Math.cos(6.28*beat)),r)
  const power=s.power*fade*(Math.exp(-t*6)+(burst?0:.14+.1*(1-beat)))
  if(power>lamp.intensity){
   lamp.intensity=power;lamp.color.copy(u.ink.value)
   lamp.position.copy(root.position);lamp.position.y+=.64
  }
 }
 function tick(dt){
  lamp.intensity=0
  for(const s of pool)if(s.root.visible)update(s,dt)
 }
 function reset(){lamp.intensity=0;for(const s of pool)s.root.visible=false}
 return {show,tick,reset}
}
