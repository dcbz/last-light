import * as T from './three.js'
import {weather} from './atmosphere.js'

// A single mipmapped grain sample provides the colour and slope of the
// same pits. Zero-mean channels settle back to the base map at a distance.
let grain
function relief(){
 if(grain)return grain
 const {width:n,data}=weather().image
 const rgba=new Uint8ClampedArray(n*n*4)
 const at=(x,y)=>data[(x+n)%n+(y+n)%n*n]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+n*y),h=at(x,y)
  const dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1)
  const cut=h-.25*(at(x-4,y)+at(x+4,y)+at(x,y-4)+at(x,y+4))
  rgba[i]=128+dx*1.9;rgba[i+1]=128+dy*1.9
  rgba[i+2]=128+cut*2.3;rgba[i+3]=255
 }
 grain=new T.DataTexture(new Uint8Array(rgba.buffer),n,n)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.anisotropy=2
 grain.generateMipmaps=grain.needsUpdate=true
 grain.userData.shared=1
 return grain
}

// Install before the light field wraps the material. Leave the larger
// mortar pattern, painted decoration and prop atlases intact.
export function dressVesper(scene){
 const seen=new Set()
 scene.traverse(({material:m})=>{
  if(!m?.normalMap||!m.map||seen.has(m))return
  seen.add(m)
  const name=m.map.userData.path?.split('/').pop().split('.')[0]
  const timber=name==='wood_table_001'
  if(!timber&&!['flagstone','medieval_blocks_03','rough_block_wall','prop-limestone'].includes(name))return
  const size=m.userData.tile||1.92
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-grain-'+size+'-'+timber
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer)
   shader.uniforms.grainMap={value:relief()}
   shader.fragmentShader='uniform sampler2D grainMap;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
     vec2 grainUV=vMapUv*${size.toFixed(2)}*${timber?'vec2(1.15,5.2)':'vec2(3.12)'};
     vec3 grain=texture2D(grainMap,grainUV).rgb-vec3(.502);
     diffuseColor.rgb*=1.+grain.b*1.18;`)
    .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
     .replace('mapN.xy *= normalScale;',`mapN.xy *= normalScale;
      mapN.xy+=grain.xy*${timber?'vec2(.10,.39)':'vec2(.60)'};
      roughnessFactor=clamp(roughnessFactor-grain.b*.14,.2,1.);`))
  }
 })
}
