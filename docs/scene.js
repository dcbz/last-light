import {dressVesper} from './vesper-surfaces.js'
import {flicker,sway} from './fire.js'
import {candleFire} from './candle-fire.js'
import {archivolt} from './masonry.js'
import {charnel} from './bone.js'
import {storm} from './storm.js'
import {glassLight} from './scenery.js'
import {dusk,particles,weather} from './atmosphere.js'
import {illumination,skylight,lampCount} from './illumination.js'
import {catacombs} from './descent-hall.js'
import {choir} from './endgame-hall.js'
import {labyrinth} from './labyrinth.js'
import {foundry} from './foundry.js'
import {ossuary} from './ossuary.js'
import {buildAnnexes} from './annex.js'
import {cemetery} from './cemetery.js'
import {vault} from './vault.js'
import {floodLevel} from './abbessberg.js'
import {currentMap} from './layout.js'
import {ground} from './ground.js'
import {architecture} from './architecture.js'
import {wings,braziers} from './wings.js'
import * as T from './three.js'
import {handheld} from './touch.js'
import {mergeGeometries} from './merge.js'
export const V=T.Vector3, PI=Math.PI,rand=(a,b)=>a+Math.random()*(b-a)
export function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
export function mesh(p,geo,mat,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);p.add(m);m.position.set(x,y,z);return m}
export const std=(color,metalness=0,roughness=.8)=>new T.MeshStandardMaterial({color,roughness,metalness}),lit=color=>new T.MeshBasicMaterial({color})
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,10)
// Shared primitives: world teardown must never dispose these.
cube.userData.shared=sphere.userData.shared=1
export function box(p,m,x,y,z,w,h,d){let o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o}
export function oval(p,m,x,y,z,w,h,d){let o=mesh(p,sphere,m,x,y,z);o.scale.set(w,h,d);return o}
export function cyl(p,m,x,y,z,top,base,h,n=12){return mesh(p,new T.CylinderGeometry(top,base,h,n),m,x,y,z)}
export function line(p,m,a,b,r,s=r,n=10){let v=new V(...a),u=new V(...b),c=v.clone().lerp(u,.5),o=cyl(p,m,...c.toArray(),s,r,v.distanceTo(u),n);o.quaternion.setFromUnitVectors(new V(0,1,0),u.sub(v).normalize());return o}
export function compact(g){
 const batch=new Map();g.updateWorldMatrix(true,true)
 let inv=g.matrixWorld.clone().invert()
 g.traverse(o=>{if(!o.isMesh)return;let geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(!geo.index){let ix=[];for(let i=0;i<geo.attributes.position.count;i++)ix.push(i);geo.setIndex(ix)}
 if(!batch.has(o.material))batch.set(o.material,[]);batch.get(o.material).push(geo)})
 g.clear();for(let [m,arr] of batch){let o=mesh(g,mergeGeometries(arr),m);o.castShadow=!m.isMeshBasicMaterial;o.receiveShadow=true}
}
const loader=new T.TextureLoader()
const textures=new Map(),pending=new WeakMap()
export const textureReady=t=>pending.get(t)
export function tex(file,col=true){
 if(textures.has(file))return textures.get(file)
 const path=handheld&&(!file.endsWith('.webp')||/^(hunter-|prop-|flagstone|bone(?:-n)?\.|yew)/.test(file))?'assets/mobile/'+file.split('.')[0]+'.webp':'assets/'+file
 let done
 const ready=new Promise(resolve=>{done=resolve})
 const t=loader.load(path,()=>done(),undefined,()=>done())
 pending.set(t,ready);t.userData.path=path
 t.wrapS=t.wrapT=T.RepeatWrapping
 // Preserve courses on receding walls and flagstones at grazing angles.
 const building=/^(flagstone|medieval_blocks_03|rough_block_wall|wood_table_001|prop-limestone)/.test(file)
 t.anisotropy=building?(handheld?4:8):(handheld?1:4)
 if(col)t.colorSpace=T.SRGBColorSpace
 t.userData.shared=1
 textures.set(file,t)
 return t
}
// Albedo is sRGB. Normals and the packed occlusion/roughness/metallic
// texture are linear and share UVs, so a chip dulls the same spot it dents.
export function prop(name,color=0xffffff,strength=1,metallic=false,tile=0){
 const m=std(color,metallic?1:0,1)
 m.map=tex('prop-'+name+'.webp')
 m.normalMap=tex('prop-'+name+'-n.webp',false)
 m.normalScale.setScalar(strength)
 m.aoMap=m.roughnessMap=tex('prop-'+name+'-orm.webp',false)
 if(metallic)m.metalnessMap=m.roughnessMap
 if(tile)m.userData.tile=tile
 return m
}
export const hardware=color=>prop('patina',color,.78,true,.54)
export const limestone=color=>prop('limestone',color,.65,false,1.48)
// A tileable film of moisture breaks up highlights across the stone.
// The normal map still describes individual stones and mortar joints.
let damp
function dampMap(){
 if(damp)return damp
 const {width:n,data}=weather().image
 const pixels=new Uint8Array(n*n*4)
 const at=(x,y)=>data[(x%n)+(y%n)*n]/255
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=(x+y*n)*4
  const wet=T.MathUtils.smoothstep(.59*at(x,y)+.27*at(y*3,x*3)+.14*at(11*x,11*y),.28,.73)
  // The other channels carry broad weathering and fine mineral runs.
  pixels[k]=data[x+y*n]
  pixels[k+1]=Math.round(246-137*wet)
  pixels[k+2]=Math.round(255*(.73*at(x*4,y)+.27*at(x*13,3*y)))
  pixels[k+3]=255
 }
 damp=new T.DataTexture(pixels,n,n)
 damp.wrapS=damp.wrapT=T.RepeatWrapping
 damp.magFilter=T.LinearFilter;damp.minFilter=T.LinearMipmapLinearFilter
 damp.generateMipmaps=damp.needsUpdate=true
 damp.userData.shared=1
 return damp
}
export function surface(file,color,size,roughness=.85){
 const mat=std(color,0,roughness)
 mat.map=tex(file+'.jpg');mat.normalMap=tex(file+'-n.jpg',false)
 mat.normalScale.setScalar(.78);mat.userData.tile=size
 mat.roughnessMap=dampMap()
 const masonry=file!=='wood_table_001',flooded=currentMap()==='abbessberg'
 mat.customProgramCacheKey=()=>masonry?'weathered-stone-'+flooded:'weathered-wood'
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   // Porous joints stay matte. Smooth wet faces darken and catch the lamps.
   float pore=1.-smoothstep(.009,.095,dot(diffuseColor.rgb,vec3(.24,.67,.09)));
   roughnessFactor=mix(roughnessFactor,.91,pore*.65);
   diffuseColor.rgb*=.78+.24*texelRoughness.g;`)
  if(!masonry)return
  // Sample by world position so rain streaks cross the seams of adjacent
  // wall pieces. Use the existing packed map, including on small devices.
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   vec3 masonryPos=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec2 wallUV=vec2(masonryPos.x+.93*masonryPos.z,masonryPos.y+.028*masonryPos.z);
   vec3 age=texture2D(roughnessMap,wallUV*vec2(.065,.048)).rgb;
   float streak=smoothstep(.52,.86,age.b*.58+age.r*.42+.11*texelRoughness.r);
   float stain=smoothstep(.28,.78,age.r*.84+texelRoughness.b*.16);
   diffuseColor.rgb*=mix(vec3(1.18,1.12,1.04),vec3(.62,.68,.66),stain);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.56,.47),streak);
   roughnessFactor=mix(roughnessFactor,.38,.5*streak);
   ${flooded?`
   float lineHeight=masonryPos.y-${floodLevel}-.07*age.r-.04*age.b;
   float tide=1.-smoothstep(-.44,.09,lineHeight);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.58,.48),tide);
   diffuseColor.rgb+=vec3(.095,.103,.077)*(1.-smoothstep(.0,.076,abs(lineHeight)))*age.b;
   roughnessFactor=mix(roughnessFactor,.29,.79*tide);`:''}`)

 }
 return mat
}
function gradient(){
 let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d'),r=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [i,a] of [[0,1],[.16,.7],[.45,.23],[1,0]])r.addColorStop(i,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=r;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
export const soft=gradient()
export function glow(g,x,y,z,color,w,h,opacity=.7){
 let o=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity}))
 g.add(o);o.position.set(x,y,z);o.scale.set(w,h,1);return o
}
const plane=new T.PlaneGeometry();plane.userData.shared=1
export function pool(g,x,z,w,d,color,opacity,y=.014){
 let o=mesh(g,plane,new T.MeshBasicMaterial({map:soft,color,transparent:true,depthWrite:false,blending:color?T.AdditiveBlending:T.NormalBlending,opacity}),x,y,z);o.scale.set(w,d,1);o.rotation.x=-PI/2;return o
}
function shaft(g,x,y,z,length,w,h,opacity,fall){
 const geo=new T.CylinderGeometry(.5,.5,1,18,1,true)
 let pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){let t=pos.getY(i)+.5;pos.setXYZ(i,t*length,pos.getX(i)*h*(1+t*.22)-fall*t,pos.getZ(i)*w*(1+t*.18))}
 geo.computeVertexNormals()
 // Measure the view ray's distance to the beam axis in elliptical coordinates.
 // This softens the whole silhouette, even when a pillar clips the shaft.
 const mat=new T.ShaderMaterial({
  uniforms:{power:{value:opacity},shape:{value:new T.Vector4(length,w,h,fall)}},
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 p;varying vec3 eye;
    void main(){p=position;eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float power;uniform vec4 shape;varying vec3 p,eye;
   vec2 offset(vec3 q){return (q.yz+vec2(q.x*shape.w/shape.x,0.))*2./shape.zy;}
   void main(){
    vec2 a=offset(p),dir=a-offset(eye);
    vec2 orth=vec2(dir.y,-dir.x)/max(.0001,length(dir));
    float v=dot(a,orth)/(1.+.2*p.x/shape.x);
    float edge=1.-smoothstep(.1,1.,abs(v));
    float streak=.8+.12*sin(v*32.)+.06*cos(v*87.);
    float falloff=clamp(1.-p.x/shape.x,0.,1.);
    gl_FragColor=vec4(1.,.52,.21,power*edge*streak*falloff);
   }`
 })
 return mesh(g,geo,mat,x,y,z)
}
export function sunlight(g,{start,end,y,z,fall},width){
 const length=end-start,mid=(start+end)*.5
 let splinters=group(g),splinterMat=std(0x54331c),edge=lit(0xffd06a)
 for(let i=0;i<22;i++){
 let s=i%2?1:-1,v=rand(-.43,.43),r=rand(.031,.126)
 let o=mesh(splinters,new T.DodecahedronGeometry(r),i%6===0?edge:splinterMat,start-.05,y+(i<11?s*.459:v),z+(i<11?v:s*.49))
 o.scale.set(1,rand(.55,1.4),rand(.55,1.55));o.rotation.x=rand(0,6)
 }
 compact(splinters)
 shaft(g,start,y,z,length,width,1.05,.47,length*fall)
 if(!handheld)for(let i=-1;i<=1;i++)shaft(g,start,y+i*.22,z+i*.18,length,width*.28,.13,.15,length*fall)
 glow(g,start+.17,y,z,0xffae40,4.5,4,.95)
 pool(g,mid,z,length,width*2.3,0xffa435,.9)
 glow(g,end-.05,y-fall*length,z,0xffae48,1.22,1.46,.42)
 let m=new T.MeshBasicMaterial({color:0xffbd50,transparent:true,opacity:.26,blending:T.AdditiveBlending,depthWrite:false})
 let o=mesh(g,plane,m,mid,.024,z);o.scale.set(length,width,1);o.rotation.x=-PI/2
}
// Panel geometry is already in world space after compact(). Draw one mesh
// per material and edit only the breached panel's triangle indices.
function batchPanels(scene,panels){
 const batches=new Map()
 for(const panel of panels){
  panel.ranges=[]
  for(const obj of panel.part.children){
   if(!batches.has(obj.material))batches.set(obj.material,[])
   batches.get(obj.material).push({panel,geometry:obj.geometry})
  }
  panel.part.removeFromParent()
  panel.part.clear()
 }
 for(const [material,items] of batches){
  const geometry=mergeGeometries(items.map(item=>item.geometry))
  const obj=mesh(scene,geometry,material)
  obj.castShadow=!material.isMeshBasicMaterial
  obj.receiveShadow=true
  const index=geometry.index
  let start=0
  for(const item of items){
   const end=start+item.geometry.index.count
   item.panel.ranges.push({index,start,original:index.array.slice(start,end)})
   start=end
  }
 }
}
export function setPanel(panel,visible){
 if(panel.part.visible===visible)return
 panel.part.visible=visible
 if(!panel.ranges)return
 for(const {index,start,original} of panel.ranges){
  if(visible)index.array.set(original,start)
  else index.array.fill(0,start,start+original.length)
  index.needsUpdate=true
 }
}
export function cathedral(scene){
 const world=buildWorld(scene)
 if(currentMap()==='descent')return world
 ground(scene,world.colliders,{tex,hardware})
 architecture(scene,{surface,hardware})
 if(currentMap()==='vesper')dressVesper(scene)
 return world
}
function buildWorld(scene){
 if(currentMap()==='graveyard')return cemetery(scene)
 if(currentMap()==='descent')return catacombs(scene)
 if(currentMap()==='choir')return choir(scene)
 if(currentMap()!=='vesper')return vault(scene)
 let stone=surface('medieval_blocks_03',0xb0a8a0,3.2),rock=surface('rough_block_wall',0x978e83,2.45),floor=std(0xc6c9d0,.035,.58),wood=surface('wood_table_001',0x886b50,2),boards=surface('wood_table_001',0xe9b278,2),iron=hardware(0x544f4b),brass=hardware(0xd69b46),cloth=std(0x671618),wax=prop('wax',0xd8b68b,.61),black=std(0x100e0c),hot=lit(0xffbe5b),white=lit(0xfff0bc)
 floor.map=tex('flagstone.webp');floor.normalMap=tex('flagstone-n.webp',false);floor.roughnessMap=tex('flagstone-r.webp',false);floor.userData.tile=3.32;floor.normalScale.set(.66,.66)
 cloth.normalMap=tex('weave-n.webp',false);cloth.normalScale.setScalar(.47)
 const tapestry=std(0xffffff);tapestry.map=tex('vestment.webp');tapestry.side=T.DoubleSide
 const border=hardware(0xc8a66c)
 const warmGlass=lit(0xffd994);warmGlass.color.multiplyScalar(2.7)
 const wicks=[]
 let env=group(scene),colliders=[],shutters=[],lights=[],fx=group(scene)
 function block(m,x,y,z,w,h,d,p=env){
 let o=mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z),a=o.geometry.attributes
 const tile=m.userData.tile
 if(tile){
  const du=Math.random(),dv=Math.random()
  for(let i=0;i<a.uv.count;i++){
   const nx=Math.abs(a.normal.getX(i)),ny=Math.abs(a.normal.getY(i))
   // All room slabs, thresholds and stair treads use the same grid.
   if(m===floor&&ny)a.uv.setXY(i,(x+a.position.getX(i))/tile,-(z+a.position.getZ(i))/tile)
   else a.uv.setXY(i,du+a.uv.getX(i)*(nx?d:w)/tile,dv+a.uv.getY(i)*(ny?d:h)/tile)
  }
 }
 return o}
 // Capture the solid roof sections and west masonry before batching.
 // Empty space between rafters and broken panels cannot hold a bolt.
 // Keep the columns and pews in their own batches so lightning can cast
 // their silhouettes indoors without including the sealed exterior walls.
 const furnishings=group(scene)
 const mounts=[]
 function support(...args){
  const o=block(...args)
  mounts.push(new T.Box3().setFromObject(o))
  return o
 }
 function obstacle(x,z,w,d,h,kind){colliders.push({x,z,w:w/2,d:d/2,h,kind})}
 block(floor,0,-.13,0,21,.25,31)
 for(let s of [-1,1]){
 if(s<0){support(stone,-10.4,8.65,0,.8,10.7,30);support(rock,-10.4,.29,0,.8,.58,30)}
 for(let z of [-12.5,-7.5,-2.5,2.5,7.5,12.5]){
 if(s>0)block(rock,s*9.95,5.3,z,.7,10.6,1.24)
 else{
 support(rock,-9.95,6.94,z,.7,7.32,1.24)
 support(rock,-9.95,.41,z,.7,.82,1.24)
 for(let k of [-1,1])support(rock,-10.12,2.05,z+k*.78,.62,2.48,.47)
 block(hot,-10.46,2.04,z,.06,2.49,1.22)
 for(let j=0;j<3;j++){
 let y=1.23+j*.82,part=group(scene)
 for(let r=0;r<3;r++){
 let split=rand(-.34,.34),yy=y+(r-1)*.272
 for(let k of [-1,1]){
 let w=.593-split*k
 let o=block(stone,-9.99+rand(-.055,.055),yy,z+(split+k*.599)*.5,.55,.264,w,part)
 o.rotation.x=rand(-.018,.018)
 }
 }
 let crackZ=z+rand(-.21,.21)
 for(let k=0;k<5;k++){let yy=y-.38+k*.151,next=crackZ+rand(-.165,.165);line(part,hot,[-9.64,yy,crackZ],[-9.64,yy+.151,next],.008,.013,5);crackZ=next}
 compact(part);shutters.push({part,y,z,stone:true})
 }
 }

 
 const pillarStart=env.children.length
 const x=s*4
 colliders.push({x,z,w:.66,d:.66,h:13.2,radius:.88,
  sections:[[0,.28,.88],[.28,.6,.74],[.6,6.17,.63],[6.17,6.91,.79],[6.91,13.2,.49]]})
 pool(fx,x,z,4.6,4.6,0,.95)
 for(let [y,a,b,h] of [[.14,.85,.88,.28],[.37,.66,.8,.2],[.53,.61,.66,.13],[3.4,.49,.55,5.8],[6.3,.65,.54,.32],[6.55,.79,.67,.21],[6.73,.8,.8,.15],[10,.44,.5,6.4]]){
 let o=cyl(env,rock,x,y,z,a,b,h,12),uv=o.geometry.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*a*2.5,uv.getY(j)*h/2.5)
 }
 // Unwrap the long attached shafts by circumference and height.
 for(let a=0;a<8;a++){
  const t=a*PI/4,shaft=cyl(env,stone,x+.5*Math.cos(t),3.41,z+.5*Math.sin(t),.1,.14,5.76,8)
  const {uv,normal}=shaft.geometry.attributes
  for(let i=0;i<uv.count;i++)if(Math.abs(normal.getY(i))<.5)
   uv.setXY(i,a*.127+uv.getX(i)*.24*PI/stone.userData.tile,uv.getY(i)*5.76/stone.userData.tile)
 }
 for(let y of [.65,3.85,6.1,6.85])cyl(env,rock,x,y,z,.68,.68,.105)
 furnishings.add(...env.children.slice(pillarStart))
 if(z<12.5){
  arch(x,6.7,z,x,6.7,z+5,3.05,.24)
  archivolt(env,stone,x,6.7,z,x,z+5,3.05,.24)
 }
 arch(x,6.7,z,s*10,6.7,z,3.6,.22)
 if(s===1)arch(-4,6.7,z,4,6.7,z,5.45,.29)
 if(z===-12.5||z===-2.5||z===7.5){
 const drape=new T.PlaneGeometry(1.46,3.94,40,10),pos=drape.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i),v=pos.getY(i),fold=Math.sin(u*21+.38*v)
  pos.setXYZ(i,u,v+(v< -1.96?rand(-.18,.06)+.3*Math.abs(u):0),.062*fold+.025*Math.cos(u*36-.53*v)+.025*v)
 }
 drape.computeVertexNormals();mesh(env,drape,tapestry,x,4.45,z+.83)
 line(env,brass,[x-.91,6.46,z+.81],[x+.91,6.46,z+.81],.033)
 for(let k of [-1,1])oval(env,brass,x+k*.94,6.46,z+.81,.066,.066,.066)
 }
 candles(x-s*.92,z+.74,0,4)
 }
 for(let z of [-10,-5,0,5,10]){
 if(s<0){
 block(hot,-10.65,1.95,z,.03,2.8,3.1)
 for(let ix=-1;ix<=1;ix++)for(let iy=0;iy<3;iy++){
 let y=1.04+iy*.91,zz=z+ix*.99,part=group(scene)
 for(let k=-1;k<=1;k++){let o=block(boards,-10,y+k*.301,zz,.17,.294,.99,part);o.rotation.x=rand(-.023,.023)}
 block(wood,-9.9,y,zz,.055,.13,1.08,part).rotation.x=ix===-1?.62:-.62
 for(let side of [-1,1])for(let v of [-1,1])box(part,iron,-9.9,y+v*.31,zz+side*.4,.05,.052,.052)
 compact(part);shutters.push({part,y,z:zz})
 }
 for(let u of [-1,1])support(rock,-9.87,1.93,z+u*1.59,.42,2.96,.25)
 block(rock,-9.87,.54,z,.48,.14,3.48);block(rock,-9.87,3.4,z,.48,.18,3.48)
 glow(fx,-9.62,1.8,z,0xff8a3a,3.7,2.6,.105)
 }else if(Math.abs(z)!==5){
 block(wood,9.615,1.7,z,.2,3.4,2.6)
 for(let k=-4;k<=4;k++)block(iron,9.47,1.7,z+k*.3,.08,3.4,.042)
 for(let y of [.5,2.4,3.2])block(iron,9.46,y,z,.1,.12,2.7)
 }
 for(let k of [-1,1]){
 let x=s*(s<0?9.94:9.64),zz=z+k*.62
 block(s<0?warmGlass:brass,x,6.12,zz,.09,4.1,1.02)
 for(let j=-1;j<=1;j++)block(iron,s*(s<0?9.84:9.56),6.1,zz+j*.36,.12,4.2,.036)
 for(let j=0;j<6;j++)block(iron,s*(s<0?9.83:9.55),4.1+j*.8,zz,.12,.055,1.06)
 for(let j of [-1,1])line(env,rock,[s*(s<0?9.82:9.54),8.1,zz+j*.5],[s*(s<0?9.82:9.54),8.88,zz],.13)
 }
 if(s<0){
 glow(fx,-9.62,6,z,0xffb14f,5,7,.66)
 pool(fx,-6.7,z,6,3.2,0xf7943f,.11)
 }
 }
 for(let z of [-7.5,-2.5,2.5,7.5]){
 const pewStart=env.children.length
 let x=s*2.18;obstacle(x,z,2.28,.79,1,'pew')
 block(wood,x,.48,z,2.24,.14,.75);block(wood,x,.74,z+.34,2.24,.54,.12).rotation.x=.12
 block(wood,x,1.02,z+.38,2.34,.08,.17)
 block(wood,x,.46,z+.421,2.16,.055,.064)
 for(let j=-3;j<=3;j++){
  let xx=x+j*.29
  block(wood,xx,.701,z+.42,.034,.434,.038)
  for(let d of [-1,1]){
   line(env,wood,[xx,.86,z+.431],[xx+.106*d,.959,z+.44],.025,.017,6)
  }
 }
 for(let side of [-1,1]){
  const xx=x+side*1.067
  block(wood,xx,.69,z+.375,.147,.81,.16)
  cyl(env,wood,xx,1.107,z+.375,.052,.094,.13,8)
  oval(env,wood,xx,1.184,z+.375,.074,.09,.074)
  box(env,brass,xx,.798,z+.462,.014,.157,.009)
  box(env,brass,xx,.834,z+.463,.076,.016,.008)
 }
 for(let k of [-1,1]){block(wood,x+k*1.05,.4,z,.14,.8,.83);block(wood,x+k*1.05,.85,z,.18,.1,.88)}
 furnishings.add(...env.children.slice(pewStart))
 pool(fx,x,z,4.2,2.6,0,.95)
 }
 for(let z=-14;z<=14;z+=2)block(border,s*1.05,.001,z,.024,.01,1.96)
 // Frame each end wall with one arch carried by a pair of responds.
 // A springing point on the centreline would hang above the exit.
 for(const z of [-14.4,14.4]){
  const x=6.42*s
  block(rock,x,5,z,.98,10,.95);obstacle(x,z,.98,.95,10)
  for(const y of [.21,5.44,5.72,9.86])block(stone,x,y,z,1.09,.21,1.04)
  if(s>0){
   arch(-6.42,5.6,z,6.42,5.6,z,7.75,.255)
   archivolt(env,stone,-6.42,5.6,z,6.42,z,7.75,.255)
  }
 }
 }
 function arch(x,y,z,X,Y,Z,h,r){
 for(let k of [-1,1]){let pts=[];for(let i=0;i<=14;i++){let a=i/14,t=.5+k*.5*(1-a*a);pts.push(new V(x+(X-x)*t,y+h*a*(1.55-.55*a),z+(Z-z)*t))}
 const curve=new T.CatmullRomCurve3(pts),rib=new T.TubeGeometry(curve,14,r,8,false)
 const uv=rib.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*curve.getLength()/2.9,uv.getY(i)*PI*r*.68)
 mesh(env,rib,rock)}
 }
 // The wax and charred wick stay in the masonry batch. Only the
 // flames move, in one instanced draw shared by every room.
 function taper(x,y,z,h){
  const lip=[[.051,0],[.045,h-.012],[.041,h],[.028,h-.008],[0,h-.011]]
  const shape=new T.LatheGeometry(lip.map(([r,t])=>new T.Vector2(r,t)),handheld?8:12)
  mesh(env,shape,wax,x,y,z)
  cyl(env,black,x,y+h+.001,z,.002,.003,.026,5)
  wicks.push(new V(x,y+h+.004,z))
 }
 function candles(x,z,y,n,power=0,radius=2.8){
  // Grow out from the centre so neighbouring tapers never intersect.
  let high=0
  for(let i=0;i<n;i++){
   const h=rand(.13,.47),a=i*2.4+x+rand(-.09,.09),r=.123*Math.sqrt(i)*rand(.97,1.03)
   high=Math.max(h,high)
   taper(x+r*Math.cos(a),y,z+.82*r*Math.sin(a),h)
  }
  lights.push({x,y:y+high+.105,z,p:power||.84+n*.109,color:0xffa55c,r:radius,candle:true})
 }
 for(let s of [-1,1])block(stone,-10.35,1.93,14.24*s,.7,2.76,1.54)
 // Longitudinal timbers under the damaged roof support the hanging hunters.
 for(const x of [-6.72,-1.86,1.86,6.72]){
  support(wood,x,11.64,0,.39,.38,29.9)
  for(let z=-12.5;z<15;z+=5)block(iron,x,11.636,z,.415,.408,.16)
 }
 // The shattered roof lets the sun and rain reach the nave.
 const gaps=Array.from({length:20},()=>[])
 for(let s of [-1,1])for(let i=0;i<20;i++){
 let w=rand(3.4,9.2),z=-14.25+1.5*i
 gaps[i].push(s*(10-w))
 block(rock,s*(10-w/2),12.82,z,w,.42,1.49).rotation.z=-s*.094
 if(i%3===0)block(wood,s*5,12.38,z,10,.23,.28).rotation.z=-s*.1
 }
 const skyMesh=dusk(tex('vespers.webp'))
 scene.add(skyMesh)
 const weather=storm(scene,gaps,skyMesh)
 for(let s of [-1,1])for(let i=0;i<22;i++){
 const len=rand(1,7),z=rand(-15,15)
 block(wood,s*(8-len*.46),12.24+rand(-.35,.24),z,len,.25,rand(.16,.38)).rotation.z=s*rand(-.35,.15)
 }
 for(let z of [-10,0,10]){
 let y=7.82;line(env,iron,[0,y,z],[0,13.5,z],.035)
 mesh(env,new T.TorusGeometry(1.35,.069,7,36),iron,0,y,z).rotation.x=PI/2
 for(let i=0;i<12;i++){let a=PI*i/6,x=1.35*Math.cos(a),b=z+1.35*Math.sin(a);cyl(env,brass,x,y+.14,b,.06,.075,.32);taper(x,y+.3,b,.14)
 if(i%3===0)line(env,iron,[x,y,b],[0,y+2,z],.023)}
 glow(fx,0,y+.3,z,0xffb269,5.3,1.4,.15)
 }
 let rose=new T.MeshBasicMaterial({map:tex('rose.png'),fog:false});rose.color.multiplyScalar(1.08)
 glassLight(fx,rose.map)
 mesh(env,new T.CircleGeometry(3.68,80),rose,0,8.6,-14.6)
 for(let [r,m] of [[3.75,brass],[3.97,rock],[4.17,stone]])mesh(env,new T.TorusGeometry(r,.12,10,72),m,0,8.6,-14.55)
 glow(fx,0,8.55,-14.45,0xff9c3c,13,13,.16)
 block(rock,0,5.38,14.52,6.82,.34,.46)
 block(brass,0,4.52,14.23,.106,1.72,.09)
 block(brass,0,4.79,14.23,.96,.107,.09)
 const doors=[]
 for(let s of [-1,1]){
  const leaf=group(scene,s*3.26,0,14.58)
  for(let i=0;i<9;i++)block(wood,-s*(.184+.362*i),2.75,0,.359,5.5,.24,leaf)
  for(let y of [.7,2.5,4.8]){
   block(iron,-s*1.61,y,-.14,3.2,.15,.09,leaf)
   for(let j=0;j<7;j++)oval(leaf,brass,-s*(.2+.45*j),y,-.195,.04,.04,.03)
  }
  mesh(leaf,new T.TorusGeometry(.152,.028,6,24),brass,-s*2.91,2.1,-.23)
  compact(leaf);doors.push({leaf,s})
  for(let z of [-12,-6,1,9])candles(s*9.1,z,0,8)
 }
 const yard=group(scene)
 block(rock,0,-.16,23,22,.26,17,yard)
 for(const s of [-1,1]){
  block(stone,5.3*s,.49,23,.81,1.07,16,yard)
  for(let i=0;i<8;i++){
   const x=s*(2.6+Math.sin(i*3.76)),z=16+i*2.24,y=1.12+.32*Math.sin(i*9)
   block(rock,x,y*.5,z,.6,y,.51,yard)
   block(rock,x,y+.39,z,.12,1,.12,yard)
   block(rock,x,y+.55,z,.69,.13,.12,yard)
  }
 }
 compact(yard)
 const horizon=glow(yard,0,3.8,26,0xffac5a,24,15,.91)
 const opening=glow(scene,0,2.2,14.1,0xffc380,9,8,.57)
 const spill=pool(scene,0,12.74,7,8,0xff9c40,.68)
 let swing=0
 obstacle(0,-12.3,6,2,1.45)
 block(rock,0,.22,-12.3,6,.44,2);block(stone,0,.88,-12.3,4.8,.92,1.44);block(rock,0,1.39,-12.3,5.3,.18,1.8)
 block(cloth,0,.99,-11.54,1.4,1.08,.09);block(cloth,0,1.5,-12.25,1.4,.06,1.75)
 block(brass,0,2.98,-12.7,.16,3.04,.16);block(brass,0,3.55,-12.7,1.64,.16,.16)
 for(let s of [-1,1]){candles(s*1.78,-12,1.49,10);candles(s*2.9,-10.85,0,9)}
 for(let i=0;i<370;i++){
 let x=rand(-9.6,9.6),z=rand(-14.6,14.6),r=rand(.015,.16)*(Math.abs(x)>5?1.4:.56)
 let o=mesh(env,new T.DodecahedronGeometry(r,0),rock,x,.035,z);o.rotation.set(rand(0,3),rand(0,3),rand(0,3));o.scale.set(rand(.75,1.6),.42,rand(.55,1.4))
 }
 for(let i=0;i<40;i++){let x=rand(-9,9),z=rand(-14,14);pool(fx,x,z,rand(.6,3),rand(.5,4),0,.33)}
 const {skull,finish}=charnel(scene)
 wings({taper,skull,lights,env,fx,block,support,stone,rock,wood,cloth,brass,iron,floor,arch,candles,colliders})
 buildAnnexes({skull,env,fx,block,stone,rock,wood,brass,iron,floor,arch,candles,colliders,lights,cloth})
 const forge=foundry({scene,block,support,stone,rock,iron,brass,wood,floor,arch,lights})
 const setRoutes=labyrinth({skull,scene,env,fx,colliders,lights,block,support,arch,stone,rock,wood,iron,brass,floor,cloth,candles,batchPanels})
 const fire=ossuary({skull,colliders,env,fx,block,support,stone,rock,wood,brass,iron,arch,lights})
 const candleTime=candleFire(fx,wicks)
 const updateSkulls=finish()
 compact(furnishings)
 for(const part of furnishings.children)part.layers.enable(3)
 compact(env)
 batchPanels(scene,shutters)
 const ambient=new T.HemisphereLight(0xa7c4e3,0x463c47,1.06);scene.add(ambient)
 const sun=new T.DirectionalLight(0xffbc79,3.5);sun.position.set(-.37,24,14.58);sun.target.position.set(5,0,-5);scene.add(sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-25,right:25,top:22,bottom:-22,near:.1,far:61});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(handheld?1024:2048);sun.shadow.normalBias=.024;sun.shadow.bias=-.0004;scene.add(sun)
 for(let [x,y,z,p] of [[0,3.35,-10.6,22],[-8,3,5,30],[7,1.8,1,13],[0,4,11,9],[-8,3,-5,27]]){
  lights.push({x,y,z,p,r:10,color:0xff9b50})
 }
 for(const [x,y,z,p,c] of [[17.7,5.8,-.86,23,0x9fbce2],[16,2,-13.9,16,0xff7425],[-3.5,2.95,-20,29,0xff953c],[4,3.4,-20,27,0xe26a31],[13.7,2.85,-20.3,44,0xff6032]]){
  lights.push({x,y,z,p,r:11,color:c})
 }
 const fill=new T.DirectionalLight(0x93b9ec,.88);fill.position.set(1,4,-5);scene.add(fill)
 const dust=[]
 for(let i=0;i<(handheld?600:1900);i++)dust.push(rand(-10,10),rand(.01,10),rand(-15,15))
 const motes=particles(dust,braziers)
 scene.add(motes)
 // Keep the number of GPU lights fixed, including on the phone. Torches
 // beyond the nearest ten retain their baked bounce on the stone.
 // Keep these first among the unshadowed point lights. The same slot
 // index selects the lamp and its visibility tile in the material shader.
 const lamps=Array.from({length:lampCount},()=>{
  const l=new T.PointLight(0,0,10,2);scene.add(l);return l
 })
 for(const [i,l] of lights.entries())l.phase=i*7.33
 const dayFog=scene.fog.color.clone()
 const lighting=illumination(scene,lights,colliders)
 const firelight={direction:new V(),warm:0,cold:0}
 function configureRoutes(seed){
  if(!setRoutes(seed))return false
  lighting.rebake()
  return true
 }
 return {colliders,shutters,mounts,weather,lighting,firelight,configureRoutes,animate(t,escaped,dt,eye,actors=[]){
  const dark=1-skylight(eye.x,eye.z)
  skyMesh.position.copy(eye)
  skyMesh.material.uniforms.clock.value=t
  candleTime.value=t
  forge(t,eye);fire(t);updateSkulls(eye)
  scene.fog.color.copy(dayFog)
  firelight.direction.set(0,0,0);firelight.warm=firelight.cold=0
  swing=escaped?Math.min(1,swing+dt*.74):0
  const reveal=T.MathUtils.smoothstep(swing,0,1)
  for(const {leaf,s} of doors)leaf.rotation.y=s*reveal*1.47
  yard.visible=spill.visible=opening.visible=reveal>0
  opening.material.opacity=.51*reveal
  horizon.material.opacity=.9*reveal
  ambient.intensity=.91-.35*reveal
  motes.material.uniforms.clock.value=t
  for(const l of lights){
   const phase=l.phase
   const flutter=flicker(t,phase)
   // Sum the changing output of a bank of tapers into one warm key.
   const pulse=l.candle?1+.065*Math.sin(t*5.2+l.x+Math.sin(t*2.8))+.047*Math.cos(t*11.4+phase):1
   l.power=l.p*(l.flame?flutter:pulse)
   const dx=l.x-eye.x,dy=l.y-eye.y,dz=l.z-eye.z
   l.range=Math.hypot(dx,dz,dy*.55)
   // Keep distant votives out of the ten slots. Fade them below the
   // room keys as the hunter leaves their small pool of light.
   l.rank=l.candle?l.range*2.25+90*T.MathUtils.smoothstep(l.range,l.r*.68,l.r):l.range
   if((l.flame||l.candle)&&l.range<l.r){
    const direct=l.visible?l.visible(-dx,-dz):1
    const w=(.12+.88*direct)*l.power*(1-T.MathUtils.smoothstep(l.range,1,l.r))/(1.6+dx*dx+dy*dy+dz*dz)
    if(l.flame?.[4])firelight.cold+=w
    else firelight.warm+=w
    firelight.direction.x+=dx*w;firelight.direction.y+=dy*w;firelight.direction.z+=dz*w
   }
  }
  lights.sort((a,b)=>a.rank-b.rank)
  // Fade out lights before a slot is reassigned at the edge of the budget.
  const cutoff=lights[lampCount].rank
  for(const [i,lamp] of lamps.entries()){
   const l=lights[i]
   const mask=lighting.slots[i]
   if(l.mask)mask.copy(l.mask)
   else mask.set(0,0,0,0)
   lamp.userData.clearPath=l.visible
   lamp.position.set(l.x,l.y,l.z)
   if(l.flame)sway(lamp,mask,t,l)
   lamp.color.setHex(l.color);lamp.distance=l.r
   lamp.intensity=l.power*T.MathUtils.smoothstep(cutoff-l.rank,0,1.55)
  }
  lighting.project(actors,lamps)
  return dark
 }}
}
