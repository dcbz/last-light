import {scorch} from './scorch.js'
import {BACK,BRACE,SIT,SPRAWL} from './thrall-rest.js'
import {thrallBatches} from './thrall-batches.js'
import * as T from './three.js'
import {staggerPose,staggerFoot,staggerArms} from './stagger.js'
import {reach as solveLimb} from './motion.js'
import {tex,pool} from './scene.js'
import {mergeGeometries} from './merge.js'

const {sin,cos,PI,max,min}=Math
const clamp=T.MathUtils.clamp
// Sections run top to bottom. Wrap the front of each piece over a patch of
// skin or cloth, folding the texture back on itself behind the body.
function form(rows,tile=1,n=10,rag=0){
 const geo=new T.PlaneGeometry(1,1,n,rows.length-1)
 const {position:p,uv}=geo.attributes
 for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
  const index=j*(n+1)+i,[y,w,d,z=0,x=0]=rows[j],a=2*PI*i/n-PI,v=j/(rows.length-1)
  const fray=rag*v**5*(.45+.46*cos(7*a)+.22*sin(5*a))
  const pleat=rag*.065*sin(11*a+v)
  p.setXYZ(index,x+(w+pleat)*sin(a),y-fray,z+(d+pleat)*cos(a))
  uv.setXY(index,.5*(tile%2+.5+.46*sin(a)),1-.5*(Math.floor(tile/2)+.035+.93*v))
 }
 geo.computeVertexNormals()
 return geo
}
// The front and rear have separate UV islands. Keep the stitching and
// hollow sockets only on the front, and carry creases around the crown.
function shroud(style){
 const rows=[[.171,0,0,-.03],[.152,.088,.084,-.025],[.113,.113,.118,-.012],
  [.069,.121,.132,0],[.04,.12,.13,0],[.015,.119,.131,0],[-.02,.112,.133,.002],
  [-.067,.106,.119,.004],[-.116,.096,.098,.008],[-.148,.079,.077,.003],[-.188,.103,.098,-.011],[-.241,.158,.152,-.041]]
 const parts=[]
 for(const rear of [false,true]){
  const n=14,g=new T.PlaneGeometry(1,1,n,rows.length-1),{position:p,uv}=g.attributes
  for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
   const [y,w,d,z]=rows[j],k=j*(n+1)+i,u=i/n,a=(u-.5)*PI+(rear?PI:0)
   const x=sin(a),f=cos(a),crown=max(0,(y-.082)*11)
   const fold=j===0?0:.003*sin(13*a+style+6*y)+.002*cos(7*a-12*y)
   const socket=.026*Math.exp(-(((Math.abs(x)-.45)*7)**2+((y-.04)*47)**2))
   const ridge=.019*Math.exp(-((x*5)**2+(y*14)**2))
   p.setXYZ(k,(w+fold)*x+crown*(style===1?.047:-.018),
    j===0?y:y-.023*crown*Math.abs(x)+.008*sin(4*a+style)*crown-(j===11?.043*(.5+.5*sin(9*a)):0),
    z+(d+fold)*f+max(0,f)*(ridge-socket))
   const v=clamp((.183-y)/.332,.025,.972)
   uv.setXY(k,rear?.75+.225*x:.25+.236*x,1-.5*v)
  }
  g.computeVertexNormals();parts.push(g)
 }
 return mergeGeometries(parts)
}
// A strip of cloth pulled around the lower half of the sack. Keep the
// top edge clear of the eye holes even on the narrower heads.
function wrap(){
 const g=new T.PlaneGeometry(1,1,28,7),{position:p,uv}=g.attributes
 for(let j=0;j<8;j++)for(let i=0;i<=28;i++){
  const a=i/14*PI-PI,v=j/7,k=j*29+i
  const r=.13-.013*v+.003*cos(v*16+a*2)
  p.setXYZ(k,r*sin(a),-.016-.085*v+.019*sin(a)+.005*cos(3*a+v),r*1.15*cos(a)+.008)
  uv.setXY(k,.75+.222*sin(a),.806-v*.132)
 }
 g.computeVertexNormals()
 return g
}
// All five costumes share the shroud atlas. Bake the trim colours into each
// variant so a lens, beak or antler never costs an extra draw per runner.
function dyed(g,color,strength=1,metal=0){
 const c=new T.Color(color).multiplyScalar(strength),n=g.attributes.position.count
 const colors=new T.BufferAttribute(new Float32Array(n*3),3)
 for(let i=0;i<n;i++)colors.setXYZ(i,c.r,c.g,c.b)
 g.setAttribute('trim',new T.BufferAttribute(new Float32Array(n).fill(metal),1))
 return g.setAttribute('color',colors)
}
function headdress(type){
 const parts=[]
 const add=(g,tint=0xffffff,power=1,metal=type===2?1:0)=>parts.push(dyed(g,tint,power,metal))
 const oval=(x,y,z,w,h,d)=>new T.SphereGeometry(1,8,5).scale(w,h,d).translate(x,y,z)
 if(type===0){
  // Linen scavenger. A bloodstained gag over the old stitched sack.
  add(shroud(0));add(wrap(),0x862021)
  for(let j=-2;j<=2;j++){
   add(new T.BoxGeometry(.007,.065,.01).rotateZ(.38).translate(0,-.055,.157).rotateY(.19*j),0xd4be95)
  }
 }else if(type===1){
  // Penitent. A drooping red hood leaves the face in deep shade.
  add(shroud(1).scale(.92,1,.94),0x999593)
  const hood=form([[.255,.002,.002,-.14],[.208,.08,.106,-.101],[.142,.134,.145,-.03],
   [.076,.154,.18],[-.019,.155,.156],[-.133,.143,.13,-.023],[-.239,.191,.183,-.038]],1,20,.06)
  const p=hood.attributes.position
  for(let i=0;i<p.count;i++){
   const v=T.MathUtils.smoothstep(-p.getY(i),-.085,-.015)
   const f=max(0,cos((i%21-10)*PI/10))
   p.setY(i,p.getY(i)+.036*(1-v)*f)
   p.setZ(i,p.getZ(i)-.19*v*f**3)
  }
  hood.computeVertexNormals()
  add(hood,0xb61e2f);add(wrap().scale(.94,.92,.99),0x592c35)
  for(let i=-3;i<=3;i++){
   add(new T.ConeGeometry(.021,.087+.039*cos(i),6).translate(0,.169,.157).rotateX(.09).rotateY(i*.29),0xda9144,1,1)
   add(oval(0,.12,.16,.011,.011,.009).rotateY(i*.29),0xf9d091,1,1)
  }
  add(form([[.141,.144,.162,-.017],[.104,.157,.179,-.012]],1,20),0xcf914a,1,1)
 }else if(type===2){
  // A weathered iron cage with cheek guards and a barred face.
  add(form([[.174,.012,.01],[.142,.103,.109],[.084,.132,.146],[.07,.132,.152],
   [.061,.117,.115],[-.022,.116,.123],[-.132,.11,.103],[-.187,.083,.086]],1,16),0x343743)
  add(form([[.18,.01,.01],[.155,.089,.083],[.1,.13,.139],[.08,.142,.161],[.055,.145,.16],
   [.047,.138,.153]],2,16),0x586375)
  add(form([[-.009,.13,.16],[-.022,.137,.163],[-.031,.133,.157],[-.138,.107,.121],[-.158,.094,.109]],2,16),0x485165)
  for(let i=-3;i<=3;i++){
   const a=i*.34
   add(new T.BoxGeometry(.013,.112,.017).rotateX(-.29).translate(0,-.078,.145).rotateY(a),0x262023)
   add(oval(0,.077,.158,.007,.007,.011).rotateY(a),0xd69b68)
  }
  add(new T.BoxGeometry(.02,.11,.025).translate(0,.033,.157),0x90663a)
  for(const s of [-1,1])add(new T.TorusGeometry(.047,.008,5,12).rotateY(PI/2).translate(s*.129,-.067,0),0xb2844c)
 }else if(type===3){
  // Apothecary. A long curved bill below the rolled brim.
  add(shroud(0),0x625a55)
  add(form([[.02,.057,.033,.135],[-.032,.07,.064,.151],[-.077,.049,.069,.205],
   [-.132,.024,.047,.251],[-.202,.002,.002,.277]],1,12),0xe8dcc0)
  add(form([[.222,.006,.006,-.027],[.21,.108,.119,-.024],[.151,.102,.12,-.023],
   [.113,.123,.139,-.013],[.101,.197,.215],[.085,.207,.226],[.078,.193,.203],[.091,.103,.127]],1,18),0x534d52)
  add(form([[.153,.108,.126,-.023],[.117,.127,.146,-.016]],1,18),0xab4938)
  for(const s of [-1,1]){
   add(new T.TorusGeometry(.047,.008,6,14).translate(.054*s,.039,.15),0xe7b478,1,1)
   for(let j=0;j<3;j++)add(oval(.048*s,-.033-.018*j,.202+.025*j,.006,.006,.006),0x60391a,1,1)
  }
 }else{
  // A split antler crown over a bleached burial mask.
  add(shroud(1).scale(.98,1.07,1),0xfff1d1,1.28)
  for(const s of [-1,1]){
   add(form([[.384,.001,.001,-.102,.335*s],[.29,.015,.02,-.062,.31*s],[.241,.021,.024,-.042,.252*s]],1,8),0xc8a173)
   add(form([[.311,.001,.001,.021,.375*s],[.237,.011,.015,-.019,.307*s],[.204,.021,.019,-.002,.241*s]],1,8),0xffe6bd)
   for(let j=0;j<3;j++)add(new T.ConeGeometry(.013,.081-.012*j,6).rotateX(PI).translate((.019+j*.022)*s,-.107,.119-j*.008),0xfce8c4)
   add(form([[.345,.001,.001,-.08,.225*s],[.245,.019,.018,-.046,.261*s],
    [.178,.027,.029,.01,.22*s],[.17,.031,.028,.03,.153*s],[.116,.036,.04,.05,.085*s]],1,7),0xe6d6aa)
   add(form([[.282,.001,.001,.06,.167*s],[.213,.011,.013,.05,.179*s],[.168,.019,.021,.026,.17*s]],1,6),0xead7b2)
  }
 }
 for(const s of [-1,1]){
  const x=s*.053,y=type===2?.023:.038,z=type===2?.131:type===4?.097:.107
  if(type===3)add(oval(x,y,.125,.052,.052,.023),0xe1a36c,1,1)
  const d=type===3?.041:.024
  add(oval(x,y,z+(type===3?.033:0),d,d*(type===3?.93:.61),.015),0x100912,1,0)

 }
 return mergeGeometries(parts)
}

