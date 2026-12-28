import * as T from './three.js'
import {mesh} from './scene.js'

const {sin,cos,exp,abs,min,max,sqrt,PI}=Math,TAU=2*PI
const clamp=x=>max(0,min(1,x)),mix=(x,y,t)=>x+(y-x)*t
const bump=(x,c,w)=>exp(-(((x-c)/w)**2))
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)}

// Transverse sections through chin, mandibular angle, cheekbones and vault.
// Width, front and back depth are interpolated independently at each height.
const sections=[
 [-.447,0,.218,.218],[-.433,.082,.288,.131],[-.401,.137,.338,.052],
 [-.355,.19,.348,-.053],[-.325,.212,.342,-.09],[-.277,.245,.357,-.136],
 [-.23,.266,.362,-.2],[-.166,.278,.351,-.249],[-.106,.297,.348,-.292],
 [-.064,.321,.354,-.329],[0,.327,.35,-.363],[.062,.326,.364,-.381],
 [.15,.337,.366,-.394],[.24,.332,.36,-.386],[.342,.299,.314,-.337],
 [.422,.234,.239,-.281],[.49,.127,.136,-.138],[.521,0,0,0]]
function section(y){
 let i=1
 while(i<sections.length-1&&y>sections[i][0])i++
 const a=sections[max(i-2,0)],b=sections[i-1],c=sections[i],d=sections[min(i+1,sections.length-1)]
 const h=c[0]-b[0],t=clamp((y-b[0])/h)
 const val=k=>mix(b[k],c[k],ease(t))+h*t*(1-t)*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0]))
 return [val(1),val(2),val(3)]
}
function skinPoint(angle,y){
 const [radius,front,back]=section(y),x=sin(angle)*radius,q=abs(x),c=cos(angle)
 const z=(front+back+(front-back)*c)/2
 if(c<0)return [x,y,z]
 // Flatten the front plane relative to the temples. Hollow out the orbits
 // and the cheeks but leave the zygomatic arch proud of the sockets.
 const plane=.043*bump(q,.224,.105)*bump(y,-.008,.205)
 const socket=-.048*bump(q,.135,.088)*bump(y,.003,.044)
 const trough=-.007*bump(q,.125,.083)*bump(y,-.042-.028*bump(q,.16,.059),.012)
 const cheek=.023*bump(q,.219,.068)*bump(y,-.069,.047)-.021*bump(q,.202,.053)*bump(y,-.165,.058)
 const brow=.029*bump(q,.137,.119)*bump(y,.056+.032*bump(q,.157,.082),.028)
 const frown=-.007*bump(q,.026+.17*(y-.09),.006)*bump(y,.108,.032)
 // Dorsum, nasal tip, columella and paired alae all share the skin mesh.
 const nose=.083*bump(q,0,.036+.01*bump(y,-.093,.047))*bump(y,-.062,.107)
 const tip=.052*bump(q,0,.04)*bump(y,-.118,.025)
 const ala=.044*bump(q,.053,.023)*bump(y,-.128,.019)
 const septum=.027*bump(q,0,.014)*bump(y,-.142,.018)
 const nostril=-.028*bump(q,.039,.014)*bump(y,-.141,.008)
 const groove=-.011*bump(q,.073,.012)*bump(y,-.119,.02)
 const fold=-.013*bump(q,.085-.64*(y+.133),.012)*bump(y,-.179,.049)
 const muzzle=.018*bump(q,.039,.078)*bump(y,-.214,.071)
 const philtrum=.009*bump(q,.021,.011)*bump(y,-.172,.023)
 const underLip=-.012*bump(q,0,.093)*bump(y,-.322,.015)
 return [x,y,z+ease(c*2.7)*(plane+socket+trough+cheek+brow+frown+nose+tip+ala+septum+nostril+groove+fold+muzzle+philtrum+underLip)]
}
function jaw([x,y,z],weight){
 const a=.321*weight,d=y+.134,f=z+.039
 return [x,d*cos(a)-f*sin(a)-.134,d*sin(a)+f*cos(a)-.039]
}

