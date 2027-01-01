// Thornwood riflemen. Pattern and joint coordinates in mm, facing +Z.
// The gameplay root stays in metres. Local pivots move the meshes, while
// the near and far index sets share the same vertex buffers.
import * as T from './three.js'
import {group,mesh,compact,lit,glow,pool,V,tex,std} from './scene.js'
import {pbr} from './hunter-surfaces.js'
import {RoundedBoxGeometry} from './rounded.js'
import {handheld} from './touch.js'
import {scatterSkin} from './skin-light.js'
import {denLight} from './den-light.js'

const {cos,sin,PI,abs,exp,sqrt,max,min}=Math,tau=2*PI
const {lerp,smoothstep,clamp}=T.MathUtils
const bell=(x,w)=>exp(-(x*x)/(w*w))
const scale=handheld?.54:.8
const detail=n=>max(4,Math.round(n*scale))
const gold=0xf1ba63,iron=0x657282,black=0x231c20,hide=0x58352b,lining=0x300e1a
const up=new V(0,1,0)

// Warm powder light is attached to the actual muzzle. Use the same uniform
// per rifleman for the cloth, mask, hands and gun. No extra scene lights.
function finish(name,relief,flash){
 const m=pbr(name,0xffffff,relief),previous=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.vertexColors=true
 m.side=T.DoubleSide
 m.customProgramCacheKey=()=>key+'-thornwood'
 m.onBeforeCompile=shader=>{
  previous(shader)
  shader.uniforms.powder={value:flash}
  // Break up the broad highlights with a second, coarser sample of the
  // surface grain. The eye sockets and valleys retain their baked shade.
  shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   vec4 patina=texture2D(roughnessMap,vMapUv*.21+vec2(.14,.37));
   float mottling=texture2D(map,vMapUv*.32).r;
   diffuseColor.rgb*=clamp(.17+1.04*mottling*patina.a,.48,1.19);
   roughnessFactor=clamp(roughnessFactor+.13*(1.-mottling),.38,1.);
   ${name==='wool'?`
    // Visible weft under raking light, filtered out across the clearing.
    vec2 thread=vMapUv*69.;
    vec2 yarn=cos(thread*6.28318)*(1.-smoothstep(vec2(.12),vec2(.55),fwidth(thread)));
    diffuseColor.rgb*=.89+.11*yarn.x+.075*yarn.y;
   `:''}
   ${name==='metal'?`
    vec2 grain=texture2D(normalMap,vMapUv*.38).rg-.5;
    float rust=smoothstep(.03,.16,abs(grain.r)+abs(grain.g))*.54;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.035,.012),rust);
    roughnessFactor+=rust*.3;
   `:''}
  `)
  shader.fragmentShader='uniform vec4 powder;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 wn=normal*mat3(viewMatrix);
   float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   float skyEdge=max(0.,dot(wn,vec3(-.46,.76,-.45)));
   vec3 metalTint=mix(vec3(.38),diffuseColor.rgb,metalnessFactor);
   outgoingLight+=grazing*skyEdge*vec3(.23,.44,.55)*metalTint;
   vec3 toFlash=(viewMatrix*vec4(powder.xyz,1.)).xyz+vViewPosition;
   float hot=powder.w*max(0.,dot(normal,normalize(toFlash)))/(.09+dot(toFlash,toFlash));
   outgoingLight+=vec3(1.,.34,.093)*hot*(diffuseColor.rgb+metalTint*.29);
   #include <opaque_fragment>`)
 }
 return m
}

