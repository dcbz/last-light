import {castShadows} from './cast-shadows.js'
import * as T from './three.js'

const {smoothstep:s,lerp}=T.MathUtils
export const lampCount=10
// Sky visible from the ground plan. Light reaches through the openings,
// falling off sooner at the jambs than in the middle of each passage.
export function skylight(x,z){
 if(x>55)return .47
 const south=s(z,6.78,7.42)
 const east=s(x,22.4,23.5)
 const opening=1-s(Math.abs(z-4.5),.96,2.03)
 const door=lerp(east,s(x,20.7,29.4),opening)
 const crypt=s(-z,12.15,18.55)
 const link=s(-z,15.5,18.3)*(1-s(-z,22.15,24.1))
 const north=s(x,18.5,19.6)
 const vault=lerp(north,s(x,16.7,24.6),link)
 const roof=lerp(door,vault,crypt)
 const outside=1-.58*crypt
 const sky=lerp(outside,.009+.15*s(x,40,46),roof)
 const cellar=1-s(z,-27,-24.6)
 // The casting yard opens to the sky between the crypt stair and
 // Clockmakers’ Row. Shade the gallery on its north side.
 const yard=s(x,31.9,37.2)*s(-z,23.6,27.6)
 return lerp(lerp(lerp(sky,1,south),.009+.039*(1-s(x,14,24)),cellar),
  .72-.37*s(-z,31.7,34.2),yard)
}

// Store a soft visibility mask per wall lamp. Sample the actual wall, pier
// and screen footprints once at load time instead of rendering shadow maps
// for ten moving light slots every frame. Movable enemies are receivers.
const fieldSize=416,tile=64
function bake(lights,colliders,previous,sun,west,north,terraced){
 const fires=lights.filter(l=>l.flame)
 const side=Math.ceil(Math.sqrt(fires.length)),width=side*tile
 const masks=previous?.shadows.image.data??new Uint8Array(width*width)
 const field=previous?.sky.image.data??new Uint8Array(fieldSize*fieldSize*4)
 if(previous)field.fill(0)
 for(let j=0;j<fieldSize;j++)for(let i=0;i<fieldSize;i++){
  const x=(i+.5)/4-west,z=(j+.5)/4-north,k=(j*fieldSize+i)*4
  const sky=sun(x,z)
  field[k]=Math.round(255*sky)
  field[k+1]=Math.round(255*s(sky,.25,1))
 }
 for(const [index,l] of fires.entries()){
  const u=index%side*tile,v=Math.floor(index/side)*tile
  const scale=(tile-2)/(2*l.r)
  l.mask=new T.Vector4((u+tile/2-l.x*scale)/width,(v+tile/2-l.z*scale)/width,scale/width,1)
  const low=l.y<0
  const walls=colliders.filter(b=>!b.raised&&!b.base&&b.h>l.y-.45&&(terraced?(b.low??0)<=l.y:low?b.low<0:!(b.low>1))&&
   Math.abs(b.x-l.x)<b.w+l.r&&Math.abs(b.z-l.z)<b.d+l.r)
  const lit=(dx,dz)=>{
   const ix=1/(dx||1e-6),iz=1/(dz||1e-6)
   for(const b of walls){
    const x=(b.x-l.x)*ix,z=(b.z-l.z)*iz,w=b.w*Math.abs(ix),d=b.d*Math.abs(iz)
    // Leave the receiving face illuminated up to the masonry.
    if(Math.max(x-w,z-d,0)<Math.min(x+w,z+d,.985))return 0
   }
   return 1
  }
  for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
   const dx=(i+.5-tile/2)/scale,dz=(j+.5-tile/2)/scale
   masks[(v+j)*width+u+i]=255*lit(dx,dz)
  }
  // Sample the same bilinear shadow on the first-person arms. Avoid
  // switching the whole gun between lit and unlit at the edge of a pier.
  l.visible=(dx,dz)=>{
   const x=u+tile/2-.5+dx*scale,z=v+tile/2-.5+dz*scale
   const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,k=j*width+i
   return lerp(lerp(masks[k],masks[k+1],a),lerp(masks[k+width],masks[k+width+1],a),b)/255
  }
  // Warm/cold diffuse bounce persists when a distant fire leaves the real
  // time light budget. Restrict it to this side of the masonry.
  for(let j=Math.floor((l.z+north-l.r)*4);j<=(l.z+north+l.r)*4;j++)
   for(let i=Math.floor((l.x+west-l.r)*4);i<=(l.x+west+l.r)*4;i++){
    if(i<0||j<0||i>=fieldSize||j>=fieldSize)continue
    const dx=(i+.5)/4-west-l.x,dz=(j+.5)/4-north-l.z
    const w=Math.max(0,1-(dx*dx+dz*dz)/(l.r*l.r))
    if(!w||!lit(dx,dz))continue
    const k=(j*fieldSize+i)*4+(l.flame[4]?3:2)
    field[k]=Math.min(255,field[k]+Math.round(216*w*w))
   }
 }
 if(previous){
  previous.sky.needsUpdate=previous.shadows.needsUpdate=true
  return previous
 }
 function texture(data,n,format){
  const t=new T.DataTexture(data,n,n,format)
  t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
 }
 return {sky:texture(field,fieldSize,T.RGBAFormat),shadows:texture(masks,width,T.RedFormat)}
}

