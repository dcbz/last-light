import {clockmakersRow} from './vesper-street.js'
import {yew} from './yew.js'
import {pier,archivolt} from './masonry.js'
import {garlands,skyline} from './scenery.js'
import * as T from './three.js'
import {PI,mesh,cyl,line,pool,glow,lit,rand,limestone,hardware} from './scene.js'
import {walls,portals,cover,floors,courtX,courtBays,cryptX,cryptZ} from './layout.js'

export const braziers=[[-4,-18.6],[3.35,-20],[11.7,-20.62],[16,-16.8]]

export function wings({taper,skull,lights,env,fx,block,support,stone,rock,wood,cloth,brass,iron,floor,arch,candles,colliders}){
 const ember=lit(0xff8531),rust=hardware(0x794d36)
 const cap=limestone(0xe7dfce),tombstone=limestone(0xa1a09b)
 for(const [x,z,X,Z] of floors.slice(1,6))block(floor,(x+X)/2,-.13,(z+Z)/2,X-x+.12,.25,Z-z+.12)
 // Wall sections share their exact bounds with the bullet and sight tests.
 for(const c of walls){
  const {x,z,w,d,h,base}=c
  if(z===15&&x===0){
   // Keep the south boundary solid for navigation. The opening is the
   // extraction trigger, with the churchyard visible through it.
   for(const s of [-1,1])block(stone,6.6*s,h/2,z,6.8,h,d*2)
   block(stone,0,(h+5.4)/2,z,6.4,h-5.4,d*2)
  }else block(stone,x,(h+base)/2,z,w*2,h-base,d*2)
  if(!base&&h<10){
   for(const y of [.25,1.05,h-.37])block(rock,x,y,z,w*2+.18,y===.25?.48:.17,d*2+.18)
  }
 }
 colliders.push(...walls,...cover)
 for(const {x,z,across,width,h} of portals){
  const piece=(u,y,offset,w,H,d,m)=>block(m,x+(across?u:offset),y,z+(across?offset:u),across?w:d,H,across?d:w)
  const dark=x>=19
  for(const s of [-1,1]){
   const a=s*(width/2+.07)
   piece(a,h/2,0,.31,h,.96,rock)
   colliders.push({kind:'jamb',x:x+(across?a:0),z:z+(across?0:a),w:across?.22:.56,d:across?.56:.22,h})
   for(let y of [.26,h-.19])piece(a,y,0,.48,.35,1.17,rock)
   if(!dark)for(let side of [-1,1]){
    const u=a+s*.41,X=x+(across?u:side*.64),Z=z+(across?side*.64:u)
    cyl(env,iron,X,2.02,Z,.124,.096,.7,8)
    for(const y of [2.35,2.75])cyl(env,brass,X,y,Z,.129,.134,.062,8)
    for(let j=0;j<4;j++)cyl(env,iron,X+.101*Math.cos(j*PI/2),2.55,Z+.101*Math.sin(j*PI/2),.012,.012,.405,5)
    cyl(env,iron,X,2.84,Z,.012,.156,.161,6)
    piece(a+s*.41,1.96,side*.46,.1,.189,.49,iron)
    const warm=z===-15||z===-12,nx=across?0:side,nz=across?side:0
    lights.push({x:X+.24*nx,y:2.54,z:Z+.24*nz,p:warm?7.8:6.6,r:6.7,
     color:warm?0xff9345:0x79b7ed,flame:[X,2.37,Z,.52,warm?0:1]})
   }
  }
  piece(0,h+.09,0,width+.65,.21,1.04,rock)
  for(const side of [-1,1]){
   const X=x+(across?0:side*.39),Z=z+(across?side*.39:0),r=width/2
   arch(X-(across?r:0),h,Z-(across?0:r),X+(across?r:0),h,Z+(across?0:r),1.55,.155)
   piece(0,h+.78,side*.37,.083,.95,.12,brass);piece(0,h+.91,side*.37,.52,.084,.12,brass)
  }
 }
 function cross(x,y,z,size,material=iron){
  block(material,x,y+size*.5,z,size*.12,size,size*.13)
  block(material,x,y+size*.706,z,size*.65,size*.119,size*.13)
 }
 function tomb(c){
  const {x,z,w,d,h}=c
  for(const [a,k,r,m] of [[.09,.18,1,rock],[.23,.105,.94,stone],[.55,.55,.83,rock],[.828,.084,.94,stone],[.925,.105,1,rock],[.988,.043,.93,stone]]){
   block(m===rock?cap:tombstone,x,a*h,z,w*2*r,k*h,d*2*r)
  }
  for(const s of [-1,1]){
   for(let j=-1;j<=1;j++){
    const X=x+(w>d?w*j*.51:s*w*.842),Z=z+(w>d?s*d*.842:d*j*.51)
    block(iron,X,h*.53,Z,w>d?.33:.05,h*.35,w>d?.055:.33)
    block(brass,X,h*.53,Z,w>d?.037:.08,h*.27,w>d?.08:.037)
    block(brass,X,h*.6,Z,w>d?.19:.089,.048,w>d?.089:.19)
   }
  }
  if(c.kind==='grave')cross(x+.46*w,h,z-.49*d,.76,cap)
  else {
   block(cloth,x,h+.024,z,w>d?.58:w*1.86,.043,w>d?d*1.88:.57)
   candles(x-w*.47,z-d*.44,h+.049,4)
  }
 }
 clockmakersRow({scene:env.parent,block,lights,stone,rock,wood,brass,iron,floor,cloth,cover})
 // Library galleries and the observatory. The two rooms have different
 // roof heights and the main arches follow the traversable aisles.
 for(const [l,t,r,b] of floors.slice(-2)){
  block(floor,(l+r)/2,-.13,(t+b)/2,r-l,.26,b-t)
  support(rock,(l+r)/2,t===-24?8.14:9.14,(t+b)/2,r-l,.28,b-t)
 }
 const glass=lit(0x80dfff),sun=lit(0xffb558)
 glass.color.multiplyScalar(3);sun.color.multiplyScalar(3)
 for(const x of [60,66,74,80]){
  archivolt(env,rock,x,3.15,-5,x,3,5.81,.21)
  for(const z of [-5,3]){
   block(cloth,x,4.3,z+.6,1.15,3.52,.05)
   block(brass,x,4.3,z+.64,.06,2.7,.04)
   block(brass,x,4.7,z+.64,.84,.06,.04)
  }
 }
 for(const x of [59,65,72,79,83])for(const z of [-17,-1]){
  const y=z===-1?4.45:3.65,cold=z===-1
  line(env,iron,[x,y,z],[x,cold?9:8,z],.03)
  cyl(env,brass,x,y,z,.37,.12,.26)
  cyl(env,cold?glass:sun,x,y+.27,z,.22,.31,.34)
  lights.push({x,y:y-.1,z,p:cold?48:39,r:11,color:cold?0x82caff:0xffb36a,flame:[x,y,z,.72,+cold]})
  glow(fx,x,y+.18,z,cold?0x79caff:0xff9947,2.5,2.5,.5)
 }
 // Brass armillary suspended over a floor inlay.
 for(let i=0;i<5;i++){
  const ring=mesh(env,new T.TorusGeometry(2.3+i*.17,.043,6,64),brass,70,5.5,-1)
  ring.rotation.set(.61*i,i*.39,0)
  mesh(env,new T.TorusGeometry(2.3+i*.17,.024,5,64),brass,70,.018,-1).rotation.x=PI/2
 }
 line(env,iron,[70,5.5,-1],[70,9,-1],.08)
 mesh(env,new T.IcosahedronGeometry(.51,2),glass,70,5.5,-1)
 glow(fx,70,5.5,-1,0x6cdcff,5,5,.74)
 const bindings=[cloth,wood,iron,rock]
 for(const c of cover){
  const {kind,x,z,w,d,h}=c
  pool(fx,x,z,2*w+2.4,2*d+2.4,0,.9)
  if(kind==='shelf'){
   block(wood,x,h/2,z,.62,h,2*d)
   for(const s of [-1,1])block(wood,x,h/2,z+s*(d-.09),w*2,h,.18)
   for(let i=0;i<=6;i++){
    const y=.18+i*.67
    block(wood,x,y,z,w*2+.08,.12,d*2)
    if(i===6)continue
    for(let j=0;j<16;j++){
     const k=i*16+j+x,hh=.34+.18*Math.cos(k*21)**2
     block(bindings[k%4],x,y+.065+hh/2,z-1.93+j*.256,1.045,hh,.238)
    }
    for(const s of [-1,1])block(brass,x+s*.566,y,z,.042,.04,2*d)
   }
  }
  if(kind==='tomb'||kind==='grave')tomb(c)
  if(kind==='pier')pier(env,block,stone,rock,c,x>23||z< -15?3.08:3.58)
  if(kind==='screen'){
   block(stone,x,h*.5,z,w*2,h,2*d)
   for(let y of [.22,.62,h-.26,h])block(rock,x,y,z,w*2+.24,.18,d*2+.22)
   for(let s of [-1,1]){
    block(rock,x,h*.5,z+s*(d-.2),w*2+.31,h+.18,.45)
    const X=x+s*(w+.022)
    block(cloth,X,h*.64,z,.05,h*.65,1.64)
    for(let k of [-1,1])block(brass,X+s*.035,h*.64,z+k*.72,.028,h*.64,.031)
    block(brass,X+s*.044,h*.666,z,.046,1.28,.085)
    block(brass,X+s*.044,h*.73,z,.046,.083,.76)
    for(let j=0;j<7;j++)block(wood,x+.21*s,h+.18+Math.sin(j*1.54)*.12,z-d+.44+j*(2*d-.86)/6,.18,.39,.33)
   }
  }
  if(kind==='shrine'){
   block(rock,x,h*.23,z,2*w,h*.46,2*d)
   block(stone,x,h*.68,z,w*1.28,h*.57,d*1.43)
   block(rock,x,h*.96,z,w*1.5,.21,d*1.6)
   block(rock,x,h*.46,z,2*w,.18,d*2)
   for(const s of [-1,1]){
    const Z=z+s*d*.73
    block(cloth,x,h*.69,Z,w*.82,h*.51,.055)
    cross(x,h*.53,Z+s*.05,h*.35,brass)
    for(const k of [-1,1]){
     cyl(env,rock,x+k*w*.61,h*.7,Z,.13,.18,h*.49,10)
     candles(x+k*w*.81,z+s*d*.56,h*.46+.1,4)
    }
   }
   cross(x,h,z,1.32,iron)
   for(let s of [-1,1])cyl(env,rock,x+s*w*.62,h+.34,z,.014,.172,.8,8)
  }
 }
 const tips=yew({env,taper,rock,stone,brass,iron,colliders,lights})
 for(const X of courtX){
  const s=X<16?-1:1
  support(rock,X+s*1.21,6.22,-2.45,3.31,.46,18.96)
  support(rock,X,5.93,-2.48,.68,.4,18.84)
  const wall=X<16?10.33:22.66
  for(const [i,z] of courtBays.entries()){
   if(i){
    const a=courtBays[i-1]
    arch(X,3.58,a,X,3.58,z,2.37,.21)
    archivolt(env,stone,X,3.58,a,X,z,2.37,.212)
    for(const t of [.25,.5,.75])block(rock,X,6.58,a+t*(z-a),.47,.33,.59)
   }
   if(!i||i===courtBays.length-1)continue
   arch(X,3.58,z,wall,3.58,z,1.96,.135)
   block(rock,wall,3.53,z,.47,.37,.66)
   block(stone,X,6.73,z,.67,.81,.67)
   cyl(env,rock,X,7.4,z,.025,.48,.82,8)
  }
 }
 for(const Z of [-10,4.5]){
  block(wood,16.7,6.24,Z,12.52,.44,.44)
  for(const X of [14.2,17.8,19.3])line(env,iron,[X,6.08,Z],[X,rand(3.12,5.13),Z],.019)
 }
 for(const [i,Z] of courtBays.slice(1,3).entries()){
  const h=8.1+(i%2)*1.05
  colliders.push({x:22.67,z:Z,w:.36,d:.34,h,kind:'buttress'})
  block(rock,22.67,h/2,Z,.72,h,.68)
  cyl(env,rock,22.67,h+.73,Z,.03,.48,1.66,6)
  if(i%2===1&&Z<1.2){cross(22.48,1.76,Z+1.28,2.05,brass)}
 }
 for(let i=0;i<105;i++){
  const X=rand(10.5,22.6),Z=rand(-11.6,6.56),r=rand(.024,.177)
  let a=mesh(env,new T.IcosahedronGeometry(r,0),i%3?rock:rust,X,.031,Z);a.scale.y=.32;a.rotation.y=rand(-3,3)
 }
 garlands(env,tips)
 skyline(env)
 // Low rib vault, burial recesses and chains distinguish the crypt.
 support(rock,5.75,5.89,-20,26.51,.6,10.2);support(rock,16,5.26,-13.5,4.2,.29,3)
 for(const X of cryptX){
  arch(X,3.08,cryptZ[0],X,3.08,cryptZ[1],2.4,.224)
  block(rock,X,5.57,-20,.52,.39,9.81)
 }
 for(const Z of cryptZ)for(let i=1;i<cryptX.length;i++){
  const a=cryptX[i-1],b=cryptX[i]
  arch(a,3.08,Z,b,3.08,Z,2.4,.237)
  arch(a,3.08,Z,b,3.08,Z===cryptZ[0]?cryptZ[1]:cryptZ[0],2.45,.108)
 }
 for(let i=0;i<10;i++){
  const X=-5.88+i*2.51
  block(rock,X,2.47,-24.49,2.33,4.94,.41)
  for(let j=0;j<4;j++){
   const y=.63+j*1.06
   block(stone,X,y,-24.245,2.07,.82,.12)
   block(iron,X,y-.376,-23.837,2.24,.031,.028)
   for(const side of [-1,1])block(rock,X+side*1.079,y,-24.074,.12,.87,.49)
   block(rock,X,y-.434,-24.12,2.25,.16,.55)
   if((i+j)%4){
    block(wood,X,y-.045,-24.06,1.9,.55,.36)
    for(let k of [-1,1])block(iron,X+k*.64,y-.045,-23.87,.118,.57,.06)
    block(brass,X,y-.032,-23.858,.055,.36,.033)
    block(brass,X,y+.043,-23.858,.245,.05,.033)
   }else for(let j=0;j<6;j++){
    const phase=i*13+y*7+j*2.17
    skull(X-.78+j*.31,y-.354,-24.036+.02*Math.cos(phase),0,phase)
   }
  }
  if(i%2===0)candles(X,-23.64,0,6)
 }
 colliders.push({x:5.75,z:-24.25,w:13.25,d:.39,h:5,kind:'niches'})
 for(const [X,Z] of braziers){
  for(let k of [-1,1])line(env,iron,[X+.39*k,5.66,Z],[X,3.55,Z],.021)
  cyl(env,iron,X,3.42,Z,.37,.23,.23,9)
  cyl(env,ember,X,3.56,Z,.289,.23,.084,9);glow(fx,X,3.61,Z,0xff8228,1.42,1.12,.29)
 }
}
