import * as T from './three.js'

const tau=2*Math.PI
// Build a single indexed mesh for a stand of trees. Each stem runs all the
// way to its tip. Adjacent spans share a ring, even at a tight bend.
export function barkGeometry(random,x=0,z=0){
 const positions=[],uv=[],indices=[],seams=[]
 const tangent=new T.Vector3(),axis=new T.Vector3(),side=new T.Vector3()
 const lastCenter=new T.Vector3(),prev=new T.Vector3()
 const p=new T.Vector3(),q=new T.Vector3(),turn=new T.Quaternion()
 function limb(points,radii,sides,resolution=1){
  const curve=new T.CatmullRomCurve3(points)
  const count=(points.length-1)*resolution,phase=random()*tau
  const repeat=Math.max(1,Math.round(tau*radii[0]/1.23))
  let length=0
  for(let i=0;i<=count;i++){
   // Sample each control point exactly so a fork always starts inside
   // its parent, including on phones with fewer intermediate rings.
   const t=i/count,u=i/resolution,j=Math.min(points.length-2,Math.floor(u))
   const radius=T.MathUtils.lerp(radii[j],radii[j+1],u-j)
   curve.getPoint(t,p)
   curve.getTangent(t,tangent)
   if(i){
    length+=p.distanceTo(lastCenter)
    axis.applyQuaternion(turn.setFromUnitVectors(prev,tangent))
   }else{
    axis.set(1,0,0)
    if(Math.abs(tangent.x)>.9)axis.set(0,0,1)
    axis.addScaledVector(tangent,-axis.dot(tangent)).normalize()
   }
   // Parallel transport keeps the furrows from spinning around elbows.
   side.crossVectors(tangent,axis)
   prev.copy(tangent)
   const start=positions.length/3
   seams.push(start,start+sides)
   for(let k=0;k<=sides;k++){
    const a=tau*k/sides,angle=a+.35*Math.sin(t*4+phase)+.35*t
    const ridge=1+.102*Math.cos(angle*5+phase)+.064*Math.cos(angle*9+2*t)+.061*Math.sin(a*3+t*8)
    q.copy(p).addScaledVector(axis,Math.cos(a)*radius*ridge).addScaledVector(side,Math.sin(a)*radius*ridge)
    positions.push(q.x+x,q.y,q.z+z)
    uv.push(k/sides*repeat+phase,length/1.62+phase)
    if(i&&k){
     const b=start+k,w=sides+1
     indices.push(b-w-1,b-w,b,b-w-1,b,b-1)
    }
   }
   lastCenter.copy(p)
  }
 }
 function build(){
  const tree=new T.BufferGeometry()
  tree.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  tree.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  tree.setIndex(indices);tree.computeVertexNormals()
  // The two UVs at the wrap must have the same lighting.
  const n=tree.attributes.normal
  for(let k=0;k<seams.length;k+=2){
   const i=seams[k],j=seams[k+1]
   p.fromBufferAttribute(n,i).add(q.fromBufferAttribute(n,j)).normalize()
   n.setXYZ(i,p.x,p.y,p.z);n.setXYZ(j,p.x,p.y,p.z)
  }
  return tree
 }
 return {limb,build}
}
