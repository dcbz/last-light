import * as T from './three.js'
import {attacks,casting,landing} from './coven-attacks.js'
import {group,mesh,glow} from './scene.js'
import {contact} from './choreography.js'

const common=`
 uniform float kind,charge,beat,fade,reach,angle,drinking;
 uniform vec3 ink;
 varying vec2 st;
 const float tau=6.2831853;
 float stroke(float v,float w){return 1.-smoothstep(0.,w+min(.024,fwidth(v)),abs(v));}
 vec4 fire(float a){return vec4(ink*(.6+a)+vec3(1.,.55,.34)*max(a-1.,0.),min(1.,a)*fade);}
`
// Local +Z is forward, including for the locked line of a siphon.
const mark=common+`
 void main(){
  vec2 p=st*2.-1.;
  float r=length(p),a=atan(p.x,p.y),light;
  if(kind==2.){
   float d=abs(p.x),z=st.y*reach;
   float arrow=fract(z*1.6-beat*2.4+d*.51)-.5;
   light=stroke(d-.945,.041)+.37*stroke(d-.81,.024)
    +stroke(arrow,.063)*smoothstep(.14,.74,d)*.76
    +.42*stroke(d,.09)+.17*(1.-d);
   light+=stroke(st.y-charge,.029)*.84;
  }else{
   if(r>1.||abs(a)>angle)discard;
   float teeth=abs(fract(a/tau*24.)-.5);
   float lines=stroke(r-.986,.013)+.48*stroke(r-.902,.008);
   float runes=stroke(abs(r-.784)+teeth*.32-.098,.009);
   float edge=kind==0.?stroke(abs(a)-angle,.025):0.;
   float star=stroke(r-.52-.085*cos(8.*a),.014);
   light=lines+edge+.72*runes+.56*star+.16*r+.13*pow(r,6.);
   light+=stroke(r-charge*.975,.024)*1.63;
  }
  gl_FragColor=fire(light*(.6+.45*charge));
 }`
// Three cutting edges stagger through the swing. A slam fans the same
// edges up from the floor as a corrugated crown of blood.
const slash=common+`
 void main(){
  float u=st.x,v=st.y;
  float rip=.044*sin(41.*u+beat*9.)+.024*sin(72.*u-beat*17.);
  float taper=sin(u*3.14159);
  float spine=kind==1.||kind==3.?(.12+pow(.5+.5*cos(113.*u),6.)*.47):(.77-.49*u);
  float d=v-spine-rip;
  float a=stroke(d,.046)*2.3+stroke(d+.121,.023)+stroke(d-.124,.035)
    +exp(-abs(d)*8.)*.71;
  if(kind==0.||kind==4.)a*=smoothstep(0.,.19,taper)*(1.-smoothstep(beat,beat+.24,u));
  else a+=.48*(1.-smoothstep(.01,spine+.14,v));
  // The narrow overhead rake crosses eye level at close range.
  if(kind==0.&&angle<.6)a*=.34;
  gl_FragColor=fire(a);
 }`
const funnel=common+`
 varying float distanceToEye;
 void main(){
  float t=st.y;
  float spin=st.x*tau+beat*9.-t*reach*1.79;
  float veins=sin(spin*3.+.64*sin(7.*spin+beat*4.));
  float oil=pow(.5+.5*sin(spin*5.+t*11.+veins),6.);
  float pulse=pow(.5+.5*cos(3.4*t*reach+beat*25.),8.);
  float current=pow(.5+.5*sin(spin*3.),12.);
  float glint=.4*oil+current*(.62+.6*pulse);
  vec3 col=mix(vec3(.18,.001,.016),ink*1.7,glint);
  col+=vec3(1.,.29,.18)*pulse*drinking*(oil+current);
  gl_FragColor=vec4(col,smoothstep(.15,1.1,distanceToEye)*fade*(.24+.65*glint)*(1.-smoothstep(.85,1.,t)));
 }`
const tubeVertex=`
 uniform float reach,beat,charge;
 varying float distanceToEye;
 varying vec2 st;
 void main(){
  st=uv;
  float a=uv.x*6.2831853,t=uv.y;
  float r=(.074+.47*t)*(.85+.15*sin(13.*t-beat*9.));
  r*=1.+.18*sin(a*3.+beat*9.-t*reach*1.79);
  vec3 p=vec3(sin(a)*r,1.37+cos(a)*r,.49+t*max(0.,reach-.49));
  p.xy+=vec2(cos(t*14.-beat*11.),sin(t*17.+beat*13.))*.081*sin(3.14159*t);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  distanceToEye=-eye.z;
  gl_Position=projectionMatrix*eye;
 }`
