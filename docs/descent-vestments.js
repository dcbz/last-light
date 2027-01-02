import {V,group,glow} from './scene.js'
import {panel,cord,edge,stud,pad,shell,batch} from './character-mesh.js'
import {gold,steel,black,sides,tau,bell,hoop,joint,link,hinge,hand,chime} from './descent-sculpt.js'
import {head,wings} from './descent-icons.js'

const {sin,cos,PI,abs,min,max}=Math

function dress(spine,m,levels,heavy,bearer){
 const g=group(spine),{cloth,trim,lining,robe}=m
 const w=heavy?bearer?311:269:192
 shell(g,cloth,robe,[[-166,w*.81,157],[-46,w*.72,141],[108,w*.75,143],[288,w,194],[406,w,167],[482,w*.61,116],[544,92,96]],
  (a,v)=>6*sin(11*a+v*4)+7*cos(39*v+sin(3*a)*3)*bell(v-.32,.26),54,30)
 shell(g,cloth,lining,[[373,136,129],[493,119,121],[572,127,113],[652,96,103]],
  (a,v)=>7*sin(a*8)+7*sin(16*v+4*sin(a)),38,15)
 if(heavy){
  const shellPlate=(u,v)=>{
   const a=tau*(u-.5),crest=bell(a,.144)*(14+18*v),flute=7*cos(a*12)
   return [(w*(.79+.26*sin(v*2.33))+flute)*sin(a),
    69+374*v-53*cos(a)**7*(1-v),cos(a)*(165+69*sin(v*2.69)+crest+flute),.65+.3*sin(v*2.9)+flute*.012,u*2,v]
  }
  panel(g,m.iron,bearer?0x674d45:steel,64,18,shellPlate)
  for(const v of [.045,.89,.975])edge(g,m.gilt,gold,u=>shellPlate(u,v),6,54)
  for(let j=0;j<3;j++){
   const belt=(u,v)=>{
    const a=tau*u,k=8*cos(a*6)+6*v
    return [sin(a)*(w*.86+k),114-58*j-72*v-32*cos(a)**9,cos(a)*(201+k),.48+.49*v,u*2,v*.38]
   }
   panel(g,m.iron,steel,50,9,belt);edge(g,m.iron,gold,u=>belt(u,1),4,40)
  }
  for(const s of sides){
   const baldric=(u,v)=>{
    const x=109+v*149+(u-.5)*(bearer?104:52)
    return [s*x,23+v*463-u*18,200+60*sin(v*PI)-x*x*.0019+v*30,.89,u*.22,v]
   }
   panel(g,m.hide,bearer?0x653a28:0x55302a,12,24,baldric)
   for(const u of [.086,.91])edge(g,m.iron,gold,v=>baldric(u,v),2)
   for(const v of [.12,.18,.82,.88])stud(g,m.iron,gold,...baldric(.5,v).slice(0,3),8)
   if(!bearer)for(let j=0;j<12;j++){
    const u=j/12
    hoop(g,m.iron,gold,s*u*223,185+191*u*u,263-114*u*u,14,3.5,12).rotation.y=(j%2)*1.16
   }
  }
  if(!bearer){
   pad(g,m.gilt,gold,0,203,282,35,254,23,9)
   pad(g,m.gilt,gold,0,255,278,146,28,29,10)
   stud(g,m.fire,m.heat,0,253,301,11,15,7)
  }
 }else{
  // Biased folds collect against a clasp and open into a shoulder cape.
  const cape=(u,v)=>{
   const a=(u-.5)*tau,ridge=sin(11*a+2*v)+.49*sin(19*a-3*v)
   const fold=11*ridge+14*cos(19*v+3*sin(a))*bell(v-.29,.26)
   const r=143+80*v+fold+17*sin(PI*v)
   return [sin(a)*(r+88*v),552-254*v-158*v*cos(a)**8+fold*.43,cos(a)*r,.73+fold*.01,2*u,v]
  }
  panel(g,cloth,robe,90,34,cape)
  for(const v of [.91,.98])edge(g,trim,gold,u=>cape(u,v),v>.95?6:3,76)
  for(let i=0;i<3;i++){
   const cowl=(u,v)=>{
    const a=u*tau,r=153+i*13+17*sin(v*PI)+7*sin(7*a+v)
    return [r*sin(a),538-46*i-57*v-45*cos(a+i*.48)**3,r*cos(a),.53+.39*sin(PI*v),2*u,.39*v]
   }
   panel(g,cloth,robe,52,10,cowl)
   edge(g,cloth,lining,u=>cowl(u,1),4)
  }
  for(const s of sides)cord(g,trim,gold,[[s*208,373,131],[s*132,303,215],[0,234,237]],5)
  hoop(g,trim,gold,0,210,236,42,8)
  stud(g,m.gilt,0x966548,0,210,238,36,43,14)
  stud(g,m.fire,m.heat,0,210,253,11,19,6)
  for(let j=0;j<6;j++){
   const cordY=114-30*j
   edge(g,cloth,lining,u=>[sin(tau*u)*167,cordY+23*cos(tau*u+.56*j),cos(tau*u)*166],21,28)
  }
 }
 batch(g,levels)
}

