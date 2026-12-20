import {garlands,skyline} from './scenery.js'
import * as T from './three.js'
import {V,PI,mesh,cyl,line,oval,pool,glow,lit,std,rand} from './scene.js'
import {walls,portals,cover,floors} from './layout.js'

export const braziers=[[-4,-18.6],[3.35,-20],[11.7,-20.62],[16,-16.8]]

export function wings({env,fx,block,support,stone,rock,wood,cloth,brass,iron,floor,arch,candles,colliders}){
 const cold=lit(0x94c6eb),ember=lit(0xff8531),bone=std(0x918274),bark=wood.clone(),rust=std(0x41211f)
 bark.color.setHex(0x604636);bark.roughness=.96
 const coldGlow=(x,y,z,r)=>glow(fx,x,y,z,0x6d9ed3,r,r,.36)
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
   for(let y of [.26,h-.19])piece(a,y,0,.48,.35,1.17,rock)
   if(!dark)for(let side of [-1,1]){
    const u=a+s*.41,X=x+(across?u:side*.64),Z=z+(across?side*.64:u)
    cyl(env,iron,X,2.02,Z,.124,.096,.7,8)
    for(const y of [2.35,2.75])cyl(env,brass,X,y,Z,.129,.134,.062,8)
    for(let j=0;j<4;j++)cyl(env,iron,X+.101*Math.cos(j*PI/2),2.55,Z+.101*Math.sin(j*PI/2),.012,.012,.405,5)
    cyl(env,iron,X,2.84,Z,.012,.156,.161,6)
    piece(a+s*.41,1.96,side*.46,.1,.189,.49,iron)
    cyl(env,z===-15||z===-12?ember:cold,X,2.53,Z,.078,.097,.43,8)
    glow(fx,X,2.53,Z,z===-15||z===-12?0xff7a1b:0x80caff,1.7,2.4,.7)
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
   block(m,x,a*h,z,w*2*r,k*h,d*2*r)
  }
  for(const s of [-1,1]){
   for(let j=-1;j<=1;j++){
    const X=x+(w>d?w*j*.51:s*w*.842),Z=z+(w>d?s*d*.842:d*j*.51)
    block(iron,X,h*.53,Z,w>d?.33:.05,h*.35,w>d?.055:.33)
    block(brass,X,h*.53,Z,w>d?.037:.08,h*.27,w>d?.08:.037)
    block(brass,X,h*.6,Z,w>d?.19:.089,.048,w>d?.089:.19)
   }
  }
  if(c.kind==='grave')cross(x+.46*w,h,z-.49*d,.76,rock)
  else {
   block(cloth,x,h+.024,z,w>d?.58:w*1.86,.043,w>d?d*1.88:.57)
   candles(x-w*.47,z-d*.44,h+.049,4)
  }
 }
 for(const c of cover){
  const {kind,x,z,w,d,h}=c
  pool(fx,x,z,2*w+2.4,2*d+2.4,0,.9)
  if(kind==='tomb'||kind==='grave')tomb(c)
  if(kind==='pier'){
   cyl(env,rock,x,h/2,z,w*.74,w*.86,h,10)
   for(const [y,r,dy] of [[.18,1,.36],[.43,.94,.17],[1.5,.87,.12],[h-.53,.87,.21],[h-.19,1.12,.4]]){
    block(rock,x,y,z,w*2*r,dy,d*2*r)
   }
   for(let i=0;i<6;i++)cyl(env,stone,x+w*.74*Math.cos(i*PI/3),h/2,z+w*.74*Math.sin(i*PI/3),.089,.11,h-.82,8)
  }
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
 // A roofless court with a dead, forked yew in a ruined stone font.
 const x=16.7,z=-2.4
 for(const [y,r,H] of [[.145,2.04,.29],[.36,1.8,.18],[.76,1.51,.74],[1.1,1.72,.19]])
  cyl(env,rock,x,y,z,r,r+.06,H,12)
 cyl(env,bark,x,1.23,z,1.59,1.58,.12,12)
 colliders.push({x,z,w:.41,d:.41,h:8.7,kind:'trunk'})
 const trunk=[new V(x,1.18,z),new V(x+.19,2.86,z-.1),new V(x-.31,4.43,z+.14),new V(x+.21,5.96,z),new V(x-.13,7.42,z+.18),new V(x+.27,9.14,z+.49)]
 const tips=[]
 function twig(a,dir,r,n){
  const b=a.clone().add(dir)
  line(env,bark,a.toArray(),b.toArray(),r,r*.64,6)
  if(!n){tips.push(b);return}
  for(let i of [-1,1]){
   const v=dir.clone().applyAxisAngle(new V(0,1,0),i*rand(.38,1.24)).multiplyScalar(rand(.47,.83))
   v.y+=rand(-.39,.57)
   twig(b,v,r*.58,n-1)
  }
 }
 for(let i=0;i<5;i++){
  line(env,bark,trunk[i].toArray(),trunk[i+1].toArray(),.51-.093*i,.413-.092*i,9)
  for(let j=0;j<3;j++){
   const a=i*1.78+j*2.094,r=rand(1.18,1.91)
   if(i)twig(trunk[i],new V(r*Math.cos(a),rand(.33,1.63),r*Math.sin(a)),.23-i*.036,3)
   else line(env,bark,[x,1.98,z],[x+Math.cos(a)*1.46,1.24,z+Math.sin(a)*1.46],.32,.049)
  }
 }
 for(let i=1;i<5;i++){
  const r=.52-i*.092
  oval(env,bark,...trunk[i].toArray(),r,r*1.14,r)
 }
 for(let i=0;i<21;i++){
  const a=rand(0,PI*2),r=rand(1.12,1.55)
  const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,h=rand(.095,.33)
  cyl(env,bone,X,1.29+h*.5,Z,.044,.05,h,6)
  oval(env,ember,X,1.326+h,Z,.025,.061,.026)
 }
 glow(fx,x,1.55,z,0xff621b,4.5,1.56,.41)
 for(let X of [12.65,20.7]){
  const s=X<16?-1:1
  support(rock,X+s*1.21,6.22,-2.45,3.31,.46,18.96)
  support(rock,X,5.93,-2.48,.68,.4,18.84)
  for(const [a,b] of [[-11.9,-9],[-9,-.5],[-.5,2.3],[2.3,6.9]])
   arch(X,3.58,a,X,3.58,b,2.37,.2)
 }
 for(const Z of [-10,4.5]){
  block(wood,16.7,6.24,Z,12.52,.44,.44)
  for(const X of [14.2,17.8,19.3])line(env,iron,[X,6.08,Z],[X,rand(3.12,5.13),Z],.019)
 }
 for(let i=0;i<7;i++){
  const Z=-10.1+2.54*i,h=rand(6.9,9.54)
  if(Z>2.6)continue
  block(rock,22.67,h/2,Z,.72,h,.68)
  cyl(env,rock,22.67,h+.73,Z,.03,.48,1.66,6)
  if(i%2===1&&Z<1.2){cross(22.48,1.76,Z+1.28,2.05,brass);coldGlow(22.14,3.13,Z+1.28,2.7)}
 }
 for(let i=0;i<105;i++){
  const X=rand(10.5,22.6),Z=rand(-11.6,6.56),r=rand(.024,.177)
  let a=mesh(env,new T.IcosahedronGeometry(r,0),i%3?rock:rust,X,.031,Z);a.scale.y=.32;a.rotation.y=rand(-3,3)
 }
 garlands(env,tips)
 skyline(env)
 // Low rib vault, burial recesses and chains distinguish the crypt.
 support(rock,5.75,5.89,-20,26.51,.6,10.2);support(rock,16,5.26,-13.5,4.2,.29,3)
 for(const X of [-6.89,-1,7,14.65,18.5]){
  arch(X,3.16,-22.64,X,3.16,-17.35,2.32,.224)
  block(rock,X,5.57,-20,.52,.39,9.81)
 }
 for(let Z of [-22.64,-17.35]){
  for(let [a,b] of [[-7.2,-1],[-1,7],[7,14.65],[14.65,18.7]])arch(a,3.05,Z,b,3.05,Z,2.44,.237)
 }
 for(let i=0;i<10;i++){
  const X=-5.88+i*2.51
  block(rock,X,2.47,-24.49,2.33,4.94,.41)
  for(let j=0;j<4;j++){
   const y=.63+j*1.06
   block(iron,X,y,-24.245,2.07,.82,.12)
   block(rock,X,y-.434,-24.16,2.25,.16,.42)
   if((i+j)%4){
    block(wood,X,y-.045,-24.06,1.9,.55,.36)
    for(let k of [-1,1])block(iron,X+k*.64,y-.045,-23.87,.118,.57,.06)
    block(brass,X,y-.032,-23.858,.055,.36,.033)
    block(brass,X,y+.043,-23.858,.245,.05,.033)
   }else for(let j=0;j<6;j++){
    const xx=X-.81+j*.31
    const yy=y-.139+rand(-.022,.026)
    const cranium=mesh(env,new T.IcosahedronGeometry(.123,1),bone,xx,yy,-24.015)
    cranium.scale.set(.91,1.02,1.09)
    cyl(env,bone,xx,yy-.108,-23.974,.085,.06,.128,7)
    for(let k of [-1,1]){
     const eye=mesh(env,new T.IcosahedronGeometry(.036,0),iron,xx+k*.046,yy-.016,-23.9)
     eye.scale.y=1.16;eye.rotation.z=k*.26
    }
    cyl(env,iron,xx,yy-.069,-23.889,.006,.023,.04,4)
   }
  }
  if(i%2===0)candles(X,-23.64,0,6)
 }
 colliders.push({x:5.75,z:-24.25,w:13.25,d:.39,h:5,kind:'niches'})
 for(const [X,Z] of braziers){
  for(let k of [-1,1])line(env,iron,[X+.39*k,5.66,Z],[X,3.55,Z],.021)
  cyl(env,iron,X,3.42,Z,.37,.23,.23,9)
  cyl(env,ember,X,3.56,Z,.289,.23,.084,9);glow(fx,X,3.61,Z,0xff7119,3,2,.72)
 }
}