function paint(g,geo,m,color,shade){
 const n=geo.attributes.position.count,rgb=new Uint8Array(n*3),c=new T.Color(color)
 for(let i=0;i<n;i++){
  const k=255*(shade?.[i]??1)
  rgb[i*3]=min(255,k*c.r);rgb[i*3+1]=min(255,k*c.g);rgb[i*3+2]=min(255,k*c.b)
 }
 geo.setAttribute('color',new T.BufferAttribute(rgb,3,true))
 return mesh(g,geo,m)
}
function panel(g,m,color,w,h,fn){
 w=detail(w);h=detail(h)
 const pos=[],uv=[],ix=[],shade=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const u=i/w,v=j/h,k=j*(w+1)+i
  const [x,y,z,ao=1,s=u,t=v]=fn(u,v)
  pos.push(x,y,z);shade.push(ao);uv.push(s,t)
  if(i&&j)ix.push(k-w-2,k-w-1,k,k-w-2,k,k-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 const n=geo.attributes.normal,tmp=new V(),other=new V()
 // Weld normals across UV wraps, leaving open slits and hoods alone.
 for(let j=0;j<=h;j++){
  const a=j*(w+1),b=a+w
  if(tmp.fromArray(pos,a*3).distanceToSquared(other.fromArray(pos,b*3))>.0001)continue
  tmp.fromBufferAttribute(n,a).add(other.fromBufferAttribute(n,b)).normalize()
  for(const k of [a,b])n.setXYZ(k,tmp.x,tmp.y,tmp.z)
 }
 geo.userData.grid=[w,h]
 return paint(g,geo,m,color,shade)
}
function cord(g,m,color,path,r,n=path.length*2){
 const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new V(x,y,z)))
 const o=paint(g,new T.TubeGeometry(curve,detail(n),r,handheld?5:7),m,color)
 o.geometry.userData.fine=r<3.3
 return o
}
function edge(g,m,color,fn,r,n=36){
 return cord(g,m,color,Array.from({length:n+1},(_,i)=>fn(i/n)),r,n)
}
function stud(g,m,c,x,y,z,w,h=w,d=w,n=10){
 const o=paint(g,new T.SphereGeometry(1,detail(n),detail(.67*n)),m,c)
 o.position.set(x,y,z);o.scale.set(w,h,d)
 o.geometry.userData.fine=w<9
 return o
}
function pad(g,m,c,x,y,z,w,h,d,r){
 const o=paint(g,new RoundedBoxGeometry(w,h,d,1,r),m,c)
 o.position.set(x,y,z)
 return o
}
// Vertical profile with smooth interpolated cross sections, optionally
// displaced at the seams. UVs follow the fabric grain around the body.
function shell(g,m,c,rows,fold=()=>0,w=36,h=18){
 const curve=new T.CatmullRomCurve3(rows.map(([y,x,z])=>new V(x,y,z)),false,'catmullrom')
 return panel(g,m,c,w,h,(u,v)=>{
  const a=tau*u,p=curve.getPoint(v),k=fold(a,v)
  return [(p.x+k)*sin(a),p.y,(p.z+k)*cos(a),clamp(.91+k*.018,.38,1),u*2,v]
 })
}
function batch(g,levels){
 const ranges=new Map()
 for(const o of g.children){
  const geo=o.geometry
  if(!ranges.has(o.material))ranges.set(o.material,{base:0,ix:[]})
  const range=ranges.get(o.material),{base,ix}=range,[w,h]=geo.userData.grid||[]
  if(w){
   const du=w>20?3:2,dv=h>12?3:2
   for(let j=0;j<h;j+=dv)for(let i=0;i<w;i+=du){
    const a=base+j*(w+1)+i,b=base+min(j+dv,h)*(w+1)+i,d=min(du,w-i)
    ix.push(a,a+d,b+d,a,b+d,b)
   }
  }else if(!geo.userData.fine){
   const n=geo.index?.count??geo.attributes.position.count
   for(let k=0;k<n;k++)ix.push(base+(geo.index?.getX(k)??k))
  }
  range.base+=geo.attributes.position.count
 }
 compact(g)
 for(const o of g.children){
  const geo=o.geometry,a=geo.index.array,b=ranges.get(o.material).ix
  const full=a.length,indices=new a.constructor(full+b.length)
  indices.set(a);indices.set(b,full)
  geo.setIndex(new T.BufferAttribute(indices,1))
  geo.setDrawRange(0,full)
  levels.push(near=>{
   o.visible=near||b.length>0
   geo.setDrawRange(near?0:full,near?full:b.length)
  })
 }
}

// Faceplate and vestment have their own baked maps. Retain the game's
// metal and cloth lighting paths, with a directional lobe on chased metal.
function patterned(name,type,relief,flash){
 const source=finish(type,relief,flash)
 const m=new T.MeshPhysicalMaterial({map:tex('hunter-'+name+'.webp'),
  normalMap:tex('hunter-'+name+'-n.webp',false),roughnessMap:tex('hunter-'+name+'-orm.webp',false),
  side:T.DoubleSide,metalness:1,vertexColors:true})
 m.metalnessMap=m.aoMap=m.roughnessMap
 m.normalScale.setScalar(relief)
 m.onBeforeCompile=source.onBeforeCompile
 m.customProgramCacheKey=()=>source.customProgramCacheKey()+name
 if(type==='metal'){
  if(!handheld)m.anisotropy=.31
  m.anisotropyRotation=PI*.5
 }else{
  m.sheen=.29;m.sheenColor.set(0x8f3c47);m.sheenRoughness=.82
 }
 return m
}