function train(root,m,levels,heavy,witch){
 const skirt=joint(root,'Weighted hem'),ribbons=[]
 const {cloth,trim,robe,lining}=m
 const clothPanel=(u,v)=>{
  const a=(u-.5)*(tau-(heavy?.37:.076)*v),front=max(0,cos(a))
  const f=sin(a*13+v*1.6)+.39*cos(a*24-v*4)+.41*sin(a*8+v)
  const r=(heavy?233:164)+v**1.36*(heavy?115:174)+f*(9+v*13)
  const fringe=witch?51*sin(a*17)+77*sin(a*7):19*cos(a*8)
  const drop=heavy?745-front**6*261:witch?1120:1048
  return [sin(a)*r,26-v*drop+fringe*v**4,cos(a)*r*.87-v*v*(witch?157:58),.72+.19*f-.22*v**6,u*3,2*v]
 }
 panel(skirt,cloth,robe,96,28,clothPanel)
 for(const v of [.924,.994])edge(skirt,trim,gold,u=>clothPanel(u,v),v>.95?6:3,84)
 for(const s of sides){
  const leaf=joint(root,'Stole '+s,s*82,27,heavy?203:176)
  const page=(u,v)=>{
   const f=13*cos(6*u+3*v)+4*sin(17*u-2*v)
   return [s*((u-.5)*(heavy?145:112)+v*(heavy?11:42)), -v*(heavy?781:937)+v**5*74*abs(2*u-1),v*(heavy?78:57)+f,.77+.016*f,u*.58,v*2]
  }
  panel(leaf,cloth,heavy?0x6f1e1d:lining,18,30,page)
  for(const u of [.04,.96])edge(leaf,trim,gold,v=>page(u,v),3)
  if(heavy)for(const v of [.65,.68,.86])edge(leaf,trim,gold,u=>page(u,v),3)
  batch(leaf,levels);ribbons.push(leaf)
 }
 batch(skirt,levels)
 return (t,walk,lean,drop)=>{
  skirt.rotation.set(-.14*abs(walk)+lean*.061,.087*walk,.038*walk+.028*sin(t*1.8))
  skirt.scale.y=1-.33*drop
  for(const [j,o] of ribbons.entries()){
   o.rotation.set(-.19*max(0,(j?1:-1)*walk)-.12*lean-.059*sin(3*t+j),.12*walk,.09*sin(t*2+j))
   o.scale.y=skirt.scale.y
  }
 }
}

