import {V,group,glow,tex,std} from './scene.js'
import {cord,stud,batch,shell} from './character-mesh.js'
import {tau,sides,gold,black,joint,link,hinge,sweep,hoop,bell} from './descent-sculpt.js'
import {scatterSkin} from './skin-light.js'
const {sin,cos,max,PI}=Math

// Shoulder to wrist on the foreleg, hip to hock on the rear. Each paw
// follows a planted return stroke and a shorter recovery above the floor.
function leg(root,m,levels,s,front){
 const ox=s*(front?174:159),oz=front?284:-451
 const upper=joint(root,front?'Scapula':'Haunch'),lower=joint(root,front?'Radius':'Tibia')
 const pastern=joint(root,'Pastern'),paw=joint(root,'Paw')
 const {meat,bone}=m
 shell(upper,meat,0xb74d40,[[-117,8,13],[-36,87,135],[72,98,153],[208,78,96],[311,47,54],[342,9,14]],
  (a,v)=>7*cos(6*a+3*v)*sin(v*PI),34,22)
 for(let i=-1;i<=1;i++)sweep(upper,meat,i?0x923329:0xca6951,[[s*67,-27,i*45,11],[s*83,90,i*76,32],[s*55,191,i*61,29],[s*36,289,i*22,5]])
 shell(lower,meat,0x94322b,[[-29,43,59],[53,64,74],[143,41,41],[253,25,28],[284,16,18]],a=>4*cos(a*5),26,16)
 for(const x of sides)sweep(lower,bone,0xbb9279,[[x*33,4,32,8],[x*31,126,29,12],[x*16,263,21,5]],10)
 shell(pastern,meat,0x782821,[[-39,12,16],[-12,37,45],[42,26,30],[141,32,34],[168,22,25]],undefined,20,12)
 stud(paw,meat,0x742e28,0,41,3,66,51,81,16)
 for(let j=0;j<4;j++){
  const x=(j-1.5)*33,z=91-.43*Math.abs(x)
  stud(paw,meat,0x692821,x,35,z,21,34,44,12)
  sweep(paw,bone,0xddd1a8,[[x,43,z+11,14],[x,35,z+41,10],[x,11,z+62,1]],8)
 }
 for(const part of [upper,lower,pastern,paw])batch(part,levels)
 const hip=new V(),knee=new V(),hock=new V(),base=new V(),pole=new V(.113*s,0,front?-1:1)
 return ({phase,stride,wind,fall},lift,stretch)=>{
  const a=phase+(front?0:PI*.84)+s*.61,high=max(0,sin(a))*stride
  const reach=stretch*(front?1:-1)
  hip.set(ox, lift+(front?81:42),oz+reach*36)
  paw.position.set(ox+s*(32+wind*37),-640+high*153+stretch*215+fall*124,oz-stride*cos(a)*202+reach*405+wind*(front?112:134))
  paw.rotation.set(-.41*high-.78*reach,s*.16,0)
  base.copy(paw.position);base.y+=58
  hock.copy(base);hock.y+=front?124:145;hock.z-=front?17:151
  hock.z-=high*(front?29:67)+reach*124
  hinge(hip,hock,pole,front?313:316,front?258:287,knee)
  link(upper,hip,knee,316);link(lower,knee,hock,269);link(pastern,hock,base,160)
 }
}

function skull(parent,m,levels){
 const head=joint(parent,'Atlas',0,83,472),jaw=joint(head,'Mandible',0,-76,106)
 const mask=group(head),{meat,hide,bone,fire}=m
 // Long maxilla under a broad zygomatic arch. Recessed eyes sit behind
 // the ridges of the bony visor and the lower canines close outside it.
 const skull=shell(mask,bone,0xd7be9e,[[-121,2,3],[-76,137,141],[12,162,160],[102,134,133],[173,96,92],[259,83,68],[341,71,52],[353,1,2]],
  (a,v)=>8*cos(5*a)+12*bell(v-.43,.09),48,28)
 skull.rotation.x=PI/2
 stud(mask,hide,0x180d13,0,4,336,82,61,49,21)
 stud(mask,meat,0x721822,0,-61,208,92,32,141,19)
 for(const s of sides){
  stud(mask,hide,black,s*102,48,136,67,54,59,21)
  stud(mask,fire,m.heat,s*113,51,182,32,15,17,20).rotation.z=.33*s
  stud(mask,hide,black,s*116,51,198,5,12,5)
  sweep(mask,bone,0xd7b799,[[s*28,66,211,6],[s*99,86,169,31],[s*163,108,68,22],[s*171,98,9,1]])
  sweep(mask,meat,0x9e3426,[[s*113,81,-49,58],[s*159,147,-112,62],[s*196,226,-213,3]],18,.48)
  sweep(mask,bone,0xdcb798,[[s*124,39,68,41],[s*158,-29,126,32],[s*149,-92,93,23],[s*111,-142,49,1]])
  stud(mask,hide,0x100811,s*37,14,373,17,22,14)
  sweep(jaw,bone,0xbd9170,[[s*108,19,-53,41],[s*91,-46,44,36],[s*66,-48,166,26],[s*14,-39,216,17]])
  for(let i=0;i<9;i++){
   const x=s*(93-i*3),z=i*22
   const length=i===6?91:32+6*sin(i)
   sweep(mask,bone,0xf8e5c6,[[x,-56,z+143,14],[x,-77,z+141,10],[x*.93,-59-length,z+129,1]],8)
   if(i<7)sweep(jaw,bone,0xe8d3ac,[[x,-34,z+47,10],[x,-14,z+52,8],[x,1+(i===6?32:0),z+50,1]],8)
  }
  glow(head,s*108,51,190,m.heat,193,138,.56)
 }
 stud(jaw,meat,0xa82337,0,-36,111,68,24,128,20)
 for(const part of [mask,jaw])batch(part,levels)
 return {head,jaw}
}

