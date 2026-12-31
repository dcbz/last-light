// Atlas landmarks measured in pixels. The skull rings are (y, half-width,
// front depth, ear plane) in scan space. Local +Z faces the hunter.
import * as T from './three.js'
import {mesh,tex,std} from './scene.js'
import {scatterSkin} from './skin-light.js'
const {abs,max,min,sin,cos,sqrt,exp,PI}=Math
const {lerp,smoothstep,clamp}=T.MathUtils
const bell=(x,r)=>exp(-x*x/(r*r))
const skull=[
 [-360,2,12,11],[-325,231,50,13],[-240,392,87,16],[-100,502,112,20],
 [90,574,123,26],[300,592,125,34],[420,579,124,38],[540,543,119,40],
 [700,521,124,43],[824,496,121,52],[946,465,119,61],[1032,425,118,65],
 [1120,347,108,70],[1210,219,103,76],[1275,74,93,82],[1287,2,84,84]
]
function section(y,c){
 let i=1
 while(i<skull.length-1&&y>skull[i][0])i++
 const a=skull[max(0,i-2)][c],b=skull[i-1][c],d=skull[i][c],e=skull[min(i+1,skull.length-1)][c]
 const t=clamp((y-skull[i-1][0])/(skull[i][0]-skull[i-1][0]),0,1)
 return b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a)))
}
function center(y){return 626+7*smoothstep(y,510,1010)}
function depth(x,y){
 const r=abs(x-center(y)),f=min(1,r/section(y,1)),jaw=section(y,3)
 const base=lerp(jaw,section(y,2),sqrt(max(0,1-f*f)))
 const ridge=456-.29*(r-227)
 const eye=bell(r-246,144)*bell(y-550,104)
 const lid=bell(r-246,114)*bell(y-549,70)
 const fold=r-118-(y-855)*.34
 const mouth=1022+18*(r/160)**2
 return base+(1-smoothstep(f,.72,.99))*(
  -11*eye+10*lid+6*bell(y-ridge,51)*bell(r-239,172)
  -1.8*bell(y-483+.13*(r-225),14)*bell(r-251,139)
  +10*bell(r-285,160)*bell(y-752,142)+.9*sin(x*.014)*bell(y-700,310)
  +13*bell(r,60)*bell(y-684,175)+18*bell(r,68)*bell(y-806,63)
  +10*bell(r-86,34)*bell(y-835,40)-6*bell(r-64,21)*bell(y-853,13)
  -3*bell(y-882,16)*bell(r,112)-1.8*bell(r,17)*bell(y-928,44)
  -1.8*bell(fold,20)*bell(y-939,95)+4*bell(r,158)*bell(y-968,100)
  +(4.6*bell(y-mouth+21,23)+6*bell(y-mouth-37,28))*bell(r,119)
  -2.6*bell(r-156,24)*bell(y-1042,21)-3*bell(y-1113,21)*bell(r,104)
  +5*bell(y-1192,57)*bell(r,119))
}
// Trace both canthi, the wet margin and the slight dip by the tear duct.
function lid(e,u,lower){
 const t=e?1-u:u,k=max(0,sin(PI*t))**.83
 return [lerp(e?756:267,e?991:499,u),
  540+44*t+k*(lower?32-12*sin(PI*2*t):-68-5*sin(PI*2*t))+(e?-1:1)]
}
function border(b,i,lower){
 if(b===1){
  const e=i<4?0:1,u=(i-1-4*e)/2
  if(u>=0&&u<=1)return lid(e,u,lower)
  const [x,y]=lid(e,clamp(u,0,1),lower),end=e===(u<0?1:0)?center(545):center(545)+(e?1:-1)*section(545,1)
  const k=u<0?-2*u:2*(u-1)
  return [lerp(x,end,k),lerp(y,545,k)]
 }
 if(b===2){
  const t=(i-4)/2
  if(abs(t)<=1)return [633+159*t,1022+18*t*t+3*cos(t*PI*3)+(lower?3:-2)*(1-t*t)]
  return [633+Math.sign(t)*lerp(159,section(1043,1),abs(t)-1),1043]
 }
 const y=b?1286:-359
 return [center(y)+(i/4-1)*section(y,1),y]
}
function sculpt(parent,material,name,points,faces,uv,colors,...shapes){
 const g=new T.BufferGeometry(),attr=a=>new T.Float32BufferAttribute(a,3)
 g.setIndex(faces)
 g.setAttribute('position',attr(points))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 if(colors)g.setAttribute('color',attr(colors))
 g.computeVertexNormals()
 g.morphAttributes.position=shapes.map(attr)
 g.morphAttributes.normal=g.morphAttributes.position.map(a=>{
  const m=new T.BufferGeometry()
  m.setIndex(g.index);m.setAttribute('position',a);m.computeVertexNormals()
  return m.attributes.normal
 })
 const o=mesh(parent,g,material)
 o.name=name;o.receiveShadow=true
 return o
}
function skin(){
 const m=std(0xfff5fa,0,1)
 m.map=tex('fledgling.webp')
 m.normalMap=tex('hunter-skin-n.webp',false);m.normalScale.setScalar(.31)
 m.roughnessMap=m.aoMap=tex('hunter-skin-orm.webp',false)
 m.vertexColors=true
 m.onBeforeCompile=shader=>{
  scatterSkin(shader,'.67')
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float lip=1.-smoothstep(.01,.07,length((vMapUv-vec2(.506,.18))*vec2(.53,1.)));
   roughnessFactor=clamp(roughnessFactor+.095-.12*lip,.38,.83);
   diffuseColor.rgb*=mix(.84,1.,texelRoughness.a);
   // Local bounce on the lids survives the mobile path without bloom.
   vec2 orbit=(vMapUv*1254.-vec2(vMapUv.x<.5?382.:876.,721.))/vec2(102.,72.);
   totalEmissiveRadiance*=exp(-dot(orbit,orbit));
  `)
 }
 return m
}
function face(head,n){
 const p=[],uv=[],ix=[],color=[],jaw=[],blink=[],lips=[[],[]]
 let prev=[]
 for(let b=0;b<3;b++){
  const rows=n*[3,3,2][b]
  for(let j=0;j<=rows;j++){
   const row=[],t=j/rows,k=b===0?1-(1-t)**1.5:b===2?t**1.25:t
   for(let i=0;i<=8*n;i++){
    const a=i/n,split=b===1?(a>1&&a<3||a>5&&a<7):a>2&&a<6
    if(b&&!j&&!split){row.push(prev[i]);continue}
    const [x0,y0]=border(b,a,true),[x1,y1]=border(b+1,a,false)
    const y=lerp(y0,y1,k),r=lerp((x0-center(y0))/section(y0,1),(x1-center(y1))/section(y1,1),k)
    const x=center(y)+r*section(y,1),X=(x-627)/5.9,Y=(546-y)/6.5,Z=depth(x,y)
    row.push(p.length/3);p.push(X,Y,Z)
    const u=clamp(x,92,1160),v=clamp(y,8,1240)
    uv.push(u/1254,1-v/1254)
    const occlusion=1-.5*smoothstep(abs(r),.78,1)-.29*(1-smoothstep(y,30,410))-.19*smoothstep(y,1140,1287)
    color.push(occlusion,occlusion,occlusion)
    // Open around the mandibular hinge. The upper lip lifts clear of
    // the canines and the cheek follows the corner of the mouth.
    const wide=sqrt(max(0,1-((x-633)/161)**2))
    const weight=lerp(smoothstep(y,956,1210),b===2?1:0,wide)
    const snarl=bell(y-1014,73)*wide*(b===1?1:0)
    jaw.push(X+Math.sign(X)*3*bell(abs(X)-24,12)*bell(y-1027,88),Y-23*weight+6*snarl,Z-6*weight+snarl)
    const e=x<626?0:1,s=(x-(e?756:267))/(e?235:232)
    let drop=0
    if(s>0&&s<1&&b<2){
     const top=lid(e,s,false)[1],low=lid(e,s,true)[1],edge=b?low:top
     drop=(edge-lerp(top,low,.78))*bell(y-edge,b?43:73)/6.5
    }
    blink.push(X,Y+drop,Z+.16*abs(drop))
   }
   if(j)for(let i=0;i<8*n;i++)ix.push(prev[i],row[i],prev[i+1],row[i],row[i+1],prev[i+1])
   if(b===1&&j===rows||b===2&&!j)lips[b-1]=row.slice(2*n,6*n+1)
   prev=row
  }
 }
 sculpt(head,skin(),'Fledgling face',p,ix,uv,color,jaw,blink)
 // Loft the mouth lining from exactly the same rings as the outer lips.
 // Even at a partial snarl the cheek occludes the roots of the canines.
 const inside=std(0xffffff,0,.67),c=[],f=[],coords=[],pigment=[],yawn=[]
 inside.vertexColors=true;inside.side=T.DoubleSide
 const cols=lips[0].length
 for(let j=0;j<=16;j++)for(let i=0;i<cols;i++){
  const t=j/16,u=i/(cols-1),a=lips[0][i]*3,b=lips[1][i]*3,k=c.length/3
  const tongue=bell(t-.81,.13)*sin(PI*u)
  for(const [arr,buf] of [[p,c],[jaw,yawn]])for(let q=0;q<3;q++)
   buf.push(lerp(arr[a+q],arr[b+q],t)-(q===2?(23-6*tongue)*sin(t*PI)**.52*sin(PI*u)**.6:0))
  const red=.009+.087*tongue+.067*bell(t,.12)+.075*bell(t-1,.08)
  pigment.push(red,red*.105,red*.21)
  coords.push(u,t)
  if(i&&j)f.push(k-cols-1,k-1,k-cols,k-1,k,k-cols)
 }
 sculpt(head,inside,'Palate',c,f,coords,pigment,yawn)
 // Crowns have a shallow rounded cutting edge. The longer recurved
 // canines tuck behind the lower lip while the mouth is closed.
 const enamel=std(0xffebcf,0,.39),teeth=[],open=[],tri=[],tile=[],tint=[]
 enamel.side=T.DoubleSide;enamel.vertexColors=true
 for(const side of [-1,1])for(let j=0;j<4;j++){
  const fang=j===2,span=[3.45,2.85,3.16,1.85][j],x=[3.5,10,16.1,21][j]
  const length=[10,8.6,22,6][j]
  for(let v=0;v<=10;v++)for(let i=0;i<=12;i++){
   const k=teeth.length/3,t=v/10,a=i*PI/6
   const w=span*(fang?1-t**1.43:1-.18*t-.82*t**14)
   const X=side*(x+w*sin(a)-(fang?3.8*t**2:0)),Y=-73-length*t-.011*x*x
   const Z=115-.013*x*x+cos(a)*w*.72-(fang?5*t**3:0)
   teeth.push(X,Y,Z-10-21*t)
   open.push(X,Y+4,Z)
   const shade=.39+.6*smoothstep(t,0,.55)-.24*j/3
   tint.push(shade,shade,shade);tile.push(i/12,t)
   if(i&&v)tri.push(k-14,k-13,k,k-14,k,k-1)
  }
 }
 sculpt(head,enamel,'Dental arch',teeth,tri,tile,tint,open)
}
function eyes(head,n){
 const m=std(0xffeeee,0,.27)
 m.map=tex('fledgling.webp')
 m.onBeforeCompile=function(shader){
  shader.uniforms.look={value:this.look}
  shader.fragmentShader='uniform vec2 look;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 pos=vMapUv*1254.;
   float side=step(625.,pos.x);
   vec2 d=pos-vec2(mix(382.,876.,side),727.)-look;
   d.x+=(2.*side-1.)*9.;
   float r=length(d);
   vec3 iris=texture2D(map,(vec2(382.,727.)+d)/1254.).rgb;
   float ring=1.-smoothstep(51.,57.,r);
   float wet=1.-smoothstep(7.,12.,length(d-vec2(-14.,18.)));
   float duct=1.-smoothstep(117.,141.,abs(pos.x-627.));
   vec3 sclera=mix(vec3(.37,.286,.275),vec3(.34,.083,.081),duct);
   diffuseColor.rgb*=mix(sclera,iris,ring)*(.56+.44*smoothstep(8.,53.,pos.y-663.));
   // Keep the pupil dark and let the radial iris fibres carry the
   // heat. A brighter inner ring reads through the downsampled bloom.
   float fire=ring*smoothstep(13.,20.,r);
   float core=1.-smoothstep(20.,43.,r);
   float fibre=.26+4.1*iris.r;
   float halo=.10*exp(-.00021*r*r)*smoothstep(12.,25.,r);
   totalEmissiveRadiance*=vec3(halo)+fire*fibre*vec3(.76+.69*core,.17+1.85*core,.32+.86*core);
   totalEmissiveRadiance+=wet*vec3(1.2,.86,.71);
  `)
 }
 const p=[],ix=[],uv=[],closed=[]
 for(const e of [0,1])for(let j=0;j<=10;j++)for(let i=0;i<=n;i++){
  const t=i/n,v=j/10,[x,a]=lid(e,t,false),b=lid(e,t,true)[1],y=lerp(a,b,v)
  const X=(x-627)/5.9,edge=lerp(depth(x,a),depth(x,b),v)
  const k=p.length/3
  p.push(X,(546-y)/6.5,edge+.15+2.4*sin(PI*t)*sin(PI*v))
  closed.push(X,(546-lerp(a,b,.78))/6.5,edge+.16*abs(lerp(a,b,.78)-y)/6.5)
  uv.push(x/1254,1-y/1254)
  if(i&&j)ix.push(k-n-2,k-1,k-n-1,k-1,k,k-n-1)
 }
 sculpt(head,m,'Fledgling eyes',p,ix,uv,null,closed)
}
export function likeness(head,mobile,far){
 const n=far?mobile?5:7:mobile?13:20
 face(head,n);eyes(head,2*n)
}