function visage(head,mat,index){
 const {wool,metal,leather,fire,red}=mat
 // A turned hood opening, cut around the temples and peaked at the brow.
 // Progress along v sweeps over the skull and gathers into a rear point.
 function hood(u,v){
  const a=tau*u,x=sin(a),y=cos(a),top=max(0,y),low=max(0,-y)
  const t=sin(v*PI),back=smoothstep(v,.4,1),draw=cos(PI*.5*max(0,(v-.44)/.56))
  const ripple=sin(8*a+2*v)+.67*sin(13*a-4*v)+.4*cos(21*a+v)
  const fold=(4+7*low)*ripple*(.45+.55*t)
  const w=113+46*t+27*low+fold
  return [x*w*draw,305+draw*((157+36*t+fold)*y+top**9*25-24*low)-back*19,
   164+(42*top-55*low)*draw-336*sin(PI*.5*v**1.23)+fold*draw*.46,
   (.74+.21*ripple)*(.55+.45*smoothstep(v,0,.09)),u*2,1-v]
 }
 panel(head,wool,red,84,36,hood)
 panel(head,wool,lining,84,8,(u,v)=>{
  const [x,y,z]=hood(u,0)
  return [x*(.95-.22*v),lerp(y,310,.04+.22*v),z-98*v,.66-.55*v]
 })
 edge(head,wool,red,u=>hood(u,0),7,80)
 edge(head,metal,gold,u=>hood(u,.023),3.1,80)
 edge(head,metal,gold,u=>hood(u,.064),1.7,80)
 if(!handheld)for(let i=0;i<66;i++){
  const along=t=>{const [x,y,z]=hood((i+t)/66,.043);return [x*1.015,305+(y-305)*1.012,z+1]}
  cord(head,wool,0xffc88c,[along(.1),along(.71)],1.25,3)
 }
 // The mask is one convex faceplate. Cheeks fall away into the temples.
 // Raise the nasal bridge between recessed orbits and turn under the jaw.
 const face=(x,y)=>{
  const a=abs(x),brow=345+.24*a
  const ridge=16*bell(y-brow,12)*bell(a-40,37)
  const orbit=26*bell(y-327-.17*a,16)*bell(a-43,26)
  const nose=bell(x,13)*(42*bell(y-305,52)+15*bell(y-284,12))
  const cheek=13*bell(a-59,29)*bell(y-294,22)
  const depth=134-.0047*x*x-.0019*(y-320)**2+ridge-orbit+nose+cheek+10*bell(y-235,25)*bell(x,39)
  return [x,y,depth,clamp(.93-orbit*.039-.52*smoothstep(y,379,450)-.46*smoothstep(a,72,115),.1,1)]
 }
 // Fit each half to the cheek, nose and jaw. The upper and lower sheets
 // meet either side of a real opening, with a rolled bevel into the socket.
 const plate=[0xe7c19a,0xb4cad9,0xf7ae64][index]
 stud(head,leather,0x190e10,0,308,-10,116,141,88,24)
 for(const s of [-1,1]){
  function aperture(u,top){
   const t=clamp((u-.16)/.57,0,1)
   return 330+10*t+(top?15:-13)*sin(PI*t)**.78
  }
  const cheek=(u,y)=>{
   const x=s*u*(101-51*bell(y-180,68)-24*bell(y-447,44))
   const [,,z,ao]=face(x,y)
   return [x,y,z,ao,.5+x/210,(y-180)/270]
  }
  for(const top of [false,true]){
   const sheet=(u,v)=>{
    const border=aperture(u,top),end=top?439-44*u*u:195+39*u*u
    const h=top?v:1-v
    const p=cheek(u,lerp(border,end,h))
    // Burnished rim falls into a darker trough under the brow.
    p[2]+=2.1*bell(h-.042,.036)*sin(PI*u)
    return p
   }
   panel(head,mat.plate,plate,52,32,(u,v)=>sheet(s===1?u:1-u,v))
   const socket=u=>sheet(.16+.57*u,top?0:1)
   panel(head,metal,0x6f4933,34,6,(u,v)=>{
    const [x,y,z]=socket(u)
    return [x-s*2*v,y+(top?1:-1)*v*2,z-v*9,1-v*.74]
   })
   edge(head,metal,gold,socket,2.25,28)
   edge(head,metal,gold,v=>sheet(1,v),3.3,30)
   edge(head,metal,gold,u=>sheet(u,+top),2.6,32)
   panel(head,metal,iron,35,5,(u,v)=>{
    const [x,y,z]=sheet(u,+top)
    return [x,y,z-v*9,1-v*.6]
   })
  }
  // Narrow rim of living skin underneath. Lids meet a convex globe,
  // iris fibres surround the pupil and a clear coat catches the lamps.
  const cx=43*s,cy=335
  const dome=(x,y)=>101-((x-cx)**2+(y-cy)**2)/85
  const lid=(u,v)=>{
   const x=s*(22+42*u),y=331+7*u+(v-.5)*16*sin(PI*u)**.74
   return [x,y,dome(x,y)]
  }
  for(const top of [0,1]){
   panel(head,mat.skin,0xb4684d,26,8,(u,v)=>{
    const [x,y,z]=lid(u,top)
    return [x+s*v*36*(u-.5),y+(top?1:-1)*18*v,z+2*sin(v*PI)-12*v,.7-v*.55]
   })
   edge(head,leather,0x1d1010,u=>lid(u,top),1.3,18)
  }
  panel(head,mat.cornea,0xbe9990,28,12,lid)
  panel(head,fire,0xff491b,30,10,(u,v)=>{
   const r=2.5+5*v,x=cx+r*sin(tau*u),y=cy+r*cos(tau*u)
   return [x,y,dome(x,y)+1,.5+.23*sin(19*tau*u)+.26*v]
  })
  stud(head,leather,0x070409,cx,cy,102,2.9,4.4,1)
  stud(head,fire,0xffdeb2,cx+2,cy+3,103,1.55)
  for(let j=0;j<3;j++){
   const vent=t=>face(s*(10+11*j+4*t),223+j*5+t*(44-4*j))
   edge(head,leather,0x160d10,vent,3.35,10)
   edge(head,metal,gold,t=>{const [x,y,z]=vent(t);return [x+3*s,y,z-.3]},1.3,10)
  }
  edge(head,metal,gold,t=>face(s*(14+68*t),280+33*t-7*sin(t*PI)),2.5,16)
  edge(head,metal,gold,t=>face(s*19*sin(PI*t),365+48*t),2,14)
 }
 edge(head,metal,gold,v=>face(0,280+139*v),2.1)
 stud(head,metal,iron,0,388,129,10,14,6)
 stud(head,fire,0xff4316,0,388,134,4,8,3)
}

