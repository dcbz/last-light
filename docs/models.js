import {sweepProgress,sweepTime,windup,halfArc,recovery,cant} from './cane.js'
import {glove,jacket} from './hunter.js'
import {ignition} from './powder.js'
import {finish,stamp} from './finish-metal.js'
import {RoundedBoxGeometry} from './rounded.js'
import * as T from './three.js'
import {group,mesh,box,oval,cyl,line,std,lit,compact,pool,glow,tex,PI} from './scene.js'
const black=std(0x17181b,.42,.52),gunmetal=std(0x383b3c,.61,.4),steel=std(0x686962,.68,.32),brass=std(0xb0955a,.6,.33),brown=std(0x532d1c,.03,.62),red=lit(0xff4315),ink=std(0x09090b)
function tube(p,m,x,y,z,r,l,n=24){let o=cyl(p,m,x,y,z,r,r,l,n);o.rotation.x=PI/2;return o}
// Annular seat, tapered head and recessed six-flat drive.
function screw(p,x,y,z,r=.004,side=0){
 const seat=group(p,x,y,z)
 seat.rotation.y=side*PI/2
 tube(seat,ink,0,0,0,r*1.2,.0015)
 cyl(seat,steel,0,0,.001,r*.83,r,.0026,24).rotation.x=PI/2
 mesh(seat,new T.RingGeometry(r*.52,r*.79,24),alloy,0,0,.00236)
 tube(seat,ink,0,0,.0024,r*.47,.00035,6).rotation.z=x*42+z*3
}
// Recess the bore behind a turned crown so the front of each barrel reads
// correctly when the weapon is turned around on the bench.
function crown(p,y,z,outer,bore){
 const rim=mesh(p,new T.RingGeometry(bore,outer,32),parkerized,0,y,z-.008)
 rim.rotation.y=PI
 const barrel=mesh(p,new T.CylinderGeometry(outer,outer,.009,32,1,true),gunmetal,0,y,z-.0035)
 barrel.rotation.x=PI/2
 const throat=mesh(p,new T.CylinderGeometry(bore,bore,.009,32,1,true),ink,0,y,z-.0035)
 throat.rotation.x=PI/2
 throat.geometry.scale(-1,1,1)
 tube(p,ink,0,y,z-.0004,bore,.001,32)
 mesh(p,new T.TorusGeometry(bore+.001,.001,6,32),alloy,0,y,z-.008)
}
// Machined reflex sight with a recessed, coated lens and a ribbed turret.
function bevel(p,m,x,y,z,w,h,d,r=.002){
 return mesh(p,new RoundedBoxGeometry(w,h,d,r>=.009?3:r>=.005?2:1,r),m,x,y,z)
}
const alloy=std(0x60656a,.5,.36),rubber=std(0x191b1b,.065,.77),trim=std(0xa7997e,.68,.36)
for(const m of [alloy,steel,gunmetal,trim,brass])finish(m)
finish(black,'polymer');finish(rubber,'rubber')
const walnut=std(0x714129,.06,.46),parkerized=finish(std(0x313740),'enamel')
// Module-level gun metals outlive every hunt: teardown skips flagged materials.
for(const m of [black,gunmetal,steel,brass,brown,red,ink,alloy,rubber,trim,walnut,parkerized])m.userData.shared=1
walnut.map=tex('wood_table_001.jpg');walnut.color.multiplyScalar(3.2)
walnut.normalMap=tex('wood_table_001-n.jpg',false);walnut.normalScale.set(.42,.42)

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
 housing(.061,.144,-.279,parkerized)
 housing(.049,.151,-.28,lining)
 for(let z of [-.354,-.207]){
  ring(.055,.0065,z,parkerized);ring(.05,.0028,z+.002,black)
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
 // Rear diopter index, battery cap and a recessed clamp on the rail.
 for(let j=-11;j<=11;j++){
  const a=j*.086
  box(p,j===0?trim:steel,.056*Math.sin(a),y+.056*Math.cos(a),-.1996,.0011,j%5?.003:.006,.0007).rotation.z=-a
 }
 for(const s of [-1,1]){
  tube(p,black,s*.058,.104,-.274,.006,.125)
  screw(p,s*.058,.104,-.21,.005)
  for(const z of [-.265,-.297]){
   cyl(p,brass,s*.058,.077,z,.006,.006,.008,6).rotation.z=PI/2
  }
 }
 stamp(p,'VSR  •  1×24',-.0616,y,-.28,.069,.013,-PI/2)
 stamp(p,'01  /  24',.003,.09,-.1868,.048,.009)
 // An etched elevation marker and a shielded status LED.
 for(let j=-2;j<=2;j++)box(p,j?steel:trim,j*.005,.081,-.188,.0017,j?.004:.009,.0012)
 oval(p,red,-.019,.081,-.187,.002,.002,.001)
}
function lens(g,bow){
 const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;void main(){
   float edge=pow(min(1.,${bow?'max(abs(q.x),abs(q.y))':'length(q)'}),3.);
   vec3 tint=mix(vec3(.008,.019,.038),vec3(.045,.142,.225),edge);
   float glint=pow(max(0.,dot(q,vec2(-.65,.76))),5.);
   float film=exp(-19.*abs(q.y-.26*q.x-.64));
   gl_FragColor=vec4(tint+glint*vec3(.32,.23,.11)+film*vec3(.042,.082,.136),.045+.4*edge);
  }`
 })
 mesh(g,bow?new T.PlaneGeometry(.124,.106):new T.CircleGeometry(.048,48),glass,0,.142,bow?-.251:-.214)
}

// A sleeve pivots at the wrist independently of the hand on the weapon.
// The elbow continues off screen even in a tall phone viewport.
const along=new T.Vector3(0,0,1),dir=new T.Vector3(),counter=new T.Quaternion()
function forearm(parent,x,y,z,left){
 const arm=jacket(parent,left),side=left?-1:1
 arm.position.set(x,y,z)
 // Solve shoulder–elbow–wrist in view space after recoil, reload and
 // shove. Grip sockets are the fixed endpoints, including on the pump.
 const shoulder=new T.Vector3(.245*side,-.245,.085)
 const wrist=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
 const fore=.528,upper=.455
 function follow(amount){
  parent.updateWorldMatrix(true,false)
  wrist.copy(arm.position).applyMatrix4(parent.matrixWorld)
  axis.subVectors(shoulder,wrist)
  const d=T.MathUtils.clamp(axis.length(),fore-upper+.001,fore+upper-.001)
  axis.normalize()
  pole.set(side*(.54+amount*.35),-1,.05)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const reach=(d*d+fore*fore-upper*upper)/(2*d)
  dir.copy(axis).multiplyScalar(reach).addScaledVector(pole,Math.sqrt(Math.max(0,fore*fore-reach*reach)))
  parent.getWorldQuaternion(counter)
  dir.normalize().applyQuaternion(counter.invert())
  arm.quaternion.setFromUnitVectors(along,dir)
  if(left)arm.rotateZ(.57+amount*.19)
 }
 follow.sleeve=arm
 return follow
}
// The bow's hood is open in the centre. Its emitter shares the same
// optical axis as the rifle, so the sight follows the bolt under recoil.
function reflex(p){
 const y=.142
 bevel(p,black,0,.081,-.258,.146,.04,.147,.008)
 bevel(p,parkerized,0,.089,-.243,.133,.022,.134,.004)
 for(const s of [-1,1]){
  bevel(p,parkerized,s*.068,y-.011,-.25,.015,.093,.069,.004)
  bevel(p,black,s*.063,y+.035,-.25,.017,.045,.065,.005).rotation.z=.4*s
  bevel(p,steel,s*.069,y+.033,-.218,.0025,.045,.003,.001).rotation.z=.4*s
  bevel(p,black,s*.046,.107,-.241,.047,.022,.086,.006).rotation.z=s*.49
  screw(p,s*.052,.093,-.176,.006)
  for(let i=0;i<4;i++)box(p,ink,.076*s,.116+i*.014,-.254,.002,.006,.044)
 }
 bevel(p,parkerized,0,.201,-.25,.132,.016,.069,.005)
 bevel(p,black,0,.196,-.215,.109,.005,.003,.001)
 stamp(p,'VESPERS',0,.202,-.2151,.079,.012)
 stamp(p,'−    3    +',0,.086,-.184,.065,.013)
 oval(p,red,0,.098,-.18,.002,.002,.002)
}
function cams(p){
 for(const s of [-1,1]){
  const x=.47*s,z=-.54
  for(const y of [.077,.111]){
   const wheel=mesh(p,new T.TorusGeometry(.052,.006,7,36),parkerized,x,y,z)
   wheel.rotation.x=PI/2
   for(let j=0;j<6;j++){
    const a=j*PI/3
    bevel(p,alloy,x+.032*Math.sin(a),y,z+.032*Math.cos(a),.009,.007,.042,.002).rotation.y=a
   }
  }
  cyl(p,brass,x,.095,z,.018,.018,.05,16)
  cyl(p,black,x,.12,z,.013,.013,.009,6)
  cyl(p,steel,x,.126,z,.006,.006,.005,6)
  for(const y of [.089,.095,.102])mesh(p,new T.TorusGeometry(.051,.002,5,32),rubber,x,y,z).rotation.x=PI/2
  for(const f of [-1,1])line(p,rubber,[x,.09+f*.007,z],[s*.066,.063+f*.005,-.849],.0025)
  for(const j of [0,1,2]){
   const xx=s*(.246+.014*j)
   box(p,j===1?trim:rubber,xx,.066,-.836+j*.007,.009,.039,.06).rotation.set(.3,-s*.56,-s*.06)
  }
  bevel(p,black,.076*s,.037,-.832,.074,.099,.138,.014)
  for(const z of [-.791,-.86]){
   cyl(p,steel,.076*s,.09,z,.012,.012,.014,8)
   cyl(p,ink,.076*s,.098,z,.006,.006,.003,6)
  }
  for(let j=0;j<6;j++)bevel(p,walnut,s*.057,-.011,-.45-j*.036,.022,.072,.028,.006).rotation.x=-.34
 }
}
function ghostSight(p){
 // Protected aperture with a raised windage drum and luminous inserts.
 bevel(p,gunmetal,0,.077,-.236,.147,.031,.096,.005)
 rubber.side=T.DoubleSide
 const aperture=mesh(p,new T.CylinderGeometry(.044,.044,.043,48,1,true),rubber,0,.142,-.239)
 aperture.rotation.x=PI/2
 for(const z of [-.218,-.259])mesh(p,new T.TorusGeometry(.044,.006,8,48),parkerized,0,.142,z)
 for(const s of [-1,1]){
  bevel(p,parkerized,.059*s,.13,-.236,.02,.101,.09,.009)
  bevel(p,black,s*.043,.104,-.235,.04,.057,.065,.006).rotation.z=-s*.63
  cyl(p,gunmetal,s*.075,.13,-.236,.023,.023,.016,28).rotation.z=PI/2
  cyl(p,alloy,s*.085,.13,-.236,.018,.018,.004,10).rotation.z=PI/2
  for(let j=0;j<20;j++){
   const a=j*PI/10
   box(p,black,.076*s,.13+.023*Math.sin(a),-.236+.023*Math.cos(a),.014,.003,.003).rotation.x=-a
  }
  tube(p,steel,s*.058,.137,-.188,.006,.006)
  tube(p,ivory,s*.058,.137,-.184,.0027,.003)
  screw(p,s*.055,.085,-.186,.005)
  bevel(p,parkerized,.024*s,.125,-.918,.008,.067,.039,.002).rotation.z=-.21*s
 }
 stamp(p,'12   /   76',0,.078,-.187,.062,.014)
}
const ivory=lit(0xcce4bd);ivory.userData.shared=1
function saddle(p){
 bevel(p,parkerized,-.063,-.009,-.347,.026,.136,.335,.007)
 for(let j=0;j<4;j++){
  const x=-.094,z=-.232-j*.077
  cyl(p,shellRed,x,-.024,z,.031,.031,.12,28)
  for(let k=0;k<24;k++){
   const a=PI*k/12
   cyl(p,shellRed,x+.03*Math.sin(a),-.025,z+.03*Math.cos(a),.0013,.0013,.12,4)
  }
  cyl(p,caseHead,x,.053,z,.0325,.0325,.035,32)
  cyl(p,caseHead,x,.071,z,.034,.034,.005,32)
  cyl(p,caseHead,x,.074,z,.029,.029,.002,32)
  cyl(p,ink,x,.076,z,.012,.012,.002,24)
  cyl(p,steel,x,.078,z,.009,.009,.003,20)
  for(const r of [.013,.028])mesh(p,new T.TorusGeometry(r,.0012,5,28),trim,x,.076,z).rotation.x=PI/2
  for(const s of [-1,1])stamp(p,'12',x,.0768,z+s*.02,.026,.012,s===1?0:PI,-PI/2)
  for(const y of [-.033,.001]){
   cyl(p,rubber,x,y,z,.034,.034,.03,28)
   mesh(p,new T.TorusGeometry(.034,.0016,5,24),brown,x,y+.012,z).rotation.x=PI/2
  }
 }
}
function handguard(p){
 bevel(p,parkerized,0,-.002,-.675,.127,.119,.325,.022)
 for(const s of [-1,1]){
  const rail=group(p,s*.048,.04,-.68);rail.rotation.z=-s*.78
  for(let j=-2;j<=2;j++){
   const z=j*.059
   bevel(rail,alloy,0,.006,z,.028,.005,.051,.002)
   bevel(rail,ink,0,.01,z,.024,.006,.047,.003)
   bevel(rail,black,0,.011,z,.013,.005,.038,.002)
  }
  for(let j=0;j<4;j++)bevel(p,ink,s*.063,-.013,-.568-j*.067,.004,.023,.051,.002)
  bevel(p,black,s*.056,.001,-.355,.021,.05,.187,.007)
  bevel(p,alloy,s*.067,.008,-.355,.006,.027,.158,.003)
  for(let j=0;j<7;j++)bevel(p,gunmetal,s*.07,.009,-.291-j*.012,.004,.031,.006,.002)
  for(const z of [-.228,-.437,-.498]){
   cyl(p,steel,s*.058,-.031,z,.009,.009,.012,8).rotation.z=PI/2
   cyl(p,ink,s*.065,-.031,z,.005,.005,.004,6).rotation.z=PI/2
  }
  stamp(p,'STV  5.56   •   0614',s*.058,-.029,-.323,.131,.018,s*PI/2)
 }
 for(const z of [-.852,-.862,-.977])tube(p,parkerized,0,0,z,.032,.008,24)
 bevel(p,black,0,.072,-.792,.074,.018,.062,.005)
 for(const s of [-1,1])bevel(p,black,.029*s,.099,-.79,.01,.045,.029,.004).rotation.z=-s*.31
}
function contour(p,m,path,thickness,x=0){
 const outline=new T.Shape(path.map(([z,y])=>new T.Vector2(z,y)))
 const geo=new T.ExtrudeGeometry(outline,{depth:thickness,bevelThickness:.003,bevelSize:.003,bevelSegments:2})
 geo.translate(0,0,-thickness/2);geo.rotateY(-PI/2)
 mesh(p,geo,m,x)
}
// The stock swings into view during a shove, so use the same complete
// receiver, trigger guard, grip and buttpad as on the armory bench.
function furniture(p,bow,pump){
 const wood=pump||bow
 if(wood){
  contour(p,walnut,[[-.116,.025],[.11,.025],[.21,-.014],[.211,-.136],[.17,-.136],[.105,-.075],[.005,-.066],[-.072,-.097],[-.135,-.069]],.081)
  for(const s of [-1,1])bevel(p,walnut,s*.036,-.015,.043,.017,.047,.148,.008)
 }else{
  // The cheekpiece rides on a round receiver extension. Leave daylight
  // through the lower brace, with a recessed sling socket near the heel.
  tube(p,gunmetal,0,-.007,-.016,.033,.174,32)
  for(const z of [-.054,-.044,-.012,.001])tube(p,black,0,-.007,z,.036,.007,24)
  contour(p,parkerized,[[.011,.029],[.157,.029],[.211,.002],[.211,-.137],
    [.179,-.137],[.161,-.057],[.026,-.052],[.011,-.036]],.077)
  contour(p,black,[[.026,-.042],[.071,-.046],[.195,-.118],[.192,-.14],[.169,-.136],[.035,-.064]],.061)
  bevel(p,rubber,0,.026,.091,.089,.035,.163,.012)
  bevel(p,black,0,-.057,.052,.058,.018,.065,.004)
  for(const s of [-1,1]){
   bevel(p,black,s*.04,-.016,.083,.007,.031,.107,.003)
   for(let j=0;j<6;j++)bevel(p,gunmetal,s*.045,-.015,.044+j*.013,.005,.019,.006,.002).rotation.x=.34
   cyl(p,alloy,s*.042,-.028,.181,.017,.017,.009,24).rotation.z=PI/2
   cyl(p,ink,s*.048,-.028,.181,.011,.011,.005,24).rotation.z=PI/2
  }
 }
 bevel(p,rubber,0,-.074,.217,.093,.146,.026,.008)
 for(let j=0;j<12;j++)box(p,black,0,-.127+j*.01,.231,.077,.004,.004)
 contour(p,black,[[-.13,-.032],[-.331,-.041],[-.327,-.08],[-.262,-.084],[-.208,-.173],[-.141,-.173],[-.132,-.158],[-.166,-.076]],.067)
 for(let j=0;j<6;j++)bevel(p,rubber,0,-.093-.014*j,-.202+.005*j,.073,.009,.074,.004)
 bevel(p,black,0,-.173,-.172,.076,.012,.084,.005)
 for(const s of [-1,1]){
  if(wood){
   cyl(p,parkerized,s*.04,-.062,.123,.016,.016,.009,24).rotation.z=PI/2
   cyl(p,ink,s*.045,-.062,.123,.01,.01,.003,18).rotation.z=PI/2
  }
  bevel(p,black,s*.044,-.087,.174,.007,.021,.043,.003)
  for(let j=0;j<4;j++)box(p,rubber,s*.048,-.087,.16+.009*j,.003,.015,.004)
 }
 const loop=new T.CatmullRomCurve3([new T.Vector3(0,-.062,-.219),new T.Vector3(0,-.123,-.239),new T.Vector3(0,-.121,-.31),new T.Vector3(0,-.056,-.34)])
 mesh(p,new T.TubeGeometry(loop,14,.007,7),black)
 const trigger=new T.CatmullRomCurve3([new T.Vector3(0,-.054,-.274),new T.Vector3(0,-.093,-.283),new T.Vector3(0,-.109,-.272)])
 mesh(p,new T.TubeGeometry(trigger,8,.006,6),steel)
 if(!wood)bevel(p,parkerized,0,-.061,-.412,.104,.072,.154,.01)
 for(const s of [-1,1]){
  if(wood){
   cyl(p,steel,s*.048,-.023,.166,.012,.012,.014,8).rotation.z=PI/2
   cyl(p,ink,s*.056,-.023,.166,.006,.006,.003,6).rotation.z=PI/2
  }
  box(p,parkerized,s*.057,-.016,-.199,.012,.013,.066).rotation.x=-.41
 }
}
// Form the polymer body, ribs and witness window together. The curve stays
// attached to the magazine when the reload animation drops it out of the well.
function rifleMagazine(p){
 bevel(p,black,0,-.013,0,.078,.216,.119,.01)
 for(const y of [-.101,-.032,.034])bevel(p,parkerized,0,y,0,.082,.009,.124,.003)
 bevel(p,rubber,0,-.124,0,.089,.016,.131,.005)
 for(const s of [-1,1]){
  for(const z of [-.047,-.029,.022,.044])bevel(p,parkerized,s*.04,-.039,z,.006,.151,.008,.003)
  bevel(p,rubber,s*.041,-.043,-.005,.005,.121,.03,.002)
  bevel(p,ink,s*.044,-.048,-.005,.003,.084,.017,.001)
  for(let i=0;i<5;i++)bevel(p,i===4?trim:brass,s*.046,-.015-.016*i,-.005,.002,.008,.013,.001)
 }
 p.traverse(o=>{
  if(!o.isMesh)return
  const v=o.geometry.attributes.position
  for(let j=0;j<v.count;j++){
   const d=Math.max(0,-v.getY(j)-o.position.y+.026)
   v.setZ(j,v.getZ(j)-1.18*d*d)
  }
  o.geometry.computeVertexNormals()
 })
 p.rotation.x=.13
}
const shellRed=finish(std(0x701918),'polymer'),caseHead=finish(std(0xb88647,.54,.44))
shellRed.userData.shared=caseHead.userData.shared=1
const rifleExtension=.084
function rifleBarrel(p){
 const tip=-1.041-rifleExtension
 tube(p,gunmetal,0,0,-.662,.054,.34,8)
 tube(p,black,0,.002,-.926,.021,.237,24)
 tube(p,parkerized,0,.002,tip+.115,.027,.021,12)
 tube(p,steel,0,.002,tip+.103,.026,.006,24)
 tube(p,black,0,.002,tip+.055,.022,.103,32)
 for(const z of [.007,.079,.091])tube(p,gunmetal,0,.002,tip+z,.032,.014,32)
 for(let j=0;j<7;j++){
  const a=j*PI*2/7
  const rib=group(p,0,.002,tip+.044)
  rib.rotation.z=a
  bevel(rib,gunmetal,0,.025,0,.013,.013,.062,.003)
 }
 crown(p,.002,tip,.032,.012)
}
// Centre the cylinder above the trigger and just ahead of the recoil shield.
// The closed position is shared by the bench model and the swinging yoke.
const drumZ=-.267
const blued=finish(std(0x29394b)),rosewood=std(0x512b20,.03,.45)
blued.userData.shared=rosewood.userData.shared=1
rosewood.map=walnut.map;rosewood.normalMap=walnut.normalMap
rosewood.color.multiplyScalar(2.5);rosewood.normalScale.setScalar(.23)
function sixShooter(p,mag,hammer,cases){
 // Swept walnut grip with a rounded heel and a narrow waist under the hammer.
 const rings=[[0,.118,.003,.008],[-.014,.119,.029,.033],[-.05,.137,.059,.049],
  [-.087,.144,.059,.051],[-.121,.13,.046,.048],[-.16,.116,.05,.05],
  [-.205,.103,.058,.054],[-.249,.094,.064,.057],[-.263,.093,.064,.056],
  [-.269,.093,.061,.053],[-.269,.093,.001,.001]]
 const grip=new T.PlaneGeometry(1,1,32,rings.length-1),verts=grip.attributes.position
 for(const [i,[y,z,depth,width]] of rings.entries())for(let j=0;j<=32;j++){
  const a=j*PI/16
  verts.setXYZ(i*33+j,Math.sin(a)*width,y,-z+Math.cos(a)*depth)
 }
 grip.computeVertexNormals()
 mesh(p,grip,rosewood)
 // Open top with a rounded recoil shield immediately behind the cylinder.
 contour(p,blued,[[-.181,.039],[-.127,.043],[-.097,.019],[-.097,-.032],
  [-.158,-.059],[-.178,-.11],[-.367,-.11],[-.405,-.072],[-.401,-.009],
  [-.365,.008],[-.365,-.095],[-.17,-.095]],.071)
 tube(p,blued,0,-.022,-.158,.078,.021,48)
 tube(p,steel,0,-.022,-.168,.074,.004,48)
 for(const s of [-1,1]){
  screw(p,.054*s,-.177,-.112,.006,s)
  screw(p,.039*s,-.061,-.386,.008,s)
  screw(p,.04*s,-.013,-.128,.007,s)
  bevel(p,steel,s*.039,-.095,-.269,.005,.006,.17)
 }
 const curve=(mat,pts,r)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(
  pts.map(([z,y])=>new T.Vector3(0,y,z))),28,r,12),mat)
 curve(trim,[[-.185,-.102],[-.213,-.153],[-.272,-.161],[-.319,-.143],[-.326,-.103]],.008)
 curve(steel,[[-.266,-.101],[-.245,-.13],[-.253,-.148]],.006)
 // Cut six rounded flutes into the cylinder wall, fading out at both rims.
 const drum=new T.CylinderGeometry(.082,.082,.182,96,18,true).rotateX(PI/2)
 const v=drum.attributes.position
 for(let i=0;i<v.count;i++){
  const a=Math.atan2(v.getX(i),v.getY(i)),z=v.getZ(i)
  const cut=T.MathUtils.smoothstep(-Math.cos(6*a),-.08,1)*(1-T.MathUtils.smoothstep(Math.abs(z+.009),.044,.074))
  v.setXYZ(i,v.getX(i)*(1-.153*cut),v.getY(i)*(1-.153*cut),z)
 }
 drum.computeVertexNormals()
 mesh(mag,drum,blued)
 for(const s of [-1,1]){
  tube(mag,gunmetal,0,0,.09*s,.082,.006,64)
  tube(mag,blued,0,0,.084*s,.0825,.004,64)
 }
 for(let i=0;i<6;i++){
  const a=i*PI/3,x=Math.sin(a),y=Math.cos(a)
  for(const end of [-1,1])tube(mag,ink,x*.052,y*.052,.093*end,.021,.003)
  const head=group(mag,x*.052,y*.052,.095)
  tube(head,brass,0,0,0,.018,.003)
  tube(head,steel,0,0,.002,.007,.002)
  cases.push(head)
  bevel(mag,ink,x*.082,y*.082,.057,.015,.002,.022,.001).rotation.z=-a
 }
 tube(mag,steel,0,0,.094,.014,.008,6)
 mag.position.set(0,-.022,drumZ)
 // Flat octagonal facets, a narrow front blade and a short underlever.
 const barrel=tube(p,blued,0,.03,-.581,.039,.43,8)
 barrel.geometry.rotateY(PI/8)
 barrel.geometry=barrel.geometry.toNonIndexed()
 barrel.geometry.computeVertexNormals()
 for(const s of [-1,1]){
  bevel(p,steel,s*.015,.0655,-.581,.0015,.001,.42,.0005)
  bevel(p,gunmetal,.037*s,-.008,-.414,.006,.056,.083)
  screw(p,s*.041,-.017,-.427,.006,s)
 }
 tube(p,blued,0,-.023,-.503,.015,.211,24)
 tube(p,steel,0,-.023,-.595,.009,.059)
 bevel(p,blued,0,-.017,-.623,.024,.031,.024,.006)
 hammer.position.set(0,.017,-.144)
 contour(hammer,alloy,[[-.022,-.036],[-.017,.027],[.01,.042],[.031,.048],
  [.053,.074],[.067,.072],[.051,.04],[.023,.014],[.012,-.026]],.016)
 for(let j=0;j<6;j++)box(hammer,gunmetal,0,.074-j*.004,.06-j*.003,.022,.002,.004)
 contour(p,alloy,[[-.775,.065],[-.765,.081],[-.756,.081],[-.755,.065]],.005)
 crown(p,.03,-.796,.036,.016)
}
function compactArm(p,mag,slide,revolver,rack,cases){
 if(revolver)sixShooter(p,mag,slide,cases)
 else{
  furniture(p,false,false)
  bevel(p,parkerized,0,0,-.173,.105,.12,.23,.016)
  bevel(p,gunmetal,0,.057,-.354,.096,.035,.424,.006)
  bevel(p,parkerized,0,0,-.416,.101,.128,.319,.017)
  bevel(mag,steel,0,-.058,0,.065,.302,.09,.006)
  bevel(mag,black,0,-.21,0,.078,.02,.104,.005)
  for(const s of [-1,1]){
   for(let i=0;i<6;i++)box(mag,ink,s*.033,-.074-.022*i,.013,.003,.011,.013)
   bevel(p,steel,s*.05,.016,-.401,.012,.035,.225)
  }
  bevel(slide,brass,-.079,.025,-.385,.074,.019,.023)
  tube(p,gunmetal,0,.002,-.66,.052,.214,24)
  for(let i=0;i<9;i++){
   const a=i*PI*2/9
   for(let j=0;j<4;j++)tube(p,ink,.052*Math.sin(a),.002+.052*Math.cos(a),-.603-.043*j,.009,.029,8)
  }
  tube(p,steel,0,.002,-.772,.042,.079)
  tube(p,brass,0,.002,-.795,.043,.009)
  crown(p,.002,-.813,.04,.014)
  reflex(p)
  if(!rack)lens(p.parent,true)
 }
}
// Keep fine silhouette details in the static batch. Only the bolt face,
// extractor, hammer and cylinder move with their respective actions.
function machining(p,slide,mag,id){
 if(id===3)return
 const bow=id===1,pump=id===2,smg=id===4
 const width=pump?.064:smg?.058:.061
 for(const s of [-1,1]){
  for(const z of [-.177,-.466])screw(p,s*width,.005,z,.008,s)
  // Stacked rear sight base with a witness line and recessed adjuster.
  const y=smg?.061:.057
  bevel(p,gunmetal,s*.042,y,-.172,.023,.017,.045,.004)
  screw(p,s*.042,y,-.149,.005)
  box(p,trim,s*.042,y+.0088,-.165,.002,.0008,.021)
 }
 if(bow){
  for(const s of [-1,1]){
   const x=.47*s
   cyl(p,brass,x,.117,-.54,.021,.026,.01,32)
   cyl(p,ink,x,.123,-.54,.014,.014,.003,24)
   cyl(p,steel,x,.126,-.54,.011,.011,.005,6)
   for(let i=0;i<16;i++){
    const a=i*PI/8
    box(p,i%4?alloy:trim,x+.042*Math.sin(a),.116,-.54+.042*Math.cos(a),.002,.002,.009).rotation.y=a
   }
   for(let j=0;j<4;j++)bevel(p,brass,s*.043,.052,-.724-j*.029,.012,.017,.007,.003)
   tube(p,steel,s*.017,.06,-.636,.004,.419)
   bevel(p,alloy,.038*s,.065,-.352,.012,.024,.099,.004)
   screw(p,.038*s,.066,-.301,.004)
  }
  return
 }
 // Right-side breech, steel bolt and extractor lip. Keep the bolt within
 // the guide rail at full travel. The charging latch is on the left.
 const x=pump?.066:smg?.059:.072
 bevel(p,gunmetal,x,.009,-.351,.013,.057,.208,.006)
 bevel(p,ink,x+.007,.009,-.351,.004,.04,.186)
 bevel(slide,steel,x+.01,.008,-.397,.008,.034,.088,.003)
 bevel(slide,trim,x+.015,.012,-.434,.003,.017,.011,.0015)
 for(let j=0;j<5;j++)box(slide,gunmetal,x+.014,.007,-.382-j*.007,.0015,.028,.002).rotation.x=-.25
 for(const z of [-.45,-.252])screw(p,x+.005,.007,z,.005,1)
 if(pump){
  for(const s of [-1,1]){
   tube(slide,steel,s*.042,-.042,-.582,.006,.208)
   for(let j=0;j<9;j++)box(p,trim,s*.047,.067,-.428-j*.012,.008,.002,.002)
  }
 }else{
  const side=smg?-.06:-.071
  cyl(p,alloy,side,.005,-.214,.016,.019,.013,32).rotation.z=PI/2
  cyl(p,black,side-.008,.005,-.214,.013,.013,.007,24).rotation.z=PI/2
  bevel(p,steel,side-.014,-.004,-.21,.005,.035,.01,.002).rotation.x=-.53
  box(p,red,side-.017,-.012,-.206,.002,.007,.003)
  for(let j=0;j<6;j++)bevel(slide,gunmetal,smg?-.109:-.094,.026,-.395+j*.004,.004,.023,.002,.001)
  if(smg){
   stamp(p,'M–9   /   036',-.052,-.026,-.351,.13,.02,-PI/2)
   for(let j=0;j<8;j++)tube(p,alloy,0,.002,-.76+j*.021,.053,.003,32)
   for(const s of [-1,1])bevel(mag,black,.033*s,-.067,-.023,.004,.241,.014)
  }
 }
}
function secondMod(part,id){
 if(id===0){
  tube(part,black,0,-.193,-.4,.142,.147,32)
  for(const z of [-.479,-.323]){
   tube(part,steel,0,-.193,z,.133,.012,32)
   tube(part,black,0,-.193,z,.114,.019,32)
   tube(part,brass,0,-.193,z,.029,.023)
  }
 }else if(id===1){
  for(const s of [-1,1]){
   line(part,steel,[s*.05,.08,-.84],[s*.33,.103,-.77],.016)
   line(part,steel,[s*.33,.103,-.77],[s*.465,.128,-.545],.016)
   tube(part,brass,s*.335,.104,-.769,.023,.032)
  }
 }else if(id===2){
  tube(part,steel,0,.029,-1.11,.038,.078)
  tube(part,brass,0,.029,-1.145,.039,.017)
  crown(part,.029,-1.154,.038,.017)
 }else if(id===3){
  bevel(part,steel,0,.064,-.102,.058,.009,.021)
  for(const s of [-1,1])bevel(part,alloy,.047*s,-.012,-.137,.011,.054,.046,.005)
 }else{
  for(const s of [-1,1]){
   line(part,steel,[s*.064,-.038,-.22],[s*.064,-.083,.184],.012)
   bevel(part,gunmetal,s*.057,-.053,.14,.025,.083,.156,.009)
  }
  bevel(part,brass,0,-.153,-.578,.053,.157,.05,.009).rotation.x=.26
 }
}
export function weapon(parent,bow,shotgun=false,rack=false,id=bow?1:shotgun?2:0){
 let g=group(parent),p=group(g),body=bow?walnut:parkerized
 const magazine=group(g,0,-.126,-.41),support=group(g,-.044,-.078,-.59),bolt=group(g),slide=group(g)
 const cases=[],strings=[],attachment=group(g),spares=[],alt=group(g)
 const revolver=id===3,short=id>=3
 secondMod(alt,id);alt.name='Alternate';alt.visible=false
 p.name='Receiver'
 // Keep the optional hardware separate from the batched weapon. Each
 // crossbow reserve bolt disappears from its rail as it feeds the string.
 if(short){
  const y=revolver?.03:.002,z=revolver?-.891:-.978
  tube(attachment,revolver?blued:black,0,y,(z-.79)/2,.048,-z-.79,24)
  for(let j=0;j<4;j++)tube(attachment,steel,0,y,z+.019+j*.018,.049,.007)
  crown(attachment,y,z,.048,revolver?.019:.012)
 }else if(bow){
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
  crown(attachment,.029,-1.1545,.042,.026)
  tube(attachment,steel,0,.029,-1.112,.042,.085,24)
  for(let i=0;i<3;i++)tube(attachment,black,0,.029,-1.09-i*.019,.043,.009,24)
  for(let i=0;i<4;i++)cyl(attachment,alloy,-.071,.026,-.232-i*.077,.023,.023,.023)
 }else{
  attachment.position.z=-rifleExtension
  crown(attachment,.002,-1.259,.047,.012)
  tube(attachment,black,0,.002,-1.117,.047,.284,28)
  tube(attachment,steel,0,.002,-.989,.049,.022,20)
  for(let j=0;j<9;j++)tube(attachment,gunmetal,0,.002,-1.035-j*.023,.048,.011,24)
  tube(attachment,brass,0,.002,-1.226,.048,.004,24)
 }
 attachment.visible=false
 if(short)compactArm(p,magazine,slide,revolver,rack,cases)
 else{
 bevel(p,body,0,0,-.32,.094,.103,.46,.012)
 box(p,black,0,-.045,-.348,.1,.045,.41)
 furniture(p,bow,shotgun)
 if(!bow&&!shotgun){
 rifleMagazine(magazine)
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
  saddle(p)
  crown(p,.029,-1.088,.032,.023)
  bevel(p,walnut,0,-.021,-.13,.106,.13,.218,.018)
  bevel(p,gunmetal,0,.006,-.37,.122,.122,.405,.014)
  tube(p,gunmetal,0,.029,-.803,.037,.56,24)
  tube(p,black,0,-.045,-.766,.031,.46,20)
  tube(p,steel,0,.029,-1.052,.041,.046)
  tube(p,black,0,.029,-1.081,.032,.014)
  for(let j=0;j<6;j++)tube(p,black,0,.029,-.968-j*.012,.038,.006)
  bevel(slide,walnut,0,-.048,-.736,.108,.083,.302,.022)
  for(let j=0;j<11;j++)bevel(slide,brown,0,-.052,-.627-j*.021,.114,.083,.01,.004)
  for(const s of [-1,1]){
   bevel(p,parkerized,s*.052,.048,-.391,.021,.036,.348,.01)
   for(let i=0;i<6;i++)box(p,steel,s*.046,.067,-.262-.013*i,.014,.002,.004)
  }
  for(let i=0;i<2;i++)tube(slide,black,0,-.047,-.598-i*.275,.061,.012,24)
  bevel(p,black,0,.088,-.917,.022,.062,.029)
  oval(p,red,0,.117,-.918,.006,.006,.007)
 }else if(!bow){
 handguard(p)
 rifleBarrel(p)
 for(let i=0;i<13;i++){
 box(p,black,0,.028,-.51-i*.024,.099,.016,.014)
 for(let s of [-1,1])box(p,ink,.051*s,-.004,-.51-i*.024,.01,.023,.014)
 }
 box(p,gunmetal,0,.06,-.8,.026,.093,.028)
 }else{
 cams(p)
 bevel(p,walnut,0,-.021,-.605,.091,.066,.218,.021)
 for(let i=0;i<8;i++)bevel(p,brown,0,-.028,-.526-i*.022,.094,.06,.007,.003)
 box(p,black,0,.032,-.575,.074,.053,.69)
 for(let s of [-1,1]){
 let pts=[[s*.02,.033,-.86],[s*.16,.04,-.884],[s*.34,.059,-.78],[s*.45,.083,-.60],[s*.47,.096,-.54]]
 for(let i=0;i<4;i++){line(p,black,pts[i],pts[i+1],.028,.021,8);line(p,walnut,pts[i].map((v,j)=>j===1?v+.014:v),pts[i+1].map((v,j)=>j===1?v+.014:v),.019,.014,8)}
 const string=line(g,steel,[s*.47,.099,-.5],[0,.076,-.24],.003)
 strings.push({string,s})
 line(p,black,[s*.49,.09,-.555],[0,.064,-.84],.004)
 }
 tube(bolt,parkerized,0,.076,-.584,.008,.725)
 for(let j=0;j<3;j++)tube(bolt,trim,0,.076,-.83+j*.025,.009,.008)
 for(let s of [-1,1])box(bolt,shellRed,.009*s,.08,-.32,.002,.033,.094).rotation.z=-s*.6
 cyl(bolt,steel,0,.076,-.966,0,.021,.083,4).rotation.x=-PI/2
 }
 for(const s of [-1,1]){
  bevel(p,parkerized,s*.034,.053,-.465,.013,.018,.661,.004)
  for(let i=0;i<30;i++)bevel(p,black,s*.032,.065,-.186-.02*i,.024,.012,.013,.002)
 }
 if(shotgun)ghostSight(p)
 else{
  if(bow)reflex(p)
  else optic(p)
  if(!rack)lens(g,bow)
 }
 bevel(p,gunmetal,0,.006,-.13,.105,.106,.13,.018)
 bevel(p,black,0,.052,-.135,.124,.017,.102,.005)
 for(let k=0;k<7;k++)bevel(p,parkerized,0,.064,-.093-k*.014,.093,.013,.009,.002)
 for(const s of [-1,1]){
  bevel(p,black,s*.058,.039,-.118,.02,.043,.098,.007)
  for(let i=0;i<5;i++)box(p,alloy,s*.067,.04,-.082-.016*i,.004,.025,.005)
 }
 stamp(p,shotgun?'V–12':bow?'V–09':'V–56',0,.071,-.124,.044,.011,0,-PI/2)
 bevel(p,black,0,.009,-.062,.083,.079,.016,.012)
 for(let s of [-1,1]){
  bevel(p,gunmetal,s*.051,.036,-.104,.023,.022,.075)
  screw(p,s*.034,.029,-.054,.005)
  for(let k=0;k<6;k++)box(p,ink,s*.059,.014,-.148-k*.013,.006,.026,.005).rotation.x=-.15
 }
 if(!bow&&!shotgun){
  tube(p,parkerized,-.074,.012,-.685,.025,.186)
  for(let j=0;j<17;j++){
   const a=j*2*PI/17
   box(p,black,-.074+.025*Math.cos(a),.012+.025*Math.sin(a),-.703,.004,.004,.068).rotation.z=a
  }
  for(const z of [-.76,-.747,-.654])tube(p,alloy,-.074,.012,z,.027,.006,24)
  tube(p,alloy,-.074,.012,-.587,.026,.019)
  tube(p,rubber,-.074,.012,-.575,.021,.014)
  for(let i=0;i<8;i++)tube(p,gunmetal,-.074,.012,-.65-i*.01,.026,.005)
  const wire=new T.CatmullRomCurve3([new T.Vector3(-.074,.012,-.567),new T.Vector3(-.083,.018,-.53),new T.Vector3(-.065,.042,-.48),new T.Vector3(-.039,.059,-.443)])
  mesh(p,new T.TubeGeometry(wire,16,.004,6),rubber)
 }
 }
 machining(p,slide,magazine,id)
 if(rack){
  alt.removeFromParent();compact(alt)
  attachment.removeFromParent()
  compact(g);compact(attachment);g.add(attachment,alt);attachment.name='Modification'
  return g
 }
 for(const head of cases)head.removeFromParent()
 for(const part of [p,magazine,slide,bolt,attachment,alt]){
  if(part===attachment&&bow)continue
  compact(part)
 }
 const yoke=revolver?group(g,-.045,-.101,drumZ-.101):null
 if(revolver){
  magazine.add(...cases)
  bevel(yoke,blued,.0225,.0395,0,.026,.112,.026,.007).rotation.z=-.518
  tube(yoke,steel,.045,.079,0,.014,.045)
  tube(yoke,gunmetal,0,0,0,.015,.041)
  compact(yoke)
 }
 const leftHand=glove(support,'support'),rightHand=glove(g,revolver?'pistol':'trigger')
 rightHand.position.set(0,revolver?-.17:-.134,revolver?-.119:-.18)
 const leftArm=forearm(support,-.063,-.029,.055,true)
 const rightArm=forearm(g,.039,rightHand.position.y-.004,rightHand.position.z+.064,false)
 function arms(amount){leftArm(amount);rightArm(amount)}
 let dot=oval(g,red,0,.142,-.204,.00125,.00125,.00125)
 red.color.setRGB(4,.095,.008)
 const halo=mesh(g,new T.RingGeometry(.0051,.0056,40),new T.MeshBasicMaterial({color:0xff3c15,transparent:true,opacity:.62}),0,.142,-.204)
 const glint=glow(g,0,.142,-.202,0xff3213,.016,.016,.53)
 if(revolver)dot.position.y=halo.position.y=glint.position.y=.096
 const flash=group(g,0,revolver?.03:shotgun?.029:.002,0)
 flash.visible=false
 const {flashRoll,flashLife}=bow?{flashRoll(){},flashLife(){}}:ignition(flash,id)
 function fitAttachment(enabled){
  attachment.visible=enabled===true;alt.visible=enabled===2
  if(bow)flash.position.set(0,.076,-.96)
  else if(short)flash.position.z=revolver?(attachment.visible?-.906:-.811):(attachment.visible?-.993:-.828)
  else if(!bow)flash.position.z=shotgun?(enabled?-1.17:-1.104):(attachment.visible?-1.274:-1.056)-rifleExtension
 }
 fitAttachment(false)
 const a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0)
 function cycle(progress,kick,loaded){
  const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
  const reach=smooth(.02,.19,progress)*(1-smooth(.77,.98,progress))
  const pull=smooth(.19,.39,progress)*(1-smooth(.52,.71,progress))
  const rack=smooth(.74,.84,progress)*(1-smooth(.84,.92,progress))
  magazine.rotation.x=.13+pull*.17
  magazine.position.set(-pull*.052,-.126-pull*.287,-.41+pull*.041)
  // Roll the supporting palm from the horizontal fore-end to the
  // upright magazine. Open on the way over and close before extraction.
  const release=Math.sin(PI*reach)
  const boxMag=(id===0&&!alt.visible)||id===4
  leftHand.scale.x=1-(boxMag?.125*reach:0)
  leftHand.morphTargetInfluences[0]=release
  rightHand.morphTargetInfluences[0]=Math.min(1,kick*.9)
  support.rotation.set(reach*(PI*.5+magazine.rotation.x),0,-.09*(1-reach),'YXZ')
  // Follow the magazine frame, including its sideways sweep during a swap.
  a.set(0,id===4?-.081:-.04,0).applyQuaternion(magazine.quaternion).add(magazine.position)
  if(id===0&&alt.visible)a.set(-.127,-.224,-.4).add(alt.position)
  support.position.set(0,-.003,-.61).lerp(a,reach)
  support.position.x-=.063*release
  support.position.y-=.062*release
  support.scale.setScalar((id===4?.86:1)*(1-.08*reach))
  if(bow){
   const nock=loaded?-.32:-.81+.57*smooth(.13,.7,progress)
   support.position.set(-.105*release-.047*reach,-.003+.085*reach,-.59+(nock+.59)*reach)
   support.rotation.set(0,0,-.05+reach*PI)
   support.scale.setScalar(.83-.16*reach)
  }
  if(revolver){
   yoke.rotation.z=pull*1.95
   magazine.position.set(.045,.079,0).applyQuaternion(yoke.quaternion)
   magazine.position.add(yoke.position);magazine.position.z=drumZ
   const insert=smooth(.475,.545,progress)
   for(const [i,head] of cases.entries()){
    head.visible=progress<.385||i>=6-item.rounds||insert>0
    head.position.z=.095+(i<6-item.rounds&&insert>0?.054*(1-insert):0)
   }
   magazine.rotation.set(0,0,(6-item.rounds-Math.min(1,kick*.66))*PI/3+pull*PI)
   // Cup the firing hand, then follow the cylinder out to the left.
   support.position.set(-.001-.029*reach-.088*pull,-.198+.034*reach+.049*pull,-.112-.049*reach-.009*pull)
   support.rotation.set(1.31+.23*reach,0,-.14-.18*pull,'YXZ')
   support.scale.setScalar(1.06-.24*reach)
   leftHand.morphTargetInfluences[0]=.23+.48*release+.18*pull
   slide.rotation.x=.58*Math.min(1,kick*.5+.45*pull)
  }else slide.position.z=.081*Math.min(1,kick*1.32)+.09*rack
  if(id===0){
   magazine.visible=!alt.visible
   alt.position.set(-pull*.052,-pull*.287,pull*.041)
  }
  if(shotgun){
   const action=Math.sin(Math.PI*Math.min(1,Math.max(0,(item.pump-.08)/.43)))
   slide.position.z=.134*action+.065*rack
   support.position.set(-.077*release,-.042-.069*reach,-.724+slide.position.z+.329*reach)
   support.rotation.x=reach*.22
   support.scale.setScalar(.89-.12*reach)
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
 function setTracked(active){
  support.visible=rightArm.sleeve.visible=!active
  rightHand.visible=magazine.visible=true
 }
 const item={g,arms,leftHand,rightHand,revolver,cases,setTracked,fitAttachment,attachment,spares,feed:0,rounds:0,flash,flashLife,flashRoll,cycle,magazine,slide,support,bolt,dot,halo,bow,glint,shotgun,pump:0}
 return item
}
brown.normalMap=tex('leather-n.webp',false);brown.normalScale.setScalar(.38)

// A separate foreground rig lets the hunter swing the stake while the
// carried firearm is lowered, with the grip anchored to the right wrist.
export function stakeRig(parent){
 const g=group(parent),oak=std(0xbd7543,.02,.62)
 oak.map=tex('wood_table_001.jpg');oak.color.multiplyScalar(4.2)
 const handle=cyl(g,oak,0,.033,0,.035,.041,.39,10)
 handle.rotation.x=-.32
 line(g,oak,[0,.202,-.056],[0,.413,-.144],.035,.001,10)
 for(const y of [-.136,.075,.092,.139])cyl(g,brass,0,y,-.33*y,.04,.041,.014,12).rotation.x=-.32
 for(let i=0;i<7;i++)cyl(g,brown,0,-.109+i*.026,.036-i*.0085,.039,.041,.023,12).rotation.x=-.32
 compact(g);g.visible=false
 const fist=glove(g,'stake')
 fist.rotation.x=-.32;fist.scale.set(.89,1,.84)
 const sleeve=forearm(g,.035,.009,.053,false)
 return {g,pose(t){
  g.visible=t>0
  const wind=T.MathUtils.smoothstep(t,0,.29),thrust=T.MathUtils.smoothstep(t,.28,.57),exit=T.MathUtils.smoothstep(t,.61,1)
  g.rotation.set(-.95-.58*wind-.4*thrust+.48*exit,-.19+.4*thrust,-.37+.42*wind)
  g.position.set(.30-.23*thrust+.27*exit,-.48+.76*wind+.014*thrust-.68*exit,-.5+.17*wind-.51*thrust+.42*exit)
  sleeve(thrust)
 }}
}

// The ferrule and hooked handle are the visible half of a walking stick.
// A hollow-ground blade emerges from the collar when the shaft is shed.
export function caneBlade(parent){
 const g=group(parent)
 const sections=[[.118,1],[.185,1],[.211,.88],[.785,.65],[.913,.46],[1.006,.005]]
 const bevels=[[-.025,0],[-.018,.004],[-.004,.007],[0,.0044],[.004,.007],[.018,.004],[.025,0]]
 const edge=std(0xd8e7ff,.57,.26),flat=finish(std(0x8291a4)),groove=std(0x36465c,.51,.39)
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const points=[],uv=[],indices=[]
  for(const [y,s] of sections){
   const k=points.length/3
   for(const [x,z] of bevels.slice(i,i+2)){
    points.push(side*x*s,y,side*z*s);uv.push(.5+x*4,y*3)
   }
   if(k)indices.push(k-2,k-1,k,k,k-1,k+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  mesh(g,geo,i===0||i===5?edge:i===2||i===3?groove:flat)
 }
 const arc=(material,r,...points)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),32,r,12),material)
 arc(walnut,.028,[0,-.1,0],[0,-.149,0],[.031,-.19,0],[.087,-.195,0],[.121,-.159,0])
 oval(g,brass,.121,-.159,0,.03,.029,.03)
 cyl(g,rubber,0,-.005,0,.036,.032,.223,32)
 for(let i=0;i<10;i++)cyl(g,brown,0,-.091+i*.019,0,.037,.036,.004,32).rotation.z=-.14
 for(const [y,r,h] of [[-.12,.034,.027],[-.101,.038,.005],[.088,.041,.009],[.106,.044,.018],[.13,.037,.019],[.153,.032,.006]])
  cyl(g,brass,0,y,0,r*.94,r,h,32)
 cyl(g,gunmetal,0,.127,0,.031,.042,.057,32)
 for(const s of [-1,1]){
  arc(brass,.007,[0,.116,0],[s*.057,.12,0],[s*.095,.103,0],[s*.109,.124,0])
  oval(g,brass,s*.109,.124,0,.01,.014,.01)
  oval(g,brass,0,.117,s*.041,.022,.022,.009)
  oval(g,shellRed,0,.117,s*.048,.014,.014,.006)
  for(const d of [-1,1]){
   line(g,brass,[0,.16,s*.006],[d*.011,.201,s*.006],.0016)
   line(g,brass,[d*.011,.201,s*.006],[0,.25,s*.005],.0016)
  }
  line(g,brass,[0,.18,s*.006],[0,.4,s*.0045],.0018,.0003)
 }
 compact(g)
 return g
}

// Trace the cutting edge in view space. Bake the arc once, then fade a
// short section behind the blade, even if frames miss the centre beat.
const handX=u=>.406-.755*u,handZ=u=>-.525-.205*Math.sin(PI*u)
const wristY=-.168
const cutAngle=u=>halfArc*(2*u-1)
function bladeTrail(root){
 const steps=40,points=[],colors=[],indices=[]
 for(let i=0;i<=steps;i++){
  const u=i/steps,a=cutAngle(u)
  for(const r of [.23,.86,.975,1]){
   const reach=r*Math.cos(cant)
   points.push(handX(u)-reach*Math.sin(a),wristY+r*Math.sin(cant),handZ(u)-reach*Math.cos(a))
   colors.push(.74,.86,1,0)
  }
  if(i)for(let j=0;j<3;j++){
   const k=4*i+j
   indices.push(k-4,k,k+1,k-4,k+1,k-3)
  }
 }
 const geo=new T.BufferGeometry(),rgba=new T.Float32BufferAttribute(colors,4)
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',rgba);geo.setIndex(indices)
 const trail=mesh(root,geo,new T.MeshBasicMaterial({transparent:true,vertexColors:true,
  blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
 trail.visible=false
 let previousFit=1
 return (age,fit,offset)=>{
  trail.visible=age>0&&age<sweepTime+.085
  if(!trail.visible)return
  trail.position.y=offset
  const u=sweepProgress(age),tail=sweepProgress(age-.085)
  // The grip is inset on narrow screens. Keep the blade length intact.
  for(let i=0;i<=steps;i++){
   const phase=i/steps
   const fade=phase<=u?Math.max(0,(phase-tail)/.36):0
   const k=4*i
   rgba.setW(k+1,.12*fade);rgba.setW(k+2,.47*fade)
   if(fit!==previousFit)for(let j=k;j<k+4;j++)geo.attributes.position.setX(j,points[j*3]+(fit-1)*handX(phase))
  }
  rgba.needsUpdate=true
  if(fit!==previousFit){geo.attributes.position.needsUpdate=true;previousFit=fit}
 }
}

export function caneRig(parent){
 const root=group(parent),g=group(root),blade=caneBlade(g),fist=glove(g,'stake')
 fist.scale.set(.89,1,.84)
 const sleeve=forearm(g,.035,.009,.053,false),trail=bladeTrail(root)
 root.visible=false
 let guard=0
 const {smoothstep:ease,lerp}=T.MathUtils
 return {g:root,pose(c,dt,stride,swap,aspect,clock,motion){
  guard+=((c.blocking?1:0)-guard)*(1-Math.exp(-dt*24))
  const t=c.age,draw=ease(swap,0,.32),dip=motion?stride.dip:0
  const jab=c.action==='poke'?ease(t,0,.086)*(1-ease(t,.1,.31)):0
  const sweeping=c.action==='sweep',u=sweeping?sweepProgress(t):0
  const weight=sweeping?1-ease(t,sweepTime+.04,recovery.sweep):ease(c.hold,.07,windup)
  // Drop the wrist on recovery so the return doesn't read as a second cut.
  const lower=sweeping?4*weight*(1-weight):0
  const impact=Math.sin(PI*c.impact/.24)*(c.impact/.24)
  const shove=c.shove?Math.sin(PI*c.shove/.44):0
  const bob=motion?.009*Math.sin(stride.bob)+.004*Math.sin(clock*2.1):0
  const fit=Math.min(1,aspect/.99),offset=bob-.39*draw-.09*dip
  g.position.set(fit*lerp(.25-.21*jab-.016*guard-.06*dip*stride.side,handX(u),weight),
   lerp(-.215+.177*jab+.123*guard,wristY,weight)+offset-.17*lower,
   lerp(-.51-.4*jab-.16*shove+.125*impact,handZ(u),weight))
  // At -90 degrees around X the blade's local Y sweeps in the XZ plane.
  g.rotation.set(lerp(-1.04-.49*jab+.85*guard-.8*draw,-PI/2,weight)-.43*lower,
   lerp(-.012-.49*guard,0,weight),lerp(.11-.07*jab+1.29*guard+.23*dip-.27*impact,cutAngle(u),weight))
  // Keep the tip above the knuckles at a constant height across the cut.
  if(weight)g.rotateX(cant*weight)
  blade.rotation.y=lerp(.46-.93*guard+.41*jab,.23,weight)
  trail(sweeping&&motion?t:0,fit,offset)
  sleeve(jab+shove)
 }}
}
