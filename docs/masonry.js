import {cyl,PI,mesh} from './scene.js'
import * as T from './three.js'

// A shaft, its mouldings and its rectangular plinth share the footprint
// used by the floor plan and the collision grid. Ribs start at the capital.
export function pier(env,block,stone,rock,c,spring){
 const {x,z,w:r,h,low=0}=c
 const drum=(m,y,a,b,height,n=12)=>{
  const part=cyl(env,m,x,low+y,z,a*r,b*r,height,n)
  const uv=part.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*PI*(a+b)*r/2.8,uv.getY(i)*height/2.8)
 }
 block(rock,x,low+.13,z,2*r,.26,2*r)
 drum(stone,.313,.84,.99,.12,8)
 drum(rock,.42,.94,.87,.108)
 drum(stone,.506,.74,.92,.096)
 drum(rock,(spring+.23)/2,.67,.75,spring-.76)
 for(let j=0;j<8;j++){
  const a=j*PI/4,u=x+.692*r*Math.cos(a),v=z+.692*r*Math.sin(a)
  const shaft=cyl(env,stone,u,low+(spring+.21)*.5,v,.154*r,.192*r,spring-.78,8)
  const uv=shaft.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.17*j+uv.getX(i)*.28,uv.getY(i)*1.6)
  cyl(env,rock,u,low+spring-.33,v,.225*r,.142*r,.18,8)
 }
 drum(stone,spring-.205,.99,.83,.142,8)
 drum(rock,spring-.082,1.07,.97,.11,8)
 block(stone,x,low+spring+.06,z,2.18*r,.176,2.18*r)
 // Narrow ribs carry the vault from the abacus to the roof above.
 if(h>spring+low+.35)drum(rock,(spring+h-low)*.5,.56,.61,h-low-spring)
}

// Band the arch intrados with individual limestone voussoirs. Mortar gaps
// follow the local tangent instead of running through every course.
export function archivolt(env,mat,x,y,z,X,Z,rise,r){
 const span=Math.hypot(X-x,Z-z),heading=-Math.atan2(Z-z,X-x)
 for(const side of [-1,1])for(let j=0;j<9;j++){
  const t=i=>1-(1-i/9)**1.35
  const u=t(j),v=t(j+1)
  const offset=a=>side*span*.5*(1-a*a)
  const height=a=>rise*a*(1.55-.55*a)
  const dx=offset(v)-offset(u),dy=height(v)-height(u)
  const f=.5+(offset(u)+offset(v))/(2*span)
  const block=new T.BoxGeometry(1,1,1),uv=block.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.3*j+uv.getX(i)*.23,.5*side+uv.getY(i)*.18)
  const part=mesh(env,block,mat,x+(X-x)*f,y+(height(u)+height(v))*.5,z+(Z-z)*f)
  part.rotation.set(0,heading,Math.atan2(dy,dx),'YXZ')
  part.scale.set(Math.hypot(dx,dy)*.971,r*1.76,r*2.48)
 }
}