function mantle(torso,{red,wool,leather,metal},index){
 shell(torso,leather,hide,[[-495,172,132],[-335,185,133],[-174,211,149],[-20,241,166],[74,201,127],[110,92,87]],
  (a,v)=>4*sin(a*8+3*v)+6*sin(v*32+sin(3*a))*bell(v-.34,.21))
 // Layered shoulder lames under a scalloped, split capelet.
 for(const s of [-1,1])for(let j=0;j<3;j++){
  const plate=(u,v)=>{
   const a=(u-.5)*3.9,b=(v*.52+.25+j*.36)
   const r=sin(b)*(129-4*j)
   return [s*(201+cos(a)*r),-55+114*cos(b)-j*39-18*v*cos(a),sin(a)*r*1.26,
    .55+.45*v]
  }
  panel(torso,metal,index===1?0x7f898e:iron,30,10,plate)
  edge(torso,metal,gold,u=>plate(u,1),3.7,24)
  for(const u of [.17,.5,.83]){
   const [x,y,z]=plate(u,.79)
   stud(torso,metal,gold,x,y,z,6)
  }
 }
 const cowl=(u,v)=>{
  const a=(u-.5)*tau,x=sin(a),z=cos(a),t=sin(PI*v)
  const crease=(v-.56)*(.86+.27*sin(3*a))+.083*sin(4*a)+.036*sin(9*a)
  const ripple=6*sin(10*a+v*2)+3*sin(19*a-5*v)-12*bell(crease,.069)+5*bell(crease+.082,.048)
  const point=abs(z)**7,drop=z>0?138:197
  const radius=163+v*74+t*16+ripple
  return [x*(radius+v*102),178-v*(171+point*drop)+ripple*.48+t*(23+11*sin(3*a)),
   z*radius-15+v*15,.74+ripple*.02,u*1.5,v*.48]
 }
 panel(torso,wool,red,88,28,cowl)
 edge(torso,leather,hide,u=>cowl(u,1),8,82)
 // Embroidered device on the back of the mantle, visible on the flank.
 const device=(u,v)=>{
  const [x,y,z]=cowl(u<0?u+1:u,v)
  return [x,y-3,z-5]
 }
 edge(torso,metal,gold,t=>device(0,.24+t*.62),3.3)
 for(const s of [-1,1]){
  edge(torso,metal,gold,t=>device(s*.032*sin(t*PI),.29+t*.32),3.4)
  edge(torso,metal,gold,t=>device(s*.027*t,.73-.12*t),3,14)
 }
 edge(torso,metal,gold,u=>cowl(u,.992),3.2,82)
 edge(torso,metal,gold,u=>cowl(u,.934),1.55,82)
 // Broad folds collect between the hood and the metal clasp.
 for(let j=0;j<2;j++)panel(torso,wool,j?red:lining,56,12,(u,v)=>{
  const a=tau*u,r=157+13*j+16*sin(v*PI)+5*cos(5*a+3*v)
  return [r*sin(a),192-44*v-36*cos(a-j*.47)**3-35*j,r*cos(a)-6,.46+.4*sin(v*PI)]
 })
 const strap=(u,v)=>{
  const x=lerp(-175,159,v),y=-442+v*326+(u-.5)*58
  return [x,y,177-64*(x/175)**2+27*v,1,u*.27,2*v]
 }
 panel(torso,leather,0x77422a,10,34,strap)
 for(const u of [.08,.92])edge(torso,metal,gold,v=>strap(u,v),1.5,26)
 for(let i=0;i<5;i++){
  const [x,y,z]=strap(.5,.12+i*.101)
  cord(torso,metal,gold,[[x-15,y+21,z+4],[x+15,y-21,z+4]],7,5)
  stud(torso,metal,iron,x-15,y+21,z+4,7)
 }
 for(const s of [-1,1]){
  cord(torso,metal,gold,[[s*158,36,212],[s*94,-55,250],[0,-110,253]],3.5,18)
  stud(torso,metal,gold,s*158,36,212,15,15,8)
 }
 stud(torso,metal,gold,0,-110,257,31,38,11)
 stud(torso,metal,0x4d1018,0,-110,265,21,28,9)
 pad(torso,metal,gold,0,-110,275,6,43,3,1)
 pad(torso,metal,gold,0,-105,275,27,6,3,1)
}

