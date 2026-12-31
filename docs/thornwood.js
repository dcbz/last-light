import * as T from './three.js'
import {group,mesh,lit,tex,std,compact,line,glow,pool,V,PI} from './scene.js'
import {dusk} from './atmosphere.js'
import {cover,pines,blinds} from './abbessberg.js'
import {barkGeometry} from './bark.js'

// One cutout texture for the entire stand. Short, overlapping side shoots
// break up the silhouettes while keeping the canopy depth-writing.
function spray(random){
 const n=128,data=new Uint8Array(n*n*4)
 function stroke(x,y,u,v,r){
  const len=Math.ceil(Math.hypot(u-x,v-y))
  for(let i=0;i<=len;i++){
   const a=Math.round(x+(u-x)*i/len),b=Math.round(y+(v-y)*i/len)
   for(let j=b-r;j<=b+r;j++)for(let k=a-r;k<=a+r;k++){
    if(j<0||j>=n||k<0||k>=n)continue
    const p=(k+j*n)*4
    data[p]=data[p+1]=data[p+2]=165+Math.floor(j*.69);data[p+3]=255
   }
  }
 }
 stroke(64,0,64,125,1)
 for(const side of [-1,1])for(let i=0;i<15;i++){
  const y=i*8+random()*4,w=side*(.64+.36*random())*Math.min(54,(126-y)*.77)
  stroke(64,y,64+w,y+Math.abs(w)*.62,1)
  for(let j=0;j<12;j++){
   const t=random(),x=64+w*t,z=y+Math.abs(w)*.62*t
   stroke(x,z,x+w*.15,z+random()*13-4,0)
  }
 }
 const map=new T.DataTexture(data,n,n)
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}

export function pineStand(forest,bark,random){
 const {cos,sin}=Math,tau=2*PI
 const trunks=barkGeometry(random),pos=[],uv=[],tint=[],ix=[]
 function bough(x,y,z,angle,len,rise,width,k){
  const dx=cos(angle),dz=sin(angle),i=pos.length/3
  for(const v of [0,.55,1])for(const side of [-1,1]){
   const w=side*width*(v===.55?.59:.34)
   pos.push(x+dx*v*len-dz*w,y+rise*v+width*(v===.55?.06:-.04)+w*.2,z+dz*v*len+dx*w)
   uv.push((side+1)/2,v)
   const c=k*(.42+.58*v)
   tint.push(.37*c,c,.52*c)
  }
  ix.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4,i+3,i+5,i+4)
 }
 function fir(x,z,r,outer){
  const h=9+random()*7,base=outer?-.4:.61
  const lean=random()-.5,Vat=t=>new V(x+lean*t,base+t*h,z+.22*sin(t*4))
  trunks.limb([Vat(0),Vat(.08),Vat(.35),Vat(.77),Vat(1)],[r*1.38,r,r*.77,r*.42,.03],outer?7:11)
  const low=outer?1.6+random()*2:4+random()*2
  for(let j=0;j<9;j++){
   const t=(low+(h-low)*j/9)/h,p=Vat(t)
   for(let n=0;n<7;n++){
    const angle=n*tau/7+j*2.4+random()*.45,len=(.65+random()*.46)*(.65+4*(1-t))
    bough(p.x,p.y,p.z,angle,len,-len*(.23+random()*.49),len*.96,.23+random()*.31)
   }
  }
  if(outer)return
  for(let j=0;j<7;j++){
   const angle=j*2.4,dx=cos(angle),dz=sin(angle)
   trunks.limb([Vat(0).setY(1.26),new V(x+dx*r,.81,z+dz*r),new V(x+dx*r*3,.63,z+dz*r*3)],[r*.52,r*.39,.035],6)
   const p=Vat((2.6+random()*3)/h)
   trunks.limb([p,p.clone().add(new V(dx*.78,.28,dz*.78)),p.clone().add(new V(dx*1.36,.72,dz*1.36))],[.115,.067,.012],5)
  }
 }
 function finish(){
  mesh(forest,trunks.build(),bark)
  const foliage=new T.BufferGeometry()
  for(const [name,values,n] of [['position',pos,3],['uv',uv,2],['color',tint,3]])
   foliage.setAttribute(name,new T.Float32BufferAttribute(values,n))
  foliage.setIndex(ix);foliage.computeVertexNormals()
  mesh(forest,foliage,new T.MeshStandardMaterial({map:spray(random),vertexColors:true,alphaTest:.32,side:T.DoubleSide}))
 }
 return {bough,fir,finish}
}

export function glyph(rune,g,x,y,z,size,i){
 const strokes=[[[0,-1],[0,1]],[[0,.94],[.47,.36],[0,-.08],[-.47,.36],[0,.94]],
  [[[-.48,-.14],[0,-.58],[.48,-.14]],[[-.58,-.49],[.58,-.49]],[[-.56,-.65],[0,-.21],[.56,-.65]]][i]]
 for(const path of strokes)for(let j=1;j<path.length;j++){
  const point=([u,v])=>[x+u*size,y+v*size,z]
  line(g,rune,point(path[j-1]),point(path[j]),size*.026,undefined,5)
 }
}