function costume(type){
 const parts=[]
 const width=[1,.9,1.21,1,.93][type],hem=[.12,.27,.17,.21,.14][type]
 const coat=form([[.593,.083,.081],[.565,.159,.103],[.511,.221,.132],[.413,.205,.146],
  [.328,.17,.126],[.272,.158,.119],[.216,.151,.117],[.122,.157,.118],
  [.05,.187,.136],[-.072,.211,.15],[-hem,.22,.167,-.018]],1,24,.164)
 parts.push(dyed(coat.scale(width,1,1),[0xffffff,0x914844,0x777581,0x595563,0xdbb485][type]))
 if(type!==0){
  const broad=type===2
  const cape=form([[.617,.101,.116],[.58,.18,.13],[.54,.252,.147],[.478,.294,.171],
   [.406,broad?.335:.296,.179],[broad?.357:.326,broad?.341:.274,.174]],1,20,broad?.033:.125)
  parts.push(dyed(cape,[0,0xba2f34,0x667386,0x43404d,0xf7e7cd][type],1,broad?.76:0))
 }
 if(type===2||type===4)for(let i=0;i<3;i++){
  const g=form([[.273,.164,.126],[.253,.171,.129],[.207,.166,.124]],1,12)
  parts.push(dyed(g.scale(width,1,1).translate(0,-.062*i,0),type===2?0xb5a795:0x594338))
 }
 if(type===1||type===3){
  // Tarnished seal and cord on the cape.
  for(const s of [-1,1])parts.push(dyed(new T.BoxGeometry(.009,.205,.009)
   .rotateZ(.61*s).translate(-.058*s,.446,.17),0xcea76f))
  parts.push(dyed(new T.CylinderGeometry(.042,.042,.016,12).rotateX(PI/2).translate(0,.352,.181),0xdfb573))
  parts.push(dyed(new T.BoxGeometry(.013,.054,.011).translate(0,.352,.191),0x352427))
  parts.push(dyed(new T.BoxGeometry(.036,.012,.011).translate(0,.36,.191),0x352427))
 }
 // Layered waistbands, asymmetric torn panels and a different order's
 // insignia on each chest. Trim and cloth share one instanced draw.
 const brass=[0xbc8352,0xf0bd6d,0x808494,0xb38a57,0xc5a071][type]
 const trim=g=>parts.push(dyed(g,brass,1,1))
 const belt=form([[.193,.173,.133],[.174,.177,.137],[.111,.18,.143],[.1,.171,.135]],3,16)
 parts.push(dyed(belt.scale(width,1,1),0x604335))
 for(const side of [-1,1]){
  const l=[.29,.4,.26,.48,.34][type]+side*.04
  const flap=form([[.119,.078,.024,.128,side*.066],[-.08,.092,.023,.161,side*.077],
   [-l+.052,.071,.016,.171,side*.092],[-l,.043,.012,.187,side*.12]],1,12,.075)
  parts.push(dyed(flap,[0x876450,0x85202b,0x4e4350,0x453949,0xc8a16b][type]))
  for(let j=0;j<3;j++)trim(new T.SphereGeometry(.008,5,4).translate(0,.157,.143).rotateY(side*(.38+j*.24)).scale(width,1,1))
  if(type===2){
   for(let j=0;j<3;j++)trim(new T.ConeGeometry(.045,.125+j*.017,6).rotateZ(-side*(.45+.36*j)).translate(side*(.202+.06*j),.558-.039*j,0))
   for(let j=0;j<3;j++)trim(form([[.51,.078,.121],[.46,.093,.14],[.438,.093,.14]],1,10).translate(side*(.212+.015*j),-.047*j,.005))
  }
  if(type===4)for(let j=0;j<4;j++){
   const x=side*(.039+j*.049)
   parts.push(dyed(new T.ConeGeometry(.023,.147-.014*j,6).rotateZ(PI+side*.23).translate(x,.385,.18-.011*j),0xffe1ac))
  }
 }
 trim(new T.TorusGeometry(.041,.009,5,10).translate(0,.151,.161))
 if(type===0||type===2)for(const s of [-1,1]){
  trim(new T.BoxGeometry(.023,.155,.015).rotateZ(.66*s).translate(0,.401,.18))
 }
 return mergeGeometries(parts)
}
function bindings(){
 const ropes=[]
 for(let i=0;i<3;i++){
  ropes.push(new T.TorusGeometry(.088+i*.002,.009,4,15).rotateX(PI/2+.078*sin(i*7)).rotateZ(.09*i-.08).translate(0,-.162+i*.013,.004))
 }
 return mergeGeometries(ropes)
}
function harness(){
 const straps=[]
 for(const side of [-1,1]){
  const curve=[]
  for(let j=0;j<28;j++){
   const a=j*PI/14
   curve.push(new T.Vector3((.191+.025*side*sin(a))*sin(a),.385+.135*side*sin(a),(.149+.021*side*sin(a))*cos(a)))
  }
  const strap=new T.TubeGeometry(new T.CatmullRomCurve3(curve,true),20,.012,4,true)
  straps.push(strap)
 }
 for(let i=0;i<3;i++)straps.push(new T.TorusGeometry(.161,.012,4,15).rotateX(PI/2).scale(1,1,.755).rotateZ((i-1)*.095).translate(0,.098+i*.016,0))
 return mergeGeometries(straps)
}
// Relief follows the creases in the shroud. Weathered metal replaces
// cloth on the surfaces tagged by the modeller, without material groups.
function vestments(){
 const m=new T.MeshStandardMaterial({map:tex('shroud.webp'),side:T.DoubleSide,roughness:.91,
  bumpMap:tex('shroud.webp'),bumpScale:.0026,vertexColors:true})
 const alloy=tex('arm-steel.webp'),wear=tex('arm-steel-orm.webp',false)
 m.onBeforeCompile=shader=>{
  shader.uniforms.alloy={value:alloy};shader.uniforms.wear={value:wear}
  shader.vertexShader='attribute float trim; varying float finish,heat; varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   finish=trim;localP=position;
   // The instances already have RGB tint. Values above one in blue
   // encode the residual heat, including cold char on pooled corpses.
   heat=-1.;
   #ifdef USE_INSTANCING_COLOR
    if(instanceColor.b>=2.){
     heat=instanceColor.b-2.;
     vColor.b=.46*color.b;
    }
   #endif`)
  shader.fragmentShader=scorch+'uniform sampler2D alloy,wear; varying float finish,heat; varying vec3 localP;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    vec2 grain=localP.xy*3.+localP.z*vec2(1.7,-1.45);
    vec3 patina=texture2D(wear,grain).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb*1.24,texture2D(alloy,grain).rgb*2.6*patina.r,finish);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(.93,clamp(patina.g,.29,.72),finish);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=.54*finish;`)
   .replace('#include <opaque_fragment>',`float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=vec3(.13,.17,.24)*rim*(.44+finish);
    if(heat>=0.)outgoingLight=singe(outgoingLight,localP,vec2(.94,heat));
    #include <opaque_fragment>`)
 }
 return m
}
function hands(){
 const parts=[form([[.036,.045,.044],[0,.062,.063],[-.1,.049,.05],[-.24,.029,.03],[-.3,.047,.027,.012],[-.35,.038,.02,.022]],2,9)]
 for(let i=-2;i<=2;i++){
  const x=i*.018,y=-.316+.009*Math.abs(i),len=.138-.013*Math.abs(i)
  parts.push(form([[y,.013,.014,.018,x],[y-len*.51,.011,.011,.048,x*1.4],[y-len*.87,.008,.008,.043,x*1.62],[y-len,.001,.001,.017,x*1.7]],2,5))
 }
 return mergeGeometries(parts)
}