function cassock(g,{wool,red,leather,metal}){
 shell(g,wool,lining,[[230,162,73],[561,164,111],[800,151,104],[911,146,104]],
  (a,v)=>13*sin(a*11+v*3)+8*sin(a*7-2*v),52,22)
 const hem=(u,v)=>{
  const a=(2*u-1)*(PI-.07*(1-v)),t=1-v
  const ripple=sin(14*a-.74*v)+.46*sin(21*a+3*v)+.54*cos(8*a-2*v)
  const r=ripple*(9+11*t)+5*sin(37*v+sin(a*4))*bell(v-.89,.12)
  const w=182+132*t**1.34+r
  const y=130+v*775+t*(21*sin(5*a)+68*cos(a)+52*bell(a,.37))
  return [sin(a)*w,y,cos(a)*(w*.78)-85*t*t,
   (.76+.16*ripple)*(.48+.52*smoothstep(y,60,324))*(1-.48*smoothstep(v,.91,1)),3*u,1.6*v]
 }
 panel(g,wool,red,100,34,hem)
 // Turn the cloth back on itself. Loose fibres stay attached to the
 // weighted hem when the rest of the skirt swings.
 panel(g,wool,lining,100,5,(u,v)=>{
  const [x,y,z]=hem(u,0)
  return [x*(1-.05*v),y+15*v,z*(1-.05*v),1-.72*v,u*3,.035*v]
 })
 if(!handheld)for(let i=0;i<36;i++){
  const [x,y,z]=hem((i+.5)/36,0)
  cord(g,wool,red,[[x,y,z],[x+2,y-8,z-1],[x-2,y-12-8*sin(71*i),z+3]],1.23,4)
 }
 edge(g,leather,hide,u=>hem(u,0),7,88)
 edge(g,metal,gold,u=>hem(u,.028),2.7,88)
 for(const s of [-1,1]){
  const stole=(u,v)=>{
   const [x,y,z,ao]=hem(.5+s*(.017+.055*u),v)
   return [x*1.04,y-20*(1-v)*sin(PI*u),z+12,ao,u*.23,v*2]
  }
  panel(g,wool,0x261d2b,12,34,stole)
  for(const i of [.12,.88])edge(g,metal,gold,v=>stole(i,v),2.5,36)
  const [x,y,z]=stole(.5,.16)
  cord(g,metal,gold,[[x,y-39,z+7],[x,y+37,z+6]],4)
  cord(g,metal,gold,[[x-15,y+12,z+8],[x+15,y+12,z+8]],4)
  // Repeat the forked rune of the standing stones on the stole.
  for(const side of [-1,1])edge(g,metal,gold,t=>{
   const [u,v,w]=stole(.5+side*.27*sin(PI*t),.44+t*.13)
   return [u,v,w+4]
  },2.6,13)
  edge(g,metal,gold,t=>stole(.5,.35+t*.24),3,12)
 }
 shell(g,leather,hide,[[858,182,149],[864,208,169],[901,202,162],[950,200,155],[969,198,151],[972,174,124]])
 for(const y of [875,957])edge(g,leather,0x9c6747,u=>[(y>920?200:207)*sin(tau*u),y,(y>920?158:169)*cos(tau*u)],3.5)
 for(const y of [885,943])pad(g,metal,gold,0,y,169,89,9,13,4)
 for(const s of [-1,1]){
  pad(g,metal,gold,41*s,914,169,10,62,14,4)
  pad(g,leather,hide,174*s,850,102,107,128,66,14).rotation.y=s*.64
  pad(g,leather,0x754735,187*s,878,125,112,68,36,9).rotation.y=s*.64
  stud(g,metal,gold,s*197,867,138,9,9,7)
 }
}
function joint(parent,name,x=0,y=0,z=0){
 const b=new T.Bone()
 b.name=name;b.position.set(x,y,z);parent.add(b)
 return b
}

// The belt is pinned to the waist. Independent hem bones carry the left
// and right folds, including their stitches, facings and metal embroidery.
// Skinning runs once per vertex on the GPU, even at portrait distance.
function drape(robe){
 const waist=joint(robe,'Waist',0,908,0)
 const left=joint(waist,'Left pleats',-124,-170,0)
 const right=joint(waist,'Right pleats',124,-170,0)
 const train=joint(waist,'Train',0,-203,-129)
 robe.updateWorldMatrix(true,true)
 const skeleton=new T.Skeleton([waist,left,right,train])
 let bound=false
 for(const old of [...robe.children]){
  if(!old.isMesh)continue
  const geo=old.geometry,pos=geo.attributes.position
  const bone=new Uint8Array(pos.count*4),weight=new Float32Array(pos.count*4)
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const loose=1-smoothstep(y,135,824),back=1-smoothstep(z,-186,-24),side=smoothstep(x,-87,87)
   const k=4*i
   bone[k+1]=1;bone[k+2]=2;bone[k+3]=3
   weight[k]=1-loose;weight[k+1]=loose*(1-back)*(1-side)
   weight[k+2]=loose*(1-back)*side;weight[k+3]=loose*back
  }
  geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(bone,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  const fabric=new T.SkinnedMesh(geo,old.material)
  robe.remove(old);robe.add(fabric);fabric.updateWorldMatrix(true,false)
  fabric.bind(skeleton,fabric.matrixWorld)
  fabric.boundingSphere=new T.Sphere(new V(0,480,0),755)
  fabric.castShadow=fabric.receiveShadow=true
  if(!bound){
   geo.addEventListener('dispose',()=>skeleton.dispose())
   bound=true
  }
 }
 let drag=0,speed=0
 return (dt,step,duck,lag,kick)=>{
  if(dt<0)drag=speed=0
  if(dt>0){
   // Integrate in bounded substeps for low-frame-rate browsers.
   for(let remaining=min(.12,dt);remaining>0;remaining-=1/90){
    const h=min(remaining,1/90)
    speed+=((lag-drag)*93-speed*12)*h;drag+=speed*h
   }
  }
  for(const b of [left,right]){
   const s=b===left?-1:1
   b.rotation.set(-.21*duck-.09*max(0,s*step)+.036*s+.14*kick,
    -.044*step+.042*drag,.13*drag+s*(.15*duck+.068*max(0,s*step)))
  }
  train.rotation.set(.067*abs(step)+duck*.32,.09*drag,.19*drag)
 }
}

