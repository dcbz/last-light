// Ceremonial armour. Face, brow and cheek returns share the same
// depth profile so inlaid wire and rivets sit against the forged shell.
import * as T from './three.js'
import {group,mesh,oval,PI,std} from './scene.js'
import {pbr} from './hunter-surfaces.js'
import {cloth,bind,finish,fall,path} from './iona-tailoring.js'
const {sin,cos,abs,max}=Math
function turned(g,m,profile,n=36){
 const section=path(profile)
 cloth(g,m,n,(profile.length-1)*2,(u,v)=>{
  const [r,z]=section(v),t=2*PI*u
  return [cos(t)*r,sin(t)*r,z,u,v*.35]
 })
}
function ring(g,m,r,z,w){
 mesh(g,new T.TorusGeometry(r,w,6,36),m,0,0,z)
}
function optics(g,s,{brass,steel,black,light,glass}){
 const r=s<0?23:16
 const mount=group(g,s*31,5,106)
 mount.rotation.y=.265*s
 // Stepped focus barrel, scalloped grip, ground amber lens and bezel.
 turned(mount,black,[[r+3,-18],[r+8,-6],[r+8,-1],[r+4,3],[r,4]])
 turned(mount,brass,[[r+4,0],[r+4,4],[r+2,6],[r+2,15],[r+4,17],[r+4,20],[r+3,22],[r,22],[r-2,18]])
 cloth(mount,steel,80,5,(u,v)=>{
  const a=u*PI*2,b=r+2+.97*cos(20*a)
  return [b*sin(a),b*cos(a),6+v*10,u,v*.1]
 })
 turned(mount,glass,[[0,21],[r*.43,20.5],[r*.81,19.2],[r,18]])
 ring(mount,black,r-1,19,1.7)
 ring(mount,light,r*.52,21,.63)
 turned(mount,black,[[0,21.8],[r*.2,21.5],[r*.32,21]])
 bind(mount,light,t=>[r*.72*cos(1.7+t*.65),r*.72*sin(1.7+t*.65),20.4],.85,12)
 for(let i=0;i<6;i++){
  const a=PI*i/3
  oval(mount,steel,(r+1.6)*sin(a),(r+1.6)*cos(a),22,1.33,1.33,.74)
 }
 // Recessed replaceable filter and radial grille.
 const filter=group(g,48*s,-40,86)
 filter.rotation.y=.59*s;filter.rotation.x=-.24
 turned(filter,steel,[[22,-15],[23,1],[23,10],[21,12],[18,12],[17,6],[0,6]])
 ring(filter,brass,20,11,1.7)
 ring(filter,black,16,8,2.3)
 for(let j=-3;j<=3;j++){
  const x=j*4,h=Math.sqrt(220-x*x)
  bind(filter,brass,t=>[x,(2*t-1)*h,10+1.2*sin(t*PI)],1,7)
 }
}
function coronet(g,{brass,steel,black,light}){
 // The crown is chased in one piece. Each lancet has a central ridge
 // and a hollow bevel along the sides that carries through into the band.
 function band(a,v){
  const h=35+13*abs(sin(a))+.85*cos(23*a)
  return [86*sin(a),h+14*v,139*cos(a)-3+3*sin(PI*v)]
 }
 cloth(g,steel,88,10,(u,v)=>band((u-.5)*2.69,v))
 for(const v of [0,1])bind(g,brass,u=>band((u-.5)*2.69,v),2.15,82)
 for(let i=-3;i<=3;i++){
  const a=i*.39,h=[76,48,58,36][abs(i)]
  function spike(u,v){
   const k=2*u-1,t=a+k*.19*(1-v)**1.36
   const [x,y,z]=band(t,1)
   const depth=(1-v)*(10*(1-abs(k))**2+3*abs(k)**6)
   return [x+sin(t)*(depth+12*v),y+h*v-5*(1-v)*abs(k),z+cos(t)*(depth+9*v),u*.29,v]
  }
  cloth(g,brass,20,18,spike)
  for(const u of [.15,.85])bind(g,steel,t=>spike(u,.06+.81*t),1.24,20)
  const socket=group(g,...band(a,.58))
  socket.rotation.y=a
  oval(socket,black,0,0,4,5.5,7,3)
  oval(socket,i===0?light:brass,0,0,6,3,4,1.7)
 }
}
function visor(g,s,{brass,black,steel,light}){
 const slit=group(g,s*31,4,109)
 slit.rotation.set(.08,s*.39,s*.26)
 function arch(u,v){
  const a=(u-.5)*2
  return [a*29,(2*v-1)*(1-a**4)*7,3*(1-a*a)+3*sin(PI*v)]
 }
 cloth(slit,black,28,10,arch)
 cloth(slit,light,24,6,(u,v)=>{
  const [x,y,z]=arch(.1+u*.8,.27+v*.38)
  return [x,y,z+1.65]
 })
 for(const edge of [0,1])bind(slit,edge?brass:steel,u=>arch(u,edge),edge?2.4:1.7,32)
 cloth(slit,steel,28,12,(u,v)=>{
  const [x,y,z]=arch(u,1)
  return [x*(1+.05*v),y+v*(21-8*s*(u-.5)),z+2*sin(PI*v)-15*v]
 })
}
export function mask(parent,id,light){
 const gate=id==='gate',g=group(parent,0,99)
 const brass=pbr('metal',gate?0xd7ae6a:0xb97a42,.61)
 const steel=pbr('metal',gate?0x676778:0x72645b,.78)
 const black=pbr('hide',0x241e20,.57)
 const glass=std(0x190f12,.58,.15)
 for(const m of [brass,steel,black,glass])m.side=T.DoubleSide
 brass.roughness=.85;steel.roughness=1.07
 const mats={brass,steel,black,light,glass}
 const rim=path([[67,56,111],[71,26,115],[76,-6,111],[70,-30,109],[52,-58,105],[29,-78,100],[0,-88,94]])
 for(const s of [-1,1]){
  function plate(u,v){
   const [w,y,z]=rim(v),x=w*u
   const flute=fall((v-.63)/.21)*cos(26*u+4*v)
   const bridge=(gate?21:13)*fall(u/.22)*fall((y+15)/42)
   return [x*s,y,z-43*u**2.4+bridge+1.8*flute-2*fall((u-.93)/.036),u,v]
  }
  cloth(g,steel,48,42,plate)
  bind(g,brass,u=>plate(.96,u),2.15,46)
  bind(g,black,u=>plate(1,u),4.6,42)
  for(let j=0;j<5;j++)oval(g,brass,...plate(.88,.32+j*.11),2.4,2.4,2.4)
  if(gate)visor(g,s,mats)
  else optics(g,s,mats)
  // Inset leather-backed breathing slots with turned brass edges.
  for(let j=0;j<3;j++){
   const slot=t=>{
    const p=plate((j+.82)*.148,.5+.32*t)
    p[2]+=1.55
    return p
   }
   bind(g,black,slot,3,18)
   bind(g,brass,t=>{const [x,y,z]=slot(t);return [x+s*3.1,y,z]},.84,16)
  }
 }
 bind(g,brass,u=>{
  const [,y,z]=rim(u)
  return [0,y,z+2+(gate?21:13)*fall((y+15)/42)]
 },2.75,44)
 if(gate)coronet(g,mats)
 const detail=finish(g,(x,y,z,m)=>m===light?1:.98-.51*fall((y-34)/22)*fall(z/119)-.42*fall((y+74)/18))
 const glow=light.color.clone()
 return {detail,animate(t,beat){
  const pulse=.96+.04*sin(t*2.6)+.23*beat
  light.color.copy(glow).multiplyScalar(pulse)
  if(!gate)glass.emissive.setRGB(.032*pulse,.008*pulse,.002)
 }}
}
