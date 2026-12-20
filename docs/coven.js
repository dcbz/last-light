import * as T from './three.js'
import {V,PI,group,mesh,oval,line,glow,pool,std,tex,compact} from './scene.js'
import {handheld} from './touch.js'
import {performanceRig} from './motion.js'

const {sin,cos,abs,pow,sqrt,max,min}=Math, smooth=T.MathUtils.smoothstep,fit=T.MathUtils.clamp
const gold=std(0xae8549,.68,.35),iron=std(0x373333,.52,.41),tooth=std(0xb49876,.035,.35)
const garnet=std(0x630810,.4,.19),horn=std(0x1f1315,.11,.46),hair=std(0x1c1519,.08,.66)
const hide=std(0x463336,.09,.72),steel=std(0x958884,.6,.37)
const skin=std(0xfff3ee,.01,.57),fabric=std(0xffffff,.09,.82)
skin.map=skin.bumpMap=tex('coven.webp');skin.bumpScale=.0025
fabric.map=fabric.bumpMap=tex('regalia.webp');fabric.bumpScale=.0028
hide.normalMap=horn.normalMap=tex('leather-n.webp',false);hide.normalScale.set(.45,.45)
hide.map=horn.map=tex('vestment.webp');hide.color.setHex(0x816656)
hair.normalMap=tex('weave-n.webp',false);hair.normalScale.set(.46,.46)
hair.onBeforeCompile=shader=>{
 const varying='varying vec2 lockUV;\n'
 shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lockUV=uv;')
 shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float g=lockUV.x+.0017*sin(35.*lockUV.y+lockUV.x*61.);
  float strand=sin(1113.*g)*.4+sin(1537.*g)*.23+sin(309.*g)*.36;
  diffuseColor.rgb*=1.14+.88*strand;
  diffuseColor.rgb+=vec3(.018,.012,.009)*smoothstep(.42,.97,strand);`)
}
for(const m of [skin,fabric,hair,hide,gold,iron,tooth,horn])m.side=T.DoubleSide
const tau=PI*2
// One texel gutter inside each quadrant, including on lower detail mips.
function patch(parent,m,w,h,tile,sample){
 const geo=new T.PlaneGeometry(1,1,w,h),{position:p,uv}=geo.attributes
 for(let i=0;i<p.count;i++){
  const u=i%(w+1)/w,v=Math.floor(i/(w+1))/h
  const [x,y,z,s=u,t=v]=sample(u,v)
  p.setXYZ(i,x,y,z)
  uv.setXY(i,((tile%2)+.018+.964*fit(s,0,1))*.5,1-(Math.floor(tile/2)+.018+.964*fit(t,0,1))*.5)
 }
 geo.computeVertexNormals()
 return mesh(parent,geo,m)
}
// Cross sections run from shoulder to waist, or from joint to joint.
function loft(parent,m,tile,rows,fold=.002,detail=22,offset=.5){
 return patch(parent,m,detail,rows.length-1,tile,(u,v)=>{
  const [y,w,d,z=0,x=0]=rows[Math.round(v*(rows.length-1))]
  const a=(u-offset)*tau,r=fold*(sin(9*a+v*2)+.54*sin(19*a-v*4))
  return [x+(w+r)*sin(a),y,z+(d+r)*cos(a),.5+.49*sin(a),v]
 })
}
// A tapered curved sweep. A transported cross section prevents twisting
// where a finger curls under the palm or a lock of hair changes direction.
function sweep(parent,m,points,steps=8,sides=6,tile=0,start=.04){
 const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p.slice(0,3))))
 const frame=curve.computeFrenetFrames(steps,false),centres=curve.getSpacedPoints(steps)
 return patch(parent,m,sides,steps,tile,(u,v)=>{
  const k=Math.round(v*steps),f=v*(points.length-1),j=min(points.length-2,Math.floor(f))
  const r=T.MathUtils.lerp(points[j][3],points[j+1][3],f-j)
  const p=centres[k].clone().addScaledVector(frame.normals[k],r*cos(tau*u)).addScaledVector(frame.binormals[k],r*sin(tau*u))
  return [p.x,p.y,p.z,start+.105*u,.32+.32*v]
 })
}
function morph(o,f){
 const {geometry:g}=o,p=g.attributes.position,alt=p.clone()
 for(let i=0;i<p.count;i++)alt.setXYZ(i,...f(p.getX(i),p.getY(i),p.getZ(i),i))
 g.morphAttributes.position??=[];g.morphAttributes.position.push(alt);o.updateMorphTargets()
}
const faces=[
 // eye height, spacing, upper gum, canine position, mouth opening, nose tip
 [.201,.266,.68,.126,.766,.52],[.169,.273,.565,.135,.706,.366],
 [.16,.276,.69,.092,.765,.485],[.158,.266,.693,.119,.772,.49]
]
// Blend a second, independent skin projection around the temples. A
// frontal UV has no useful texel density over the skull's crown or back.
const faceSkin=skin.clone()
faceSkin.onBeforeCompile=shader=>{
 const data='varying vec3 skinUV;\n'
 shader.vertexShader=data+'attribute vec3 temple;\n'+shader.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n skinUV=temple;')
 shader.fragmentShader=data+shader.fragmentShader.replace('#include <map_fragment>',
  'diffuseColor *= mix(texture2D(map,vMapUv),texture2D(map,skinUV.xy),skinUV.z);')
}
faceSkin.bumpScale=.0012
const eyeshell=[0x9e9c84,0xa1440b,0x707d79,0x8f1d13].map(color=>{
 const m=std(color,.015,.22);m.emissive.setHex(color).multiplyScalar(.24);return m
})
function portrait(head,type){
 const [eyes,spacing,gum,fang,gap,nose]=faces[type],feral=type===1,widow=type===2
 const width=widow?.095:feral?.115:.104,span=width*1.88
 const gauss=(a,b)=>Math.exp(-a*a-b*b)
 const yAt=v=>.087-.229*v
 function depth(x,v){
  const u=abs(x)/span
  return .112*sqrt(max(0,1-(x/width)**2))-.015*(v-.31)**2
    +.025*gauss((u-.24)/.21,(v-eyes+.089)/.068)
    -.017*gauss((u-spacing)/.129,(v-eyes)/.065)
    +.024*gauss((u-.345)/.125,(v-.366)/.104)
    -.015*gauss((u-.338)/.127,(v-.59)/.139)
    +.026*gauss(u/.072,(v-.302)/.205)
    +.037*gauss(u/.092,(v-nose)/.076)
    +.021*gauss((u-.094)/.054,(v-nose-.015)/.05)
    +.014*gauss(u/.227,(v-gum+.031)/.075)
    -.022*gauss(u/.196,(v-gap)/.044)
    +.017*gauss(u/.18,(v-.936)/.082)
 }
 const temple=[]
 const mask=patch(head,faceSkin,handheld?56:80,handheld?44:60,type,(u,t)=>{
  const a=(u-.5)*tau,v=(t-.32)/.68
  const shape=pow(max(0,1-(2*t-1)**2),.39)
  const x=width*sin(a)*shape*(1-.16*smooth(v,.48,.92))
  const front=smooth(cos(a),-.02,.64)
  const skull=.133*shape*cos(a)-.026
  const round=smooth(v,-.46,-.055)*(1-smooth(v,.89,1)*.32)
  const z=T.MathUtils.lerp(skull,depth(x,v),front*round)
  const seam=max(1-smooth(v,-.19,.005),1-smooth(cos(a),.29,.67))
  const u2=.025+.171*(.5+.485*sin(4*a+.36*cos(t*8)))
  const v2=.312+.321*(.5+.475*cos(t*8+sin(a)))
  temple.push((type%2+u2)/2,1-(Math.floor(type/2)+v2)/2,seam)
  const su=.5+fit(x/span,-.492,.492)
  return [x,yAt(v),z,cos(a)>0?su:.05+.051*(1+sin(a)),v<0?.01-v*.13:v]
 })
 mask.geometry.setAttribute('temple',new T.Float32BufferAttribute(temple,3))
 // Only the mandible descends. Keep the upper lip and teeth in place.
 morph(mask,(x,y,z)=>{
  const v=(.087-y)/.229
  const f=smooth(v,gap-.047,gap+.05)*smooth(z,-.065,.08)
  return [x,y-f*(feral?.051:.039),z-f*.016]
 })
 // A snarl lifts the lip over the fixed canines and gathers the inner brow.
 morph(mask,(x,y,z)=>{
  const v=(.087-y)/.229,u=abs(x)/span,a=smooth(z,.025,.084)
  const lip=gauss((u-fang)/.111,(v-gum+.038)/.077)*a
  const brow=gauss((u-.142)/.136,(v-eyes+.085)/.082)*a
  const flare=gauss((u-.092)/.041,(v-nose)/.05)*a
  return [x+.0029*Math.sign(x)*flare,y+.009*lip-.007*brow,z+.004*(brow+lip)]
 })
 const details=group(head),eyesFX=[]
 let locks=null
 for(const s of [-1,1]){
  const x=s*span*spacing,y=yAt(eyes),z=depth(x,eyes)
  const color=[0xffdbaf,0xff740b,0xe0f6ff,0xff2d08][type]
  const iris=oval(details,eyeshell[type],x,y,z+.003,.0104,.0065,.006)
  iris.rotation.z=s*.235
  if(type!==0)oval(details,horn,x,y,z+.0085,.0029,.005,.0016)
  eyesFX.push(glow(head,x,y,z+.015,color,.048,.028,.46))
  oval(details,tooth,x-.002,y+.002,z+.0097,.0014,.0013,.0013)
  const c=s*span*fang,b=yAt(gum)-.003,f=depth(c,gum)+.0004
  sweep(details,tooth,[[c,b,f,.0032],[c,b-.009,f+.002,.0046],[c-s*.001,b-.021,f+.003,.0034],[c-s*.004,b-(feral?.04:.033),f,.0002]],9,9)
  // A folded pinna with an asymmetric ridge around its rim.
  const length=feral?.153:.077
  patch(details,skin,12,13,type,(u,v)=>{
   const r=sin(v*PI)**.63*(.037-.012*v)
   return [s*(.087+v*length*.61+r*(u-.3)),v*length*.75-.034,
    -.011+(u-.5)*r*1.6+.011*sin(PI*u*2.4)*sin(PI*v),.036+.107*u,.3+.32*v]
  })
 }
 if(!feral){
  const mane=group(head),count=handheld?(widow?39:23):(widow?55:32)
  // Start at a recessed hairline, then descend behind the cheek bones.
  // Keeping the center clear also leaves the eyelids free to animate.
  patch(mane,hair,64,14,0,(u,v)=>{
   const a=tau*(u-.5),arc=v*(1.937-.925*cos(a)+.025*cos(a*5)+.056*cos(a*19))
   const r=.004*sin(21*a+v*5)
   return [sin(a)*(.125+r)*sin(arc),.012+(.206+r)*cos(arc),-.012+(.168+r)*cos(a)*sin(arc)]
  })
  for(let s of [-1,1])for(let j=0;j<11;j++){
   const f=j/11
   sweep(mane,hair,[[.002*s,.136+.071*f,.067-.086*f,.002],[s*.066,.126+.069*f,.094-.113*f,.01],
    [s*.107,.091+.046*f,.076-.121*f,.014],[s*.121,.023,-.01-.098*f,.013],[s*.109,-.07-.1*f,-.072,.003]],10,5)
  }
  // Break up the widow's peak with individual loose, swept strands.
  for(let s of [-1,1])for(let i=0;i<12;i++){
   const v=i/12,b=.015*cos(8*i+s)
   sweep(mane,hair,[[s*(.005+.02*v),.18,.069,.002],[s*(.017+.026*v),.118+v*.031,.131,.0045],
    [s*(.053+.032*v),.095+v*.04+b,.131-.017*v,.003],[s*(.086+.026*v),.044+b,.091,.0018],
    [s*(.091+.029*v),-.025+b-.069*v,.087-.053*v,.0001]],10,4)
  }
  for(let i=0;i<count;i++){
   const a=.94+(tau-1.88)*i/(count-1),s=sin(a),c=cos(a),front=max(0,c)
   const len=(widow?.464:.247)*(.77+.28*sin(i*7.2))
   const part=s>0?1:-1,r=.014+.004*cos(i*4)
   sweep(mane,hair,[[s*.026,.188,-.015,.009],[s*.086,.148,c*.107-.018,r],
    [s*.117,.081,c*.139-.018,r],[s*.122,-.012,c*.142-.018,r*.74],
    [s*(.14+.014*sin(i*4)),.034-len,c*.151-.061+.066*front,.0004]],9,5)
   if(i%3===0)sweep(mane,hair,[[.018*part,.179,.045,.003],[s*.073,.142,c*.105+.024,.004],
    [s*.118,.051,c*.155+.003,.0035],[s*.122,-.027-len*.58,c*.15-.009,.0003]],10,4)
  }
  if(widow||type===0)for(let j=0;j<16;j++){
   const shift=j*.0017,s=j<11?1:-1,low=sin(j*9.47)
   sweep(mane,hair,[[.016*s,.151,.104,.0014],[(.024+shift)*s,.112,.135,.0024],
    [(.032+shift)*s,.081,.147,.0019],[(.045+shift)*s,.052+.01*low,.143,.001],
    [(.056+shift)*s,.02+.035*low,.122,.00005]],9,4)
  }
  compact(mane)
  locks=mane.children[0]
  // Only the loose ends move. Keep the hairline attached to the skull.
  morph(locks,(x,y,z)=>{
   const tip=smooth(-y,-.006,widow?.36:.188)
   return [x+Math.sign(x)*.024*tip,y+.035*tip,z-.094*tip]
  })
 }
 compact(details)
 return {mask,eyesFX,locks}
}
function hood(head,tile){
 const veil=group(head)
 // The top section wraps over the skull, then breaks into vertical folds
 // that fall beside the cheeks. An open front keeps the jaw unobstructed.
 patch(veil,fabric,44,19,3,(u,v)=>{
  const a=(u-.5)*PI*1.54,front=-cos(a),r=.86+.15*sin(PI*v)
  const fold=.013*sin(23*a+v*4)*v
  const x=sin(a)*(.163*r+.073*v*v+fold)
  return [x,.119-.456*v+.041*front-.04*abs(sin(a))*v,front*(.192+.099*v+fold)-.021+.075*v,u,v]
 })
 patch(veil,fabric,40,22,3,(u,v)=>{
  const a=(u-.5)*PI*1.08,back=.159-.354*v,r=.93+.07*sin(v*PI)
  return [sin(a)*.162*r,.071+(.155+.009*sin(a*13+v))*cos(a)-.098*v*v-.031*abs(a)*v,
    back-.029*abs(a)**1.6*(1-v),u,v]
 })
 for(let s of [-1,1]){
  sweep(veil,tile===2?gold:hide,[[0,.221,.16,.004],[s*.089,.195,.151,.005],
   [s*.146,.083,.062,.005],[s*.137,-.064,.143,.007],[s*.172,-.32,.26,.001]],15,6)
 }
 compact(veil)
}
function regalia(head){
 const crown=group(head,0,.011,0);crown.scale.set(.79,.76,.79)
 for(let y of [.113,.15])mesh(crown,new T.TorusGeometry(.165,.008,7,48),gold,0,y,-.012).rotation.x=PI/2
 for(let j=0;j<15;j++){
  const a=j*tau/15,h=.099+.056*cos(a*5)+.072*max(0,cos(a))**7
  const pt=(r,y,da,w)=>[r*sin(a+da),y,r*cos(a+da)-.012,w]
  for(let s of [-1,1])sweep(crown,gold,[pt(.163,.103,s*.195,.007),pt(.176,.17,s*.112,.01),
    pt(.173,.16+h*.36,s*.032,.008),pt(.214,.153+h,0,.0002)],9,6)
  oval(crown,gold,...pt(.168,.135,0).slice(0,3),.019,.024,.019)
  oval(crown,garnet,...pt(.178,.135,0).slice(0,3),.012,.018,.012)
 }
 loft(crown,iron,0,[[.16,.165,.169,-.012],[.108,.162,.164,-.012]],.002,36)
 compact(crown)
}

function talons(wrist,s,tile){
 const hand=group(wrist),nails=group(wrist)
 loft(hand,skin,tile,[[.046,.035,.034],[0,.039,.026],[-.047,.054,.025],[-.087,.05,.022],[-.1,.025,.012]],.001,14)
 // Map the palm to a patch of cheek, keeping lips and eyes off the fingers.
 for(const child of hand.children){
  const uv=child.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(tile%2)*.5+.022+.093*(uv.getX(i)% .5),1-Math.floor(tile/2)*.5-.164-.28*(uv.getY(i)% .5))
 }
 for(let j=0;j<5;j++){
  const x=s*(j-1.56)*.025,thumb=j===4,l=[.115,.144,.159,.141,.087][j]
  const base=thumb?.022:.074,tip=x*(thumb?2.02:1.61)
  const points=[[thumb?s*.027:x,-base,-.004,.014],[x*1.31,-base-l*.37,.001,.013],
   [tip,-base-l*.64,.012,.011],[tip*1.02,-base-l*.93,.044,.009],[tip,-base-l,.054,.006]]
  sweep(hand,skin,points,10,8,tile,.022+j*.008)
  sweep(nails,horn,[[tip*1.02,-base-l*.88,.034,.009],[tip,-base-l,.052,.008],[tip*.9,-base-l*1.085,.084,.004],[tip*.86,-base-l*1.036,.102,.0001]],7,7)
 }
 compact(hand);compact(nails)
 const flex=[...hand.children,...nails.children]
 for(const o of flex)morph(o,(x,y,z)=>{
  const curl=smooth(-y,.06,.244)*1.16,d=y+.072
  return [x*(1-.31*curl),-.072+d*cos(curl)+z*sin(curl),z*cos(curl)-d*sin(curl)]
 })
 return flex
}
function mantle(torso,style){
 const cloth=group(torso,0,.536,-.063)
 const mantle=patch(cloth,fabric,46,16,style===2?0:3,(u,v)=>{
  const a=(u-.5)*(3.98-.84*v),r=.211+.157*v+.039*sin(37*u+v*4)+.016*cos(79*u-v*4)
  const tear=.094*sin(u*111)+.083*cos(191*u)+.063*sin(87*u)
  return [sin(a)*r*(1+.19*v),-.038-v*(style===2?1.28:1.08)+tear*v**6,-cos(a)*r*.69-.095*v*v+.049,u,v]
 })
 morph(mantle,(x,y,z)=>[x-y*.115,y+.12*y*y,z-.34*y*y+.049*sin(x*27+y*4)*y])
 morph(mantle,(x,y,z)=>[x+y*.165,y+.115*y*y,z-.31*y*y-.068*cos(x*23+y*3)*y])
 return {cloth,mantle}
}
// A single shared program per material type, with a separate burn front
// for each actor. Dissolve in world space across all the moving joints.
function ashEffect(root){
 const materials=new Map(),front={value:-100}
 root.traverse(o=>{
  if(!o.isMesh||o.material.isMeshBasicMaterial)return
  const base=o.material
  if(!materials.has(base)){
   const m=base.clone(),key=base.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-ash'
   m.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.uniforms.ashLine=front
    const varying='varying vec3 emberPos;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n emberPos=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=varying+'uniform float ashLine;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(ashLine>-100.){
      vec3 p=emberPos*36.;
      float breakUp=sin(p.x+cos(p.y*1.7))*cos(p.z*1.1)+.5*sin(dot(p,vec3(3.7,2.1,-1.7)));
      float d=emberPos.y+.091*breakUp-ashLine;
      if(d<0.)discard;
      outgoingLight*=.09+.91*smoothstep(.04,.29,d);
      outgoingLight+=vec3(3.9,.53,.056)*(1.-smoothstep(0.,.068,d));
     }
     #include <opaque_fragment>`)
   }
   materials.set(base,m)
  }
  o.material=materials.get(base)
 })
 return front
}
export function vampire(scene,id,lord=0){
 const type=id===7?[3,2,1][lord]:[0,1,2,3,2,1,0][id],feral=type===1,widow=type===2,elder=type===3
 const tile=elder?2:feral?1:0
 const g=group(scene),torso=group(g,0,.88,0),rig=group(torso),legs=[],arms=[],zones=[]
 const zone=(bone,x,y,z,r,part='body')=>zones.push({bone,center:new V(x,y,z),r,part})
 const shadow=pool(g,0,0,1.8,1.58,0,.91)
 // The sockets sit level with the clavicles. Size the bones and their
 // collision zones together so the feet still meet the floor.
 const shoulders=feral?.243:widow?.184:.211
 const thigh=feral?.47:.48,shin=feral?.455:.466
 const head=group(torso,0,.752,.052)
 head.scale.set(.89,.87,.91)
 const face=portrait(head,type)
 if(id===0||id===3||id===4)hood(head,tile)
 if(id===7){
  regalia(head)
  if(lord){
   const crest=group(torso,0,.64,-.115),rune=new T.MeshBasicMaterial({color:lord===1?0xcd68ff:0x75eaff})
   if(lord===1){
    for(const r of [.336,.36])mesh(crest,new T.TorusGeometry(r,.009,5,42),rune,0,.14,-.04)
    for(let i=0;i<17;i++){
     const a=i*PI/16-PI/2
     line(crest,gold,[.32*sin(a),.14+.32*cos(a),-.04],[.46*sin(a),.14+.46*cos(a),-.04],.009)
    }
   }else for(const s of [-1,1]){
    oval(crest,iron,s*.265,-.09,.1,.182,.136,.182)
    for(let i=0;i<4;i++){
     const x=.14+.07*i
     sweep(crest,steel,[[s*x,-.12,.1,.054],[s*(x+.062),.055,.09,.031],[s*(x+.112),.27-i*.044,.07,.001]],10,7)
     oval(crest,rune,s*x,-.092,.257,.015,.042,.019)
    }
   }
   compact(crest)
  }
 }
 const train=mantle(torso,tile)
 if(elder){
  // Weighted, embroidered ends of a liturgical stole frame the legs.
  for(const s of [-1,1]){
   const stole=patch(train.cloth,fabric,9,21,2,(u,v)=>{
    const f=.09+.23*v+.13*u
    return [s*f,.05-v*1.329+.041*cos(u*8)*v**5,.234-.231*v+.046*sin(v*6)+.012*cos(u*11),.2*u+.36,v]
   })
   morph(stole,(x,y,z)=>[x+.135*y,y+y*y*.14,z-.31*y*y])
   morph(stole,(x,y,z)=>[x-.135*y,y+y*y*.14,z-.28*y*y])
  }
 }
 if(feral)train.cloth.scale.set(.72,.58,.66)
 const middle=widow?.12:feral?.164:.148
 loft(rig,fabric,tile,[[.615,.083,.08,.008],[.58,.137,.108],[.567,shoulders-.015,.116],
  [.542,shoulders+.018,.129],[.51,shoulders+.021,.146],[.453,shoulders-.001,.166,.01],
  [.397,shoulders-.006,.178,.014],[.32,shoulders-.019,.158,.009],
  [.24,middle+.015,.14],[.13,middle,.135],[.07,middle+.012,.14],[-.027,middle+.038,.15],[-.107,middle+.023,.147]],.004,44)
 // Flared panels of the coat are cut away in front of the knees.
 patch(rig,fabric,32,9,elder?0:3,(u,v)=>{
  const a=(u-.5)*(tau-.38-1.02*v),r=middle+.026+v*.117+sin(a*12+v)*.017
  return [r*sin(a),.051-v*(feral?.3:.512)-.091*v**5*cos(a*19),-r*cos(a)*.85-.123*v,u,v]
 })
 const collar=loft(rig,skin,type,[[.786,.062,.065,.059],[.679,.062,.075,.037],[.604,.078,.076,.014],[.551,.129,.096,.006]],.001)
 const uv=collar.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,(type%2)*.5+.022+.131*(uv.getX(i)% .5),1-Math.floor(type/2)*.5-.211-.22*(uv.getY(i)% .5))
 loft(rig,hide,0,[[.095,middle+.015,.148],[.084,middle+.041,.166],[.053,middle+.047,.174],[-.009,middle+.056,.191],[-.027,middle+.038,.151]],.001)
 for(let i=0;i<11;i++){
  const a=(i-5)*.245
  oval(rig,elder?gold:steel,sin(a)*(middle+.047),.04,.178*cos(a),.006,.006,.006)
 }
 const buckle=mesh(rig,new T.TorusGeometry(.043,.006,7,20),elder?gold:steel,0,.038,.182)
 buckle.scale.x=1.24
 oval(rig,iron,0,.038,.181,.042,.037,.012)
 for(let s of [-1,1]){
  if(!feral){
   // Heavy folded lapels and a ragged separate shoulder mantle.
   patch(rig,fabric,9,19,3,(u,v)=>{
    const r=.082+.05*sin(PI*v)+.069*v+u*(shoulders-.043-.109*v)
    return [s*r,.616-.433*v-.064*u,.055+.143*sin(v*2.65)-.077*u+.009*sin(u*18+v),u,v]
   })
   sweep(rig,elder?gold:steel,[[s*.168,.546,.11,.004],[s*.137,.454,.16,.004],[0,.352,.198,.004]],12,6)
   for(let j=0;j<4;j++){
    const t=j/4
    oval(rig,elder?gold:iron,s*(.169-.087*t),.521-.12*t,.137+.043*t,.01,.012,.008)
   }
  }
  const a=group(g,.1*s,0,0),k=group(a,0,-thigh,0),foot=group(k,0,-shin,0)
  loft(a,fabric,3,[[.036,.088,.092],[-.062,.113,.132],[-.153,.109,.114],[-.29,.091,.091],[-.38,.081,.092],[-.448,.07,.073]],.004)
  loft(k,hide,0,[[.063,.069,.077],[.008,.086,.091],[-.063,.073,.079],[-.149,.082,.093,-.021],[-.23,.071,.079,-.025],[-.328,.054,.061],[-.41,.066,.071],[-.452,.063,.068]])
  for(const y of [-.112,-.31])loft(k,iron,0,[[y,.085+y*.06,.089+y*.06,-.015],[y-.029,.086+y*.06,.096+y*.06,-.012]])
  oval(foot,horn,0,-.024,.058,.079,.067,.157)
  oval(foot,horn,0,-.073,.062,.078,.026,.159)
  const b=group(torso,s*shoulders,.486,0),el=group(b,0,-.349,.001),wrist=group(el,0,-.322,.008)
  loft(b,fabric,feral?1:3,[[.075,.047,.054],[.062,.071,.076],[.028,.086,.087],[-.033,.088,.096],[-.096,.079,.089],[-.177,.073,.079,.008],[-.264,.061,.069],[-.32,.056,.061],[-.37,.052,.055]],.006)
  loft(el,fabric,3,[[.049,.05,.051],[.003,.06,.062],[-.073,.067,.071],[-.127,.062,.067],[-.218,.048,.057],[-.292,.039,.042],[-.339,.039,.041]],.003)
  for(let j=0;j<3;j++){
   const y=-.14-j*.056,r=.071-j*.009
   loft(el,j===2&&elder?gold:hide,0,[[y+.009,r-.013,r-.014],[y,r,r+.004],[y-.024,r+.002,r+.004],[y-.044,r-.002,r],[y-.053,r-.016,r-.019]],.002,14)
   for(const a of [-1.42,0,1.42])oval(el,elder?gold:steel,(r+.004)*sin(a),y-.023,(r+.004)*cos(a),.006,.006,.007)
  }
  const flex=talons(wrist,s,type)
  for(const [p,child] of [[b,el],[el,wrist],[a,k],[k,foot]]){p.remove(child);compact(p);p.add(child)}
  for(const trouser of a.children)if(trouser.isMesh)trouser.geometry.scale(.9,thigh/.428,.9)
  for(const boot of k.children)if(boot.isMesh)boot.geometry.scale(.91,shin/.417,.91)
  arms.push({b,el,wrist,flex,s});legs.push({a,k,foot,s,thigh,shin})
  zone(a,0,-thigh*.5,0,.135,'limb');zone(k,0,-shin*.5,-.02,.116,'limb')
  zone(b,0,-.166,0,.14,'limb');zone(el,0,-.165,0,.114,'limb')
 }
 compact(rig)
 zone(head,0,.018,.005,.14,'head')
 zone(torso,0,.41,.018,.227);zone(torso,0,.146,0,.197)
 zone(torso,0,-.062,0,.176)
 const burn=glow(torso,0,.24,.14,0xff7e0a,2,2.8,.97);burn.visible=false
 g.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
 const model={g,burn,zones,torso,head,shadow,arms,legs,face,train,ash:ashEffect(g)}
 return {...model,...performanceRig(model,id,type)}
}