// A planted shoe and an ankle-to-knee chain inside the habit. A lifted
// heel has a softer, fainter contact patch than the loaded leg.
function leg(frame,s,mat,levels){
 const foot=joint(frame,'Boot '+s),calf=joint(frame,'Shin '+s),thigh=joint(frame,'Thigh '+s)
 const shade=pool(frame,0,0,320,525,0,.77,22)
 shoe(foot,mat);batch(foot,levels)
 shell(calf,mat.leather,0x39201e,[[0,53,55],[88,56,53],[213,69,68],[319,60,61],[383,54,54]],
  (a,v)=>6*sin(41*v+2*cos(a))*bell(v-.21,.18),18,13)
 shell(thigh,mat.wool,lining,[[-37,52,49],[50,66,64],[268,78,77],[394,64,65]],undefined,16,8)
 batch(calf,levels);batch(thigh,levels)
 const hip=new V(),ankle=new V(),knee=new V(),direction=new V()
 const bend=(part,a,b,length)=>{
  part.position.copy(a);direction.subVectors(b,a)
  part.scale.y=direction.length()/length
  part.quaternion.setFromUnitVectors(up,direction.normalize())
 }
 return {foot,calf,thigh,plant(phase,stride,travel,duck,weight,dead){
  const swing=sin(phase)*s,lift=max(0,swing)*stride
  const shift=cos(phase)*s*stride
  foot.position.set(s*135+travel*shift*84,64*lift,71*s+shift*(23+78*(1-abs(travel))))
  foot.rotation.set(-lift*.19,s*.18,0)
  hip.set(s*94+weight,884-944*duck,-32-140*duck)
  ankle.copy(foot.position);ankle.y+=105
  knee.lerpVectors(ankle,hip,.48)
  knee.x+=s*(21+duck*64);knee.z+=44+duck*265+lift*47
  bend(calf,ankle,knee,383);bend(thigh,knee,hip,395)
  shade.position.set(foot.position.x,22,foot.position.z+40)
  shade.material.opacity=.79-.59*lift;shade.visible=!dead
 }}
}

function shoe(g,{leather,metal}){
 shell(g,leather,0x422d2b,[[47,63,76],[105,53,54],[155,62,60],[180,61,62]],
  (a,v)=>7*sin(v*42+2*sin(a))*bell(v-.32,.25),22,18)
 stud(g,leather,hide,0,72,45,69,59,130,18)
 pad(g,leather,black,0,22,51,138,39,258,16)
 pad(g,metal,iron,0,65,133,121,54,96,25)
 shell(g,leather,hide,[[132,61,65],[156,63,70],[174,57,63]],undefined,20,5)
 stud(g,metal,gold,0,154,70,13,12,6)
}

