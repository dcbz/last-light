import * as T from './three.js'

// Frustum-test individual actors, not the union of a hall full of runners.
// The hit rig keeps ticking behind the camera (traps, rays, shove, water).
// Only visible transforms enter the instance buffers. In stereo the caller
// supplies no single-eye camera, so neither eye can lose a moving target.
export function thrallBatches(scene,capacity,limit,cloth,pose){
 const live=[],fallen=[],slots=[]
 const frustum=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere()
 const eye=new T.Vector3()
 let recording=null,range2=0,writing=true,head=0,dirty=false

 function instances(geometry,material,n,name){
  const m=new T.InstancedMesh(geometry,material,n)
  m.name=name;m.count=0;m.visible=false;m.frustumCulled=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(m)
  return m
 }
 function batch(geometry,material=cloth,multiple=1,range=Infinity){
  const m=instances(geometry,material,capacity*multiple,'Running thralls')
  m.userData.range2=range*range
  m.userData.batch=live.length
  live.push(m)
  return m
 }
 function put(m,node,tint){
  if(recording){
   const i=recording.count++
   const part=recording.parts[i]??={matrix:new T.Matrix4(),color:new T.Color()}
   part.batch=m
   part.matrix.copy(node.matrixWorld)
   part.tint=tint?part.color.copy(tint):null
   return
  }
  if(!writing||range2>m.userData.range2)return
  if(tint)m.setColorAt(m.count,tint)
  m.setMatrixAt(m.count++,node.matrixWorld)
 }
 function upload(meshes){
  for(const m of meshes){
   m.visible=m.count>0
   if(!m.visible)continue
   // Replace any pending range from a skipped render or a paused canvas.
   const a=m.instanceMatrix,c=m.instanceColor
   a.clearUpdateRanges();a.addUpdateRange(0,16*m.count);a.needsUpdate=true
   if(c){c.clearUpdateRanges();c.addUpdateRange(0,3*m.count);c.needsUpdate=true}
  }
 }
 function settle(e){
  if(!fallen.length)for(const b of live){
   const m=instances(b.geometry,b.material,limit*b.instanceMatrix.count/capacity,'Fallen thralls')
   if(b.instanceColor)m.setColorAt(0,new T.Color())
   fallen.push(m)
  }
  // Record the final pose once, independent of the camera and distance.
  // The collision height field retires the same oldest body in rag.rest().
  recording=slots[head]??={parts:[],center:new T.Vector3()}
  recording.count=0
  recording.center.copy(e.rag.joints[0])
  pose(e)
  recording=null
  head=(head+1)%limit
  dirty=true
 }
 function draw(crowd,camera){
  if(camera){
   camera.updateWorldMatrix(true,false)
   eye.setFromMatrixPosition(camera.matrixWorld)
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  }
  for(const m of live)m.count=0
  for(const e of crowd)if(e.live||e.fall>0){
   if(camera){
    if(e.live){
     bounds.center.copy(e.g.position);bounds.center.y+=.78
     bounds.radius=1.65
    }else{
     bounds.center.copy(e.rag.joints[0]);bounds.radius=1.65
    }
    writing=frustum.intersectsSphere(bounds)
    range2=eye.distanceToSquared(bounds.center)
   }else{writing=true;range2=0}
   if(writing||e.live)pose(e)
  }
  upload(live)
  // Settled bodies need no pose evaluation. Compact their buffers only
  // when a body enters/leaves the view or crosses a detail threshold.
  for(const slot of slots){
   bounds.center.copy(slot.center);bounds.radius=1.65
   const d=camera?eye.distanceToSquared(slot.center):0
   const visible=!camera||d<30*30&&frustum.intersectsSphere(bounds)
   if(slot.visible!==visible){slot.visible=visible;dirty=true}
   if(!visible)continue
   for(let i=0;i<slot.count;i++){
    const part=slot.parts[i],show=d<=part.batch.userData.range2
    if(part.show!==show){part.show=show;dirty=true}
   }
  }
  if(!dirty)return
  for(const m of fallen)m.count=0
  for(const slot of slots)if(slot.visible)for(let i=0;i<slot.count;i++){
   const part=slot.parts[i]
   if(!part.show)continue
   const m=fallen[part.batch.userData.batch]
   if(part.tint)m.setColorAt(m.count,part.tint)
   m.setMatrixAt(m.count++,part.matrix)
  }
  upload(fallen)
  dirty=false
 }
 function clear(){
  for(const m of fallen){scene.remove(m);m.dispose()}
  fallen.length=slots.length=head=0
  dirty=false
 }
 return {batch,put,draw,settle,clear}
}
