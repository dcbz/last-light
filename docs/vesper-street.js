// Nell's route runs across storm drains behind the upper library.
// The two carts break sight down the long axis but leave the race clear.
import * as T from './three.js'
import {PI,mesh,box,cyl,line,lit,glow,pool,group,compact} from './scene.js'
import {archivolt} from './masonry.js'
export const streetSites=[[58,-27],[63,-34],[77,-34],[82,-27]]
const clockwork=new WeakMap()
const {sin,cos}=Math
function hoop(g,m,x,y,z,r,t,n=32){
 return mesh(g,new T.TorusGeometry(r,t,5,n),m,x,y,z)
}
export function clockmakersRow({scene,block,lights,stone,rock,wood,brass,iron,floor,cloth,cover}){
 const row=group(scene)
 row.name='Clockmakers’ Row'
 const glass=lit(0xffb862),blue=lit(0x77cbfc),ivory=lit(0xffeab6)
 glass.color.multiplyScalar(1.6)
 blue.color.multiplyScalar(2.4)
 const brick=(...args)=>block(...args,row)
 brick(floor,70,-.14,-30.5,30,.28,13)
 for(const z of [-35.41,-25.31]){
  brick(rock,70,.013,z,29.4,.024,.47)
  for(const x of [58,63,77,82])brick(iron,x,.03,z,.11,.024,.47)
 }
 // The scriptorium's high reading windows overlook the race. Their
 // lead dividers and spandrels echo the brackets of the great clock.
 for(const x of [63.6,70,76.4]){
  archivolt(row,rock,x-2,4.6,-24.39,x+2,-24.39,2.64,.17)
  for(const s of [-1,1]){
   brick(rock,x+s*2.01,2.39,-24.37,.35,4.54,.33)
   brick(blue,x+s*.91,3.69,-24.34,1.31,2.32,.036)
   for(const j of [-1,0,1])brick(iron,x+s*.91,3.69+j*.59,-24.4,1.4,.08,.07)
   brick(iron,x+s*.91,3.69,-24.4,.073,2.35,.07)
  }
  hoop(row,brass,x,5.8,-24.44,.58,.063,24)
  for(let j=0;j<4;j++)brick(blue,x,5.8,-24.44,.062,1.05,.05).rotation.z=PI*j/4
  brick(rock,x,2.41,-24.37,3.77,.21,.39)
  brick(wood,x,7.84,-24.34,6.4,.29,.43)
 }
 // Four recessed drain gratings, each with a brass frame and pull.
 for(const [x,z] of streetSites){
  cyl(row,iron,x,.015,z,.91,.91,.03,32)
  hoop(row,brass,x,.043,z,.89,.035).rotation.x=PI/2
  for(let i=-4;i<=4;i++){
   const dx=i*.176
   brick(wood,x+dx,.038,z,.077,.038,2*Math.sqrt(.72-dx*dx))
  }
  hoop(row,brass,x,.065,z,.21,.034,18).rotation.x=PI/2
 }
 // Narrow gabled shop fronts rise above the masonry. The cantilevered
 // upper floors cast their warm window light into the midnight lane.
 function shop(x,z,yaw,w,h,litSide){
  const g=group(row,x,0,z)
  g.rotation.y=yaw
  const slab=(...args)=>block(...args,g)
  slab(stone,0,h/2,-.94,w,h,2)
  for(const y of [0.3,3.6,h]){
   slab(rock,0,y,.11,w+.12,.22,.48)
   slab(wood,0,y+.19,.18,w+.08,.17,.39)
  }
  slab(wood,0,1.55,.09,1.68,3.1,.14)
  for(let j=0;j<4;j++)slab(iron,0,.38+.72*j,.19,1.67,.095,.07)
  slab(iron,0,1.46,.22,.053,2.92,.063)
  for(const s of [-1,1]){
   const u=s*w*.32
   slab(wood,u,2.05,.15,1.23,1.95,.27)
   slab(s===litSide?glass:iron,u,2.05,.30,.98,1.65,.08)
   for(const j of [-1,0,1])slab(iron,u,2.05+j*.39,.36,1.06,.062,.08)
   slab(iron,u,2.05,.36,.065,1.72,.08)
   slab(rock,u,1.16,.27,1.42,.19,.53)
   slab(wood,s*(w/2-.12),h*.5,.11,.18,h,.25)
   slab(wood,s*w*.21,5.4,.17,1.75,2.53,.29)
   slab(s===litSide?iron:glass,s*w*.21,5.4,.31,1.49,2.21,.075)
   for(const j of [-1,0,1])slab(wood,s*w*.21+.37*j,5.4,.37,.06,2.26,.07)
   for(const j of [-1,1])slab(wood,s*w*.21,5.4+.5*j,.36,1.55,.078,.08)
   line(g,wood,[s*w*.48,h,.22],[0,h+2.7,.22],.14)
   slab(iron,s*w*.25,h+1.36,-.85,Math.hypot(w/2,2.7)+.56,.21,3.3).rotation.z=-s*Math.atan2(2.7,w/2)
  }
  const peak=mesh(g,new T.ConeGeometry(1,2.7,4),stone,0,h+1.35,-1.08)
  peak.rotation.y=PI/4;peak.scale.set(w*.707,1,1.69)
  slab(rock,w*.28,h+.5,-.82,.71,4,.81)
  slab(stone,w*.28,h+2.52,-.82,.89,.27,.94)
  hoop(g,brass,0,h+.92,.07,.54,.056,18)
  slab(wood,0,h+1.31,.045,.13,2.68,.12)
 }
 for(const x of [57.9,62.94,77.06,82.1])shop(x,-36.72,0,5.01,x%1<.5?7.37:8.5,x<70?1:-1)
 // A double row of hanging lanterns under sagging telegraph wires.
 for(const s of [-1,1]){
  for(const z of (s<0?[-33.41]:[-33.41,-27.59]))shop(70+s*14.69,z,-s*PI/2,5.76,z<-31?7.72:8.9,s)
  const x=70+s*12
  for(const z of [-23.24,-24.76]){
   archivolt(row,rock,x-2,4.4,z,x+2,z,1.74,.16)
   hoop(row,brass,x,5,z,.59,.092,24)
   for(const a of [.32,1.4])line(row,blue,[x,5,z],[x+.52*sin(a),5+.52*cos(a),z],.043)
  }
  lights.push({x,y:3.6,z:-24.78,color:0x7fdaff,p:45,r:8})
  for(const u of [60,80]){
   const z= -30.5+s*2.7
   const a=u+s*.75,y=4.46
   line(row,iron,[a,y,z],[a,y+.79,z],.039)
   cyl(row,iron,a,y,z,.09,.37,.32,6)
   cyl(row,glass,a,y-.44,z,.29,.22,.59,6)
   cyl(row,brass,a,y-.78,z,.28,.23,.13,6)
   lights.push({x:a,y:y-.52,z,color:0xff914b,p:54,r:10,flame:[a,y-.46,z,.83,0]})
  }
 }
 for(const x of [60,80])for(let j=-4;j<4;j++){
  const point=k=>[x+.75*k/2,4.57+.17*k*k,-30.5+1.35*k]
  line(row,iron,point(j),point(j+1),.024)
 }
 for(const c of cover){
  const {x,z,kind}=c
  if(kind==='barrow'){
   // Handbarrows loaded with brass clock cases make waist-high cover.
   pool(scene,x,z,5.4,3.1,0,.84,.024)
   brick(wood,x,.56,z,3.19,.24,1.3)
   for(const s of [-1,1]){
    brick(wood,x,.93,z+s*.62,3.17,.54,.11)
    brick(brass,x,1.19,z+s*.62,3.17,.058,.14)
    brick(iron,x+s*1.58,.95,z,.08,.16,1.28)
    brick(wood,x+s*1.51,.95,z,.16,.59,1.3)
    for(const j of [-1,1]){
     const X=x+j*1.04,Z=z+s*.72
     hoop(row,iron,X,.49,Z,.46,.062,18)
     for(let i=0;i<4;i++)brick(wood,X,.49,Z,.07,.93,.08).rotation.z=i*PI/4
     brick(iron,X,.95,Z,.15,.87,.07)
    }
   }
   for(let j=-1;j<=1;j++){
    cyl(row,iron,x+j,1.22,z,.41,.41,.17,18)
    hoop(row,brass,x+j,1.31,z,.4,.044,18).rotation.x=PI/2
   }
  }
  if(kind==='clockPier'){
   brick(stone,x,6.3,z,1.12,12.6,1.63)
   for(const y of [.37,3.63,9.57,12.4])brick(rock,x,y,z,1.37,.38,1.91)
   brick(cloth,x,5.87,z+.84,.85,4.34,.12)
   brick(brass,x,6.2,z+.94,.11,2.36,.07)
   brick(brass,x,6.65,z+.94,.68,.12,.08)
   cyl(row,iron,x,14.37,z,.045,.82,3.7,8)
  }
 }
 // The midnight dial is readable from the far pavement and both exits.
 brick(stone,70,6.18,-37.04,8.8,12.36,1.5)
 brick(rock,70,12.4,-36.73,9.54,.51,2.45)
 const spire=cyl(row,iron,70,15.26,-37.1,.79,6.32,5.3,4)
 spire.rotation.y=PI/4
 cyl(row,brass,70,18.8,-37.1,.038,.34,2.28,8)
 archivolt(row,rock,68,2,-36.2,72,-36.2,1.86,.32)
 for(let j=-5;j<=5;j++)brick(iron,70+j*.32,1.52,-36.18,.1,3,.13)
 const dial=group(row,70,7.25,-36.07)
 cyl(dial,iron,0,0,0,3.66,3.67,.53,64).rotation.x=PI/2
 for(const [r,t,m] of [[3.73,.16,rock],[3.46,.093,brass],[3.26,.03,blue],[2.68,.04,blue],[1.5,.076,brass],[.77,.037,ivory]])
  hoop(dial,m,0,0,.32,r,t,64)
 for(let j=0;j<60;j++){
  const a=j*PI/30,major=j%5===0
  box(dial,major?ivory:brass,2.96*sin(a),2.96*cos(a),.34,major?.13:.055,major?.44:.19,.085).rotation.z=-a
  if(major){
   line(dial,brass,[.29*sin(a),.29*cos(a),.32],[1.98*sin(a),1.98*cos(a),.32],.043,.13,6)
   mesh(dial,new T.OctahedronGeometry(.14),blue,2.22*sin(a),2.22*cos(a),.4)
  }
 }
 const runner=group(scene,70,7.25,-35.53)
 runner.name='Midnight hand'
 line(runner,brass,[0,-.92,0],[0,3.19,0],.14,.089,8)
 mesh(runner,new T.OctahedronGeometry(.21),ivory,0,2.59,.06).scale.y=1.69
 hoop(runner,brass,0,-.96,0,.29,.081,16)
 compact(runner)
 mesh(dial,new T.IcosahedronGeometry(.4,1),blue,0,0,.61)
 const lightsOut=[]
 for(let j=0;j<6;j++){
  const a=(j-2.5)*PI/3
  const x=70+2.25*sin(a),y=7.25+2.25*cos(a)
  hoop(row,brass,x,y,-35.65,.33,.066,20)
  const lens=mesh(scene,new T.IcosahedronGeometry(.28,1),ivory,x,y,-35.65)
  lightsOut.push(lens)
 }
 lights.push({x:70,y:5,z:-33.4,color:0x5ebfff,p:115,r:15,flame:[70,6.42,-35.45,1,1]})
 glow(scene,70,7.25,-35.36,0x63b6ff,11,11,.42)
 compact(row)
 clockwork.set(scene,{runner,lightsOut})
 streetEvent(scene)(0,0,0)
}

// No separate clock or local state to get out of step on guest screens.
export function streetEvent(scene){
 const rig=clockwork.get(scene)
 if(!rig)return ()=>{}
 return (t,step,progress)=>{
  const active=step>0&&step<streetSites.length
  rig.runner.rotation.z=active?progress*2*PI:step===0?.4*sin(t*.94):0
  const litCount=active?2*(step-1):step===0?0:6
  for(const [j,lens] of rig.lightsOut.entries())lens.visible=j<litCount
 }
}