// One reusable pose hierarchy drives the whole crowd. Each body part is
// submitted once per frame, including both legs or arms of every runner.
export function thrallModel(scene,capacity,limit=24){
 const cloth=new T.MeshStandardMaterial({map:tex('shroud.webp'),side:T.DoubleSide,
  normalMap:tex('leather-n.webp',false),roughness:.66,normalScale:new T.Vector2(.55,.55)})
 const bootLeather=new T.MeshStandardMaterial({map:tex('arm-rubber.webp'),roughness:.76,
  normalMap:tex('leather-n.webp',false),color:0x49352c,side:T.DoubleSide})
 const rope=new T.MeshLambertMaterial({map:tex('vestment.webp'),color:0x5e432d})
 const bone=()=>new T.Object3D(),root=bone(),body=bone(),head=bone(),shadow=bone()
 root.add(body);body.add(head)
 const {batch,put,draw,settle,clear}=thrallBatches(scene,capacity,limit,cloth,pose)
 const dyedCloth=vestments()
 const types=[0,1,2,3,4]
 const masks=types.map(i=>batch(headdress(i),dyedCloth))
 const costumes=types.map(i=>batch(costume(i),dyedCloth))
 // Small luminous irises sit just inside the mask openings. No point
 // light per head, and the glow goes out on the frame the runner falls.
 const iris=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;void main(){
   float r=length(st),hot=length(st*vec2(4.3,6.9));
   vec3 c=vec3(1.23,.048,.004)*pow(max(0.,1.-r),3.)+vec3(3.,.94,.21)*(1.-smoothstep(.52,1.,hot));
   gl_FragColor=vec4(c,1.);}`})
 const eyeDepth=[.123,.121,.148,.159,.121]
 const eyes=batch(new T.PlaneGeometry(.119,.102),iris,2,22),socket=bone()
 const neck=batch(bindings(),rope,1,15)
 const cord=batch(harness(),rope,1,15)
 const sleeves=batch(form([[.056,.031,.035],[.026,.074,.073],[-.07,.077,.076],[-.16,.061,.064],[-.239,.062,.062]],1,12,.066),cloth,2)
 const biceps=batch(form([[.046,.031,.03],[.012,.069,.071],[-.083,.068,.064],[-.164,.053,.059],[-.28,.048,.046]],2),cloth,2)
 const arms=batch(hands(),cloth,2)
 const pants=batch(form([[.04,.08,.085],[-.077,.109,.11],[-.21,.092,.097],[-.405,.065,.074],[-.448,.06,.065]],3),cloth,2)
 const shins=batch(form([[.056,.058,.061],[0,.062,.076],[-.137,.074,.072,-.012],[-.326,.047,.052],[-.404,.054,.06]],3),cloth,2)
 const boots=batch(form([[.075,.059,.058],[.012,.058,.065],[-.015,.056,.083,.024],[-.064,.068,.143,.077],[-.094,.067,.15,.074]],3),bootLeather,2)
 const cap=form([[.54,0,0],[.43,.38,.31],[.31,.89,.72],[.16,1,.85],[-.67,.93,.8],[-1,0,0]],0,13,.31)
 const rim=cap.attributes.position
 for(let i=0;i<rim.count;i++){
  const a=(i%14)*2*PI/13
  rim.setY(i,rim.getY(i)+.18*sin(4*a)+.115*cos(7*a))
 }
 cap.computeVertexNormals()
 const ends=batch(cap,new T.MeshStandardMaterial({side:T.DoubleSide,
  color:0x620d13,roughness:.37,emissive:0x130101}),2,18)
 const stump=bone()
 const smear=pool(bone(),0,0,1,1,0,.86)
 const shadows=batch(smear.geometry,smear.material,2)
 const limbs=[-1,1].map(s=>{
  const arm=bone(),wrist=bone(),hip=bone(),knee=bone(),boot=bone()
  body.add(arm);arm.add(wrist);root.add(hip);hip.add(knee);knee.add(boot);boot.position.y=-.375
  arm.position.set(.178*s,.472,0);wrist.position.y=-.284
  hip.position.x=.096*s;knee.position.y=-.407
  return {s,arm,wrist,hip,knee,boot}
 })
 const tints=[0xfff3d9,0xffc4b7,0xadb7cd,0xb7bbb5,0xdcdfc4].map(c=>new T.Color(c))
 const black=new T.Color(0x443738),scald=new T.Color(.49,.36,2),clean=new T.Color(),torn=new T.Color(0x991e26)
 const linen=new T.Color(0x9a897b),skin=new T.Color(0xc3cacc)
 // Allocate instance colours before the first draw, even for an empty pack.
 for(const b of [sleeves,pants,shins,boots,arms,biceps,...costumes,...masks])b.setColorAt(0,tints[0])
 const footTarget=new T.Vector3(),kneePole=new T.Vector3()
 const inverseBody=new T.Quaternion()
 const thighPose=new T.Quaternion(),kneePose=new T.Quaternion()
 // Forward pitch, arm drive, heel lift, shoulder roll and lead hand height.
 // The bulkier iron mask plants each step. The penitent bounds forward,
 // while the apothecary holds an arm up and the antlered one rakes low.
 const gaits=[
  [.37,.69,.22,.14,.32],
  [.52,.94,.29,.19,.05],
  [.28,.56,.16,.1,.27],
  [.32,.48,.19,.09,.61],
  [.56,.76,.25,.2,-.15]
 ]
 const {smoothstep:ease,lerp:mix}=T.MathUtils
 function running(e){
  const p=e.shown||e.g.position,variant=(e.spawnId??e.id)%5
  const [pitch,drive,clearance,roll,guard]=gaits[variant]
  const rise=max(0,1-e.age/.74)
  const stagger=e.stagger?staggerPose(e):null
  const swing=stagger?stagger.swing:e.swing,t=.62-swing
  // Wind up and snap through contact at the gameplay swipe (.26 left).
  const weight=(stagger?1-ease(stagger.time,0,.085):1)*(1-rise)
  const load=ease(t,0,.16)*(1-ease(t,.18,.32))*weight
  const strike=ease(t,.19,.36)*(1-ease(t,.37,.62))*weight
  const attack=load+strike,pace=e.pace*(1-.88*attack)
  // A short, dragging step on one side and a longer catch step on the
  // other. The phase stays distance-driven so the feet stop with the body.
  const limp=e.hitch*e.side
  const phase=e.phase+limp*sin(e.phase)
  const snatch=max(0,cos(e.age*e.rhythm+e.offset))**4*pace*(1-attack)
  const twist=snatch*e.side*(.16+.26*e.flail)
  const a=e.climb,u=a?.t||0
  const rest=e.rest,kind=rest?.kind
  const settle=ease(rest?.weight||0,0,1)
  const grounded=kind===SIT||kind===SPRAWL
  const trip=e.trip?1-e.trip/(e.spill?.88:.43):0
  const catchStep=ease(trip,0,.32)*(1-ease(trip,.49,1))
  const fall=e.spill?catchStep:0
  const vault=ease(u,0,.17)*(1-ease(u,.91,1))
  const tuck=ease(u,.12,.41)*(1-ease(u,.67,.91))
  const land=ease(u,.77,.94)*(1-ease(u,.94,1))
  const sway=sin(phase)*pace
  const bank=(e.bank||0)*pace,burst=(e.burst||0)*pace
  // Snap to peak in 55 ms, then carry the blow through the shoulder.
  const recoil=e.hurt?ease(e.hurt,0,.215)*(1-ease(e.hurt,.212,.28))*(e.shock||1):0
  const struck=e.hitSide||e.side,back=e.back??-1,across=e.across||0
  const buckle=e.hitLeg?recoil:0
  const toppled=e.down>0?ease(e.down,0,.45)*(1-ease(e.down,.95,1.35)):0
  const idle=(1-pace)*(1-attack)*(1-rise)
  const breath=e.age*(3.41+variant*.27)+e.id*1.77
  const heave=idle*sin(breath),lurch=idle*sin(.62*breath+variant)
  const twitch=idle*max(0,cos(breath*.81))**7*e.side
  const crouch=(stagger?.bend||0)+.062*load+.04*strike+.17*rise+.046*e.stun
  let height=.858-.134*buckle-.15*catchStep-.25*fall-.32*tuck-.14*land-.04*snatch+.008*heave-.015*idle-pace*(.052+.039*cos(2*phase))-crouch
  if(settle)height=mix(height,grounded?.17:kind===BACK?.76:.81,settle)
  const shift=(.035*lurch+.017*sway)*(1-vault)*(1-settle),lunging=.145*strike-.047*load
  root.position.set(p.x+shift*cos(e.angle)+lunging*sin(e.angle),p.y+e.size*(height-.95*rise),
   p.z-shift*sin(e.angle)+lunging*cos(e.angle))
  root.rotation.set(0,e.angle,.033*sway-.22*bank,'YXZ')
  root.scale.setScalar(e.size)
  body.rotation.set(.19+.034*heave+.076*idle+(pitch-.19+(e.tilt||0))*pace+.41*burst+.55*back*recoil+.038*cos(phase*2)*pace+.37*strike-.17*load+.52*rise+.21*e.stun,
   .12*lurch-.18*sway+.26*bank+.54*recoil*struck+e.side*(.38*load-.43*strike),roll*pace*cos(phase+.48)+e.lean+.11*e.side*load)
  body.rotation.x+=.15*snatch+.39*vault+.27*tuck+.24*land
  body.rotation.y-=twist+.14*e.side*tuck
  body.rotation.z+=limp*.36*pace*sin(phase+.4)+.19*tuck*e.side
  if(e.trip){
   body.rotation.x=mix(body.rotation.x,e.spill?1.29:.86,catchStep)
   body.rotation.z+=e.brace*(.3*catchStep-.21*fall)
   body.rotation.y+=e.brace*.27*sin(2*PI*trip)
  }
  // Sink through the knees, then recline. The elbow and head keep
  // moving independently while the planted hand or shoulder stays put.
  if(settle){
   const pitch=kind===BACK?-.36:kind===BRACE?clamp(1.5-rest.height*.77,.24,.76):
    kind===SIT?-.48:mix(-.46,-1.57,ease(settle,.38,1))
   body.rotation.x=mix(body.rotation.x,pitch+.018*heave,settle)
   body.rotation.y=mix(body.rotation.y,e.side*(kind===SPRAWL?.55:.13)+.028*lurch,settle)
   body.rotation.z=mix(body.rotation.z,e.side*(kind===BACK?.12:.06),settle)
  }
  body.rotation.z-=recoil*(.37*across+.22*struck)
  if(a||fall||settle)inverseBody.copy(body.quaternion).invert()
  head.position.set(0,.692,.086)
  head.rotation.set(.43*back*recoil+.14*twitch+.035*heave-body.rotation.x*.83+.055*pace*sin(phase+.23),
   -.81*body.rotation.y-.33*bank+.23*lurch+.21*twitch,.11*twitch+.073*sin(e.age*3+variant)-.58*body.rotation.z)
  if(settle){
   head.rotation.x=mix(head.rotation.x,(kind===BRACE?-.17:kind===SPRAWL?.23:.78)+.075*lurch,settle)
   head.rotation.y=mix(head.rotation.y,.31*e.side+.13*heave+.18*twitch,settle)
   head.rotation.z=mix(head.rotation.z,.28*e.side+.04*heave,settle)
  }
  if(stagger){
   const {x,z,lead,recoil,twist,catch:brace}=stagger
   body.rotation.x+=recoil*(.77*z-.4)+.44*brace
   body.rotation.y+=twist*1.36
   body.rotation.z+=-.57*x*recoil+.29*lead*(recoil-brace)
   head.rotation.x+=-.24*recoil+.25*brace
   head.rotation.z+=.27*lead*recoil
  }
  // Roll onto the back over the shove's contact beat. Blend out the
  // upright stagger so it cannot lift a prone body off the paving.
  if(toppled){
   root.position.y=mix(root.position.y,p.y+.16*e.size,toppled)
   root.rotation.x=-1.48*toppled
   body.rotation.x=mix(body.rotation.x,-.035,toppled)
   body.rotation.y*=1-toppled
   body.rotation.z=mix(body.rotation.z,.09*e.side,toppled)
   head.rotation.x=mix(head.rotation.x,.28,toppled)
  }
  for(const {s,arm,wrist,hip,knee,boot} of limbs){
   // e.phase follows distance. Support slides backwards one stride in
   // model space, then the heel folds up and the toe swings through.
   const cycle=(phase/(PI*2)+(s>0?.5:0)+1)%1
   const flight=clamp((cycle-.34)/.66,0,1)
   const toe=sin(PI*flight),step=cycle<.34?.318-cycle*2:.318-.68*cos(PI*flight/2)**2
   const lead=s===e.side
   const lift=toe*toe*clearance*(1.3-.77*flight)*(lead?1+.39*e.drag:1-.72*e.drag)
   footTarget.set(s*(.117+.028*idle+.037*load),.093+lift*pace-height,
    mix((lead?.085:-.085)+.04*strike,step*(e.stride||1),pace)-lunging)
   if(a){
    // First knee drives up beside the chest. Fold the trailing heel late
    // and reach down with the leading boot as the hips clear the far lip.
    const fold=lead?ease(u,.12,.37)*(1-ease(u,.39,.49)):ease(u,.28,.53)*(1-ease(u,.69,.81))
    footTarget.y+=fold*(lead?.26:.17)
    const plant=clamp((a.lip+.27)/e.size,-.31,.32)
    footTarget.z=mix(footTarget.z,lead?mix(plant,.31,ease(u,.57,.78)):-.31,vault)
   }
   if(e.trip){
    const brace=s===e.brace
    footTarget.z=mix(footTarget.z,brace&&!e.spill?.32:brace?-.28:-.54,catchStep)
    footTarget.x+=s*.1*catchStep
    footTarget.y+=fall*(brace?.035:.13)
   }
   if(settle){
    const step=grounded?(lead?.76:kind===SIT?.27:.49):kind===BACK?(lead?.37:.22):lead?.13:-.12
    footTarget.z=mix(footTarget.z,step,settle)
    footTarget.x+=s*(grounded?(lead?.07:.2):.04)*settle
    if(grounded)footTarget.y+=settle*(lead?.007:.02)
   }
   solveLimb(hip,knee,footTarget,kneePole.set(s*(.08+.71*tuck+.38*fall+(grounded?.4*settle:0)),grounded?settle:0,1),.407,.375)
   const grab=strike*(lead?1:variant===4?.94:.52)
   const reach=.12*sin(e.id*4+s*1.2)+.079*cos(e.age*4+s)
   const pump=cos(2*PI*(cycle-.16)+s*(e.flail-.5)*.9)*pace*(lead?1:1-.59*e.drag)
   const raise=lead?guard+(e.reach||0)*.66*pace:0
   const wind=lead?load*(variant===2?-1.3:1.03):-.54*load
   const shoulder=-.45+.18*s*lurch+.11*heave+reach+pump*drive*(e.drive||1)-raise+wind-.41*burst+.23*recoil
   arm.rotation.set(mix(shoulder,-1.98-.15*guard,grab),s*(.14-.21*grab),s*(.24+.18*toe*pace+.41*load-.095*grab))
   wrist.rotation.set(-.38-.14*idle*sin(breath+s)-.49*pace+.31*grab-.37*load+.16*pump,0,s*(-.21+.34*load))
   arm.rotation.x+=snatch*(lead?-.73:.28)
   arm.rotation.z+=s*(.28*e.flail*pace+.17*snatch)
   wrist.rotation.x+=.46*e.drag*pace*(lead?-1:1)
   if(e.trip){
    const flare=sin(PI*trip)
    arm.rotation.z+=s*flare*(s===e.brace?1.15:.68)
    arm.rotation.x-=.85*flare
    wrist.rotation.x+=.52*flare
   }
   if(a||fall){
    // Solve in shoulder space against a fixed point just over the lip.
    // Release one hand first and throw the arms apart for balance.
    const grip=fall||ease(u,lead?.01:.08,.2)*(1-ease(u,lead?.3:.37,lead?.44:.51))
    const spread=ease(u,.35,.59)*(1-ease(u,.76,1))
    arm.rotation.z+=s*spread*(lead?.62:.94)
    arm.rotation.x+=spread*(lead?-.52:.74)
    if(grip){
     thighPose.copy(arm.quaternion);kneePose.copy(wrist.quaternion)
     if(fall)footTarget.set(s*.32,.05-height,s===e.brace?.79:.56)
     else footTarget.set(s*.215,(a.base+a.height-p.y+.028)/e.size-height,(a.lip+.09)/e.size)
     footTarget.applyQuaternion(inverseBody)
     solveLimb(arm,wrist,footTarget,kneePole.set(s,.1,-.45),.284,.381)
     arm.quaternion.slerp(thighPose,1-grip);wrist.quaternion.slerp(kneePose,1-grip)
    }
   }
   if(settle){
    // Targets are relative to the hips. Transform them into the tilted
    // torso's frame before solving the two arm segments.
    const target=footTarget
    if(kind===BRACE&&lead)target.set(s*.215,(rest.height+.035)/e.size-height,.59)
    else if(kind===SPRAWL)target.set(s*(lead?.68:.26),lead?-.09:.17,lead?-.31:-.19)
    else if(kind===SIT)target.set(s*(lead?.17:.41),lead?.055:-.115,lead?.34:-.29)
    else if(kind===BACK&&lead)target.set(s*.035,.19,.19)
    else target.set(s*.26,-.13+.017*heave,kind===BRACE?.33:.1)
    thighPose.copy(arm.quaternion);kneePose.copy(wrist.quaternion)
    target.applyQuaternion(inverseBody)
    kneePole.set(s,kind===SPRAWL?-.12:-.55,-.67).applyQuaternion(inverseBody)
    solveLimb(arm,wrist,target,kneePole,.284,.381)
    arm.quaternion.slerp(thighPose,1-settle);wrist.quaternion.slerp(kneePose,1-settle)
   }
   if(stagger){
    staggerArms(stagger,s,arm,wrist)
    thighPose.copy(hip.quaternion);kneePose.copy(knee.quaternion)
    staggerFoot(e,s,footTarget)
    footTarget.y-=height
    solveLimb(hip,knee,footTarget,kneePole.set(s*.2,0,1),.407,.436)
    hip.quaternion.slerp(thighPose,1-stagger.weight)
    knee.quaternion.slerp(kneePose,1-stagger.weight)
   }
   if(recoil&&s===struck&&!a){
    arm.rotation.x+=.69*recoil
    arm.rotation.z+=s*.83*recoil
    wrist.rotation.x-=.54*recoil
   }
   if(toppled){
    const bend=s===e.side?.61:.32
    hip.rotation.set(mix(hip.rotation.x,-bend,toppled),hip.rotation.y*(1-toppled),mix(hip.rotation.z,s*.22,toppled))
    knee.rotation.set(mix(knee.rotation.x,bend*2,toppled),knee.rotation.y*(1-toppled),knee.rotation.z*(1-toppled))
    arm.rotation.set(mix(arm.rotation.x,0,toppled),arm.rotation.y*(1-toppled),mix(arm.rotation.z,s*(1.19+.5*e.lean),toppled))
    wrist.rotation.set(mix(wrist.rotation.x,-.06,toppled),wrist.rotation.y*(1-toppled),mix(wrist.rotation.z,-s*.48,toppled))
   }
   // Keep the sole level during contact, then point it on toe-off.
   boot.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert()
   boot.rotateX(1.13*toe*toe*pace*(1.26-flight)-(grounded&&lead?1.03*settle:0))
  }
  root.updateMatrixWorld(true)
 }
 function pose(e){
  const variant=(e.spawnId??e.id)%5,tint=tints[variant]
  if(e.live)running(e)
  else e.rag.apply(body,head,limbs)
  const burn=e.charred&&!e.live
  if(burn)scald.b=2+max(0,1-e.fall/1.16)**2
  put(costumes[variant],body,burn?scald:e.hurt>.17?torn:tint)
  put(masks[variant],head,burn?scald:clean)
  if(!e.live&&e.cut){
   // Close both ends of the detached joint in the same instance pool.
   const neckHit=e.cut===4
   stump.scale.setScalar(e.size*(neckHit?.082:e.cut>8?.071:.056))
   for(const free of [false,true]){
    if(neckHit)stump.position.set(0,free?-.135:.542,free?0:.045).applyMatrix4(free?head.matrixWorld:body.matrixWorld)
    else stump.position.copy(free?e.rag.loose:e.rag.joints[e.cut-2])
    stump.updateMatrixWorld();put(ends,stump)
   }
  }
  if(e.live)for(let side=-1;side<=1;side+=2){
   socket.position.set(.053*side,variant===2?.023:.038,eyeDepth[variant])
   socket.rotation.set(0,.21*side,-.17*side)
   socket.scale.setScalar(1+.1*sin(e.age*5+e.id)+.26*(e.swing>0?1:0))
   socket.updateMatrix();socket.matrixWorld.multiplyMatrices(head.matrixWorld,socket.matrix)
   put(eyes,socket)
  }
  put(neck,head)
  if(variant===0)put(cord,body)
  for(const {s,arm,wrist,hip,knee,boot} of limbs){
   const segment=e.limbs[s===1?1:0]
   segment.shoulder.setFromMatrixPosition(arm.matrixWorld)
   segment.elbow.setFromMatrixPosition(wrist.matrixWorld)
   segment.hand.set(0,-.381,.03).applyMatrix4(wrist.matrixWorld)
   segment.knee.setFromMatrixPosition(knee.matrixWorld)
   if(!e.live){
    boot.quaternion.identity()
    boot.updateMatrix()
    boot.matrixWorld.multiplyMatrices(knee.matrixWorld,boot.matrix)
   }
   segment.foot.set(0,-.061,.074).applyMatrix4(boot.matrixWorld)
   if(variant===1||variant===4||variant===0&&s===1)put(biceps,arm,burn?black:skin)
   else put(sleeves,arm,burn?black:tint)
   put(arms,wrist,burn?black:skin);put(pants,hip,burn?black:linen);put(shins,knee,burn?black:tints[2]);put(boots,boot,tints[2])
  }
  if(!e.climb){
   shadow.position.setFromMatrixPosition(body.matrixWorld).setY(e.g.position.y+.021);shadow.rotation.x=-PI/2
   shadow.scale.set(1.57,1.18,1);shadow.updateMatrixWorld();put(shadows,shadow)
  }
  if(!e.live){
   shadow.position.setFromMatrixPosition(head.matrixWorld)
   const width=1.28*clamp(1+e.g.position.y-shadow.position.y,0,1)
   shadow.position.y=e.g.position.y+.019;shadow.scale.set(width,width,1);shadow.updateMatrixWorld();put(shadows,shadow)
  }
  e.head.setFromMatrixPosition(head.matrixWorld)
  e.chest.set(0,.38,0).applyMatrix4(body.matrixWorld)
 }
 function drop(e,dir,point,how,force,obstacles){
  running(e)
  e.rag.start(body,head,limbs,e,dir,point,how,force,obstacles)
 }
 return {draw,drop,settle,clear}
}
