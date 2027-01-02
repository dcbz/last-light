import * as T from './three.js'
import {mesh,line,cyl,std,lit,PI,group} from './scene.js'

import {sconces,ossuaryX,ossuaryZ} from './layout.js'
import {flames} from './fire.js'

export function ossuary({skull,colliders,env,fx,block,support,stone,rock,iron,brass,wood,arch,lights}){
 support(rock,31,5.66,-9,16.12,.48,32.1)
 support(stone,21,5.26,-20,4.12,.42,4.05)
 // Ribbed bays, transverse arches and a lower roof over the crypt link.
 for(const z of ossuaryZ){
  for(const [a,b] of [[23.2,28.35],[28.35,35.25],[35.25,38.8]])
   arch(a,3.08,z,b,3.08,z,2.24,.21)
  block(rock,31,5.34,z,15.82,.32,.47)
  for(const x of [23.44,38.56]){
   block(rock,x,2.66,z,.23,5.32,.69)
   colliders.push({x,z,w:.115,d:.345,h:5.32,kind:'buttress'})
  }
 }
 for(const x of ossuaryX){
  for(const [a,b] of [[-24.7,-19.7],[-19.7,-15],[-15,-12.25],[-12.25,-7.3],[-7.3,-4],[-4,2.1],[2.1,6.72]])
   arch(x,3.07,a,x,3.07,b,2.24,.18)
 }
 // Sealed burial niches. Dirty bone catches the fire through the iron bars.
 const dark=std(0x14100e)
 for(const z of [-21.6,-5.68,-1.08]){
  const x=38.64
  block(dark,x,1.88,z,.1,3.55,2.17)
  for(const side of [-1,1])block(rock,x-.06,1.84,z+side*1.15,.32,3.69,.18)
  for(let row=0;row<4;row++){
   const y=.46+row*.79
   block(rock,x-.085,y,z,.39,.13,2.18)
   for(let j=0;j<6;j++){
    const v=z-.86+.34*j+.026*Math.sin(row+j)
    const phase=row*31+j*1.7+z
    skull(x-.185+.022*Math.cos(phase),y+.065,v,-PI/2,phase)
   }
  }
  colliders.push({x:x-.19,z,w:.22,d:1.24,h:3.72,kind:"niches"})
  for(const d of [-.69,0,.69])cyl(env,iron,x-.395,2,z+d,.024,.024,3.42,6)
  arch(x,3.43,z-1.15,x,3.43,z+1.15,1.25,.156)
 }
 const places=lights.filter(l=>l.flame).map(l=>l.flame),coals=lit(0xff6920)
 const embers=lit(0xcf3911),frame=std(0x42312b,.66,.49)
 frame.emissive.setHex(0x381407)
 coals.color.multiplyScalar(2.85)
 for(const [i,[x,z,dx,dz]] of sconces.entries()){
  const X=x+.43*dx,Z=z+.43*dz,h=1.92+.19*Math.sin(i*13.1)
  block(iron,x,h-.51,z,dx?.105:.22,.8,dx?.22:.105)
  line(env,iron,[x,h-.8,z],[X,h-.43,Z],.045)
  line(env,wood,[X,h-.69,Z],[X,h,Z],.048,.083)
  // An open basket lets the hot bed show between the iron bars even
  // when you look up at the underside from right against the pillar.
  cyl(env,iron,X,h-.218,Z,.123,.067,.124,16)
  cyl(env,brass,X,h-.196,Z,.126,.116,.029,16)
  cyl(env,embers,X,h-.091,Z,.128,.086,.157,14)
  cyl(env,coals,X,h-.025,Z,.125,.121,.057,14)
  for(const [y,r] of [[-.147,.117],[-.035,.153],[.008,.165]]){
   mesh(env,new T.TorusGeometry(r,.012,6,24),frame,X,h+y,Z).rotation.x=PI/2
  }
  for(let j=0;j<12;j++){
   const a=2*PI*j/12,u=Math.cos(a),v=Math.sin(a)
   const pin=(r,y)=>[X+r*u,h+y,Z+r*v]
   line(env,frame,pin(.111,-.17),pin(.168,.016),.021,.013,6)
   if(!(j%2)){
    line(env,frame,pin(.167,.006),pin(.185,.092),.014,.006,6)
    line(env,brass,pin(.15,-.035),pin(.172,-.035),.012,.009,8)
   }
  }
  const flame=[X,h,Z,.89]
  places.push(flame)
  lights.push({x:X+dx*.16,y:h+.28,z:Z+dz*.16,p:11.4,color:0xff9a49,r:6.8,flame})
 }
 const clock=flames(fx,places)
 return t=>{clock.value=t}
}
