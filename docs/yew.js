import * as T from './three.js'
import {V,PI,mesh,box,oval,cyl,line,glow,lit,std,tex,prop} from './scene.js'
import {handheld} from './touch.js'

// A fixed silhouette keeps the playable lanes and the altar sightline
// identical on every assault. Each stem carries its own continuous bark UVs.
export function yew({env,fx,rock,stone,brass,iron,colliders,lights}){
 const x=16.7,z=-2.4,tips=[],tau=2*PI
 const bark=std(0xe0d0bf,.025,.88)
 bark.map=tex('yew.webp');bark.normalMap=tex('yew-n.webp',false);bark.normalScale.setScalar(1.13)
 const wax=prop('wax',0xffe5b8,.52),flame=lit(0xffba64)
 let seed=431
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const between=(a,b)=>a+random()*(b-a)
 const positions=[],uv=[],indices=[],seams=[]
 // Parallel transport keeps deep longitudinal flutes from twisting around
 // tight bends. Weld the normals at the texture seam on each ring.
 function limb(points,radii,sides,resolution){
  const curve=new T.CatmullRomCurve3(points)
  const count=(points.length-1)*resolution,frames=curve.computeFrenetFrames(count,false)
  const length=curve.getLength(),phase=random()*tau,start=positions.length/3
  const repeat=Math.max(1,Math.round(tau*radii[0]/1.23))
  const w=sides+1
  for(let i=0;i<=count;i++){
   const t=i/count,p=curve.getPointAt(t),u=curve.getUtoTmapping(t)*(points.length-1)
   const j=Math.min(points.length-2,Math.floor(u)),radius=T.MathUtils.lerp(radii[j],radii[j+1],u-j)
   seams.push([start+i*w,start+i*w+sides])
   for(let k=0;k<=sides;k++){
    const a=tau*k/sides,angle=a+.35*Math.sin(t*4+phase)+.35*t
    const ridge=1+.102*Math.cos(angle*5+phase)+.064*Math.cos(angle*9+2*t)+.061*Math.sin(a*3+t*8)
    const d=frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a))
    const q=p.clone().addScaledVector(d,ridge*radius)
    positions.push(q.x+x,q.y,q.z+z)
    uv.push(k/sides*repeat+phase,t*length/1.62+phase)
    if(i&&k){
     const b=start+i*w+k
     indices.push(b-w-1,b-w,b,b-w-1,b,b-1)
    }
   }
  }
 }
 const crown=[
  [0,1.18,0,.87],[-.04,1.58,-.02,.67],[.12,2.14,.06,.51],[.04,2.64,.09,.49],
  [-.24,3.18,.09,.46],[-.39,3.75,-.19,.37],[-.27,4.26,-.29,.34],[.05,4.83,-.32,.305],
  [.36,5.21,-.38,.265],[.44,5.83,-.32,.235],[.27,6.67,-.14,.18],
  [.47,7.31,.02,.135],[.28,7.91,-.11,.1],[.38,8.44,.16,.064],[.16,9.22,.32,.021],[.23,9.69,.47,.003]
 ]
 const spine=crown.map(([a,y,b])=>new V(a,y,b))
 limb(spine,crown.map(p=>p[3]),handheld?18:30,4)
 // Low, interlocking buttress roots crossing the lip of the font.
 for(let i=0;i<11;i++){
  const a=tau*i/11,h=between(1.97,2.8)
  const pos=(r,b,y)=>new V(Math.cos(a+b)*r,y,Math.sin(a+b)*r)
  const twist=between(-.45,.41)
  const pts=[pos(.19,.33,h),pos(.46,.21,h-.24),pos(.76,.12,1.6),pos(1.09,twist*.55,1.39),pos(1.51,twist,1.32)]
  if(i%3===0)pts.push(pos(1.76,twist+.04,1.33),pos(1.85,twist+.12,.86),pos(1.86,twist+.24,.63))
  limb(pts,pts.length===5?[.18,.24,.19,.11,.018]:[.18,.24,.2,.144,.09,.079,.049,.006],12,3)
 }
 const up=new V(0,1,0)
 function fork(base,vector,radius,depth){
  const bend=new V(between(-.31,.31),between(-.29,.2),between(-.31,.31)).multiplyScalar(vector.length())
  const mid=base.clone().addScaledVector(vector,.46).add(bend)
  const elbow=base.clone().addScaledVector(vector,.78).addScaledVector(bend,.41)
  const end=base.clone().add(vector)
  limb([base,mid,elbow,end],[radius,radius*.8,radius*.62,depth?radius*.44:.002],depth>1?10:5,depth>1?2:1)
  if(!depth){tips.push(end.clone().add(new V(x,0,z)));return}
  for(const side of [-1,1]){
   const v=vector.clone().applyAxisAngle(up,side*between(.32,1.17)).multiplyScalar(between(.49,.79))
   v.y+=between(-.22,.48);v.x-=.096
   fork(side<0?elbow:end,v,radius*(side<0?.44:.54),depth-1)
  }
 }
 // Heavy, irregular scaffold branches. Keep the lowest forks above a
 // standing hunter and out of the side arcades.
 for(const [i,a,lift,reach,r] of [[4,2.36,1.1,2.17,.29],[5,-.34,.62,2.03,.25],[6,-2.23,1.54,2.13,.19],
  [7,1.18,1.12,2.06,.21],[8,-1.12,1.28,1.95,.16],[9,2.01,.9,2.21,.158],[9,-.08,1.38,1.58,.14],
  [10,-2.95,.94,1.74,.126],[11,.72,1.3,1.23,.095],[12,-1.71,.69,1.14,.074],[13,2.86,.72,1.1,.048]]){
  const start=spine[i],v=new V(Math.cos(a)*reach,lift,Math.sin(a)*reach)
  const joint=start.clone().addScaledVector(v,.37);joint.y+=.39
  const elbow=start.clone().addScaledVector(v,.73);elbow.y-=.15
  const end=start.clone().add(v)
  limb([start,joint,elbow,end],[r*1.18,r*.83,r*.67,r*.52],14,4)
  for(const [j,p] of [joint,elbow,end].entries()){
   const dir=v.clone().applyAxisAngle(up,[-.81,.76,-.16][j]).multiplyScalar(between(.38,.62))
   dir.y=between(.48,1.31)
   fork(p,dir,r*(j===2?.54:.38),handheld?2:3)
  }
 }
 const tree=new T.BufferGeometry()
 tree.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 tree.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 tree.setIndex(indices);tree.computeVertexNormals()
 const n=tree.attributes.normal,blend=new V(),other=new V()
 for(const [i,j] of seams){
  blend.fromBufferAttribute(n,i).add(other.fromBufferAttribute(n,j)).normalize()
  n.setXYZ(i,blend.x,blend.y,blend.z);n.setXYZ(j,blend.x,blend.y,blend.z)
 }
 mesh(env,tree,bark)
 colliders.push({x,z,w:.53,d:.57,h:3.2,kind:'trunk'})
 for(let i=4;i<14;i+=2){
  const [a,y,b,r]=crown[i]
  colliders.push({x:x+a,z:z+b,w:r+.12,d:r+.14,base:y-.15,h:crown[i+2][1],kind:'trunk'})
 }
 // Recessed bronze quatrefoils between the stone ribs of the basin.
 for(const [y,a,b,H,m] of [[.115,2,2.04,.23,rock],[.286,1.82,1.99,.13,stone],[.42,1.74,1.81,.16,rock],
  [.777,1.64,1.58,.61,stone],[1.09,1.81,1.68,.135,rock],[1.18,1.82,1.81,.044,brass],[1.245,1.8,1.82,.094,rock]]){
  const ring=cyl(env,m,x,y,z,a,b,H,36),uv=ring.geometry.attributes.uv
  const pos=ring.geometry.attributes.position
  for(let i=0;i<uv.count;i++){
   if(i<74)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*H*.45)
   else uv.setXY(i,pos.getX(i)*.4,pos.getZ(i)*.4)
  }
 }
 for(let i=0;i<18;i++){
  const a=i*tau/18,X=x+1.62*Math.sin(a),Z=z+1.62*Math.cos(a)
  box(env,rock,X,.79,Z,.106,.56,.12).rotation.y=a
  const b=a+PI/18,u=Math.sin(b),v=Math.cos(b)
  for(let k=0;k<4;k++){
   const dx=.087*Math.sin(k*PI/2)
   mesh(env,new T.TorusGeometry(.083,.015,5,12),brass,x+u*1.643+dx*v,.784+.087*Math.cos(k*PI/2),z+v*1.643-dx*u).rotation.y=b
  }
  if(i%3)continue
  for(let j=-1;j<=1;j++){
   const h=between(.135,.38),U=x+u*1.655+v*j*.115,W=z+v*1.655-u*j*.115
   cyl(env,wax,U,1.29+h*.5,W,.043,.053,h,8)
   oval(env,flame,U,1.333+h,W,.024,.069,.024)
  }
  glow(fx,x+u*1.67,1.64,z+v*1.67,0xff7f2b,.93,1.14,.46)
 }
 for(const a of [1.08,3.63,5.45])lights.push({x:x+1.49*Math.cos(a),y:1.89,z:z+1.49*Math.sin(a),p:8.2,r:4.9,color:0xff8b47})
 return tips
}