function firearm(g,{leather,metal}){
 // Use the same walnut grain and relief as the first-person stocks.
 const walnut=std(0xffffff,.06,.46)
 walnut.vertexColors=true
 walnut.map=tex('wood_table_001.jpg');walnut.color.multiplyScalar(3.2)
 walnut.normalMap=tex('wood_table_001-n.jpg',false);walnut.normalScale.setScalar(.42)
 pad(g,walnut,0x955537,0,2,154,74,84,597,19)
 pad(g,metal,iron,0,38,172,84,77,234,12)
 pad(g,metal,0x2a2a34,0,4,386,63,54,300,9)
 pad(g,walnut,0x703119,0,-57,118,50,124,72,15).rotation.x=-.27
 pad(g,metal,gold,0,82,163,38,22,48,4)
 cord(g,metal,gold,[[0,-18,164],[0,-69,203],[0,-57,260],[0,-14,268]],5,16)
 cord(g,metal,iron,[[0,-11,207],[0,-35,205],[0,-49,218]],6)
 for(const s of [-1,1]){
  pad(g,metal,gold,s*42,32,152,8,47,124,3)
  for(const z of [109,183])stud(g,metal,iron,s*47,32,z,6)
  for(let i=0;i<7;i++)pad(g,metal,iron,31*s,0,309+i*26,9,39,8,3)
 }
 const tube=(color,r,from,to)=>{
  const o=paint(g,new T.CylinderGeometry(r,r,to-from,handheld?14:24),metal,color)
  o.position.set(0,59,(from+to)/2);o.rotation.x=PI/2
 }
 tube(0x43404a,25,203,973)
 for(const z of [289,488,698,883,950])tube(gold,29,z,z+10)
 tube(iron,31,958,1000)
 tube(gold,32,995,1001)
 tube(0x090708,22,1001,1002)
 pad(g,metal,iron,0,98,900,9,34,13,3)
 for(const s of [-1,1])glove(g,leather,metal,s)
}
// Oval cross sections follow each knuckle and tighten into the glove
// creases. The tips curl around the actual width of the stock.
function glove(g,leather,metal,s){
 const z=s<0?136:436
 function digit(points,radii){
  const c=new T.CatmullRomCurve3(points.map(a=>new V(...a)))
  const n=detail(16),frame=c.computeFrenetFrames(n,false)
  panel(g,leather,0x432b25,12,16,(u,v)=>{
   const t=v*(radii.length-1),i=min(radii.length-2,Math.floor(t)),j=Math.round(v*n)
   const r=lerp(radii[i],radii[i+1],t-i)
   const crease=bell(v-.33,.044)+bell(v-.69,.044)
   const p=c.getPoint(v).addScaledVector(frame.normals[j],cos(tau*u)*r)
    .addScaledVector(frame.binormals[j],sin(tau*u)*r*(.92-.12*crease))
   return [p.x,p.y,p.z,.97-.33*crease,u*.16,v*.27]
  })
 }
 panel(g,leather,black,24,18,(u,v)=>{
  const a=tau*u,w=sin(PI*v)**.42
  return [s*(44+27*cos(a)*w),-97+99*v,z+sin(a)*w*(64-v*14)+10*v,.75+.22*cos(a),u*.41,v*.31]
 })
 for(let i=0;i<4;i++){
  const b=z-34+i*23
  if(i===3&&s<0){
   digit([[-51,-39,b],[-28,-39,180],[-7,-39,195],[2,-40,210],[4,-34,218]],[15,13,11,10,1])
  }else{
   const curl=[28,39,43,38][i]
   digit([[s*47,-58,b],[s*34,-79,b],[s*4,-81,b+3],[-s*34,-68,b+4],[-s*curl,-39,b+6],[-s*curl,-31,b+5]],
    [16,14,12,12,10,1])
  }
  stud(g,metal,iron,s*66,-54,b,9,14,9,8)
 }
 digit([[s*56,-51,z-28],[s*51,-20,z-21],[s*49,3,z+2],[s*42,12,z+31],[s*34,9,z+45]],[21,20,16,13,1])
}
function sleeve(torso,s,mat,levels){
 const {wool,red,leather,metal}=mat,upper=joint(torso,'Shoulder '+s),arm=joint(torso,'Elbow '+s)
 const shoulder=new V(s*226,1,-3),elbow=new V(),wrist=new V(),axis=new V(),pole=new V()
 const palm=new V(s*51,-53,s<0?132:431)
 shell(upper,wool,red,[[-24,65,67],[55,89,88],[160,79,75],[251,72,74],[309,54,52]],
  (a,v)=>6*sin(9*a+v*3)+8*sin(28*v+sin(4*a))*bell(v-.67,.24),30,24)
 shell(upper,leather,hide,[[189,84,83],[216,83,84],[232,81,80]],undefined,20,5)
 stud(arm,leather,black,0,0,0,73,68,70,12)
 shell(arm,leather,hide,[[0,68,65],[90,74,77],[205,56,56],[281,48,49],[316,43,45]],
  (a,v)=>5*sin(6*a+v)+4*cos(v*30+sin(a)),24,16)
 shell(arm,metal,iron,[[61,87,88],[77,89,91],[148,78,79],[223,68,69],[242,68,69]],
  a=>3*cos(8*a),24,12)
 for(const [y,r] of [[70,90],[228,70]])edge(arm,metal,gold,u=>[sin(tau*u)*r,y,cos(tau*u)*r],4,20)
 batch(upper,levels);batch(arm,levels)
 // Solve a two-link chain to the grip in torso space. The elbow pole
 // points out and down, including while the gun is lowered behind cover.
 function aim(o,a,b,length){
  o.position.copy(a)
  o.scale.y=a.distanceTo(b)/length
  o.quaternion.setFromUnitVectors(up,axis.subVectors(b,a).normalize())
 }
 const solve=gun=>{
  wrist.copy(palm).applyQuaternion(gun.quaternion).add(gun.position)
  const d=shoulder.distanceTo(wrist)
  axis.subVectors(wrist,shoulder).normalize()
  pole.set(s*.63,-1,-.31)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  elbow.copy(shoulder).lerp(wrist,.49).addScaledVector(pole,sqrt(max(400,310*310-d*d*.25)))
  aim(upper,shoulder,elbow,304);aim(arm,elbow,wrist,314)
 }
 return {upper,arm,solve}
}

