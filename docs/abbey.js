import * as T from './three.js'
import {group,box,oval,cyl,line,mesh,compact,std,lit,glow,soft,tex,PI,limestone,hardware,prop} from './scene.js'
import {pier,archivolt} from './masonry.js'
import {vaultWorks} from './vault-works.js'
import {heights,sector,floorY} from './abbessberg.js'

export function abbey(scene,{solid,light,stone,slates,wood,blocks,dark,brass,cover,portals,sconces}){
 const g=group(scene),fixtures=group(scene),cold=0x64d9ff,amber=0xffaa52
 const wax=prop('wax',0xffe7b5,.52),flame=lit(0xffb13e),jade=lit(0x5eced9)
 flame.color.multiplyScalar(4.5)
 jade.color.multiplyScalar(1.52)
 const iron=hardware(0x52473e),gilt=hardware(0xffcd75)
 const tombstone=limestone(0xd4d6c6),cap=limestone(0xa1a4a2)
 const velvet=std(0xa0162e,.02)
 velvet.normalMap=tex('weave-n.webp',false)
 const glass=new T.MeshBasicMaterial({map:tex('rose.png'),color:0x83daff})
 glass.color.multiplyScalar(3.25)
 scene.userData.roseLight=glass.map
 const ring=(p,m,x,y,z,r,t)=>mesh(p,new T.TorusGeometry(r,t,6,36),m,x,y,z)
 const band=(p,m,x,y,z,r,t)=>{const o=ring(p,m,x,y,z,r,t);o.rotation.x=PI/2;return o}
 const arch=(p,x,y,z,X,Z,h,w=.16)=>archivolt(p,blocks,x,y,z,X,Z,h,w)
 function candle(p,x,y,z,h){
  cyl(p,wax,x,y+h*.5,z,.045,.052,h,6)
  cyl(p,flame,x,y+h+.06,z,.004,.037,.14,6)
 }
 function votives(p,x,y,z){
  for(let i=-2;i<=2;i++)candle(p,x+i*.118,y,z+(i%2)*.083,.13+.08*((i+3)*3%5))
 }
 // Pierced iron wall lanterns. The emitting glass is visible even after
 // the moving light slots have passed to lamps closer to the player.
 for(const [x,z,dx,dz] of sconces){
  const p=group(fixtures,x,2.44,z);p.rotation.y=Math.atan2(dx,dz)
  box(p,iron,0,-.26,-.13,.23,.85,.17)
  line(p,brass,[0,-.61,-.18],[0,-.28,.26],.06)
  cyl(p,iron,0,-.3,.29,.2,.1,.17,8)
  cyl(p,flame,0,.01,.29,.134,.126,.48,8)
  cyl(p,brass,0,.34,.29,.055,.235,.2,8)
  for(let i=0;i<6;i++)cyl(p,iron,.138*Math.cos(i*PI/3),0,.29+.138*Math.sin(i*PI/3),.015,.015,.54,5)
  glow(scene,x+dx*.49,2.47,z+dz*.49,amber,2.1,2.85,.42)
  light(x+dx*.6,2.53,z+dz*.6,13,8.7,0xffb56b)
 }
 // Stone jambs and pointed mouldings on both faces of each passage.
 for(const {x,z,across,width} of portals){
  const p=group(g,x,0,z),r=width/2+.14
  p.rotation.y=across?0:PI/2
  for(const s of [-1,1]){
   for(const d of [-.39,.39]){
    cyl(p,blocks,s*r,1.21,d,.145,.178,2.42,10)
    cyl(p,brass,s*r,2.32,d,.198,.18,.12,10)
    cyl(p,slates,s*r,.21,d,.232,.255,.42,10)
   }
   arch(p,-r,2.41,.409*s,r,.409*s,1.51,.14)
   box(p,brass,0,3.9,.47*s,.2,.38,.23).rotation.z=PI/4
  }
 }
 // Traceried rose lights over the reliquary and the far cistern wall.
 function rose(x,y,z,r,angle=0){
  const p=group(g,x,y,z);p.rotation.y=angle
  mesh(p,new T.CircleGeometry(r,64),glass)
  ring(p,slates,0,0,0,r+.18,.22)
  ring(p,brass,0,0,.17,r+.15,.054)
  ring(p,dark,0,0,.03,r*.95,.055)
  ring(p,brass,0,0,.075,r*.29,.043)
  for(let i=0;i<12;i++){
   const q=group(p);q.rotation.z=i*PI/6
   box(q,dark,0,r*.623,.045,.058,r*.69,.069)
   oval(q,gilt,0,r+.16,.225,.078,.17,.058)
  }
  glow(scene,x+Math.sin(angle)*.45,y,z+Math.cos(angle)*.45,cold,r*3.5,r*3.5,.21)
  light(x+Math.sin(angle)*1.4,y-.7,z+Math.cos(angle)*1.4,55,13,cold,true)
 }
 function lancet(x,z,y,angle,h=3){
  const p=group(g,x,y,z);p.rotation.y=angle
  const pane=group(p);pane.scale.y=h/3
  for(const s of [-1,1]){
   box(pane,dark,s*.48,1,0,.14,2.18,.22)
   box(pane,jade,s*.202,1,0,.362,2,.06)
   for(let j=0;j<6;j++)box(pane,iron,s*.202,.218+j*.351,.049,.49,.031,.038).rotation.z=s*.74
   box(pane,dark,s*.234,2.46,0,.15,1.16,.18).rotation.z=s*.48
  }
  const tri=new T.ConeGeometry(.43,1,4)
  mesh(pane,tri,jade,0,2.5,0).scale.z=.05
  box(pane,blocks,0,0,.03,1.34,.17,.35)
  box(pane,dark,0,1.5,.05,.061,2.94,.08)
 }
 function lights(x,z,angle,y,h){
  for(const i of [-1,0,1])lancet(x+i*1.18*Math.cos(angle),z-i*1.18*Math.sin(angle),y,angle,h-(i?.66:0))
  const dx=Math.sin(angle),dz=Math.cos(angle)
  light(x+dx*1.25,y+h*.38,z+dz*1.25,38,11,cold,true)
  glow(scene,x+dx*.45,y+h*.45,z+dz*.45,cold,6,6,.22)
 }
 // Hanging standards, gold hems and a split-tailed processional cross.
 function banner(x,y,z,angle=0){
  const p=group(g,x,y,z);p.rotation.y=angle
  line(p,brass,[-.87,0,0],[.87,0,0],.048)
  for(const s of [-1,1]){
   oval(p,gilt,.87*s,0,0,.091,.091,.091)
   box(p,velvet,.325*s,-1.68,0,.65,3.36,.046)
   box(p,gilt,.599*s,-1.68,.028,.038,3.34,.02)
   box(p,gilt,.325*s,-3.25,.028,.64,.055,.02)
   box(p,velvet,.325*s,-3.35,0,.46,.46,.035).rotation.z=PI/4
  }
  box(p,gilt,0,-1.53,.031,.09,1.83,.02)
  box(p,gilt,0,-1.25,.035,.76,.09,.02)
  ring(p,gilt,0,-1.25,.057,.31,.032)
  box(p,gilt,0,-2.49,.04,.18,.18,.03).rotation.z=PI/4
 }
 function chandelier(x,y,z,top,r){
  const p=group(fixtures,x,y,z)
  for(let i=0;i<12;i++){
   const a=i*PI/6,u=r*Math.sin(a),v=r*Math.cos(a)
   if(i%3===0)line(p,iron,[u,0,v],[0,r*1.34,0],.026)
   cyl(p,brass,u,.025,v,.103,.047,.16,8)
   candle(p,u,.09,v,.27)
  }
  band(p,iron,0,0,0,r,.087);band(p,brass,0,-.06,0,r,.046)
  line(p,iron,[0,r*1.34,0],[0,top-y,0],.036)
  glow(scene,x,y+.47,z,amber,r*4.5,r*2.1,.24)
  light(x,y+.54,z,31,11,0xffb567)
 }
 // Lower chapel and west gallery. Stone ribs pick out each turn into the
 // larger rooms. The burial niches are set into the north wall.
 // Iron floodgate and the canoness's votive niche on the opposite wall.
 for(let i=-5;i<=5;i++)cyl(g,iron,-2.2+i*.254,1.75,-2.06,.039,.039,3.5,7)
 for(const y of [.42,2.36])box(g,brass,-2.2,y,-2.05,2.82,.09,.12)
 box(g,jade,-2.2,1.71,-2.21,2.82,3.58,.04)
 light(-2.2,2,-1.54,7,5,cold,true)
 const tomb=group(g,-3.4,0,1.59);tomb.rotation.y=PI
 solid(tomb,tombstone,0,1.24,0,1.59,2.48,.17)
 solid(tomb,blocks,0,1,.09,1.85,.16,.44)
 ring(tomb,brass,0,1.84,.14,.47,.048)
 box(tomb,gilt,0,1.8,.16,.091,1.24,.07)
 box(tomb,gilt,0,1.97,.16,.74,.08,.069)
 for(const s of [-1,1])votives(tomb,s*.5,1.09,.19)
 light(-3.4,1.69,.9,4,4,amber)
 rose(-7.63,2.54,0,1.35,PI/2)
 for(const x of [-5.4,-1.45])arch(g,x,2.5,-1.67,x,1.67,2.23,.19)
 for(const x of [4.4,8.7,13.5,18]){
  arch(g,x,2.3,-31.67,x,-24.33,2.25,.21)
  for(const z of [-31.58,-24.42])solid(g,slates,x,1.12,z,.48,2.24,.32)
 }
 for(const x of [6.45,15.7])lights(x,-31.62,0,1.05,2.85)
 for(const x of [3.45,9.5,12.3,18.4]){
  const p=group(g,x,0,-31.59)
  for(const y of [.96,1.88,2.8]){
   box(p,iron,0,y,0,1.97,.77,.12)
   solid(p,blocks,0,y-.39,.09,2.1,.14,.41)
   cyl(p,slates,0,y-.055,.05,.23,.24,1.42,8).rotation.z=PI/2
   if(y===.96)votives(p,0,y-.32,.25)
  }
 }
 chandelier(11,3,-28,heights[3],.85)
 // The high processional nave has two aisles of lower vaulting.
 rose(11.55,6.77,-23.63,2.42)
 for(const x of [5.2,17.3])banner(x,6.35,-23.45)
 for(const z of [-21,-16,-11,-6,-1]){
  arch(g,7,5.1,z,15,z,4.48,.23)
  for(const [x,X] of [[2.3,7],[15,19.7]])arch(g,x,5.1,z,X,z,2.16,.176)
  if(z!==-1)for(const x of [7,15])arch(g,x,5.1,z,x,z+5,2.48,.185)
 }
 for(const z of [-18.5,-8.5,-3.5])lights(2.39,z,PI/2,2.16,4.52)
 for(const z of [-13.5,-3.5])lights(19.61,z,-PI/2,4.4,3.94)
 for(const z of [-13.5,-5])chandelier(11,6.71,z,10,1.32)
 // A dry causeway runs to the altar. Thin gaps show the water underneath.
 for(const i of [0,1,2,3,19,20]){
  for(const s of [-1,1])solid(g,blocks,11+.985*s,-.032,1.06-i*1.2,1.95,.104,1.18)
  if(i%3===1)box(g,brass,11,.023,1.06-i*1.2,.24,.009,.24).rotation.y=PI/4
 }
 for(const s of [-1,1])votives(g,11.5+.73*s,1,-21.9)
 light(11.5,1.99,-21.17,7,6,amber)
 for(const x of [7,15])for(const z of [-16,-6])banner(x,5.98,z+.5)
 for(const s of [-1,1]){
  solid(g,blocks,11+2.18*s,.014,-11,.34,.05,25.45)
  box(g,brass,11+1.94*s,.038,-11,.055,.02,25.45)
 }
 // The tide mill and its sluice channels.
 for(const x of [22,28,34])arch(g,x,4.1,-13.64,x,1.65,3.07,.23)
 for(const x of [25.2,35.15])lights(x,1.61,PI,1.15,4.22)
 lights(33,-13.61,0,1.5,4.47)
 // A grated race beneath the wheel, crossed by a short timber bridge.
 for(const x of [22.65,25.35])solid(g,blocks,x,.024,-5.5,.24,.072,14.32)
 for(let i=0;i<68;i++)box(g,iron,24,.022,1.54-.21*i,2.52,.027,.052)
 const deck=floorY(24,-5.67)
 for(let i=0;i<12;i++)solid(g,wood,22.53+i*.25,deck+.016,-5.67,.236,.044,2.58)
 for(const z of [-7,-4.35])box(g,brass,23.91,deck+.03,z,3,.05,.095)
 for(const x of [21.5,26.5])for(const y of [1,4.9])votives(g,x,y,-13.16)
 for(const x of [21.5,26.5])for(const y of [1,4.9])box(g,brass,x,y-.061,-13.18,.72,.12,.47)
 for(const z of [-9,-3])chandelier(31,3.8,z,7.5,1.09)
 for(const z of [-8.6,.51])banner(37.54,5.85,z,-PI/2)
 const mill=group(scene,24,2.68,-13.1)
 for(const d of [-.345,.345]){
  ring(mill,wood,0,0,d,2.11,.138)
  ring(mill,brass,0,0,d+.07,2.18,.046)
  ring(mill,iron,0,0,d,1.63,.07)
 }
 for(let i=0;i<22;i++){
  const p=group(mill);p.rotation.z=i*PI/11
  box(p,wood,0,2.13,0,.12,.33,.86)
  if(i%2===0){
   solid(p,wood,0,1.08,0,.18,2.16,.24)
   oval(p,brass,0,2.08,.45,.089,.089,.084)
  }
 }
 cyl(mill,brass,0,0,0,.38,.38,1.1,12).rotation.x=PI/2
 compact(mill)
 // The paired pumps feed an open race under a grated walkway.
 const pumps=[8,23].map(z=>{
  const wheel=mill.clone();wheel.position.set(11,2.68,z);scene.add(wheel)
  for(const side of [-1,1]){
   solid(g,wood,11+side*2.15,2.66,z,.25,5.32,.84)
   solid(g,brass,11+side*2.15,2.66,z,.31,.46,.89)
  }
  solid(g,wood,11,5.26,z,4.66,.24,.88)
  light(11,3.85,z+2,38,10,amber)
  return wheel
 })
 for(let i=0;i<116;i++)box(g,iron,11,.025,2.6+i*.23,2.62,.03,.073)
 for(const x of [9.61,12.39])solid(g,blocks,x,.012,16,.16,.075,27)
 for(const z of [8,23]){
  arch(g,6,5.1,z,16,z,2.15,.2)
  arch(g,25,5.1,z,34,z,4.55,.24)
  chandelier(29.5,6.4,z,10,1.36)
  for(const x of [25,34])banner(x,6.2,z-.69,PI)
 }
 rose(29.5,6.25,29.6,2.82,PI)
 for(const x of [25,34])arch(g,x,5.1,8,x,23,4.53,.19)
 for(const z of [10.3,15.5,27.2])lights(37.53,z,-PI/2,2.45,4.6)
 light(24,3.5,-10.32,46,12,0xff9329)
 for(const x of [21.42,26.58])solid(g,wood,x,2.78,-13.25,.28,5.6,.38)
 solid(g,wood,24,5.45,-13.25,5.72,.28,.38)
 // Tall cistern with a freestanding bell high above the sealed light shaft.
 rose(42,5.4,-29.6,2.47)
 for(const z of [-27,-21,-11])arch(g,38.33,5.45,z,45.67,z,4.18,.24)
 for(const z of [-21,-16])lights(45.63,z,-PI/2,2.35,4.35)
 for(const x of [40,44])banner(x,6,-8.48,PI)
 const bell=group(g,42,6.1,-16)
 line(bell,iron,[0,2.13,0],[0,4,0],.088)
 solid(bell,wood,0,2.38,0,7.8,.39,.45)
 const profile=[[1.33,0],[1.38,.14],[1.16,.31],[.92,.68],[.78,1.48],[.72,1.71],[.52,1.92],[.1,2.02]]
 const bronze=hardware(0xbc8248);bronze.side=T.DoubleSide
 mesh(bell,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32),bronze)
 for(const [r,y] of [[1.34,.12],[.8,1.32],[.76,1.53]])band(bell,gilt,0,y,0,r,.053)
 line(bell,iron,[0,1.98,0],[0,-.18,0],.1)
 oval(bell,gilt,0,-.13,0,.18,.29,.18)
 light(42,5.63,-14.1,25,9,0xffb056)
 for(const x of [39.9,44.1])line(g,brass,[x,5.41,-16],[x,8.2,-16],.037)
 // Bell stair bypass. Copper penstocks run from the dry inspection
 // gallery towards the blue of the hoist. Split timber cradles support them.
 for(const [i,x] of [43.86,44.5,45.14].entries()){
  const h=4.62+(i%2)*.27
  cyl(g,brass,x,h,-3,.214,.214,9.79,14).rotation.x=PI/2
  for(const z of [-6.5,-4.1,-1.9,.5]){
   cyl(g,iron,x,h,z,.27,.27,.13,14).rotation.x=PI/2
  }
 }
 for(const z of [-6.52,.52]){
  solid(g,wood,44.5,4.28,z,2.67,.23,.32)
  for(const side of [-1,1])cyl(g,iron,44.5+side*1.16,5.31,z,.05,.05,2.42,6)
 }
 for(const [x,z] of [[42,-7.4],[48,1.4]]){
  light(x,2.86,z,16,7,0x58cdf2,true)
  for(const s of [-1,1]){
   const a=x+s*(z<0?1.62:2.08)
   ring(g,gilt,a,2.92,z,.28,.034)
   cyl(g,jade,a,2.9,z,.108,.108,.38,7)
   glow(scene,a,2.9,z,0x45cfff,1.08,1.36,.31)
  }
 }
 // Salt cellar: wooden roof trusses above the mine's mineral seams.
 for(const z of [-29,-23,-17]){
  solid(g,wood,29,5.4,z,17.55,.34,.36)
  for(const s of [-1,1]){
   line(g,wood,[29+s*8.74,3.38,z],[29+s*5.55,5.5,z],.24,.24,6)
   line(g,brass,[29+s*8.74,5.4,z],[29,7.4,z],.059)
  }
 }
 chandelier(29,4.2,-22,7.5,1.66)
 for(const x of [22,35])banner(x,5.75,-31.48)
 for(const [x,z] of [[23,-16.5],[33,-21],[36.5,-28.5],[22.5,-27.5],[29,-28.5]])light(x,2.32,z,9,7,0x46ffdf,true)
 // Braced timbers and a gilded sun over the northern salt seam.
 for(const x of [21,24,27,31,34,37]){
  solid(g,wood,x,2.84,-31.45,.28,5.68,.3)
  for(const y of [1.1,4.66])box(g,brass,x,y,-31.45,.32,.13,.34)
 }
 for(const y of [1.1,4.66,5.54])solid(g,wood,29,y,-31.52,17.52,.174,.2)
 const sun=group(g,29,3.24,-31.15)
 for(const r of [.64,1.04])ring(sun,gilt,0,0,0,r,.065)
 for(let i=0;i<24;i++){
  const ray=group(sun);ray.rotation.z=i*PI/12
  cyl(ray,brass,0,1.23,0,.012,.111,i%2?.52:1.18,5)
 }
 mesh(sun,new T.OctahedronGeometry(.54),jade).scale.set(.53,1.56,.6)
 glow(scene,29,3.24,-30.94,cold,3.7,3.7,.47)
 const salt=std(0xc6fff1,.14,.27)
 salt.emissive.setHex(0x11564f)
 const shadow=new T.MeshBasicMaterial({map:soft,color:0x010404,transparent:true,depthWrite:false,opacity:.86})
 const foot=new T.PlaneGeometry()
 for(const c of cover){
  const {x,z,w,d,h,kind}=c
  const deck=floorY(x,z)
  const blot=mesh(g,foot,shadow,x,deck+.014,z)
  blot.scale.set(4*w+1.6,4*d+1.6,1);blot.rotation.x=-PI/2
  if(kind==='mill'||kind==='anvil'||kind==='lift'||kind==='weir')continue
  if(kind==='pier'){
   pier(g,(...a)=>solid(g,...a),blocks,slates,c,5.05)
   for(const y of [.61,3.85,4.45])cyl(g,brass,x,y,z,.39,.39,.082,12)
   continue
  }
  const p=group(g,x,deck,z),a=Math.max(w,d),b=Math.min(w,d)
  if(d>w)p.rotation.y=PI/2
  if(kind==='governor'){
   // A brass pressure vessel gives the stairs a purpose and breaks
   // sight from the bell approach to the stores on the far side.
   cyl(p,slates,0,.18,0,.59,.6,.36,12)
   cyl(p,brass,0,1.22,0,.49,.52,1.88,20)
   oval(p,brass,0,2.13,0,.49,.27,.49)
   for(const y of [.4,.83,1.77,2.1]){
    cyl(p,iron,0,y,0,.54,.54,.096,18)
    for(let j=0;j<12;j++){
     const a=j*PI/6
     oval(p,gilt,.535*Math.cos(a),y,.535*Math.sin(a),.035,.034,.035)
    }
   }
   cyl(p,iron,0,2.65,0,.14,.14,.72,12)
   line(p,iron,[0,3,0],[.42,3,0],.143)
   for(const side of [-1,1]){
    const face=group(p,0,1.34,side*.49);face.rotation.y=side<0?PI:0
    ring(face,gilt,0,0,0,.29,.058)
    cyl(face,cap,0,0,0,.29,.29,.054,24).rotation.x=PI/2
    for(let i=-5;i<=5;i++){
     const a=i*.41
     const tick=box(face,iron,.236*Math.sin(a),.236*Math.cos(a),.034,.017,.059,.015)
     tick.rotation.z=-a
    }
    line(face,iron,[0,-.06,.052],[.124,.139,.052],.025,.008)
   }
   light(x+.48,3.35,z+.61,8,5,amber)
   continue
  }
  if(kind==='bench'&&sector(x,z)===4){
   solid(p,wood,0,.45,0,2*a,.9,2*b)
   for(const s of [-1,1]){
    for(const y of [.16,.77])box(p,iron,0,y,b*s,2*a+.04,.082,.065)
    box(p,brass,a*.8*s,.45,0,.095,.94,2*b+.089)
    for(const f of [-1,1])for(const y of [.16,.77])oval(p,gilt,a*.8*s,y,(b+.055)*f,.032,.033,.022)
   }
   glow(scene,x,1.2,z,0x69ffde,2*a,1.38,.32)
   for(let i=0;i<17;i++){
    const r=.1+.095*Math.sin(i*21)**2
    const q=mesh(p,new T.OctahedronGeometry(1),salt,Math.cos(i*7)*a*.84,.93,Math.sin(i*2.4)*b*.71)
    q.scale.set(r,.14+(i%5)*.13,r);q.rotation.z=Math.sin(i*19)*.72
   }
  }else if(kind==='bench'&&sector(x,z)===2){
   // These low pontoons double as cover and climbable cargo in Tide Hall.
   for(let j=0;j<8;j++)solid(p,wood,0,.11,b*((j+.5)/4-1),2*a,.2,b*.236)
   for(const s of [-1,1]){
    const u=s*(a-.109)
    for(const v of [-b+.09,b-.09]){
     cyl(p,wood,u,.54,v,.076,.092,1.08,8)
     for(const y of [.72,.8])cyl(p,brass,u,y,v,.089,.089,.056,8)
    }
    const crate=group(p,s*.48,.21,-.08*s)
    crate.rotation.y=s*.09
    solid(crate,wood,0,.335,0,.84,.67,.75)
    for(const f of [-1,1]){
     box(crate,iron,f*.31,.345,0,.076,.7,.785)
     for(const y of [.06,.61])box(crate,wood,0,y,f*.381,.86,.081,.047)
     box(crate,wood,0,.34,f*.393,.894,.078,.043).rotation.z=s*.593
    }
   }
   if(x!==35){
    const o=group(p,-1,.22,.21)
    cyl(o,iron,0,.205,0,.095,.106,.38,8)
    cyl(o,flame,0,.39,0,.082,.082,.26,8)
    cyl(o,brass,0,.55,0,.025,.13,.12,8)
    light(x-1,1.19,z+.21,4.5,4,amber)
   }
  }else if(kind==='bench'){
   for(const s of [-1,1]){
    solid(p,wood,s*(a-.13),.46,0,.18,.92,2*b)
    solid(p,wood,s*(a-.13),1,-b+.09,.18,.32,.18)
    cyl(p,brass,s*(a-.13),1.17,-b+.09,.045,.127,.118,6)
    box(p,brass,s*(a-.13),.31,0,.2,.054,2*b+.026)
   }
   for(const u of [-.91,0,.91]){
    box(p,slates,u,.793,-b-.011,.762,.38,.052)
    box(p,brass,u,.793,-b-.046,.044,.29,.023)
    box(p,brass,u,.85,-b-.046,.203,.042,.023)
   }
   solid(p,wood,0,.52,0,2*a,.12,2*b)
   solid(p,wood,0,.78,-b+.06,2*a,.57,.12)
   box(p,brass,0,1.05,-b+.06,2*a,.06,.15)
  }else{
   solid(p,kind==='screen'?slates:tombstone,0,h*.5,0,2*a-.12,h-.03,2*b-.09)
   for(const y of [.14,h-.09])solid(p,cap,0,y,0,2*a,.18,2*b)
   for(const s of [-1,1]){
    box(p,brass,0,h*.55,b*s,.095,h*.55,.05)
    box(p,brass,0,h*.63,b*s,.5,.086,.052)
   }
   if(kind==='grave'){
    // Recess each bronze cross in a framed relief on both long faces.
    for(const s of [-1,1]){
     ring(p,brass,0,h*.58,s*(b+.012),h*.225,.021)
     for(const t of [-1,1]){
      solid(p,cap,t*(a-.16),h*.5,b*s,.078,h-.28,.124)
      solid(p,cap,0,h*.5+t*(h*.5-.235),b*s,2*a-.21,.055,.086)
      for(const u of [-1,1])oval(p,gilt,t*(a-.16),h*.5+u*(h*.5-.235),s*(b+.069),.033,.033,.015)
     }
    }
   }
   if(kind!=='altar')votives(p,0,h,0)
   if(kind==='screen'||kind==='shrine'){
    for(const s of [-1,1]){
     ring(p,brass,0,h*.63,s*(b+.028),.5,.043)
     for(const f of [-1,1]){
      cyl(p,blocks,f*(a-.22),h*.5,s*(b-.054),.125,.145,h-.2,8)
      for(const y of [.39,h-.39])cyl(p,brass,f*(a-.22),y,s*(b-.054),.151,.151,.111,8)
     }
     box(p,brass,s*a,h*.5,0,.037,h-.25,.14)
    }
    for(const i of [-1,1])votives(p,i*(a-.4),h,0)
   }
  }
 }
 vaultWorks(scene,g,{solid,wood,blocks,dark,brass,iron,slates,gilt,velvet,flame,salt,tombstone,arch,light,ring,candle,votives})
 // Batch by room so that looking down one aisle doesn't draw the entire abbey.
 const batches=heights.map(()=>group(scene))
 for(const o of [...g.children,...fixtures.children])batches[sector(o.position.x,o.position.z)].add(o)
 scene.remove(g,fixtures)
 for(const b of batches)compact(b)
 return t=>{mill.rotation.z=-t*.13;pumps[0].rotation.z=t*.24;pumps[1].rotation.z=-t*.19}
}
