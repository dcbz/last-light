import * as T from './three.js'
import {group,mesh,box,cyl,line,oval,compact,lit,std,glow,soft,PI,hardware,limestone,prop,surface} from './scene.js'
import {archivolt,pier} from './masonry.js'
import {charnel} from './bone.js'

// Room-local batches keep the far side of the burial chambers out of the
// draw list. All heights below are world heights unless relative to a prop.
export function nest(scene,{solid,light,stone,slates,blocks,wood,brass,cover,sconces}){
 const ossuary=group(scene),crypt=group(scene),lair=group(scene)
 const base=-5
 const bone=std(0xe4d6b5,.04,.62),iron=hardware(0x463e42),flame=lit(0xffad3c)
 const cap=limestone(0xa09c9c),tomb=limestone(0xdbd6c2)
 const casket=surface('wood_table_001',0xca8561,1.5,.59)
 const wax=prop('wax',0xffe9c2,.52)
 flame.color.multiplyScalar(4.2)
 const vein=lit(0xe4192b)
 const shade=new T.MeshBasicMaterial({map:soft,color:0x07030b,transparent:true,opacity:.92,depthWrite:false})
 const foot=new T.PlaneGeometry()
 const {skull,finish}=charnel(scene)
 const hoop=(p,m,x,y,z,r,d)=>mesh(p,new T.TorusGeometry(r,d,5,28),m,x,y,z)
 const arch=(p,x,y,z,X,Z,rise,r=.16)=>archivolt(p,blocks,x,y,z,X,Z,rise,r)
 function candles(p,x,y,z){
  for(let i=-1;i<=1;i++){
   const h=.16+.081*(i+1),u=x+i*.126,v=z+.075*(i%2)
   cyl(p,wax,u,y+h/2,v,.044,.055,h,7)
   cyl(p,flame,u,y+h+.064,v,.004,.031,.136,6)
  }
 }
 // Recessed shelves on the cold side of the hall. Reuse the
 // skulls and their distance-based detail levels from St. Vesper.
 function niche(x,z,yaw){
  if(sconces.some(([a,b])=>Math.hypot(a-x,b-z)<1.36))return
  const p=group(ossuary,x,base,z)
  p.rotation.y=yaw
  solid(p,iron,0,1.69,.01,2.19,3.17,.047)
  for(const s of [-1,1]){
   solid(p,blocks,s*1.12,1.52,.07,.17,3.04,.32)
   solid(p,slates,s*1.12,3.03,.09,.29,.18,.41)
  }
  arch(p,-1.12,3.1,.11,1.12,.11,.93,.13)
  for(let i=0;i<4;i++){
   const h=.35+i*.67
   solid(p,slates,0,h,.135,2.2,.135,.4)
   box(p,brass,0,h,.338,.29,.093,.017)
   for(let j=-2;j<=2;j++){
    const u=.39*j,a=29*i+5*j+x+z,v=.153+.016*Math.sin(a)
    skull(x+u*Math.cos(yaw)+v*Math.sin(yaw),base+h+.067,z-u*Math.sin(yaw)+v*Math.cos(yaw),yaw,a)
   }
  }
  for(const i of [-1,1])cyl(p,iron,i*.588,1.67,.348,.022,.022,3.05,6)
  solid(p,blocks,0,3.145,.13,2.1,.15,.43)
  candles(p,0,3.22,.21)
 }
 for(const x of [-3.66,-1.08,1.5,4.08,6.66])niche(x,-35.64,0)
 for(const z of [-33,-30.4,-27.8,-25.2,-22.6,-20])niche(-5.64,z,PI/2)
 const updateBones=finish()
 light(1.5,-2.86,-33.7,22,9,0xffbc72)
 light(-3.65,-2.32,-26.5,22,9,0x7cd9dd,true)

 // Spring the vault ribs from the actual pier capitals. Stone bands
 // continue to the perimeter where a chamber has no freestanding piers.
 const underground=cover.filter(c=>c.z< -17)
 for(const [p,left,right,top] of [[ossuary,-6,9,-.5],[crypt,9,25,-.5],[lair,25,40,2.5]]){
  const supports=underground.filter(c=>c.kind==='pier'&&c.x>left&&c.x<right)
  const y=p===lair?-.54:-2.25
  const xs=[...new Set(supports.map(c=>c.x))].sort((a,b)=>a-b)
  const zs=[...new Set(supports.map(c=>c.z))].sort((a,b)=>a-b)
  if(!zs.length)zs.push(-34,-29,-24,-19)
  const edges=[left+.31,...xs,right-.31]
  for(const z of zs)for(let i=1;i<edges.length;i++)
   arch(p,edges[i-1],y,z,edges[i],z,top-y-.1,.185)
  const rows=[-35.72,...zs,-17.28]
  for(const x of xs)for(let i=1;i<rows.length;i++)
   arch(p,x,y,rows[i-1],x,rows[i],top-y-.1,.155)
  for(const c of supports){
   pier(p,(...args)=>solid(p,...args),blocks,slates,c,y-base)
   for(const h of [base+.6,y-.46])cyl(p,brass,c.x,h,c.z,c.w*.89,c.w*.89,.064,12)
  }
  // Paired archivolts frame the two approaches, leaving the full
  // collider opening between the jambs.
  for(const side of [-1,1]){
   const wall=side<0?left:right
   if(wall!==9&&wall!==25)continue
   const x=wall-side*.388
   for(const z of [-31,-21]){
    arch(p,x,-2.47,z-2.15,x,z+2.15,1.41,.15)
    for(const s of [-1,1]){
     cyl(p,slates,x,-3.76,z+s*2.17,.16,.18,2.51,10)
     cyl(p,brass,x,-2.53,z+s*2.17,.189,.213,.122,10)
    }
    box(p,brass,x,-1.12,z,.49,.35,.35).rotation.x=PI/4
   }
  }
 }

 for(const {kind,x,z,w,d,h} of underground){
  const room=x<9?ossuary:x<25?crypt:lair
  const blot=mesh(room,foot,shade,x,base+.015,z)
  blot.rotation.x=-PI/2;blot.scale.set(4*w+1.15,4*d+1.15,1)
  if(kind==='pier')continue
  const p=group(room,x,base,z),a=Math.max(w,d),b=Math.min(w,d),height=h-base
  if(d>w)p.rotation.y=PI/2
  if(kind==='coffin'){
   // Taper from the shoulder to a narrow foot, with an iron rim on
   // both halves of the lid and a line of red light in the seam.
   const shape=new T.Shape()
   shape.moveTo(-a,-b*.6);shape.lineTo(-a*.56,-b);shape.lineTo(a,-b*.53)
   shape.lineTo(a,b*.53);shape.lineTo(-a*.56,b);shape.lineTo(-a,b*.6);shape.closePath()
   const body=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false})
   const layer=(m,y,t,r)=>{
    // Lay the grain along the length of the lid. The sides need UVs
    // in metres after the extrusion is scaled to each band's thickness.
    const geo=body.clone(),{position:n,normal,uv}=geo.attributes
    const pitch=m.userData.tile||1
    for(let i=0;i<n.count;i++){
     const across=Math.abs(normal.getX(i))>.72
     const u=across?n.getY(i):n.getX(i)
     const v=Math.abs(normal.getZ(i))>.5?n.getY(i)*r:n.getZ(i)*t+y
     uv.setXY(i,(u*r+x)/pitch,(v+z)/pitch)
    }
    const o=mesh(p,geo,m,0,y,0)
    o.rotation.x=-PI/2;o.scale.set(r,r,t)
   }
   layer(casket,0,height-.2,.956)
   layer(iron,.075,.093,1)
   layer(brass,height-.25,.058,.987)
   layer(vein,height-.192,.017,.956)
   layer(iron,height-.175,.082,1)
   layer(casket,height-.093,.093,.924)
   for(const s of [-1,1]){
    box(p,brass,s*a*.54,height+.01,0,.09,.023,b*(s<0?1.88:1.22))
    for(const j of [-1,1]){
     const width=b*(s<0?.91:.59)
     cyl(p,iron,s*a*.54,height+.025,j*width*.84,.018,.023,.014,8)
    }
    const grip=hoop(p,brass,0,height*.48,s*b*.76,.105,.023)
    grip.rotation.y=s*.14
   }
   box(p,brass,0,height+.018,0,a*.83,.026,.068)
   box(p,brass,-a*.16,height+.018,0,.068,.026,b*.8)
  }else{
   solid(p,tomb,0,height*.49,0,2*a-.16,height*.94,2*b-.15)
   for(const y of [.095,height-.095])solid(p,cap,0,y,0,2*a,.19,2*b)
   solid(p,tomb,0,height-.243,0,2*a-.03,.106,2*b-.03)
   for(const s of [-1,1]){
    for(const i of [-1,0,1]){
     const u=i*a*.53
     solid(p,cap,u,height*.48,s*(b-.07),a*.44,height*.41,.043)
     box(p,brass,u,height*.48,s*(b-.045),.044,height*.31,.032)
     box(p,brass,u,height*.536,s*(b-.045),.17,.042,.035)
    }
    candles(p,s*a*.76,height,0)
   }
   box(p,brass,0,height+.01,0,a,.02,.09)
   box(p,brass,-a*.2,height+.012,0,.096,.023,b)
  }
 }
 // Suspended bronze thuribles down the central aisle, hanging just below
 // the crown of the vaults. A cold flame picks out the descent.
 const cold=lit(0x74e1f5)
 cold.color.multiplyScalar(2.4)
 for(const z of [-21,-31.5]){
  const p=group(crypt,17,-2.03,z)
  for(let i=0;i<6;i++){
   const a=i*PI/3,x=Math.cos(a)*.48,v=Math.sin(a)*.48
   line(p,iron,[x,0,v],[0,1.36,0],.021,.021,5)
   cyl(p,brass,x,0,v,.095,.042,.18,7)
   cyl(p,cold,x,.23,v,.008,.076,.36,6)
  }
  cyl(p,brass,0,1.39,0,.11,.04,.37,8)
  cyl(p,iron,0,-.085,0,.5,.19,.22,12)
  hoop(p,brass,0,0,0,.5,.042).rotation.x=PI/2
  glow(scene,17,-1.86,z,0x52d6ff,2.7,1.84,.43)
  light(17,-1.94,z,21,9,0x67d6ff,true)
 }
 for(const x of [11.5,14,20,22.5]){
  const p=group(crypt,x,base,-35.62)
  solid(p,slates,0,1.74,0,1.82,3.48,.15)
  arch(p,-.91,2.81,.16,.91,.16,1.21,.132)
  for(const s of [-1,1])solid(p,blocks,s*.9,1.4,.115,.169,2.8,.21)
  hoop(p,brass,0,2.12,.111,.45,.044)
  box(p,brass,0,1.85,.122,.117,1.82,.08)
  box(p,brass,0,2.12,.122,1.15,.117,.081)
  solid(p,blocks,0,.76,.133,1.97,.14,.54)
  candles(p,0,.83,.27)
 }

 // A split reliquary growing out of the north wall. The branching
 // vessels taper toward their tips; each has a glowing thread laid
 // along the raised ridge. Keep the low roots against the masonry.
 const bark=std(0x571325,.1,.37),shell=std(0x2e1321,.19,.34)
 bark.roughnessMap=shell.roughnessMap=stone.roughnessMap
 bark.normalMap=shell.normalMap=wood.normalMap
 bark.normalScale.setScalar(.28);shell.normalScale.setScalar(.16)
 bark.emissive.setHex(0x230513)
 shell.emissive.setHex(0x12040b)
 const shrine=group(lair,32.5,-1.58,-35.59)
 const blood=light(32.5,-1.96,-33.52,49,13,0xff213d,true)
 const bloom=glow(scene,32.5,-1.49,-34.01,0xff112b,5.4,5.8,.44)
 function sinew(p,material,coords,width,steps=14){
  const path=new T.CatmullRomCurve3(coords.map(a=>new T.Vector3(...a)))
  const tube=new T.TubeGeometry(path,steps,width,5,false)
  const v=tube.attributes.position,point=new T.Vector3()
  for(let i=0;i<=steps;i++){
   const mid=path.getPointAt(i/steps)
   for(let j=0;j<=5;j++){
    const k=i*6+j
    point.fromBufferAttribute(v,k).lerp(mid,(i/steps)**1.6*.97)
    v.setXYZ(k,point.x,point.y,point.z)
   }
  }
  mesh(p,tube,material)
 }
 function root(p,coords,r){
  sinew(p,bark,coords,r)
  sinew(p,vein,coords.map(([x,y,z],i)=>[x,y,z+r*(1-.8*i/(coords.length-1))]),r*.19)
 }
 for(const s of [-1,1]){
  for(const [i,end] of [-3.32,-1.5,.48,2.21,3.82].entries()){
   const y=(i-2)*.43,spread=6.83-.63*Math.cos(i*2+s)**2
   root(shrine,[[s*.43,y,.61],[1.81*s,y+.37,.28],[s*3.12,y-.31,.19],
    [s*4.61,end*.78+.45*s,.11],[s*spread,end,.08]],.17+.057*Math.cos(i+s))
   sinew(shrine,shell,[[s*3,y-.23,.16],[3.97*s,end*.23-.28,.164],
    [4.62*s,end*.83-.36,.149],[5.74*s,end-.5,.061]],.105)
  }
  root(shrine,[[s*.38,1.11,.32],[s*.81,2.74,.29],[2.36*s,3.95,.46],
   [s*3.41,3.92,2.97],[s*4.53,3.97,5.58]],.23)
  for(let i=0;i<6;i++){
   const y=1.34-.57*i,r=1.83-.067*(i-2)**2
   sinew(shrine,bone,[[s*.24,y+.46,.19],[s*r*.81,y+.59,.34],
    [s*r,y+.13,.69],[r*.7*s,y-.42,1.08],[r*.29*s,y-.53,1.38]],.122,13)
  }
  // Horns curve through the broken top of the cage.
  sinew(shrine,bone,[[s*.64,1.2,.22],[s*1.34,2,.52],[s*1.28,2.56,.54],[s*1.84,3.31,.27]],.195)
  root(shrine,[[s*.57,-1,.44],[s*1.27,-1.82,.18],[s*1.48,-2.93,.18],[s*2.29,-3.32,.08]],.194)
 }
 const heart=group(scene,32.5,-1.58,-34.92)
 oval(heart,shell,0,.22,.12,1.07,1.58,.8)
 oval(heart,vein,0,.21,.6,.53,1.42,.49).rotation.z=-.13
 for(const s of [-1,1]){
  const node=oval(heart,bark,s*.63,.27,.38,.56,1.55,.67)
  node.rotation.z=.19*s-.08
  sinew(heart,shell,[[s*.24,1.89,.59],[s*.58,1.09,.92],
   [s*.33,.38,1.12],[s*.5,-.57,.99],[s*.11,-1.48,.54]],.201)
  for(let i=0;i<4;i++){
   const y=1.23-.56*i+.14*s
   sinew(heart,shell,[[s*.72,y,.87],[s*.53,y-.23,1.05],
    [s*.17,y-.37,1.11],[-s*.01,y-.74,1.07]],.084,8)
  }
 }
 heart.scale.z=.51
 compact(heart)

 // Silk-wrapped roosts hang high on either side of the fighting floor.
 for(const [x,z,len,r] of [[27,-32,1.72,.43],[28,-28,1.17,.33],[29.2,-29,2.04,.46],
  [36.3,-32,1.75,.36],[37.6,-26,2.22,.46],[38.45,-25,1.42,.3],[35.2,-22,1.58,.41],[30,-21,1.9,.38]]){
  const p=group(lair,x,2.46,z)
  const y=-len-.41
  cyl(p,bark,0,-.44,0,.17,.044,.98,6)
  oval(p,shell,0,y,0,r,len*.56,r)
  for(let i=0;i<5;i++){
   const a=i*PI*.4
   const u=Math.cos(a)*r,v=Math.sin(a)*r
   sinew(p,i===2?vein:bark,[[0,-.46,0],[u*.95,y+.38*len,v*.96],
    [u-v*.45,y,v+u*.45],[-v*.65,y-.49*len,u*.65],[0,y-.68*len,0]],.05,9)
  }
 }
 for(const p of [ossuary,crypt,lair])compact(p)
 return (t,eye)=>{
  if(eye)updateBones(eye)
  // One heavy beat, then a lighter echo. Only the heart itself moves.
  const wave=t*4.4
  const beat=(.5+.5*Math.cos(wave))**12+.43*(.5+.5*Math.cos(wave-1.47))**16
  heart.scale.set(1+beat*.078,1+beat*.04,.51+beat*.084)
  blood.p=46+beat*16
  vein.color.setRGB(1.4+beat,.008+.027*beat,.033+.036*beat)
  bloom.material.opacity=.33+.16*beat
 }
}
