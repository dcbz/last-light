// Specialist rigs face +Z. All joint and tailoring coordinates are mm.
import * as T from './three.js'
import {group,prop,lit,V} from './scene.js'
import {finish,patterned,panel,cord,edge,stud,paint,batch} from './character-mesh.js'

export const tau=Math.PI*2,sides=[-1,1],gold=0xedb86a,steel=0x8e9eae,black=0x291b21
export const bell=(x,w)=>Math.exp(-x*x/(w*w))
const {sin,cos,max,min}=Math
export function palette(id){
 const lamp=new T.Vector4(0,0,0,0)
 const iron=finish('metal',.72,lamp),hide=finish('hide',.83,lamp),wool=patterned('vestry','wool',.82,lamp)
 const gilt=patterned('votive','metal',.61,lamp)
 const bone=prop('limestone',0xffffff,.62),fire=lit(0xffffff)
 bone.vertexColors=fire.vertexColors=true
 bone.side=fire.side=T.DoubleSide
 fire.color.multiplyScalar(3.2)
 iron.roughness=1.18
 const saint=id==='saint',witch=id==='witch'
 return {iron,hide,bone,wool,gilt,fire,lamp,
  cloth:saint?bone:wool,skin:saint?bone:hide,trim:saint?bone:iron,
  lining:saint?0x938680:0x341827,robe:saint?0xc6c4be:witch?0x603259:id==='bearer'?0x803228:0x952122,
  heat:witch?0xe965ff:id==='confessor'?0xff921c:0xff2812}
}
export function joint(root,name,x=0,y=0,z=0){
 const g=group(root,x,y,z);g.name=name
 return g
}
export function hoop(g,m,c,x,y,z,r,wire,n=32){
 const o=paint(g,new T.TorusGeometry(r,wire,6,n),m,c)
 o.position.set(x,y,z)
 o.geometry.userData.fine=wire<3
 return o
}
// Swept, variable radius muscle, finger or horn. Sample the same frame at
// each vertex in a ring so tapering points don't pinch towards a seam.
export function sweep(g,m,c,rows,n=14,width=1){
 const path=new T.CatmullRomCurve3(rows.map(([x,y,z])=>new V(x,y,z)),false,'catmullrom')
 const k=rows.length-1
 const frames=path.computeFrenetFrames(40,false),p=new V()
 return panel(g,m,c,n,k*5,(u,v)=>{
  const j=Math.round(40*v),a=tau*u,i=min(k-1,Math.floor(k*v))
  const r=T.MathUtils.lerp(rows[i][3],rows[i+1][3],k*v-i)
  path.getPointAt(v,p).addScaledVector(frames.normals[j],cos(a)*r).addScaledVector(frames.binormals[j],sin(a)*r*width)
  return [p.x,p.y,p.z,.87+.1*sin(a),u*.47,v*.76]
 })
}
// Joint solver with a specified bend plane. Both segments keep their
// rest lengths until the goal is beyond the tip of the chain.
const axis=new V(),direction=new V(),up=new V(0,1,0)
export function link(part,a,b,length){
 direction.subVectors(b,a)
 part.position.copy(a)
 part.scale.y=direction.length()/length
 part.quaternion.setFromUnitVectors(up,direction.normalize())
}
export function hinge(start,end,pole,l1,l2,mid){
 axis.subVectors(end,start)
 const d=max(.01,axis.length()),along=(l1*l1-l2*l2+d*d)/(2*d)
 axis.normalize()
 direction.copy(pole).projectOnPlane(axis).normalize()
 mid.copy(start).addScaledVector(axis,along).addScaledVector(direction,Math.sqrt(max(0,l1*l1-along*along)))
}
export function hand(parent,s,m,levels,stone,grip){
 const palm=joint(parent,'Wrist '+s),digits=joint(palm,'Knuckles '+s,0,-70,0)
 const skin=group(palm)
 const mat=stone?m.bone:m.hide,c=stone?0xc5bdb0:0x62413c
 stud(skin,mat,c,0,-33,0,53,61,34,21)
 for(let i=0;i<4;i++){
  const x=(i-1.5)*24,length=[86,102,97,74][i],spread=x*.23
  const path=grip?[[x,19,0,15],[x,-19,12,14],[x,-28,43,12],[x,-10,67,11],[x,12,58,6]]:
   [[x,16,0,14],[x+spread,-length*.41,8,12],[x+1.6*spread,-length*.78,23+6*i,10],[x+1.8*spread,-length,49+4*i,6]]
  sweep(digits,mat,c,path,10)
  stud(digits,mat,c,x,0,1,14,17,15)
  if(!stone)stud(digits,m.iron,steel,x,0,-13,9,12,4)
 }
 sweep(skin,mat,c,[[-s*29,-24,8,21],[-s*61,-44,29,17],[-s*64,-67,49,14],[-s*41,-84,66,8]])
 if(!stone){
  for(const side of sides)cord(skin,m.iron,gold,[[side*32,-6,-22],[side*27,-41,-31],[side*13,-63,-26]],2)
 }
 batch(skin,levels);batch(digits,levels)
 return {palm,digits}
}
export function chime(g,m,size){
 const {iron,gilt,fire,heat}=m
 const cast=(u,v)=>{
  const a=tau*u,r=12+31*Math.sin(Math.PI*.5*v)**.43+19*v**7+3*bell(v-.95,.034)
  return [r*sin(a),57-104*v,r*cos(a),.86+.14*sin(21*v)]
 }
 panel(g,gilt,gold,32,16,cast)
 for(const v of [.23,.79,.95])edge(g,iron,gold,u=>cast(u,v),3,24)
 hoop(g,iron,gold,0,67,0,12,4)
 stud(g,fire,heat,0,-45,0,18,26,18)
 g.scale.setScalar(size)
}