const vertexShader=`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const {clamp,smoothstep}=T.MathUtils
function slot(scene){
 const root=group(scene)
 root.name='Vampire attack';root.visible=false
 const uniforms={ink:{value:new T.Color()}}
 for(const name of ['kind','charge','beat','fade','reach','angle','drinking'])uniforms[name]={value:0}
 function effect(geometry,fragmentShader,vertex=vertexShader){
  const shader=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   blending:fragmentShader===funnel?T.NormalBlending:T.AdditiveBlending,uniforms,vertexShader:vertex,fragmentShader})
  const o=mesh(root,geometry,shader)
  o.frustumCulled=false
  return o
 }
 const floor=effect(new T.PlaneGeometry(),mark)
 floor.rotation.x=Math.PI/2
 const arc=effect(new T.CylinderGeometry(1,1,1,80,1,true),slash)
 // Rake the three claw trails across different radii so the inner
 // scratches remain visible as the leading edge passes the camera.
 const claw=angle=>effect(new T.CylinderGeometry(1,.22,1,Math.ceil(46*angle),1,true,-angle,2*angle),slash)
 const sweep=claw(attacks.sweep.angle),rake=claw(attacks.ambush.angle)
 const jet=effect(new T.PlaneGeometry(1,1,26,40),funnel,tubeVertex)
 const spark=glow(root,0,1.37,.55,0xff1537,1,1)
 function draw(kind,p,yaw,reach,charge,beat,drinking,hand=1){
  root.visible=true;root.position.copy(p);root.rotation.y=yaw
  const siphon=kind==='funnel',swipe=kind==='strike',dive=kind==='dive'
  const maul=kind==='maul',pounce=kind==='pounce'
  const k={ambush:0,sweep:0,rupture:1,funnel:2,dive:3,strike:4,maul:0,pounce:3}[kind]
  const u=uniforms
  u.ink.value.setHex(kind==='ambush'?0xc4a1ff:pounce?0xff4511:maul?0xff831d:[0xff521b,0xe80344,0xff1038,0xbb62ff,0xff9a51][k])
  u.kind.value=k;u.reach.value=reach;u.angle.value=attacks[kind]?.angle||Math.PI
  u.charge.value=charge;u.drinking.value=drinking?1:0
  u.beat.value=swipe?(beat+.12)*4:k===0?(beat+.13)*3.8:beat
  u.fade.value=1-smoothstep(beat,siphon?.51:.06,siphon?.89:.39)
  floor.visible=!swipe&&beat<.19
  floor.position.set(0,.052,siphon?reach/2:0)
  floor.scale.set(siphon?attacks.funnel.width*2:reach*2,siphon?reach:reach*2,1)
  jet.visible=siphon&&beat>=0
  const opened=smoothstep(beat,-.135,.11)
  const fan=kind==='ambush'?rake:sweep
  sweep.visible=rake.visible=false
  fan.visible=(k===0||swipe)&&beat>-.135
  fan.scale.setScalar(reach*(swipe?1.38:1)*(.29+.71*opened));fan.scale.y=swipe?.68:1.28
  fan.scale.x*=hand
  if(kind==='ambush'){
   // Match the rake to the narrow, fixed cone instead of a full sweep.
   fan.scale.y=1.85
   fan.rotation.x=.29-.56*opened
  }else fan.rotation.x=0
  fan.position.y=maul?(hand>0?1.36:1.1):swipe?1.39:1.29
  arc.visible=(k===3||k===1)&&beat>=0
  const r=reach*(.18+.82*smoothstep(beat,0,.18))
  arc.scale.set(r,1.36,r);arc.position.y=.68
  spark.visible=kind!=='ambush'&&!pounce&&!dive&&!swipe&&!maul
  if(spark.visible){
   const size=.3+charge*.58+.41*Math.sin(beat*13)**4+drinking*.42
   spark.position.set(0,siphon?1.37:k===1?1.91-1.32*opened:1.36,.55)
   spark.material.color.copy(u.ink.value);spark.scale.set(size,size,1)
   spark.material.opacity=(.42+charge*.42)*u.fade.value
  }
 }
 return {root,draw}
}

export function covenFX(scene){
 const slots=[],marker=new T.Vector3()
 function tick(enemies,wakes){
  let used=0
  function draw(...a){
   const s=slots[used]??=slot(scene)
   used++;s.draw(...a)
  }
  if(wakes)for(const {p,radius,beat,fuse} of wakes)
   draw('rupture',p,0,radius,clamp(1+beat/fuse,0,1),beat,0)
  for(const e of enemies){
   if(e.id===7||!e.hp||!e.g.visible||e.burning)continue
   const p=e.g.position,c=casting(e)
   if(c&&!c.interrupted){
    const beat=c.elapsed-c.wind,charge=clamp(c.elapsed/c.wind,0,1)
    if(c.kind==='pounce'){
     landing(c,marker);marker.y-=1.37
     draw(c.kind,marker,c.yaw,attacks.pounce.reach,charge,beat,0)
    }else if(c.kind==='maul'){
     const backhand=beat>attacks.maul.follow-.14
     draw(c.kind,p,c.yaw,c.reach,charge,backhand?beat-attacks.maul.follow:beat,0,backhand?-1:1)
    }else draw(c.kind,p,c.yaw,c.reach,charge,beat,+(c.drained>0))
   }else if(e.state==='strike'&&e.duration){
    const beat=e.duration*(1-contact)-e.clock
    if(beat>-.135&&beat<.24)draw('strike',p,2*Math.atan2(e.g.quaternion.y,e.g.quaternion.w),1.19,1,beat,0,e.swipeHand)
   }else if((e.state==='warn'||e.state==='dive')&&e.goal){
    draw('dive',e.goal,0,1.78,e.state==='warn'?clamp(1-e.clock/e.duration,0,1)*.72:1-.28*e.clock/e.duration,-e.clock,0)
   }else if(e.state==='recover'&&e.landed&&e.dove&&e.duration-e.clock<.4){
    draw('dive',p,0,1.78,1,e.duration-e.clock,0)
   }
  }
  for(let i=used;i<slots.length;i++)slots[i].root.visible=false
 }
 return {tick,prepare(){slots[0]??=slot(scene)},reset(){for(const s of slots)s.root.visible=false}}
}
