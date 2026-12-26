import * as T from './three.js'
import {group,mesh,V} from './scene.js'
import {handheld} from './touch.js'
import {bats} from './bats.js'

// The warning, eruption and fading embers all use the same local frame
// as the damage test. Reuse the geometry across encounters.
const effect={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true}
const shared=`
 uniform float clock,charge,blast,fade,kind;
 uniform vec3 ink;
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 vec3 fire(float a){return ink*a+vec3(1.,.82,.63)*pow(max(a-.52,0.),2.)*.56;}
`
const fissures=shared+`
 varying vec2 st;
 void main(){
  vec2 p=st*2.-1.;
  if(kind>4.5){
   // Ring at exactly the damage boundary. Concentric waves flow inward.
   float r=length(p)/.89;
   float foam=noise(p*12.+clock*.44);
   float wave=.5+.5*cos(28.*r+clock*5.+3.*foam);
   float edge=exp(-65.*abs(r-1.));
   float surf=(.08+.34*wave*wave)*foam*(1.-smoothstep(.93,1.,r));
   gl_FragColor=vec4((ink*surf+vec3(.48,1.,.91)*edge)*(.72+.63*charge+blast),fade);
   return;
  }
  bool storm=kind>1.5;
  float d=storm?max(abs(p.x),abs(p.y)):length(p);
  vec2 q=p*(storm?vec2(2.,12.):vec2(4.));
  float a=atan(q.y,q.x);
  float n=noise(q*2.+clock*.33)+.46*noise(4.*q-clock*.77)+.25*noise(9.*q);
  float rim=abs(d-.89+(n-.82)*.11);
  float splits=storm?abs(q.x+(n-.85)*1.24):abs(sin(9.*a+5.*n+d*(kind>.5?13.:2.)));
  float veins=exp(-19.*splits)+.34*exp(-4.*splits);
  float heat=.84*exp(-42.*rim)+.17*exp(-7.*rim)+veins*(.35+.62*n)+.105*n;
  heat*=1.-smoothstep(.88,1.,d);
  float wave=exp(-10.*abs(d-fract(clock*.64)));
  float power=heat*(.64+charge*.57+blast*1.18)+(.1+.17*wave)*n*(1.-smoothstep(.64,1.,d));
  gl_FragColor=vec4(fire(power),fade);
 }`

