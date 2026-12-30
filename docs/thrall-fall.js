import {floorY} from './layout.js'
import * as T from './three.js'

const V=T.Vector3,step=1/60
const supportHeight=.18
const v=new V(),axis=new V(),up=new V(),right=new V(),front=new V(),scale=new V()
const center=new V(),shoulders=new V(),frame=new T.Matrix4(),rotation=new T.Quaternion()
const radius=[.113,.113,.126,.126,.143,.061,.061,.047,.047,.079,.079,.082,.082,.059]
// Left/right hip, shoulder, head, elbows, hands, knees and feet.
// Diagonals keep the chest rigid. Range constraints let elbows and knees
// fold without telescoping the bones or letting the head roll free.
const links=[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2],[2,4],[3,4],
 [0,4,.645,.77],[1,4,.645,.77],[2,5],[3,6],[5,7],[6,8],[0,9],[1,10],[9,11],[10,12],
 [0,11,.35,.836],[1,12,.35,.836],[2,7,.225,.65],[3,8,.225,.65],
 [9,10,.139,.77],[11,12,.114,1.13],[5,3,.32,.69],[6,2,.32,.69]]
const bones=[[2,5],[5,7],[0,9],[9,11],[3,6],[6,8],[1,10],[10,12]]
const supports=bones.concat([[0,2],[1,3],[2,3]])
const mass=[1,1,.8,.8,1.4,2,2,3,3,1.65,1.65,2.2,2.2]

