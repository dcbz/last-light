import {RoundedBoxGeometry} from './rounded.js'
import * as T from './three.js'
import {group,mesh,box,oval,cyl,line,std,lit,compact,pool,glow,tex,PI,rand} from './scene.js'
const black=std(0x17181b,.42,.52),gunmetal=std(0x383b3c,.61,.4),steel=std(0x686962,.68,.32),brass=std(0xb0955a,.6,.33),brown=std(0x532d1c,.03,.62),gloves=std(0x282322),sleeve=std(0x292927),red=lit(0xff4315),ink=std(0x09090b)
// Local-space grain keeps the metal finish fixed as the weapon moves.
for(const material of [gunmetal,steel,black,gloves,sleeve,brown]){
 material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 partPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n partPos=position;')
 shader.fragmentShader='varying vec3 partPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 tooth=floor(partPos*vec3(1450.,1450.,1120.));
 float grain=fract(sin(dot(tooth,vec3(12.43,56.77,24.81)))*42372.3);
 float score=fract(sin(dot(floor(partPos*vec3(550.,550.,14.)),vec3(17.31,9.42,2.01)))*2344.);
 diffuseColor.rgb*=.74+.4*grain+.14*score;
 diffuseColor.rgb+=vec3(.024)*smoothstep(.975,1.,score)*grain;`)
 }
}
function tube(p,m,x,y,z,r,l,n=16){let o=cyl(p,m,x,y,z,r,r,l,n);o.rotation.x=PI/2;return o}
function screw(p,x,y,z,r=.004){tube(p,steel,x,y,z,r,.004,8);box(p,ink,x,y,z+.0025,r*1.5,r*.32,.001).rotation.z=.55}
// Machined reflex sight with a recessed, coated lens and a ribbed turret.
function bevel(p,m,x,y,z,w,h,d,r=.002){
 return mesh(p,new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z)
}
const alloy=std(0x60656a,.5,.36),rubber=std(0x191b1b,.065,.77),trim=std(0xa7997e,.68,.36)
for(const m of [alloy,steel,gunmetal,black,trim]){
 m.roughnessMap=tex('pitted-r.webp',false);m.roughness=.84
 m.map=tex('pitted.webp')
 m.color.multiplyScalar(6.2)
}
function optic(p){
 const y=.142
 const ring=(r,b,z,m)=>{
  const o=mesh(p,new T.TorusGeometry(r,b,8,52),m,0,y,z);return o
 }
 const housing=(r,d,z,m)=>{
  const o=mesh(p,new T.CylinderGeometry(r,r,d,56,1,true),m,0,y,z)
  o.rotation.x=PI/2
 }
 // The central bore is open all the way through the optic.
 const lining=std(0x08090a,.06,.75);lining.side=T.DoubleSide
 housing(.061,.144,-.279,gunmetal)
 housing(.049,.151,-.28,lining)
 for(let z of [-.354,-.207]){
  ring(.055,.0065,z,alloy);ring(.05,.0028,z+.002,black)
  ring(.058,.006,z-.008,black)
 }
 for(let i=0;i<5;i++)ring(.049,.0014,-.215-i*.005,black)
 for(let z of [-.231,-.327]){ring(.061,.005,z,alloy);ring(.062,.002,z+.008,black)}
 for(let i=0;i<56;i++){
  let t=i*PI/28
  box(p,black,Math.sin(t)*.062,y+Math.cos(t)*.062,-.221,.004,.004,.017).rotation.z=-t
 }
 bevel(p,black,0,.079,-.28,.112,.039,.155,.006)
 bevel(p,alloy,0,.096,-.28,.082,.031,.119,.004)
 bevel(p,rubber,0,.081,-.197,.085,.029,.016,.004)
 for(let s of [-1,1]){
  bevel(p,black,s*.049,.086,-.266,.016,.028,.127)
  screw(p,s*.048,.086,-.199,.005)
  screw(p,s*.029,.081,-.187,.004)
 }
 for(let [x,a] of [[0,0],[-.062,PI/2],[.062,-PI/2]]){
  const turret=group(p,x,x===0?.203:y,-.282);turret.rotation.z=a
  cyl(turret,black,0,.003,0,.023,.027,.014,24)
  cyl(turret,alloy,0,.013,0,.021,.021,.012,28)
  cyl(turret,black,0,.02,0,.018,.019,.004,28)
  cyl(turret,gunmetal,0,.023,0,.014,.014,.003,24)
  box(turret,ink,0,.025,0,.022,.002,.003).rotation.y=.45
  for(let k=0;k<26;k++){
   let t=k*PI/13
   box(turret,black,.021*Math.cos(t),.013,.021*Math.sin(t),.002,.013,.0025).rotation.y=-t
  }
 }
 // An etched elevation marker and a shielded status LED.
 for(let j=-2;j<=2;j++)box(p,j?steel:trim,j*.005,.081,-.188,.0017,j?.004:.009,.0012)
 oval(p,red,-.019,.081,-.187,.002,.002,.001)
}
function lens(g){
 const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;void main(){
   float edge=pow(length(q),3.);
   vec3 tint=mix(vec3(.012,.066,.073),vec3(.066,.127,.143),edge);
   float glint=pow(max(0.,dot(q,vec2(-.65,.76))),5.);
   gl_FragColor=vec4(tint+glint*vec3(.27,.19,.08),.08+.18*edge);
  }`
 })
 mesh(g,new T.CircleGeometry(.048,48),glass,0,.142,-.214)
}

