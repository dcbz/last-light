import * as T from './three.js'
import {group,glow,tex,std} from './scene.js'
import {portraitHead} from './keeper-faces.js'
import {panel,cord,edge,stud,batch} from './character-mesh.js'
import {sides,tau,gold,steel,black,bell,hoop,joint,sweep} from './descent-sculpt.js'

const {sin,cos,PI,abs,max}=Math
// Reuse the hideout's registered eyelid and lip topology. The statue is
// pale carved stone, the Witch has a soot-blackened, split porcelain mask.
function icon(neck,m,levels,saint){
 const carving=group(neck),head=group(neck,0,-180,0)
 head.scale.set(1.87,1.8,1.89)
 const face=std(saint?0xe6e4dc:0xbab0b9,0,.84)
 face.vertexColors=true
 face.map=tex('iona.webp')
 face.normalMap=tex('prop-limestone-n.webp',false)
 face.normalScale.setScalar(.45)
 face.roughnessMap=tex('prop-limestone-orm.webp',false)
 face.customProgramCacheKey=()=>'icon-face'
 face.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 uv=vMapUv;
   vec2 p=vec2(abs(uv.x-.505),1.-uv.y);
   float orbit=length((p-vec2(.143,.407))*vec2(9.,16.));
   float shadow=smoothstep(.23,1.12,orbit);
   float tear=abs(p.x-.146+.011*sin(25.*p.y)+.015*sin(p.y*7.));
   float stain=(1.-smoothstep(.001,.012,tear))*smoothstep(.406,.435,p.y)*(1.-smoothstep(.53,.71,p.y));
   float value=dot(texture2D(map,uv).rgb,vec3(.38,.46,.16));
   diffuseColor.rgb*=vec3(.24+value*1.2)*(.25+.75*shadow);
   diffuseColor.rgb*=1.-stain*vec3(.61,.94,.86);
   `)
 }
 const eye=new T.MeshBasicMaterial({color:m.heat})
 eye.color.multiplyScalar(3.2)
 const expression=portraitHead(head,'training',()=>()=>{},{face,eye})
 const {cloth,trim,robe,lining}=m
 const hood=(u,v)=>{
  const a=tau*u,side=sin(a),top=cos(a),k=cos(v*PI/2)
  const crease=7*sin(a*7+v*4)+3*cos(a*13-v*4)
  const rim=saint?100:93
  return [side*(rim+73*sin(v*PI)+crease)*k,
   k*(top*(176+51*sin(v*PI)+crease)-32+(saint?0:-67*max(0,top)**4)),
   134+41*top-368*v+crease,.78+crease*.02,1.8*u,v]
 }
 panel(carving,cloth,robe,76,34,hood)
 panel(carving,cloth,lining,76,8,(u,v)=>{
  const [x,y,z]=hood(u,0)
  return [x*(1-.32*v),y*(1-.24*v),z-v*99,.55-.4*v]
 })
 for(const v of [0,.047])edge(carving,trim,saint?0xf0e1c5:gold,u=>hood(u,v),v?2:5,72)
 // Under-coif, the fall of the veil and its turned, weighted edge.
 stud(carving,cloth,lining,0,-18,-18,112,164,122,26)
 // Carry the lining down across the brow to close the temple seam.
 const band=(u,v)=>{
  const a=(u-.5)*2.31,k=sin(a),t=v**3
  const [x,y,z]=hood(a/tau,0)
  const base=(saint?64:51)-29*k*k
  return [122*k*(1-t)+x*t,base+(y-base)*v,
   (112+115*cos(a)+3*sin(a*12))*(1-t)+z*t,.85-.36*v]
 }
 panel(carving,cloth,lining,46,12,band)
 for(const v of [.03,.38])edge(carving,m.iron,gold,u=>band(u,v),v<.1?4:2,40)
 stud(carving,m.gilt,gold,0,saint?57:49,230,11,18,6,17)
 for(const s of sides){
  const fall=(u,v)=>{
   const a=u*2.06-.45
   const fold=13*sin(15*u+v*3)+6*sin(26*u-v*4)
   return [s*(114+v*(142+41*cos(a*3))+fold)*cos(a),54-424*v-72*v*sin(a),
    33-(175+66*v)*sin(a)-83*v+fold,.72+fold*.014,u,v]
  }
  panel(carving,cloth,robe,34,22,fall)
  edge(carving,trim,saint?0xd5cfc1:gold,v=>fall(0,v),4)
  if(saint)for(let i=0;i<5;i++){
   const x=91+i*9,z=124-i*17
   sweep(carving,cloth,0xc3b9a5,[[s*x,73,z,8],[s*(x+12),-24,z+9,17],[s*x,-124,z+4,15],[s*(x+37),-224,z-11,18],[s*(x+31),-309,z+9,1]])
  }
 }
 const rim=saint?236:287
 if(!m.nimbusOff)for(const radius of [rim,rim+22])hoop(carving,m.iron,gold,0,14,-176,radius,6,56)
 if(!m.nimbusOff)for(let j=-9;j<=9;j++){
  const a=j*.213,x=sin(a),y=cos(a)
  const len=rim+(j%2?59:103)
  sweep(carving,m.iron,gold,[[x*(rim-22),14+y*(rim-22),-176,1],[x*(rim+11),14+y*(rim+11),-176,12],[x*len,14+y*len,-176,1]],8)
  stud(carving,m.gilt,gold,x*(rim+8),14+y*(rim+8),-163,8)
 }
 if(!saint){
  for(let i=-7;i<=7;i++){
   const x=i*9
   cord(carving,m.iron,0x887281,[[x,-58,191-.007*x*x],[x*1.31,-136,188-.004*x*x],[x*1.55,-238+abs(x),166]],2.1)
  }
 }
 batch(carving,levels)
 let near=true
 levels.push(v=>near=v)
 const aura=glow(neck,0,4,184,m.heat,204,116,.35)
 return (t,wind,hit,frozen)=>{
  expression(near,0,saint?0:.15+wind*.82,t)
  aura.material.opacity=frozen?.12:.3+.24*wind
 }
}

function helm(neck,m,levels,bearer){
 const metal=m.iron,shade=bearer?0x544d45:steel
 const crown=(u,v)=>{
  const a=tau*u,h=sin(v*PI*.6+1.11),flute=cos(12*a)*4*sin(v*PI)
  const k=1-v**4
  return [sin(a)*(143*h+flute)*k,-52+239*v+(1-v)*24*cos(a),cos(a)*(159*h+flute)*k,
   .82+flute*.04,u*1.6,v*.51]
 }
 panel(neck,metal,shade,66,24,crown)
 const face=(u,v)=>{
  const a=(u-.5)*2.67
  const r=131-44*v*v
  return [sin(a)*r,32-184*v-22*cos(a)+43*v*abs(sin(a)),cos(a)*(171-22*v)+14+22*bell(a,.21),.42+.49*v,u,v]
 }
 panel(neck,m.hide,black,46,18,face)
 for(const s of sides){
  const brow=(u,v)=>{
   const a=1.42*u,h=cos(a)
   return [s*144*sin(a),14+44*u+56*v-13*bell(u,.19),h*(181-34*v)+21,1-.32*v,u*.61,v*.36]
  }
  panel(neck,m.gilt,bearer?0xc0814e:0xcac3a3,32,14,brow)
  edge(neck,metal,gold,u=>brow(u,0),5)
  const eye=(u,v)=>{
   const a=.12+.62*u
   return [s*145*sin(a),-9+31*u+(v-.5)*14*sin(PI*u),cos(a)*179+19]
  }
  panel(neck,m.fire,m.heat,23,8,eye)
  const plate=(u,v)=>{
   const a=u*1.34
   return [s*143*sin(a)*(1-.27*v),-24+32*u-124*v+19*u*v,cos(a)*(182-v*20)+18+20*bell(a,.15),.63+.36*v,u,v]
  }
  if(!bearer){
   for(let i=0;i<6;i++)panel(neck,metal,steel,9,17,(u,v)=>plate((i+.63*u)/6,v))
   edge(neck,metal,gold,u=>plate(u,0),5)
   edge(neck,metal,gold,u=>plate(u,1),6)
  }else{
   panel(neck,metal,shade,30,18,plate)
   for(let j=1;j<=4;j++)edge(neck,m.hide,black,v=>plate(j*.13,.21+v*.61),5,12)
   for(let j=0;j<5;j++)stud(neck,metal,gold,...plate(.14*j,.86).slice(0,3),5)
  }
  const horn=t=>[s*(106+124*sin(t*1.84)-39*t),54+272*t*t,3-170*t+100*t*t]
  if(!bearer){
   panel(neck,metal,0xb39974,26,35,(u,v)=>{
    const a=tau*u,[x,y,z]=horn(v),r=(1-v)**.76*(61+3*sin(v*94))
    return [x+sin(a)*r*v,y+sin(a)*r*(1-v)*s,z+cos(a)*r,.76+.23*sin(v*94)]
   })
   stud(neck,m.gilt,gold,s*137,69,-16,37,72,71)
  }else for(let j=0;j<3;j++)cord(neck,metal,gold,[[s*(23+31*j),83,127-j*11],[s*(32+21*j),146,62],[s*23,153,-72]],4)
 }
 edge(neck,metal,gold,u=>crown(u,.23),6,50)
 sweep(neck,m.gilt,gold,[[0,152,69,3],[0,81,167,14],[0,16,204,18],[0,-87,212,3]],12)
 batch(neck,levels)
 const glowEye=glow(neck,0,0,204,m.heat,312,126,.42)
 return (t,wind)=>glowEye.material.opacity=.28+.54*wind
}
export function head(spine,id,m,levels){
 const neck=joint(spine,'Neck',0,626,id==='bearer'?197:57)
 const mood=id==='witch'||id==='saint'?icon(neck,m,levels,id==='saint'):helm(neck,m,levels,id==='bearer')
 return {neck,mood}
}

// Separate primaries, coverts and quills. Each vane cups around a rib
// and curls back at the tip, like the cut marble on a funerary monument.
export function wings(spine,m,levels){
 return sides.map(s=>{
  const wing=joint(spine,'Scapula '+s,s*142,325,-144)
  sweep(wing,m.bone,0xb8ac9e,[[0,0,0,85],[s*266,316,-36,94],[s*458,506,-98,45],[s*497,561,-124,3]])
  for(let rank=0;rank<3;rank++)for(let j=0;j<10-rank;j++){
   const k=j/(9-rank),len=(1-rank*.266)*(921-124*k+58*sin(j*1.8))
   const vane=(u,v)=>{
    const a=.34+k*1.94+.31*v,spread=(2*u-1)*sin(PI*v)**.69*(91-22*rank)
    const wave=3*sin(68*v-.52*abs(spread))*(1-rank*.26)
    return [s*(43+v*len*sin(a)+spread*cos(a)),204+v*len*cos(a)-spread*sin(a)-k*259,
     -v*v*227+64*rank+k*93-.36*abs(spread)+wave,.76+.19*v+.037*wave,u*.33,v]
   }
   panel(wing,m.bone,rank===2?0xd8d3c9:0xb9bcba,12,24,vane)
   if(!rank)edge(wing,m.bone,0xd3cdbb,v=>vane(.5,v*.91),3.9,15)
  }
  batch(wing,levels)
  return wing
 })
}
