import * as T from './three.js'
import {cover} from './layout.js'
import {PI,mesh,group,line,cyl,oval,glow,pool,lit,hardware,compact} from './scene.js'

// The hoists leave two side aisles and a clear lane from the ossuary
// to the suspended seal. The kilns and benches share the map footprints.
export function foundry({scene,block,support,stone,rock,iron,brass,wood,floor,arch,lights}){
 const shop=group(scene),fx=group(scene)
 const slab=(...args)=>block(...args,shop)
 slab(floor,41,-.13,-17.4,4.2,.25,3.25)
 slab(floor,49,-.13,-17,12.1,.25,14.1)
 support(rock,41,4.9,-17.4,4.3,.4,3.5,shop)
 support(rock,49,8,-17,12.2,.5,14.2,shop)
 const bronze=hardware(0xe9aa57),coal=lit(0xf8490b),gold=lit(0xffac32)
 bronze.side=T.DoubleSide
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
   // Raise the corbel clear of the northern arch.
   const y=x===50&&s<0?4.38:3.28
   slab(wood,x,(y+7.16)/2,z,.42,7.16-y,.42)
   slab(rock,x,y,z,.67,.41,.74)
   line(shop,wood,[x,y+.72,z],[x,7.2,z-s*3.2],.18,.18,8)
   for(const band of [y+.43,6.7])slab(iron,x,band,z,.46,.16,.46)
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
 // The long, cold route runs behind the bronze pouring ladle. The
 // shorter lane crosses the brightly lit race into the original kilns.
 // Sheltering behind either mould breaks sight but leaves a firing lane
 // over it when the player stands up.
 slab(floor,44.5,-.13,-30,21,.26,10)
 slab(floor,49,-.13,-24.5,12,.26,1)
 const moon=lit(0x93d6ff)
 moon.color.multiplyScalar(1.6)
 for(const c of cover){
  const {kind,x,z,w,d,h}=c
  if(kind!=='mould'&&kind!=='crucible')continue
  const bed=group(shop,x,0,z)
  pool(fx,x,z,2*w+2.2,2*d+2.2,0,.86)
  if(kind==='mould'){
   if(d>w)bed.rotation.y=PI/2
   const a=Math.max(w,d),b=Math.min(w,d)
   block(rock,0,h*.46,0,a*2,h*.92,b*2,bed)
   for(const s of [-1,1]){
    block(iron,0,h*.92,s*(b-.061),2*a,.17,.12,bed)
    block(iron,s*(a-.074),h*.92,0,.15,.17,2*b,bed)
   }
   const n=Math.floor(a/.36)
   for(let j=0;j<n;j++){
    const u=(2*j+1-n)*(a-.08)/n
    block(bronze,u,h-.08,0,.55,.1,b*1.68,bed)
    for(const y of [.18,h-.19])block(iron,u,y,0,.11,.12,b*2+.057,bed)
   }
   continue
  }
  for(const [y,H,r,m] of [[.19,.38,1.73,rock],[.6,.44,1.56,stone],[.93,.22,1.68,iron]]){
   block(m,0,y,0,r*2,H,r*2,bed)
  }
  // Bronze shell, worn lifting lugs and a broken mould below the lip.
  const vessel=new T.LatheGeometry([[.16,1],[.96,1],[1.24,1.44],[1.35,2.7],[1.49,2.78],
   [1.49,2.98],[1.22,2.98],[1.14,2.77],[1.07,1.42],[.21,1]].map(v=>new T.Vector2(...v)),32)
  mesh(bed,vessel,bronze)
  cyl(bed,gold,0,2.82,0,1.21,1.21,.055,32)
  for(const [y,r] of [[1.44,1.24],[2.55,1.35],[3,1.42]])
   mesh(bed,new T.TorusGeometry(r,.066,6,32),iron,0,y,0).rotation.x=PI/2
  for(const s of [-1,1]){
   cyl(bed,iron,s*1.46,2.12,0,.26,.29,.51,12).rotation.z=PI/2
   for(const k of [-1,1])line(bed,iron,[s*1.54,2.1,k*.24],[s*1.54,3.91,0],.076)
   mesh(bed,new T.TorusGeometry(.24,.071,6,14),brass,1.54*s,4.12,0).rotation.y=PI/2
   line(bed,iron,[1.54*s,4.32,0],[.37*s,6.25,0],.084)
  }
  // The channel under the grating bends into the hot south exit.
  for(const [a,b,l,angle] of [[47.47,-29.6,4.59,PI/2],[49.76,-26.76,5.68,0]]){
   const g=group(shop,a,0,b);g.rotation.y=angle
   block(coal,0,.008,0,.51,.016,l,g)
   for(const side of [-1,1])block(iron,side*.295,.025,0,.12,.05,l,g)
   for(let k=.06;k<l;k+=.17)block(iron,0,.024,k-l/2,.58,.049,.095,g)
  }
  for(const [u,v] of [[1.53,0],[.96,-1.2],[-1.34,.88]]){
   line(bed,coal,[u*.94,2.92,v],[u,1.06,v],.052,.015)
  }
  glow(fx,x,3.18,z,0xff6d26,3.7,2.6,.29)
  for(const s of [-1,1]){
   const u=x+s*2.45
   lights.push({x:u,y:1.52,z:z+.84,p:19,r:6,color:0xff883c})
  }
  lights.push({x,y:3.53,z,p:73,r:11,color:0xff6b20,flame:[x,2.89,z,1.27,0]})
 }
 // A single travelling crane crosses the yard. The operators' gallery
 // blocks the sky above the covered flank, opening over the mould line.
 for(const z of [-34.55,-25.46]){
  for(const y of [5.9,6.55])slab(wood,44.5,y,z,20.8,.23,.41)
  for(let j=0;j<20;j++)line(shop,iron,[34.4+j,5.9,z],[35.4+j,6.55,z],.055)
  for(const x of [35.2,41.64,46.66,53.82]){
   slab(rock,x,2.89,z,.44,5.78,.43)
   for(const y of [.63,4.33,5.69])slab(iron,x,y,z,.56,.21,.56)
  }
 }
 for(const s of [-1,1]){
  slab(wood,43.6+s*.46,6.93,-30,.54,.71,9.86)
  slab(iron,43.6+s*.46,6.6,-30,.62,.12,9.81)
 }
 cyl(shop,bronze,43.6,6.61,-29.6,.57,.57,2.24,20).rotation.z=PI/2
 slab(wood,44.5,4.7,-33.59,20.9,.21,2.63)
 for(const x of [39.65,43.57,48.12,50.83]){
  // Salvaged shutters in the lee of the crane, hiding the night watch.
  slab(wood,x,2.12,-34.61,2.19,3.43,.19)
  for(const h of [.64,2.15,3.49])slab(iron,x,h,-34.42,2.27,.14,.14)
  for(const s of [-1,1]){
   slab(brass,x+s*.93,2.12,-34.33,.06,3.43,.06)
   slab(wood,x+s*.54,2.12,-34.42,.16,3.38,.13).rotation.z=s*.29
  }
 }
 for(const x of [35.2,41.64,46.66,53.82]){
  line(shop,wood,[x,3.37,-34.59],[x,4.58,-32.46],.12)
  slab(wood,x,4.55,-33.51,.31,.3,2.84)
 }
 for(const x of [38.76,51.62]){
  cyl(shop,iron,x,4.22,-33.56,.27,.21,.28,8)
  cyl(shop,moon,x,3.87,-33.56,.16,.19,.43,8)
  lights.push({x,y:3.61,z:-33.56,p:34,r:9,color:0x74b9ff,flame:[x,3.82,-33.56,.45,1]})
 }
 // Matching clock faces on the two sides point towards the race.
 for(const x of [54.43,55.57]){
  const sign=x<55?-1:1
  mesh(shop,new T.TorusGeometry(.67,.1,6,32),brass,x,4.64,-27.72).rotation.y=PI/2
  for(const a of [-.61,1.29])line(shop,moon,[x,4.64,-27.72],[x,4.64+.58*Math.cos(a),-27.72+.58*Math.sin(a)],.043)
  lights.push({x:x+sign*.84,y:3.63,z:-27.72,p:25,r:7,color:0x89cfff})
 }
 lights.push({x:36.26,y:2.54,z:-31.35,p:18,r:7,color:0xff974d},
  {x:49.72,y:1.1,z:-25.12,p:14,r:6,color:0xff7434})
 compact(shop)
 return (t,eye)=>{
  shop.visible=fx.visible=eye.x>19
  if(shop.visible)coal.color.setRGB(1.45+.26*Math.sin(t*6.3),.068+.02*Math.cos(t*4.7),.003)
 }
}
