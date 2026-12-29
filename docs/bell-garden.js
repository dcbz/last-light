import * as T from './three.js'
import {PI,group,mesh,cyl,line,box,oval,compact,glow,lit,soft,hardware,prop} from './scene.js'
import {archivolt} from './masonry.js'
import {bellSites,bellStart,bellBays} from './graveyard.js'

export {bellSites,bellStart}

// The world builds the lights before the mission exists. Share the
// animated joints with its controller without serialising them with Three.
const animations=new WeakMap()
export const bellEvent=scene=>animations.get(scene)??(()=>{})
const {sin,cos}=Math
export const peal=[0,0,2,2,1,1]

export function bellCourt(scene,{solid,light,stone,blocks,slates,dark,brass,flag,walls,wood}){
 const root=group(scene),masonry=group(root)
 root.name='Knell Court'
 const bronze=hardware(0xc0894f),cloth=prop('binding',0x922134,.65,true)
 cloth.side=T.DoubleSide
 const flame=lit(0xff8d34),star=lit(0x87ddff)
 flame.color.multiplyScalar(4.6);star.color.multiplyScalar(2.1)
 function ring(p,m,x,y,z,r,t){
  return mesh(p,new T.TorusGeometry(r,t,5,32),m,x,y,z)
 }
 // The bridge spans a cleft cut into the hill. Ribs and piers descend
 // below the fog line and the coping follows the collision margin.
 solid(masonry,flag,-11,-.24,23,6,.48,4)
 solid(masonry,flag,-24,-.24,24,20,.48,20)
 for(const {x,z,w,d,kind} of walls)if(kind==='parapet'){
  const p=group(masonry,x,0,z),span=2*Math.max(w,d)
  if(d>w)p.rotation.y=PI/2
  solid(p,stone,0,-1.9,0,span,5.8,.56)
  solid(p,blocks,0,1.09,0,span,.18,.68)
  const count=Math.round(span/2.7)
  for(let i=0;i<=count;i++){
   const a=span*(i/count-.5)
   solid(p,slates,a,-1.75,0,.64,5.92,.64)
   solid(p,blocks,a,1.23,0,.69,.15,.69)
   cyl(p,dark,a,1.41,0,.12,.2,.24,6)
   cyl(p,flame,a,1.61,0,.003,.117,.35,6)
  }
 }
 for(const z of [21,25]){
  line(masonry,brass,[-8,.03,z+(z===21?.44:-.44)],[-14,.03,z+(z===21?.44:-.44)],.026)
  light(-10.8,2,z,14,6,0xff8335)
 }
 for(const x of [-8,-14]){
  for(const z of [21,25]){
   solid(masonry,slates,x,2,z,.62,4,.62)
   for(const y of [.32,3.15,3.94])solid(masonry,blocks,x,y,z,.75,.19,.75)
   cyl(masonry,stone,x,4.8,z,.018,.43,1.72,6)
  }
  archivolt(masonry,blocks,x,3.15,21,x,25,2.74,.27)
  ring(masonry,brass,x,4.44,23,.57,.046).rotation.y=PI/2
  box(masonry,star,x,4.47,23,.09,1.12,.09)
  box(masonry,star,x,4.64,23,.09,.09,.79)
 }
 // Old bell ropes mark the three headings on the stone. Six pearls
 // glow in pairs as the hunter repeats the signal from the siege.
 const [x0,z0]=bellStart
 for(const r of [1.79,2.01,2.83])ring(masonry,brass,x0,.015,z0,r,.034).rotation.x=PI/2
 const notes=group(root)
 const shadow=new T.MeshBasicMaterial({map:soft,color:0x070813,transparent:true,depthWrite:false,opacity:.88})
 function contact(p,x,w){
  mesh(p,new T.PlaneGeometry(w,w),shadow,x,.014,0).rotation.x=-PI/2
 }
 for(const [i,[x,z]] of bellSites.entries()){
  const p=group(masonry,x0,0,z0),distance=Math.hypot(x-x0,z-z0)
  p.rotation.y=Math.atan2(x-x0,z-z0)
  for(const s of [-1,1]){
   box(p,brass,s*.16,.012,(distance+1.75)/2,.034,.024,distance-4)
   for(const r of [4.4,distance-2])box(p,bronze,s*.29,.021,r,.12,.03,.51).rotation.y=-s*.6
  }
  light(x+(x0-x)*.24,3.27,z+(z0-z)*.24,38,8,0xffac60)
  light(x-(x0-x)*.18,4.73,z-(z0-z)*.18,55,9,0x699bff,true)
 }
 peal.forEach((i,j)=>{
  const [bx,bz]=bellSites[i],a=Math.atan2(x0-bx,bz-z0)+(j%2?.102:-.102)
  const x=x0-2.44*sin(a),z=z0+2.44*cos(a)
  ring(masonry,bronze,x,.019,z,.161,.036).rotation.x=PI/2
  oval(notes,star,x,.037,z,.15,.044,.15)
 })
 // One draw range illuminates the pairs in strike order.
 compact(notes)
 const marks=notes.children[0].geometry
 light(x0,3.1,z0,23,9,0x66c8ff,true)
 // Split mourning banners. The torn edge and cross-folds break the
 // silhouette against the moon without alpha overdraw.
 function banner(g,x,y,h,phase){
  const geo=new T.PlaneGeometry(.73,h,10,18),a=geo.attributes.position
  for(let i=0;i<a.count;i++){
   const u=a.getX(i),v=.5-a.getY(i)/h
   a.setXYZ(i,u+v*v*(.47+.21*sin(v*7+phase)),a.getY(i)+v**9*(.21+.24*sin(i*12.8+phase)),
    .055*sin(20*u+v*3)+v*.21*sin(7*v+phase))
  }
  geo.computeVertexNormals()
  mesh(g,geo,cloth,x,y-h/2,.32)
 }
 const bells=bellBays.map(({x,z,angle},i)=>{
  const arch=group(masonry,x,0,z),rise=i===1?4.6:2.96
  arch.rotation.y=angle
  contact(arch,0,5.3)
  for(const side of [-1,1]){
   const u=2.08*side,h=5.65+(i===1?.92:0)+side*.21
   contact(arch,u,3.9)
   solid(arch,stone,u,h/2,0,.76,h,.76)
   for(const v of [.26,1.07,4.26,4.75,h]){
    solid(arch,blocks,u,v,0,1.04,.23,1.04)
    solid(arch,slates,u,v+.16,0,.93,.12,.94)
   }
   for(const dx of [-.29,.29])cyl(arch,blocks,u+dx,2.66,.39,.107,.145,3.1,8)
   cyl(arch,stone,u,h+1.42,0,.028,.52,2.81,6)
   box(arch,dark,u+side*.49,h,.25,1.56,.101,.11)
   banner(arch,u+side*.86,h,3.4+i*.45,side+i)
  }
  archivolt(arch,blocks,-2.08,4.61,0,2.08,0,rise,.32)
  archivolt(arch,slates,-1.91,4.61,.2,1.91,.2,rise-.34,.131)
  const radius=i===1?1.19:.8,y=4.84+radius
  ring(arch,brass,0,y,0,radius,.079)
  ring(arch,dark,0,y,0,radius+.13,.065)
  box(arch,dark,0,(4.61+rise+y+radius)/2,0,.086,4.61+rise-y-radius,.096)
  box(arch,bronze,0,4.63,0,.14,.51,.14)
  for(let j=0;j<6;j++){
   const a=j*PI/3
   ring(arch,brass,radius*.63*sin(a),y+radius*.63*cos(a),0,radius*.31,.035)
  }
  mesh(arch,new T.OctahedronGeometry(.27),star,0,y,0)
  solid(arch,wood,0,4.23,0,4.38,.42,.54)
  for(const v of [4,4.45])box(arch,dark,0,v,0,4.37,.09,.62)
  for(const side of [-1,1])line(arch,bronze,[side*.55,4.25,.33],[side*.55,3.91,-.32],.055)
  for(const [y,r,h,m] of [[.11,.99,.22,blocks],[.39,.87,.34,slates],[.67,.93,.22,blocks]]){
   solid(arch,m,0,y,0,r*2,h,r*2)
  }
  for(let j=0;j<=i;j++)box(arch,star,(j-i/2)*.24,.39,.88,.051,.24,.04)
  const pivot=group(root,x,4.2,z),bell=group(pivot)
  pivot.rotation.y=angle
  const profile=[[.018,3.83],[.21,3.83],[.22,3.56],[.39,3.54],[.59,3.43],[.65,3.27],
   [.65,3.03],[.68,2.56],[.74,2.15],[.9,1.86],[1.06,1.73],[1.07,1.61],[.9,1.58],
   [.78,1.76],[.58,2.09],[.5,2.63],[.48,3.2],[.31,3.32],[.018,3.32]]
  mesh(bell,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y-4.2)),40),bronze)
  for(const [r,y] of [[.65,3.27],[.68,2.93],[.72,2.39],[.81,2.06],[1.06,1.7]]){
   ring(bell,brass,0,y-4.2,0,r,.037).rotation.x=PI/2
  }
  for(let j=0;j<16;j++){
   const a=j*PI/8
   mesh(bell,new T.OctahedronGeometry(.117),brass,.692*sin(a),-1.55,.692*cos(a)).scale.y=1.64
  }
  ring(bell,brass,0,-.35,0,.31,.082)
  compact(bell)
  const clapper=group(pivot)
  cyl(clapper,dark,0,-1.8,0,.047,.062,1.93,8)
  oval(clapper,brass,0,-2.79,0,.181,.246,.181)
  // A rune band is readable even against the moon, and remains
  // visible from the rear when a hunter circles behind a bell.
  const rune=ring(bell,star,0,-1.51,0,.776,.045)
  rune.rotation.x=PI/2
  const halo=glow(pivot,0,-1.61,1.09,0x52efff,3.5,3.5,.23)
  return {bell,clapper,halo,rune}
 })
 compact(masonry)
 animations.set(scene,(t,step,progress,litIndex)=>{
  marks.setDrawRange(0,Math.max(0,step-1)*(marks.index.count/peal.length))
  for(let i=0;i<bells.length;i++){
   const {bell,clapper,halo,rune}=bells[i]
   const hit=peal[step-2]===i
   rune.visible=litIndex===i||step===7
   const impulse=hit&&step!==7?.37*(1-progress)**2:0
   const angle=(step===7?.14:.019)*sin(t*1.43+i)+impulse*sin(progress*9.4)
   bell.rotation.x=angle
   clapper.rotation.x=-angle*.61
   halo.visible=rune.visible
   halo.material.opacity=.49+.14*cos(t*6)+impulse
  }
 })
 animations.get(scene)(0,0,1,-1)
 return eye=>{root.visible=eye.x<28&&eye.z> -7}
}
