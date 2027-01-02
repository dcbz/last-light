// Shared garment panels, metalwork and distance index sets. Authoring units are mm.
import * as T from './three.js'
import {mesh,compact,V,tex} from './scene.js'
import {pbr} from './hunter-surfaces.js'
import {RoundedBoxGeometry} from './rounded.js'
import {handheld} from './touch.js'
const {min,max,sin,cos,PI}=Math,tau=2*PI,{clamp}=T.MathUtils
const scale=handheld?.54:.8
const detail=n=>max(4,Math.round(n*scale))
// Warm powder light is attached to the actual muzzle. Use the same uniform
// per rifleman for the cloth, mask, hands and gun. No extra scene lights.
function finish(name,relief,flash){
 const m=pbr(name,0xffffff,relief),previous=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.vertexColors=true
 m.side=T.DoubleSide
 m.customProgramCacheKey=()=>key+'-thornwood'
 m.onBeforeCompile=shader=>{
  previous(shader)
  shader.uniforms.powder={value:flash}
  // Break up the broad highlights with a second, coarser sample of the
  // surface grain. The eye sockets and valleys retain their baked shade.
  shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   vec4 patina=texture2D(roughnessMap,vMapUv*.21+vec2(.14,.37));
   float mottling=texture2D(map,vMapUv*.32).r;
   diffuseColor.rgb*=clamp(.17+1.04*mottling*patina.a,.48,1.19);
   roughnessFactor=clamp(roughnessFactor+.13*(1.-mottling),.38,1.);
   ${name==='wool'?`
    // Visible weft under raking light, filtered out across the clearing.
    vec2 thread=vMapUv*69.;
    vec2 yarn=cos(thread*6.28318)*(1.-smoothstep(vec2(.12),vec2(.55),fwidth(thread)));
    diffuseColor.rgb*=.89+.11*yarn.x+.075*yarn.y;
   `:''}
   ${name==='metal'?`
    vec2 grain=texture2D(normalMap,vMapUv*.38).rg-.5;
    float rust=smoothstep(.03,.16,abs(grain.r)+abs(grain.g))*.54;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.035,.012),rust);
    roughnessFactor+=rust*.3;
   `:''}
  `)
  shader.fragmentShader='uniform vec4 powder;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 wn=normal*mat3(viewMatrix);
   float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   float skyEdge=max(0.,dot(wn,vec3(-.46,.76,-.45)));
   vec3 metalTint=mix(vec3(.38),diffuseColor.rgb,metalnessFactor);
   outgoingLight+=grazing*skyEdge*vec3(.23,.44,.55)*metalTint;
   vec3 toFlash=(viewMatrix*vec4(powder.xyz,1.)).xyz+vViewPosition;
   float hot=powder.w*max(0.,dot(normal,normalize(toFlash)))/(.09+dot(toFlash,toFlash));
   outgoingLight+=vec3(1.,.34,.093)*hot*(diffuseColor.rgb+metalTint*.29);
   #include <opaque_fragment>`)
 }
 return m
}

