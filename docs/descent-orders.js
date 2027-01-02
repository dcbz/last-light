// Patterns in millimetres, with the same wrist, spine and foot landmarks
// as the first order. All moving metalwork lives on its own pivot.
import {group,glow} from './scene.js'
import {panel,edge,cord,stud,pad,shell,batch} from './character-mesh.js'
import {sides,tau,gold,steel,black,joint,hoop,sweep,chime} from './descent-sculpt.js'
import {vestments} from './descent-vestments.js'
const {sin,cos,PI}=Math

function hollow(spine,arms,m,levels,e){
 const g=group(spine)
 shell(g,m.iron,black,[[-137,189,145],[-41,204,152],[119,136,93],[340,187,127],[442,222,132],[495,161,114]],a=>7*cos(a*16))
 for(const [y,r] of [[-56,204],[407,210],[459,183],[493,163]])hoop(g,m.gilt,gold,0,y,0,r,14).rotation.x=PI/2
 stud(g,m.hide,0x270e0f,0,494,0,156,12,155)
 for(const s of sides){
  sweep(g,m.iron,steel,[[s*59,338,112,42],[s*134,410,92,65],[s*266,391,4,97],[s*329,337,-28,39]])
  for(let j=0;j<3;j++)sweep(g,m.gilt,gold,[[s*(159+j*46),399,71,27],[s*(171+j*48),512-j*22,66,17],[s*(174+j*58),578-j*24,90,1]])
 }
 batch(g,levels)
 const heart=joint(spine,'Bleeding heart',0,183,182)
 for(const s of sides)sweep(heart,m.fire,m.heat,[[0,-119,0,1],[s*32,-29,0,62],[s*41,47,7,67],[s*50,94,8,8]])
 for(let i=0;i<7;i++){
  const x=(i-3)*21
  sweep(heart,m.hide,0x922437,[[x*.4,-78,36,3],[x,29,70,6],[x,96,8,11],[x*1.4,199,-76,3]],8)
 }
 batch(heart,levels)
 glow(heart,0,0,62,m.heat,604,604,.63)
 const ribs=sides.map(s=>{
  const plate=joint(spine,'Costal hinge',s*203,171,0)
  for(let j=0;j<6;j++){
   const y=j*64-157,k=1-.021*(j-3)**2
   sweep(plate,m.iron,0xbab2a1,[[0,y,-107,20],[s*46,y+33,22,33],[s*13,y+23,k*171,31],[-s*86,y-7,k*266,26],[-s*193,y-36,k*287,10]],18,1.25)
   stud(plate,m.gilt,gold,-s*90,y-1,k*283,13)
  }
  batch(plate,levels)
  return plate
 })
 const axe=joint(arms[1].palm,'Executioner',0,-58,43)
 cord(axe,m.hide,0x703723,[[0,-293,0],[0,823,0]],29)
 for(let j=0;j<9;j++)hoop(axe,m.gilt,gold,0,j*135-274,0,31,7).rotation.x=PI/2
 for(const s of sides){
  const cut=(u,v)=>[s*(23+v*(276-110*sin(PI*u))),423+u*359+v*(u-.3)*142,23*(1-v*v)+8*sin(u*PI),.5+.5*v]
  panel(axe,m.iron,steel,24,13,cut)
  edge(axe,m.iron,0xe5e6de,u=>cut(u,1),6)
  edge(axe,m.gilt,gold,u=>cut(u,.6),9)
 }
 batch(axe,levels)
 let open=0
 return (t,walk,wind,swing)=>{
  open+=(+e.exposed-open)*.21
  for(const [i,o] of ribs.entries())o.rotation.y=sides[i]*open*.93
  heart.scale.setScalar(.85+.24*open+.077*sin(t*9))
  spine.rotation.y+=.62*wind-.91*swing
  arms[1].upper.rotation.set(-.44-1.31*wind-.84*swing,.42-.92*swing,.59)
  arms[0].upper.rotation.z=-.32-.57*swing
  axe.rotation.set(1.09-.52*wind+1.43*swing,.36,.14)
 }
}

function blindfold(neck,m,levels){
 const g=group(neck)
 const fold=(u,v)=>{
  const a=(u-.5)*1.69
  return [147*sin(a),-42+73*v-13*sin(4*a)+4*cos(12*v),44+195*cos(a)+4*sin(16*v+a*2),.81+.16*sin(13*v)]
 }
 panel(g,m.wool,0x73121b,38,14,fold)
 for(const v of [0,1])edge(g,m.iron,gold,u=>fold(u,v),2)
 for(let j=0;j<5;j++)stud(g,m.iron,gold,...fold(.24+.13*j,.5).slice(0,3),5)
 batch(g,levels)
}
function burden(root,arms,m,levels){
 const bell=joint(root,'Dragged bell')
 chime(bell,{...m,gilt:m.iron},6.8)
 for(let i=0;i<16;i++){
  const a=i*tau/16
  cord(bell,m.gilt,gold,[[14*sin(a),54,14*cos(a)],[34*sin(a),27,34*cos(a)],[43*sin(a),-27,43*cos(a)]],1.7)
 }
 batch(bell,levels)
 const chain=joint(root,'Tow chain')
 for(let i=0;i<17;i++){
  const o=hoop(chain,m.iron,i%3?steel:gold,0,-16*i-87*sin(i*.183),-i*59,32,9,12)
  o.rotation.y=PI/2;o.rotation.x=i%2?PI/2:0
 }
 batch(chain,levels)
 return (t,walk,wind,swing,fall)=>{
  const arc=2.42*swing-.47*wind
  bell.position.set(682*cos(arc)+862*sin(arc),-648+29*sin(4*walk)+358*wind+441*swing,-862*cos(arc)+682*sin(arc))
  bell.rotation.set(.28+.17*walk-.7*swing,.14*walk,-.18-.37*wind)
  chain.position.set(413,-339+213*wind,45)
  chain.lookAt(bell.localToWorld(bell.position.clone().set(0,70,0)))
  chain.rotateY(PI)
  arms[1].upper.rotation.set(.37-.91*swing,0,.36+.74*wind)
  arms[1].elbow.rotation.x=-.27
 }
}