function boot(frame,s,m,levels){
 const sole=joint(frame,'Sabatons '+s),shin=joint(frame,'Greave '+s),thigh=joint(frame,'Cuisses '+s)
 const bend=new V(s*.15,0,1),knee=new V(),ankle=new V(),hip=new V()
 pad(sole,m.hide,black,0,23,53,166,46,316,21)
 stud(sole,m.hide,0x54322a,0,83,26,79,83,127,18)
 for(let j=0;j<3;j++)pad(sole,m.iron,steel,0,78+j*16,158-j*47,156,78+j*7,99,33)
 shell(shin,m.hide,0x613b32,[[-42,66,81],[57,71,77],[294,94,81],[440,74,76]],(a,v)=>7*sin(v*38+sin(a*3)),28,18)
 shell(shin,m.iron,steel,[[65,81,89],[287,102,97],[335,106,103]],a=>6*cos(a*8))
 for(const [y,r] of [[69,88],[329,105]])hoop(shin,m.iron,gold,0,y,0,r,6).rotation.x=PI/2
 stud(shin,m.gilt,steel,0,433,32,106,119,96,19)
 shell(thigh,m.hide,black,[[-51,78,74],[121,113,114],[360,128,133],[510,106,113]],(a,v)=>8*sin(24*v+cos(a)*2))
 for(const part of [sole,shin,thigh])batch(part,levels)
 return (phase,stride,weight,y,drop)=>{
  const q=phase+(s<0?PI:0),lift=max(0,sin(q))*stride
  const strideZ=-cos(q)*stride*192
  sole.position.set(s*(163+drop*57),-1120+lift*82,51*s+strideZ+drop*174)
  sole.rotation.set(-.21*lift,s*.18,0)
  hip.set(s*132+weight,y-85,-52-drop*122)
  ankle.copy(sole.position);ankle.y+=104
  hinge(ankle,hip,bend,451,493,knee)
  link(shin,ankle,knee,451);link(thigh,knee,hip,493)
 }
}

function arm(spine,s,m,levels,heavy,grip,bearer){
 const upper=joint(spine,'Bicep '+s),elbow=joint(upper,'Elbow '+s,0,-351,0)
 const sleeve=group(upper),cuff=group(elbow)
 const {palm,digits}=hand(elbow,s,m,levels,m.cloth===m.bone,grip)
 palm.position.y=-317
 const {cloth,robe,trim,lining}=m
 shell(sleeve,cloth,robe,[[-398,63,61],[-281,79,74],[-124,92,86],[1,93,95],[65,47,44],[76,1,1]],
  (a,v)=>7*sin(9*a+v)+6*cos(v*34+sin(a*3)*3),28,23)
 if(heavy){
  sleeve.scale.set(1.31,1,1.31)
  for(let j=0;j<3;j++){
   const lame=(u,v)=>{
    const a=(u-.5)*4.7,b=.25+.39*j+v*.62,r=sin(b)*(139-j*7)
    return [s*(22+cos(a)*r),-46+147*cos(b)-j*62-21*v*cos(a),sin(a)*r*1.2,.51+.47*v]
   }
   panel(sleeve,j===0?m.gilt:m.iron,bearer?0x8d6349:steel,30,14,lame)
   edge(sleeve,m.iron,gold,u=>lame(u,1),5,30)
   for(const u of [.18,.38,.62,.82])stud(sleeve,m.iron,gold,...lame(u,.85).slice(0,3),7)
  }
 }
 stud(cuff,cloth,lining,0,0,0,81,81,81)
 const guard=(u,v)=>{
  const a=u*tau,r=56+v*(heavy?40:57)+5*sin(7*a+3*v)+9*sin(PI*v)
  return [r*sin(a),-327+v*306+(heavy?22:62)*cos(a)*v,r*cos(a),.7+.24*v,u,v]
 }
 panel(cuff,heavy?m.iron:cloth,heavy?steel:robe,33,19,guard)
 for(const v of [.01,.15,.86,.94])edge(cuff,trim,gold,u=>guard(u,v),4,25)
 batch(cuff,levels);batch(sleeve,levels)
 upper.position.set(s*(heavy?bearer?338:294:204),364,0)
 return {upper,elbow,palm,digits,s}
}

