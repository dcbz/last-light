// Static details join the room batches. The choir bell has its own pivot.
import * as T from './three.js'
import {group,mesh,box,line,cyl,PI,compact} from './scene.js'
import {treads,floorY} from './abbessberg.js'

export function vaultWorks(scene,g,{solid,wood,blocks,dark,brass,iron,slates,gilt,velvet,flame,salt,tombstone,arch,light,ring,candle,votives}){
 // Each course has its own projecting lip, with strips of the runner
 // wrapped over both the riser and tread on the dry processional way.
 for(const {x,z,w,d,h,rise} of treads){
  // Stop the slate riser at the underside of the cap. Only the brick
  // surface can occupy the walking plane, including in reflections.
  const cap=.062
  solid(g,slates,x,h-(rise+cap)*.5,z,2*w-cap,rise-cap,2*d-cap)
  solid(g,blocks,x,h-cap*.5,z,2*w,cap,2*d)
  if(x===11){
   for(const [u,r,m] of [[0,.78,velvet],[-.72,.025,gilt],[.72,.025,gilt]]){
    box(g,m,x+u,h+(u?.009:.004),z,2*r,.008,2*d+.016)
    for(const s of [-1,1])box(g,m,x+u,h-rise*.5,z+s*(d+(u?.011:.005)),2*r,rise,.009)
   }
  }
 }
 const y=floorY(11,-12)
 for(const z of [-16,-12,-8]){
  const p=group(g,11,y+.02,z)
  ring(p,gilt,0,0,0,.34,.016).rotation.x=PI/2
  for(let i=0;i<8;i++){
   const ray=group(p);ray.rotation.y=i*PI/4
   box(ray,brass,0,0,.3,.053,.016,i%2?.34:.68)
  }
 }
 // Paired vigil lights at the piers lead the eye down the nave.
 for(const x of [7,15])for(const z of [-16,-11,-6]){
  const s=x===7?1:-1
  solid(g,slates,x+s*.38,.99,z,.44,.19,.76)
  for(let i=-2;i<=2;i++)candle(g,x+s*.48,1.08,z+i*.121,.28+.12*Math.cos(i*2))
  light(x+s*.91,1.67,z,4,4.5,0xff9a37)
 }
 // A two-sided organ loft spans the stone choir screen. The flue mouths
 // face the nave, and the timber trunks and wind chests face the stalls.
 for(const [x,w] of [[5.5,7],[16.5,7],[26,6],[35.5,5]]){
  const choir=x>20
  const p=group(g,x,0,16)
  for(const s of [-1,1]){
   for(const side of [-1,1]){
    const u=(w/2-.2)*side
    solid(p,blocks,u,2.02,.34*s,.39,4.04,.34)
    for(const h of [.4,2.95,3.78])solid(p,slates,u,h,.34*s,.55,.21,.49)
   }
   const count=choir?2:3
   for(let i=0;i<count;i++){
    const u=(i-(count-1)/2)*(w-.7)/count
    const a=(w-.88)/count*.5
    arch(p,u-a,2.38,.38*s,u+a,.38*s,1.06,.13)
    for(const side of [-1,1])cyl(p,tombstone,u+side*a,1.51,.38*s,.087,.13,1.8,7)
    solid(p,slates,u,.68,.39*s,2*a,.18,.49)
    if(choir){
     for(const h of [1.15,1.7,2.25]){
      solid(p,wood,u,h,.39*s,1.45,.1,.27)
      for(let k=-2;k<=2;k++)candle(p,u+k*.24,h+.05,.47*s,.13+.1*Math.sin(k*3+h))
     }
    }else{
     for(const side of [-1,1])line(p,wood,[u+side*(a-.12),.81,.369*s],[u-side*(a-.12),2.29,.369*s],.075)
    }
   }
   light(x,2,16+s*1.46,choir?26:12,8,choir?0xff933e:0x6ec5eb,!choir)
  }
 }
 arch(g,29,2.86,16,33,16,1.6,.25)
 solid(g,wood,30.5,4.44,16,15,.34,1.92)
 for(const s of [-1,1]){
  solid(g,brass,30.5,4.62,16+s*.94,15,.085,.092)
  for(let i=0;i<19;i++)solid(g,wood,23.3+i*.8,4.17,16+s*.55,.18,.24,.92)
 }
 for(const x of [26,35.5]){
  const p=group(g,x,4.6,16)
  solid(p,wood,0,1.19,.32,4.4,2.38,.75)
  for(const v of [.21,2.25])solid(p,brass,0,v,.72,4.4,.1,.085)
  for(let j=-2;j<=2;j++){
   solid(p,wood,j*.85,1.22,.755,.105,2.34,.145)
   for(const h of [.44,1.97])box(p,brass,j*.85,h,.84,.13,.12,.05)
  }
  for(let i=-7;i<=7;i++){
   const u=i*.278,h=2.07+2.04*(1-Math.abs(i)/7)+.28*Math.cos(i*2)
   cyl(p,iron,u,h*.5,-.33,.126,.126,h,10)
   for(const v of [.48,h-.08])cyl(p,gilt,u,v,-.33,.136,.136,.113,10)
   box(p,dark,u,.69,-.453,.155,.21,.021)
   box(p,brass,u,.8,-.47,.18,.05,.046)
  }
  for(const s of [-1,1]){
   solid(p,wood,s*2.2,1.38,0,.19,2.76,1.5)
   line(p,brass,[s*2.12,2.58,-.577],[0,4.43,-.577],.061)
  }
  for(const v of [.22,1.26])box(p,brass,0,v,-.52,4.55,.087,.084)
  light(x,6.1,14.44,34,9,0xffb258)
 }
 // A hanging bell under the gallery's central crest.
 const b=group(g,30.95,5.14,16)
 solid(b,wood,0,2.51,0,5.2,.24,.36)
 for(const s of [-1,1])solid(b,wood,s*1.93,1,0,.2,3.2,.4)
 arch(b,-1.93,2.5,0,1.93,0,1.66,.19)
 const axle=group(scene,30.95,7.52,16)
 const casting=group(axle,0,-2.38,0)
 cyl(casting,brass,0,1.89,0,.077,.077,1.19)
 cyl(casting,iron,0,-.03,0,.08,.08,.65)
 cyl(casting,gilt,0,-.32,0,.15,.11,.22)
 mesh(casting,new T.LatheGeometry([[1,0],[1.04,.12],[.84,.31],[.66,1.09],[.53,1.32],[.05,1.44]].map(a=>new T.Vector2(...a)),24),brass)
 ring(casting,gilt,0,.175,0,.984,.046).rotation.x=PI/2
 compact(casting)
 const backlight=light(31,6.3,17.63,22,9,0xffc362)
 light(31,6.3,14.37,28,9,0xffc362)
 let start
 scene.userData.choirBell=(ringing,t)=>{
  if(!ringing)start=undefined
  else start??=t
  const age=ringing?Math.max(0,t-start):0
  axle.rotation.x=.54*Math.sin(age*3.6)*Math.exp(-age*.49)
  backlight.p=22+55*Math.abs(axle.rotation.x)
 }

 // The ferry winch lifts the cargo clear of the flooded aisle. The
 // loose end is fixed above head height, clear of the station below.
 for(const x of [26,32]){
  const p=group(g,x,0,-3.5)
  solid(p,wood,0,5.72,2.45,.31,.34,5.19)
  line(p,wood,[0,3.25,5],[0,5.62,1.65],.139,.139,6)
  for(const a of [-1,1]){
   line(p,iron,[0,5.6,a*.25],[0,3.28,a*.25],.023)
   ring(p,brass,a*.09,3.28,0,.244,.035).rotation.y=PI/2
   line(p,iron,[0,3.14,a*.23],[0,2.79,0],.033)
  }
  mesh(p,new T.TorusGeometry(.184,.042,6,14,PI*1.45),iron,0,2.64,0).rotation.z=PI*.5
 }
 // Maintenance galleries, supported by raking braces. One runs along
 // the pump race and one overlooks the rescue cage from the west wall.
 for(const [x,z,length,deck] of [[2.34,16,27,4.18],[38.34,15.9,27,4.82]]){
  const p=group(g,x,deck,z)
  for(let i=0;i<6;i++)solid(p,wood,.18+.35*i,0,0,.338,.15,length)
  for(const dx of [.1,2]){
   solid(p,wood,dx,-.17,0,.21,.32,length)
   for(const h of [.46,.94])solid(p,iron,dx,h,0,.08,.097,length)
  }
  for(let i=-6;i<=6;i++){
   const v=i*2.14
   solid(p,wood,2,.47,v,.126,1.1,.126)
   solid(p,wood,1.05,-.29,v,2.16,.21,.18)
   line(p,wood,[0,-1.42,v],[1.95,-.29,v],.125,.125,6)
   if(i%3===0){
    line(p,iron,[2,.31,v],[2,3.33,v],.03)
    cyl(p,flame,2,.65,v,.093,.093,.38,8)
    for(const h of [.41,.88])cyl(p,brass,2,h,v,.16,.18,.097,8)
    light(x+2.18,deck+.66,z+v,13,8,0xff9f42)
   }
  }
 }
 // Riveted copper feed mains turn into the pump housings.
 for(const x of [8.98,13.02]){
  const p=group(g,x,5.5,15.5)
  line(p,iron,[0,0,-12.97],[0,0,13.95],.23)
  for(let i=-6;i<=6;i++)line(p,brass,[0,0,2*i],[0,0,2*i+.12],.31)
  for(const s of [-1,1]){
   const z=7.5*s
   line(p,iron,[0,.06,z],[0,-5.5,z],.24)
   for(const h of [0,-1,-3.9,-5.28])cyl(p,brass,0,h,z,.32,.32,.148)
  }
 }
 // A vein of rock salt breaks through the back wall behind the mine
 // timbers. The largest growths occupy the unused corners of the room.
 for(const s of [-1,1]){
  const p=group(g,29+s*6.36,0,-31.36)
  for(let i=0;i<11;i++){
   const shard=mesh(p,new T.DodecahedronGeometry(1),slates,1.4*Math.cos(i*9),.25+.72*Math.sin(i*3),.12)
   shard.scale.set(.47+.36*Math.cos(i),.9+.36*Math.cos(2*i),.51)
   shard.rotation.set(.24,i,i*1.62)
  }
  for(let i=0;i<29;i++){
   const h=.48+2.37*(.5+.5*Math.sin(i*1.73))**2
   const r=.115+.144*Math.sin(i*4.6)**2
   const q=group(p,1.54*Math.cos(7*i),-.1,.35+.16*Math.cos(i*4))
   q.rotation.z=.43*Math.sin(3*i)
   q.rotation.y=i*1.54
   cyl(q,salt,0,h*.5,0,r*.83,r,h,5)
   cyl(q,salt,0,h+.22,0,.005,r*.83,.44,5)
  }
  light(29+s*6.36,1.16,-30.32,23,8,0x42ffe8,true)
 }
 // Ore buckets suspended from an overhead travelling trolley.
 for(const [x,z,h] of [[22.4,-20,3.2],[35.8,-23.8,3.84],[55,24,3.27]]){
  const p=group(g,x,h,z),top=z>0?9.77:7.33
  solid(p,wood,0,top-h,0,4.62,.31,.29)
  line(p,iron,[0,1.6,0],[0,top-h,0],.039)
  for(const s of [-1,1])line(p,iron,[0,1.6,0],[.7*s,.88,0],.035)
  cyl(p,wood,0,.46,0,.74,.54,.92,14)
  for(const y of [.1,.75,.89])cyl(p,iron,0,y,0,.58+.2*y,.58+.2*y,.068,14)
 }
}
