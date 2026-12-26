import * as T from './three.js'
import {V,mesh,rand,PI} from './scene.js'

// Older cached hunters call fly with five arguments and use a straight path.

// One dynamic mesh per flock. The wing fingers fold on the upstroke and
// their trailing membranes lag behind the leading edge.
export function bats(scene,mobile,count=mobile?20:34){
 const straight=new V()
 const vertices=[],indices=[],colors=[],flock=[]
 const paint=[0x0a090f,0x24151e,0x4b2026,0x130e16,0xff4017].map(c=>new T.Color(c))
 function point(x,y,z,c){
  vertices.push({x,y,z});colors.push(...paint[c].toArray())
  return vertices.length-1
 }
 for(let n=0;n<count;n++){
  const start=vertices.length
  const snout=point(0,.045,.135,0),back=point(0,.075,0,1),tail=point(0,-.025,-.19,0)
  for(let s of [-1,1]){
   const root=point(.042*s,0,.045,0),hip=point(.036*s,0,-.08,0)
   indices.push(snout,back,root,root,back,hip,hip,back,tail,hip,snout,tail)
   indices.push(root,snout,point(.061*s,.116,.073,1))
   indices.push(snout,point(.036*s,.051,.111,4),point(.024*s,.026,.129,4))
   let joint=point(.217*s,.054,.137,1),tip=point(.52*s,.012,.013,0)
   indices.push(root,joint,back,joint,tip,point(.26*s,.06,.17,1))
   let prev=tip
   for(const [x,z,shade] of [[.422,-.002,1],[.376,-.046,2],[.343,-.135,0],[.284,-.094,1],[.225,-.104,2],[.17,-.201,0],[.126,-.145,1],[.078,-.138,1],[.036,-.176,0],[0,-.19,0]]){
    let k=point(s*x,-.036,z,shade)
    indices.push(joint,prev,k);prev=k
   }
   indices.push(joint,tail,back)
  }
  flock.push({start,end:vertices.length,phase:rand(0,PI*2),orbit:rand(0,PI*2),rate:rand(24,41),
   speed:rand(2.4,5.4),radius:rand(.55,1.85),rise:rand(-1.28,1.28),size:rand(.42,.85),sign:n%2?1:-1})
 }
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(vertices.length*3),3)
 pos.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',pos)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices)
 const cloud=mesh(scene,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 cloud.frustumCulled=false;cloud.visible=false
 const p=new V(),dir=new V(),v=new V(),right=new V(),up=new V(),vertical=new V(0,1,0)
 return {cloud,fly(t,f,from,to,arc,bend=straight){
  cloud.visible=true
  const stagger=.134*Math.sin(f*PI)
  for(const b of flock){
   const u=Math.min(1,Math.max(0,f+(b.phase/PI-1)*stagger))
   const w=u*u*(3-2*u),spread=Math.sin(PI*u)**.62,a=b.orbit+t*b.speed*b.sign
   const x=Math.cos(a),z=Math.sin(a),r=b.radius*spread
   p.lerpVectors(from,to,w).addScaledVector(bend,4*w*(1-w))
   p.x+=r*x;p.z+=r*z;p.y+=arc*4*w*(1-w)+spread*(b.rise+.33*Math.sin(a*1.65))
   dir.subVectors(to,from).normalize().multiplyScalar(.72)
   dir.x-=z*b.sign;dir.z+=x*b.sign;dir.y+=.37*Math.cos(a*1.65)+.45-w;dir.normalize()
   right.crossVectors(vertical,dir).normalize().applyAxisAngle(dir,.56*b.sign+.29*Math.sin(a))
   up.crossVectors(dir,right)
   const flap=t*b.rate+b.phase,size=b.size*Math.min(1,spread*2.9)
   for(let i=b.start;i<b.end;i++){
    const q=vertices[i],d=Math.abs(q.x),angle=1.03*Math.sin(flap-d*1.11+q.z*2.2)
    v.copy(p).addScaledVector(right,q.x*Math.cos(angle)*size)
     .addScaledVector(up,(q.y+d*Math.sin(angle))*size).addScaledVector(dir,q.z*size)
    pos.setXYZ(i,v.x,v.y,v.z)
   }
  }
  pos.needsUpdate=true
 }}
}
