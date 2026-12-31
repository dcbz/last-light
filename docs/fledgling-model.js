// The Fledgling. Sculpt and hinge coordinates below are millimetres;
// only the articulated groups move at runtime. Faces local +Z.
import {likeness,coiffure} from './fledgling-face.js'
import * as T from './three.js'
import {group,mesh,compact,std,lit,tex} from './scene.js'
import {pbr} from './hunter-surfaces.js'
import {scatterSkin} from './skin-light.js'
const {sin,cos,PI,exp}=Math, tau=2*PI
const bell=(x,s)=>exp(-(x*x)/(s*s))
const mix=T.MathUtils.lerp

// Keep the close rig for the grab, including in VR. Both tiers use the
// same hinges and materials. Hysteresis keeps the switch out of a hover.
export function fledglingModel(scene,mobile=false){
 const near=build(mobile,false),far=build(mobile,true)
 function place(parent,close,flight){
  const g=group(parent)
  g.name='Fledgling'
  g.add(close.g,flight.g)
  let active=close
  flight.g.visible=false
  return {g,pose(time,state,progress,shake,distance=0,pitch=0){
   active=distance>(active===close?1.8:1.45)?flight:close
   close.g.visible=active===close
   flight.g.visible=active===flight
   active.pose(time,state,progress,shake,pitch)
  },collapse:()=>active.collapse()}
 }
 return {...place(scene,near,far),copy:p=>place(p,near.copy(),far.copy())}
}