// Modify only the cathedral's lit materials. Preserve skin, damage and
// dissolve shaders, and keep local light separate from the sun and sky.
const registered=new WeakSet()
export function illumination(scene,lights,colliders,sun=skylight){
 // Centre the western grounds so the choir aisle and Knell Court receive
 // its own sky and torch samples, with the same offset in the mist pass.
 const offset=scene.userData.descentOrigin
 const west=offset?.x??(scene.userData.choir||scene.userData.cemetery||scene.userData.flooded?38:16)
 const north=offset?.y??40
 const {sky,shadows}=bake(lights,colliders,undefined,sun,west,north,!!offset),casters=castShadows(lampCount)
 const slots=Array.from({length:lampCount},()=>new T.Vector4(0,0,0,0))
 scene.userData.lightField=sky
 // The mist uses the same shadow tiles and fading lights as the stone.
 const centers=slots.map(()=>new T.Vector4()),radiance=slots.map(()=>new T.Color())
 scene.userData.lampMist={centers,radiance,slots,shadows}
 function project(actors,lamps){
  casters.update(actors,lamps,slots)
  for(const [i,l] of lamps.entries()){
   const radius=Math.min(3.6,l.distance*.31)
   centers[i].set(l.position.x,l.position.y,l.position.z,radius)
   radiance[i].copy(l.color).multiplyScalar(Math.min(l.intensity,60)*.002)
  }
 }
 const begin=T.ShaderChunk.lights_fragment_begin
  .replace('getDirectionalLightInfo( directionalLight, directLight );','$&\n directLight.color *= area.g;')
  .replace('getPointLightInfo( pointLight, geometryPosition, directLight );',`$&
   #if UNROLLED_LOOP_INDEX < ${lampCount}
    if(directLight.visible && lampUV[ i ].z > 0.){
     directLight.color *= .035+.965*texture2D(lampShadow,lampUV[ i ].xy+floorPos*lampUV[ i ].z).r;
    }
    if(directLight.visible && lampUV[ i ].w > 1.5){
     directLight.color *= bodyShadow((geometryPosition-pointLight.position)*mat3(viewMatrix),float(UNROLLED_LOOP_INDEX));
    }
   #endif`)
 function mount(m){
  if(!m?.isMeshStandardMaterial||registered.has(m))return
  registered.add(m)
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-chapter-light'+west+'-'+north
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer)
   if(shader.uniforms.lightField)return
   shader.uniforms.lightField={value:sky}
   shader.uniforms.movingDepth={value:casters.map}
   shader.uniforms.lampShadow={value:shadows}
   shader.uniforms.lampUV={value:slots}
   shader.fragmentShader=`${casters.glsl}
    uniform sampler2D lightField,lampShadow;
    uniform vec4 lampUV[${lampCount}];\n`+shader.fragmentShader
    .replace('#include <lights_pars_begin>',T.ShaderChunk.lights_pars_begin
     .replace('normalize( lVector )','lVector * inversesqrt(max(.00001,dot(lVector,lVector)))')
     .replace('max( pow( lightDistance, decayExponent ), 0.01 )','(pow( lightDistance, decayExponent ) + .125)'))
    .replace('#include <lights_fragment_begin>',`
     vec2 floorPos=(cameraPosition-vViewPosition*mat3(viewMatrix)).xz;
     vec4 area=texture2D(lightField,(floorPos+vec2(${west}.,${north}.))/${fieldSize/4}.);
     ${begin}
     irradiance=irradiance*area.r+vec3(.158,.047,.013)*area.b+vec3(.025,.066,.125)*area.a;
    `)
    .replace('#include <fog_fragment>',T.ShaderChunk.fog_fragment
     .replace('fogColor, fogFactor','fogColor*(.046+.954*area.r), fogFactor'))
  }
  m.needsUpdate=true
 }
 return {slots,rebake(){bake(lights,colliders,{sky,shadows},sun,west,north,!!offset)},project,prepare(){scene.traverse(o=>mount(o.material))}}
}
