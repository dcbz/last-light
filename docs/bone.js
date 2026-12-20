import * as T from './three.js'
import {near,far} from './bone-mesh.js'
import {tex,std,soft} from './scene.js'
import {handheld} from './touch.js'

// Quantized positions, UVs and smooth normals. Both meshes sit in the
// same local frame, so switching detail preserves placement and jaw height.
function unpack([vertices,triangles]){
 const words=s=>new Int16Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
 const data=words(vertices),points=new Float32Array(data.length)
 for(let i=0;i<data.length;i++)points[i]=data[i]/(i%8<3?262080:32760)
 const g=new T.BufferGeometry(),attrs=new T.InterleavedBuffer(points,8)
 g.setAttribute('position',new T.InterleavedBufferAttribute(attrs,3,0))
 g.setAttribute('uv',new T.InterleavedBufferAttribute(attrs,2,3))
 g.setAttribute('normal',new T.InterleavedBufferAttribute(attrs,3,5))
 g.setIndex(new T.BufferAttribute(new Uint16Array(words(triangles).buffer),1))
 return g
}

export function charnel(scene){
 const detailed=unpack(near),simple=unpack(far)
 const ivory=std(0xede2ce,.015,.84),distant=ivory.clone()
 ivory.map=tex('bone.webp');ivory.normalMap=tex('bone-n.webp',false)
 ivory.normalScale.setScalar(.71);distant.map=tex('bone-far.webp')
 const niches=new Map(),point=new T.Vector3(),contacts=[]
 function skull(x,y,z,yaw,phase){
  const node=new T.Object3D(),size=1.24+.115*Math.cos(phase*1.31)
  node.scale.set(size*(1+.043*Math.sin(phase)),size,size)
  node.rotation.set(-.11+.19*Math.sin(phase),yaw+.52*Math.sin(phase*4.3),.145*Math.cos(phase*2),'YXZ')
  node.updateMatrix()
  const pos=detailed.attributes.position
  let min=Infinity
  for(let i=0;i<pos.count;i++)min=Math.min(min,point.fromBufferAttribute(pos,i).applyMatrix4(node.matrix).y)
  node.position.set(x,y-min-.002,z);node.updateMatrix()
  const shadow=new T.Object3D()
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(x,y+.002,z);shadow.scale.set(.355,.32,1);shadow.updateMatrix()
  contacts.push(shadow.matrix)
  const tint=new T.Color(0xfff7e4).multiplyScalar(.67+.31*Math.cos(phase*5)**2)
  const key=Math.floor(x/4.5)+','+Math.floor(z/4.5)
  if(!niches.has(key))niches.set(key,[])
  niches.get(key).push([node.matrix,tint])
 }
 function finish(){
  const groups=[]
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   color:0x120901,map:soft,opacity:.93,transparent:true,depthWrite:false
  }),contacts.length)
  contacts.forEach((m,i)=>shadows.setMatrixAt(i,m))
  scene.add(shadows)
  contacts.length=0
  for(const items of niches.values()){
   const cluster=new T.InstancedMesh(simple,distant,items.length)
   for(const [i,[matrix,tint]] of items.entries()){
    cluster.setMatrixAt(i,matrix);cluster.setColorAt(i,tint)
   }
   cluster.computeBoundingBox();cluster.computeBoundingSphere()
   cluster.boundingBox.expandByScalar(.035);cluster.boundingSphere.radius+=.035
   cluster.name='Burial shelf'
   cluster.receiveShadow=true;scene.add(cluster);groups.push(cluster)
  }
  niches.clear()
  // Cull entire shelves before submitting triangles. No per-frame uploads.
  return eye=>{
   for(const cluster of groups){
    const distance=cluster.boundingBox.distanceToPoint(eye)
    cluster.visible=distance<(handheld?12:17)
    const close=distance<(handheld?2.6:3.9)+(cluster.geometry===detailed?.42:0)
    cluster.geometry=close?detailed:simple
    cluster.material=close?ivory:distant
   }
  }
 }
 return {skull,finish}
}
