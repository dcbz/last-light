import {barkGeometry} from './bark.js'
import * as T from './three.js'
import {PI,V,group,mesh,box,cyl,line,compact,std,lit,glow,tex,soft,prop,hardware,limestone as hewn} from './scene.js'
import {archivolt} from './masonry.js'
import {stairs,chute,halfSpan} from './graveyard.js'
import {handheld} from './touch.js'

const {sin,cos,abs,min,max}=Math
const {lerp,smoothstep}=T.MathUtils
const sides=[-1,1]
const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// Signed distance to the worn edges of the processional way and its two
// branches. Grass, scattered gravel and the ground colour use the same line.
function path(x,z){
 const main=abs(x-16-.8*sin((z+7)*.32))-1.28
 const aisle=abs(z-3-.8*sin(x*.35))-1
 const east=abs(x-34-.84*sin((z+7)*.33))-.98
 const west=abs(x-chute-.5*sin((z+7)*.32))-.69
 return min(main,aisle,max(east,z-3),max(west,z-3))
}

// Generate the colour and surface data together. In the linear texture R
// carries height for the bump map and G controls microfacet roughness.
let earth
function earthMap(){
 if(earth)return earth
 const random=seeded(317),w=handheld?768:1536,h=w*7/16,data=new Uint8ClampedArray(w*h*4)
 const relief=new Uint8ClampedArray(data.length)
 const noise=Float32Array.from({length:256*256},()=>random()-.5)
 const at=(x,z)=>noise[(x&255)+(z&255)*256]
 function grain(x,z){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
  return lerp(lerp(at(i,j),at(i+1,j),a),lerp(at(i,j+1),at(i+1,j+1),a),b)
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=-8+i*48/w,z=14-j*21/h,k=(j*w+i)*4
  const patch=grain(x*.82,z*.82),moss=grain(x*4,z*4),dust=random()-.5
  const blend=smoothstep(path(x,z)+patch*.81+moss*.64+dust*.39,-.45,.42)
  const gravel=grain(x*12,z*12),chalk=random()<.022
  const rain=(1-blend)*smoothstep(-patch-.36*moss-.1*gravel,-.04,.28)
  const light=(1+.35*patch+.29*moss+.34*gravel+.48*dust+(chalk?.46:0))*(1-rain*.26)
  relief[k]=128+(92*gravel+47*dust+54*moss)*(1-rain*.89)+(chalk?66:0)
  relief[k+1]=181+51*blend+21*dust-128*rain
  relief[k+3]=255
  data[k]=lerp(149,66+32*moss,blend)*light
  data[k+1]=lerp(127,83+22*patch,blend)*light
  data[k+2]=lerp(101,55,blend)*light
  data[k+3]=255
 }
 function layer(pixels){
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),w,h)
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter;map.anisotropy=handheld?1:4;map.needsUpdate=true
  map.userData.shared=1
  return map
 }
 earth={color:layer(data),relief:layer(relief)}
 earth.color.colorSpace=T.SRGBColorSpace
 return earth
}

