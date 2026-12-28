import {denFace} from './den-face.js'
import {denHand} from './den-hands.js'
import * as T from './three.js'
import {denSurfaces,complexion} from './den-surfaces.js'
import {group,mesh,oval,compact,glow} from './scene.js'

const {PI,sin,cos,pow}=Math,TAU=2*PI,sides=[-1,1]

// Parametric panels for the pleated skirts and the webbing between wing fingers.
export function panel(g,m,n,h,point,closed=false){
 const pos=[],uv=[],ix=[],geo=new T.BufferGeometry()
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
  let u=i/n,v=j/h,k=j*(n+1)+i
  pos.push(...point(u,v));uv.push(u,v)
  if(i*j)ix.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 if(closed){
  const normals=geo.attributes.normal,tmp=new T.Vector3()
  for(let j=0;j<=h;j++){
   const k=j*(n+1)
   tmp.fromBufferAttribute(normals,k).add(new T.Vector3().fromBufferAttribute(normals,k+n)).normalize()
   normals.setXYZ(k,tmp.x,tmp.y,tmp.z);normals.setXYZ(k+n,tmp.x,tmp.y,tmp.z)
  }
 }
 return mesh(g,geo,m)
}

// Sweep a taper along an anatomical centreline. The first radius is across
// the limb, the second is front-to-back. Transport the frame through bends
// so a hooked talon never inverts as it curls toward the camera.
export function sweep(g,m,path,n=8,steps=1){
 const axis=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
 const count=(path.length-1)*steps
 const front=new T.Vector3(0,0,1),right=new T.Vector3()
 let core,x,y
 panel(g,m,n,count,(u,v)=>{
  if(!u){
   const k=Math.round(v*count),dir=axis.getTangent(v)
   right.crossVectors(dir,front).normalize()
   front.crossVectors(right,dir).normalize()
   core=axis.getPoint(v)
   const i=Math.min(path.length-2,Math.floor(k/steps)),a=path[i],b=path[i+1],f=k/steps-i
   x=a[3]*(1-f)+b[3]*f;y=(a[4]??a[3])*(1-f)+(b[4]??b[3])*f
  }
  return core.clone().addScaledVector(right,sin(TAU*u)*x).addScaledVector(front,cos(TAU*u)*y).toArray()
 },true)
}
const bead=new T.SphereGeometry(1,6,4)
const spur=(g,m,...path)=>sweep(g,m,path,6)
const profile=(rows,v)=>{
 const t=v*(rows.length-1),k=Math.min(rows.length-2,Math.floor(t))
 return rows[k].map((q,i)=>q+(rows[k+1][i]-q)*(t-k))
}
export function bodice(g,m,rows,n=32){
 panel(g,m,n,rows.length-1,(u,v)=>{
  const [y,a,b,z=0]=profile(rows,v)
  return [a*sin(TAU*u),y,b*cos(TAU*u)+z]
 },true)
}
// Mirroring inside a batch reverses winding when compact bakes transforms.
// Never touch the shared primitives used elsewhere in the level.
export function mirroredBatch(group){
 for(const part of group.children)if(part.scale.x<0)part.traverse(o=>{
  if(!o.isMesh)return
  o.geometry=o.geometry.clone()
  const ix=o.geometry.index.array
  for(let i=0;i<ix.length;i+=3){
   const a=ix[i];ix[i]=ix[i+1];ix[i+1]=a
  }
 })
 compact(group)
}