// A bounded, fixed-step solver. Each pool slot owns its joints and
// constraints for the whole mission, even when a mine hits a full pack.
export function fallRig(pile){
 const p=radius.map(()=>new V()),last=radius.map(()=>new V())
 const bind=bones.map(()=>({dir:new V(),q:new T.Quaternion()}))
 const constraints=links.map(([a,b])=>({a,b,share:mass[a]/(mass[a]+mass[b])}))
 // Damage uses the same solver and lifetime as the parent corpse. A
 // severed forearm or shin takes a copy of the elbow or knee with it.
 const loose={a:13,b:0,share:.48}
 const active=[]
 let count=13,cut=0
 const barriers=[],initialHead=new T.Quaternion(),initialBody=new T.Quaternion()
 let elapsed=0,accumulator=0,size,landed
 function start(body,head,limbs,e,dir,point,how,force,obstacles){
  size=e.size;elapsed=accumulator=0;landed=false
  p[4].setFromMatrixPosition(head.matrixWorld)
  head.getWorldQuaternion(initialHead);body.getWorldQuaternion(initialBody)
  for(let i=0;i<2;i++){
   const {arm,wrist,hip,knee,boot}=limbs[i]
   p[i].setFromMatrixPosition(hip.matrixWorld)
   p[i+2].setFromMatrixPosition(arm.matrixWorld)
   p[i+5].setFromMatrixPosition(wrist.matrixWorld)
   p[i+7].set(0,-.38,.024).applyMatrix4(wrist.matrixWorld)
   p[i+9].setFromMatrixPosition(knee.matrixWorld)
   p[i+11].set(0,-.061,.074).applyMatrix4(boot.matrixWorld)
   for(let j=0;j<4;j++){
    const k=i*4+j,[a,b]=bones[k],node=j===0?arm:j===1?wrist:j===2?hip:knee
    bind[k].dir.subVectors(p[b],p[a]).normalize()
    node.getWorldQuaternion(bind[k].q)
   }
  }
  cut=e.cut||0
  count=13
  active.length=0
  if(cut>4){
   count++
   p[13].copy(p[cut-2])
   loose.b=cut
   loose.min=loose.max=p[13].distanceTo(p[cut])
   active.push(loose)
  }
  for(let i=0;i<links.length;i++){
   const [a,b,lo,hi]=links[i],link=constraints[i]
   if(cut&&(a===cut||b===cut))continue
   active.push(link)
   link.min=lo?lo*size:p[a].distanceTo(p[b])
   link.max=hi?hi*size:link.min
  }
  barriers.length=0
  for(const c of obstacles)if(Math.abs(c.x-p[4].x)<c.w+3.6&&Math.abs(c.z-p[4].z)<c.d+3.6)barriers.push(c)
  const seared=how==='holy'||how==='sun'
  const fx=Math.sin(e.angle),fz=Math.cos(e.angle),carry=seared?0:e.pace*e.speed*.56
  const lateral=.36*Math.sin(e.phase*2+e.id)+e.side*.24
  for(let i=0;i<count;i++){
   const joint=p[i],upper=i>=2&&i<=8,side=i%2?1:-1
   const strength=force*(.14+1.52*Math.exp(-joint.distanceToSquared(point)*7.8))
   const push=(upper?carry:carry*.48)+(i===9||i===10?1.41:i>=11?-.57:0)
   const spread=upper?lateral+(i>=5?side*.82:0):side*.28
   const lift=seared?2.28:.12
   v.set(fx*push+fz*spread,upper?lift:-.94,fz*push-fx*spread).addScaledVector(dir,strength)
   if(i>=11)v.multiplyScalar(.39)
   if(seared){
    v.set(dir.x*2.72+fz*spread*.5,lift+(upper?.6:-.6),dir.z*2.72-fx*spread*.5)
    if(i>=5&&i<=8)v.y+=2.4
   }else if(cut&&(i===cut||i===13)){
    v.copy(dir).multiplyScalar(Math.min(4,force)*.92)
    v.y+=i===13?1.05:2.68
    v.x+=fz*side*1.14;v.z-=fx*side*1.14
   }
   joint.y=Math.max(joint.y,floorY(joint.x,joint.z)+radius[i]*size)
   last[i].copy(joint).addScaledVector(v,-step)
  }
 }
 function simulate(){
  let impact=false
  for(let i=0;i<count;i++){
   const pt=p[i]
   v.subVectors(pt,last[i]).multiplyScalar(.989)
   last[i].copy(pt);pt.add(v);pt.y-=14*step*step
  }
  // A lower-body hit can leave the hips planted and the torso balanced
  // vertically. Keep the lean going until gravity can finish the fall.
  if(elapsed>.52&&p[4].y-p[0].y>.39*size&&p[0].y-floorY(p[0].x,p[0].z)<.2*size){
   v.subVectors(p[4],p[0]).setY(0).normalize()
   for(let i=2;i<=4;i++)p[i].addScaledVector(v,5*step*step)
  }
  for(let pass=0;pass<5;pass++){
   for(const c of active){
    const a=p[c.a],b=p[c.b]
    v.subVectors(b,a)
    const length=v.length()
    if(length<1e-6||length>=c.min&&length<=c.max)continue
    v.multiplyScalar(1-(length<c.min?c.min:c.max)/length)
    a.addScaledVector(v,c.share);b.addScaledVector(v,c.share-1)
   }
   for(let i=0;i<count;i++){
    const pt=p[i],prev=last[i],r=radius[i]*size
    const ground=floorY(pt.x,pt.z)
    let floor=r+ground
    if(pile.size&&pass===4)floor=Math.max(floor,pile.top(pt.x,pt.z,ground)+r)
    if(pass===4)for(const c of barriers){
     if(pt.y>c.h+r)continue
     const dx=pt.x-c.x,dz=pt.z-c.z,x=c.w+r-Math.abs(dx),z=c.d+r-Math.abs(dz)
     if(x<=0||z<=0)continue
     if(prev.y>=c.h+r-.012){floor=Math.max(floor,c.h+r);continue}
     if(x<z){pt.x+=dx<0?-x:x;prev.x=pt.x}
     else{pt.z+=dz<0?-z:z;prev.z=pt.z}
    }
    if(pt.y>=floor)continue
    if(!landed&&i<=4&&prev.y-floor>.027){impact=landed=true}
    pt.y=floor
    prev.x+=(pt.x-prev.x)*.24;prev.z+=(pt.z-prev.z)*.24
    prev.y=floor-Math.max(0,prev.y-floor)*.13
   }
  }
  return impact
 }
 function advance(dt){
  let contact=false
  accumulator+=dt
  while(accumulator>=step&&elapsed<1.3){
   if(simulate())contact=true
   elapsed+=step;accumulator-=step
  }
  return contact
 }
 function segment(node,k){
  const [a,b]=bones[k],base=bind[k]
  const pivot=b===cut?p[13]:p[a]
  axis.subVectors(p[b],pivot).normalize()
  rotation.setFromUnitVectors(base.dir,axis).multiply(base.q)
  node.matrixWorld.compose(pivot,rotation,scale)
 }
 function apply(body,head,limbs){
  scale.setScalar(size)
  center.addVectors(p[0],p[1]).multiplyScalar(.5)
  shoulders.addVectors(p[2],p[3]).multiplyScalar(.5)
  up.subVectors(shoulders,center).normalize()
  right.subVectors(p[3],p[2]).normalize()
  front.crossVectors(right,up).normalize();right.crossVectors(up,front)
  const blend=Math.max(0,1-elapsed/.15)
  rotation.setFromRotationMatrix(frame.makeBasis(right,up,front)).slerp(initialBody,blend)
  body.matrixWorld.compose(center,rotation,scale)
  // Let the mask lag behind the shoulders, keeping its collar attached.
  up.subVectors(p[4],shoulders).normalize()
  front.crossVectors(right,up).normalize();right.crossVectors(up,front)
  frame.makeBasis(right,up,front)
  rotation.setFromRotationMatrix(frame).slerp(initialHead,blend)
  if(cut===4){
   const t=Math.min(elapsed,.61)
   rotation.setFromAxisAngle(axis.set(.84,.19,.5).normalize(),t*10.7).multiply(initialHead)
  }
  head.matrixWorld.compose(p[4],rotation,scale)
  for(let i=0;i<2;i++){
   const l=limbs[i],k=i*4
   segment(l.arm,k);segment(l.wrist,k+1);segment(l.hip,k+2);segment(l.knee,k+3)
  }
 }
 function rest(){
  // Several bodies from a single blast can settle on the same tick.
  // Relax the later ones over their neighbours before baking the pose.
  if(p.some((q,i)=>i<count&&q.y<pile.top(q.x,q.z)+radius[i]*size-.01)){
   for(let i=0;i<count;i++)last[i].copy(p[i])
   for(let i=0;i<8;i++)simulate()
  }
  center.addVectors(p[0],p[1]).multiplyScalar(.5)
  const slot=pile.begin(center)
  for(let i=0;i<count;i++)pile.stamp(p[i],radius[i]*size)
  for(const [a,b] of supports){
   if(b===cut)continue
   v.lerpVectors(p[a],p[b],.5)
   pile.stamp(v,(radius[a]+radius[b])*.5*size)
  }
  return slot
 }
 return {start,advance,apply,rest,joints:p.slice(0,13),loose:p[13]}
}

