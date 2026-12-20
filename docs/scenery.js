import * as T from './three.js'
import {box,cyl,mesh,lit,PI,V} from './scene.js'

// Everything beyond the playable court is scenery. Keep the distant belfries
// in their own unlit batch so they neither receive nor cast gameplay shadows.
export function skyline(env){
 const slate=lit(0x161c29),lead=lit(0x272b35),lantern=lit(0xffb264)
 for(const [x,z,h,r] of [[12,-29,13,2.1],[23,-32,16,2.35],[27,-29,11,1.6],[25,15,10,1.7],[31,22,14,2.1],[-8,35,12,2],[11,38,16,2.2]]){
  box(env,slate,x,h*.5,z,2*r,h,r*2)
  for(const y of [h,h-.5,h-3.9])box(env,lead,x,y,z,r*2.24,.24,r*2.24)
  cyl(env,slate,x,h+2.1*r,z,.03,r*1.41,4.2*r,8)
  box(env,slate,x,h+4.2*r,z,.095,2.69,.095)
  box(env,slate,x,h+4.2*r+.7,z,1.11,.09,.09)
  for(const side of [-1,1]){
   for(const k of [-1,1]){
    const a=x+r*side,b=z+r*k
    cyl(env,slate,a,h-1.8,b,.31,.42,5.8,6)
    cyl(env,slate,a,h+2.45,b,.01,.55,3.15,6)
   }
   for(let j=-2;j<=2;j++){
    const X=x+j*r*.335,Z=z+side*(r+.025),y=h-2.04
    box(env,lead,X,y,Z,.33,2.69,.14)
    if(j%2===0)box(env,lantern,X,y,Z,.118,1.96,.16)
   }
  }
 }
}

// A single mesh of folded, tapered leaves on winding stems. Give the yew
// a few clusters of dying foliage and let vines hang off the arcade.
export function garlands(env,tips){
 const positions=[],colors=[]
 let seed=3487
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const bronze=[0x994522,0xd78333,0x68251b,0x953122,0xa56228].map(c=>new T.Color(c))
 const ivy=[0x394537,0x5a5933,0x726237,0x38432c,0x897434].map(c=>new T.Color(c))
 function tri(a,b,c,color){
  positions.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
  for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b)
 }
 function leaf(base,a,s,palette){
  const u=Math.cos(a)*s,v=Math.sin(a)*s
  const middle=base.clone().add(new V(.55*u,-.1*s,.55*v))
  const tip=base.clone().add(new V(u,-s*(.33+random()),v))
  const color=palette[Math.floor(random()*palette.length)]
  for(const k of [-.41,.41]){
   const side=middle.clone().add(new V(k*v,-.29*s,-k*u))
   tri(base,middle,side,color);tri(middle,tip,side,color)
  }
 }
 for(const p of tips){
  if(random()<.55)continue
  for(let j=0;j<11;j++){
   const a=random()*PI*2
   leaf(p.clone().add(new V(.15*Math.cos(a),random()*.22-.19,.15*Math.sin(a))),a,.082+random()*.18,bronze)
  }
 }
 function vine(x,y,z,length){
  let p=new V(x,y,z)
  for(let i=0;i<length;i++){
   const b=p.clone().add(new V((random()-.5)*.104,-.105,(random()-.5)*.104))
   const side=new V(.012,0,.009)
   tri(p,b,p.clone().add(side),ivy[0]);tri(b,b.clone().add(side),p.clone().add(side),ivy[0])
   for(let j=0;j<3;j++)leaf(p,random()*2*PI,(.13+random()*.19)*(1-.55*i/length),ivy)
   p=b
  }
 }
 for(const x of [13.02,20.34]){
  for(let i=0;i<19;i++){
   const z=-11.4+random()*17.25
   for(let j=0;j<4;j++)vine(x,6.18,z+j*.124,4+random()*(j===1?23:10))
  }
 }
 for(const z of [-10,4.5])for(let i=0;i<16;i++)vine(11.6+random()*10,6.25,z+.24,4+random()*14)
 for(let i=0;i<30;i++)vine(10.44,13.98,-11+random()*17,6+random()*31)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 mesh(env,geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}

// A soft, stretched projection of the real rose window across the stones.
// Preserve the joints and floor normals beneath it by adding only the light.
export function glassLight(fx,rose){
 const mat=new T.ShaderMaterial({
  uniforms:{rose:{value:rose}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 p;
   void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
   uniform sampler2D rose;
   void main(){
    vec2 uv=p+vec2(.18*(p.y-.5),0.);
    float edge=1.-smoothstep(.35,.48,length(uv-.5));
    vec3 c=texture2D(rose,uv,1.6).rgb;
    gl_FragColor=vec4(c*c*vec3(1.,.59,.42),edge*.285);
   }`
 })
 const patch=mesh(fx,new T.PlaneGeometry(6.7,10.8),mat,-.34,.011,3.08)
 patch.rotation.x=-PI/2
}
