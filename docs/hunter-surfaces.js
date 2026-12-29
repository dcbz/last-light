// Linear packed maps store ambient occlusion, roughness, metalness and
// cavity in RGBA. Direct light gets fine cavity, indirect gets wider AO.
import * as T from './three.js'
import {std,tex} from './scene.js'
import {scatterSkin} from './skin-light.js'
import {handheld} from './touch.js'

const tile=(name,channel)=>tex('hunter-'+name+channel+'.webp',!channel)
export function pbr(name,color,relief){
 const m=std(color,1,1)
 m.map=tile(name,'')
 m.normalMap=tile(name,'-n')
 m.roughnessMap=m.aoMap=m.metalnessMap=tile(name,'-orm')
 m.normalScale.setScalar(relief)
 m.userData.finish=name
 m.customProgramCacheKey=()=>'hunter-pbr-'+name+handheld
 m.onBeforeCompile=shader=>{
  const hide=name==='hide'
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   diffuseColor.rgb*=mix(.62,1.,texelRoughness.a);
   ${hide?`
    vec2 grainUV=vMapUv.yx*vec2(2.81,3.17);
    float grain=texture2D(map,grainUV).r;
    float wear=smoothstep(.15,.64,grain*texture2D(map,vMapUv).r);
    float slope=length(fwidth(vNormal))/max(.02,length(fwidth(vViewPosition)));
    float rubbed=smoothstep(34.,120.,slope)*smoothstep(.17,.71,grain);
    diffuseColor.rgb=diffuseColor.rgb*(.76+.4*grain)+vec3(.049,.033,.019)*(.47*wear+.65*rubbed);
    roughnessFactor=clamp(roughnessFactor+.055-.07*rubbed,.37,.91);
   `:''}
  `)
  // Brushed fibres catch grazing light. Deep folds stay dark and the
  // broad lobe is limited to the scarf, lining and welt.
  if(name==='wool')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float fuzz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
   outgoingLight+=diffuseColor.rgb*reflectedLight.indirectDiffuse*fuzz*9.*texelRoughness.a;
   #include <opaque_fragment>
  `)
  if(hide&&!handheld)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
   T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',`
    mapN.xy+=.29*(texture2D(normalMap,grainUV).yx*2.-1.);
    mapN.xy*=normalScale;`))
 }
 return m
}
function complexion(){
 const m=std(0xffffff,0,1)
 m.map=tile('face','')
 m.normalMap=tile('skin','-n')
 m.normalScale.setScalar(.56)
 m.roughnessMap=m.aoMap=tile('skin','-orm')
 m.onBeforeCompile=shader=>{
  scatterSkin(shader,'.62')
  // Separate the pore scale from the full-face portrait. The T zone
  // reflects more light than the beard, and the cheeks carry a warm flush.
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 mm=(vMapUv-vec2(638./1254.,1.-651./1254.))*vec2(125.4,-126.67);
    float cheek=exp(-dot((abs(mm)-vec2(32.,5.))/16.,(abs(mm)-vec2(32.,5.))/16.));
    // Shield the upper face under the hood and cool the shadowed jaw.
    float hood=mix(.47,.88,smoothstep(-51.,-7.,mm.y));
    hood*=1.-.38*smoothstep(32.,49.,abs(mm.x));
    diffuseColor.rgb*=vec3(.85,.89,.93)*hood;
    diffuseColor.r+=.013*cheek;
    diffuseColor.rgb+=vec3(.01,.006,.004);
    float beard=smoothstep(7.,20.,mm.y+abs(mm.x)*.14)*(1.-exp(-mm.x*mm.x*.004-(mm.y-24.)*(mm.y-24.)*.024));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.64,.74,.85),beard);
    vec2 poreUV=vMapUv*.85;
   `)
   .replace('#include <roughnessmap_fragment>',T.ShaderChunk.roughnessmap_fragment.replace('vRoughnessMapUv','poreUV')+`
    roughnessFactor=clamp(roughnessFactor+.073+.1*smoothstep(6.,36.,mm.y)-.05*exp(-mm.x*mm.x*.008),.32,.83);
    diffuseColor.rgb*=.8+.2*texelRoughness.a;
   `)
   .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','poreUV'))
   .replace('#include <aomap_fragment>',T.ShaderChunk.aomap_fragment.replaceAll('vAoMapUv','poreUV'))
 }
 return m
}
export function materials(){
 const coat=pbr('hide',0x423c3d,.93),black=pbr('hide',0x302d2e,.63)
 const strap=pbr('hide',0x584131,.79),edge=pbr('hide',0x87634a,.49)
 const brass=pbr('metal',0xc49563,.53),silver=pbr('metal',0xeee8de,.45)
 const lining=pbr('wool',0x26222a,.71)
 // Oiled straps, burnished edges and matte trouser leather.
 strap.roughness=.88
 edge.roughness=.79
 black.roughness=1.19
 coat.side=lining.side=strap.side=T.DoubleSide
 const scale=pbr('metal',0x524639,.69),pupil=std(0x060508,0,.39)
 scale.roughness=1.26
 const hair=std(0x201b18,0,.89)
 hair.side=T.DoubleSide
 const cornea=new T.MeshPhysicalMaterial({map:tile('face',''),color:0xaaa59e,roughness:.39,clearcoat:.32,clearcoatRoughness:.16,specularIntensity:.36})
 return {coat,black,strap,edge,brass,silver,lining,face:complexion(),cornea,hair,scale,pupil}
}