// A sparse height field lets new ragdolls drape over shoulders and limbs.
// It never participates in player navigation, targeting or live AI.
export function bodyPile(mobile=false){
 const cells=new Map(),key=(x,z)=>x*2048+z
 // Keep each body's footprint so recycling a frozen pose also removes
 // its support. Neighbouring bodies may still support the same cells.
 const limit=mobile?12:24,prints=[],near2=.85**2
 let serial=0,stamp
 return {
  limit,
  get count(){return prints.length},
  get size(){return cells.size},
  clear(){cells.clear();prints.length=serial=0;stamp=null},
  begin(center){
   // In a choke point replace a nearby pose before consuming the whole
   // budget. Elsewhere retire in age order, even after local replacements.
   let nearby=0,local,oldest
   for(const body of prints){
    if(!oldest||body.age<oldest.age)oldest=body
    if(body.center.distanceToSquared(center)<near2){
     nearby++
     if(!local||body.age<local.age)local=body
    }
   }
   let body=nearby>=3?local:prints.length===limit?oldest:null
   if(!body){
    body={slot:prints.length,center:new V(),cells:new Map()}
    prints.push(body)
   }else if(!body.raised){
    // Remove the upper layer first so we don't pull a grounded pose
    // out from beneath a frozen one, even at the global body limit.
    const origin=nearby>=3?center:body.center
    for(const other of prints)if(other.raised&&other.center.distanceToSquared(origin)<near2){
     if(!body.raised||other.age<body.age)body=other
    }
   }
   body.center.copy(center);body.age=serial++
   body.raised=center.y-floorY(center.x,center.z)>.2
   stamp=body.cells
   for(const [k,y] of stamp)if(cells.get(k)===y){
    let top=-Infinity
    for(const other of prints)if(other!==body)top=Math.max(top,other.cells.get(k)??-Infinity)
    if(top===-Infinity)cells.delete(k)
    else cells.set(k,top)
   }
   stamp.clear()
   return body.slot
  },
  top(x,z,ground=floorY(x,z)){
   // Clamp at the query point, even when a cell straddles a stair.
   return Math.min(ground+supportHeight,cells.get(key(Math.round(x*8),Math.round(z*8)))??-Infinity)
  },
  stamp(p,r){
   const x=p.x*8,z=p.z*8
   // Compress the pile to one layer of support. A raised hand or a body
   // on a pew must never turn the space beneath it into a solid column.
   const ground=floorY(p.x,p.z)
   if(p.y-r>ground+.05)return
   const crown=Math.min(p.y+r*.88,ground+supportHeight)
   for(let i=Math.round(x)-2;i<=Math.round(x)+2;i++)for(let j=Math.round(z)-2;j<=Math.round(z)+2;j++){
    const d=Math.hypot(x-i,z-j)/8
    if(d>r+.085)continue
    const k=key(i,j),y=crown-Math.max(0,d-r*.5)*.84
    if(y>(stamp.get(k)??-Infinity))stamp.set(k,y)
    if(y>(cells.get(k)??-Infinity))cells.set(k,y)
   }
  }
 }
}