function sarcophagus(spine,m,levels){
 const back=joint(spine,'Reliquary',0,181,-398)
 const box=group(back),lid=joint(back,'Lid',-402,0,-182)
 shell(box,m.hide,0x53372c,[[-966,238,169],[-928,249,183],[388,399,194],[635,436,192],[948,268,177],[954,1,1]],a=>7*sin(a*6),12,26)
 const rim=[[-261,-937],[-420,627],[-253,970],[253,970],[420,627],[261,-937],[-261,-937]]
 for(let i=0;i<rim.length-1;i++)cord(box,m.gilt,gold,[rim[i].concat(81),rim[i+1].concat(81)],23,7)
 for(const y of [-696,-148,414,682])pad(box,m.iron,steel,0,y,0,y<0?671:861,73,399,19)
 pad(lid,m.hide,0x6c3e29,402,0,0,692,1830,59,28)
 for(const s of sides){
  const x=s*263
  pad(lid,m.iron,gold,402+x,0,-36,18,1762,19,6)
  pad(box,m.iron,gold,s*195,823,143,35,133,44,12)
  const strap=(u,v)=>[s*(291+71*sin(v*PI)-u*53),361+221*sin(v*PI),77+612*v+36*cos(u*PI),.93,u,v]
  panel(box,m.hide,0x7b4730,8,24,strap)
  for(let j=0;j<19;j++){
   const o=hoop(box,m.iron,steel,0,0,0,31,9,14)
   o.position.set(...strap(.39,j/18).slice(0,3));o.rotation.y=PI/2;o.rotation.z=j%2?1.2:0
  }
 }
 pad(lid,m.gilt,gold,402,86,-46,62,1196,38,12)
 pad(lid,m.gilt,gold,402,367,-46,461,66,38,12)
 hoop(lid,m.iron,gold,402,367,-62,157,15)
 for(const part of [box,lid])batch(part,levels)
 return (walk,wind,release,locks)=>{
  back.rotation.set(-.09-.08*wind,walk*.043,.064*walk)
  lid.rotation.y=locks?.05*wind*sin(wind*49)+release*.64:0
 }
}

