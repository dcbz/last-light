import * as T from './three.js'
import {staggerPose,staggerFoot,staggerArms} from './stagger.js'
import {reach as solveLeg} from './motion.js'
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
 const rows=[[.171,.018,.023,-.03],[.152,.088,.084,-.025],[.113,.113,.118,-.012],
  [.069,.121,.132,0],[.04,.12,.13,0],[.015,.119,.131,0],[-.02,.112,.133,.002],
  [-.067,.106,.119,.004],[-.116,.096,.098,.008],[-.148,.079,.077,.003],[-.188,.103,.098,-.011],[-.241,.158,.152,-.041]]
 const parts=[]
 for(const rear of [false,true]){
  const n=20,g=new T.PlaneGeometry(1,1,n,rows.length-1),{position:p,uv}=g.attributes
  for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
   const [y,w,d,z]=rows[j],k=j*(n+1)+i,u=i/n,a=(u-.5)*PI+(rear?PI:0)
   const x=sin(a),f=cos(a),crown=max(0,(y-.082)*11)
   const fold=.003*sin(13*a+style+6*y)+.002*cos(7*a-12*y)
   const socket=.026*Math.exp(-(((Math.abs(x)-.45)*7)**2+((y-.04)*47)**2))
   const ridge=.019*Math.exp(-((x*5)**2+(y*14)**2))
   p.setXYZ(k,(w+fold)*x+crown*(style===1?.047:-.018),
    y-.023*crown*Math.abs(x)+.008*sin(4*a+style)*crown-(j===11?.043*(.5+.5*sin(9*a)):0),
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
function bindings(){
 const ropes=[]
 for(let i=0;i<3;i++){
  ropes.push(new T.TorusGeometry(.088+i*.002,.009,5,24).rotateX(PI/2+.078*sin(i*7)).rotateZ(.09*i-.08).translate(0,-.162+i*.013,.004))
 }
 return mergeGeometries(ropes)
}
function harness(){
 const straps=[]
 for(const side of [-1,1]){
  const curve=[]
  for(let j=0;j<28;j++){
   const a=j*PI/14
   curve.push(new T.Vector3(.197*sin(a),.375+.158*side*sin(a),.144*cos(a)))
  }
  const strap=new T.TubeGeometry(new T.CatmullRomCurve3(curve,true),32,.011,5,true)
  straps.push(strap)
 }
 for(let i=0;i<3;i++)straps.push(new T.TorusGeometry(.17,.013,6,24).rotateX(PI/2).scale(1,1,.755).rotateZ((i-1)*.095).translate(0,.098+i*.016,0))
 return mergeGeometries(straps)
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
export function thrallModel(scene,capacity){
 const cloth=new T.MeshLambertMaterial({map:tex('shroud.webp'),side:T.DoubleSide})
 const rope=new T.MeshLambertMaterial({map:tex('vestment.webp'),color:0x5e432d})
 const bone=()=>new T.Object3D(),root=bone(),body=bone(),head=bone(),shadow=bone()
 root.add(body);body.add(head)
 const batches=[]
 function batch(geometry,material=cloth,multiple=1){
  const m=new T.InstancedMesh(geometry,material,capacity*multiple)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
  m.count=0;scene.add(m);batches.push(m)
  return m
 }
 const tunic=batch(form([[.592,.082,.075],[.557,.157,.096],[.501,.216,.12],[.41,.194,.137],[.23,.142,.107],[.122,.156,.111],[.05,.182,.136],[-.124,.206,.143]],1,18,.098))
 const tatters=batch(form([[.115,.156,.115],[.044,.187,.136],[-.078,.207,.147,-.009],[-.152,.224,.159,-.011]],1,24,.194))
 const mantle=batch(form([[.566,.104,.094],[.548,.182,.119],[.486,.262,.159],[.422,.278,.154]],1,22,.107))
 const neck=batch(bindings(),rope),gag=batch(wrap())
 const cord=batch(harness(),rope)
 const masks=[batch(shroud(0)),batch(shroud(1))]
 const sleeves=batch(form([[.056,.031,.035],[.026,.074,.073],[-.07,.077,.076],[-.16,.061,.064],[-.239,.062,.062]],1,12,.066),cloth,2)
 const biceps=batch(form([[.046,.031,.03],[.012,.069,.071],[-.083,.068,.064],[-.164,.053,.059],[-.28,.048,.046]],2),cloth,2)
 const arms=batch(hands(),cloth,2)
 const pants=batch(form([[.04,.08,.085],[-.077,.109,.11],[-.21,.092,.097],[-.405,.065,.074],[-.448,.06,.065]],3),cloth,2)
 const boots=batch(form([[.056,.058,.061],[0,.062,.076],[-.137,.074,.072,-.012],[-.326,.047,.052],[-.39,.056,.083,.024],[-.439,.068,.143,.077],[-.473,.067,.15,.074]],3),cloth,2)
 const smear=pool(bone(),0,0,1,1,0,.86)
 const shadows=batch(smear.geometry,smear.material,2)
 const limbs=[-1,1].map(s=>{
  const arm=bone(),wrist=bone(),hip=bone(),knee=bone()
  body.add(arm);arm.add(wrist);root.add(hip);hip.add(knee)
  arm.position.set(.19*s,.494,0);wrist.position.y=-.284
  hip.position.x=.096*s;knee.position.y=-.407
  return {s,arm,wrist,hip,knee}
 })
 const tints=[0xfff3d9,0xa4b0ae,0x9e6749,0xe2d3af,0x6c716c,0x74291e,0x493c32].map(c=>new T.Color(c))
 const linen=new T.Color(0xfff6dd),skin=new T.Color(0xc3cacc)
 let archive=null
 function put(batch,node,tint){
  if(archive)batch=archive.get(batch)
  if(tint)batch.setColorAt(batch.count,tint)
  batch.setMatrixAt(batch.count++,node.matrixWorld)
 }
 // Allocate instance colours before the first draw, even for an empty pack.
 for(const b of [gag,mantle,tunic,tatters,sleeves,pants,boots,arms,biceps,...masks])b.setColorAt(0,tints[0])
 const footTarget=new T.Vector3(),kneePole=new T.Vector3()
 const thighPose=new T.Quaternion(),kneePose=new T.Quaternion()
 function running(e){
  const p=e.g.position,phase=e.phase,pace=e.pace,variant=e.id%5
  const rise=max(0,1-e.age/.74)
  const stagger=e.stagger?staggerPose(e):null
  const swing=stagger?stagger.swing:e.swing
  const strike=sin(PI*clamp((.62-swing)/.62,0,1))*(stagger?1-T.MathUtils.smoothstep(stagger.time,0,.085):1)
  const sway=sin(phase)*pace
  // A toppled runner lies along the shove direction until rise returns it.
  const toppled=e.down>0?1-clamp(e.rise,0,1):0
  const idle=(1-pace)*(1-strike)*(1-rise)
  const breath=e.age*(3.41+variant*.27)+e.id*1.77
  const heave=idle*sin(breath),lurch=idle*sin(.62*breath+variant)
  const twitch=idle*max(0,cos(breath*.81))**7*e.side
  const crouch=(stagger?.bend||0)+.071*strike+.17*rise+.046*e.stun
  const height=.851+.019*heave-.021*idle-.014*Math.abs(lurch)-pace*(.039+.042*cos(2*phase))-crouch
  root.position.set(p.x+.041*lurch*cos(e.angle),p.y+e.size*(height-.95*rise),p.z-.041*lurch*sin(e.angle))
  root.rotation.set(0,e.angle,.045*sway,'YXZ')
  root.scale.setScalar(e.size)
  body.rotation.set(.185+.079*heave+.113*idle+.24*pace+.045*sin(phase*2)+.3*strike+.52*rise+.21*e.stun,.137*lurch-.21*sway+strike*e.side*.41,.051*sin(phase+.74)+e.lean)
  head.position.set(0,.692,.102)
  head.rotation.set(.18*twitch+.077*heave-body.rotation.x*.74+.09*sin(phase+.23),-.78*body.rotation.y+.32*lurch+.27*twitch,.15*twitch+.095*sin(e.age*3+variant)+e.lean)
  if(toppled){
   root.position.y+=.3*toppled;root.rotation.x=1.25*toppled
   body.rotation.x-=.45*toppled;body.rotation.z+=.24*toppled*e.side
   head.rotation.x-=.5*toppled
  }
  if(stagger){
   const {x,z,lead,recoil,twist,catch:brace}=stagger
   body.rotation.x+=recoil*(.77*z-.4)+.44*brace
   body.rotation.y+=twist*1.36
   body.rotation.z+=-.57*x*recoil+.29*lead*(recoil-brace)
   head.rotation.x+=-.24*recoil+.25*brace
   head.rotation.z+=.27*lead*recoil
  }
  for(const {s,arm,wrist,hip,knee} of limbs){
   const step=s*sin(phase),lift=max(0,s*cos(phase))
   // All runners share these bones, including those drawn after a stagger.
   hip.rotation.set(-(.57*step+.52*lift)*pace-.12-.48*crouch,0,s*(.06+.14*rise))
   knee.rotation.set(.235+pace*(.19+.98*lift)+crouch,0,0)
   const grab=strike*(s===e.side?1:.66)
   const reach=.16*sin(e.id*4+s*1.2)+.12*cos(e.age*4+s)
   arm.rotation.set(-.86+.24*s*lurch+.17*heave+reach+.85*step*pace-1.05*grab+.24*sin(phase*.5+s+variant),-.24*s,s*(.25+.21*lift-.24*grab))
   wrist.rotation.set(-.57-.21*idle*sin(breath+s)-.36*pace+.45*grab+.19*cos(phase+s),0,-s*.21)
   if(stagger){
    staggerArms(stagger,s,arm,wrist)
    thighPose.copy(hip.quaternion);kneePose.copy(knee.quaternion)
    staggerFoot(e,s,footTarget)
    footTarget.y-=height
    solveLeg(hip,knee,footTarget,kneePole.set(s*.2,0,1),.407,.436)
    hip.quaternion.slerp(thighPose,1-stagger.weight)
    knee.quaternion.slerp(kneePose,1-stagger.weight)
   }
   if(toppled){
    hip.rotation.x=hip.rotation.x*(1-toppled)+toppled*(.42*s+.18)
    knee.rotation.x=knee.rotation.x*(1-toppled)+toppled*.3
    arm.rotation.x=arm.rotation.x*(1-toppled)+toppled*(s>0?-2.05:-1.6)
    arm.rotation.z+=toppled*s*1.05
   }
  }
  root.updateMatrixWorld(true)
 }
 function pose(e){
  const tint=tints[e.id%5]
  if(e.live)running(e)
  else e.rag.apply(body,head,limbs)
  put(tunic,body,tint);put(tatters,body,tint);put(neck,head);put(cord,body)
  put(masks[e.id%2],head,e.id%4===1?tints[1]:e.id%4===2?tints[3]:linen)
  if(e.id%3!==0)put(gag,head,tints[e.id%3===1?5:6])
  if(e.id%3===0)put(mantle,body,tint)
  for(const {s,arm,wrist,hip,knee} of limbs){
   const segment=e.limbs[s===1?1:0]
   segment.shoulder.setFromMatrixPosition(arm.matrixWorld)
   segment.elbow.setFromMatrixPosition(wrist.matrixWorld)
   segment.hand.set(0,-.381,.03).applyMatrix4(wrist.matrixWorld)
   segment.knee.setFromMatrixPosition(knee.matrixWorld)
   segment.foot.set(0,-.436,.074).applyMatrix4(knee.matrixWorld)
   if(e.id%3===1||e.id%3===2&&s===1)put(biceps,arm,skin)
   else put(sleeves,arm,tint)
   put(arms,wrist,skin);put(pants,hip,linen);put(boots,knee,tints[1])
  }
  shadow.position.setFromMatrixPosition(body.matrixWorld).setY(e.g.position.y+.021);shadow.rotation.x=-PI/2
  shadow.scale.set(1.57,1.18,1);shadow.updateMatrixWorld();put(shadows,shadow)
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
 function draw(crowd){
  for(const b of batches)b.count=0
  for(const e of crowd)if(e.live||e.fall>0)pose(e)
  for(const b of batches){
   b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
  }
 }
 // Freeze final bone transforms once. Live slots can be reused immediately
 // without reskinning, simulating or uploading the dead on every frame.
 const pages=[],pageSize=32
 let count=0
 function settle(e){
  if(count%pageSize===0){
   const page=new Map()
   for(const b of batches){
    const m=new T.InstancedMesh(b.geometry,b.material,pageSize*b.instanceMatrix.count/capacity)
    m.count=0;m.name='Fallen thralls'
    page.set(b,m);scene.add(m)
   }
   pages.push(page)
  }
  archive=pages[pages.length-1]
  pose(e)
  for(const m of archive.values()){
   m.boundingSphere=null
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
  archive=null;count++
 }
 function clear(){
  for(const page of pages)for(const m of page.values()){
   scene.remove(m);m.dispose()
  }
  pages.length=count=0
 }
 return {draw,drop,settle,clear}
}
