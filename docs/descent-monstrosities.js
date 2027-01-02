import {group,glow} from './scene.js'
import {panel,cord,edge,stud,pad,shell,batch} from './character-mesh.js'
import {sides,tau,gold,steel,black,joint,hoop,sweep} from './descent-sculpt.js'
const {sin,cos,PI,abs,max}=Math
const ivory=0xd6c4aa,flesh=0x912039

function fangs(g,m,w,y,z,s,n){
 for(let i=-n;i<=n;i++){
  const x=i*w/n,d=57+46*(i&1)+17*sin(i*8)
  sweep(g,m.bone,ivory,[[x,y,z,26],[x*.99,y+s*d*.42,z+9,17],[x*.94,y+s*d,z-22,1]],9)
 }
}

export function chest(root,e,m,levels){
 const trunk=group(root),body=group(trunk),lid=joint(trunk,'Hinged jaw',0,-48,-349)
 const tongue=joint(trunk,'Tongue',0,-152,38)
 pad(body,m.hide,0x522920,0,-298,0,1140,394,721,34)
 for(const s of sides){
  pad(body,m.iron,gold,0,-298+176*s,0,1171,44,766,15)
  for(let i=0;i<3;i++)pad(body,m.hide,0x854a2d,0,-412+113*i,363*s,1118,104,25,10)
  pad(body,m.iron,steel,s*461,-297,0,123,433,781,21)
  for(let j=0;j<4;j++)stud(body,m.gilt,gold,s*461,-432+91*j,392,16,16,12)
 }
 stud(body,m.hide,flesh,0,-135,4,521,87,326,30)
 fangs(body,m,491,-109,311,1,10)
 for(let i=-5;i<=5;i++){
  const a=i*.25
  for(const j of [0,1]){
   const x=j?321:557
   pad(lid,j?m.iron:m.hide,j?steel:0x824529,0,343*cos(a),350+343*sin(a),x*2,56,98,10).rotation.x=a
  }
 }
 for(const s of sides){
  stud(lid,m.hide,0x572020,s*519,90,351,42,264,319,26)
  for(const x of [472,557]){
   const band=u=>[s*x,365*sin(u*PI),349-365*cos(u*PI)]
   edge(lid,m.gilt,gold,band,27)
   for(let i=1;i<9;i++)stud(lid,m.iron,steel,...band(i/9),21)
  }
  pad(lid,m.iron,steel,0,20,350+s*350,1160,89,75,12)
 }
 stud(lid,m.hide,0x5e1524,0,62,324,520,112,330,24)
 pad(lid,m.gilt,gold,0,4,753,173,218,39,17)
 hoop(lid,m.iron,black,0,-7,782,43,12)
 stud(lid,m.fire,m.heat,0,-7,777,18,31,9)
 fangs(lid,m,491,-24,593,-1,11)
 sweep(tongue,m.hide,0xb12940,[[0,0,0,123],[0,62,264,96],[74,42,481,62],[-35,-7,792,42],[48,145,919,2]],25,.63)
 cord(tongue,m.hide,flesh,[[0,81,0],[0,124,264],[74,92,481],[-35,26,792]],8)
 for(const o of [body,lid,tongue])batch(o,levels)
 const glowline=glow(trunk,0,-42,322,0xff3211,994,209,.35)
 return ({t,walk,wind,swing,fall,hit})=>{
  const awake=e.growth
  trunk.position.y=abs(walk)*103+123*swing
  trunk.rotation.z=.09*walk-.13*hit
  lid.rotation.x=-.098-.026*sin(3*t)-awake*(.27+.07*sin(8*t)+wind*.98-.21*swing)+.09*fall
  tongue.scale.z=.24+awake*(.25+.32*wind+1.14*swing)
  tongue.rotation.set(.084*sin(9*t)-.49*swing,.2*sin(6*t),0)
  glowline.material.opacity=.22+.41*wind
 }
}

function carapace(g,m,w,h,d,c){
 const hide=(u,v)=>{
  const a=tau*u,r=sin(PI*v)**.63*(1+.041*cos(9*a+v*2)+.026*sin(57*v)),f=.68+.21*sin(PI*v)
  return [sin(a)*r*w,cos(a)*r*h,(.5-v)*d,f+.087*sin(57*v),u*2,v]
 }
 panel(g,m.hide,c,60,46,hide)
 for(let j=1;j<9;j++)edge(g,m.hide,black,u=>hide(u,j/10),8,36)
 for(const s of sides)for(let j=1;j<=6;j++){
  const vein=u=>hide(.5+s*(.057+.171*u),j*.116+.076*u+.009*sin(u*16+j))
  edge(g,m.hide,flesh,vein,7,14)
 }
}