function censer(arm,m,levels){
 const chain=joint(arm.palm,'Censer chain',0,-78,35),links=group(chain)
 const lamp=joint(chain,'Thurible',0,0,1158)
 for(let i=0;i<16;i++){
  const o=hoop(links,m.iron,i%4?steel:gold,0,0,i*67+39,38,10,16)
  o.rotation.y=PI/2;o.rotation.z=i%2?PI/2:0
  o.scale.x=1.26
 }
 shell(lamp,m.fire,m.heat,[[-183,0,0],[-103,125,125],[45,147,147],[162,41,41],[185,1,1]],undefined,20,12)
 for(const s of sides){
  shell(lamp,m.gilt,gold,[[78,172,172],[103,168,168],[151,91,91],[184,56,56],[240,4,4]],a=>6*cos(8*a),32,14).rotation.z=s<0?PI:0
  hoop(lamp,m.iron,gold,0,88*s,0,166,17).rotation.x=PI/2
 }
 for(let j=0;j<12;j++){
  const a=tau*j/12
  cord(lamp,m.iron,steel,[-1,0,1].map(k=>[sin(a)*(181-23*k*k),133*k,cos(a)*(181-23*k*k)]),16,8)
 }
 batch(links,levels);batch(lamp,levels)
 const aura=glow(lamp,0,0,0,0xff7715,1254,1254,.72),rot=chain.quaternion.clone()
 return (t,wind,swing,release,fall)=>{
  // Cancel hand rotation so the chain hangs under gravity until spun up.
  arm.palm.getWorldQuaternion(rot)
  chain.quaternion.copy(rot.invert())
  arm.upper.parent.getWorldQuaternion(rot)
  chain.quaternion.multiply(rot)
  const arc=wind*1.26-swing*1.67+(.55+.13*sin(t*2.6))*(1-wind-swing)
  chain.rotateY(arc);chain.rotateX(.91*(1-wind-swing)+.07*sin(t*3)-.76*fall)
  lamp.rotation.set(t*.63,0,t*1.4+release)
  aura.material.opacity=.5+.28*wind+.12*cos(t*19)
  lamp.getWorldPosition(rotVector)
  m.lamp.set(rotVector.x,rotVector.y,rotVector.z,.49+.37*wind)
 }
}
const rotVector=new V()
export function vestments(root,e,m,levels,fit){
 const {id}=e,witch=id==='witch',saint=id==='saint',bearer=id==='bearer',knight=id==='confessor',heavy=bearer||knight||id==='hollow'
 const waist=joint(root,'Pelvis'),spine=joint(waist,'Spine')
 if(id!=='hollow')dress(spine,m,levels,heavy,bearer)
 const {neck,mood}=id==='hollow'?{neck:group(spine),mood(){}}:head(spine,fit?'witch':id,m,levels)
 const skirt=train(waist,m,levels,heavy,witch)
 const arms=sides.map(s=>arm(spine,s,m,levels,heavy,knight&&s===1,bearer))
 const legs=heavy?sides.map(s=>boot(root,s,m,levels)):[]
 const feathers=saint?wings(spine,m,levels):[]
 const back=bearer?sarcophagus(spine,m,levels):null
 const chain=knight?censer(arms[1],m,levels):null
 const bells=witch?Array.from({length:7},(_,j)=>{
  const b=joint(waist,'Vesper bell '+j)
  chime(b,m,j%2?1.29:1.55);batch(b,levels)
  return b
 }):[]
 const adapt=fit?.(waist,spine,neck,arms)
 const anchors=bearer?sides.map(s=>joint(spine,'Manacle '+s,s*258,343,207)):[]
 return {anchors,pose({t,phase,stride,wind,swing,release,hit,fall,frozen}){
  const walk=sin(phase)*stride,breath=sin(t*2.43),weight=walk*(bearer?46:27)+7*sin(t*1.9)
  const drop=min(1,fall*1.91),slam=bearer?swing:0,reach=saint?swing:0
  const brace=knight?wind+swing:0
  waist.position.set(weight+brace*38,(witch?78*sin(2*t):abs(walk)*23)+7*breath-62*wind-403*drop-184*slam-71*brace,-38*wind+147*slam+151*reach)
  spine.rotation.set((bearer?.19:saint?.06:.025)+.019*breath-.21*hit+.13*stride+.54*slam+.21*reach-.12*wind+.3*fall,
   .079*walk+(knight?.62*wind-.92*swing:saint?.28*wind-.37*swing:.08*breath),
   -.03+walk*.047+.14*hit-.26*fall)
  neck.rotation.set(-spine.rotation.x*.72+.038*breath-.31*wind+.14*hit+.56*fall,
   -.58*spine.rotation.y+.057*sin(t*1.36),saint?.16:witch?.093*cos(t):.033)
  mood(t,wind,hit,frozen)
  for(const plant of legs)plant(phase,stride,weight,waist.position.y,drop)
  skirt(t,walk,wind+swing,drop)
  for(const {upper,elbow,palm,digits,s} of arms){
   const brandish=knight&&s===1
   let lift=.08-.34*s*walk,out=.173,bend=.46
   if(witch){
    lift=.21+wind*.59+swing*1.12+.12*sin(t*2+s)
    out=.42+1.24*wind+.11*cos(t*2+s)
    bend=.86+.21*wind-.54*swing
   }
   if(saint){lift=.42+s*.21+wind*.57+reach*.86;out=.28+.24*s+.45*wind; bend=.89-.76*reach}
   if(bearer){
    lift+=1.95*wind+.63*slam
    out+=.16*wind;bend+=.46*wind-.28*slam
   }
   if(knight&&!brandish){lift+=.36*wind;out+=.73*swing;bend+=.68*wind}
   if(brandish){lift=.44+.58*wind+.75*swing;out=.42+.72*wind;bend=.61-.4*swing}
   // Open the elbows away from the sternum through the wind-up.
   upper.rotation.set(-lift+.61*fall-.16*hit,s*(bearer?.42*wind:witch?.32*wind:.14),s*out,'YZX')
   elbow.rotation.x=-bend+.25*fall
   palm.rotation.set(witch?-.35+.51*wind:.22+.19*wind,-s*(witch?.62:.24),.17*s)
   digits.rotation.x=brandish?0:-.39-.17*sin(2.56*t+s)+wind*.3-(bearer?.89*slam:0)
  }
  for(const [i,wing] of feathers.entries()){
   wing.rotation.y=sides[i]*(.54-.49*wind+.23*swing+.57*fall)
   wing.rotation.z=sides[i]*(.093+.27*wind-.53*swing-.62*fall)
  }
  for(const [i,b] of bells.entries()){
   const a=t*1.39+tau*i/7,r=742+252*wind+318*release
   b.position.set(r*sin(a),-82+126*sin(t*2+i)+602*wind-310*cos(a)-463*fall,r*cos(a))
   b.rotation.set(.42*sin(t*4+i)+.83*release,0,.28*sin(a*3))
  }
  back?.(walk,wind,release,e.locks)
  chain?.(t,wind,swing,release,fall)
  adapt?.(t,walk,wind,swing,fall)
 }}
}