export function thornwood(scene,{solid,light,slates,blocks,brass}){
 const forest=group(scene),sky=dusk(tex('vespers.webp'))
 scene.add(sky)
 let seed=71884
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const {cos,sin,hypot}=Math,tau=2*PI
 const soil=new T.PlaneGeometry(24,18,96,72).rotateX(-PI/2),a=soil.attributes
 const colors=[]
 for(let i=0;i<a.position.count;i++){
  const x=a.position.getX(i)-12,z=a.position.getZ(i)-13
  const path=Math.min(Math.abs(z+10-.24*x),Math.abs(x-z*.96-1))
  const shade=Math.min(...pines.map(([u,v])=>hypot(x-u,z-v)))
  const moss=T.MathUtils.smoothstep(path+.6*sin(z*3)+random(),1,3)
  const k=(.77+.17*cos(x*2+sin(z))+.26*random())*Math.min(1,shade*.8)
  colors.push((1.5-moss*.95)*k,(1+moss*.22)*k,.53*k)
  a.uv.setXY(i,(x+z)*.25+.055*sin(z*3),(z-x)*.25+.044*sin(x*3))
 }
 soil.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const bark=std(0xafa598)
 bark.map=tex('yew.webp');bark.normalMap=tex('yew-n.webp',false)
 const earth=bark.clone();earth.vertexColors=true;earth.color.set(0xffffff)
 mesh(forest,soil,earth,-12,.696,-13)
 const {bough,fir,finish}=pineStand(forest,bark,random)
 for(const [x,z,r] of pines)fir(x,z,r,false)
 for(let row=0;row<3;row++){
  const gap=()=>1+row*3+random()*2.2
  for(let x=-28;x<1;x+=2.55){
   fir(x+random(),-24-gap(),.25+random()*.46,true)
   if(x< -10)fir(x+random(),-2+gap(),.28+random()*.43,true)
  }
  for(let z=-24;z<0;z+=2.4)fir(-26-gap(),z+random(),.28+random()*.45,true)
 }
 for(let i=0;i<840;i++){
  const [u,v]=pines[i%pines.length],x=u+random()*4-2,z=v+random()*4-2
  if(x>0||x< -24||z< -22||z> -4||hypot(x+11.5,z+12.7)<2.3)continue
  const size=.13+random()**3*.62,k=.38+random()*.8
  for(let j=0;j<7;j++)bough(x,.685,z,j*2.4,size*(.2+random()),size*(.36+random()*.7),size*.41,k*.7)
 }
 finish()
 const stones=group(forest),rune=lit(0x63ffe5),pulse=[]
 rune.color.multiplyScalar(2.35)
 for(const {kind,x,z,w,d,h} of cover){
  if(kind==='ruin'){
   for(let i=0;i<3;i++)solid(stones,i===2?blocks:slates,x,.68+(i+.5)*1.15/3,z,2*w-.06*(i%2),.38,2*d-.06*(i%2))
  }
  if(kind!=='menhir')continue
  const index=blinds.findIndex(([u])=>u===x)
  solid(stones,slates,x,2.09,z,2*w-.14,2.78,2*d-.24)
  for(const [y,height] of [[.88,.4],[1.22,.17],[3.34,.36]])solid(stones,blocks,x,y,z,2*w,height,2*d)
  for(const sign of [-1,1]){
   const face=group(stones,x+sign*(w-.067),2.2,z);face.rotation.y=sign*PI/2
   glyph(rune,face,0,0,.01,.76,index)
   for(const s of [-1,1])line(face,brass,[s*.78,-.87,0],[s*.78,.92,0],.023)
   pulse.push(glow(forest,x+sign*.56,2.2,z,0x38ffdb,1.84,2.55,.25))
  }
  light(x+.98,2.35,z,8,5,0x3affd6,true)
 }
 const ring=group(stones,-11.5,.71,-12.7)
 ring.rotation.x=-PI/2
 for(const r of [1.65,2.08])mesh(ring,new T.TorusGeometry(r,.017,4,72),rune)
 for(let i=0;i<15;i++){
  const mark=group(ring);mark.rotation.z=tau*i/15
  glyph(rune,mark,0,1.87,0,.16,i%3)
  if(i%5===0)line(mark,rune,[0,1.65,0],[1.65*sin(tau/3),1.65*cos(tau/3),0],.016)
 }
 for(const [x,z,yaw] of [[2.35,-5.86,PI/2],[-5.12,-1.65,0]]){
  const sigil=group(stones,x,2.2,z);sigil.rotation.y=yaw
  glyph(rune,sigil,0,0,.1,.62,0)
  light(x+sin(yaw),2,z+cos(yaw),10,5,0x40ffcd,true)
 }
 compact(stones)
 pool(forest,-11.5,-12.7,6,6,0x21dabb,.32,.703)
 light(-11.5,1.6,-12.7,10,6,0x49ffcc,true)
 light(-7,7,-12,102,15,0xb2d4ff,true)
 light(-19,7,-12,85,14,0x9acaff,true)
 light(-21.7,2.8,-12.8,16,6,0xff9243)
 return (t,eye)=>{
  sky.position.copy(eye);sky.material.uniforms.clock.value=t
  forest.visible=eye.x<23&&eye.z<14
  pulse.forEach((o,i)=>o.material.opacity=.24+.06*sin(t*2+i*.5))
 }
}