export function crawler(root,e,m,levels){
 const spider=e.id==='widow'
 const body=group(root),sac=joint(body,'Blood sac',0,0,-233),jaw=joint(body,'Maw',0,0,261),legs=[]
 carapace(sac,m,spider?374:431,spider?308:322,spider?992:873,spider?0x362336:0xb46462)
 if(!spider){
  const skin=m.hide.clone()
  skin.transparent=true;skin.opacity=.29;skin.depthWrite=false;skin.vertexColors=true
  skin.roughness=.47;skin.envMapIntensity=.77
  stud(sac,skin,0xdeb79c,0,0,0,465,354,483,46)
 }
 carapace(jaw,m,291,225,643,spider?0x423249:0x702936)
 if(spider){
  for(const s of sides){
   for(let j=0;j<4;j++){
    const x=s*(61+48*j),y=66+36*sin(j),z=309-j*38
    stud(jaw,m.iron,black,x,y,z,46,53,37,16)
    stud(jaw,m.fire,0xe349ff,x,y,z+32,27,31,19)
   }
   sweep(jaw,m.bone,ivory,[[s*129,-25,231,66],[s*158,-73,359,56],[s*123,-198,427,37],[s*51,-237,388,1]])
   sweep(sac,m.fire,0xc92649,[[0,303,-145,15],[s*79,335,-36,32],[0,292,139,3]])
  }
 }else{
  for(let i=0;i<3;i++)hoop(jaw,m.hide,i===2?black:flesh,0,0,302+i*17,171-i*45,32,48)
  stud(jaw,m.fire,0xcb1520,0,0,367,61,61,34,19)
  for(let j=0;j<22;j++){
   const a=j*tau/22
   sweep(jaw,m.bone,ivory,[[157*sin(a),157*cos(a),317,19],[133*sin(a),133*cos(a),401,16],[79*sin(a),79*cos(a),393,1]],8)
  }
 }
 for(const o of [jaw,sac])batch(o,levels)
 for(const s of sides)for(let j=0;j<4;j++){
  const hip=joint(body,'Coxa',s*187,0,276-j*155)
  const shin=joint(hip,'Tibia',s*484,385,0),upper=group(hip)
  sweep(upper,m.hide,spider?0x462638:0x933c44,[[0,0,0,72],[s*165,131,0,87],[s*378,291,8,39],[s*489,384,0,52],[s*509,511,0,1]])
  sweep(shin,m.iron,0x645060,[[0,0,0,44],[s*158,-347,0,49],[s*219,-589,0,22],[s*198,-879,0,1]])
  for(let k=0;k<4;k++)sweep(shin,m.bone,ivory,[[s*(75+44*k),-118*k-112,0,19],[s*(162+42*k),-118*k-151,-7,1]],8)
  stud(upper,m.iron,steel,s*484,385,0,67,69,58)
  for(const o of [upper,shin])batch(o,levels)
  if(!spider)hip.scale.set(.52,.57,.55)
  legs.push({hip,shin,j,s})
 }
 const aura=glow(jaw,0,47,352,spider?0xd847ff:0xff190f,569,342,.65)
 return ({t,phase,stride,wind,swing,fall,hit})=>{
  body.rotation.z=PI*Math.min(1,e.lift/1.43)+fall*1.43
  body.rotation.x=.06*sin(4*t)+(e.lift>.7?.63:-.36)*wind-.31*hit-.38*swing
  body.position.y=spider?e.lift*74:e.lift*94+e.growth*172
  sac.scale.setScalar(1+.036*sin(t*5)+e.growth*.69)
  jaw.rotation.y=.11*sin(t*4);jaw.scale.z=1+.41*swing
  aura.material.opacity=.43+.42*wind
  for(const {hip,shin,j,s} of legs){
   const a=phase*1.47+j*2.38+s*1.46
   hip.rotation.y=s*((j-1.5)*.66+stride*.29*cos(a))
   hip.rotation.z=s*(.19*stride*max(0,sin(a))+.06*sin(t*3+j)-.34*wind+.36*swing)
   shin.rotation.z=s*(.12*stride*sin(a)-.91*fall+.31*wind)
  }
 }
}

// A rose window suspended in a cage of flying buttresses. The warded
// archways wake in opposed pairs along the marked aisle.
export function cathedral(root,e,m,levels){
 const stone=group(root),rose=joint(root,'Oculus',0,481,0),piers=[]
 shell(stone,m.bone,0x6e6660,[[-1704,725,675],[-1497,782,739],[-1336,557,541],[-371,559,511],[38,804,694]],a=>63*cos(12*a),64,19)
 for(const r of [346,461,746,832,911])hoop(rose,m.gilt,gold,0,0,0,r,42,64)
 for(let j=0;j<12;j++){
  const a=j*tau/12,x=sin(a),y=cos(a)
  hoop(rose,m.iron,steel,x*621,y*621,0,155,31)
  stud(rose,m.fire,j%2?0xc12a10:0xff851a,x*621,y*621,0,108,108,34,19)
  sweep(rose,m.bone,ivory,[[x*869,y*869,0,66],[x*1051,y*1051,0,92],[x*1322,y*1322,0,1]])
 }
 stud(rose,m.hide,0xa12619,0,0,0,373,371,321,36)
 for(const s of sides)stud(rose,m.fire,m.heat,0,0,s*313,59,249,46,18)
 for(const s of sides){
  const arm=joint(root,'Buttress',s*617,-692,0)
  sweep(arm,m.bone,0xafa599,[[0,0,0,277],[s*791,1035,-176,218],[s*1061,2592,-321,189],[s*738,3817,-437,131],[0,4711,-539,19]],24)
  for(let j=0;j<5;j++){
   const x=s*(674+j*154)
   cord(arm,m.gilt,gold,[[x,1609,0],[x,3207-j*376,0]],62)
   hoop(arm,m.iron,gold,x,1831,0,79,18).rotation.x=PI/2
  }
  batch(arm,levels);piers.push(arm)
 }
 batch(stone,levels);batch(rose,levels)
 glow(rose,0,0,337,m.heat,1956,1956,.66)
 return ({t,wind,swing,fall})=>{
  rose.rotation.z=.074*sin(t*2)+wind*PI/3
  rose.position.y=481+184*wind-634*swing
  for(const [j,arm] of piers.entries())arm.rotation.z=sides[j]*(-.39*wind+.17*swing-.92*fall)
 }
}
