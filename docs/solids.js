import {Box3,Vector3} from './three.js'

// Movement follows the plinth. Shots, flasks and sight lines pass over it
// and hit the narrower column shaft at eye level.
export function solidBox(c){
 // A route partition keeps the same live bounds across deployments.
 // Sight, flask sweeps and bolt backing can safely retain the reference.
 if(c.routeBox)return c.routeBox
 const w=c.radius||c.w,d=c.radius||c.d
 const box=new Box3(new Vector3(c.x-w,c.low??c.base??0,c.z-d),new Vector3(c.x+w,c.h,c.z+d))
 if(c.sections)box.column=c
 return box
}

// Clip the interval inside the circular footprint against the vertical
// interval of each drum. Return the first surface, including either cap.
export function hitSolid(ray,box,point,normal){
 if(!ray.intersectBox(box,point))return false
 if(!box.column)return true
 const {x,z,sections}=box.column,{origin:p,direction:v}=ray
 const dx=p.x-x,dz=p.z-z,a=v.x*v.x+v.z*v.z,b=v.x*dx+v.z*dz
 let best=Infinity,cap=0
 for(const [bottom,top,r] of sections){
  const c=dx*dx+dz*dz-r*r,disc=b*b-a*c
  if(disc<0||(a<1e-12&&c>0))continue
  const root=Math.sqrt(disc)
  const enter=a<1e-12?-Infinity:(-b-root)/a,exit=a<1e-12?Infinity:(-b+root)/a
  if(Math.abs(v.y)<1e-9&&(p.y<bottom||p.y>top))continue
  const low=Math.abs(v.y)<1e-9?-Infinity:((v.y>0?bottom:top)-p.y)/v.y
  const high=Math.abs(v.y)<1e-9?Infinity:((v.y>0?top:bottom)-p.y)/v.y
  const start=Math.max(enter,low),end=Math.min(exit,high)
  if(start>end||end<0)continue
  const t=start<0?end:start
  if(t<best){best=t;cap=t===low?-Math.sign(v.y):t===high?Math.sign(v.y):0}
 }
 if(!Number.isFinite(best))return false
 ray.at(best,point)
 if(normal){
  if(cap)normal.set(0,cap,0)
  else normal.set(point.x-x,0,point.z-z).normalize()
 }
 return true
}
