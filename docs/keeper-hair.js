// Portrait hair, eyewear and millinery in the local frame of the skull.
import * as T from './three.js'
import {group,mesh,oval,std,PI} from './scene.js'
import {cloth,path,bind,finish,argent,fall} from './iona-tailoring.js'
import {pbr} from './hunter-surfaces.js'

const {sin,cos,abs,max}=Math
function apothecary(g,brass){
 const felt=pbr('wool',0x292633,.63),band=pbr('hide',0x563329,.66)
 felt.side=band.side=T.DoubleSide
 // Blocked felt hat. Pinch the crown, curl the brim and turn its edge under.
 const profile=path([[0,116],[43,119],[69,126],[77,125],[81,118],[83,94],[87,81],[94,77],[119,73],[140,74],[143,72],[141,69],[112,68],[84,72]])
 function hat(u,v){
  const a=u*2*PI,[r,y]=profile(v),x=r*sin(a),z=r*cos(a)
  return [x+.044*(y-85),y-.059*x+.075*z+8*max(0,(r-90)/55)*sin(2*a+.6),z*1.09-6,4*u,v]
 }
 cloth(g,felt,80,32,hat)
 bind(g,band,t=>hat(t,10/13),1.7,96)
 cloth(g,band,80,10,(u,v)=>{
  const [x,y,z]=hat(u,(5+1.4*v)/13)
  return [x*1.027,y+4,z*1.027,u*3,v*.14]
 })
 for(const v of [5.1,6.4])bind(g,brass,t=>{
  const [x,y,z]=hat(t,v/13)
  return [x*1.036,y+4,z*1.037]
 },1.04,80)
 // Hinges and temples follow the cheek rather than passing through it.
 for(const s of [-1,1]){
  const rim=group(g,28*s,-2,96)
  rim.rotation.y=s*.19
  mesh(rim,new T.TorusGeometry(22.7,1.18,8,52),brass)
  bind(g,brass,path([[51*s,-1,92],[58*s,0,86],[64*s,0,48],[65*s,-1,20],[64*s,-16,8]]),1.23,26)
  oval(g,brass,52*s,-1,91,2.8,1.9,1.7)
 }
 bind(g,brass,path([[-6,1,100],[-4,4,103],[0,5,104],[5,4,103],[6,1,100]]),1.3,20)
}
function braid(g,hair,base,brass){
 // Three interlacing locks with a flattened cross section, pulled down by
 // the clasp. Shift the centreline forward where the plait meets the coat.
 const axis=path([[63,-28,24],[76,-67,58],[81,-107,92],[90,-142,126],[87,-181,147],[81,-212,153]])
 for(let j=0;j<3;j++){
  const lock=(u,v,r)=>{
   const [x,y,z]=axis(v),a=j*2*PI/3+v*19.4,t=u*2*PI
   const taper=1-.37*v**3
   return [x+taper*(8.5*sin(a)+r*cos(t)),y+3.8*sin(t)*cos(a),
    z+taper*(6*sin(a*2)+.84*r*sin(t)),u,v*.86+.08]
  }
  cloth(g,base,12,52,(u,v)=>lock(u,v,8.3))
  cloth(g,hair,12,52,(u,v)=>lock(u,v,9.3))
 }
 for(let j=0;j<3;j++)mesh(g,new T.TorusGeometry(12.4,1.8,7,24),brass,81,-201-4*j,153).rotation.x=PI/2
 for(let i=0;i<6;i++)cloth(g,hair,5,9,(u,v)=>[81+(i-3)*3*(1+v*.28)+u*8-9*v*v,-208-(19+6*sin(i))*v,153+i+3*sin(u*PI),u,v])
}
export function hair(anchor,id){
 const mara=id==='plan',g=group(anchor)
 const hair=argent(mara?0xb25027:0x39252a),base=std(mara?0x512010:0x1a1118,0,.76)
 base.side=T.DoubleSide
 hair.specularIntensity=.18
 // Break up broad specular bands with a finer strand field. Keep
 // opacity from the primary card so isolated tips remain stable.
 hair.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 uv=vMapUv;
   float fibre=texture2D(map,vec2(fract(.18+uv.x*.64+.02*sin(uv.y*12.)),uv.y)).r;
   diffuseColor.rgb*=.68+1.22*fibre;
  `)
 }
 hair.roughness=.73
 const brass=pbr('metal',0xd9a965,.46)
 brass.metalness=.74
 // A closed mass behind open cards prevents the skin disappearing at a
 // grazing angle. The hairline is an asymmetric curve, independent of UVs.
 const part=mara?-18:0
 for(const s of [-1,1]){
  // A cross section runs from the part, over the parietal ridge and
  // down the side of the face. The front row traces the hairline.
  const front=path([[part,57,76],[part*.59+s*15,58,76],[s*39,51,71],
   [s*49,32,62],[s*53,10,45],[s*54,-26,37],[s*50,-60,32],[s*48,-83,20]])
  const crest=path([[part,98,26],[part*.44+s*22,96,35],[s*56,80,35],
   [s*72,55,28],[s*79,17,18],[s*74,-26,6],[s*68,-60,-7],[s*54,-91,-8]])
  const nape=path([[part,94,-22],[s*25,83,-31],[s*51,67,-45],
   [s*62,38,-56],[s*68,6,-62],[s*68,-25,-54],[s*54,-59,-49],[s*39,-98,-41]])
  function sweep(u,v,lift){
   const a=front(u),b=crest(u),c=nape(u)
   const ridge=sin(PI*v)
   const t=sin(PI*u*.96)
   const points=a.map((n,i)=>n+(c[i]-n)*v+(b[i]-(n+c[i])/2)*ridge)
   const height=lift+2.4*sin(12*v+5*u)*ridge+2*fall((u-.12)/.11)
   points[0]+=s*t*height
   points[1]+=height*(1-t)
   points[2]+=height*(1-v)+5*sin(2*PI*v)
   return points
  }
  cloth(g,base,42,30,(u,v)=>sweep(u,v,0))
  cloth(g,base,32,28,(u,v)=>{
   const [x,y,z]=nape(u),t=PI*v*.5
   return [part+(x-part)*cos(t),y-9*sin(t),z-48*sin(t)]
  })
  // Overlap the crown panels along growth, with common roots. All
  // layers turn around the same scalp rather than crossing the part.
  for(let j=0;j<9;j++)cloth(g,hair,10,38,(u,v)=>{
   const t=(j+u*1.77-.27)/10+.039*sin(8*v+j*.92)*v+.018*cos(14*v-j)
   const p=sweep(v,Math.max(0,t),1+.54*sin(u*PI)+.64*sin(j*2+v*9))
   return [...p,u,.08+v*.79+.05*cos(j)]
  })
  function wave(points,w,bulge){
   const axis=path(points)
   cloth(g,hair,9,26,(u,v)=>{
    const [x,y,z]=axis(v),k=(u-.5)*w*(1-.95*v**5)
    const bend=1.47*max(0,1-v*2.38)
    return [x+s*k*cos(bend)+sin(18*v+u)*v*1.6,y+k*sin(bend),z+bulge*sin(PI*u)+1.5*cos(10*u+v*6),u,v]
   })
  }
  if(mara&&s===1)for(let j=0;j<6;j++){
   wave([[part-8,63,67],[2,60+3*j,82-j],[31,51+3*j,79-j*2],[52,39+2*j,61],
    [57,20+2*j,47],[58,3,38]],9,.91)
  }
  // Loose strands curl across the temple.
  for(let j=0;j<4;j++){
   const x=s*(50+j*2)
   wave([[s*34,53,70],[s*46,41,66],[x,23,57],[x+sin(j)*3,-12,58-j*3],
    [x+s*6,-34,57-j*4],[x+s*4,-58+9*cos(j),52]],4+j,1.5)
  }
  for(let j=0;j<9;j++){
   const k=sin(j*2.3+s),d=j/8,x=s*(54+18*d)
   wave([[s*39,48,59],[x,30,57-21*d],[x+s*(6+k*3),-7,45-23*d],
    [x+s*4,-42,44-32*d],[x+s*k*5,-76+k*9,52-34*d],
    [x+s*(mara?7:-9),-107+k*22,65-38*d]],j<6?14:5,3)
  }
  if(!mara){
   // A swept fringe with a soft scalloped edge below the brim.
   for(let j=0;j<7;j++)cloth(g,hair,8,16,(u,v)=>{
    const q=(j+u*2)/9,x=s*(q*53-5)+12*sin(PI*v)-6*v
    const drop=38+8*sin(4*q+s)+4*cos(15*q)+j%2*4+3*cos(j*4.9)
    return [x,84-drop*v,80-24*(x/55)**2+8*sin(PI*v)+sin(PI*u)*.8+4*v,u,v]
   })
  }
  mesh(g,new T.TorusGeometry(10,1.44,7,32),brass,64*s,-46,46)
 }
 if(mara)braid(g,hair,base,brass)
 else apothecary(g,brass)
 return finish(g,(x,y,z,m)=>m===hair||m===base?
  .97-.47*fall((y-72)/20)-.35*fall((y+67)/36)-.22*fall((abs(x)-50)/12):1)
}