function hand(g,x,y,z,left){
 let s=left?-1:1
 line(g,sleeve,[x+s*.2,y-.23,z+.36],[x,y-.02,z],.088,.051,16)
 for(let k=0;k<5;k++){
 let t=.12+k*.074
 const a=[x+s*.2*t,y-.02-.21*t,z+.36*t],b=[a[0]+s*.008,a[1]-.008,a[2]+.014]
 line(g,k===1?brown:gloves,a,b,.06+t*.044,.058+t*.045,16)
 }
 line(g,black,[x+s*.03,y-.05,z+.066],[x,y-.01,z],.063,.056)
 oval(g,gloves,x,y,z,.061,.055,.076)
 if(left){
  line(g,rubber,[x-.073,y-.087,z+.13],[x-.1,y-.115,z+.18],.077,.081,16)
  const watch=group(g,x-.12,y-.055,z+.132)
  watch.rotation.z=.8;watch.rotation.x=.42
  cyl(watch,black,0,.009,0,.047,.052,.032,24)
  cyl(watch,alloy,0,.029,0,.046,.046,.011,28)
  cyl(watch,ink,0,.036,0,.04,.04,.004,28)
  for(let i=0;i<12;i++)box(watch,steel,Math.sin(i*PI/6)*.033,.039,Math.cos(i*PI/6)*.033,.002,.002,.006).rotation.y=i*PI/6
  box(watch,trim,0,.04,.011,.003,.003,.025)
  box(watch,red,.008,.04,0,.022,.002,.002)
 }
 for(let i=0;i<4;i++){
 let b=z-.059+i*.026;oval(g,gloves,x-s*.031,y+.027,b,.041,.029,.017).rotation.z=s*.35
 oval(g,black,x-s*.056,y+.032,b,.022,.021,.015)
 bevel(g,rubber,x+s*.027,y+.026,b,.024,.048,.022,.008).rotation.z=s*.36
 }
 oval(g,gloves,x+s*.03,y+.047,z+.02,.021,.025,.058).rotation.x=.36
}
export function weapon(parent,bow){
 let g=group(parent),p=group(g),body=bow?brown:gunmetal
 const magazine=group(g,0,-.126,-.41),support=group(g,-.044,-.078,-.59),bolt=group(g),slide=group(g)
 const strings=[]
 bevel(p,body,0,0,-.32,.094,.103,.46,.012)
 box(p,black,0,-.045,-.348,.1,.045,.41)
 box(p,black,0,-.095,-.2,.062,.16,.09).rotation.x=-.24
 if(!bow){
 bevel(magazine,black,0,0,0,.079,.204,.124,.007)
 bevel(magazine,rubber,0,-.106,0,.085,.016,.136,.004)
 for(let i=0;i<6;i++)bevel(magazine,gunmetal,0,.04-i*.022,0,.082,.006,.127,.002)
 for(let s of [-1,1])for(let j=-2;j<=2;j++)bevel(magazine,gunmetal,s*.041,-.027,j*.021,.005,.137,.008)
 bevel(slide,steel,-.052,.027,-.355,.01,.028,.104)
 bevel(slide,black,-.073,.024,-.32,.05,.018,.025)
 for(let i=0;i<5;i++)box(slide,alloy,-.093+i*.006,.034,-.32,.003,.004,.024)
 }
 for(let s of [-1,1]){
 box(p,black,.048*s,0,-.304,.007,.065,.34)
 box(p,body,.052*s,.008,-.315,.009,.035,.288)
 for(let i=0;i<5;i++)box(p,gunmetal,.056*s,.007,-.22-i*.015,.005,.037,.005)
 for(let z of [-.16,-.32,-.45])line(p,steel,[s*.055,0,z],[s*.06,0,z],.007,.007,8)
 }
 if(!bow){
 tube(p,gunmetal,0,0,-.662,.054,.34,8)
 tube(p,black,0,.002,-.88,.022,.2)
 tube(p,gunmetal,0,.002,-.989,.031,.104)
 for(let i=0;i<6;i++)tube(p,black,0,.002,-.95-.012*i,.032,.006)
 for(let i=0;i<13;i++){
 box(p,black,0,.028,-.51-i*.024,.099,.016,.014)
 for(let s of [-1,1])box(p,ink,.051*s,-.004,-.51-i*.024,.01,.023,.014)
 }
 box(p,gunmetal,0,.06,-.8,.026,.093,.028)
 }else{
 box(p,black,0,.032,-.575,.074,.053,.69)
 for(let s of [-1,1]){
 let pts=[[s*.02,.033,-.86],[s*.16,.04,-.884],[s*.34,.059,-.78],[s*.45,.083,-.60],[s*.47,.096,-.54]]
 for(let i=0;i<4;i++){line(p,black,pts[i],pts[i+1],.028,.021,8);line(p,brown,pts[i].map((v,j)=>j===1?v+.014:v),pts[i+1].map((v,j)=>j===1?v+.014:v),.019,.014,8)}
 cyl(p,gunmetal,s*.47,.096,-.54,.055,.055,.027,24)
 cyl(p,brass,s*.47,.11,-.54,.031,.031,.009)
 const string=line(g,steel,[s*.47,.099,-.5],[0,.076,-.24],.003)
 strings.push({string,s})
 line(p,black,[s*.49,.09,-.555],[0,.064,-.84],.004)
 }
 tube(bolt,brass,0,.076,-.584,.007,.725)
 for(let s of [-1,1])box(bolt,red,.009*s,.08,-.32,.002,.033,.094).rotation.z=-s*.6
 cyl(bolt,steel,0,.076,-.966,0,.021,.083,4).rotation.x=-PI/2
 }
 for(let k of [-1,1]){box(p,gunmetal,k*.034,.053,-.465,.013,.017,.661);for(let i=0;i<34;i++)box(p,black,k*.032,.066,-.139-.019*i,.022,.012,.012)}
 optic(p);lens(g)
 bevel(p,gunmetal,0,.006,-.13,.105,.106,.13,.018)
 bevel(p,black,0,.052,-.135,.124,.017,.102,.005)
 for(let k=0;k<8;k++)bevel(p,alloy,0,.066,-.093-k*.011,.081,.008,.006,.001)
 bevel(p,black,0,.009,-.062,.083,.079,.016,.012)
 for(let s of [-1,1]){
  bevel(p,gunmetal,s*.051,.036,-.104,.023,.022,.075)
  screw(p,s*.034,.029,-.054,.005)
  for(let k=0;k<6;k++)box(p,ink,s*.059,.014,-.148-k*.013,.006,.026,.005).rotation.x=-.15
 }
 if(!bow){
  tube(p,black,-.074,.012,-.685,.025,.186)
  tube(p,alloy,-.074,.012,-.587,.026,.019)
  tube(p,rubber,-.074,.012,-.575,.021,.014)
  for(let i=0;i<8;i++)tube(p,gunmetal,-.074,.012,-.65-i*.01,.026,.005)
  const wire=new T.CatmullRomCurve3([new T.Vector3(-.074,.012,-.567),new T.Vector3(-.083,.018,-.53),new T.Vector3(-.065,.042,-.48),new T.Vector3(-.039,.059,-.443)])
  mesh(p,new T.TubeGeometry(wire,16,.004,6),rubber)
 }
 hand(support,0,0,0,true);hand(p,.028,-.137,-.182,false)
 for(const part of [p,support,magazine,slide,bolt])compact(part)
 let dot=oval(g,red,0,.142,-.204,.00125,.00125,.00125)
 red.color.setRGB(4,.095,.008)
 const halo=mesh(g,new T.RingGeometry(.0051,.0056,40),new T.MeshBasicMaterial({color:0xff3c15,transparent:true,opacity:.62}),0,.142,-.204)
 const glint=glow(g,0,.142,-.202,0xff3213,.016,.016,.53)
 let flash=group(g,0,0,-1.056);glow(flash,0,0,0,0xff952a,.64,.57,.95);glow(flash,0,0,0,0xfff3b8,.36,.36,1)
 for(let i=0;i<7;i++){
  const tip=cyl(flash,lit(0xffcf72),0,0,-.04,.002,.033,rand(.105,.31),6)
  tip.rotation.set(-PI*.5+rand(-.55,.55),rand(-.6,.6),0)
 }
 flash.visible=false
 const a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0)
 function cycle(progress,kick,loaded){
  const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
  const reach=smooth(.02,.19,progress)*(1-smooth(.77,.98,progress))
  const pull=smooth(.19,.39,progress)*(1-smooth(.52,.71,progress))
  const rack=smooth(.74,.84,progress)*(1-smooth(.84,.92,progress))
  magazine.rotation.x=.13+pull*.17
  magazine.position.set(-pull*.052,-.126-pull*.287,-.41+pull*.041)
  support.position.set(-.044-.014*reach-.043*pull,-.078-.084*reach-.284*pull,-.59+.198*reach+.049*pull)
  support.rotation.z=reach*.68
  if(bow){
   support.position.set(-.044-.038*reach,-.078+.17*reach,-.59+.22*reach-.14*pull)
   support.rotation.z=reach*1.56
  }
  slide.position.z=.066*kick+.095*rack
  if(bow){
   const cocked=loaded?1:smooth(.13,.7,progress)
   bolt.visible=loaded||progress>.5
   const nock=loaded?1:smooth(.5,.82,progress)
   bolt.position.set(-.15*(1-nock),.13*(1-nock),.09*(1-nock))
   for(const {string,s} of strings){
    a.set(s*.47,.099,-.5);b.set(0,.076,-.81+cocked*.57)
    string.position.lerpVectors(a,b,.5);string.scale.y=a.distanceTo(b)/string.geometry.parameters.height
    string.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
   }
  }
 }
 return {g,flash,cycle,magazine,slide,support,bolt,dot,halo,bow,glint}
}
const skin=std(0x907d75),eye=lit(0xff410e),silk=std(0x42141b,.04,.68),coat=std(0x22232a,.04,.71),boots=std(0x241d1b,.16,.55)
const flesh=std(0xe8e6ec,.01,.64)
flesh.map=tex('feral.webp')
eye.color.multiplyScalar(2.6)
for(const m of [boots,gloves,brown,black,skin]){
 m.normalMap=tex('leather-n.webp',false);m.normalScale.set(.38,.38)
}
for(const m of [silk,coat,sleeve]){
 m.normalMap=tex('weave-n.webp',false);m.normalScale.set(.46,.46)
}
function skull(){
 const geo=new T.PlaneGeometry(1,1,56,42),pos=geo.attributes.position,uv=geo.attributes.uv
 const gaussian=(a,b)=>Math.exp(-a*a-b*b)
 for(let i=0;i<pos.count;i++){
  const a=(uv.getX(i)-.5)*2*PI,t=1-uv.getY(i),y=.227-.411*t
  const curve=Math.sqrt(Math.max(0,1-(2*t-1)**2))
  const width=.135*curve**.74*(1-.17*Math.max(0,t-.6)/.4)
  const x=width*Math.sin(a),u=x/.294+.5,v=(t-.252)/.747
  const side=Math.abs(x),front=Math.max(0,Math.cos(a))
  let z=.143*curve*Math.cos(a)+.042*t-.02
  z+=front*(.047*gaussian(x/.021,(v-.523)/.135)+.015*gaussian(x/.025,(v-.35)/.23)
   +.019*gaussian((side-.068)/.049,(v-.21)/.062)-.017*gaussian((side-.06)/.039,(v-.308)/.06)
   +.016*gaussian((side-.081)/.029,(v-.464)/.082)-.013*gaussian((side-.084)/.029,(v-.628)/.094)
   +.026*gaussian(x/.065,(v-.734)/.115)+.04*gaussian(x/.054,(v-.92)/.117))
  pos.setXYZ(i,x,y,z)
  if(Math.cos(a)>0)uv.setXY(i,u,1-Math.max(.008,Math.min(.967,v<0?-v*.24:v)))
  else uv.setXY(i,.5+Math.sin(a)*.36,.96-.06*t)
 }
 geo.computeVertexNormals()
 return geo
}
const faceGeometry=skull()
function garment(p,m,ys,widths,depths,fold,split=false){
 const geo=new T.PlaneGeometry(1,1,36,ys.length-1),pos=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<pos.count;i++){
  const k=Math.floor(i/37),v=k/(ys.length-1),a=uv.getX(i)*2*PI
  const angle=split?a*(1-.23*v)+.23*PI*v:a
  const ripple=fold*(Math.sin(13*angle+v*2)+.4*Math.sin(7*angle-v*4))
  pos.setXYZ(i,(widths[k]+ripple)*Math.sin(angle),ys[k]-(split&&v===1?rand(0,.175):0),(depths[k]+ripple)*Math.cos(angle)-(split?.225*v:0))
  uv.setXY(i,uv.getX(i)*2,v*1.8)
 }
 geo.computeVertexNormals()
 m.side=T.DoubleSide
 return mesh(p,geo,m)
}
const damask=std(0xa98775,.05,.83);damask.map=tex('vestment.webp');damask.side=T.DoubleSide
const shroud=std(0x533d39,.05,.92);shroud.map=tex("vestment.webp");shroud.normalMap=tex('leather-n.webp',false);shroud.side=T.DoubleSide
function cowl(head,rig,variant){
 const cloth=new T.PlaneGeometry(1,1,40,12),pos=cloth.attributes.position
 for(let i=0;i<pos.count;i++){
  const v=Math.floor(i/41)/12,u=i%41/40
  const angle=(u-.5)*PI*1.58
  const swell=Math.sin(v*PI*.81)**.61
  const fold=.009*Math.sin(angle*11+v*2)*swell
  const z=-Math.cos(angle)
  pos.setXYZ(i,Math.sin(angle)*(.20*swell+fold+v*v*.048),
    .224-.49*v+.035*z+.035*Math.abs(u-.5),
    -.046+.225*z*swell+.061*z*v+.029*Math.sin(v*PI))
 }
 cloth.computeVertexNormals();mesh(head,cloth,shroud)
 const top=new T.SphereGeometry(.183,30,12,0,PI*2,0,PI*.45)
 const points=top.attributes.position
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),z=points.getZ(i)
  points.setY(i,points.getY(i)*.84-.95*Math.abs(x)*Math.max(0,z*5))
 }
 top.computeVertexNormals()
 const hood=mesh(head,top,shroud,0,.122,-.009)
 hood.scale.set(1,1,1.33);hood.rotation.z=.046*Math.cos(variant)
 const cape=new T.PlaneGeometry(1,1,48,10),cp=cape.attributes.position
 for(let i=0;i<cp.count;i++){
  const k=Math.floor(i/49)/10,u=i%49/48,t=(u-.5)*PI*(1.9-.33*k)
  const r=Math.pow(k,.68),wobble=Math.sin(18*t+2*k)
  cp.setXYZ(i,Math.sin(t)*(.144+.245*r+.017*wobble),
   .615-.274*r+.036*Math.sin(t*4)*k-(k===1?rand(.005,.076):0),
   -Math.cos(t)*(.169+.088*r+.019*wobble)+.026)
 }
 cape.computeVertexNormals();mesh(rig,cape,damask)
}
export function vampire(scene,variant){
 const g=group(scene),torso=group(g,0,.94,0),rig=group(torso),legs=[],arms=[],fabric=variant%3===0?silk:coat
 pool(g,0,0,2.1,1.55,0,.96)
 garment(rig,fabric,[.58,.52,.45,.32,.17,.035,-.13],[.118,.23,.301,.267,.213,.174,.21],[.115,.16,.16,.189,.159,.125,.147],.009)
 garment(rig,fabric,[.061,-.026,-.16,-.38,-.57,-.72],[.189,.201,.229,.278,.325,.383],[.146,.165,.184,.24,.265,.316],.019,true)
 garment(rig,boots,[.097,.07,.013,-.014],[.19,.19,.197,.21],[.161,.164,.155,.16],.002)
 box(rig,brass,0,.04,.164,.085,.058,.014);box(rig,boots,0,.04,.174,.064,.038,.012)
 cyl(rig,skin,0,.588,.06,.094,.085,.176)
 for(let s of [-1,1]){
  const edge=mesh(rig,new T.PlaneGeometry(.143,.72,5,16),fabric,s*.264,.203,-.075)
  edge.rotation.y=s*1.06;edge.rotation.z=-s*.09
  const pt=edge.geometry.attributes.position
  for(let i=0;i<pt.count;i++){
   const v=pt.getY(i)
   pt.setZ(i,Math.sin(v*5)*.052+.013*Math.sin(85*pt.getX(i)))
  }
  edge.geometry.computeVertexNormals()
 }
 for(let i=0;i<7;i++)oval(rig,brass,0,.136+i*.049,.17+.03*Math.sin(i*.44),.009,.009,.007)
 for(let s of [-1,1]){
  const lapel=mesh(rig,new T.PlaneGeometry(.096,.434,5,12),boots,s*.121,.374,.149)
  lapel.rotation.z=-s*.41;lapel.rotation.y=s*.39
  let a=lapel.geometry.attributes.position
  for(let i=0;i<a.count;i++)a.setZ(i,.055*Math.cos(a.getY(i)*7.5))
  lapel.geometry.computeVertexNormals()
  line(rig,brass,[s*.144,.522,.183],[0,.304,.219],.004)
  for(let k=0;k<3;k++)line(rig,boots,[s*(.085+k*.026),.565,.114],[s*(.18+k*.023),.453,.128],.015,.03)
 }
 box(rig,brass,0,.282,.222,.013,.089,.016);box(rig,brass,0,.3,.221,.054,.014,.017)
 const head=group(torso,0,.728,.158)
 mesh(head,faceGeometry,flesh)
 if(variant%3!==0)cowl(head,rig,variant)
 for(let s of [-1,1]){
  const ear=cyl(head,skin,s*.137,.016,.009,.006,.027,.136,8)
  ear.rotation.z=-s*.42;ear.scale.z=.53
  oval(head,eye,s*.062,.029,.116,.014,.008,.009)
  glow(head,s*.062,.029,.137,0xff360d,.114,.056,.48)
  const a=group(g,.122*s,.95,0),k=group(a,0,-.45,0)
  line(a,coat,[0,0,0],[0,-.46,.02],.116,.076)
  line(k,boots,[0,0,0],[0,-.39,-.03],.095,.052)
  for(let y of [-.06,-.28,-.34])cyl(k,boots,0,y,-.023,.098+.1*y,.098+.1*y,.027)
  oval(k,boots,0,-.405,.052,.079,.067,.161);legs.push({a,k,s})
  const b=group(torso,.254*s,.445,.024),el=group(b,0,-.36,0)
  oval(b,fabric,0,-.052,0,.1,.142,.118)
  line(b,fabric,[0,0,0],[.018*s,-.369,0],.103,.073)
  for(let i=0;i<4;i++)cyl(b,fabric,s*.01,-.214-i*.044,0,.091-i*.003,.086-i*.003,.043).rotation.x=.24*Math.sin(i)
  line(el,coat,[0,0,0],[0,-.293,.025],.083,.051)
  line(el,boots,[0,-.196,.019],[0,-.314,.024],.072,.055)
  for(let y of [-.222,-.284])cyl(el,brass,0,y,.024,.074+(y+.2)*.14,.074+(y+.2)*.14,.008)
  oval(el,skin,0,-.359,.044,.056,.088,.041)
  for(let i=-2;i<=2;i++){
   const x=i*.024,d=.488-Math.abs(i)*.019
   line(el,skin,[x,-.389,.044],[x*1.42,-d,.07],.014,.009,6)
   line(el,ink,[x*1.42,-d,.07],[x*1.49,-d-.058,.124],.011,.001,6)
  }
  arms.push({b,el,s})
 }
 // Batch geometry only inside each articulated bone. The wrist, elbow
 // and knee remain independently animated.
 for(const {b,el} of arms){b.remove(el);compact(b);compact(el);b.add(el)}
 for(const {a,k} of legs){a.remove(k);compact(a);compact(k);a.add(k)}
 compact(rig)
 const burn=glow(torso,0,.24,.14,0xff7e0a,2,2.8,.97);burn.visible=false
 g.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
 return {g,burn,pose(t,walk,attack,stun){
 const swing=Math.sin(t)
 torso.rotation.x=.125+attack*.28-stun*.29;torso.position.y=.932+Math.abs(swing)*walk*.046+Math.sin(t*.41)*.014
 torso.rotation.z=swing*.044;torso.rotation.y=.085*swing*walk
 head.rotation.x=-.082+attack*.044+Math.cos(t*.44)*.035;head.rotation.z=Math.sin(t*.58+variant)*.12
 head.rotation.y=-torso.rotation.y+Math.cos(t*.76)*.075
 for(let {a,k,s} of legs){a.rotation.x=-.13+s*swing*walk*.59;k.rotation.x=.22+walk*Math.max(0,s*Math.cos(t))*.68}
 for(let {b,el,s} of arms){b.rotation.x=-.41+s*swing*walk*.55-attack*1.09-stun*(.2+s*.42)
 b.rotation.z=s*(.21+.12*Math.cos(t)+stun*.24);el.rotation.x=-.43-.18*Math.sin(t+s)-walk*.42-stun*.35
 el.rotation.z=-s*(.19+.16*attack)}
 }}
}