export function churchyard(scene,{solid,light,stone,slates,blocks,dark,brass,cover,walls}){
 const random=seeded(2467),between=(a,b)=>lerp(a,b,random())
 const yard=group(scene),g=group(yard),halo=[]
 const bark=std(0xd9d4ce,.015,.9)
 bark.map=tex('yew.webp');bark.normalMap=tex('yew-n.webp',false)
 const iron=hardware(0x504c53),gold=hardware(0xf7c375)
 const wax=prop('wax',0xffdeab,.54),fire=lit(0xffac4b)
 fire.color.multiplyScalar(4)
 const soil=std(0xffffff,0,1),ground=earthMap()
 soil.map=ground.color;soil.bumpMap=soil.roughnessMap=ground.relief;soil.bumpScale=.026
 const bed=mesh(yard,new T.PlaneGeometry(48,21),soil,16,0,3.5)
 const south=mesh(yard,new T.PlaneGeometry(48,20),soil,16,0,24)
 south.rotation.x=-PI/2;south.receiveShadow=true
 bed.rotation.x=-PI/2;bed.receiveShadow=true
 const shade=new T.MeshBasicMaterial({map:soft,color:0x07090a,transparent:true,depthWrite:false,opacity:.87})
 const patch=new T.PlaneGeometry()
 function shadow(x,z,w,d){
  const o=mesh(g,patch,shade,x,.012,z)
  o.scale.set(w,d,1);o.rotation.x=-PI/2
 }
 function ring(p,m,x,y,z,r,t,n=30){
  mesh(p,new T.TorusGeometry(r,t,5,n),m,x,y,z)
 }
 function tapers(p,x,y,z,n){
  for(let i=0;i<n;i++){
   const a=x+.117*(i-(n-1)*.5),b=z+between(-.05,.05),h=between(.12,.35)
   cyl(p,wax,a,y+h*.5,b,.04,.046,h,6)
   cyl(p,fire,a,y+h+.06,b,.002,.033,.134,5)
  }
 }
 // Tufts have individually splayed blades, with a dark root and silver
 // margins. Use one double-sided mesh for the entire verge.
 const blades=[],colors=[]
 function tuft(x,z,size){
  const green=between(.077,.24)
  for(let j=0;j<5;j++){
   const a=between(0,2*PI),u=x+between(-.1,.1),v=z+between(-.1,.1)
   const h=size*between(.55,1.3),r=between(.014,.037),lean=between(.14,.95)*h
   blades.push(u+r*cos(a),.004,v+r*sin(a),u-r*cos(a),.004,v-r*sin(a),
    u+lean*sin(a)-.038,h,v-lean*cos(a))
   colors.push(.025,.034,.011,.025,.034,.011,green*.84,green,green*.44)
  }
 }
 const pebble=new T.DodecahedronGeometry(1)
 for(let i=0;i<(handheld?2300:4950);i++){
  const x=between(-7.95,39.95),z=between(-6.98,33.98),d=path(x,z)
  if(d>between(-.37,.28))tuft(x,z,between(.06,.24))
  else if(random()<.36){
   const o=mesh(g,pebble,random()<.75?slates:stone,x,.002,z),r=between(.016,.086)
   o.scale.set(r,r*.32,r*.68);o.rotation.y=random()*PI
  }
 }
 // Give each yew its own silhouette, independent of the grass density and
 // twig budget. Keep the first forks above the hunter's head.
 const {limb,build}=barkGeometry(seeded(3381))
 function tree(x,z,r,h,far=false){
  const rng=seeded(41383+x*773+z*1907),range=(a,b)=>lerp(a,b,rng())
  const phase=range(0,PI*2),lean=range(.45,1.12),bend=range(0,PI*2)
  const add=(p,a,d,y)=>new V(p.x+d*cos(a),p.y+y,p.z+d*sin(a))
  const foot=new V(x,0,z)
  const height=h*range(.96,1.19)
  const spine=[new V(x,-.23,z)]
  for(const f of [.068,.18,.31,.425,.525,.61,.69,.76,.83,.91,1,1.085]){
   const p=add(foot,phase,lean*f*f,height*f)
   const twist=bend+f*8.3
   spine.push(add(p,twist,r*f*(.77+.39*sin(f*15+phase)),0))
  }
  limb(spine,[1.44,1.16,.94,.85,.83,.71,.6,.49,.4,.31,.21,.095,.004].map(v=>v*r),
   far?9:handheld?14:24,far||handheld?2:3)
  if(!far)for(let i=0;i<8;i++){
   const a=phase+i*PI/4+range(-.16,.16),s=range(-.5,.5),len=r*range(1.9,3.2)
   const root=(d,y,t)=>add(foot,a+s*t,len*d,y)
   limb([spine[2],root(.24,.59,0),root(.43,.26,.28),root(.69,.085,.56),root(.9,.025,1),root(1,-.07,.84)],
    [.16,.29,.232,.144,.079,.009],handheld?6:10,handheld?1:2)
  }
  for(let i=0;i<8;i++){
   const a=phase+i*2.4+range(-.37,.37),base=spine[i+4],s=rng()>.5?1:-1
   const reach=range(.45,.68)*(1-i*.083)*min(height,8)
   const lift=range(.14,.32)*height,turn=s*range(.25,.74),dip=range(-.38,.13)
   const radius=r*(.49-.051*i)
   const bough=[base,add(base,a,reach*.22,lift*.21),add(base,a+turn*.18,reach*.45,lift*.33+dip),
    add(base,a+turn*.53,reach*.69,lift*.44+dip),add(base,a+turn*.63,reach*.82,lift*.73),
    add(base,a+turn*.84,reach*.97,lift*.88),add(base,a+turn,reach,lift)]
   limb(bough,[1,.83,.61,.47,.28,.13,.006].map(v=>v*radius),
    far?5:handheld?6:10,far||handheld?1:2)
   // Grow side shoots from the bends, then split into fine, hooked tips.
   for(let j=0;j<3;j++){
    const p=bough[j+2],side=j===1?s:-s,dir=a+side*range(.46,1.42)+turn*.5
    const w=radius*(.38-j*.091),l=reach*range(.21,.55),rise=range(.55,1.54)*(1-i*.053)
    const elbow=add(p,dir,l*.48,rise*.32)
    const hook=add(p,dir+side*.24,l*.69,rise*.77)
    const tip=add(p,dir+side*.53,l,rise)
    if(!far||j!==1)limb([p,elbow,hook,tip],[w,w*.64,w*.33,.002],far||handheld?4:6,far||handheld?1:2)
    if(far||handheld&&j!==0)continue
    for(const [k,v] of [elbow,hook].entries()){
     const angle=dir-side*(k?.8:1.36),size=rise*(k?.41:.68)
     limb([v,add(v,angle,size*.51,size*.38),add(v,angle+.37,size*.73,size)],[w*(k?.29:.48),w*.18,.001],3)
    }
   }
  }
 }
 for(const [x,z,h] of [[-9,1,11],[-10,12,8],[-3,-9,10],[4,-11,7],[23,-10,12],[28,-9,8],
  [41,-6,10],[43,6,13],[40,37,8],[24,36,9],[7,37,12],[-5,37,7]])tree(x,z,.52,h,true)
 // The low stones are worn round at the shoulders. In alternate plots the
 // carved cross has survived, standing alone in a socket in the pedestal.
 const limestone=hewn(0xf1eddb),basalt=hewn(0x858895)
 const memorial=prop('memorial',0xffffff,.77)
 // Bevel the whole silhouette in one sweep. Project one inscription across
 // the flat front and map the reverse and bevels as untreated cut stone.
 function tablet(parent,w,h,d,variant){
  const curve=new T.Shape(),rise=h*.26
  curve.moveTo(-w,0);curve.lineTo(w,0);curve.lineTo(w,h-rise)
  curve.absellipse(0,h-rise,w,rise,0,PI)
  curve.closePath()
  const geo=new T.ExtrudeGeometry(curve,{depth:2*d-.048,bevelThickness:.024,
   bevelSize:.024,bevelSegments:2,curveSegments:10})
  const {position:p,normal:n,uv}=geo.attributes
  // ExtrudeGeometry is non-indexed. Split at triangle boundaries so each
  // batch retains a single material after the churchyard is compacted.
  const face=[],rim=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(n.getZ(i)>.9999){
    const u=.5+.48*x/w,v=.02+.96*y/h
    uv.setXY(i,(variant%2+u)/2,(1-Math.floor(variant/2)+v)/2)
    face.push(i)
   }else{
    const lateral=Math.abs(n.getX(i))>.6
    uv.setXY(i,(lateral?z:x)/1.48,(Math.abs(n.getY(i))>.6?z:y)/1.48)
    rim.push(i)
   }
  }
  for(const [indices,material] of [[rim,limestone],[face,memorial]]){
   const part=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(geo.attributes))part.setAttribute(name,attr)
   part.setIndex(indices)
   mesh(parent,part,material,0,.012,.024-d)
  }
 }
 function cross(p,m,x,y,z,r){
  box(p,m,x,y,z,.155*r,r,.144*r)
  box(p,m,x,y+.19*r,z,.66*r,.148*r,.149*r)
  for(const s of sides)box(p,m,x+s*.306*r,y+.19*r,z,.074*r,.218*r,.157*r)
 }
 function grave(c,index){
  const {x,z,w,d,h,kind}=c
  shadow(x,z,w*4+1.4,d*4+1.4)
  for(let i=0;i<8;i++)tuft(x+w*1.13*sin(i*.79),z+d*1.28*cos(i*.79),between(.21,.38))
  if(kind==='tree'){tree(x,z,min(w,d),h);return}
  const p=group(g,x,0,z),a=max(w,d),b=min(w,d)
  if(d>w)p.rotation.y=PI/2
  if(kind==='tomb'){
   solid(p,limestone,0,h*.45,0,2*a-.14,.86*h,2*b-.14)
   for(const y of [.09,h-.09])solid(p,basalt,0,y,0,a*2,.18,b*2)
   for(const s of sides){
    for(let i=-1;i<=1;i++){
     const u=i*a*.59
     solid(p,basalt,u,h*.48,s*(b-.062),a*.44,h*.39,.05)
     box(p,brass,u,h*.48,s*(b-.03),.036,h*.28,.025)
     box(p,brass,u,h*.53,s*(b-.03),.17,.033,.026)
    }
   }
   box(p,limestone,0,h+.015,0,1.38*a,.047,.127)
   for(const s of sides)box(p,limestone,-.264*a,h+.015,s*(.3325*b+.03175),.118,.047,.665*b-.0635)
   tapers(p,a*.71,h,b*.62,3)
   return
  }
  p.rotation.y+=between(-.18,.18)
  solid(p,basalt,0,.085,0,2*a,.17,2*b)
  const q=group(p,0,.13,0),high=h-.13
  q.rotation.z=between(-.132,.132);q.rotation.x=between(-.068,.068)
  if(index%3===0){
   solid(q,basalt,0,high*.14,0,a*1.67,.28*high,b*1.46)
   cross(q,limestone,0,high*.63,0,high*.74)
   if(index%2===0)ring(q,limestone,0,high*.77,0,.164*high,.046,16)
  }else{
   tablet(q,.79*a,high-.03,.53*b,index%4)
  }
  if(index%5===1)tapers(p,0,.17,b*.81,3)
 }
 let count=0
 for(const c of cover)if(c.z>=-7)grave(c,count++)
 const grass=new T.BufferGeometry()
 grass.setAttribute('position',new T.Float32BufferAttribute(blades,3))
 grass.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 grass.computeVertexNormals()
 mesh(yard,grass,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})).receiveShadow=true

 // Cast spearheads, twin rails and a coping of pale limestone. Skip the
 // railing where it would run through a mausoleum's projecting buttresses.
 function finial(p,u,y,v,r){
  cyl(p,iron,u,y+r,v,0,r*.56,2*r,4)
  cyl(p,iron,u,y-r*.36,v,r*.56,r*.17,r*.72,4)
 }
 for(const {kind,x,z,w,d} of walls){
  if(kind!=='fence')continue
  const p=group(g,x,0,z),span=max(w,d)*2
  if(d>w)p.rotation.y=PI/2
  solid(p,stone,0,.238,0,span,.476,.54)
  solid(p,blocks,0,.49,0,span,.113,.637)
  for(const y of [.73,1.78,1.9])box(p,iron,0,y,0,span,.064,.082)
  const count=Math.ceil(span/.278)
  for(let i=0;i<count;i++){
   const u=span*((i+.5)/count-.5)
   if(z===-7&&min(abs(x+u-16),abs(x+u-34))<4.25)continue
   const top=2.02+(i%2)*.089
   box(p,iron,u,(top+.5)/2,0,.043,top-.5,.043)
   finial(p,u,top,0,.108)
  }
  const bays=Math.round(span/4)
  for(let i=0;i<=bays;i++){
   const u=span*(i/bays-.5)
   if(z===-7&&min(abs(x+u-16),abs(x+u-34))<4.45)continue
   if(z===14&&abs(x+u-16)<3)continue
   if(d>w&&(i===0||i===bays))continue
   solid(p,slates,u,1.1,0,.57,2.2,.57)
   for(const y of [.4,1.95,2.18])solid(p,blocks,u,y,0,.68,.129,.68)
   cyl(p,stone,u,2.39,0,.12,.432,.32,4).rotation.y=PI/4
   finial(p,u,2.69,0,.21)
  }
 }
 // Raised central gate seen when turning back towards the lychgate.
 for(const s of sides){
  const x=16+s*2.5
  solid(g,blocks,x,1.68,14,.82,3.36,.82)
  for(const y of [.39,2.82,3.33])solid(g,slates,x,y,14,.98,.18,.98)
  cross(g,stone,x,3.93,14,1.12)
  for(let i=0;i<9;i++){
   const a=i*.24,h=3.3-.18*a*a
   box(g,iron,16+s*a,(h+.43)/2,14-.14,.062,h-.43,.062)
   finial(g,16+s*a,h,13.86,.16)
  }
  line(g,iron,[16,3.03,13.86],[x,2.12,13.86],.046)
 }
 ring(g,gold,16,2.49,13.79,.46,.055)
 cross(g,gold,16,2.34,13.76,1.06)

 const glass=new T.MeshBasicMaterial({map:tex('rose.png'),color:0x98caff})
 glass.color.multiplyScalar(3.35)
 const ember=lit(0xffae49);ember.color.multiplyScalar(1.65)
 function chapel(x,main){
  const p=group(g,x,0,-7),scale=main?1:.79
  p.scale.y=scale
  // A continuous stone gable with a genuine pointed opening. The curve is
  // shared with archivolt(), so the inner moulding hugs the cut stone.
  const shape=new T.Shape(),spring=2.93,rise=2.52,r=2.5
  shape.moveTo(-4.08,0);shape.lineTo(-4.08,6.58);shape.lineTo(0,10.96)
  shape.lineTo(4.08,6.58);shape.lineTo(4.08,0);shape.lineTo(r,0)
  for(const side of [1,-1])for(let i=0;i<=16;i++){
   const u=side===1?i/16:1-i/16
   shape.lineTo(side*r*(1-u*u),spring+rise*u*(1.55-.55*u))
  }
  shape.lineTo(-r,0);shape.closePath()
  const face=new T.ExtrudeGeometry(shape,{depth:.79,bevelEnabled:false})
  const uv=face.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3.6,uv.getY(i)/3.6)
  mesh(p,face,stone,0,0,-.89)
  // A glowing fanlight fills the wedge between the pitched stair ceiling
  // and the vault. Its sill hides the roof edge from the processional way.
  solid(p,slates,0,4.77,-.48,4.99,2.14,.38)
  solid(p,blocks,0,3.69,-.23,4.7,.16,.24)
  for(let j=-4;j<=4;j++){
   const h=1.29-.056*j*j
   box(p,ember,j*.394,3.8+h*.5,-.27,.24,h,.028)
   box(p,iron,j*.394,3.8+h*.5,-.246,.037,h,.037)
  }
  ring(p,gold,0,4.36,-.176,.48,.053)
  cross(p,iron,0,4.24,-.106,1.14)
  // Second gable and steep pitched slate roof above the stair tunnel.
  mesh(p,face,slates,0,0,-5.88)
  for(const side of sides){
   const u=side*3.29
   solid(p,stone,u,3.29,-3,1.56,6.58,5.05)
   solid(p,slates,side*2.11,8.83,-2.86,6.24,.29,6.38).rotation.z=-side*.82
   for(const y of [8.78,8.94]){
    solid(p,y<8.9?blocks:slates,side*2.13,y,.28,6.35,.21,.42).rotation.z=-side*.82
   }
   for(let j=0;j<7;j++){
    const t=(j+.55)/7
    cyl(p,blocks,side*4.09*t,11.29-t*4.38,.23,.015,.135,.42,4)
   }
   // Bundled jambs with high capitals, then the stepped buttress and
   // needle spire framing the roof against the open sky.
   for(let j=0;j<3;j++){
    const a=side*(2.57+j*.214),v=.23-j*.12
    cyl(p,j===1?slates:blocks,a,spring/2,v,.094,.126,spring,9)
    for(const y of [.16,.39,spring-.18,spring])
     cyl(p,y===spring?blocks:brass,a,y,v,.151,.148,y===.16?.32:.107,8)
   }
   for(const v of [0,-4.99]){
    const a=side*3.75
    for(const [y,w,h] of [[1.23,1.03,2.46],[3.72,.87,2.52],[5.88,.71,1.8]]){
     solid(p,blocks,a,y,v,w,h,w)
     solid(p,slates,a,y+h/2,v,w+.16,.18,w+.16)
    }
    cyl(p,stone,a,7.62,v,.432,.48,1.62,8)
    for(let j=0;j<8;j++){
     const t=(j+.5)*PI/4
     const q=group(p,a+.431*sin(t),7.6,v+.431*cos(t))
     q.rotation.y=t
     box(q,iron,0,0,0,.19,1.05,.02)
     if(v===0)box(q,ember,0,.06,.014,.07,.81,.011)
    }
    for(const y of [6.92,8.24,8.46])cyl(p,blocks,a,y,v,.56,.56,.13,8)
    cyl(p,slates,a,9.68,v,.025,.595,2.46,8)
    cyl(p,gold,a,10.78,v,.03,.145,.62,8)
    finial(p,a,11.17,v,.24)
   }
   // Votive shelves flanking the entrance.
   solid(p,blocks,side*3.28,1.02,.36,.82,.16,.48)
   tapers(p,side*3.28,1.1,.43,5)
   shadow(x+side*3.46,-6.78,4.5,3.7)
  }
  for(const [offset,m,v,width] of [[0,blocks,.12,.185],[.29,slates,.046,.147],[.53,blocks,.011,.115]]){
   archivolt(p,m,-r-offset,spring,v,r+offset,v,rise+offset,width)
  }
  // A backlit rose with eight cast-iron petals and brass tracery.
  const rose=group(p,0,7.58,-.041)
  mesh(rose,new T.CircleGeometry(1.29,48),glass)
  ring(rose,blocks,0,0,.07,1.44,.19,48)
  ring(rose,gold,0,0,.242,1.44,.038,48)
  ring(rose,iron,0,0,.027,1.241,.053,48)
  for(let i=0;i<8;i++){
   const petal=group(rose);petal.rotation.z=i*PI/4
   ring(petal,iron,0,.847,.041,.36,.036,18)
   box(petal,iron,0,.354,.045,.064,.42,.081)
   box(petal,gold,0,1.438,.29,.112,.112,.084).rotation.z=PI/4
  }
  ring(rose,gold,0,0,.085,.39,.047)
  cross(p,blocks,0,11.87,.17,1.84)
  cross(p,gold,0,11.87,.316,1.34)
  ring(p,brass,0,12.17,.156,.476,.069)
  glow(yard,x,7.59*scale,-6.54,0x86caff,6.3,6.3,.29)
  light(x,7.36*scale,-5.16,42,9,0x7ab7ff,true)
  light(x,2.41,-7.65,22,7,0xffa04d)
  halo.push(glow(yard,x,3.44*scale,-7.33,0xff8934,5.82,5.53,.25))
 }
 chapel(16,true);chapel(34,false)
 // An exposed coffin hoist marks the small west stair. Its double
 // runners and lanterns lead from the gravekeeper's lamp to the seal.
 const frame=group(g,chute,0,-7.2),r=halfSpan(chute)
 const wick=lit(0x7efed6)
 wick.color.multiplyScalar(2.6)
 for(const side of sides){
  const a=side*r
  solid(frame,blocks,a,.64,0,.67,1.28,.68)
  solid(frame,dark,a,2.68,0,.43,3.46,.45)
  for(const h of [1.25,1.58,3.41,4.23])solid(frame,brass,a,h,0,.49,.13,.54)
  line(frame,iron,[a,3.13,0],[a-side*.93,4.09,0],.111)
  solid(frame,dark,a+side*.43,2.96,0,1.09,.13,.14)
  const u=a+side*.81
  line(frame,iron,[u,2.95,0],[u,2.44,0],.039)
  cyl(frame,wick,u,2.15,0,.19,.15,.51,8)
  for(const k of [-1,1])cyl(frame,brass,u,2.15+k*.28,0,.21,.24,.091,8)
  shadow(chute+a,-6.72,2.14,2.14)
  light(chute+u,2.11,-6.72,12,6,0x68f7cc,true)
 }
 solid(frame,dark,0,4.21,0,4.67,.35,.59)
 for(const a of [-.41,.41]){
  ring(frame,iron,a,4.21,.33,.28,.063)
  cyl(frame,brass,a,4.21,.33,.115,.115,.28,9).rotation.x=PI/2
  line(frame,iron,[a,4.21,.33],[a,3.31,.33],.041)
 }
 solid(frame,iron,0,3.17,.37,1.49,.34,.14)
 for(const a of [-.51,0,.51])solid(frame,wick,a,3.17,.449,.081,.23,.023)
 for(const a of [-.55,.55])line(frame,iron,[a,3.01,.37],[a,2.85,.37],.028)
 // A broken arcade along the south boundary, overlooking the pyres.
 for(const x of [-6,0,6,12,18,24,30,36]){
  const h=x===12||x===30?2.65:4.85
  solid(g,stone,x,h/2,33.8,.78,h,.78)
  solid(g,blocks,x,h,33.8,.96,.29,.96)
  cross(g,limestone,x,h+.71,33.8,1.25)
  if(h>3&&x<36&&x!==6&&x!==24)archivolt(g,blocks,x,4.65,33.8,x+6,33.8,2.25,.25)
 }
 for(const x of [2,30]){
  for(const s of sides){
   solid(g,blocks,x+s*2.3,2.1,14,.63,4.2,.66)
   cyl(g,slates,x+s*2.3,4.53,14,.06,.65,1,4)
  }
  archivolt(g,stone,x-2.3,3.65,14,x+2.3,14,2.35,.23)
  light(x,3.5,14,28,8,0x86bbff,true)
 }
 for(const [x,z] of [[19,24],[27,20],[32,25]]){
  for(let i=0;i<9;i++){
   const a=i*2.4,u=x+.41*cos(a),v=z+.91*sin(a)
   const h=.5+.7*cos(i*13)**2
   cyl(g,fire,u,1.28+h/2,v,.008,.17,h,6)
  }
  light(x,2.45,z,24,8,0xff6d26)
  halo.push(glow(yard,x,1.86,z,0xff7320,3.7,3.3,.46))
 }
 compact(g)
 const trees=mesh(yard,build(),bark)
 trees.name='Blackthorn yews'
 trees.castShadow=trees.receiveShadow=true
 return (t,eye)=>{
  // Keep the yard visible through each opening from below.
  yard.visible=!eye||eye.z>=-17||stairs.some(x=>abs(eye.x-x)<halfSpan(x)+.5+(-17-eye.z)*.5)
  for(const [i,s] of halo.entries())s.material.opacity=.23+.017*sin(7*t+i)+.012*cos(11*t-i)
 }
}