// Build one indexed surface per material per detail level. All patches share
// a jaw morph and matching normal deltas, including the insides of the lips.
function sculpt(g,m,low){
 const batches=new Map(),animated=[]
 function patch(mat,n,h,point,reverse=false){
  let b=batches.get(mat)
  if(!b)batches.set(mat,b={p:[],open:[],uv:[],ix:[],mobile:false,colors:[]})
  for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/h,k=b.p.length/3
   const [p,w=0,s=u,t=v,shade]=point(u,v)
   if(shade)b.colors.push(shade,shade*.947,shade*.83)
   b.p.push(...p);b.uv.push(s,t);b.open.push(...(w?jaw(p,w):p))
   if(w)b.mobile=true
   if(i*j){
    const a=k-n-2,b0=k-n-1,c=k-1
    if(reverse)b.ix.push(a,k,b0,a,c,k)
    else b.ix.push(a,b0,k,a,k,c)
   }
  }
 }
 const edge=(a,top)=>{
  const u=min(abs(a)/.589,1),f=(1-u*u)**.71
  return -.238+(top?.028:-.05)*f+.004*sin(8*u)*f
 }
 const weightAt=(a,y,top)=>{
  const hinge=.27+.73*ease((2.437-abs(a))/1.21)
  const blend=ease((.589-abs(a))/.178)
  const mouth=mix(ease((-.155-y)/.165),top?0:1,blend)
  return mix(mouth*hinge,1,ease((-.321-y)/.092))
 }
 const skinUV=(a,y,w=0)=>[skinPoint(a,y),w,.5+a/TAU,y+.447]
 // Parameterize the upper and lower face independently around the aperture.
 // Positions and morph weights coincide exactly outside the oral commissures.
 for(const top of [false,true]){
  patch(m.faceSkin,low?84:216,low?24:73,(u,v)=>{
   const t=2*u-1,a=t*(.982+(PI-.982)*t**6),f=edge(a,top)
   const y=top?mix(f,.521,.55*v+.45*v**3):mix(-.447,f,v)
   return skinUV(a,y,weightAt(a,y,top))
  })
 }
 const fine=low?14:38
 for(const s of [-1,1]){
  // Nostril interiors sit inside the sculpted nasal rim.
  patch(m.shadow,low?9:21,4,(u,v)=>{
   const t=2*u-1,x=.04+.018*t,y=-.141+.005*t+.005*(v*2-1)*sqrt(1-t*t)
   const p=skinPoint(s*Math.asin(x/section(y)[0]),y)
   p[2]+=.002
   return [p]
  },s<0)

  // The visible cornea is a spherical cap. Skin rolls over both margins,
  // continuing into a narrow crease and individual curved lash filaments.
  function lid(u,top){
   const t=u*2-1,x=.135+.071*t
   const y=.001+.012*t+(top?.0155:-.0165)*sin(PI*u)**.81*(1-.18*t)
   const z=.265+sqrt(.092**2-(x-.135)**2-y*y)-.286*(x-.135)
   return [s*x,y,z]
  }
  patch(m.eye,fine,low?6:16,(u,v)=>{
   const [x,lo]=lid(u,false),hi=lid(u,true)[1],y=mix(lo,hi,v),dx=abs(x)-.135
   const z=.265+sqrt(.092**2-dx*dx-y*y)-.286*dx
   return [[x,y,z],0,.5+s*dx/.16,.5+y/.16]
  },s<0)
  for(const top of [false,true]){
   const direction=top?1:-1
   patch(m.faceSkin,fine,low?5:15,(u,v)=>{
    const [x,y,z]=lid(u,top)
    const stretch=sin(PI*u)**.45,ay=y+direction*v*(top?.046:.024)*stretch
    const a=Math.asin(x/section(ay)[0]),p=skinPoint(a,ay)
    const roll=.004*bump(v,.19,.16)-.003*bump(v,.71,.115)
    p[2]=mix(z+.002,p[2]-.001,ease(v))+roll*stretch
    return [p,0,.5+a/TAU,ay+.447]
   },s*direction<0)
   patch(top?m.shadow:m.lip,fine,3,(u,v)=>{
    const p=lid(u,top)
    p[1]+=direction*(v-.32)*(top?.006:.003)*sin(PI*u)
    p[2]+=.003+.002*sin(PI*v)
    return [p]
   },s*direction<0)
  }
  for(let j=0;j<(low?9:23);j++){
   const t=.133+.84*j/(low?9:23)
   patch(m.shadow,1,4,(u,v)=>{
    const p=lid(t+.017*(u-.5)*(1-v),true)
    p[0]+=s*v*(.006+.009*t)
    p[1]+=.011*v*v*(.77+.26*sin(23*j));p[2]+=.004+.012*v
    return [p]
   },s<0)
  }
  const brow=(t,r)=>{
   const x=.048+.196*t,y=.046+.039*sin(t*PI*.712)-.014*t**4+r*(1-t**3)
   const p=skinPoint(s*Math.asin(x/section(y)[0]),y)
   p[2]+=.0017
   return p
  }
  patch(m.shadow,32,4,(u,v)=>[brow(u,(v-.5)*.013*ease(u*9))],s<0)
  if(!low)for(let j=0;j<72;j++){
   const t=j/80
   patch(m.shadow,4,1,(u,v)=>{
    const p=brow(t+.103*u,(v-.5)*.0011+.0033*sin(j*19)+.013*u-.007)
    p[2]+=.0004
    return [p]
   },s<0)
  }
 }

 // Skin, inner cheeks, gums and oral cavity share the same margin.
 // The roots sit under the upper and lower arches at every jaw angle.
 function margin(u,top,v=0){
  const a=(u*2-1)*.589,y=edge(a,top),t=abs(2*u-1),p=skinPoint(a,y)
  const f=(1-t*t)**.72,dir=top?1:-1
  p[2]+=.002+f*((top?.023:.029)-v*.098)
  p[1]+=dir*f*(-.005+.014*v-.011*sin(v*PI))
  return [p,weightAt(a,y,top),f,a]
 }
 for(const top of [false,true]){
  const dir=top?1:-1
  patch(m.lip,fine*2,low?6:17,(u,v)=>{
   const [p,w,f,a]=margin(u,top),t=abs(u*2-1)
   const y=p[1]+dir*v*f*(top?.024+.012*bump(t,.21,.15):.033)
   const q=skinPoint(a,y)
   q[2]=mix(p[2],q[2]+.001,v)+f*.012*sin(PI*v)
   return [q,mix(w,weightAt(a,y,top),v)]
  },!top)
  patch(m.gum,fine*2,8,(u,v)=>margin(u,top,v).slice(0,2),top)
 }
 patch(m.shadow,fine*2,9,(u,v)=>{
  const [lower,w]=margin(u,false,1),[upper,h]=margin(u,true,1)
  return [lower.map((q,j)=>mix(q,upper[j],v)),mix(w,h,v)]
 })
 for(let s of [-1,1])for(let top of [false,true])for(let j=0;j<3;j++){
  const fang=top&&j===2,x=[.018,.052,.084][j],r=[.018,.016,.015][j]
  const len=fang?.113:(top?.041:.034)-.006*(j%2)
  // Rounded enamel edges, tapered incisors and recurved upper canines.
  patch(m.ivory,low?8:18,low?7:17,(u,v)=>{
   const t=top?1-v:v,a=TAU*u
   const width=fang?(1-t)**.8:(.77+.24*sin(t*2.45))*(1-t**11)**.27
   const y=(top?-.206:-.29)+(top?-1:1)*len*t
   const z=(top?.358:.332)-3.71*x*x+(fang?.074*sin(2.02*t):.003*t)
   return [[s*(x+(fang?.013*sin(4*t):0))+sin(a)*r*width,y,z+cos(a)*r*.71*width],top?0:1,u,v,(fang?.91:.691-.196*j)*(.54+.46*ease(t*2.1))]
  })
 }
 for(const [mat,b] of batches){
  const geo=new T.BufferGeometry()
  geo.setIndex(b.ix);geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals()
  if(b.colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(b.colors,3))
  if(b.mobile){
   const opened=new T.BufferGeometry()
   opened.setIndex(geo.index);opened.setAttribute('position',new T.Float32BufferAttribute(b.open,3));opened.computeVertexNormals()
   geo.morphAttributes.position=[opened.attributes.position]
   geo.morphAttributes.normal=[opened.attributes.normal]
  }
  const part=mesh(g,geo,mat)
  part.castShadow=part.receiveShadow=true
  if(b.mobile)animated.push(part)
 }
 return animated
}

