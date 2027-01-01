import {scorch} from './scorch.js'
import {scatterSkin} from './skin-light.js'
import {portraitShader} from './portrait.js'
import * as T from './three.js'
import {V,PI,group,mesh,oval,line,glow,pool,std,tex,compact} from './scene.js'
import {handheld} from './touch.js'
import {performanceRig} from './motion.js'

const {sin,cos,abs,pow,sqrt,max,min}=Math, smooth=T.MathUtils.smoothstep,fit=T.MathUtils.clamp
const gold=std(0xae8549,.68,.35),iron=std(0x373333,.52,.41),tooth=std(0xe0ceaa,.015,.26)
const garnet=std(0x630810,.4,.19),horn=std(0x1f1315,.11,.46),hair=std(0x251c1a,.025,.73)
const hide=std(0x463336,.09,.72),steel=std(0x958884,.6,.37)
const skin=std(0xfff3ee,.01,.57),fabric=std(0xffffff,.09,.82)
// Module-level skins outlive every hunt: teardown skips flagged materials.
for(const m of [gold,iron,tooth,garnet,horn,hair,hide,steel,skin,fabric])m.userData.shared=1
skin.map=skin.bumpMap=tex('coven.webp');skin.bumpScale=.0025
fabric.map=fabric.bumpMap=tex('regalia.webp');fabric.bumpScale=.0028
hide.normalMap=horn.normalMap=tex('leather-n.webp',false);hide.normalScale.set(.45,.45)
hide.map=horn.map=tex('vestment.webp');hide.color.setHex(0x816656)
hair.normalMap=tex('weave-n.webp',false);hair.normalScale.set(.21,.21)
hair.onBeforeCompile=shader=>{
 const varying='varying vec2 lockUV;\n'
 shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lockUV=uv;')
 shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  // The scalp occupies the right UV tile. Thin out its front edge
  // along the grain, keeping the same depth and shadow pass as the locks.
  float g=lockUV.x+.0017*sin(35.*lockUV.y+lockUV.x*61.);
  if(lockUV.x>.5){
   float root=.523+.007*sin(g*332.)+.01*sin(g*954.)+.016*sin(g*2411.);
   if(lockUV.y<root)discard;
   g*=3.;
  }
  float clarity=1.-smoothstep(.001,.005,fwidth(g));
  float strand=sin(1113.*g)*.4+sin(1537.*g)*.23+sin(309.*g)*.36;
  strand*=clarity;
  diffuseColor.rgb*=.89+.88*strand;
  diffuseColor.rgb+=vec3(.018,.012,.009)*smoothstep(.42,.97,strand);`)
}
// Teeth darken where they meet the gums. Both arches use the
// same material and a root-to-tip coordinate for every tooth.
tooth.onBeforeCompile=shader=>{
 const varying='varying float enamel;\n'
 shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n enamel=uv.y;')
 shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  diffuseColor.rgb*=mix(vec3(.27,.044,.018),vec3(.94,.89,.81),smoothstep(.03,.68,enamel));`)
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
skin.onBeforeCompile=shader=>scatterSkin(shader,'.68')
// Blend a second, independent skin projection around the temples. A
// frontal UV has no useful texel density over the skull's crown or back.
function faceShader(shader,sight,tint,landmarks){
 const data='varying vec3 skinUV, tissue;\n'
 shader.vertexShader=data+'attribute vec3 temple, facial;\n'+shader.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n skinUV=temple;tissue=facial;')
 shader.fragmentShader=data+shader.fragmentShader.replace('#include <map_fragment>',
  `diffuseColor *= mix(texture2D(map,vMapUv),texture2D(map,skinUV.xy),skinUV.z);
   // Ambient contact at the upper lid and the rim of the socket. Leave
   // the cornea reflective under the recessed brow.
   diffuseColor.rgb*=1.-.52*tissue.y;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.19,tissue.z);`)
 portraitShader(shader,sight,tint,landmarks)
 scatterSkin(shader,'tissue.x')
}
function portrait(head,type,shade){
 const [eyes,spacing,gum,fang,gap,nose]=faces[type],feral=type===1,widow=type===2
 const width=widow?.094:feral?.109:.101,span=width*1.64
 const gauss=(a,b)=>Math.exp(-a*a-b*b)
 const yAt=v=>.087-.229*v
 const sight=new T.Vector4(0,0,1,.72)
 const tint=new T.Color(shade?0xd9baff:[0xffc56a,0xff5a0c,0x98dcff,0xff2411][type])
 const travel=feral?.051:.039
 const bottom=gap+.024,mid=(gum+bottom)/2,half=(bottom-gum)/2
 const landmarks=new T.Vector4(span*spacing,yAt(eyes),yAt(mid),half*.229)
 const faceSkin=skin.clone()
 faceSkin.bumpScale=.00047
 faceSkin.onBeforeCompile=shader=>faceShader(shader,sight,tint,landmarks)
 function depth(x,v){
  const u=abs(x)/span
  return .112*sqrt(max(0,1-(x/width)**2))-.015*(v-.31)**2
    +.016*gauss((u-.23)/.21,(v-eyes+.081+.038*(u-.21))/.073)
    +.009*gauss((u-spacing)/.092,(v-eyes+.12*(u-spacing))/.04)
    -.012*gauss((u-spacing)/.129,(v-eyes)/.065)
    +.017*gauss((u-.351)/.157,(v-.366)/.104)
    -.015*gauss((u-.338)/.127,(v-.59)/.139)
    +.018*gauss(u/.079,(v-.302)/.205)
    +.027*gauss(u/.092,(v-nose)/.076)
    +.013*gauss((u-.094)/.054,(v-nose-.015)/.05)
    -.006*gauss((u-.077)/.03,(v-nose-.045)/.022)
    -.006*gauss((u-.132-.36*(v-nose))/.031,(v-nose-.092)/.109)
    +.014*gauss(u/.227,(v-gum+.031)/.075)
    -.022*gauss((u/.183)**2,(v-mid)/half)
    +.013*gauss(u/.21,(v-.927)/.108)
 }
 const temple=[],facial=[]
 const mask=patch(head,faceSkin,handheld?72:108,handheld?52:80,type,(u,t)=>{
  // Spend more of the mesh on the front and the mouth than the cranium.
  u-=.076*sin((u-.5)*tau)
  t-=.047*sin((t-.32-.68*mid)*tau)*sin(t*PI)
  const a=(u-.5)*tau,v=(t-.32)/.68
  const shape=pow(max(0,1-(2*t-1)**2),.42)
  const x=width*sin(a)*shape*(1-.13*smooth(v,.42,.97))
  const front=smooth(cos(a),-.05,.53)
  const skull=.133*shape*cos(a)-.026
  const round=smooth(v,-.46,-.055)*(1-smooth(v,.89,1)*.32)
  const z=T.MathUtils.lerp(skull,depth(x,v),front*round)
  const seam=max(1-smooth(v,-.28,-.02),1-smooth(cos(a),.35,.73))
  const u2=.032+.157*(.5+.487*sin(7*a+1.3*cos(t*16)))
  const v2=.316+.316*(.5+.478*cos(t*17+1.52*sin(a*2)))
  const side=abs(x)/span,dx=(side-spacing)/.111,dy=(v-eyes)/.054
  const cornea=gauss(dx,dy)*front
  const socket=gauss(dx*.69,(dy+.61)*.71)*front
  const cheek=gauss((side-.32)/.18,(v-.43)/.19)
  const lip=gauss(side/.2,(v-gum)/.084)
  const tip=gauss(side/.092,(v-nose)/.11)
  const thin=.24+front*(.55*cheek+.68*lip+.74*tip)
  facial.push(min(1,thin)*(1-cornea),max(0,socket-.57*cornea),min(1,cornea*1.54))
  temple.push((type%2+u2)/2,1-(Math.floor(type/2)+v2)/2,seam)
  const su=.5+Math.sign(x)*min(.492,abs(x)/span*(1.035-.29*smooth(abs(x)/span,.35,.69)))
  return [x,yAt(v),z,cos(a)>0?su:.05+.051*(1+sin(a)),v<0?.018-v*.49:(v-.018)/.964]
 })
 mask.geometry.setAttribute('facial',new T.Float32BufferAttribute(facial,3))
 mask.geometry.setAttribute('temple',new T.Float32BufferAttribute(temple,3))
 // Only the mandible descends. Keep the upper lip and teeth in place.
 morph(mask,(x,y,z)=>{
  const v=(.087-y)/.229
  const f=smooth(v,mid-.042,mid+.042)*smooth(z,-.065,.061)
  return [x,y-f*travel,z-f*.014]
 })
 // A snarl lifts the lip over the fixed canines and gathers the inner brow.
 morph(mask,(x,y,z)=>{
  const v=(.087-y)/.229,u=abs(x)/span,a=smooth(z,.025,.084)
  const lip=gauss((u-fang)/.111,(v-gum+.038)/.077)*a
  const brow=gauss((u-.142)/.136,(v-eyes+.085)/.082)*a
  const flare=gauss((u-.092)/.041,(v-nose)/.05)*a
  return [x+.0029*Math.sign(x)*flare,y+.009*lip-.007*brow,z+.004*(brow+lip)]
 })
 const details=group(head),lower=group(head),eyesFX=[]
 // The lower arch travels with the lip, leaving the upper canines fixed.
 // Lateral teeth recede along the dental arch instead of lining up flat.
 function enamel({geometry}){
  const {uv}=geometry.attributes,{heightSegments:steps,widthSegments}=geometry.parameters
  const row=widthSegments+1
  for(let i=0;i<uv.count;i++)uv.setY(i,Math.floor(i/row)/steps)
 }
 function expression(jaw,snarl){
  mask.morphTargetInfluences[0]=jaw
  mask.morphTargetInfluences[1]=snarl
  lower.position.set(0,-travel*jaw,-.014*jaw)
 }
 let locks=null
 for(const s of [-1,1]){
  const x=s*span*spacing,y=yAt(eyes),z=depth(x,eyes)
  eyesFX.push(glow(head,x,y,z+.009,tint,.044,.024,.16))
  const c=s*span*fang,b=yAt(gum),f=depth(c,gum)+.004
  enamel(sweep(details,tooth,[[c,b+.008,f-.008,.002],[c,b-.001,f+.001,.005],
   [c-s*.001,b-.014,f+.004,.0039],[c-s*.003,b-(feral?.039:.032),f-.002,.00023]],12,10))
  for(const upper of [true,false]){
   const v=upper?gum:bottom,dir=upper?-1:1
   const pitch=(abs(c)-.005)/2
   for(let i=0;i<(upper?3:2);i++){
    const x=s*(i===2?abs(c)+.007:pitch*(i+.5))
    const r=i===2?.0036:pitch*.55
    const y=yAt(v),z=depth(x,v)+.0005
    const height=(upper?.012:.009)*(feral?1.31:1)*(i===1?.86:1)
    enamel(patch(upper?details:lower,tooth,8,5,0,(u,t)=>{
     const angle=u*tau,w=.84+.16*sin(PI*t)-.74*t**8
     return [x+r*w*cos(angle),y+dir*(height*t-.003),z+.004*w*sin(angle)-.002*t]
    }))
   }
   if(!upper){
    const x=c*.87,y=yAt(bottom),z=depth(x,bottom)+.001
    enamel(sweep(lower,tooth,[[x,y-.004,z-.006,.002],[x,y+.003,z,.004],
     [x+s*.002,y+(feral?.022:.013),z-.001,.0003]],7,7))
   }
  }
  // Helix and inner ear share the same tilted, cupped cross section.
  const ear=(angle,r)=>{
   const high=sin(angle),wide=cos(angle),point=feral?.019:0
   return [s*(width-.006+r*(.014+.013*wide+.008*high+point*max(0,high)**3)),
    .007+r*high*(.038+point),-.011+.021*wide*r-.009*high+.006*sin(r*PI*2)]
  }
  patch(details,skin,20,7,type,(u,v)=>[...ear(u*tau,v),.092+.07*cos(u*tau)*v,.48+.12*sin(u*tau)*v])
  const rim=[]
  for(let j=0;j<=12;j++)rim.push([...ear((j/12-.21)*tau,.95),.0046-.002*j/12])
  sweep(details,skin,rim,18,6,type)
 }
 if(!feral){
  const mane=group(head),count=handheld?35:54
  // Grow the crown from a receding hairline. Overlapping tapered
  // ribbons follow the skull before falling free of the neck.
  const scalp=(a,v,r=0)=>{
   const arc=v*(1.96-1.00*cos(a)+.17*gauss(a/.24,0)+.015*sin(13*a))
   return [(.106+r)*sin(a)*sin(arc),.011+(.189+r)*cos(arc),
    -.02+(.16+r)*cos(a)*sin(arc)]
  }
  patch(mane,hair,96,18,1,(u,v)=>scalp(tau*(u-.5),v,.002*sin(29*tau*u+v)+.007*sin(PI*v)**2))
  function lock(points,w,angle,seed){
   const spline=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
   const path=spline.getPoints(13)
   patch(mane,hair,4,13,0,(u,v)=>{
    const p=path[Math.round(v*13)],a=angle+.34*sin(4*v+seed)
    const f=pow(1-v,.64)*(.63+.58*sin(v*PI))
    const lateral=(2*u-1)*w*f,depth=.005*sin(u*PI)*f+.002*sin(13*v+seed)
    return [p.x+lateral*cos(a)+depth*sin(a),p.y+.004*f*sin(u*PI),
     p.z-lateral*sin(a)+depth*cos(a),.15*u+.22*(seed%3),v]
   })
  }
  for(let j=0;j<count;j++){
   const a=.83+(tau-1.66)*(j+.5)/count,k=sin(a),c=cos(a),d=sin(j*7.71)
   const len=(widow?.39:type===3?.146:.21)*(.79+.21*d)
   lock([scalp(a,.19,.001),scalp(a,.55,.006),scalp(a,.83,.009),
    [k*.109,.022,.145*c-.013],[k*(.103+.008*d),-.065,.156*c-.025],
    [k*(.122+.018*d),-len,.129*c-.071+.027*sin(j*4)]],.021+.007*d,a,j)
  }
  for(const s of [-1,1])for(let j=0;j<18;j++){
   const v=j/18,d=sin(5.42*j),h=widow?.046:0
   lock([[s*(.006+.021*v),.125+.052*v,.089-.096*v],
    [s*.055,.139+.041*v,.098-.067*v],[s*.094,.103+.027*v,.063-.078*v],
    [s*.108,.046,.031-.098*v],[s*(.11+.007*d),-.038-.056*v,.016-.133*v],
    [s*(.104+.009*d),-.1-.108*v-h,-.027-.093*v]],.013+.004*d,s*1.22,j)
  }
  // Sweep away from the peak at the centre of the forehead.
  for(const s of [-1,1])for(let j=0;j<9;j++){
   const u=j/9,d=sin(3.71*j+s)
   lock([[s*.005,.173,.054],[s*(.01+.038*u),.138+.017*u,.104],
    [s*(.024+.034*u),.104+.013*d,.124-.014*u],[s*(.051+.021*u),.09+.007*d,.11-.013*u],
    [s*(.083+.006*d),.049-.03*u,.082]],.005+.002*d,s*.49,j)
  }
  // Fine, asymmetric flyaways break up the hairline without masking the eyes.
  for(let j=0;j<(widow?16:8);j++){
   const s=j%3?1:-1,d=sin(j*4.76),u=j/16
   lock([[s*.018,.159,.071],[s*(.047+.014*u),.113+.016*d,.114],
    [s*(.076+.008*d),.065,.101],[s*(.083+.009*d),.02-.04*u,.089],
    [s*(.097+.015*d),-.047-.13*u,.064-.021*d]],.0026+.0014*d,s*.68,j)
  }
  compact(mane)
  locks=mane.children[0]
  // Shift the widow’s part over the left temple. The elder wears a
  // higher, swept-back hairline that reveals the seal beneath the hood.
  if(widow||type===3){
   const p=locks.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const crown=smooth(z,.032,.098)*smooth(y,.047,.112)*(1-smooth(y,.133,.187))*gauss(x/.074,0)
    if(widow){
     p.setXYZ(i,x-.032*crown,y+crown*(.009-.01*sin(x*41)),z+crown*(.006+.024*sin(14*x)))
    }else p.setXYZ(i,x*(1+.21*crown),y+.031*crown,z-.016*crown)
   }
   locks.geometry.computeVertexNormals()
  }
  // Only the loose ends move. Keep the hairline attached to the skull.
  morph(locks,(x,y,z)=>{
   const tip=smooth(-y,-.006,widow?.36:.188)
   return [x+Math.sign(x)*.024*tip,y+.035*tip,z-.094*tip]
  })
 }
 compact(details);compact(lower)
 return {mask,eyesFX,locks,sight,lower,expression}
}
function hood(head,tile){
 const veil=group(head)
 // A single cowl follows the brow, then widens onto the clavicles.
 const edge=(a,v)=>{
  const side=sin(a),top=cos(a),drape=smooth(abs(a),1.18,2.38)
  const r=.135+.008*sin(11*a+3*v)+.004*sin(23*a-v*4)+.081*drape*drape
  return [side*r*(1+.29*drape+.12*v),.013+.198*top-.115*drape-.12*v*v-.017*v,
   .124-.309*v+.04*drape+.013*cos(5*a+v*6)-.017*abs(side)]
 }
 patch(veil,fabric,54,17,3,(u,v)=>edge((u-.5)*4.76,v))
 for(let s of [-1,1]){
  patch(veil,fabric,20,12,3,(u,v)=>{
   const [x,y,z]=edge(s*(1.19+1.19*u),.32)
   return [x*(1-.83*v),y-.167*v-.021*sin(PI*v),z-.134*v+.009*cos(29*u)]
  })
  const rim=[]
  for(let j=0;j<=21;j++)rim.push([...edge(s*j*2.38/21,0),.0045])
  sweep(veil,tile===2?gold:hide,rim,32,6)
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

// These masks move with the skull. Back pieces and shoulder armor move
// with the rib cage, so the face can still turn independently during a bite.
function vestments(head,rig,leech){
 const mask=group(head),ember=std(leech?0x559127:0x873407,.38,.34)
 ember.emissive.setHex(leech?0x8aff3f:0xff5004)
 const trim=leech?gold:steel
 if(leech){
  hood(head,0)
  // Beaked reliquary with a gold wire seam, rows of vents and two
  // recessed glass lenses under a heavy waxed cowl.
  const snout=(u,v)=>{
   const a=(u-.5)*tau,d=1-v
   return [.082*sin(a)*d**.75,.022-.038*v-.133*v**3+.064*cos(a)*d,.072+.217*v-.023*v*v]
  }
  patch(mask,hide,26,16,0,snout)
  const seam=[]
  for(let j=0;j<=10;j++)seam.push([...snout(.5,j/10),.0032])
  sweep(mask,gold,seam,14)
  for(const s of [-1,1]){
   const lens=group(mask,s*.046,.051,.108)
   lens.rotation.y=s*.33
   oval(lens,horn,0,0,0,.043,.038,.017)
   mesh(lens,new T.TorusGeometry(.036,.005,7,22),gold,0,0,.009)
   oval(lens,ember,0,0,.013,.017,.018,.008)
   oval(lens,horn,0,0,.019,.004,.017,.004)
   for(let i=0;i<6;i++){
    const p=snout(.5+s*.218,.28+.082*i)
    oval(mask,iron,...p,.004,.006,.006)
   }
   // Each side of the yoke carries an illuminated ampoule. The curved
   // feed pipes double back into a breastplate shaped like a rib cage.
   for(let i=0;i<3;i++){
    const x=s*(.183+i*.071),y=.74-i*.086,z=-.142
    const vessel=group(rig,x,y,z)
    vessel.rotation.z=-s*(.16+.32*i)
    oval(vessel,ember,0,0,0,.034,.139,.034)
    for(const t of [-1,1]){
     line(vessel,iron,[t*.023,.109,.022],[t*.023,-.109,.022],.005)
     oval(vessel,iron,0,t*.112,0,.036,.053,.036)
     mesh(vessel,new T.TorusGeometry(.032,.006,5,14),gold,0,t*.081,0).rotation.x=PI/2
    }
    sweep(rig,horn,[[x,y-.09,z,.038],[s*(.24+.072*i),.45,-.14,.034],
     [s*(.33+.068*i),.71,-.22,.024],[s*(.27+.087*i),1.04-.05*i,-.24,.014],
     [s*(.224+.074*i),.91-.035*i,-.155,.001]],16,6)
    const v=.5-.077*i
    sweep(rig,gold,[[s*.014,v-.058,.214,.01],[s*.151,v,.176,.014],
      [s*.203,v+.025,.043,.013],[x,y-.08,z,.018]],15,6)
   }
  }
  oval(rig,iron,0,.41,.211,.051,.087,.029)
  oval(rig,ember,0,.41,.226,.032,.064,.023)
 }else{
  // A blackened riveted execution helm with a recessed slit visor,
  // split face plates and swept crescent horns.
  loft(mask,iron,0,[[.214,.007,.008,-.019],[.18,.09,.112,-.023],[.111,.132,.158,-.02],[.075,.139,.161,-.015]],.001,32)
  loft(mask,steel,0,[[.096,.139,.164,-.012],[.078,.14,.163,-.011]],.0007,26)
  loft(mask,horn,0,[[.079,.135,.156,-.01],[-.005,.136,.158,-.009],[-.122,.1,.108,.01]],.001,26)
  for(const s of [-1,1]){
   // Riveted seams catch glancing firelight across the scalloped visor.
   sweep(mask,steel,[[s*.015,.092,.159,.005],[s*.069,.092,.141,.006],[s*.124,.094,.067,.004]],9,6)
   for(let i=0;i<3;i++){
    const x=.028+.015*i,z=.159-.002*i*i
    sweep(mask,horn,[[s*x,-.021,z,.003],[s*x*.92,-.048,z-.001,.004],[s*x*.84,-.086,z-.002,.002]],8,5)
   }
   patch(mask,iron,13,9,0,(u,v)=>{
    const a=1.81*u+.06
    return [s*sin(a)*(.14-.049*v),.006+.034*u-.155*v+.065*u*v,cos(a)*(.158-.015*v)+.016*v]
   })
   sweep(mask,ember,[[s*.013,.037,.157,.004],[s*.049,.042,.146,.009],[s*.096,.056,.115,.004]],10,5)
   sweep(mask,trim,[[s*.013,.008,.157,.006],[s*.01,-.072,.159,.006],[s*.004,-.15,.16,.001]],7,5)
   sweep(mask,horn,[[s*.112,.095,0,.055],[s*.229,.143,-.003,.044],[s*.281,.284,-.066,.028],
    [s*.239,.366,-.106,.017],[s*.196,.41,-.065,.001]],14,8)
   for(let i=0;i<6;i++){
    const a=.2+i*.29
    oval(mask,gold,s*sin(a)*.139,.086,cos(a)*.165-.011,.005,.005,.005)
   }
   // Interleaved pauldrons with raised, heat-tinted cutting edges.
   for(let j=0;j<3;j++){
    const x=s*(.218+.049*j),y=.559-.048*j
    const shell=group(rig,x,y,0)
    shell.rotation.z=-s*(.21+.105*j)
    loft(shell,iron,0,[[.112,.02,.024],[.086,.092,.097],[.036,.145,.16],[-.03,.149,.18]],.001,19)
    loft(shell,j?steel:ember,0,[[-.029,.151,.181],[-.044,.151,.183]],0,19)
    sweep(shell,steel,[[.025*s,.049,0,.045],[.085*s,.169,0,.029],[.135*s,.25,0,.001]],9,5)
    for(let i=0;i<5;i++){
     const a=(i-1)*.35
     oval(shell,gold,s*.147*sin(a),-.003,.174*cos(a),.008,.008,.008)
    }
   }
   for(let i=0;i<5;i++){
    const y=.477-.068*i
    sweep(rig,iron,[[s*.198,y+.045,.044,.02],[s*.123,y,.157,.031],[0,y-.066,.194,.028]],11,7)
    sweep(rig,i===0?ember:steel,[[s*.198,y+.044,.068,.005],[s*.123,y,.184,.006],[0,y-.066,.221,.006]],11,5)
   }
  }
 }
 compact(mask)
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
function mantle(torso,style,shade){
 const cloth=group(torso,0,.536,-.063)
 const mantle=patch(cloth,fabric,46,16,style===2?0:3,(u,v)=>{
  const a=(u-.5)*(3.98-.84*v),r=.211+.157*v+.039*sin(37*u+v*4)+.016*cos(79*u-v*4)
  const tear=.094*sin(u*111)+.083*cos(191*u)+.063*sin(87*u)
  return [sin(a)*r*(1+(shade?.47:.19)*v),-.038-v*(shade?1.26:style===2?1.28:1.08)+tear*v**6*(shade?1.6:1),-cos(a)*r*.69-.095*v*v+.049,u,v]
 })
 morph(mantle,(x,y,z)=>[x-y*.115,y+.12*y*y,z-.34*y*y+.049*sin(x*27+y*4)*y])
 morph(mantle,(x,y,z)=>[x+y*.165,y+.115*y*y,z-.31*y*y-.068*cos(x*23+y*3)*y])
 return {cloth,mantle}
}
// A single shared program per material type, with a separate burn front
// for each actor. Dissolve in world space across all the moving joints.
function ashEffect(root,shade){
 // Store entry points in bone space. The three most recent wounds stay
 // attached to the moving body even during a leap or a knockdown.
 const marks=Array.from({length:3},()=>new T.Vector4(0,0,0,0))
 const sites=marks.map(()=>({bone:null,p:new V()})),point=new V()
 let next=0
 const materials=new Map(),char=new T.Vector2(),front={value:-100,char,
  clear(){char.set(0,0);for(const m of marks)m.w=0;next=0},
  wound(bone,p,dir,force){
   const i=next++%sites.length,site=sites[i]
   site.bone=bone;site.p.copy(p).addScaledVector(dir,.048)
   bone.worldToLocal(site.p)
   marks[i].w=.116*force
  },
  track(){
   for(let i=0;i<marks.length;i++)if(marks[i].w){
    const {bone,p}=sites[i]
    point.copy(p);bone.localToWorld(point)
    marks[i].set(point.x,point.y,point.z,marks[i].w)
   }
  }
 }
 root.traverse(o=>{
  if(!o.isMesh||o.material.isMeshBasicMaterial)return
  const base=o.material
  if(!materials.has(base)){
   const m=base.clone(),key=base.customProgramCacheKey()
   if(shade&&base===fabric)m.color.setHex(0x524564)
   if(shade&&base===steel)m.color.setHex(0xb998df)
   m.customProgramCacheKey=()=>key+'-ash-wounds'
   m.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.uniforms.ashLine=front
    shader.uniforms.burnState={value:char}
    shader.uniforms.wounds={value:marks}
    const varying='varying vec3 emberPos,clothPos;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n emberPos=(modelMatrix*vec4(transformed,1.)).xyz;clothPos=position;')
    shader.fragmentShader=varying+scorch+'uniform vec2 burnState;uniform float ashLine;uniform vec4 wounds[3];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(wounds[0].w>0.){
      float wet=-1.;
      for(int i=0;i<3;i++){
       if(wounds[i].w<=0.)continue;
       vec3 d=emberPos-wounds[i].xyz;
       d.y*=d.y<0.?.65:1.;
       wet=max(wet,wounds[i].w-length(d));
      }
      if(wet>-.022){
       vec3 t=clothPos*171.;
       float fray=sin(t.x+cos(t.z))*sin(t.y*.52+t.z)+.52*sin(2.3*t.x+.64*t.y+2.1*t.z);
       float stain=smoothstep(.001,.035,wet+.034*fray);
       vec3 red=vec3(.061,.0007,.002)+outgoingLight*vec3(1.31,.018,.037);
       outgoingLight=mix(outgoingLight,red*(.8+.4*fray),stain);
      }
     }
     outgoingLight=singe(outgoingLight,clothPos,burnState);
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
// The two Ravagers and their reinforcement share the feral face, but
// the lords wearing that mask retain their human skeleton and regalia.
const sinew=std(0xf1d1c1,.02,.74)
sinew.map=fabric.map
sinew.normalMap=tex('hunter-skin-n.webp',false)
sinew.normalScale.setScalar(.64)
sinew.side=T.DoubleSide;sinew.userData.shared=1

// Interpolate rings along each muscle chain. Split the sternum, clavicle
// and deltoid on the surface itself so there are no overlapping shells.
function anatomy(parent,rows,relief){
 const n=handheld?28:44,segments=(rows.length-1)*(handheld?2:3)
 const body=patch(parent,sinew,n,segments,1,(u,v)=>{
  const f=v*(rows.length-1),j=min(rows.length-2,Math.floor(f)),t=f-j
  const section=key=>{
   const a=rows[max(0,j-1)][key]||0,b=rows[j][key]||0,c=rows[j+1][key]||0,d=rows[min(rows.length-1,j+2)][key]||0
   return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))
  }
  const a=tau*(u-.5),y=section(0),x=sin(a),z=cos(a)
  const r=relief(x,y,z)
  return [section(4)+x*(section(1)+r),y,section(3)+z*(section(2)+r),u,v]
 })
 const normal=body.geometry.attributes.normal
 for(let i=0;i<normal.count;i+=n+1){
  const v=new V().fromBufferAttribute(normal,i).add(new V().fromBufferAttribute(normal,i+n)).normalize()
  normal.setXYZ(i,v.x,v.y,v.z);normal.setXYZ(i+n,v.x,v.y,v.z)
 }
}
const bulge=(x,w)=>Math.exp(-((x/w)**2))
function ravagerChest(rig){
 anatomy(rig,[[.756,.067,.076,.089],[.68,.121,.143,.042],[.618,.199,.196,.008],
  [.562,.301,.212,-.012],[.493,.344,.213],[.41,.322,.213,.013],
  [.32,.274,.182],[.21,.207,.149],[.092,.161,.142],[.02,.169,.147]],(x,y,z)=>{
  const r=abs(x),front=max(0,z),back=max(0,-z)
  const pec=.067*bulge(r-.48,.36)*bulge(y-.457+.021*r,.084)-.019*bulge(x,.085)-.015*bulge(y-.362-.04*r,.019)
  const ribs=(.012+.009*cos(89*y+5*r))*bulge(y-.24,.105)
  const blade=.046*bulge(r-.5,.32)*bulge(y-.49,.13)-.015*bulge(x,.12)
  return front*(pec+ribs)+back*blade
 })
 for(const s of [-1,1]){
  // The torn harness follows the outside of each pectoral into the belt.
  const strap=[[.171,.607,.109],[.241,.55,.167],[.267,.47,.183],[.246,.405,.17],[.204,.32,.129],[.165,.231,.108],[.115,.083,.127]]
  patch(rig,hide,6,strap.length-1,0,(u,v)=>{
   const [x,y,z]=strap[Math.round(v*(strap.length-1))],d=u-.5
   return [s*(x+.049*d),y,z-.046*d+.005*sin(PI*u)]
  })
  for(const [x,y,z] of strap.slice(1,4))oval(rig,steel,s*x,y,z+.006,.009,.009,.009)
  // A broken ridge of recurved bone frames the neck from behind.
  for(let j=0;j<3;j++){
   const x=.114+.074*j,y=.637-.051*j,k=(1-.21*j)*(s>0?1:.89)
   sweep(rig,horn,[[s*x,y-.072,-.073,.046],[s*x,y,-.131,.041],
    [s*(x+.054*k),y+.106*k,-.192,.022],[s*(x+.088*k),y+.146*k,-.287,.0006]],12,9)
  }
 }
}
function ravagerArm(b,el,s){
 anatomy(b,[[.138,.012,.016],[.124,.082,.084],[.064,.144,.142,0,s*.012],
  [-.024,.152,.149,0,s*.019],[-.112,.12,.131],[-.201,.112,.134,.009],
  [-.286,.096,.106],[-.361,.072,.077],[-.407,.055,.054],[-.434,.009,.008]],
  (x,y,z)=>.022*bulge(y+.2,.09)*z*z+.012*bulge(y,.096)*x*s-.014*bulge(y+.12+.035*z,.024))
 anatomy(el,[[.06,.023,.027],[.02,.075,.08],[-.063,.093,.104],[-.14,.093,.088],
  [-.211,.078,.072],[-.308,.055,.054],[-.376,.05,.045],[-.397,.038,.032]],
  (x,y,z)=>.009*cos(11*x*s+7*y)*bulge(y+.169,.127)*z*z)
 sweep(el,horn,[[s*.045,-.122,-.047,.041],[s*.085,-.029,-.076,.032],[s*.113,.043,-.157,.012],[s*.117,.062,-.212,.001]],11,8)
}
export function vampire(scene,id,lord=0){
 // The capstone choir lord wears the elder mask (index 6).
 const type=id===7?[3,2,1,0,1,3,3][lord]:[0,1,2,3,2,1,0][id],feral=type===1,widow=type===2,elder=type===3
 const tile=elder?2:feral?1:0
 const g=group(scene),torso=group(g,0,.88,0),rig=group(torso),legs=[],arms=[],zones=[]
 const zone=(bone,x,y,z,r,part='body')=>zones.push({bone,center:new V(x,y,z),r,part})
 const shadow=pool(g,0,0,1.8,1.58,0,.91)
 // The sockets sit level with the clavicles. Size the bones and their
 // collision zones together so the feet still meet the floor.
 const beast=feral&&id!==7
 const shoulders=beast?.308:feral?.243:widow?.184:.211
 const thigh=feral?.47:.48,shin=feral?.455:.466
 const head=group(torso,0,.752,.052)
 if(beast)head.scale.set(1.06,.96,1.16)
 else head.scale.set(.85,.785,.84)
 const shade=id===4,face=portrait(head,type,shade)
 if(id===0||id===3||id===4)hood(head,tile)
 if(id===7){
  if(lord>=3)vestments(head,rig,lord===3)
  else regalia(head)
  if(lord===1||lord===2){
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
 const train=mantle(torso,tile,shade)
 if(shade){
  // A split, upswept shroud streams from the shoulders. Its free tips
  // ride the mantle's wind and recoil without adding new bones.
  for(const side of [-1,1]){
   const veil=patch(train.cloth,fabric,28,16,3,(u,v)=>{
    const pleat=sin(u*29+v*2)
    const t=v*(.48+.28*u+.11*sin(39*u)+.047*cos(62*u))
    return [side*(.085+.27*u+.19*t+.032*pleat*t),
     .072-.094*sin(PI*u)+.145*u**5-t,
     .098-.11*u-.33*t+.02*pleat-.049*sin(u*PI)]
   })
   morph(veil,(x,y,z)=>[x-y*.21,y+.15*y*y,z-.49*y*y])
   morph(veil,(x,y,z)=>[x+y*.19,y+.12*y*y,z-.44*y*y])
  }
  // The clasp sits where the two silver chains meet.
  const moon=new T.MeshBasicMaterial({color:0xc6a3ff})
  mesh(rig,new T.TorusGeometry(.038,.006,6,28,1.52*PI),moon,0,.351,.21).rotation.z=.74*PI
  oval(rig,moon,0,.351,.211,.008,.023,.008)
 }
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
 if(beast)train.cloth.position.z=-.168
 const middle=beast?.16:widow?.124:feral?.15:.142
 if(beast)ravagerChest(rig)
 else loft(rig,fabric,tile,[[.636,.074,.076,.008],[.604,.098,.089],[.577,.144,.109],[.558,shoulders-.015,.116],
  [.542,shoulders+.018,.129],[.51,shoulders+.021,.146],[.453,shoulders-.001,.166,.01],
  [.397,shoulders-.006,.178,.014],[.32,shoulders-.019,.158,.009],
  [.24,middle+.015,.14],[.13,middle,.135],[.07,middle+.012,.14],[-.027,middle+.038,.15],[-.107,middle+.023,.147]],.004,44)
 // Flared panels of the coat are cut away in front of the knees.
 patch(rig,fabric,32,9,elder?0:3,(u,v)=>{
  const a=(u-.5)*(tau-.38-1.02*v),r=middle+.026+v*.117+sin(a*12+v)*.017
  return [r*sin(a),.051-v*(feral?.3:.512)-.091*v**5*cos(a*19),-r*cos(a)*.85-.123*v,u,v]
 })
 if(!beast){
  const collar=loft(rig,skin,type,[[.764,.055,.062,.049],[.678,.054,.061,.028],[.61,.069,.071,.012],[.557,.117,.087,.006]],.001)
  const uv=collar.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(type%2)*.5+.022+.131*(uv.getX(i)% .5),1-Math.floor(type/2)*.5-.211-.22*(uv.getY(i)% .5))
 }
 loft(rig,hide,0,[[.095,middle+.015,.148],[.084,middle+.041,.166],[.053,middle+.047,.174],[-.009,middle+.056,.191],[-.027,middle+.038,.151]],.001)
 for(let i=0;i<11;i++){
  const a=(i-5)*.245
  oval(rig,elder?gold:steel,sin(a)*(middle+.047),.04,.178*cos(a),.006,.006,.006)
 }
 if(!beast){
  // A high, folded collar closes the join between the coat and neck.
  loft(rig,fabric,3,[[.669,.085,.077,.012],[.655,.089,.078,.012],[.615,.091,.086,.014],[.579,.131,.116,.009]],.002,36)
  for(const s of [-1,1]){
   sweep(rig,hide,[[s*.07,.663,.07,.008],[s*.053,.605,.116,.012],
    [s*.042,.52,.156,.011],[s*.031,.404,.199,.009],[s*.024,.21,.157,.005]],16,6)
  }
  for(let j=0;j<5;j++){
   const y=.512-.081*j,z=.153+.041*sin((.55-y)*9)
   oval(rig,elder?gold:iron,0,y,z,.009,.009,.006)
  }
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
  // A fitted instep, flattened toe box and separate welt replace the round shoe.
  loft(foot,hide,0,[[.037,.053,.057],[-.003,.064,.087,.017],[-.031,.07,.137,.052],
   [-.051,.069,.151,.061],[-.073,.067,.149,.061]],.001,24)
  loft(foot,horn,0,[[-.067,.07,.15,.061],[-.076,.072,.154,.062],[-.094,.069,.15,.062]],0,24)
  compact(foot)
  const b=group(torso,s*shoulders,.486,0),el=group(b,0,beast?-.401:-.349,.001),wrist=group(el,0,beast?-.379:-.322,.008)
  if(beast)ravagerArm(b,el,s)
  else{
   loft(b,fabric,feral?1:3,[[.078,.032,.045],[.063,.059,.064],[.028,.082,.085],[-.033,.088,.096],[-.096,.079,.089],[-.177,.073,.079,.008],[-.264,.061,.069],[-.32,.056,.061],[-.37,.052,.055]],.006)
   loft(el,fabric,3,[[.049,.05,.051],[.003,.06,.062],[-.073,.067,.071],[-.127,.062,.067],[-.218,.048,.057],[-.292,.039,.042],[-.339,.039,.041]],.003)
  }
  for(let j=0;j<3;j++){
   const y=beast?-.205-j*.057:-.159-j*.054,r=beast?.086-j*.012:.063-j*.008
   loft(el,j===2&&elder?gold:hide,0,[[y+.009,r-.013,r-.014],[y,r,r+.004],[y-.024,r+.002,r+.004],[y-.044,r-.002,r],[y-.053,r-.016,r-.019]],.002,14)
   for(const a of [-1.42,0,1.42])oval(el,elder?gold:steel,(r+.004)*sin(a),y-.023,(r+.004)*cos(a),.006,.006,.007)
  }
  const flex=talons(wrist,s,type)
  if(beast)wrist.scale.set(1.51,1.39,1.61)
  for(const [p,child] of [[b,el],[el,wrist],[a,k],[k,foot]]){p.remove(child);compact(p);p.add(child)}
  for(const trouser of a.children)if(trouser.isMesh)trouser.geometry.scale(beast?1.15:.9,thigh/.428,beast?1.12:.9)
  for(const boot of k.children)if(boot.isMesh)boot.geometry.scale(.91,shin/.417,.91)
  arms.push({b,el,wrist,flex,s});legs.push({a,k,foot,s,thigh,shin,contact:pool(g,0,0,.48,.71,0,.9)})
  zone(a,0,-thigh*.5,0,.135,'limb');zone(k,0,-shin*.5,-.02,.116,'limb')
  if(beast){
   zone(b,0,-.018,0,.157,'limb');zone(b,0,-.232,0,.14,'limb')
   zone(el,0,-.141,0,.135,'limb');zone(wrist,0,-.061,0,.12,'limb')
  }else{zone(b,0,-.166,0,.14,'limb');zone(el,0,-.165,0,.114,'limb')}
 }
 compact(rig)
 zone(head,0,.018,beast?.031:.005,beast?.159:.14,'head')
 if(beast)for(const s of [-1,1])zone(torso,.123*s,.44,.019,.225)
 else zone(torso,0,.41,.018,.227)
 zone(torso,0,.146,0,.197)
 zone(torso,0,-.062,0,.176)
 const burn=glow(torso,0,.24,.14,0xff7e0a,2,2.8,.97);burn.visible=false
 g.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
 const model={g,burn,zones,torso,head,shadow,arms,legs,face,train,ash:ashEffect(g,shade)}
 return {...model,...performanceRig(model,id,type)}
}
