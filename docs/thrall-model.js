import * as T from './three.js'
import {tex,pool} from './scene.js'
import {mergeGeometries} from './merge.js'

const {sin,cos,PI,max,min}=Math
const clamp=T.MathUtils.clamp
// Sections run top to bottom. Wrap the front of each piece over a patch of
// skin or cloth, folding the texture back on itself behind the body.
function form(rows,tile=1,n=10,rag=0,skin=false){
 const geo=new T.PlaneGeometry(1,1,n,rows.length-1)
 const {position:p,uv}=geo.attributes
 for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
  const index=j*(n+1)+i,[y,w,d,z=0,x=0]=rows[j],a=2*PI*i/n-PI,v=j/(rows.length-1)
  const fray=rag*v**5*(.45+.46*cos(7*a)+.22*sin(5*a))
  const pleat=rag*.065*sin(11*a+v)
  p.setXYZ(index,x+(w+pleat)*sin(a),y-fray,z+(d+pleat)*cos(a))
  uv.setXY(index,skin?.053+.039*sin(a):.5*(tile%2+.5+.48*sin(a)),skin?.85-.17*v:1-.5*(Math.floor(tile/2)+.02+.96*v))
 }
 geo.computeVertexNormals()
 return geo
}
function skull(type){
 const temple=[],n=28,h=22,geo=new T.PlaneGeometry(1,1,n,h)
 const {position:p,uv}=geo.attributes
 const gauss=(x,y)=>Math.exp(-x*x-y*y)
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
  const a=(i/n-.5)*2*PI,t=j/h,v=(t-.29)/.71,k=j*(n+1)+i
  const r=max(0,1-(t*2-1)**2)**.39,x=.109*r*sin(a)*(1-.18*max(0,v)),u=Math.abs(x)/.196
  const face=.023*gauss((v-.105)/.09,(u-.23)/.19)-.012*gauss((v-.2)/.08,(u-.27)/.13)
    +.017*gauss((v-.37)/.096,(u-.32)/.14)+.039*gauss((v-.48)/.143,u/.09)
    +.021*gauss((v-.74)/.27,u/.25)+.016*gauss((v-.9)/.13,u/.18)
  p.setXYZ(k,x,.087-v*.229,.131*r*cos(a)-.014+face*max(0,cos(a)))
  const blend=max(1-T.MathUtils.smoothstep(v,-.073,.015),1-T.MathUtils.smoothstep(cos(a),.25,.73))
  temple.push(type*.5+.054+.038*sin(3*a+t),.767+.079*cos(t*7+a),blend)
  uv.setXY(k,(type+.5+clamp(x/.196,-.48,.48))*.5,1-(.009+.48*(v<0?-v*.36:v)))
 }
 geo.setAttribute('temple',new T.Float32BufferAttribute(temple,3))
 geo.computeVertexNormals()
 return geo
}
function hood(){
 const geo=new T.PlaneGeometry(1,1,20,10),p=geo.attributes.position,uv=geo.attributes.uv
 for(let j=0;j<=10;j++)for(let i=0;i<=20;i++){
  const t=j/10,u=i/20,opening=.98*min(1,t*3)**2
  const a=opening+(PI-opening)*u*2,r=min(1,Math.sqrt(t*4.3))+.028*sin(9*a-t*5)
  p.setXYZ(j*21+i,(.134+.083*t**4)*sin(a)*r,.209-.45*t+.042*cos(a),
   -.051+.214*cos(a)*r+.055*(1-t)+.049*t**3)
  uv.setXY(j*21+i,.515+.47*u,.486-.47*t)
 }
 geo.computeVertexNormals()
 return geo
}
function hands(){
 const parts=[form([[.036,.045,.044],[0,.062,.063],[-.1,.049,.05],[-.24,.029,.03],[-.3,.047,.027,.012],[-.35,.038,.02,.022]],0,9,0,true)]
 for(let i=-2;i<=2;i++){
  const x=i*.018,y=-.316+.009*Math.abs(i),len=.138-.013*Math.abs(i)
  parts.push(form([[y,.013,.014,.018,x],[y-len*.51,.011,.011,.048,x*1.4],[y-len*.87,.008,.008,.043,x*1.62],[y-len,.001,.001,.017,x*1.7]],0,5,0,true))
 }
 return mergeGeometries(parts)
}