function needles(spine,arms,m,levels){
 const rack=group(spine)
 for(let j=-6;j<=6;j++){
  const a=j*.176,x=sin(a),y=cos(a),h=688+83*(j&1)
  sweep(rack,m.iron,steel,[[x*167,303+y*95,-170,14],[x*h,272+y*h,-221,10],[x*(h+152),272+y*(h+152),-253,1]],9)
  hoop(rack,m.gilt,gold,x*h,272+y*h,-222,26,6)
 }
 batch(rack,levels)
 for(const {palm,digits,s} of arms){
  digits.scale.set(.91,1.84,1.24)
  const fingers=group(digits)
  for(let j=0;j<4;j++){
   const x=(j-1.5)*39
   sweep(fingers,m.iron,0xd9e8ff,[[x,-71,31,9],[x*1.31,-102,63,8],[x*1.67,-132,182+j*26,1]],9)
  }
  batch(fingers,levels)
  const spool=joint(palm,'Spool',s*59,9,0)
  for(let i=-6;i<=6;i++)hoop(spool,i%5?m.iron:m.fire,steel,0,7*i,0,48,5).rotation.x=PI/2
  batch(spool,levels)
 }
 return (t,walk,wind,swing)=>{
  spine.rotation.z+=.081*sin(t*1.3)
  for(const {upper,elbow,palm,s} of arms){
   upper.rotation.set(-.46-.77*swing,-s*wind,s*(.31+.95*wind+.12*sin(t+s)))
   elbow.rotation.x=-1.01+.78*swing+.15*sin(t*2+s)
   palm.rotation.x=-.24+.6*wind
  }
 }
}

// The front bearer and the rear cantor share a processional pole. Their
// separate world targets are attached to the moving art after posing.
function retinue(waist,arms,m,levels,e){
 const relic=joint(waist,'Monstrance',0,656,437),choir=joint(waist,'Cantor',0,-67,-886)
 for(const s of sides){
  cord(relic,m.gilt,gold,[[s*236,-948,-1609],[s*236,-921,18],[s*236,-868,173]],21)
  cord(relic,m.iron,gold,[[s*236,-928,0],[s*213,-569,0],[0,-184,0]],24)
 }
 for(const r of [119,161,223])hoop(relic,m.gilt,gold,0,0,0,r,16,46)
 for(let i=0;i<20;i++){
  const a=i*tau/20
  sweep(relic,m.gilt,gold,[[147*sin(a),147*cos(a),0,8],[235*sin(a),235*cos(a),0,28],[351*sin(a),351*cos(a),0,1]],8)
 }
 stud(relic,m.fire,m.heat,0,0,0,119,119,71,22)
 batch(relic,levels)
 glow(relic,0,0,47,m.heat,1034,1034,.74)
 const monks=sides.map(s=>{
  const body=joint(choir,'Chorister',s*253,0,0)
  shell(body,m.wool,0x54163f,[[-949,251,221],[-302,168,142],[181,163,146],[339,203,157],[452,112,112],[659,147,157],[829,72,75],[907,1,1]],
   (a,v)=>15*cos(a*11+v*4)+6*sin(51*v+sin(a*3)),42,37)
  stud(body,m.iron,black,0,583,117,93,134,42,22)
  for(const j of sides){
   stud(body,m.fire,m.heat,j*36,606,166,17,7,7)
   sweep(body,m.wool,0x802350,[[j*129,316,0,89],[j*187,39,29,76],[j*98,-153,124,62],[0,-166,155,41]])
  }
  for(const y of [338,269,203,-81,-851])hoop(body,m.gilt,gold,0,y,0,y<0?225:179,10).rotation.x=PI/2
  batch(body,levels)
  return body
 })
 e.relic=relic;e.cantor=choir
 return (t,walk,wind,swing,fall)=>{
  relic.visible=!!e.guard
  relic.position.y=656+158*wind+18*walk
  choir.position.y=-67-798*(1-e.guard)
  choir.rotation.x=e.guard?.043*walk:-1.39
  for(const [i,o] of monks.entries())o.rotation.z=.066*sin(4*t+i)+.12*sides[i]*wind
  for(const {upper,elbow} of arms){
   upper.rotation.x=-.19-.29*wind;elbow.rotation.x=-.91
  }
 }
}

export function orders(root,e,m,levels){
 m.nimbusOff=true
 const {id}=e
 m.robe=({seamstress:0x245261,penitent:0x7a4936,procession:0x871d4c,hollow:0x222434})[id]
 if(id==='procession')m.heat=0xffc142
 if(id==='seamstress'){root.scale.set(.83,1.13,.88);m.heat=0x8efbff}
 return vestments(root,e,m,levels,(waist,spine,neck,arms)=>{
  if(id==='hollow')return hollow(spine,arms,m,levels,e)
  if(id==='seamstress')return needles(spine,arms,m,levels)
  blindfold(neck,m,levels)
  if(id==='procession')return retinue(waist,arms,m,levels,e)
  const drag=burden(root,arms,m,levels)
  return (t,walk,wind,swing,fall)=>{
   spine.rotation.x+=.31+.32*wind
   neck.rotation.x-=.19
   drag(t,walk,wind,swing,fall)
  }
 })
}