export function bloodhound(root,e,m,levels){
 const meat=m.meat=std(0xffffff,0,.96)
 meat.vertexColors=true;meat.normalMap=tex('hunter-hide-n.webp',false)
 meat.roughnessMap=meat.aoMap=tex('hunter-skin-orm.webp',false)
 // Follow the length of each muscle. Broad tendon streaks survive
 // at room distance, finer strands are filtered over a pixel footprint.
 meat.onBeforeCompile=shader=>{
  scatterSkin(shader,'.6')
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec2 uv=vNormalMapUv;
   vec2 fibre=texture2D(normalMap,uv*vec2(1.82,.34)).rg-.5;
   float tendon=uv.x*87.+sin(9.*uv.y+uv.x*31.)+fibre.y*.62;
   float strands=cos(6.283*tendon)*(1.-smoothstep(.07,.52,fwidth(tendon)));
   float veins=smoothstep(.095,.224,abs(fibre.x));
   diffuseColor.rgb*=clamp(.81+.16*strands+fibre.y*2.,.32,1.3);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.265,.14),veins*.31);
   roughnessFactor=clamp(roughnessFactor+.08*strands+.12,.44,.86);
  `)
 }
 const body=joint(root,'Rib cage'),core=group(body),tail=joint(body,'Tail',0,23,-582)
 const {bone}=m
 // The volume of the sternum falls away sharply behind the last rib.
 const trunk=shell(core,meat,0x96372e,[[-697,5,7],[-585,176,192],[-444,202,224],[-295,142,164],[-171,138,171],[0,193,234],[139,217,274],[289,217,277],[403,161,206],[527,91,135],[568,0,0]],
  (a,v)=>8*sin(a*7+3*v)+11*sin(v*56)*bell(v-.64,.17),48,48)
 trunk.rotation.x=PI/2
 for(const s of sides){
  for(let j=0;j<7;j++){
   const z=226-j*51,w=211-j*9
   sweep(core,bone,0xd5ac8b,[[s*57,226,z,7],[s*w*.89,136,z-24,16],[s*w,0,z-29,14],[s*w*.86,-121,z-16,11],[s*64,-211+j*9,z+54,2]])
  }
  for(let j=0;j<5;j++){
   const y=166-37*j
   sweep(core,meat,0xc56a55,[[s*102,y,477,9],[s*175,y+37,317,26],[s*166,y+26,117,11]],12)
   cord(core,meat,0xd39b86,[[s*132,76-j*31,-174],[s*153,51-j*32,-315],[s*139,133-j*44,-480]],4)
  }
 }
 for(let j=0;j<14;j++){
  const z=383-j*70,y=202+38*cos(j*.39)
  sweep(core,bone,0xddbea1,[[0,y-54,z,42],[0,y+53,z-28,30],[0,y+102+48*cos(j*.52),z-99,1]],10)
 }
 for(const z of [395,447])hoop(core,m.iron,gold,0,19,z,178,14).scale.y=1.19
 for(let j=0;j<12;j++)stud(core,m.gilt,gold,180*cos(j*tau/12),19+209*sin(j*tau/12),423,19)
 sweep(tail,meat,0x9a342b,[[0,0,0,57],[0,-57,-198,35],[0,23,-427,24],[0,234,-573,8],[0,284,-628,1]],18)
 batch(core,levels);batch(tail,levels)
 const {head,jaw}=skull(body,m,levels)
 const legs=sides.flatMap(s=>[leg(root,m,levels,s,true),leg(root,m,levels,s,false)])
 return {pose(q){
  const {phase,stride,t,wind,hit,fall,release}=q
  const lift=sin(phase*2)*32*stride-132*wind+8*sin(t*3.7)
  body.position.y=lift;body.rotation.x=.083*cos(phase*2)*stride+.12*wind-.13*release+.18*fall
  body.rotation.y=.073*sin(phase)*stride
  tail.rotation.set(.35+.32*wind+.25*cos(phase),.48*sin(t*5+phase*.5),0)
  head.rotation.set(.11+hit*-.31-.14*wind+.26*release,.12*sin(t*2)-body.rotation.y,.063*cos(t*3.3))
  jaw.rotation.x=.12+.086*sin(t*6.41)+.52*wind+.63*release+.21*fall
  for(const plant of legs)plant(q,lift,release)
  head.localToWorld(e.muzzle.set(0,0,151))
 }}
}
