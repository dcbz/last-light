import {fitPattern} from './keeper-fit.js'
import * as T from './three.js'
import {group,mesh,box,cyl,line,oval,PI} from './scene.js'
import {cloth,bind,finish,stitches,path,fall} from './iona-tailoring.js'
import {pbr} from './hunter-surfaces.js'
const {sin,cos,abs}=Math
const ring=(g,m,x,y,z,r,t=2)=>mesh(g,new T.TorusGeometry(r,t,7,32),m,x,y,z)

// Drape a short working cape over the left shoulder, gathered to a
// reinforced patch at the breast. The harness is tensioned over it.
function cape(g,id,fabric,hide,thread){
 const start=path([[-25,271,141],[-65,316,127],[-115,337,59],[-111,317,-54],[-6,299,-103]])
 const end=path([[-44,154,145],[-139,182,130],[-223,227,68],[-243,186,-23],[-185,131,-120],[-42,104,-141]])
 function panel(u,v){
  const a=start(u),b=end(u),h=sin(PI*v)
  const pleat=h*(sin(33*u+v*2.5)+.43*cos(72*u-v*3))
  const y=a[1]+(b[1]-a[1])*v+v*v*(id==='gate'?-28:0)
  return [a[0]+(b[0]-a[0])*v-(12*h+5*pleat)*sin(PI*u),
   y+18*h+4*pleat+2*sin(17*u)*v,
   a[2]+(b[2]-a[2])*v+(21*h+4*pleat)*cos(PI*u),3*u,v]
 }
 cloth(g,fabric,72,26,panel)
 bind(g,hide,t=>panel(t,1),4,72)
 bind(g,hide,t=>panel(0,t),3,24)
 bind(g,hide,t=>panel(t,0),3,52)
 bind(g,thread,t=>panel(t,.031),1,52)
 bind(g,thread,t=>panel(t,.95),1.1,72)
 stitches(g,thread,t=>{const p=panel(t,.9);p[1]+=1;p[2]+=1.7*cos(t*PI);return p},68)
}
function compass(g,{gold,iron,bone},light){
 cyl(g,iron,0,0,0,33,34,12,48).rotation.x=PI/2
 ring(g,gold,0,0,6,33,3)
 ring(g,gold,0,0,7,25,1)
 for(let j=0;j<24;j++){
  const t=j*PI/12,r=j%3?27:21
  line(g,bone,[r*sin(t),r*cos(t),7],[30*sin(t),30*cos(t),7],j%3?.5:1,.5,6)
 }
 for(const s of [-1,1])line(g,s===1?light:bone,[0,0,9],[s*10,s*26,9],6,.5)
 oval(g,gold,0,0,13,4,4,2)
 ring(g,gold,0,35,0,7,2.6)
}
function keys(g,{gold,iron}){
 ring(g,gold,0,-10,0,27,3.4)
 for(let i=-1;i<=1;i++){
  const key=group(g,i*17,-35+5*i*i,4+i*4)
  key.rotation.z=i*.24
  ring(key,gold,0,0,0,11,2.55)
  const length=74-i*12
  line(key,gold,[0,-10,0],[0,-length,0],3.4)
  for(const y of [-14,-19,-length+16])cyl(key,iron,0,y,0,5,5,2.8)
  for(let j=0;j<3;j++)box(key,gold,7,-length+3+4*j,0,j===1?9:16,3.6,5)
 }
}
export function kit(chest,id,light,metals){
 const {iron,gold}=metals,g=group(chest),smith=id==='storage',doctor=id==='shop'
 const hide=pbr('hide',smith?0x482c25:0x513529,.81)
 const fabric=pbr('wool',{shop:0x375341,gate:0x29263e,plan:0x225265,storage:0x692524}[id],.73)
 hide.side=fabric.side=T.DoubleSide
 cape(g,id,smith?hide:fabric,hide,gold)
 if(id==='plan'||id==='gate'){
  const pin=group(g,-86,244,166)
  pin.rotation.y=-.24
  // A doubled leather loop passes through the ring and is riveted
  // above the clasp. The hidden end beds into the shoulder strap.
  cloth(pin,hide,8,20,(u,v)=>[(u-.5)*22,53-(id==='gate'?43:28)*v,9-29*v*v*v+2*sin(PI*u),u*.13,v*.24])
  oval(pin,gold,0,47,9,4,4,3)
  if(id==='gate')keys(pin,metals)
  else compass(pin,metals,light)
 }else{
  const rack=group(g,-74,231,157)
  rack.rotation.y=-.19
  const step=doctor?28:19,n=doctor?3:5
  function strap(u,v){
   const x=(u-.5)*(step*n+24)
   return [x,(v-.5)*34-.48*x,4-11*(2*u-1)**4,u*.93,v*.27]
  }
  cloth(rack,hide,36,10,strap)
  for(const v of [.07,.93])stitches(rack,gold,t=>strap(t,v),19)
  for(const u of [.046,.954])oval(rack,gold,...strap(u,.5).slice(0,3),4,4,3)
  for(let i=0;i<n;i++){
   const x=(i-(n-1)*.5)*step
   const holder=group(rack,x,-x*.48,12)
   const r=doctor?10:8
   cyl(holder,doctor?light:gold,0,0,0,r,r,44,24)
   cyl(holder,gold,0,-22,0,r+1,r+1,4,24)
   cyl(holder,iron,0,27,0,doctor?6:1,r,11,24)
   if(doctor)cyl(holder,gold,0,33,0,6,6,4,18)
   cloth(holder,hide,16,6,(u,v)=>{
    const a=(u-.5)*PI*1.18
    return [(r+1.3)*sin(a),18*v-9,(r+1.3)*cos(a),u*.23,v*.13]
   })
   oval(holder,gold,0,0,r+1.5,1.6,1.6,1.35)
  }
 }
 const detail=finish(g,(x,y,z,m)=>m===fabric||m===hide?
  1-.55*fall((x+84)/49)*fall((y-235)/50)-.45*fall(x/88)*fall((y-293)/32):1)
 fitPattern(g,'coat',!smith&&id!=='gate',540)
 return detail
}
