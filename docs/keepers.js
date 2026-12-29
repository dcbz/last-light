// The five offices share the order's coat, but each trade wears its own
// ceremonial face. Dimensions here follow the hunter's tailoring pattern.
import * as T from './three.js'
import {group,mesh,box,cyl,oval,line,PI,compact,std,lit,prop} from './scene.js'
import {denLight} from './den-light.js'
import {handheld} from './touch.js'
import {mantle} from './iona-tailoring.js'
import {ionaHead} from './iona.js'
import {uncovered} from './keeper-faces.js'
import {houseUniform} from './hunter-model.js'
import {posts} from './refuge-plan.js'

const uniforms={
 plan:[0x245768,1,.96,0x9ff7fa],
 storage:[0x8c3321,1.04,1.19,0xff8025],
 shop:[0x336244,.94,.91,0x98f9ac],
 training:[0x725282,.99,.95,0xffd68c],
 gate:[0x393d51,1.085,1.16,0xbcd7ff]
}
function ring(g,m,x,y,z,r,t=2){
 return mesh(g,new T.TorusGeometry(r,t,8,40),m,x,y,z)
}
function curve(g,m,pts,r){
 const c=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
 mesh(g,new T.TubeGeometry(c,24,r,7),m)
}
function mask(parent,id,light,{gold,iron,bone,dark}){
 const g=group(parent,0,99,0),smith=id==='storage',gate=id==='gate'
 const face=id==='training'?ionaHead(parent):uncovered(parent,id,gold,iron)
 if(face){
  if(id==='training'){
   for(const r of [137,149])ring(g,gold,0,17,-123,r,3)
   for(let i=-10;i<=10;i++){
    const a=i*.18,x=Math.sin(a),y=Math.cos(a),r=i%2?163:192
    line(g,gold,[135*x,17+135*y,-123],[r*x,17+r*y,-123],5,.2)
   }
  }
  compact(g)
  return face
 }
 // Fitted plates sweep forward at the nose and back under the chin.
 const rows=[[58,48,86],[47,66,103],[28,70,113],[7,72,112],[-15,69,119],[-39,60,109],[-62,46,101],[-77,29,93],[-83,8,82]]
 const vertices=[],uv=[],indices=[]
 for(const [j,[y,w,d]] of rows.entries())for(let i=0;i<=48;i++){
  const a=(i/48-.5)*PI,x=w*Math.sin(a),z=25+(d-25)*Math.cos(a)
  vertices.push(x,y,z+Math.exp(-x*x/102-y*y/1100)*12);uv.push(i/48,1-j/8)
  const k=j*49+i
  if(i<48&&j<8)indices.push(k,k+49,k+1,k+1,k+49,k+50)
 }
 const plate=new T.BufferGeometry()
 plate.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 plate.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 plate.setIndex(indices);plate.computeVertexNormals()
 mesh(g,plate,iron)
 for(const s of [-1,1]){
  curve(g,gold,[[65*s,33,77],[65*s,-4,77],[47*s,-46,87],[22*s,-74,95],[0,-83,85]],2)
  for(let i=0;i<4;i++)oval(g,gold,s*(55-i*5),-14-i*14,87+i*2,3,3,3)
  if(smith){
   const lens=group(g,s*30,6,114)
   lens.rotation.y=.31*s
   const r=s===1?15:24
   cyl(lens,iron,0,0,1,r+3,r+4,30,32).rotation.x=PI/2
   oval(lens,dark,0,0,15,r,r,7)
   for(const z of [1,11,16])ring(lens,gold,0,0,z,r+1,2.2)
   ring(lens,light,0,0,20,r*.54,.97)
   oval(lens,bone,-5,7,22,3,2,1)
  }else{
   const eye=group(g,29*s,4,110)
   eye.rotation.set(0,.41*s,.17*s)
   oval(eye,dark,0,0,0,26,8,6)
   oval(eye,light,0,1,6,16,2,1)
   box(eye,gold,0,10,4,51,3,5)
  }
 }
 for(let i=-3;i<=3;i++){
  const x=i*12
  line(g,dark,[x,-25,122-i*i*1.8],[x*.72,-59,104-i*i*1.6],4,2.8)
 }
 if(gate){
  for(let i=-2;i<=2;i++){
   const x=i*35,h=i===0?140:i%2?105:85
   line(g,gold,[x,34,129-i*i*8],[x*1.4,h,105-i*i*9],12,1,5)
  }
  curve(g,gold,[[-84,46,60],[-58,39,108],[0,28,133],[58,39,108],[84,46,60]],5)
  box(g,gold,0,-3,131,7,68,7)
 }else{
  for(const s of [-1,1]){
   const vent=group(g,s*50,-44,92)
   vent.rotation.y=s*.72
   cyl(vent,iron,0,0,5,21,22,28,20).rotation.x=PI/2
   for(const r of [7,13,19])ring(vent,gold,0,0,20,r)
  }
 }
 compact(g)
}
function insignia(chest,id,light,{gold,iron,bone}){
 const g=group(chest,-83,249,137)
 if(id==='gate'){
  ring(g,gold,0,0,0,30,4)
  for(let i=-1;i<=1;i++){
   const key=group(g,i*18,-31,5+i*5);key.rotation.z=i*.23
   ring(key,gold,0,0,0,12,3)
   line(key,gold,[0,-12,0],[0,-89+i*14,0],4)
   box(key,gold,9,-76+i*14,0,18,15,7)
  }
 }else if(id==='shop'){
  for(let i=-1;i<=1;i++){
   const jar=group(g,i*27,-24-i*14,0)
   cyl(jar,light,0,0,0,10,9,42)
   for(const h of [-22,-4,22])cyl(jar,gold,0,h,0,12,12,7)
   cyl(jar,iron,0,27,0,7,7,9)
  }
 }else if(id==='storage'){
  for(let i=0;i<5;i++){
   const shell=group(g,i*18,-i*12,0)
   cyl(shell,gold,0,0,0,8,8,42)
   cyl(shell,iron,0,26,0,2,8,13)
   cyl(shell,gold,0,-23,0,9,9,4)
  }
 }else{
  ring(g,gold,0,0,0,33,4)
  oval(g,iron,0,0,0,33,33,6)
  if(id==='plan'){
   for(const s of [-1,1])line(g,s===1?light:bone,[0,0,8],[s*11,s*27,8],7,.5)
  }else{
   box(g,bone,0,-4,9,8,50,4);box(g,bone,0,6,9,34,7,4)
  }
 }
 compact(g)
}
export function keepers(scene){
 const uniform=houseUniform()
 const metals={gold:prop('patina',0xffca79,.45,true),iron:prop('patina',0x64666b,.62,true),
  bone:std(0xdac9aa,.15,.42),dark:std(0x100d0b,.2,.37)}
 metals.gold.roughness=.65;metals.gold.metalness=.62
 const cast=Object.entries(posts).map(([id,{x,z,yaw}],index)=>{
  const [color,height,width,hue]=uniforms[id],light=lit(hue)
  light.color.multiplyScalar(1.6)
  const root=group(scene,x,0,z)
  root.name='Keeper · '+id
  root.rotation.y=yaw;root.scale.set(width,height,1)
  const {hood,chest,elbow,detail}=uniform(root,color,id!=='storage'&&id!=='gate',id==='training')
  const face=mask(hood,id,light,metals)
  const cover=id==='training'?mantle(chest):null
  if(!cover)insignia(chest,id,light,metals)
  detail(false);cover?.(false);face?.(false,0,0)
  if(!handheld)denLight(root)
  return {id,x,z,yaw,face,root,hood,chest,elbow,cover,detail,index,near:false,eye:height*1.67}
 })
 // Each keeper has a characteristic resting stance and a different
 // emphasis beat. Blend out a gesture before the next line starts.
 const poses={plan:[.94,.82,.82],storage:[1.22,.92,.46],shop:[.82,.63,.94],
  training:[1.34,.92,.55],gate:[.5,.55,.7]}
 function animate(t,viewer,speaker,reply,duration=3.6){
  for(const o of cast){
   const {yaw,hood,chest,elbow,index:i}=o
   const dx=viewer.x-o.x,dz=viewer.z-o.z,d=Math.hypot(dx,dz),talk=speaker===o.id
   const near=talk||(!speaker&&d<(o.near?2.1:1.85))
   if(near!==o.near){o.near=near;o.detail(near);o.cover?.(near)}
   const a=t*(1.6+i*.12)+i*7,turn=Math.atan2(dx,dz)-yaw
   if(o.face){
    const blink=Math.max(0,1-Math.abs((t+i*.7)%(3.1+i*.22)-1.5)*11)
    const speech=talk&&reply<duration?.24*Math.sin(reply*12+i)**2*Math.abs(Math.cos(reply*3.6))*
     Math.min(1,reply*6,(duration-reply)*5):0
    o.face(near,blink,speech,t,T.MathUtils.clamp(Math.sin(turn-hood.rotation.y)*.21,-.13,.13))
   }
   const listen=d<3.6&&Math.cos(turn)>-.15
   const tilt=talk?(o.id==='shop'?.22:o.id==='training'?-.26:-.13):listen?T.MathUtils.clamp(Math.sin(turn)*.8,-.65,.65):.14*Math.sin(a*.32)
   hood.rotation.y+=(tilt-hood.rotation.y)*(talk?.39:.12)
   hood.rotation.x=.018*Math.cos(a*.75)+(talk?-.028+.062*Math.sin(6*reply)*Math.exp(-reply*1.8):listen?(o.eye-1.65)/d:.1)
   if(o.id==='training'){
    // Settle into eye contact. Keep the chin down, clear of the collar.
    hood.rotation.x+=.029
    chest.position.y=-540+3*Math.sin(a*.79)
   }
   chest.rotation.x=.01*Math.sin(a)+.015
   chest.rotation.y=.032*Math.sin(.39*a)+.04*Math.cos(i*4)
   const [rest,inward,lift]=poses[o.id]
   const beat=talk?Math.sin(Math.min(PI,reply*(2.3+.26*i)))**2:0
   hood.rotation.z=.019*Math.sin(a*.8)+beat*(i%2?.048:-.037)
   elbow.rotation.set(-rest+.033*Math.sin(a)-beat*lift,inward-.17*beat,.045,'YXZ')
  }
 }
 return {cast,animate}
}