function build(mobile,far){
 const g=new T.Group(),frame=group(g),head=group(frame),wrap=group(frame)
 g.name=far?'Flight detail':'Portrait detail'
 frame.scale.setScalar(.001)
 const skin=std(0xffffff,0,1),fang=std(0xc3a083,.04,.45)
 skin.vertexColors=true;skin.roughness=1.16
 skin.normalMap=tex('hunter-skin-n.webp',false);skin.normalScale.setScalar(.46)
 skin.roughnessMap=skin.aoMap=tex('hunter-skin-orm.webp',false)
 skin.onBeforeCompile=s=>scatterSkin(s,'.72')
 const velvet=pbr('wool',0x992038,.85),hide=pbr('hide',0x361e34,.7),gold=pbr('metal',0xd6a85b,.63)
 const iris=lit(0xc31313),lip=std(0x6b2944,.01,.49)
 iris.color.multiplyScalar(3)
 const membrane=std(0xffffff,.06,.59)
 membrane.vertexColors=true
 membrane.normalMap=tex('hunter-hide-n.webp',false)
 membrane.normalScale.setScalar(.23)
 membrane.roughnessMap=tex('hunter-hide-orm.webp',false)
 membrane.roughness=.98
 membrane.onBeforeCompile=s=>{
  // Each web has its own local radial UVs. Taper veins out towards
  // the wrist and pick up transmitted candlelight along the taut edge.
  scatterSkin(s,'.82')
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 web=vNormalMapUv;
   float vein=abs(sin(12.*web.x+.35*sin(web.y*17.)+.15*sin(web.y*37.)));
   float fine=1.-smoothstep(.015,.12+fwidth(vein),vein);
   diffuseColor.rgb*=1.-.41*fine*smoothstep(.22,.61,web.y);
   totalEmissiveRadiance+=vec3(.041,.004,.005)*smoothstep(.67,1.,web.y);
  `)
 }
 membrane.emissive.setHex(0x23020e)
 for(const m of [skin,hide,velvet,lip,membrane])m.side=T.DoubleSide
 const L=n=>Math.max(4,Math.round(n*(far?mobile?.235:.3:mobile?.56:.82)))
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
  surface(p,m,L(start>15?16:10),count,(u,v)=>{
   const a=tau*u,r=mix(start,end,v),i=Math.round(count*v)
   const q=spine.getPointAt(v).addScaledVector(axes.normals[i],cos(a)*r).addScaledVector(axes.binormals[i],sin(a)*r)
   return q.toArray()
  })
 }
 const tint=[.39,.22,.25]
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

 for(const s of [-1,1]){
  // A rolled auricle pinches into a sharply recurved point.
  const ear=(u,v)=>{
   const w=sin(PI*(.32+.68*v)),x=72+109*v+18*w*sin(PI*u)
   return [s*x,-14+112*v+(u-.5)*105*w,14-44*v+17*w*cos(tau*u),
    [.52,.16+.18*cos(PI*u)**2,.22+.15*cos(PI*u)**2]]
  }
  surface(head,skin,L(16),L(28),ear)
  for(const u of [0,1])sweep(head,skin,[0,.3,.65,1].map(v=>ear(u,v)),10,.3)
  sweep(head,lip,[[s*95,-18,11],[s*124,16,0],[s*148,46,-13],[s*166,76,-21]],6,.2)
  mesh(head,new T.TorusGeometry(11,2.2,6,20),gold,s*111,-25,9)

 }
 coiffure(head,{surface,bake,L,mobile,far})
 likeness(head,mobile,far)

 // Swaddled legs, high shoulders and a gathered neck. Bias-cut folds
 // compress at the underarm and fan out across the hip opposite the pin.
 const steel=pbr('metal',0xa29aa1,.48)
 const width=v=>49+42*sin(PI*v)+26*v-46*(1-v)**10-27*v**11
 function bundle(a,v,r=0){
  const hip=bell(v-.38,.28),chest=bell(v-.68,.23)
  const gather=4*sin(9*a+5*v)*v**4+2.1*sin(7*a-14*v)*hip
  const tuck=-5*bell(v-.71+.14*sin(a),.035)+2*chest*cos(4*a+v*26)
  const w=width(v)+r+gather+tuck
  return [sin(a)*w+9*(1-v)**3,-378+310*v,w*.82*cos(a)-46*(1-v)**2]
 }
 surface(wrap,velvet,L(65),L(40),(u,v)=>bundle(u*tau,v))
 for(let i=0;i<4;i++){
  const panel=(u,v)=>{
   const a=tau*u,h=.086+.189*i+.224*v+.097*sin(a+.6*i)*(i%2?-1:1)
   const edge=2.4*bell(v-.06,.047)+1.7*bell(v-.93,.05)
   const tension=sin(PI*v)*(3.1*sin(PI*3*v+.95*sin(4*a))+1.7*cos(7*a+9*v))
   return bundle(a,h,5+1.5*i+edge+tension)
  }
  surface(wrap,velvet,L(68),L(23),panel)
  // The turned hem has a return lip and a row of short gilt stitches.
  surface(wrap,hide,L(68),4,(u,v)=>{
   const [x,y,z]=panel(u,.082*v)
   return [x+2*sin(u*tau),y,z+2*cos(u*tau)]
  })
  if(!far&&(i===1||i===3))for(let k=0;k<48;k++)surface(wrap,gold,2,1,(u,v)=>{
   const t=(k+.64*u)/48,[x,y,z]=panel(t,.036)
   return [x+3*sin(t*tau),y+1.25*v,z+3*cos(t*tau)]
  })
 }
 for(const s of [-1,1]){
  // Leather sling follows the chest. Lock both ends under the bezel.
  function sling(v){
   const a=s*1.27*(1-v)
   return bundle(a,.88-.336*v+.033*sin(PI*v),14)
  }
  surface(wrap,hide,L(10),L(33),(u,v)=>{
   const [x,y,z]=sling(v),t=u-.5
   return [x+11*t,y-11*s*t,z+2*sin(PI*u)]
  })
  sweep(wrap,gold,[0,.19,.43,.67,.87,1].map(sling),1.6,1.35,20)
 }
 // Scalloped steel backplate with a raised brass setting and cabochon.
 function badge(u,v){
  const a=u*tau,r=v*(1+.086*cos(a*8))
  return [27*r*sin(a),-210+35*r*cos(a),98-7*v*v+5*r*cos(a)]
 }
 surface(wrap,steel,L(55),L(9),badge)
 for(const v of [.72,1])sweep(wrap,gold,Array.from({length:33},(_,j)=>badge(j/32,v)),1.55,1.55,54)
 gem(wrap,gold,0,-209,100,15,20,5)
 gem(wrap,iris,0,-209,104,9,13,4)
 mesh(wrap,new T.TorusGeometry(5,1.6,6,16),gold,0,-248,89)
 sweep(wrap,gold,[[0,-251,89],[0,-286,82]],2.8)
 sweep(wrap,gold,[[-12,-263,87],[12,-263,87]],2.6)
 bake(wrap)

 function forelimb(s){
  const upper=group(frame,s*66,-118,8),hand=new T.Group()
  hand.position.set(s*59,-44,75)
  // One curved cap-to-elbow sleeve. Folds pinch along the inside bend.
  function sleeve(u,v,r=0){
   const a=tau*u,phase=24*v+1.7*sin(a),crease=bell(v-.72,.28)
   const w=36-12*v+3*sin(PI*v)+crease*(3*sin(phase)+1.4*sin(phase*2))+
    2.1*cos(a*7+v*4)*bell(v-.24,.25)+r
   return [s*(-9+68*v+12*sin(PI*v)+w*cos(a)*(.61+.33*v)),
    3-47*v+w*sin(a)*.925,75*v+w*(.32*sin(a)-(.81-.52*v)*cos(a))]
  }
  surface(upper,velvet,L(34),L(31),sleeve)
  surface(upper,hide,L(34),6,(u,v)=>sleeve(u,.31+.138*v,2))
  for(const h of [.31,.43])surface(upper,gold,L(34),2,(u,v)=>sleeve(u,h+.02*v,3.1))
  bake(upper)
  upper.add(hand)
  function gauntlet(u,v,r=0){
   const a=tau*u,z=-7+77*v,w=26-8*v+2*cos(11*v+1.42*sin(a))+2*bell(v-.94,.1)+r
   return [s*(2+cos(a)*w),v*5+w*.92*sin(a),z]
  }
  surface(hand,hide,L(32),L(23),gauntlet)
  for(const h of [.31,.86])surface(hand,gold,L(32),4,(u,v)=>gauntlet(u,h+.055*v,1.6))
  // Thenar cushion, wrist crease and knuckle fan share one palm.
  surface(hand,skin,L(38),L(23),(u,v)=>{
   const a=u*tau,x=sin(a),y=cos(PI*v),k=Math.max(0,sin(PI*v))**.66
   const pad=bell(x+.54,.44)*bell(y+.23,.59)
   const line=bell(y-.21+.16*x,.074)+.54*bell(x+.36+.22*y,.1)
   return [s*(25*k**.58*x-2*y),11+25*y-6*k*x*x,86+(12+6*pad-2*line+1.4*cos(10*x)*bell(y-.4,.36))*k*cos(a)+4*y,
    [.375+.06*pad,.23-.068*line,.237-.05*line]]
  })
  // Thumb opposition and three flexion points per finger. The claws
  // continue from the nail beds, not the centres of the fingertips.
  const digits=[
   [[-8,6,85],[-17,6,96],[-29,12,111],[-32,16,123]],
   [[-14,22,86],[-24,36,96],[-30,48,113],[-28,48,128]],
   [[-4,26,85],[-8,46,96],[-8,57,116],[-6,55,132]],
   [[8,24,85],[13,43,94],[18,52,111],[19,48,127]],
   [[17,18,84],[27,31,91],[35,38,105],[37,34,118]]]
  digits.forEach((path,i)=>{
   const [x,y,z]=path[3],out=i===0?-1:1
   const spine=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(s*x,y,z)))
   const h=L(17),axes=spine.computeFrenetFrames(h,false)
   surface(hand,skin,L(12),h,(u,v)=>{
    const a=tau*u,j=Math.round(v*h),crease=bell(v-.42,.037)+bell(v-.72,.036)
    const r=8.1-3.68*v+bell(v-.37,.083)+.72*bell(v-.68,.076)-.81*crease+(i===0?1:i===4?-1:0)
    const q=spine.getPointAt(v).addScaledVector(axes.normals[j],r*cos(a)).addScaledVector(axes.binormals[j],r*sin(a))
    return [...q.toArray(),[.383-.185*v,.235-.125*v-.038*crease,.249-.1*v]]
   })
   sweep(hand,fang,[[s*x,y+out*1.5,z-5],[s*x,y+out*2,z+4],
    [s*(x-1),y-4,z+13],[s*(x-4),y-15,z+17]],5.1,.12,13)
  })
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
 // Build the sculpt once. Sisters share indexed geometry, maps and shader
 // programs, but keep separate transforms, morph weights and burn uniforms.
 const parts=[frame,head,wrap,...sides.flatMap(o=>[o.upper,o.hand,o.wing])]
 function copy(){
  const clone=g.clone(),nodes=new Map(),materials=new Map()
  function pair(src,dst){
   nodes.set(src,dst)
   if(src.isMesh){
    const m=src.material
    if(!materials.has(m)){
     const c=m.clone()
     c.onBeforeCompile=hooks.get(m).base
     c.customProgramCacheKey=hooks.get(m).key
     materials.set(m,c)
    }
    dst.material=materials.get(m)
   }
   src.children.forEach((child,i)=>pair(child,dst.children[i]))
  }
  pair(g,clone)
  return animate(clone,parts.map(n=>nodes.get(n)),materials.get(iris))
 }
 const hooks=new Map()
 g.traverse(o=>{
  const m=o.material
  if(m)hooks.set(m,{base:m.onBeforeCompile,key:m.customProgramCacheKey})
 })
 return {...animate(g,parts,iris),copy}
}

function animate(g,[frame,head,wrap,left,lh,lw,right,rh,rw],iris){
 const sides=[{s:-1,upper:left,hand:lh,wing:lw},{s:1,upper:right,hand:rh,wing:rw}]
 const face=head.getObjectByName('Fledgling face'),eyes=head.getObjectByName('Fledgling eyes')
 const arch=head.getObjectByName('Dental arch'),palate=head.getObjectByName('Palate')
 function snarl(value){
  face.morphTargetInfluences[0]=palate.morphTargetInfluences[0]=arch.morphTargetInfluences[0]=value
 }
 const gaze=eyes.material.look=new T.Vector2()
 const finishes=new Set()
 g.traverse(o=>{if(o.material)finishes.add(o.material)})
 // Use the same world-space burn front for the face, shroud, eyes
 // and wing struts. It is compiled during the normal loading pass.
 const ashLine={value:-100}
 for(const m of finishes){
  const base=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-fledgling-ash'
  m.onBeforeCompile=function(shader,renderer){
   base.call(this,shader,renderer)
   shader.uniforms.ashLine=ashLine
   const varying='varying vec3 ashPos;\n'
   shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n ashPos=(modelMatrix*vec4(transformed,1.)).xyz;')
   // Warm candle key and a cool skylight edge close to the camera.
   // Work in view space and keep the existing room shadows and fog.
   if(m.isMeshStandardMaterial)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float closeLight=1.-smoothstep(.55,3.2,length(vViewPosition));
    float key=max(dot(normal,vec3(-.69,.58,.43)),0.);
    float edge=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.);
    float sky=max(dot(normal,vec3(.72,.61,-.33)),0.);
    outgoingLight+=closeLight*(diffuseColor.rgb*(key*vec3(.34,.18,.081)+vec3(.052,.056,.074))+
     edge*sky*(vec3(.045,.076,.122)+diffuseColor.rgb*.28));
    #include <opaque_fragment>`)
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
 function pose(t,state='fly',progress=0,shake=0,pitch=0){
  ashLine.value=-100
  const latch=state==='latch',dive=state==='dive',wind=state==='wind',reel=state==='reel'
  const cry=wind?progress:latch?1:dive?.76:0
  const bite=latch?Math.max(0,sin(9.24*t))**5:0
  const shut=bell((t+1.41)%3.78-2.16,.063)*(1-cry)
  snarl(.016+cry*(.934+.037*sin(t*17))+.013*sin(t*3)-.36*bite)
  face.morphTargetInfluences[1]=eyes.morphTargetInfluences[0]=shut
  eyes.visible=shut<.96
  gaze.set(-9*sin(4*t)+2*sin(t*11),-7+4*cos(6*t)-4*cry-pitch*19)
  const heat=(1-shut)*(1+.32*cry+(wind?.44*progress:0))
  eyes.material.emissive.setRGB(2.8,.17,.025).multiplyScalar(heat)
  face.material.emissive.setRGB(.17,.009,.002).multiplyScalar(heat)
  const flap=t*(latch?26:18)+sin(t*4)*.55
  const beat=sin(flap),sway=sin(3*t+.43)
  frame.rotation.z=shake*.13*sin(52*t)+.03*sway
  head.rotation.set(.52*pitch-.07*cry+.043*sin(6*t),.075*sin(4*t),.09*sin(2*t)+.14*cry*sin(t*9))
  head.position.z=9*bite
  head.position.y=1.4*beat+2*sin(t*3.2)+4*cry*sin(t*12)
  wrap.rotation.set(.095+.06*sway+(dive?.68:latch?.33:0),.1*sway,.14*sin(3*t))
  wrap.scale.set(1+.014*sway,1,1+.019*sway)
  for(const {s,wing,upper,hand} of sides){
   wing.rotation.z=s*(dive?-.23:wind?.53+progress*.16:latch?-.13+.17*beat:.43*beat-.07)
   wing.rotation.y=s*(dive?1.23:latch?.85+.28*cos(flap):.31+.33*cos(flap)+.12*s*sway)
   wing.rotation.x=-.17+.19*cos(flap)
   upper.rotation.x=latch?-.77-.18*sin(10*t+s):dive?-.65:wind?.06:.35+.16*sway
   upper.rotation.y=s*(.43+.12*sin(4*t+s)-.34*cry+(latch?.27:0))
   upper.rotation.z=s*(latch?.13*sin(11*t+s):.08*beat)
   hand.rotation.x=latch?.16-.14*cos(14*t+s):-.32-.22*cry
   hand.rotation.y=s*(-.46+.15*sin(9*t+s))
   hand.rotation.z=s*((latch?-.19:-.57)+.19*sin(t*5+s))
  }
  if(reel)frame.rotation.z+=sin(progress*PI)*.41
  iris.color.setRGB(.88+cry*.78,.012,.006)
 }
 // Capture the actual pose on the fatal hit, including a folded dive
 // or reaching claws. The last wingbeats lose tension at different rates.
 function collapse(){
  const jaw=face.morphTargetInfluences[0],lids=face.morphTargetInfluences[1]
  const fire=eyes.material.emissive.clone(),bounce=face.material.emissive.clone()
  const initial=new Map()
  for(const joint of [head,wrap,...sides.flatMap(a=>[a.wing,a.upper,a.hand])])
   initial.set(joint,joint.rotation.clone())
  const roll=frame.rotation.z,lift=head.position.y,reach=head.position.z,light=iris.color.clone()
  function turn(joint,k,x,y,z){
   const a=initial.get(joint)
   joint.rotation.set(mix(a.x,x,k),mix(a.y,y,k),mix(a.z,z,k))
  }
  return (t,air,side,ground)=>{
   const k=T.MathUtils.smoothstep(t,0,.17)
   const drop=T.MathUtils.smoothstep(t/air,.23,.96)
   const impact=Math.max(t-air,0),kick=sin(impact*27)*exp(-impact*12)
   frame.rotation.z=mix(roll,side*(.48*sin(PI*t/air)*(1-drop)+.09*kick),k)
   head.position.y=lift*(1-k);head.position.z=reach*(1-k)
   turn(head,k,.31-.47*drop+.12*kick,.34*side*drop,-.22*side)
   turn(wrap,k,.34*(1-drop)+.009*drop+.07*kick,0,-.26*side*(1-drop))
   for(const {wing,upper,hand,s} of sides){
    const beat=sin(t*22+s*side*.81)*exp(-4*t)*(1-drop)
    turn(wing,k,.08-.12*drop+.42*beat,s*(.32+.49*beat-.87*drop+.14*kick),
     s*(.71*beat+.29-.96*drop+.16*s*side+.24*kick))
    turn(upper,k,.37+.54*drop+.23*beat,s*(.72+.12*drop),s*(.22*beat-.28*drop))
    turn(hand,k,.63+.29*drop,-s*.15,s*(.31-.87*drop))
   }
   snarl(mix(jaw,.24,k))
   face.morphTargetInfluences[1]=eyes.morphTargetInfluences[0]=mix(lids,.96,k)
   eyes.visible=k<.97
   const glow=1-T.MathUtils.smoothstep(t,0,.32)
   eyes.material.emissive.copy(fire).multiplyScalar(1-k)
   face.material.emissive.copy(bounce).multiplyScalar(1-k)
   iris.color.copy(light).multiplyScalar(glow)
   ashLine.value=impact>.12?ground-.09+1.24*(impact-.12):-100
  }
 }
 pose(0)
 return {g,pose,collapse}
}
