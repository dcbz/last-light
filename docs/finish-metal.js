import * as T from './three.js'
import {tex,std,mesh,PI} from './scene.js'

// A repeatable wear mask. The channels store fine tool marks, scratches
// through the finish and dirt separately, so a gouge can catch the light.
function wearMap(){
 const n=512,data=new Uint8Array(n*n*4)
 let seed=517
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<n;y++){
  const grain=rnd()
  for(let x=0;x<n;x++){
   const i=(y*n+x)*4
   data[i]=40+136*rnd()+grain*39
   data[i+2]=rnd()*255
   data[i+3]=255
  }
 }
 for(let j=0;j<890;j++){
  const x=rnd()*n,y=rnd()*n,a=(rnd()-.5)*(j%3?1:5),length=3+42*rnd()**5
  for(let k=0;k<length;k++){
   const i=((Math.floor(y+k*Math.sin(a))&511)*n+(Math.floor(x+k*Math.cos(a))&511))*4
   data[i+1]=Math.sin(PI*k/length)*(.52+.48*rnd())*255
  }
 }
 const t=new T.DataTexture(data,n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true
 return t
}
const wear=wearMap()
export function finish(m){
 m.map=tex('pitted.webp');m.roughnessMap=tex('pitted-r.webp',false)
 m.color.multiplyScalar(5.35)
 m.onBeforeCompile=shader=>{
  shader.uniforms.worn={value:wear}
  const vary='varying vec3 surfaceP, surfaceN;\n'
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   surfaceP=position;
   surfaceN=normal;`)
  shader.fragmentShader=vary+'uniform sampler2D worn;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 axis=abs(normalize(surfaceN));
    vec2 st=vec2(surfaceP.z+.68*surfaceP.x,surfaceP.y-.47*surfaceP.x+.18*surfaceP.z);
    if(axis.z>.92)st=surfaceP.xy;
    vec3 marks=texture2D(worn,st*4.43).rgb;
    float chamfer=1.-max(axis.x,max(axis.y,axis.z));
    float nick=smoothstep(.05,.29,chamfer)*smoothstep(.35,.81,marks.b);
    float cut=clamp(marks.g*.44+nick*.15,0.,1.);
    diffuseColor.rgb*=.68+.58*marks.r;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.2,.21),cut*.24);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(.21+.49*roughnessFactor+.19*marks.r-.23*cut,.19,.8);`)
   .replace('#include <opaque_fragment>',`// Cool skylight on grazing faces. Follow the actual light level in the crypt.
    float grazing=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    float skylight=smoothstep(.003,.09,dot(outgoingLight,vec3(.27,.62,.11)));
    outgoingLight+=vec3(.092,.145,.217)*skylight*(grazing+.054*cut);
    #include <opaque_fragment>`)
 }
 return m
}
const labels=new Map()
export function stamp(parent,text,x,y,z,width,height,angle=0,tilt=0){
 let m=labels.get(text)
 if(!m){
  const c=document.createElement('canvas');c.width=512;c.height=96
  const ctx=c.getContext('2d')
  ctx.font='bold 68px monospace';ctx.textAlign='center';ctx.fillStyle='#ebe4ce'
  ctx.fillText(text,256,73,504)
  const map=new T.CanvasTexture(c);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  m=std(0xb8b5a9,.22,.63);m.map=map;m.alphaTest=.29;labels.set(text,m)
 }
 const plate=mesh(parent,new T.PlaneGeometry(width,height),m,x,y,z)
 plate.rotation.set(tilt,angle,0,'YXZ')
}