// Hairline and nape are independent of the face UV seam. The underlay
// closes the skull behind the ears. Offset locks peel away at the temples.
export function coiffure(head,{surface,bake,L,mobile,far}){
 const hair=std(0x35202c,.035,.66)
 hair.side=T.DoubleSide
 hair.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 comb;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n comb=uv;')
  s.fragmentShader='varying vec2 comb;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   float along=comb.x*77.+.82*sin(comb.y*13.+comb.x*12.);
   float grain=(sin(along)*.35+.23*sin(along*1.71)+.2*cos(along*.53))*(1.-smoothstep(.8,4.,fwidth(along)));
   float taper=smoothstep(.54,1.,comb.y);
   float strand=sin(comb.x*95.+.85*sin(comb.y*11.+comb.x*4.));
   float tips=comb.y+.074*strand+.046*cos(comb.x*48.+comb.y*3.);
   if(tips>.954)discard;
   if(taper>0.&&abs(comb.x-.5)*1.69>1.-taper+.24*grain)discard;
   diffuseColor.rgb*=(1.+grain)*(.56+.55*comb.y);
  `).replace('#include <opaque_fragment>',`
   vec3 V=normalize(vViewPosition);
   vec3 across=dFdx(vViewPosition)*dFdy(comb.y)-dFdy(vViewPosition)*dFdx(comb.y);
   vec3 tangent=normalize(cross(normal,across)+vec3(1e-10));
   vec3 halfKey=normalize(V+vec3(-.34,.63,.5));
   float sweep=dot(tangent,halfKey);
   float gloss=exp(-24.*sweep*sweep)*max(dot(normal,halfKey),0.);
   outgoingLight+=vec3(.064,.047,.047)*gloss*(.63+grain)*min(1.,length(reflectedLight.indirectDiffuse)*65.);
   #include <opaque_fragment>
  `)
 }
 function edge(a){
  const k=abs(a)
  return 65+115*bell(a-.03,.22)+64*k+334*smoothstep(k,.82,1.47)+495*smoothstep(k,1.6,2.85)+12*sin(11*a)
 }
 function crown(a,y,r){
  const f=cos(a),w=section(y,1),b=section(y,3)
  const z=f>0?section(y,2)-b:Math.min(119,w*.24)
  return [(center(y)-627)/5.9+(w/5.9+r)*sin(a),(546-y)/6.5+r*max(0,-y/365),b+f*(z+r)]
 }
 surface(head,hair,L(76),L(23),(u,v)=>{
  const a=(u-.5)*PI*2
  return crown(a,lerp(edge(a)-12,-360,sin(v*PI/2)),(4+.8*cos(a*11+v*3))*(1-v**6))
 })
 // Hand-combed tufts fan out from the peak. Separate thinner strands
 // loosen along the brow, behind the ear and over the occipital ridge.
 for(let i=-42;i<=42;i+=far?4:1){
  const a=i*.075+.021*sin(i*74),s=a>0?1:-1
  const wide=.111+.038*sin(123*i),h=edge(a)
  surface(head,hair,far?3:mobile?4:7,L(16),(u,v)=>{
   const k=1-v,f=a+s*(.38*k+.046*sin(k*PI*2+i))+(u-.5)*wide*2.25*(1.06-v**6)
   const y=lerp(h+(34+46*sin(i*48)),max(-351,h-590),k)+10*sin(6*k+i)
   return crown(f,y,3+sin(PI*u)*2.8+(7+3*cos(i))*sin(PI*v)+2*sin(i*10+3*v)+4*v**4)
  })
 }
 if(!far)for(let i=0;i<(mobile?28:60);i++){
  const a=1.52*sin(i*2.25),s=a<0?-1:1
  surface(head,hair,2,9,(u,v)=>{
   const f=a+s*.24*(1-v)+.016*(u-.5)*(1-v*v)+.027*sin(4*v+i)
   return crown(f,edge(a)-200+v*(265+67*cos(8*i)),6+6*sin(PI*v)+3*cos(i*8))
  })
 }
 // A second layer crosses the part in a broken widow's peak. Its
 // centre locks sweep in one direction before curling back at the tips.
 for(let i=-8;i<=8;i+=far?2:1){
  const base=i*.051
  surface(head,hair,far?3:7,L(21),(u,v)=>{
   const t=1-v,f=base*(.52+t)+.22*sin(t*3.45)-.041+.23*(u-.5)*(1-v**4)
   const y=lerp(-340,edge(base)+42*cos(i*4)+91,v)
   return crown(f,y,8+8*sin(PI*v)+2*sin(i*43)+3*sin(PI*u))
  })
 }
 bake(head)
}
