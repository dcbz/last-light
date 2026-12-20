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
const shellRed=std(0x881716,.12,.37)
export function weapon(parent,bow,shotgun=false){
 let g=group(parent),p=group(g),body=bow?brown:gunmetal
 const magazine=group(g,0,-.126,-.41),support=group(g,-.044,-.078,-.59),bolt=group(g),slide=group(g)
 const strings=[],attachment=group(g),spares=[]
 // Keep the optional hardware separate from the batched weapon. Each
 // crossbow reserve bolt disappears from its rail as it feeds the string.
 if(bow){
  for(const z of [-.46,-.735]){
   bevel(attachment,gunmetal,-.065,.039,z,.096,.046,.044)
   bevel(attachment,brass,-.094,.067,z,.068,.013,.031)
  }
  for(let i=0;i<2;i++){
   const spare=group(attachment,-.082-i*.031,.084,-.576)
   tube(spare,steel,0,0,0,.007,.59)
   cyl(spare,brass,0,0,-.32,0,.014,.058,5).rotation.x=-PI/2
   box(spare,brass,0,0,.26,.004,.033,.06)
   spares.push(spare)
  }
 }else if(shotgun){
  tube(attachment,steel,0,.029,-1.112,.042,.085,24)
  for(let i=0;i<3;i++)tube(attachment,black,0,.029,-1.09-i*.019,.043,.009,24)
  for(let i=0;i<4;i++)cyl(attachment,alloy,-.071,.026,-.232-i*.077,.023,.023,.023)
 }else{
  tube(attachment,black,0,.002,-1.117,.047,.284,28)
  tube(attachment,steel,0,.002,-.989,.049,.022,20)
  for(let j=0;j<9;j++)tube(attachment,gunmetal,0,.002,-1.035-j*.023,.048,.011,24)
  tube(attachment,brass,0,.002,-1.226,.048,.004,24)
 }
 attachment.visible=false
 bevel(p,body,0,0,-.32,.094,.103,.46,.012)
 box(p,black,0,-.045,-.348,.1,.045,.41)
 box(p,black,0,-.095,-.2,.062,.16,.09).rotation.x=-.24
 if(!bow&&!shotgun){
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
 if(shotgun){
  const walnut=std(0x73381e,.02,.48)
  walnut.map=tex('wood_table_001.jpg');walnut.color.multiplyScalar(3.8)
  bevel(p,walnut,0,-.021,-.13,.106,.13,.218,.018)
  bevel(p,gunmetal,0,.006,-.37,.122,.122,.405,.014)
  tube(p,gunmetal,0,.029,-.803,.037,.56,24)
  tube(p,black,0,-.045,-.766,.031,.46,20)
  tube(p,steel,0,.029,-1.052,.041,.046)
  tube(p,black,0,.029,-1.081,.032,.014)
  for(let j=0;j<6;j++)tube(p,black,0,.029,-.968-j*.012,.038,.006)
  bevel(slide,walnut,0,-.048,-.736,.108,.083,.302,.022)
  for(let j=0;j<11;j++)bevel(slide,brown,0,-.052,-.627-j*.021,.114,.083,.01,.004)
  for(let j=0;j<4;j++){
   const z=-.232-j*.077
   cyl(p,brass,-.071,.047,z,.022,.022,.029)
   cyl(p,shellRed,-.071,-.006,z,.021,.021,.083)
   cyl(p,black,-.071,-.001,z,.023,.023,.023)
   cyl(p,ink,-.071,.062,z,.007,.007,.003)
  }
  bevel(p,black,0,.088,-.917,.022,.062,.029)
  oval(p,red,0,.117,-.918,.006,.006,.007)
 }else if(!bow){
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
 if(shotgun){
  for(const z of [-.223,-.247]){
   mesh(p,new T.TorusGeometry(.055,.007,8,40),gunmetal,0,.142,z)
   for(const s of [-1,1])bevel(p,black,.046*s,.101,z,.012,.072,.023)
  }
 }else {optic(p);lens(g)}
 bevel(p,gunmetal,0,.006,-.13,.105,.106,.13,.018)
 bevel(p,black,0,.052,-.135,.124,.017,.102,.005)
 for(let k=0;k<8;k++)bevel(p,alloy,0,.066,-.093-k*.011,.081,.008,.006,.001)
 bevel(p,black,0,.009,-.062,.083,.079,.016,.012)
 for(let s of [-1,1]){
  bevel(p,gunmetal,s*.051,.036,-.104,.023,.022,.075)
  screw(p,s*.034,.029,-.054,.005)
  for(let k=0;k<6;k++)box(p,ink,s*.059,.014,-.148-k*.013,.006,.026,.005).rotation.x=-.15
 }
 if(!bow&&!shotgun){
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
  if(shotgun){
   const action=Math.sin(Math.PI*Math.min(1,Math.max(0,(item.pump-.08)/.43)))
   slide.position.z=.134*action+.065*rack
   support.position.z+=slide.position.z-.092
   support.position.y-=.023
  }
  if(bow){
   const cycling=attachment.visible&&loaded&&item.feed>0
   const cocked=cycling?1-item.feed/.26:loaded?1:smooth(.13,.7,progress)
   for(let i=0;i<spares.length;i++)spares[i].visible=item.rounds>i+1||progress>.68
   bolt.visible=loaded||progress>.5
   const nock=cycling?smooth(.45,.94,cocked):loaded?1:smooth(.5,.82,progress)
   bolt.position.set(-.15*(1-nock),.13*(1-nock),.09*(1-nock))
   for(const {string,s} of strings){
    a.set(s*.47,.099,-.5);b.set(0,.076,-.81+cocked*.57)
    string.position.lerpVectors(a,b,.5);string.scale.y=a.distanceTo(b)/string.geometry.parameters.height
    string.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
   }
  }
 }
 const item={g,attachment,spares,feed:0,rounds:0,flash,cycle,magazine,slide,support,bolt,dot,halo,bow,glint,shotgun,pump:0}
 return item
}
for(const m of [gloves,brown,black]){
 m.normalMap=tex('leather-n.webp',false);m.normalScale.set(.38,.38)
}
sleeve.normalMap=tex('weave-n.webp',false);sleeve.normalScale.set(.46,.46)

// A separate foreground rig lets the hunter swing the stake while the
// carried firearm is lowered, with the grip anchored to the right wrist.
export function stakeRig(parent){
 const g=group(parent),oak=std(0xbd7543,.02,.62)
 oak.map=tex('wood_table_001.jpg');oak.color.multiplyScalar(4.2)
 hand(g,.032,-.021,.002,false)
 const handle=cyl(g,oak,0,.033,0,.035,.041,.39,10)
 handle.rotation.x=-.32
 line(g,oak,[0,.202,-.056],[0,.413,-.144],.035,.001,10)
 for(const y of [-.136,.075,.092,.139])cyl(g,brass,0,y,-.33*y,.04,.041,.014,12).rotation.x=-.32
 for(let i=0;i<7;i++)cyl(g,brown,0,-.109+i*.026,.036-i*.0085,.039,.041,.023,12).rotation.x=-.32
 compact(g);g.visible=false
 return {g,pose(t){
  g.visible=t>0
  const wind=T.MathUtils.smoothstep(t,0,.29),thrust=T.MathUtils.smoothstep(t,.28,.57),exit=T.MathUtils.smoothstep(t,.61,1)
  g.rotation.set(-.95-.58*wind-.4*thrust+.48*exit,-.19+.4*thrust,-.37+.42*wind)
  g.position.set(.30-.23*thrust+.27*exit,-.48+.76*wind+.014*thrust-.68*exit,-.5+.17*wind-.51*thrust+.42*exit)
 }}
}