function paint(g,geo,m,color,shade){
 const n=geo.attributes.position.count,rgb=new Uint8Array(n*3),c=new T.Color(color)
 for(let i=0;i<n;i++){
  const k=255*(shade?.[i]??1)
  rgb[i*3]=min(255,k*c.r);rgb[i*3+1]=min(255,k*c.g);rgb[i*3+2]=min(255,k*c.b)
 }
 geo.setAttribute('color',new T.BufferAttribute(rgb,3,true))
 return mesh(g,geo,m)
}
function panel(g,m,color,w,h,fn){
 w=detail(w);h=detail(h)
 const pos=[],uv=[],ix=[],shade=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const u=i/w,v=j/h,k=j*(w+1)+i
  const [x,y,z,ao=1,s=u,t=v]=fn(u,v)
  pos.push(x,y,z);shade.push(ao);uv.push(s,t)
  if(i&&j)ix.push(k-w-2,k-w-1,k,k-w-2,k,k-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 const n=geo.attributes.normal,tmp=new V(),other=new V()
 // Weld normals across UV wraps, leaving open slits and hoods alone.
 for(let j=0;j<=h;j++){
  const a=j*(w+1),b=a+w
  if(tmp.fromArray(pos,a*3).distanceToSquared(other.fromArray(pos,b*3))>.0001)continue
  tmp.fromBufferAttribute(n,a).add(other.fromBufferAttribute(n,b)).normalize()
  for(const k of [a,b])n.setXYZ(k,tmp.x,tmp.y,tmp.z)
 }
 geo.userData.grid=[w,h]
 return paint(g,geo,m,color,shade)
}
function cord(g,m,color,path,r,n=path.length*2){
 const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new V(x,y,z)))
 const o=paint(g,new T.TubeGeometry(curve,detail(n),r,handheld?5:7),m,color)
 o.geometry.userData.fine=r<3.3
 return o
}
function edge(g,m,color,fn,r,n=36){
 return cord(g,m,color,Array.from({length:n+1},(_,i)=>fn(i/n)),r,n)
}
function stud(g,m,c,x,y,z,w,h=w,d=w,n=10){
 const o=paint(g,new T.SphereGeometry(1,detail(n),detail(.67*n)),m,c)
 o.position.set(x,y,z);o.scale.set(w,h,d)
 o.geometry.userData.fine=w<9
 return o
}
function pad(g,m,c,x,y,z,w,h,d,r){
 const o=paint(g,new RoundedBoxGeometry(w,h,d,1,r),m,c)
 o.position.set(x,y,z)
 return o
}
// Vertical profile with smooth interpolated cross sections, optionally
// displaced at the seams. UVs follow the fabric grain around the body.
function shell(g,m,c,rows,fold=()=>0,w=36,h=18){
 const curve=new T.CatmullRomCurve3(rows.map(([y,x,z])=>new V(x,y,z)),false,'catmullrom')
 return panel(g,m,c,w,h,(u,v)=>{
  const a=tau*u,p=curve.getPoint(v),k=fold(a,v)
  return [(p.x+k)*sin(a),p.y,(p.z+k)*cos(a),clamp(.91+k*.018,.38,1),u*2,v]
 })
}
function batch(g,levels){
 const ranges=new Map()
 for(const o of g.children){
  const geo=o.geometry
  if(!ranges.has(o.material))ranges.set(o.material,{base:0,ix:[]})
  const range=ranges.get(o.material),{base,ix}=range,[w,h]=geo.userData.grid||[]
  if(w){
   const du=w>20?3:2,dv=h>12?3:2
   for(let j=0;j<h;j+=dv)for(let i=0;i<w;i+=du){
    const a=base+j*(w+1)+i,b=base+min(j+dv,h)*(w+1)+i,d=min(du,w-i)
    ix.push(a,a+d,b+d,a,b+d,b)
   }
  }else if(!geo.userData.fine){
   const n=geo.index?.count??geo.attributes.position.count
   for(let k=0;k<n;k++)ix.push(base+(geo.index?.getX(k)??k))
  }
  range.base+=geo.attributes.position.count
 }
 compact(g)
 for(const o of g.children){
  const geo=o.geometry,a=geo.index.array,b=ranges.get(o.material).ix
  const full=a.length,indices=new a.constructor(full+b.length)
  indices.set(a);indices.set(b,full)
  geo.setIndex(new T.BufferAttribute(indices,1))
  geo.setDrawRange(0,full)
  levels.push(near=>{
   o.visible=near||b.length>0
   geo.setDrawRange(near?0:full,near?full:b.length)
  })
 }
}

// Faceplate and vestment have their own baked maps. Retain the game's
// metal and cloth lighting paths, with a directional lobe on chased metal.
function patterned(name,type,relief,flash){
 const source=finish(type,relief,flash)
 const m=new T.MeshPhysicalMaterial({map:tex('hunter-'+name+'.webp'),
  normalMap:tex('hunter-'+name+'-n.webp',false),roughnessMap:tex('hunter-'+name+'-orm.webp',false),
  side:T.DoubleSide,metalness:1,vertexColors:true})
 m.metalnessMap=m.aoMap=m.roughnessMap
 m.normalScale.setScalar(relief)
 m.onBeforeCompile=source.onBeforeCompile
 m.customProgramCacheKey=()=>source.customProgramCacheKey()+name
 if(type==='metal'){
  if(!handheld)m.anisotropy=.31
  m.anisotropyRotation=PI*.5
 }else{
  m.sheen=.29;m.sheenColor.set(0x8f3c47);m.sheenRoughness=.82
 }
 return m
}

export {detail,finish,patterned,paint,panel,cord,edge,stud,pad,shell,batch}
