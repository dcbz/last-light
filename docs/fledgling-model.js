// The Fledgling. Sculpt and hinge coordinates below are millimetres;
// only the articulated groups move at runtime. Faces local +Z.
import * as T from './three.js'
import {group,mesh,compact,std,lit,tex} from './scene.js'
import {pbr} from './hunter-surfaces.js'
import {scatterSkin} from './skin-light.js'
const {sin,cos,PI,sqrt,abs,exp}=Math, tau=2*PI
const bell=(x,s)=>exp(-(x*x)/(s*s))
const mix=T.MathUtils.lerp

export function fledglingModel(scene,mobile=false){
 const g=group(scene),frame=group(g),head=group(frame),wrap=group(frame)
 g.name='Fledgling'
 frame.scale.setScalar(.001)
 const skin=std(0xffffff,0,1),fang=std(0xffe9bb,.04,.32),ink=std(0x160d1a,.08,.32)
 skin.vertexColors=true;skin.roughness=1.16
 skin.normalMap=tex('hunter-skin-n.webp');skin.normalScale.setScalar(.46)
 skin.roughnessMap=skin.aoMap=tex('hunter-skin-orm.webp')
 skin.onBeforeCompile=s=>scatterSkin(s,'.72')
 const velvet=pbr('wool',0x7a142e,.9),hide=pbr('hide',0x361e34,.7),gold=pbr('metal',0xd6a85b,.63)
 const iris=lit(0xff2412),hot=lit(0xffd385),lip=std(0x6b2944,.01,.49)
 iris.color.multiplyScalar(3);hot.color.multiplyScalar(2.8)
 const membrane=std(0xffffff,.06,.59)
 membrane.vertexColors=true
 membrane.emissive.setHex(0x23020e)
 for(const m of [skin,hide,velvet,lip,membrane])m.side=T.DoubleSide
 const L=n=>Math.max(4,Math.round(n*(mobile?.66:1)))
 function surface(p,m,w,h,sample){
  const xyz=[],uv=[],ix=[],colors=[]
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const u=i/w,v=j/h,k=xyz.length/3,[x,y,z,c]=sample(u,v)
   xyz.push(x,y,z);uv.push(u,v)
   if(c)colors.push(...c)
   if(i&&j)ix.push(k-w-2,k-w-1,k,k-w-2,k,k-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(ix);geo.computeVertexNormals()
  return mesh(p,geo,m)
 }
 function gem(p,m,x,y,z,w,h,d,n=14){
  const o=mesh(p,new T.SphereGeometry(1,L(n),L(.7*n)),m,x,y,z)
  o.scale.set(w,h,d)
  return o
 }
 // Tapered sweeps carry the silhouette of the ears, claws and wing struts.
 function sweep(p,m,points,start,end=start,n=12){
  const spine=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  const count=L(n),axes=spine.computeFrenetFrames(count,false)
  surface(p,m,L(start>15?16:9),count,(u,v)=>{
   const a=tau*u,r=mix(start,end,v),i=Math.round(count*v)
   const q=spine.getPointAt(v).addScaledVector(axes.normals[i],cos(a)*r).addScaledVector(axes.binormals[i],sin(a)*r)
   return q.toArray()
  })
 }
 const tint=[.63,.48,.49]
 function bake(p){
  p.traverse(o=>{
   if(o.material!==skin||o.geometry.attributes.color)return
   const count=o.geometry.attributes.position.count,c=new Float32Array(count*3)
   for(let i=0;i<count;i++)c.set(tint,i*3)
   o.geometry.setAttribute('color',new T.BufferAttribute(c,3))
  })
  compact(p)
  for(const o of p.children)o.castShadow=false
 }

 // Wide cranium narrows into the jaw. Model cheek fat, nasal folds,
 // scowling brow, orbital hollows and open bite in a single skin grid.
 surface(head,skin,L(136),L(90),(u,v)=>{
  const a=tau*(u-.5),b=PI*(v-.5),y=23+130*sin(b)
  const x=108*cos(b)*sin(a)*(1-.135*bell(y+78,44)),r=abs(x)
  const f=Math.max(0,cos(a)),socket=bell(r-43,29)*bell(y,20)
  const mouth=bell(r,31)*bell(y+62,21),cheek=bell(r-55,38)*bell(y+31,32)
  const crease=y-15-r*.24
  const relief=12*cheek-18*socket-27*mouth+9*bell(crease,10)*bell(r-36,36)
   +11*bell(r,16)*bell(y+7,23)+10*bell(r,10)*bell(y+20,10)
   +9*bell(r-11,6)*bell(y+26,7)-4*bell(r,15)*bell(y+33,4)+9*bell(r,29)*bell(y+93,12)
   -4*bell(r-17+(y+29)*.72,4)*bell(y+43,14)-2*bell(y-36-r*.21,2.3)*bell(r,30)
  const shade=1-f*(.88*socket+.79*mouth+.19*bell(r,12)*bell(y-21,13))
  return [x,y,19+117*cos(b)*cos(a)+f*(relief+18*bell(y+68,38)),
   [(.6+.15*cheek)*shade,(.5-.16*cheek)*shade**1.55,(.54-.16*cheek)*shade]]
 })
 for(const s of [-1,1]){
  // A rolled auricle pinches into a sharply recurved point.
  const ear=(u,v)=>{
   const w=sin(PI*(.32+.68*v)),x=89+96*v+18*w*sin(PI*u)
   return [s*x,-14+112*v+(u-.5)*105*w,-3-31*v+17*w*cos(tau*u),
    [.52,.16+.18*cos(PI*u)**2,.22+.15*cos(PI*u)**2]]
  }
  surface(head,skin,L(16),L(28),ear)
  for(const u of [0,1])sweep(head,skin,[0,.3,.65,1].map(v=>ear(u,v)),10,.3)
  sweep(head,lip,[[s*95,-18,11],[s*124,16,0],[s*148,46,-13],[s*166,76,-21]],6,.2)
  mesh(head,new T.TorusGeometry(11,2.2,6,20),gold,s*111,-25,3)

  const eye=group(head,s*41,0,116)
  eye.rotation.z=s*.24;eye.rotation.y=s*.32
  gem(eye,ink,0,0,0,27,16,16,26)
  gem(eye,iris,0,0,14,11,11,4,22)
  gem(eye,hot,0,-1,17.6,6,7,2)
  gem(eye,ink,0,0,19,2.15,8,1)
  gem(eye,hot,-4,5,19,1.8,1.8,1.5)
  for(const sign of [-1,1]){
   sweep(eye,skin,Array.from({length:9},(_,i)=>{
    const t=i/8
    return [s*(t-.5)*54,sign*(sign>0?12:15)*sin(t*PI),13*sin(t*PI)+1]
   }),4,2.1,23)
  }
  sweep(head,ink,[[s*11,14,135],[s*32,25,136],[s*56,34,123],[s*80,30,96]],2.8,.2,18)
  gem(head,ink,s*9,-28,144,3.8,2.2,2.9).rotation.z=-s*.3
 }
 gem(head,ink,0,-62,119,36,25,14,32).rotation.x=.39
 for(const d of [-1,1]){
  sweep(head,lip,Array.from({length:13},(_,i)=>{
   const a=i*PI/12
   return [36*cos(a),-61+d*21*sin(a),122+(d>0?11:-5)*sin(a)]
  }),3.6,3.6,24)
  sweep(head,fang,[[d*23,-45,130],[d*23,-53,137],[d*20,-66,139],[d*17,-75,135]],6,.25)
  sweep(head,fang,[[d*24,-76,123],[d*26,-66,133]],4,.15)
  for(let j=0;j<2;j++)sweep(head,fang,[[d*(4+j*8),-41,131],[d*(4+j*8),-50,136]],4.6,2)
 }
 // A widow's peak sweeps back over the crown.
 surface(head,ink,L(94),L(22),(u,v)=>{
  const a=tau*(u-.5),front=Math.max(0,cos(a))
  const line=-.26+.85*front**.72-.245*bell(a,.24)-.24*bell(abs(a)-1.18,.19)
  const b=mix(line+.018*sin(a*31),PI*.5,v)
  const r=cos(b)*(1.045+.014*sin(33*a+v*6)+.008*cos(15*a+v*4))
  return [108*r*sin(a),23+138*sin(b),19+117*r*cos(a)]
 })
 for(const s of [-1,1]){
  sweep(head,ink,[[s*79,96,52],[s*93,70,65],[s*99,28,69],[s*97,9,62]],5,.2)
  sweep(head,ink,[[s*15,114,89],[s*11,93,120],[s*4,76,132],[s*2,59,133]],5,.15)
 }
 bake(head)

 // Crimson shroud. Overlapping bias-cut bands close around the lower
 // body and tighten beneath the reliquary clasp.
 const width=v=>52+44*sin(PI*v)+16*v-49*(1-v)**9
 function bundle(a,v,r){
  const w=width(v)+r
  return [sin(a)*w,-378+318*v,w*.82*cos(a)-57*(1-v)**2]
 }
 surface(wrap,velvet,L(52),L(26),(u,v)=>bundle(u*tau,v,4*sin(5*u*tau+3*v)))
 for(let i=0;i<6;i++){
  const panel=(u,v)=>{
   const a=tau*u,k=.036+.145*i+.135*v+.08*cos(i*PI)*sin(a)*sin(PI*i/6)
   return bundle(a,k,7+4*sin(PI*v)+1.8*sin(8*a+4*v))
  }
  surface(wrap,i%2?velvet:hide,L(44),L(9),panel)
  sweep(wrap,gold,Array.from({length:19},(_,j)=>panel(j/18,.03)),1.55,1.55,44)
 }
 for(const s of [-1,1])sweep(wrap,gold,[[s*76,-93,14],[s*66,-129,57],[0,-162,92]],2.8,2.8,16)
 gem(wrap,gold,0,-162,89,20,27,8)
 gem(wrap,iris,0,-162,95,11,16,6)
 sweep(wrap,gold,[[0,-187,92],[0,-221,96]],2.7)
 sweep(wrap,gold,[[-11,-198,95],[11,-198,95]],2.7)
 bake(wrap)

 function forelimb(s){
  const upper=group(frame,s*64,-114,8),hand=new T.Group()
  hand.position.set(s*59,-44,75)
  gem(upper,velvet,0,0,0,39,37,40,18)
  gem(upper,velvet,s*59,-44,75,29,31,31,18)
  sweep(upper,velvet,[[0,0,0],[s*38,-17,27],[s*59,-44,75]],37,27)
  sweep(upper,gold,[[s*46,-27,44],[s*51,-32,51]],32,32)
  bake(upper)
  upper.add(hand)
  sweep(hand,skin,[[0,0,-12],[s*3,0,24],[s*2,1,57],[0,6,76]],26,16)
  sweep(hand,hide,[[s*2,0,18],[s*2,1,54],[0,6,72]],26,19)
  sweep(hand,gold,[[s*2,0,33],[s*2,0,37]],25.5,25.5)
  gem(hand,skin,0,8,85,30,29,22,22)
  for(let j=-2;j<=2;j++){
   const a=j*.66+(j===-2?-.25:.06),x=s*sin(a),y=cos(a),h=[41,55,62,54,44][j+2]
   sweep(hand,skin,[[13*x,9+14*y,94],[33*x,9+32*y,103],[.89*h*x,9+.86*h*y,108],[h*x,8+h*y,117]],10,6)
   sweep(hand,fang,[[h*x,8+h*y,117],[(h+4)*x,8+(h+4)*y,131],[h*x-6*s,5+(h-7)*y,149]],6,.3)
  }
  bake(hand)
  return {upper,hand}
 }
 function wing(s){
  const root=group(frame,61*s,-116,-55)
  // Tension arcs suspended from a fan of curving finger bones. The
  // outer edge curves inward between spurs, the web cups the air.
  const wrist=[228,246,-46]
  const fingers=[[620,168,-147],[519,22,-122],[372,-55,-84],[233,-87,-54],[109,-109,-39],[0,-142,-11]]
  const arc=(point,t,bulge)=>wrist.map((x,k)=>mix(x,point[k],t)+sin(t*PI)*bulge[k])
  const bone=(i,t)=>arc(fingers[i],t,[35-i*4,i===0?60:15,-36])
  for(let i=0;i<5;i++){
   surface(root,membrane,L(11),L(14),(u,v)=>{
    const a=bone(i,v),b=bone(i+1,v),k=sin(PI*u)
    const radial=.24+.66*k**.54+.08*sin(19*u+v*4)+.04*sin(43*u-v*6)
    return [mix(a[0],b[0],u)-k*23*v**3,mix(a[1],b[1],u)+k*75*v**3,
     mix(a[2],b[2],u)-k*39*sin(PI*v),[.31*radial,.024*radial,.064*radial]]
   })
  }
  surface(root,membrane,L(12),L(12),(u,v)=>{
   const a=bone(5,v)
   return [a[0]*u,a[1]*u-142*(1-u)*v,mix(-13,a[2],u),[.15,.008,.025]]
  })
  for(let i=0;i<6;i++){
   sweep(root,hide,[0,.22,.51,.79,1].map(t=>bone(i,t)),i?10:19,2.4,18)
   const [x,y,z]=fingers[i]
   sweep(root,fang,[[x-4,y+9,z],[x,y,z],[x+1,y-16,z+4]],3,.2)
  }
  sweep(root,hide,[[0,0,0],[108,37,-3],[188,188,-34],wrist],25,19)
  sweep(root,fang,[[215,231,-44],[222,271,-40],[248,303,-43],[274,321,-62]],14,.3)
  bake(root)
  root.scale.x=s
  return root
 }
 const sides=[-1,1].map(s=>({s,...forelimb(s),wing:wing(s)}))
 // Use the same world-space burn front for the face, shroud, eyes
 // and wing struts. It is compiled during the normal loading pass.
 const ashLine={value:-100}
 for(const m of [skin,fang,ink,velvet,hide,gold,iris,hot,lip,membrane]){
  const base=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-fledgling-ash'
  m.onBeforeCompile=function(shader,renderer){
   base.call(this,shader,renderer)
   shader.uniforms.ashLine=ashLine
   const varying='varying vec3 ashPos;\n'
   shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n ashPos=(modelMatrix*vec4(transformed,1.)).xyz;')
   shader.fragmentShader=varying+'uniform float ashLine;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(ashLine>-100.){
     vec3 p=ashPos*52.;
     float noise=sin(p.x+cos(p.z))*sin(p.y+p.z)+.44*sin(dot(p,vec3(2.1,3.4,-2.8)));
     float d=ashPos.y+.046*noise-ashLine;
     if(d<0.)discard;
     outgoingLight*=smoothstep(.0,.18,d);
     outgoingLight+=vec3(3.6,.46,.032)*(1.-smoothstep(.0,.042,d));
    }
    #include <opaque_fragment>`)
  }
 }
 function pose(t,state='fly',progress=0,shake=0){
  ashLine.value=-100
  hot.color.setHex(0xffd385).multiplyScalar(2.8)
  const latch=state==='latch',dive=state==='dive',wind=state==='wind',reel=state==='reel'
  const cry=wind?progress:latch?1:dive?.76:0
  const flap=t*(latch?26:18)+sin(t*4)*.55
  const beat=sin(flap),sway=sin(3*t+.43)
  frame.rotation.z=shake*.13*sin(52*t)+.03*sway
  head.rotation.set(-.12*cry+.06*sin(6*t),.075*sin(4*t),.09*sin(2*t)+.14*cry*sin(t*9))
  head.position.y=3*beat+6*cry*sin(t*12)
  wrap.rotation.set(.15+.08*sway+(dive?.68:latch?.33:0),.1*sway,.14*sin(3*t))
  for(const {s,wing,upper,hand} of sides){
   wing.rotation.z=s*(dive?-.23:wind?.53+progress*.16:latch?-.13+.17*beat:.43*beat-.07)
   wing.rotation.y=s*(dive?1.23:latch?.85+.28*cos(flap):.31+.33*cos(flap)+.12*s*sway)
   wing.rotation.x=-.17+.19*cos(flap)
   upper.rotation.x=latch?-.77-.18*sin(10*t+s):dive?-.65:wind?.06:.35+.16*sway
   upper.rotation.y=s*(.43+.12*sin(4*t+s)-.34*cry+(latch?.2:0))
   upper.rotation.z=s*(latch?.21*sin(11*t+s):.08*beat)
   hand.rotation.x=latch?-.23-.13*cos(14*t+s):-.32-.22*cry
   hand.rotation.y=s*(-.42+.15*sin(9*t+s))
   hand.rotation.z=s*(-.6+.2*sin(t*5+s))
  }
  if(reel)frame.rotation.z+=sin(progress*PI)*.41
  iris.color.setRGB(1.75+cry*1.35,.012,.006)
 }
 // Capture the actual pose on the fatal hit, including a folded dive
 // or reaching claws. The last wingbeats lose tension at different rates.
 function collapse(){
  const initial=new Map()
  for(const joint of [head,wrap,...sides.flatMap(a=>[a.wing,a.upper,a.hand])])
   initial.set(joint,joint.rotation.clone())
  const roll=frame.rotation.z,lift=head.position.y,light=iris.color.clone()
  function turn(joint,k,x,y,z){
   const a=initial.get(joint)
   joint.rotation.set(mix(a.x,x,k),mix(a.y,y,k),mix(a.z,z,k))
  }
  return (t,air,side,ground)=>{
   const k=T.MathUtils.smoothstep(t,0,.17)
   const drop=T.MathUtils.smoothstep(t/air,.23,.96)
   const impact=Math.max(t-air,0),kick=sin(impact*27)*exp(-impact*12)
   frame.rotation.z=mix(roll,side*(.48*sin(PI*t/air)*(1-drop)+.09*kick),k)
   head.position.y=lift*(1-k)
   turn(head,k,.31-.47*drop+.12*kick,.34*side*drop,-.22*side)
   turn(wrap,k,.34*(1-drop)+.009*drop+.07*kick,0,-.26*side*(1-drop))
   for(const {wing,upper,hand,s} of sides){
    const beat=sin(t*22+s*side*.81)*exp(-4*t)*(1-drop)
    turn(wing,k,.08-.12*drop+.42*beat,s*(.32+.49*beat-.87*drop+.14*kick),
     s*(.71*beat+.29-.96*drop+.16*s*side+.24*kick))
    turn(upper,k,.37+.54*drop+.23*beat,s*(.72+.12*drop),s*(.22*beat-.28*drop))
    turn(hand,k,.63+.29*drop,-s*.15,s*(.31-.87*drop))
   }
   const glow=1-T.MathUtils.smoothstep(t,0,.32)
   iris.color.copy(light).multiplyScalar(glow)
   hot.color.setHex(0xffd385).multiplyScalar(2.8*glow)
   ashLine.value=impact>.12?ground-.09+1.24*(impact-.12):-100
  }
 }
 pose(0)
 return {g,pose,collapse}
}
