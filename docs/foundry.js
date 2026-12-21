import * as T from './three.js'
import {cover} from './layout.js'
import {PI,mesh,group,line,cyl,oval,glow,pool,lit,std,compact,tex} from './scene.js'

// The hoists leave two side aisles and a clear lane from the ossuary
// to the suspended seal. The kilns and benches share the map footprints.
export function foundry({scene,block,support,stone,rock,iron,brass,wood,floor,arch,lights}){
 const shop=group(scene),fx=group(scene)
 const slab=(...args)=>block(...args,shop)
 slab(floor,41,-.13,-17.4,4.2,.25,3.25)
 slab(floor,49,-.13,-17,12.1,.25,14.1)
 support(rock,41,4.9,-17.4,4.3,.4,3.5,shop)
 support(rock,49,8,-17,12.2,.5,14.2,shop)
 const bronze=std(0xba7639,.61,.37),coal=lit(0xf8490b),gold=lit(0xffac32)
 bronze.normalMap=tex('leather-n.webp',false);bronze.normalScale.set(.14,.14);bronze.side=T.DoubleSide
 const profile=[[.07,0],[.36,-.04],[.51,-.14],[.57,-.22],[.54,-.31],[.61,-.94],[.71,-1.25],[.88,-1.49],[.98,-1.56],[.99,-1.66],[.84,-1.68],[.65,-1.4],[.47,-.87],[.37,-.29],[.07,-.21]]
 const cast=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),44)
 const link=new T.TorusGeometry(.076,.019,5,10)
 function chain(x,y,z,end){
  for(let i=0;y+i*.152<end;i++){
   const o=mesh(shop,link,iron,x,y+i*.152,z)
   o.rotation.y=i%2?.35:1.92;o.scale.y=1.49
  }
 }
 function bell(x,y,z,s){
  const g=group(shop,x,y,z);g.scale.setScalar(s)
  mesh(g,cast,bronze)
  for(const [r,h] of [[.56,.26],[.57,.44],[.581,.51],[.697,1.19],[.74,1.29],[.979,1.59]]){
   mesh(g,new T.TorusGeometry(r,.023,6,36),brass,0,-h,0).rotation.x=PI/2
  }
  for(let i=0;i<16;i++){
   const a=i*PI/8
   const stamp=group(g,.626*Math.sin(a),-.85,.626*Math.cos(a))
   stamp.rotation.y=a;stamp.rotation.x=-.126
   block(brass,0,0,0,.029,.36,.025,stamp)
   block(brass,0,.06,0,.144,.037,.027,stamp)
  }
  cyl(g,iron,0,-.88,0,.039,.045,1.64)
  oval(g,bronze,0,-1.695,0,.125,.174,.125)
  slab(wood,x,y+.11,z,.28,.26,1.7*s)
  for(const k of [-1,1]){
   slab(iron,x,y+.11,z+k*.63*s,.32,.32,.12)
   chain(x,y+.28,z+k*.63*s,7.32)
  }
 }
 for(const x of [44.3,47,50,52.7]){
  slab(wood,x,7.22,-17,.42,.51,13.6)
  for(const s of [-1,1]){
   const z=-17+s*6.46
   slab(wood,x,5.16,z,.42,4,.42)
   slab(rock,x,3.28,z,.67,.41,.74)
   line(shop,wood,[x,4,z],[x,7.2,z-s*3.2],.18,.18,8)
   for(const y of [3.71,6.7])slab(iron,x,y,z,.46,.16,.46)
  }
 }
 bell(50,6.43,-17.4,1.37)
 for(const z of [-20.5,-14])bell(47,4.86,z,.92)
 for(const {kind,x,z,w,d,h} of cover){
  if(kind==='kiln'){
   slab(stone,x+.33,h/2,z,1.34,h,d*2)
   slab(rock,x,1.76,z,2,3.52,d*2)
   for(const y of [.32,3.33,3.69,6.3])slab(iron,x,y,z,2.13,.18,d*2+.09)
   arch(52.83,1.64,z-1.07,52.83,1.64,z+1.07,1.22,.18)
   for(const k of [-1,1])slab(rock,52.82,.87,z+k*1.07,.4,1.74,.42)
   slab(coal,52.982,1.1,z,.05,1.36,1.87)
   for(let j=-4;j<=4;j++){
    const height=2.2-Math.abs(j)*.186
    slab(j%2?gold:coal,52.949,.39+height/2,z+j*.2,.036,height,.21)
    slab(iron,52.84,.42+height/2,z+j*.2,.11,height+.13,.065)
   }
   for(const y of [.4,1.32])slab(iron,52.78,y,z,.16,.12,2.04)
   glow(fx,52.54,1.5,z,0xff510b,5,5,.62)
   lights.push({x:52.23,y:1.72,z,p:62,r:10,color:0xff7525,flame:[52.66,.56,z,1.57,0]})
   // Narrow casting channels under heavy iron grates.
   const lane=z+(z< -17?1.84:-1.84)
   slab(coal,50,.006,lane,6,.012,.41)
   for(const s of [-1,1])slab(iron,50,.03,lane+s*.216,6.1,.06,.065)
   for(let j=0;j<=33;j++)slab(iron,47+j*.18,.026,lane,.102,.054,.39)
   pool(fx,50,lane,8,1.8,0xf43c01,.31,.062)
  }else if(kind==='bench'){
   slab(rock,x,.48,z,w*2,.96,d*2)
   slab(iron,x,1,z,w*2+.14,.2,d*2+.08)
   for(const k of [-1,1]){
    slab(brass,x+k*1.1,.55,z,.09,1.12,d*2+.09)
    const u=x+.75*k
    cyl(shop,iron,u,1.31,z,.386,.25,.42,16)
    cyl(shop,gold,u,1.525,z,.319,.31,.008,16)
    glow(fx,u,1.56,z,0xff7c17,1.38,.6,.52)
   }
   lights.push({x,y:1.87,z,p:6,r:4.6,color:0xff7911})
  }
 }
 lights.push({x:47.8,y:5.4,z:-17.4,p:48,r:11,color:0xaccdff},{x:41,y:2.9,z:-17.4,p:8,r:5.2,color:0xef731f})
 compact(shop)
 return (t,eye)=>{
  shop.visible=fx.visible=eye.x>19
  if(shop.visible)coal.color.setRGB(1.45+.26*Math.sin(t*6.3),.068+.02*Math.cos(t*4.7),.003)
 }
}