// One reusable pose hierarchy drives the whole crowd. Each body part is
// submitted once per frame, including both legs or arms of every runner.
export function thrallModel(scene,capacity){
 const skin=new T.MeshLambertMaterial({map:tex('coven.webp'),color:0xf3f1e7,side:T.DoubleSide})
 const cloth=new T.MeshLambertMaterial({map:tex('regalia.webp'),side:T.DoubleSide})
 const bone=()=>new T.Object3D(),root=bone(),body=bone(),head=bone(),shadow=bone()
 root.add(body);body.add(head)
 const batches=[]
 function batch(geometry,material=cloth,multiple=1){
  const m=new T.InstancedMesh(geometry,material,capacity*multiple)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
  m.count=0;scene.add(m);batches.push(m)
  return m
 }
 const tunic=batch(form([[.602,.089,.078],[.568,.177,.093],[.505,.244,.12],[.406,.219,.142],[.249,.162,.111], [.138,.142,.105],[.068,.176,.12],[-.046,.192,.132]],1,16))
 const tatters=batch(form([[.11,.149,.117],[.047,.187,.128],[-.094,.214,.143,-.017],[-.188,.25,.164,-.049]],3,22,.17))
 const cowl=batch(hood())
 const neck=batch(form([[.739,.07,.072,.087],[.614,.074,.073,.049],[.52,.107,.101,.026]],0,10,0,true),skin)
 const face=skin.clone()
 face.onBeforeCompile=shader=>{
  const link='varying vec3 scalp;\n'
  shader.vertexShader=link+'attribute vec3 temple;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n scalp=temple;')
  shader.fragmentShader=link+shader.fragmentShader.replace('#include <map_fragment>',
   'diffuseColor *= mix(texture2D(map,vMapUv),texture2D(map,scalp.xy),scalp.z);')
 }
 const faces=[batch(skull(0),face),batch(skull(1),face)]
 const eyes=batch(mergeGeometries([-.052,.052].map(x=>new T.SphereGeometry(1,7,5).scale(.006,.0033,.004).translate(x,.047,.097))),new T.MeshBasicMaterial({color:0xff9d38}))
 const sleeves=batch(form([[.065,.035,.03],[.026,.084,.084],[-.07,.087,.086],[-.217,.061,.069],[-.266,.061,.062]],1,10,.06),cloth,2)
 const arms=batch(hands(),skin,2)
 const pants=batch(form([[.04,.08,.085],[-.077,.109,.11],[-.21,.092,.097],[-.405,.065,.074],[-.448,.06,.065]],3),cloth,2)
 const boots=batch(form([[.056,.058,.061],[0,.062,.076],[-.137,.074,.072,-.012],[-.326,.047,.052],[-.39,.056,.083,.024],[-.439,.068,.143,.077],[-.473,.067,.15,.074]],1),cloth,2)
 const smear=pool(bone(),0,0,1,1,0,.86)
 const shadows=batch(smear.geometry,smear.material)
 const limbs=[-1,1].map(s=>{
  const arm=bone(),wrist=bone(),hip=bone(),knee=bone()
  body.add(arm);arm.add(wrist);root.add(hip);hip.add(knee)
  arm.position.set(.213*s,.494,0);wrist.position.y=-.284
  hip.position.x=.096*s;knee.position.y=-.407
  return {s,arm,wrist,hip,knee}
 })
 const tints=[0xf1d9c5,0xc5ccd1,0xaf7067,0xffebcf,0x978e8c].map(c=>new T.Color(c))
 function put(batch,node,tint){
  if(tint)batch.setColorAt(batch.count,tint)
  batch.setMatrixAt(batch.count++,node.matrixWorld)
 }
 // Allocate instance colours before the first draw, even for an empty pack.
 for(const b of [cowl,tunic,tatters,sleeves,pants,boots])b.setColorAt(0,tints[0])
 function pose(e){
  const p=e.g.position,phase=e.phase,pace=e.pace,variant=e.id%5,tint=tints[variant]
  const rise=max(0,1-e.age/.74),fall=e.fall,flail=sin(PI*fall)
  const strike=sin(PI*clamp((.62-e.swing)/.62,0,1)),sway=sin(phase)*pace
  const crouch=.071*strike+.17*rise+.046*e.stun
  const height=.851-pace*(.039+.042*cos(2*phase))-crouch
  const tilt=fall*fall*1.61
  root.position.set(p.x,p.y+e.size*(height*(1-fall**2)-.95*rise-.18*fall**6),p.z)
  root.rotation.set(-tilt,e.angle,.045*sway+fall*e.side*.34,'YXZ')
  root.scale.setScalar(e.size)
  body.rotation.set(.11+.225*pace+.045*sin(phase*2)+.3*strike+.52*rise-.55*flail+.21*e.stun,-.21*sway+strike*e.side*.41,.051*sin(phase+.74)+e.lean)
  head.position.set(0,.717,.092)
  head.rotation.set(-body.rotation.x*.95+.09*sin(phase+.23),-body.rotation.y*.78,.095*sin(e.age*3+variant)+e.lean)
  for(const {s,arm,wrist,hip,knee} of limbs){
   const step=s*sin(phase),lift=max(0,s*cos(phase))
   hip.rotation.x=-(.57*step+.52*lift)*pace-.12-.48*crouch+.48*s*flail
   knee.rotation.x=.235+pace*(.19+.98*lift)+crouch+.32*flail
   hip.rotation.z=s*(.06+.14*rise)
   const grab=strike*(s===e.side?1:.66)
   const reach=.16*sin(e.id*4+s*1.2)+.12*cos(e.age*4+s)
   arm.rotation.set(-.64+reach+.72*step*pace-.98*grab-.36*flail+.24*sin(phase*.5+s+variant),-.24*s,s*(.25+.21*lift+.42*flail-.24*grab))
   wrist.rotation.set(-.57-.36*pace+.45*grab+.19*cos(phase+s),0,-s*.21)
  }
  root.updateMatrixWorld(true)
  put(tunic,body,tint);put(tatters,body,tint);put(neck,body);put(faces[e.id%2],head);put(eyes,head)
  if(e.id%3===0)put(cowl,head,tint)
  for(const {s,arm,wrist,hip,knee} of limbs){
   const segment=e.limbs[s===1?1:0]
   segment.shoulder.setFromMatrixPosition(arm.matrixWorld)
   segment.elbow.setFromMatrixPosition(wrist.matrixWorld)
   segment.hand.set(0,-.381,.03).applyMatrix4(wrist.matrixWorld)
   segment.knee.setFromMatrixPosition(knee.matrixWorld)
   segment.foot.set(0,-.436,.074).applyMatrix4(knee.matrixWorld)
   put(sleeves,arm,tint);put(arms,wrist);put(pants,hip,tint);put(boots,knee,tint)
  }
  shadow.position.set(p.x,.021,p.z);shadow.rotation.x=-PI/2
  shadow.scale.set(1.57,1.18,1);shadow.updateMatrixWorld();put(shadows,shadow)
  e.head.setFromMatrixPosition(head.matrixWorld)
  e.chest.set(0,.38,0).applyMatrix4(body.matrixWorld)
 }
 return function draw(crowd){
  for(const b of batches)b.count=0
  for(const e of crowd)if(e.live||e.fall>0)pose(e)
  for(const b of batches){
   b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
  }
 }
}
