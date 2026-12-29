import * as T from './three.js'
import {group,mesh,oval,cyl,std,tex,compact,PI} from './scene.js'
import {keeperFace} from './den-face.js'
import {scatterSkin} from './skin-light.js'

const features={
 plan:{jaw:-.55,nose:-.014,skin:0xe0a186,lip:0xb15b56,iris:[64,141,132],brow:0x683429,hair:0x511c0e,shine:0x9b512b},
 shop:{jaw:1,nose:-.031,skin:0xb57553,lip:0x833638,iris:[93,48,18],brow:0x2c1412,hair:0x1c1317,shine:0x523636},
 training:{jaw:.24,nose:.008,skin:0xcca087,lip:0x925252,iris:[93,130,171],brow:0x65443c,hair:0x928886,shine:0xc4b8a7}
}
// Bake fine pigment along the sculpt's UVs, including the lid crease,
// under-eye shadow, sun spots and the capillary flush across the nose.
function complexion(id){
 const n=512,pixels=new Uint8ClampedArray(n*n*4)
 let seed=id==='shop'?411:id==='plan'?203:782
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const fall=d=>Math.exp(-d*d)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=Math.abs(i/n-.5)*2,y=j/n-.447,age=id==='training'?1:.27
  const cheek=fall((x-.176)/.106)*fall((y+.085)/.06)
  const socket=fall((x-.133)/.083)*fall((y+.003)/.048)
  const crease=fall((y+.043-.004*Math.sin(x*40))/.003)*fall((x-.14)/.064)
  const nose=fall(x/.06)*fall((y+.12)/.05)
  const spot=random()<.057?random()*(id==='plan'?145:70)*cheek:0
  const warmth=cheek*21+nose*25
  const shade=248+random()*7-spot-socket*47-age*crease*43-age*4*fall((y-.16)/.062)*Math.sin(y*340+Math.sin(x*30))
  pixels.set([shade,shade-warmth-socket*14,shade-warmth*.77,255],(j*n+i)*4)
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
function skin(id,f){
 const m=std(f.skin,0,.86)
 m.map=complexion(id)
 m.normalMap=tex('hunter-skin-n.webp',false)
 m.normalScale.setScalar(id==='training'?.73:.44)
 m.roughnessMap=tex('hunter-skin-orm.webp',false)
 m.customProgramCacheKey=()=>'keeper-'+id
 m.onBeforeCompile=shader=>{
  scatterSkin(shader,'.77')
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 face=vec2(abs(vNormalMapUv.x-.5)*2.,vNormalMapUv.y-.447);
   vec2 cheek=(face-vec2(.19,-.086))*vec2(9.,13.);
   vec2 orbit=(face-vec2(.133,.009))*vec2(11.,24.);
   float grain=texture2D(normalMap,vNormalMapUv*1.9).r;
   diffuseColor.rgb*=vec3(1.,.79,.77)+.21*vec3(0.,1.,1.)*(1.-exp(-dot(cheek,cheek)));
   diffuseColor.rgb*=1.-.23*exp(-dot(orbit,orbit));
   diffuseColor.rgb*=.90+.19*grain;
   diffuseColor.rgb*=1.-${id==='plan'?'0.39':'0.12'}*smoothstep(.58,.67,grain)*exp(-dot(cheek,cheek));
   diffuseColor.rgb*=.76+.24*smoothstep(-.4,-.18,face.y);
  `)
 }
 return m
}
function hair(g,id,f){
 const locks=group(g),strands=group(g),base=std(f.hair,0,.68),shine=std(f.shine,0,.55)
 base.normalMap=tex('weave-n.webp',false);base.normalScale.setScalar(.13)
 base.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float strand=vNormalMapUv.y+.021*sin(7.*vNormalMapUv.x+12.*vNormalMapUv.y);
   float variation=texture2D(normalMap,vec2(strand*1.7,vNormalMapUv.x*.013)).r;
   diffuseColor.rgb*=.48+.7*variation+.19*sin(strand*198.)+.08*cos(strand*472.);
   diffuseColor.rgb*=.7+.3*smoothstep(.01,.46,vNormalMapUv.x);
  `)
 }
 // Sweep tapered locks from a parting, with finer strands following the
 // same arc at different offsets. Batch the filaments into two draws.
 function lock(points,r){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  const length=32,{normals,binormals}=path.computeFrenetFrames(length,false)
  const spine=path.getSpacedPoints(length)
  for(let i=0;i<=(r<2?0:4);i++){
   const sides=i?3:16,geo=new T.TubeGeometry(path,length,i?.47:r,sides)
   const p=geo.attributes.position,delta=new T.Vector3()
   for(let k=0;k<p.count;k++){
    const j=Math.floor(k/(sides+1)),t=j/length,a=i*2.4+.4*Math.sin(4*t+i)
    const spread=i?r*1.04:0
    delta.fromBufferAttribute(p,k).sub(spine[j])
     .addScaledVector(normals[j],Math.cos(a)*spread)
     .addScaledVector(binormals[j],Math.sin(a)*spread)
     .multiplyScalar((.84+.23*Math.sin(t*PI))*(1-.97*t**5)).add(spine[j])
    p.setXYZ(k,delta.x,delta.y,delta.z)
   }
   geo.computeVertexNormals()
   // UVs wrap at the parting. The first and last vertex on each tube
   // must share their normal even when the lock is bending or tapering.
   const normalsOut=geo.attributes.normal,v=new T.Vector3()
   for(let j=0;j<=length;j++){
    const a=j*(sides+1),b=a+sides
    delta.fromBufferAttribute(normalsOut,a).add(v.fromBufferAttribute(normalsOut,b)).normalize()
    for(const q of [a,b])normalsOut.setXYZ(q,delta.x,delta.y,delta.z)
   }
   mesh(i?strands:locks,geo,i%3===1?shine:base)
  }
 }
 mesh(locks,new T.SphereGeometry(1,40,24),base,0,24,-35).scale.set(82,98,66)
 const parted=id==='plan'?-27:0
 for(const s of [-1,1]){
  for(let i=0;i<10;i++){
   const z=81-10*i+3*Math.cos(i*5)
   lock([[parted-s*14,73+i*4+3*Math.sin(i*3+s),z-7],[s*34,72+i*5,z+2],[s*(65+i),42+i*3,z-7],
    [s*(73+i),14,z-29],[s*(70+i),-36,z-43],[s*52,-99,z-59]],15)
  }
  for(let i=0;i<5;i++){
   const x=s*(71+i*3)
   lock([[x*.75,40,62-i*9],[x,-13,52-i*7],[x*.93,-62,61-i*6],[x*1.06,-105,51-i*7],[x*.84,-138,68-i*11]],7)
  }
  lock([[s*61,44,67],[s*65,1,72],[s*60,-39,79],[s*67,-64,88],[s*62,-92,94]],3)
 }
 // Short flyaways soften the cut edge without a transparent hair card.
 for(const s of [-1,1])for(let j=0;j<6;j++){
  const h=Math.sin(j*2.66)*6
  lock([[parted,85,85],[s*32,65+h,85],[s*57,50+h,65],[s*(65+h),8+h,69-j*2],[s*(71+h),-26-j*7,77-j*3]],1.3)
 }
 if(id==='plan'){
  for(let i=0;i<6;i++)lock([[-49,69+i*3,53],[-7,58+i*5,98],[37,48+i*5,93],[66,27+i*3,68],[78,-9,44]],9)
 }else if(id==='training'){
  mesh(locks,new T.SphereGeometry(57,30,18),base,0,94,-53)
 }else{
  for(let i=0;i<13;i++)lock([[i*10-60,77,68],[i*10-60,60,88],[i*10-52,28+Math.sin(i*2)*6,88]],8)
 }
 if(id==='plan'){
  // A loose three-strand plait falls across the left collar.
  for(let j=0;j<3;j++){
   const points=Array.from({length:15},(_,i)=>{
    const a=i*1.05+j*2*PI/3
    return [80+10*Math.sin(a),-35-13*i,54+7*Math.cos(a)+i*5.5]
   })
   lock(points,12)
  }
  cyl(g,std(0xd69f58,.67,.42),80,-187,112,14,12,15)
 }
 compact(locks);compact(strands)
 return strands
}
export function uncovered(hood,id,gold,iron){
 const f=features[id]
 if(!f)return
 const g=group(hood,0,100,22)
 const skull=group(g)
 skull.scale.set(id==='shop'?214:203,id==='training'?202:196,201)
 const animate=keeperFace(skull,skin(id,f),f)
 cyl(g,std(f.skin),0,-97,-9,46,49,80,36)
 const strands=hair(g,id,f)
 for(const s of [-1,1]){
  oval(g,std(f.skin),s*65,-14,-2,11,24,13)
  mesh(g,new T.TorusGeometry(13,1.8,7,24),gold,s*72,-46,27)
 }
 if(id==='shop'){
  for(const s of [-1,1]){
   mesh(g,new T.TorusGeometry(23,1.6,8,40),gold,s*30,0,87)
   cyl(g,gold,s*62,0,52,1.5,1.5,76).rotation.set(PI/2,0,s*.28)
  }
  cyl(g,gold,0,3,88,1.5,1.5,16).rotation.z=PI/2
  cyl(g,iron,0,81,-6,149,151,7,64).scale.z=1.08
  cyl(g,iron,0,122,-7,80,94,62,48).scale.z=1.18
  cyl(g,gold,0,94,-7,93,96,8,48).scale.z=1.19
 }
 return (near,blink,speech)=>{strands.visible=near;animate(near,blink,speech)}
}