// Swept strips curl around each other like rising banners. In the
// Warden's field the same strips fork from a moving bolt into the stone.
function strands(amount,steps){
 const pos=[],indices=[]
 for(let i=0;i<amount;i++){
  for(let j=0;j<=steps;j++){
   const k=pos.length/3
   pos.push(-1,j/steps,i,1,j/steps,i)
   if(j)indices.push(k-2,k-1,k,k,k-1,k+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices)
 return g
}
const weave=shared+`
 uniform vec3 victim;
 uniform float link,reach;
 varying vec3 coords;
 void main(){
  float i=position.z,h=position.y,s=position.x;
  float seed=hash(vec2(i,3.)),twist=hash(vec2(31.,i));
  float a=i*2.4+clock*(.66+seed)+h*(1.2+seed);
  float energy=.19+.64*charge*charge+blast*1.46;
  vec3 p;
  if(kind>4.5){
   float turn=i*2.4+clock*.22+h*.27;
   float radius=reach*(1.-.22*h*h)+.14*blast*sin(i+h*5.);
   float rise=.21+charge*charge*.78+blast*(1.4+seed);
   float width=s*(.15+.22*seed)*(1.-.68*h);
   vec2 dir=vec2(sin(turn),cos(turn));
   vec2 foot=radius*dir+width*vec2(dir.y,-dir.x);
   p=vec3(foot.x,h*rise*(.57+.43*twist),foot.y);
  }else if(kind>3.5){
   // Curved, overlapping scythes uncoil from the caster's waist. The
   // long leading edge is exactly at the height the player must clear.
   float arm=mod(i,8.);
   float stratum=floor(i/8.);
   float turn=clock*.84+charge*charge*2.1+arm*.785398+blast*.87;
   float span=.24+.087*stratum;
   float reachNow=mix(1.,reach,smoothstep(.03,.99,charge));
   float sweep=turn+span*(h*h*1.8-h*.45)+.029*stratum;
   float curve=sin(3.14159*h);
   float width=(.027+.18*curve)*(1.-.1*stratum)*(1.-h*h)+.002;
   float radial=.46+(reachNow-.46)*h*(1.-.034*stratum);
   float sweepY=1.42+.094*sin(arm*2.+clock*3.+stratum)*(1.-charge)
     +(stratum-1.2)*(.16+.19*curve)*(1.-charge)+s*width*.49;
   vec2 dir=vec2(sin(sweep),cos(sweep));
   vec2 foot=dir*radial+vec2(dir.y,-dir.x)*s*width;
   p=vec3(foot.x,sweepY+blast*.37*sin(arm+4.*h),foot.y);
  }else if(kind>2.5){
   // Stay anchored to the hunter's moving chest. Broken sight curls
   // the tendrils back around the caster, making cover legible.
   vec3 source=vec3(0.,1.34,0.);
   vec3 endPoint=mix(source+vec3(0.,.65,0.),victim,link);
   vec3 forward=normalize(endPoint-source+vec3(.0001));
   vec3 across=normalize(cross(vec3(0.,1.,0.),forward));
   vec3 up=cross(forward,across);
   float w=sin(h*3.14159);
   float radius=.035+w*(.12+twist*.44)*(1.-.71*charge+.18*blast);
   float curl=i*2.4+clock*(2.3+seed)+h*(4.+3.*seed);
   float width=(.014+.025*twist)*(.56+.44*w);
   if(link<.5||i<7.){
    float r=(.32+seed*.74)*(.81+.27*w);
    p=vec3(sin(curl)*r+s*.039*cos(curl),.12+h*(1.8+.94*twist),
           cos(curl)*r-s*.039*sin(curl));
   }else{
    vec3 ring=sin(curl)*across+cos(curl)*up;
    p=mix(source,endPoint,h)+ring*radius+(cos(curl)*across-sin(curl)*up)*width*s;
    p.y+=w*.084*sin(9.*h+clock*3.+i);
   }
  }else if(kind>1.5){
   float z=mod(i*6.111,15.7)-7.85;
   float r=hash(vec2(floor(clock*10.),i));
   float jag=(hash(vec2(h+i,floor(clock*10.)))-.5);
   float width=(.04+.075*blast)*(1.-h*.57);
   p=vec3((seed-.5)*1.88*(1.-h)+h*.9*jag+(r-.5)*h+s*width,
          h*(energy*(.6+twist)+.3+blast*1.4),
          z+h*(twist-.5)*3.+jag*.54*h);
  }else{
   float radius=(.45+twist*.55)*(kind>.5?3.1:2.1);
   float span=(kind>.5?3.6:2.6)*(.55+seed*.45);
   if(kind>.5){
    a+=h*2.8-clock*2.2;
    radius*=1.-.79*sin(h*2.35);
   }else{
    radius*=1.-.55*h;
    a+=sin(h*6.+clock*3.+i)*.14;
   }
   float width=(.11+.28*seed)*(.9+.48*blast)*(1.-h*.81);
   p=vec3(sin(a)*radius+s*width*cos(a),
          h*span*(energy+(kind>.5?.46:0.)),
          cos(a)*radius-s*width*sin(a));
  }
  coords=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const stream=shared+`
 varying vec3 coords;
 void main(){
  float h=coords.y,id=coords.z;
  if(kind>4.5){
   float spray=noise(vec2(coords.x+id,h*6.-clock*2.5));
   float foam=(1.-abs(coords.x))*(1.-smoothstep(.13,.65+.35*spray,h));
   gl_FragColor=vec4(ink*(.3+.54*spray+blast),fade*foam);
   return;
  }
  if(kind>3.5){
   float edge=exp(-11.*abs(coords.x-1.));
   float ripple=noise(vec2(h*35.-clock*4.+id,coords.x*2.));
   float heated=(.14+.19*ripple+edge*1.7+blast*.36)*(.55+charge*.6);
   float blade=(1.-smoothstep(.76,1.,h))*(.35+.44*ripple)*smoothstep(0.,.13,h);
   gl_FragColor=vec4(fire(heated)+vec3(.25,.19,.12)*edge,blade*fade);
   return;
  }
  if(kind>2.5){
   float x=abs(coords.x),pulse=pow(max(0.,cos(24.*h+clock*12.+id*.25)),6.);
   float tex=noise(vec2(h*17.+clock*4.,id+coords.x*.44));
   float harvest=(.25+tex*.62+pulse*.78+blast*.27)*(1.-smoothstep(.05,1.,x));
   float weight=.053+.126*charge+.12*blast;
   gl_FragColor=vec4(fire(harvest),fade*weight*(1.-smoothstep(.81,.99,h)));
   return;
  }
  vec2 q=vec2(coords.x*1.5+id*9.,h*8.-clock*3.);
  float n=noise(q)+.6*noise(q*2.1);
  float x=abs(coords.x+(n-.78)*.36);
  float core=exp(-x*(kind>1.5?7.:11.));
  float feather=(1.-smoothstep(.06,1.,x))*(.1+n*.32);
  float alpha=(feather+core*1.07);
  alpha*=1.-smoothstep(.28,1.,h);
  alpha*=smoothstep(.02,.76,n-h*.31);
  float strength=kind>1.5?1.:kind>.5?.55:.85;
  gl_FragColor=vec4(fire(alpha*(.83+.36*charge+blast*.43)),fade*strength);
 }`

// Torn, translucent membranes unfurl from the shoulder blades while the
// ward holds. The ribs stay attached as the tips flex and burn away.
const unfurl=shared+`
 varying vec2 st;
 uniform float guard;
 void main(){
  float x=abs(uv.x*2.-1.),s=sign(uv.x-.5),y=uv.y;
  float openWing=smoothstep(0.,.2,charge)*(.67+.33*guard);
  float beat=sin(clock*4.-x*2.4);
  float elbow=sin(x*2.86),scallop=abs(sin(x*15.708));
  float ridge=1.35+elbow*1.09+pow(x,7.)*.85+x*.22*beat;
  float hem=1.28-.91*elbow+x*.04+scallop*.43;
  vec3 p=vec3(s*(.1+x*(1.5+openWing*.59)-y*.31*elbow)*openWing,
   mix(1.37,mix(ridge,hem,y),openWing),
   -.19-x*(.62-.41*beat)-.38*sin(y*3.14)*elbow+.09*sin(x*15.+clock*4.)*y);
  st=vec2(x,y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const membrane=shared+`
 varying vec2 st;
 uniform float guard;
 void main(){
  float x=st.x,y=st.y;
  vec2 q=st*vec2(15.,6.)-vec2(clock*.8,clock*1.9);
  float n=noise(q)+.51*noise(q*2.52);
  float vein=abs(sin(x*15.708+.06*n*y));
  float ribs=exp(-24.*vein)+1.2*exp(-47.*y);
  float flame=smoothstep(.53,1.32,n+.16*y);
  float tatters=1.-smoothstep(.68,1.,y+.35*(n-.74)+.64*(1.-guard));
  float heat=(ribs+.11+flame*.51)*tatters*smoothstep(0.,.13,x);
  gl_FragColor=vec4(mix(ink,vec3(1.,.54,.15),guard*.7)*heat+vec3(.48)*ribs*tatters, .35+.62*guard);
 }`

// A curved obsidian spike with fluted faces. Instance transforms drive
// both the moving crown around the caster and the erupting thorn field.
function thorn(){
 const g=new T.BufferGeometry(),points=[],indices=[]
 for(let j=0;j<=8;j++){
  const t=j/8
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4,r=(k%2?.53:1)*Math.pow(1-t,.89)
   points.push(Math.cos(a)*r+t*t*1.85,t,Math.sin(a)*r)
   const l=j*8+k,m=j*8+(k+1)%8
   if(j)indices.push(l-8,l,m,l-8,m,m-8)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals()
 return g
}
const facets=shared+`
 varying float edge,tip;
 void main(){
  float glow=.044+.34*pow(1.-abs(edge),3.)+tip*tip*.93;
  gl_FragColor=vec4(fire(glow*(.65+blast*.44))+.014,1.);
 }`
export function bossMagic(scene){
 const root=group(scene),field=group(root)
 const ink=new T.Color(),uniforms={ink:{value:ink},victim:{value:new V()},reach:{value:0},link:{value:0}}
 for(const key of ['clock','charge','blast','fade','kind','guard'])uniforms[key]={value:0}
 const wings=mesh(root,new T.PlaneGeometry(1,1,80,12),new T.ShaderMaterial({...effect,uniforms,vertexShader:unfurl,fragmentShader:membrane}))
 wings.frustumCulled=false
 const earth=mesh(field,new T.PlaneGeometry(),new T.ShaderMaterial({...effect,uniforms,
  vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:fissures}))
 earth.rotation.x=-Math.PI/2;earth.position.y=.039
 const steps=handheld?17:26
 const curtain=mesh(field,strands(handheld?27:46,steps),new T.ShaderMaterial({...effect,uniforms,vertexShader:weave,fragmentShader:stream}))
 curtain.frustumCulled=false
 const spire=thorn(),stone=new T.ShaderMaterial({uniforms,side:T.DoubleSide,fragmentShader:facets,
  vertexShader:`varying float edge,tip;void main(){
   vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
   edge=dot(normalize(mat3(modelViewMatrix*instanceMatrix)*normal),normalize(p.xyz));tip=position.y;
   gl_Position=projectionMatrix*p;
  }`})
 const shards=new T.InstancedMesh(spire,stone,handheld?48:76)
 root.add(shards);shards.frustumCulled=false
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),handheld?92:192)
 field.add(dust);dust.frustumCulled=false
 const flock=bats(field,handheld),from=new V(0,1.25,0),to=new V(0,1.65,0)
 const light=new T.PointLight(0xffffff,0,8,2)
 // Keep the light in the renderer's fixed set, even when the cast ends.
 scene.add(light)
 const node=new T.Object3D(),{sin,cos}=Math
 function put(batch,x,y,z,w,h,angle,tilt){
  node.position.set(x,y,z);node.scale.set(w,h,w)
  node.rotation.set(0,angle,tilt,'YXZ');node.updateMatrix()
  batch.setMatrixAt(batch.count++,node.matrix)
 }
 function hide(){root.visible=false;light.intensity=0}
 hide()
 function draw(lord,time,e,mark,axis,u,after,hero,exposed,reach){
  const p=e.g.position,ward=e.ward
  const strike=after>0,fade=strike?Math.min(1,after*2):1
  const blast=strike?Math.sin(Math.PI*Math.pow(1-after/.8,.56)):0
  const storm=lord===2,widow=lord===1,leech=lord===3,blade=lord===4,flood=lord===5
  root.visible=true
  ink.setHex([0xff2606,0xbb3eff,0x53cfff,0x7ce04d,0xff7918,0x37e3bd][lord])
  earth.visible=!leech&&!blade
  if(leech||blade)curtain.geometry.setDrawRange(0,steps*6*(handheld?16:24))
  else curtain.geometry.setDrawRange(0,Infinity)
  if(leech){
   uniforms.link.value=+exposed
   uniforms.victim.value.subVectors(hero,mark);uniforms.victim.value.y-=.32
  }
  if(blade||flood)uniforms.reach.value=reach
  uniforms.clock.value=time;uniforms.charge.value=u;uniforms.kind.value=lord
  uniforms.fade.value=fade;uniforms.blast.value=blast
  field.position.copy(mark);field.rotation.y=storm?Math.atan2(axis.x,axis.z):0
  const size=flood?reach*2/.89:widow?6.96:4.74
  earth.scale.set(storm?2.38:size,storm?17.8:size,1)
  earth.position.y=flood?.097:.039
  const a=field.rotation.y
  shards.count=0
  // A closing cage recedes to reveal the vulnerable cast.
  const cage=ward?Math.min(1,ward*3.5):0
  uniforms.guard.value=cage
  wings.visible=e.chant>0
  wings.position.copy(p);wings.quaternion.copy(e.g.quaternion)
  for(let i=0;i<14;i++){
   const b=i*2.39996+time*1.4,r=.74+.18*sin(i)
   const h=cage*(.42+.16*sin(3*i+2*time))+.085*(1-u)
   if(wings.visible&&h>.01)put(shards,p.x+cos(b)*r,p.y+.58+.46*sin(i*7+time),p.z-sin(b)*r,h*.085,h,b,.71)
  }
  const n=leech||blade||flood?0:shards.instanceMatrix.count-14
  for(let i=0;i<n;i++){
   const b=i*2.39996,s=(i*31%67)/67,r=(widow?3.05:2.08)*Math.sqrt(s)
   const h=(.11+.39*u+blast*(storm?2.9:widow?1.1:3.2))*(.29+.71*((i*23)%71)/71)*fade
   const x=storm?.82*sin(b):cos(b)*r,z=storm?16*(i/n-.5):-sin(b)*r
   put(shards,mark.x+x*cos(a)+z*sin(a),mark.y-.04,mark.z+z*cos(a)-x*sin(a),h*(storm?.043:.066)+.019*fade,h,b,storm?.23*sin(b):.48-.7*s)
  }
  shards.instanceMatrix.needsUpdate=true
  dust.count=0;dust.material.color.copy(ink).multiplyScalar(2.7).addScalar(.22);dust.material.opacity=fade
  for(let i=0;i<dust.instanceMatrix.count;i++){
   const t=(i*.618+time*(.38+(i%5)*.066))%1,b=i*2.4+time*(widow?2.8:.72)+t
   const r=(.4+.6*(i*19%43)/43)*(flood?reach:widow?3.1:2.1)*(1-.48*t+blast*.56)
   const h=t*(1.1+2.1*u+blast*2.6),w=.008*(1-t)+.003
   if(blade){
    const sweepRadius=reach*(.25+.75*t)*(.3+.7*u)
    const angle=b+time*1.65
    put(dust,sin(angle)*sweepRadius,1.42+sin(b*4)*(.036+(1-u)*.59+blast*.82),cos(angle)*sweepRadius,w,w*7,angle,1.52)
   }else if(leech&&exposed){
    const v=uniforms.victim.value,q=.06+.22*t*(1-u),theta=i*7.17+time*3
    put(dust,v.x*(1-t)+cos(theta)*q,v.y*(1-t)+1.34*t+sin(theta*4)*q,v.z*(1-t)+sin(theta)*q,w*.52,w*.84,theta,.36)
   }else put(dust,storm?sin(b):cos(b)*r,h,storm?16*((i*17%97)/97-.5):-sin(b)*r,w,w*(3+blast*5),b,.45)
  }
  dust.instanceMatrix.needsUpdate=true
  if(widow)flock.fly(time,.5,from,to,.13)
  flock.cloud.visible=widow;flock.cloud.scale.setScalar(widow?fade:1)
  light.color.copy(ink);light.position.copy(mark);light.position.y+=.84+blast
  light.intensity=(4+7*u+blast*27)*fade
 }
 return {draw,hide}
}