export function rifleman(scene,index,viewer){
 const g=group(scene),frame=group(g),torso=joint(frame,'Spine'),flash=new T.Vector4(0,0,0,0)
 g.name='Thornwood rifleman'
 frame.scale.setScalar(.001)
 const mat={red:[0xc02730,0x9e2142,0xd3492f][index],
  wool:patterned('vestry','wool',.76,flash),leather:finish('hide',.79,flash),metal:finish('metal',.57,flash),fire:lit(0xffffff)}
 mat.fire.vertexColors=true;mat.fire.side=T.DoubleSide;mat.fire.color.multiplyScalar(4.5)
 mat.plate=patterned('votive','metal',.56,flash)
 mat.skin=std(0xffffff,0,.87)
 mat.skin.side=T.DoubleSide;mat.skin.vertexColors=true
 mat.skin.normalMap=tex('hunter-skin-n.webp',false);mat.skin.normalScale.setScalar(.24)
 mat.skin.roughnessMap=mat.skin.aoMap=tex('hunter-skin-orm.webp',false)
 mat.skin.onBeforeCompile=shader=>scatterSkin(shader,'.5')
 mat.cornea=new T.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.09,roughness:.33,vertexColors:true,side:T.DoubleSide})
 mat.metal.roughness=1.29;mat.wool.roughness=1.06
 const levels=[],legs=[],shadow=pool(g,0,0,1.42,1.12,0,.91,.025)
 mantle(torso,mat,index);batch(torso,levels)
 const head=joint(torso,'Neck'),gun=joint(torso,'Stock',-119,46,112),robe=group(frame)
 visage(head,mat,index);batch(head,levels)
 firearm(gun,mat);batch(gun,levels)
 cassock(robe,mat);batch(robe,levels)
 const folds=drape(robe)
 const arms=[-1,1].map(s=>{
  legs.push(leg(frame,s,mat,levels))
  return sleeve(torso,s,mat,levels)
 })
 denLight(frame)
 mat.plate.envMapIntensity=.69;mat.cornea.envMapIntensity=1.25
 mat.wool.envMapIntensity=.23;mat.leather.envMapIntensity=.29;mat.metal.envMapIntensity=.52
 const muzzle=glow(gun,0,59,1018,0xff7314,296,296,0)
 const flare=glow(gun,0,59,1024,0xffdf94,667,667,0)
 const world=new V()
 let near=true,prior=0,lastX=0,lastZ=0,travel=0,stride=0,steps=index*2.13,shouldered=0
 function pose(e,t,aiming,hiding){
  const dead=!e.hp,fall=dead?min(1,e.fall*2):0
  g.visible=!dead||e.fall<1.8
  if(!g.visible)return
  // Outside the forest's draw region, keep the firing rig active for
  // a co-op partner even when the local camera cannot see the woods.
  frame.visible=e.room!=null?viewer.distanceToSquared(g.position)<900:viewer.x<23&&viewer.z<14
  const dt=t-prior;prior=t
  const p=g.position,distance=viewer.distanceToSquared(p)
  const close=distance<(near?49:36)
  if(near!==close){near=close;for(const apply of levels)apply(near)}
  if(!t){travel=stride=0;steps=index*2.13;lastX=p.x;lastZ=p.z}
  const dx=p.x-lastX,dz=p.z-lastZ,moved=Math.hypot(dx,dz)
  lastX=p.x;lastZ=p.z
  if(dt>0){
   stride=T.MathUtils.damp(stride,e.walk,dt>.075?9:18,dt)
   const side=moved?(dx*cos(e.yaw)-dz*sin(e.yaw))/moved:0
   travel=T.MathUtils.damp(travel,side,16,dt)
   steps+=min(.25,moved)*6.3
  }
  const step=sin(steps)*stride,duck=e.duck
  const raised=aiming||t-e.lastShot<.12
  shouldered=t===0?0:T.MathUtils.damp(shouldered,+raised,raised?13:7,dt)
  const weight=step*26+8*sin(t*1.56+index)-12*shouldered
  const breath=sin(2.3*t+index)*.008
  g.rotation.set(-fall*fall*1.45,e.yaw,0,'YXZ')
  p.y=e.base+fall*.15-(dead?max(0,e.fall-1)*1.2:0)
  shadow.visible=!dead&&frame.visible
  torso.position.set(14+weight,1350-duck*1000+breath*640+abs(step)*18,117*duck-e.recoil*145+6*sin(t*2))
  torso.rotation.set(-e.recoil*.51-fall*.27+duck*.29+breath+.055*shouldered,-.038-.115*shouldered,-.04+step*.054+.066*shouldered)
  head.rotation.set(.043+breath+shouldered*(clamp(-e.pitch*.67,-.2,.2)-.092),
   .06+.122*shouldered+(hiding?.29*sin(t+index):0),.016+.126*shouldered)
  head.position.y=-29*shouldered
  robe.scale.y=1-duck*.98
  torso.scale.y=1-duck*.22
  robe.rotation.set(0,.046*step+breath,-step*.034)
  robe.position.x=weight*.66
  for(const limb of legs)limb.plant(steps,stride,travel,duck,weight,dead)
  folds(t===0?-1:dt,step,duck,-travel+.13*step,e.recoil)
  // Keep the bore up through the flash, then lower it as the guard
  // steps back. This also keeps the two hands coupled during recovery.
  const pitch=raised?-e.pitch-e.recoil*.34-.046:hiding?1.14:.54-e.recoil*.94
  gun.rotation.set(t===0?pitch:T.MathUtils.damp(gun.rotation.x,pitch,raised?16:9,dt),.04+.115*shouldered,-.04)
  gun.position.z=112-e.recoil*188
  gun.position.y=46+70*shouldered+3.5*sin(t*2.3+index)+stride*5
  for(const arm of arms)arm.solve(gun)
  muzzle.material.opacity=aiming?min(1,1.42-e.timer):0
  flare.material.opacity=.73*max(0,1-(t-e.lastShot)/.094)
  flash.w=flare.material.opacity*1.08+muzzle.material.opacity*.014
  if(flash.w){
   muzzle.getWorldPosition(world)
   flash.set(world.x,world.y,world.z,flash.w)
  }
 }
 const skull=joint(head,'Crown',0,329,0)
 const silhouette=[[torso,skull,.153],[legs[0].thigh,torso,.178],[legs[1].thigh,torso,.178]]
 for(const {upper,arm} of arms)silhouette.push([upper,arm,.081])
 for(const {foot,thigh} of legs)silhouette.push([foot,thigh,.088])
 return {g,torso,muzzle,pose,silhouette}
}