// Procedural radial iris fibres, dark limbal rings, pupils and pinpoint
// glints. The sclera and iris share a corneal specular response.
function cornea(){
 const n=128,pixels=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const x=(i%n+.5)/n-.5,y=(Math.floor(i/n)+.5)/n-.5
  const r=Math.hypot(x,y),a=Math.atan2(y,x)
  const grain=sin(59*a+17*r)*.113+cos(41*a-12*r)*.144+sin(97*a)*.071
  const limbus=ease((.143-r)/.031),iris=limbus*ease((r-.043)/.012)
  const glint=bump(x,-.037,.016)*bump(y,.043,.016)
  const sclera=ease((r-.132)/.035)*(.76-.79*r)
  const gold=iris*(.84+grain+1.85*y)
  const base=10+sclera*202
  pixels.set([min(255,base+245*gold+glint*320),min(255,base*.81+129*gold+glint*320),min(255,base*.75+27*gold+glint*320),255],i*4)
 }
 const map=new T.DataTexture(pixels,n,n)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true
 return new T.MeshStandardMaterial({map,roughness:.17,emissive:0xffd6b0,emissiveMap:map,emissiveIntensity:.69})
}
export function denFace(head,faceSkin,ivory,low){
 const shadow=new T.MeshStandardMaterial({color:0x170c13,roughness:.84,side:T.DoubleSide})
 const lip=new T.MeshStandardMaterial({color:0x771328,emissive:0x2d070d,roughness:.37,side:T.DoubleSide})
 const gum=new T.MeshStandardMaterial({color:0x470c18,emissive:0x16010c,roughness:.52,side:T.DoubleSide})
 const enamel=ivory.clone()
 enamel.vertexColors=true;enamel.emissive.setHex(0x442d25);enamel.roughness=.42
 const materials={faceSkin,ivory:enamel,shadow,lip,gum,eye:cornea()}
 const lod=new T.LOD()
 head.add(lod)
 const parts=[]
 for(const coarse of low?[true]:[false,true]){
  const detail=new T.Group()
  lod.addLevel(detail,coarse&&!low?15:0,.12)
  parts.push(...sculpt(detail,materials,coarse))
 }
 return angle=>{
  for(const part of parts)part.morphTargetInfluences[0]=clamp(angle/.561)
 }
}