export function denMother(low=false){
 const root=new T.Group(),body=group(root),armor=group(body),skirt=group(body)
 const targets=[],wings=[],arms=[],eyes=[]
 const target=(bone,x,y,z,r,zone='body')=>targets.push({bone,center:new T.Vector3(x,y,z),r,zone})
 const {skin,ivory,gold,ebony,cloth,web,ruby,fire,dark,veil}=denSurfaces()
 const faceSkin=complexion(skin)
 const ring=(g,m,x,y,z,r,w)=>mesh(g,new T.TorusGeometry(r,w,6,72),m,x,y,z)
 // Three trains with overlapping, trailing hems. The wide panels pull
 // backwards at the foot; the narrow front stole hangs nearly vertically.
 for(let [layer,m] of [veil,cloth,veil].entries()){
  const fold=(u,v)=>{
   let a=(u-.5)*(layer===2 ? .93 : TAU)+.11*sin(v*4)+.08*v*v
   const back=1-cos(a),hem=Math.abs(sin(7*a))**2,outer=layer===1
   const pleat=.48*cos(14*a+v)+.16*sin(29*a-2*v)+.18*sin(9*a+.8*v)
   let d=.62+.135*sin(v*PI)+v*v*(1.1+.39*back)+(.073+.29*v)*pleat
   let y=3.7-3.53*v+v**4*(.25*hem+.076*sin(57*a)+.15*sin(3*a+1))
   if(outer)y+=v*(.89*cos(a)+.76)
   d+=layer*.076+v*.12*layer-.135*(1-v)**5
   return [sin(a)*d,y,cos(a)*d*.73-v*v*.58]
  }
  panel(skirt,m,layer===2?28:132,14,fold)
  if(layer)for(let k=0;k<(layer===2?4:14);k++){
   let u=layer===2?[.01,.065,.935,.99][k]:k/14
   spur(skirt,gold,...Array.from({length:10},(_,i)=>[...fold(u,i/9),.012]))
  }
  if(layer)spur(skirt,gold,...Array.from({length:layer===2?29:133},(_,i)=>[...fold(i/(layer===2?28:132),.987),.016]))
 }
 compact(skirt)

 // A cinched waist and convex breastplate under overlapping lancet ribs.
 bodice(armor,ebony,[[3.18,.76,.56],[3.38,.72,.52],[3.8,.555,.45],[4,.58,.49],[4.23,.73,.56],[4.47,.84,.68],[4.68,.87,.64],[4.87,.95,.48],[5.04,.81,.39],[5.17,.4,.34],[5.19,0,0]])
 bodice(armor,skin,[[5.08,.42,.34],[5.3,.254,.245],[5.64,.226,.21],[5.79,.21,.195]])
 bodice(armor,ebony,[[5.06,.435,.36],[5.19,.33,.31],[5.35,.266,.264],[5.37,.246,.246]])
 for(let i=0;i<3;i++){
  const y=5.1+i*.11,r=.388-i*.054
  bodice(armor,gold,[[y-.018,r-.012,r*.91-.01],[y,r+.009,r*.91+.009],[y+.018,r-.012,r*.91-.01]])
 }
 for(let s of sides){
  const p=group(armor);p.scale.x=s
  // Lacquered fluted pauldrons with overhanging cusps and rolled edges.
  for(let i=0;i<3;i++){
   const plate=(u,v)=>{
    const a=(u-.5)*PI*1.24,b=a*.72
    return [.69+.38*v+i*.181+v**4*.24*cos(a)**6,4.75-i*.116+.49*cos(b)+.053*sin(PI*v)-.044*v+.2*v**5*cos(a)**8,.51*sin(b)*(1-.17*v)]
   }
   panel(p,veil,20,8,plate)
   spur(p,gold,...Array.from({length:21},(_,k)=>[...plate(k/20,1),.027]))
   sweep(p,ebony,[[.91+.19*i,4.92-.115*i,.14,.18],[1.11+.19*i,5.25-.115*i,.16,.143],[1.34+.19*i,5.44-.115*i,.09,.085],[1.55+.21*i,5.79-.115*i,-.05,0]],10,2)
  }
  oval(p,ebony,1.06,4.86,0,.455,.34,.45)
  for(let i=0;i<6;i++){
   const y=3.55+i*.24,x=[.661,.61,.622,.748,.862,.899][i],z=[.492,.48,.55,.653,.704,.608][i]
   sweep(p,gold,[[x-.08,y+.127,-.29,.02],[x,y+.08,.02,.048,.027],[x*.82,y+.043,z*.62,.077,.043],[x*.54,y-.012,z*.908,.061,.031],[i>2?.24:.04,y-.234,z+.056,.009]],8,2)
  }
  for(let i=0;i<2;i++){
   sweep(p,gold,[[.001,3.18-i*.18,.667,.041],[.34,3.31-i*.135,.566,.043],[.663,3.54-i*.138,.192,.028],[.709,3.66-i*.147,-.052,.023]],6,3)
  }
  // Articulated hip guards, folded like beetle elytra.
  for(let i=0;i<3;i++){
   const path=[[.159,3.41-i*.137,.61,.025,.022],[.56,3.565-i*.157,.43,.114,.068],[.793,3.588-i*.2,.09,.156,.084],[1.071+i*.034,3.85-i*.26,-.065,.003]]
   sweep(p,ebony,path,10,3)
   sweep(p,gold,path.map(([x,y,z,r])=>[x,y-.5*r,z+r*.46,.015]),6,2)
  }
  for(let i=0;i<4;i++){
   let x=.54+i*.103
   sweep(p,cloth,[[.19,4.69,-.29,.23],[x,5.24,-.41,.23],[x+.185,5.62,-.31,.126],[x+.38,6.33-.194*i,-.31,0]],8,2)
  }
 }
 // Banded girdle covers the junction between the swaying skirt and corset.
 bodice(armor,ebony,[[3.36,.773,.669],[3.5,.751,.621],[3.731,.691,.534],[3.773,.55,.448]])
 bodice(armor,gold,[[3.676,.684,.54],[3.701,.721,.57],[3.735,.679,.539]])
 sweep(armor,gold,[[0,3.018,.686,0],[0,3.262,.69,.126,.06],[0,3.49,.672,.077,.064],[0,3.691,.563,0]],8)
 sweep(armor,ruby,[[0,3.171,.746,0],[0,3.306,.741,.052,.034],[0,3.456,.732,0]])
 mirroredBatch(armor)
 target(body,0,3.47,0,.8)
 target(body,0,4.53,-.08,.98)
 target(skirt,0,2.34,-.1,.88)
 target(skirt,0,1.15,-.32,1.09)

 const heart=group(body,0,4.37,.72)
 // Faceted relic suspended inside a pointed reliquary rather than a flat icon.
 sweep(heart,ruby,[[0,-.41,.05,0],[0,-.106,.03,.211,.15],[0,.118,.04,.246,.194],[0,.331,.02,.152,.101],[0,.431,0,0]],9)
 for(let s of sides){
  sweep(heart,gold,[[0,-.571,.004,.009],[s*.196,-.209,.068,.041],[s*.326,.079,.051,.043],[s*.268,.287,.014,.033],[0,.55,-.035,.014]],8,3)
  for(let i=0;i<3;i++)spur(heart,ebony,[s*.374,.286-.186*i,-.02,.047],[s*.235,.153-.162*i,.135,.045],[s*.103,.131-.149*i,.227,0])
 }
 sweep(heart,fire,[[0,-.257,.226,0],[0,.053,.23,.041],[0,.241,.228,0]])
 compact(heart)
 const flare=glow(heart,0,0,.29,0xff1832,1.8,2.1)
 target(heart,0,0,.12,.46,'head')

 const head=group(body,0,5.79,.18),skull=group(head)
 const animateFace=denFace(head,faceSkin,ivory,low)
 const garnet=ruby.clone()
 garnet.emissive.setHex(0x650618);garnet.roughness=.29
 garnet.onBeforeCompile=ruby.onBeforeCompile
 bodice(skull,ebony,[[.213,.346,.389],[.298,.348,.367],[.398,.293,.309],[.502,.174,.21],[.557,0,0]])
 bodice(skull,gold,[[.208,.344,.386],[.227,.355,.401],[.25,.343,.382]])
 for(let s of sides){
  const p=group(skull);p.scale.x=s
  sweep(p,skin,[[.261,-.062,0,.082,.049],[.381,-.019,-.061,.096,.045],[.479,.048,-.114,.064,.031],[.646,.227,-.24,0]],8,3)
  sweep(p,dark,[[.314,-.083,.044,.022],[.394,-.017,-.021,.039],[.545,.123,-.135,0]])
  // Swept horns under an openwork crown. Raised wire catches grazing light.
  const horn=[[.249,.25,-.096,.175],[.473,.46,-.171,.157],[.735,.632,-.32,.122],[.87,.91,-.374,.078],[.811,1.153,-.322,.042],[.647,1.38,-.241,0]]
  sweep(p,ebony,horn,14,4)
  for(let i of [-1,1])sweep(p,gold,horn.map(([x,y,z,r])=>[x+i*.37*r,y,z+.92*r,r*.117]),6,3)
  for(let i=s===1?0:1;i<3;i++){
   const x=.102*i,y=1.18-i*.171,z=.383-x*.57
   for(let d of sides)sweep(p,gold,[[x,.186+x*.5,z,.012],[x*1.42+d*.058,.389,z+.045,.025],[x*1.86+d*.063,.564,z,.025],[x*2.19+d*.022,.68,z-.064,.012],[x*2.38,y,z-.147,0]],6,3)
  }
  sweep(p,gold,[[0,.099,.426,.012],[.134,.221,.379,.026],[.295,.294,.258,.031],[.467,.436,.107,.019],[.591,.76,-.031,0]],8,3)
  for(let i=0;i<6;i++)mesh(p,bead,gold,.385,-.077-.037*i,.011).scale.setScalar(.019)
  sweep(p,garnet,[[.385,-.27,.011,.01],[.385,-.36,.011,.037],[.385,-.456,.011,0]])
 }
 sweep(skull,garnet,[[0,.14,.431,0],[0,.272,.438,.051],[0,.411,.424,0]])
 mirroredBatch(skull)
 for(let s of sides)eyes.push(glow(head,s*.134,.003,.368,0xff862a,.119,.071))
 target(head,0,.015,0,.513,'head')

 const train=group(head,0,.316,-.021)
 for(let s of sides){
  const edge=(u,v)=>{
   const a=1.176+u*2.011+.112*cos(v*6+u*9)
   const r=.37+.091*v+.78*v*v+.076*sin(39*u+4*v)*(.34+v)
   return [s*sin(a)*r,-v*(1.77+u+.27*sin(17*u))+.107*cos(11*u),r*cos(a)-.49*v*v]
  }
  panel(train,veil,43,19,edge)
  for(let u of [0,.034])spur(train,gold,...Array.from({length:13},(_,i)=>[...edge(u,i/12),.009]))
 }
 compact(train)

 const halo=group(body,0,5.94,-.69)
 ring(halo,gold,0,0,0,1.37,.045)
 ring(halo,fire,0,0,0,1.47,.014)
 for(let i=0;i<36;i++){
  let p=group(halo);p.rotation.z=i*TAU/36
  spur(p,gold,[0,1.33,0,.05],[0,i%4?1.57:1.99,0,0])
  if(!(i%4))oval(p,ruby,0,1.45,.047,.065,.137,.058)
 }
 compact(halo)
 for(let s of sides){
  let half=group(body);half.scale.x=s
  const arm=group(half,1.13,4.82,0)
  // Separate pivots at shoulder, elbow and wrist. The hand closes in
  // toward the breastbone while gathering a spell, opening on release.
  sweep(arm,skin,[[0,.12,0,.131],[.023,-.154,0,.244],[.055,-.36,-.018,.204],[.074,-.63,.005,.169,.212],[.095,-.81,.015,.153],[.117,-1.069,.016,.132],[.129,-1.166,.005,.085]],14,3)
  sweep(arm,ebony,[[.046,-.316,-.023,.21],[.052,-.367,-.019,.232],[.062,-.459,-.012,.221],[.07,-.63,.002,.201,.226],[.079,-.669,.003,.171]],12)
  for(let j=0;j<2;j++){
   let y=-.378-j*.231,r=.225-j*.014
   sweep(arm,gold,[[.059,y+.018,-.009,r-.014],[.061,y,-.009,r+.01],[.065,y-.014,-.009,r-.015]],12)
  }
  compact(arm)
  const fore=group(arm,.121,-1.08,.009)
  sweep(fore,ebony,[[0,.1,0,.087],[.02,0,0,.178],[.03,-.19,.031,.209],[.03,-.36,.039,.184],[.017,-.71,.01,.119],[0,-.88,0,.118],[0,-.913,0,.088]],14,2)
  for(let i of sides){
   sweep(fore,gold,[[i*.037,-.94,.093,0],[i*.077,-.721,.109,.017],[i*.133,-.401,.188,.021],[i*.109,-.162,.215,.038],[i*.029,.083,.152,0]],6,3)
  }
  sweep(fore,ebony,[[.129,-.64,.063,.012],[.233,-.338,.041,.079],[.316,-.151,0,.083],[.43,.172,-.099,.021],[.49,.27,-.13,0]],9,2)
  for(let y of [-.744,-.826])sweep(fore,gold,[[.016,y+.022,.01,.122],[.012,y,.01,.143],[.01,y-.023,.01,.123]],14)
  compact(fore)
  const hand=group(fore,0,-.865,0)
  const grip=denHand(hand,{skin,ebony,ivory,gold,ruby,dark},low)
  arms.push({arm,fore,hand,grip})
  target(arm,.07,-.28,0,.359,'limb')
  target(arm,.097,-.864,0,.292,'limb')
  target(fore,.032,-.316,.037,.331,'limb')
  target(hand,0,-.229,.054,.302,'limb')

  const wing=group(half,.54,4.78,-.52)
  wings.push(wing)
  const wrist=[2.51,2.36,-.63],tips=[[5.99,.55,-1.98],[5.69,-1.68,-1.85],[4.58,-3.15,-1.49],[3.03,-3.97,-.89],[1.52,-3.51,-.59],[.08,-2.51,-.07],[0,-.26,0]]
  function finger(i,v){
   const arc=sin(v*PI),tip=tips[i]
   return wrist.map((x,j)=>x*(1-v)+tip[j]*v+arc*[.689-.114*i,.63-.186*i,.44][j])
  }
  for(let i=0;i<tips.length;i++){
   if(i<tips.length-1){
    const membrane=(u,v)=>{
     const a=finger(i,v),b=finger(i+1,v)
     const drape=sin(PI*u)*v**2
     const pleat=(.097*sin(PI*u*5)*v+.21*sin(PI*u))*sin(PI*v)
     return a.map((x,j)=>x*(1-u)+b[j]*u+drape*[i<2?-.58:-.146,i<2?.291:.743,-.28][j]-(j===2?pleat:0))
    }
    panel(wing,web,17,18,membrane)
    for(let u of [.238,.764])spur(wing,cloth,...[.092,.241,.389,.516,.671,.821,.979].map(v=>[...membrane(u,v),.034*(1-v)]))
    spur(wing,ebony,...Array.from({length:18},(_,j)=>[...membrane(j/17,1),.017]))
   }
   const radius=i===0||i===6 ? .196 : .103
   sweep(wing,ebony,Array.from({length:13},(_,k)=>[...finger(i,k/12),radius*(1-k*.077)]),10)
   if(i<5){
    const [x,y,z]=tips[i]
    sweep(wing,ivory,[[...finger(i,.931),.035],[x,y,z,.021],[x-.038,y-.109,z+.039,.016],[x-.163,y-.216,z+.137,0]],7,2)
   }
  }
  sweep(wing,ebony,[[0,0,0,.298],[.893,.23,-.16,.223],[1.34,.489,-.251,.188],[1.71,1.38,-.287,.126],[...wrist,.197]],12,4)
  sweep(wing,ivory,[[...wrist,.128],[2.521,2.582,-.523,.084],[2.751,2.831,-.531,.04],[2.826,3.039,-.519,0]],11,3)
  for(let i=0;i<6;i++){
   let [x,y,z]=finger(0,.128+i*.116)
   sweep(wing,ebony,[[x,y,z,.127],[x+.132,y+.087,z,.118],[x+.316,y+.297-.033*i,z-.1,.052],[x+.521,y+.49-.06*i,z-.21,0]],7,2)
  }
  compact(wing)
  // Flex the entire wing tip, including its trailing edge and finger spines,
  // with one GPU morph. The shoulder remains fixed to the body.
  for(const part of wing.children){
   const geo=part.geometry,pos=geo.attributes.position,flex=pos.clone()
   for(let k=0;k<pos.count;k++){
    const influence=Math.max(0,pos.getX(k)-1.56)**2*.056
    flex.setXYZ(k,pos.getX(k)-.31*influence,pos.getY(k)-.64*influence,pos.getZ(k)+1.12*influence)
   }
   geo.morphAttributes.position=[flex]
   part.updateMorphTargets()
  }
  for(let i=0;i<5;i++)target(wing,1.49+i*.85,1.24+.46*sin(i),-.44-i*.243,.72,'limb')
 }
 let t=0,cast=0,gather=0
 function tick(dt,e,ms){
  const phase=ms.phase||1
  const fall=e.state==='down'?1-Math.min(1,Math.max(0,e.death/1.06)):0
  const progress=ms.castProgress||0
  cast+=((ms.chant>0?1:0)-cast)*(1-Math.exp(-dt*9))
  t+=dt*(1.6+phase*.48)
  gather+=(cast*(1-.79*progress)-gather)*(1-Math.exp(-dt*6))
  const flap=sin(t),pulse=pow(.5+.5*cos(3*t),5)
  body.position.y=.12+.139*flap+.34*cast-fall*4.32
  body.rotation.x=.035*cos(t)+fall*.39
  skirt.rotation.y=.092*cos(t-.43)
  head.rotation.x=.247+.071*sin(t*.63)-.4*cast+fall*.74
  head.rotation.y=.135*sin(t*.68)
  animateFace(.095+.042*sin(t*1.24)+.435*cast)
  halo.rotation.z=t*.071;halo.visible=!!e.ward&&!fall
  ruby.emissiveIntensity=.97+.33*phase+pulse
  web.emissiveIntensity=.64+.47*cast+.04*pulse
  fire.emissiveIntensity=2+cast*2
  heart.scale.setScalar(1+.124*pulse+.16*cast)
  flare.material.opacity=.67+.28*pulse
  for(let i=0;i<2;i++){
   eyes[i].material.opacity=.18+.21*cast
   const w=wings[i],{arm,fore,hand}=arms[i],idle=sin(t*.694+i*1.7)
   w.rotation.y=.164*cos(t)-.12+fall*.9
   w.rotation.z=.128*flap-.067+.129*cast-.51*fall
   w.rotation.x=.085*cos(t-.55)
   for(const part of w.children)part.morphTargetInfluences[0]=.5+.48*sin(t-.914+i*.124)
   arms[i].grip(gather,t+i*.6)
   arm.rotation.z=.418+.124*idle+cast*1.216
   arm.rotation.x=.208+.089*cos(t*.633+i*2)-.63*cast
   fore.rotation.x=-.981+.13*idle-.66*gather
   fore.rotation.z=.039+.157*idle+.673*cast
   hand.rotation.x=.727+.18*cos(t*.69+i)-.41*cast
   hand.rotation.y=.367+.094*idle-.41*gather
   hand.rotation.z=.074+.105*idle-.47*gather
  }
  train.rotation.z=.039*cos(t*.691)
  train.rotation.x=-head.rotation.x+.084*sin(t*.5)
 }
 return {root,tick,targets}
}
