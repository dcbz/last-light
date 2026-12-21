import {pier,archivolt} from './masonry.js'
import * as T from './three.js'
import {box,mesh,cyl,line,PI,oval} from './scene.js'
import {boundaries,vaultPiers,extensions,floorY} from './layout.js'

export function buildAnnexes({skull,env,fx,block,stone,rock,wood,brass,iron,floor,arch,candles,colliders,lights,cloth}){
 const lamp=(x,y,z,color,p,r=8)=>lights.push({x,y,z,color,p,r})
 const solid=(x,z,w,d,low,h)=>colliders.push({x,z,w:w/2,d:d/2,low,h,kind:'wall'})
 for(const [i,[x,z,X,Z]] of extensions.entries()){
  if(i===1||i===4)continue
  const u=(x+X)/2,v=(z+Z)/2,y=floorY(u,v)
  block(floor,u,y-.18,v,X-x+.06,.36,Z-z+.06)
  if(i!==2)block(rock,u,y+(i===5?5.88:4.38),v,X-x+.4,.51,Z-z+.4)
 }
 for(const [i,[x,z,X,Z]] of boundaries.entries()){
  const u=(x+X)/2,v=(z+Z)/2,w=X-x||.5,d=Z-z||.5
  const low=z<0?-5:i>=4?4.65:-.4,h=i>=6&&i<=8?6.17:z<0?4.43:i===1||i===3?6.23:9.3
  solid(u,v,w,d,low,h)
  block(stone,u,(low+h)/2,v,w,h-low,d)
  block(rock,u,h-.1,v,w+.17,.24,d+.17)
 }
 // Treads meet their grade halfway across each slab. Both stairways
 // use the measured grade for collisions to keep the sight smooth.
 for(const down of [false,true]){
  const n=down?25:24,z=down?-32:11.5,r=down?1.94:2.13
  for(let i=0;i<n;i++){
   const x=(down?18:19)+.4*i+.2,y=floorY(x,z)
   block(floor,x,y-.22,z,.405,.44,r*2+.2)
   block(rock,x-.19,y-.029,z,.065,.067,r*2)
   if(down)block(rock,x,y+3.82,z,.43,.53,4.5)
   if(i%5===1){
    for(const side of [-1,1]){
     const v=z+side*(r-.18)
     solid(x,v,.31,.31,y-.13,y+(down?2.37:1.16))
     block(rock,x,y+(down?1.12:.49),v,.31,down?2.5:1.12,.31)
     if(down)block(stone,x,y+1.93,v,.43,.19,.45)
     if(!down)cyl(env,brass,x,y+1.09,v,.14,.19,.13,8)
    }
    if(down)arch(x,y+2,z-r,x,y+2,z+r,1.47,.17)
   }
  }
  if(!down)for(const side of [-1,1]){
   const v=z+side*1.9
   line(env,brass,[19,.98,v],[28.6,6.02,v],.065)
   for(let i=0;i<24;i++)solid(19.2+i*.4,v,.4,.13,.8+.21*i,1.22+.21*i)
  }
 }
 // The bell tower is open to the sky above a ring of paired lancets.
 for(const [x,z,X,Z] of boundaries.slice(6,9)){
  for(let j=0;j<3;j++){
   const a=x+(X-x)*j/3,b=z+(Z-z)*j/3,c=a+(X-x)/3,d=b+(Z-z)/3
   arch(a,9,b,c,9,d,2.32,.19)
   arch(a,8.8,b,c,8.8,d,2.2,.081)
   line(env,iron,[(a+c)/2,6,(b+d)/2],[(a+c)/2,9.52,(b+d)/2],.053)
   mesh(env,new T.TorusGeometry(.43,.056,6,22),brass,(a+c)/2,9.96,(b+d)/2).rotation.y=x===X?PI/2:0
   if(j)block(rock,a,7.77,b,.36,3.46,.36)
  }
 }
 for(const x of [28.6,38.5])for(const z of [7.5,15.5]){
  solid(x,z,1.27,1.27,4.8,12.06)
  block(stone,x,8.4,z,1,7.2,1)
  for(const y of [5.3,6.14,9.1,11.94])block(rock,x,y,z,1.27,.23,1.27)
  cyl(env,rock,x,13.38,z,.022,.76,3,8)
  if(x<30)arch(x,9,z,67.1-x,9,23-z,4.46,.21)
  block(cloth,x+(x<30?.54:-.54),8.77,z,.045,4.31,.71)
 }
 for(const z of [9.45,13.55])block(wood,33.55,11.58,z,10.1,.42,.37)
 for(const x of [32.8,34.3])block(wood,x,11.96,11.5,.36,.36,8.25)
 const profile=[[.18,0],[.67,-.16],[.8,-.38],[.83,-1.39],[1,-1.99],[1.26,-2.27],[1.29,-2.45],[1.09,-2.45],[.65,-1.39],[.58,-.44],[.1,-.3]]
 mesh(env,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),40),brass,33.55,11.52,11.5)
 for(const [r,y] of [[.82,11.08],[.84,10.37],[1.27,9.2]])mesh(env,new T.TorusGeometry(r,.051,7,40),iron,33.55,y,11.5).rotation.x=PI/2
 cyl(env,iron,33.55,10,11.5,.067,.067,3)
 oval(env,brass,33.55,8.8,11.5,.23,.3,.23)
 for(const r of [2.1,2.3,3.19])mesh(env,new T.TorusGeometry(r,.029,5,64),brass,33.55,5.065,11.5).rotation.x=PI/2
 for(let j=0;j<24;j++){
  const a=j*PI/12
  block(brass,33.55+2.74*Math.sin(a),5.06,11.5+2.74*Math.cos(a),.06,.032,j%3?.32:.86).rotation.y=a
 }
 lamp(33.5,8.3,11.5,0xff9240,92,10)
 lamp(29,7.4,10.2,0x83c6ff,52)
 for(const [x,z] of [[16.1,12.63],[21.3,10.1],[26,12.94],[30,14.7],[37.7,8.7]]){
  const y=floorY(x,z)
  candles(x,z,y+.06,7);lamp(x,y+.85,z,0xff9736,12,5)
 }
 for(const x of [13.83,18.71]){
  solid(x,13.05,.52,.64,0,2.4)
  block(rock,x,1.18,13.05,.48,2.36,.56)
  block(stone,x,2.28,13.05,.61,.24,.64)
 }
 arch(13.83,2.3,13.05,18.71,2.3,13.05,1.77,.17)
 block(cloth,16.2,2.63,13.36,1.74,3,.05)
 block(brass,16.2,2.67,13.3,.13,1.91,.04)
 block(brass,16.2,3,13.3,1,.13,.04)
 // A transverse vault turns ninety degrees above the landing. Keep the
 // western opening clear where the passage leads onto the down flight.
 for(const z of [-26.08,-29.55,-33.52]){
  arch(28.39,2.14,z,33.61,2.14,z,1.83,.21)
  archivolt(env,stone,28.39,2.14,z,33.61,z,1.83,.21)
  for(const x of [28.39,33.61]){
   solid(x,z,.69,.7,0,2.29)
   block(rock,x,1.04,z,.53,2.08,.53)
   for(const y of [.16,2.1])block(stone,x,y,z,.69,.29,.7)
  }
 }
 for(const x of [28.39,33.61])arch(x,2.14,-29.55,x,2.14,-33.52,1.75,.19)
 for(const [x,z] of [[33.22,-27.5],[30.8,-33.18],[25,-30.58],[20.9,-33.37],[17,-29.4],[8,-32]]){
  const y=floorY(x,z)
  candles(x,z,y+.05,9)
  lamp(x,y+.84,z,0xff7625,21,6)
 }
 // Cross-vaulted burial chamber. Four piers leave two flanking aisles.
 for(const post of vaultPiers){
  const {x,z}=post
  colliders.push(post)
  pier(env,block,stone,rock,post,3.02)
  if(x<12)arch(x,-1.48,z,16.16,-1.48,z,2.42,.18)
  if(z< -32)arch(x,-1.48,z,x,-1.48,-28.7,2.42,.18)
  if(x<12)arch(x,-1.48,z,16.16,-1.48,-64-z,2.54,.105)
  const nz=z< -32?1:-1,Z=z+nz*.84
  line(env,iron,[x,-2.96,z+nz*.38],[x,-2.76,Z],.061,.044,8)
  cyl(env,iron,x,-2.66,Z,.197,.071,.226,10)
  cyl(env,brass,x,-2.55,Z,.207,.203,.038,10)
  for(let i=0;i<6;i++){
   const a=i*PI/3
   cyl(env,iron,x+.172*Math.cos(a),-2.49,Z+.172*Math.sin(a),.009,.021,.22,5)
  }
  lights.push({x,y:-2.34,z:Z+.17*nz,p:10.8,color:0x72b7ef,r:7.5,flame:[x,-2.54,Z,.85,1]})
 }
 for(const z of [-36.71,-27.29])for(let j=0;j<6;j++){
  const x=8.23+j*1.71
  for(let i=0;i<3;i++){
   const y=-4.1+i*.98
   block(rock,x,y,z,1.52,.84,.21)
   for(const side of [-1,1])block(stone,x+side*.798,y,z,.114,.88,.63)
   block(rock,x,y-.4,z,1.61,.14,.72)
   for(let k=0;k<5;k++){
    const phase=j*67+i*17+k*3.1+z
    if(Math.cos(phase*.43)>.92)continue
    const u=x+(k-2)*.281,v=z+(z< -32?1:-1)*(.19+.028*Math.sin(phase))
    skull(u,y-.33,v,z< -32?0:PI,phase)
   }
  }
 }
 for(const z of [-36.71,-27.29])solid(12.5,z,10.2,.72,-4.5,-1.5)
 // Gilded funerary wheel set into the western wall of the vault.
 const wheel=(y,z,r,m,w)=>mesh(env,new T.TorusGeometry(r,w,6,36),m,7.37,y,z).rotation.y=PI/2
 for(const s of [-1,1]){
  solid(7.12,-32+s*2.2,.53,.45,-4.5,-1.03)
  block(rock,7.12,-2.79,-32+s*2.2,.53,3.51,.45)
  block(cloth,7.42,-2.04,-32+s*3.3,.06,3.89,.94)
  block(brass,7.48,-1.85,-32+s*3.3,.04,1.62,.081)
  block(brass,7.48,-1.47,-32+s*3.3,.04,.083,.56)
 }
 arch(7.23,-1.27,-34.2,7.23,-1.27,-29.8,2.1,.19)
 wheel(-1.63,-32,1.32,rock,.14);wheel(-1.63,-32,1.17,brass,.041)
 wheel(-1.63,-32,.47,brass,.038)
 for(let i=0;i<12;i++){
  const a=PI*i/6
  wheel(-1.63+.82*Math.cos(a),-32+.82*Math.sin(a),.235,brass,.029)
  line(env,brass,[7.4,-1.63,-32],[7.4,-1.63+1.2*Math.cos(a+.26),-32+1.2*Math.sin(a+.26)],.022)
 }
 block(brass,7.6,-1.65,-32,.065,1.4,.125)
 block(brass,7.6,-1.41,-32,.065,.123,.92)
 lamp(8.3,-1.97,-32,0xffad56,12,4)
 solid(11,-32,1.96,3.48,-4.5,-3.16)
 for(const [y,w,h,d,m] of [[-4.35,2.1,.3,3.67,rock],[-3.87,1.74,.86,3.16,stone],[-3.33,1.96,.33,3.48,rock]]){
  block(m,11,y,-32,w,h,d)
 }
 for(const z of [-33.12,-30.88])block(brass,11,-3.68,z,2.01,1.11,.117)
 block(brass,11,-3.13,-32,.146,.082,1.8)
 block(brass,11,-3.13,-32.4,.97,.082,.15)
 for(const x of [10.41,11.59])candles(x,-33.4,-3.15,5)
 lamp(11,-2.82,-32,0xff9e38,29)
 lamp(15,-1.12,-32,0x68bcff,46,9)
 for(const x of [10,12])for(const z of [-33.6,-30.4])line(env,iron,[x,-3.27,z],[x+(x-11),1.1,z+(z+32)*.54],.037)
}
