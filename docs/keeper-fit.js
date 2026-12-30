// The keeper patterns are cut in the same units as the hunter, measured
// down from the crown. Joint landmarks also drive the inverse kinematics.
import * as T from './three.js'
const {abs,exp}=Math,smooth=T.MathUtils.smoothstep
const bulge=(v,r)=>exp(-v*v/(r*r))
export const hipY=708,kneeY=1032,ankleY=1340
export const femur=kneeY-hipY,shinLength=ankleY-kneeY
export const reach=ankleY-hipY

// Grade the entire outfit together, including stitching, buckles, cuffs
// and overlapping cloth. Run once on the pattern, never in the frame loop.
function fitLower(v,part){
 const x=v.x,y=-v.y,z=v.z
 if(part==='belt'){
  v.y-=48
  v.x*=.94+.07*smooth(y,545,656)
  v.z*=.93
 }else if(part==='tails'){
  const hang=smooth(y,623,1200)
  v.y-=48-23*hang
  v.x*=1.01-.135*hang
  v.z=z*(.96-.21*hang)+32*hang
 }else{
  const s=Math.sign(x),ax=abs(x),mid=84*s
  const thigh=bulge(y-769,110),knee=bulge(y-957,70),calf=bulge(y-1108,82)
  const ankle=bulge(y-1304,72),shoe=smooth(y,1240,1395)
  const front=smooth(z,-32,42)
  // Adductors fill the inseam high up. The kneecap breaks the front
  // contour, the calf peaks higher on its outside and narrows at Achilles.
  v.x=mid+(x-mid)*(.94+.08*thigh-.075*knee+.045*calf-.12*ankle-.14*shoe)
    -s*(8*thigh+4*knee+5*calf)+s*2*bulge(y-1071,59)*smooth(ax,85,140)
  v.z=z*(.95+.065*thigh-.09*knee-.12*ankle-.085*shoe)
    +front*(5*thigh+7*knee)-(1-front)*(13*calf+5*thigh)
  // Both panels run to the same centre seam above the fork, then
  // separate gradually as the adductors taper into the thigh.
  const join=(1-smooth(y,676,772))*(1-smooth(ax,12,74))
  v.x-=s*13*join
  v.z+=front*(7*join-3*thigh)
  // Keep the vamp and sole at their authored elevations.
  v.y-=y<664?hipY-664:y<959?hipY-664+(y-664)*(femur/295-1):
   (kneeY-959)*Math.max(0,(1320-y)/(1320-959))
 }
}
function fitUpper(v,part,slender){
 const x=v.x,y=-v.y,z=v.z,lat=abs(x),s=Math.sign(x)
 const shoulder=smooth(lat,70,220)*bulge(y-266,100)
 const front=smooth(z,0,85),back=smooth(-z,0,85)
 if(part==='sleeve'){
  const fore=smooth(y,435,489),wrist=bulge(y-649,39)
  const deltoid=bulge(y-276,84),elbow=bulge(y-452,55)
  const middle=204+Math.min(1,Math.max(0,(y-462)/200))*44
  v.x=s*(middle-14+(lat-middle)*(.94-.11*fore-.077*wrist))-s*7*deltoid
  v.y-=36+37*smooth(y,275,458)+12*smooth(y,470,710)+12*shoulder
  v.z=z*(.89-.09*wrist+.075*smooth(y,644,704))-11*elbow+3*deltoid
  return
 }
 const abdomen=bulge(y-463,81),ribs=bulge(y-351,80),neck=bulge(y-210,58)
 const bust=bulge(lat-72,63)*bulge(y-340,48)
 v.x*=1-(slender?.077:.034)*abdomen-.05*ribs-.13*neck-.067*shoulder
 v.y-=28+20*smooth(y,215,495)+21*shoulder
 const spine=-11*bulge(y-300,81)+5*abdomen
 v.z=z*(.92-.045*abdomen-.08*neck)+spine+front*((slender?26:11)*bust+7*ribs+4*bulge(y-510,50))
    -back*8*bulge(lat-79,52)*ribs
}

// Apply in pattern coordinates before batching. Use the local deformation
// gradient to transport welded normals without splitting them at UV seams.
export function fitPattern(root,part,slender=false,offset=0){
 const lower=['belt','tails','legs'].includes(part)
 const inv=new T.Matrix4(),world=new T.Matrix4(),origin=new T.Matrix4()
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),p=a.clone(),n=a.clone()
 const normal=new T.Matrix3(),basis=new T.Matrix4()
 root.updateWorldMatrix(true,true)
 origin.copy(root.matrixWorld).invert()
 function warp(v){
  v.applyMatrix4(world)
  if(lower)fitLower(v,part)
  else fitUpper(v,part,slender)
  return v.applyMatrix4(inv)
 }
 root.traverse(o=>{
  if(!o.isMesh)return
  world.multiplyMatrices(origin,o.matrixWorld);world.elements[13]-=offset
  inv.copy(world).invert()
  const {position,normal:normals}=o.geometry.attributes
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i)
   a.copy(p);a.x+=.25;b.copy(p);b.y+=.25;c.copy(p);c.z+=.25
   warp(p)
   basis.makeBasis(warp(a).sub(p),warp(b).sub(p),warp(c).sub(p))
   normal.getNormalMatrix(basis)
   n.fromBufferAttribute(normals,i).applyNormalMatrix(normal)
   position.setXYZ(i,p.x,p.y,p.z);normals.setXYZ(i,n.x,n.y,n.z)
  }
 })
}
