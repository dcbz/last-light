import * as T from './three.js'
import {group,mesh,box,line,cyl,lit,std,tex,PI,prop as surface} from './scene.js'
import {print,carpet} from './refuge-art.js'
import {archivolt} from './masonry.js'

const sides=[-1,1]
// The frames sit above head height. The shelving, stalls and kilns below
// are built directly on the footprints used by aim, navigation and cover.
export function interiors(kit,{wine,ivory,ember}){
 const {solid,brass,blocks,slates,dark,wood,light,torch,wick}=kit
 const vestment=std(0xb45955),glass=lit(0xffa29c),coal=lit(0xff5416)
 vestment.map=tex('vestment.webp');vestment.side=T.DoubleSide
 glass.map=tex('rose.png')
 coal.color.multiplyScalar(2)
 const ice=std(0xa6d6ec,.12,.36)
 ice.emissive.setHex(0x16394a)
 const bindings=[0xb18875,0x747e83,0xefcc92].map(color=>surface('binding',color,.68,true))
 const runner=std(0xc4aa8c)
 runner.map=print(512,1024,carpet);runner.normalMap=tex('weave-n.webp',false)
 function shelves(g,w,h,depth,rows,books){
  const pitch=(h-.16)/rows
  solid(g,wood,0,h/2,0,w,h,depth*.56)
  for(const s of sides)solid(g,wood,s*(w/2-.06),h/2,0,.12,h+.01,depth)
  for(let j=0;j<=rows;j++){
   solid(g,wood,0,.05+j*pitch,0,w-.24,.095,depth)
   if(j===rows)break
   const step=(w-.28)/books
   for(let k=0;k<books;k++){
    const key=(k*17+j*31)%29
    if(key===4||key===7)continue
    const height=(pitch-.13)*(.67+key*.011)
    const x=(k+.5-books/2)*step,z=depth*(.94-.09*(key%3)/2)
    box(g,bindings[key%3],x,.1+j*pitch+height/2,0,step*.94,height,z)
    if(key%3===0)box(g,brass,x,.16+j*pitch,0,step*.95,.026,z+.008)
   }
  }
 }
 function prop(g,r,x,z,w,d,h,lift){
  if(r.type===10&&h>3){
   const p=group(g,x,0,z);p.rotation.y=PI/2
   shelves(p,d,h,w,Math.floor(h/.5),24)
   return true
  }
  if(r.type===9){
   const p=group(g,x,0,z),a=Math.max(w,d),b=Math.min(w,d)
   p.rotation.y=w>d?(z>0?0:PI):x>0?PI/2:-PI/2
   solid(p,wood,0,.49,0,a,.14,b)
   solid(p,wood,0,h/2,b/2-.095,a,h,.17)
   solid(p,brass,0,h-.064,b/2-.095,a+.04,.072,.22)
   for(const s of sides){
    solid(p,wood,s*(a/2-.08),.4,0,.16,.8,b)
    cyl(p,brass,s*(a/2-.08),.88,b/2-.1,.015,.12,.38,6)
   }
   for(let j=-2;j<=2;j++)box(p,wine,j*a*.18,h*.73,b/2,a*.154,.4,.043)
   return true
  }
  if(r.type===3){
   const p=group(g,x,0,z);if(d>w)p.rotation.y=PI/2
   const a=Math.max(w,d),b=Math.min(w,d)
   solid(p,slates,0,h/2,0,a,h,b)
   for(const s of sides){
    box(p,coal,0,h*.49,s*b*.5,a*.79,h*.51,.045)
    for(let j=-5;j<=5;j++)box(p,dark,j*a*.069,h*.5,s*(b*.5+.04),.1,h*.64,.069)
    solid(p,blocks,0,h*.86,s*b*.5,a,.17,.15)
   }
   for(let j=-5;j<=5;j++)box(p,ember,j*a*.08,h,0,.096,.05,b*.77)
   for(const side of sides){
    const offset=a*.24*side
    torch(r.x+x+(d>w?0:offset),r.y+lift+h+.025,r.z+z+(d>w?offset:0),1.39)
   }
   light(r.x+x,r.y+lift+h+.4,r.z+z,16,6,0xff5514)
   return true
  }
  if(r.type===4&&h>2){
   for(let j=0;j<2;j++){
    const y=h*j/2
    solid(g,slates,x,y+h*.24,z,w-.12,h*.48,d-.12)
    solid(g,blocks,x,y+h*.5-.09,z,w,.18,d)
    for(const s of sides)box(g,brass,x,y+h*.24,z+s*(d/2-.05),.094,.64,.07)
   }
   return true
  }
  return false
 }
 function frame(g,r){
  const {type,x,y,z}=r
  if(type===7){
   // Wax chapel. The sunburst stands behind the violet lantern, with
   // a clear gap below it for the objective and the far doorway.
   const halo=group(g,0,5.09,-4.56)
   for(const radius of [1.32,1.49,1.56])mesh(halo,new T.TorusGeometry(radius,.037,6,48),brass)
   for(let j=0;j<32;j++){
    const ray=group(halo);ray.rotation.z=j*PI/16
    cyl(ray,j%2?ivory:brass,0,1.83,0,.008,.113,j%2?.65:1.14,5)
   }
   for(const u of [-5.6,-3.1,3.1,5.6]){
    line(g,brass,[u,6.5,-7.6],[u,6.5,7.6],.032)
    for(let j=-3;j<=3;j++){
     const v=1.78*j,h=4.35+.69*Math.cos(j+u)
     line(g,dark,[u,6.5,v],[u,h,v],.015)
     cyl(g,brass,u,h,v,.39,.089,.18,10)
     for(const k of [-1,0,1]){
      const height=k?.42:.67
      cyl(g,ivory,u+.197*k,h+height*.5,v,.069,.088,height,8)
      wick(g,u+.197*k,h+height,v)
     }
    }
   }
   return true
  }
  if(type===9){
   // A processional aisle, with a vaulted choir over the pews.
   box(g,runner,0,.904,0,1.28,.008,7.2)
   for(const s of sides)box(g,brass,s*.628,.91,0,.022,.006,7.2)
   for(const v of [-4,0,4]){
    archivolt(g,blocks,-7.25,3.6,v,7.25,v,4.2,.2)
    for(const s of sides){
     line(g,brass,[s*4,5.72,v],[s*5.68,5.72,v],.04)
     const cloth=new T.PlaneGeometry(1.55,3.44,24,6),p=cloth.attributes.position
     for(let i=0;i<p.count;i++){
      const u=p.getX(i),a=p.getY(i)
      p.setXYZ(i,u,a+(a< -1.69?.56*Math.abs(u):0),.092*Math.sin(16*u+.31*a))
     }
     cloth.computeVertexNormals()
     mesh(g,cloth,vestment,s*4.84,4,v)
    }
   }
   return true
  }
  if(type===10||type===5){
   for(const s of sides){
    // Side galleries above the shelves, or a timber bell loft.
    if(s*r.gallery>0)continue
    const u=5.62*s
    solid(g,wood,u,4.56,0,3.86,.29,15.36)
    for(const h of [4.36,5.53])solid(g,wood,3.74*s,h,0,.19,.15,15.36)
    for(let j=-12;j<=12;j++)cyl(g,brass,3.74*s,5,j*.61,.038,.065,.98,6)
    for(const v of [-5,0,5]){
     line(g,wood,[7.58*s,2.75,v],[4.7*s,4.54,v],.19,.19,6)
     if(s===1)solid(g,wood,0,6.42,v,15.36,.31,.28)
     if(type===5){
      const bell=group(g,2.62*s,5.25,v)
      cyl(bell,dark,0,.91,0,.06,.06,.7)
      cyl(bell,dark,0,.17,0,.35,.58,1.07,20)
      cyl(bell,dark,0,-.44,0,.58,.76,.2,20)
      cyl(bell,dark,0,-.62,0,.12,.13,.32)
     }
    }
    if(type===10)for(const v of [-4.9,0,4.9]){
     const p=group(g,7.24*s,4.7,v);p.rotation.y=PI/2
     shelves(p,4.82,2.9,.68,4,13)
    }
   }
   return true
  }
  if(type===3||type===14){
   // The furnace feeds a suspended casting ladle. The foundry has
   // travelling rails over a fixed stack in place of the ladle.
   for(const s of sides){
    solid(g,dark,2.36*s,6.64,0,.26,.36,15.34)
    for(const v of [-4.4,4.4])solid(g,dark,2.36*s,6.37,v,1.24,.19,.34)
    if(type===3)for(const t of sides)line(g,dark,[2.36*s,6.64,2.36*t],[s,3.86,t],.049)
    for(let j=-6;j<=6;j++)box(g,dark,s*2.36,.012,j*.8,.15,.023,.77)
   }
   if(type===3){
    cyl(g,dark,0,4.18,0,1.47,1.02,1.44,16)
    for(const h of [3.62,4.11,4.78])cyl(g,brass,0,h,0,1.16+.31*(h-3.62),1.16+.31*(h-3.62),.11,16)
    cyl(g,coal,0,3.45,0,.81,.74,.061,16)
    light(x,y+3.12,z,32,8,0xff6319)
   }
   return true
  }
  if(type===4){
   for(const s of sides)for(const t of sides){
    for(let j=0;j<9;j++){
     const h=1.2+1.75*Math.sin(2.6*j)**2
     const shard=cyl(g,ice,s*(6.95+.28*Math.sin(j)),h/2,t*(6.92+.36*Math.cos(j)),.025,.25,h,5)
     shard.rotation.z=.42*Math.sin(j*4)
    }
    light(x+s*6,y+2.32,z+t*5.75,24,8,0x85dfff,true)
    line(g,blocks,[s*7.56,2.8,t*7.56],[s*3.1,5.65,t*3.1],.34)
    line(g,blocks,[s*3.1,5.65,t*3.1],[0,6.1,0],.34)
   }
   return true
  }
  return false
 }
 function bay(face,type,u){
  if(type===10){
   shelves(group(face,u,0,-7.35),3.6,4.24,.59,7,16)
   return true
  }
  if(type===7){
   for(let j=0;j<3;j++){
    const h=1.27+j*1.55
    solid(face,blocks,u,h,-7.43,3.09,.16,.38)
    for(let k=-5;k<=5;k++){
     const height=.24+.61*Math.cos(k*2.3+j+u)**2
     cyl(face,ivory,u+k*.25,h+.08+height/2,-7.38,.077,.094,height,7)
     wick(face,u+k*.25,h+.08+height,-7.38)
    }
   }
   return true
  }
  if(type!==9)return false
  const p=group(face,u,3.36,-7.5)
  cyl(p,dark,0,0,0,1.58,1.58,.12,32).rotation.x=PI/2
  mesh(p,new T.CircleGeometry(1.44,40),glass,0,0,.08)
  for(const radius of [1.42,1.56])mesh(p,new T.TorusGeometry(radius,.055,6,32),brass,0,0,.09)
  for(const s of sides)solid(p,blocks,1.62*s,-.88,0,.21,4.91,.3)
  archivolt(p,blocks,-1.62,1.53,0,1.62,0,1.34,.13)
  return true
 }
 return {frame,prop,bay}
}
