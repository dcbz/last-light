import * as T from './three.js'

const {sin,cos,abs,min,max,PI}=Math,turn=2*PI
const clamp=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
const mix=(a,b,k)=>a+(b-a)*k

// Bake once on first deployment. The four sets are shared across hunts and
// GL contexts like scene.tex(), but every instance gets its own animated
// materials and light-field bindings. No canvas readback or external loading.
let maps
function bake(){
 let seed=9317
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function noise(n){
  const a=Float32Array.from({length:n*n},rnd)
  const at=(x,y)=>a[(x%n)+(y%n)*n]
  return (u,v)=>{
   const x=u*n|0,y=v*n|0,s=smooth(u*n-x),t=smooth(v*n-y)
   return mix(mix(at(x,y),at(x+1,y),s),mix(at(x,y+1),at(x+1,y+1),s),t)
  }
 }
 const cloud=noise(5),mottle=noise(17),grain=noise(61)
 function texture(data,n,color){
  const t=new T.DataTexture(data,n,n)
  if(color)t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.anisotropy=2;t.userData.shared=1;t.needsUpdate=true
  return t
 }
 function tile(n,relief,paint){
  const color=new Uint8ClampedArray(n*n*4),orm=new Uint8ClampedArray(n*n*4)
  const normals=new Uint8ClampedArray(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=x+n*y,u=x/n,v=y/n
   const a=cloud(u,v),b=mottle(u,v),c=grain(u,v),p=rnd()
   const [r,g,blue,occlusion,rough,metal,height,alpha=1]=paint(u,v,i,a,b,c,p)
   const k=4*i
   color[k]=r;color[k+1]=g;color[k+2]=blue;color[k+3]=255*alpha
   orm[k]=255*occlusion;orm[k+1]=255*rough;orm[k+2]=255*metal;orm[k+3]=255*height
  }
  // Derive tangent-space normals from the same height field packed in ORM.A.
  // Toroidal neighbours avoid a lighting seam on curved horns and armor.
  const h=(x,y)=>orm[((x+n)%n+(y+n)%n*n)*4+3]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const dx=(h(x-1,y)-h(x+1,y))*relief/255,dy=(h(x,y-1)-h(x,y+1))*relief/255
   const s=127/Math.sqrt(1+dx*dx+dy*dy),k=4*(x+n*y)
   normals[k]=128+dx*s;normals[k+1]=128+dy*s;normals[k+2]=128+s;normals[k+3]=255
  }
  const packed=texture(new Uint8Array(orm.buffer),n)
  return {map:texture(new Uint8Array(color.buffer),n,true),normalMap:texture(new Uint8Array(normals.buffer),n),
   aoMap:packed,roughnessMap:packed,metalnessMap:packed}
 }
 // Meandering vessels branch into progressively finer capillaries. Straight
 // cuts use the same antialiased brush but taper at both ends.
 function traces(n,cuts){
  const field=new Float32Array(n*n)
  function stroke(x,y,a,len,r,depth){
   for(let j=0;j<len;j++){
    if(!cuts)a+=.17*(rnd()-.5)
    x+=cos(a);y+=sin(a)
    const w=r*(cuts?sin(PI*j/len):1-.32*j/len)
    for(let v=Math.floor(y-w);v<=y+w+1;v++)for(let u=Math.floor(x-w);u<=x+w+1;u++){
     const i=(u+n)%n+((v+n)%n)*n
     field[i]=max(field[i],clamp(w+.5-Math.sqrt((x-u)**2+(y-v)**2))*min(1,w*1.45))
    }
    if(depth&&j===Math.floor(len*.57))stroke(x,y,a+.69,len*.63,r*.57,depth-1)
   }
   if(depth)stroke(x,y,a-.37,len*.8,r*.72,depth-1)
  }
  if(cuts)for(let j=0;j<210;j++)stroke(rnd()*n,rnd()*n,rnd()*3,4+45*rnd()**4,.32+rnd()*.56,0)
  else for(let j=0;j<10;j++)stroke(n*rnd(),0,PI*(.29+.41*rnd()),n*.34,.62+1.47*rnd(),5)
  return field
 }
 const vessels=traces(256,false),cuts=traces(256,true)
 const skin=tile(256,.95,(u,v,i,a,b,c,p)=>{
  const vein=vessels[i]*(.28+.72*a),pore=max(0,.135-p)*5.2
  const tone=(a-.5)*17+(b-.5)*13+(c-.5)*11+6*p-14*pore
  return [221+tone-48*vein,206+tone-26*vein,211+tone-4*vein,
   .99-.17*pore,.42+.18*b+.09*p,0,.52+.12*c-.22*pore+.08*vein+.035*p]
 })
 const web=tile(256,.63,(u,v,i,a,b,c,p)=>{
  const edge=abs(2*u-1)**2.45,vein=vessels[i],rib=sin(18*PI*u+.92*b)
  const thin=clamp((1-edge)*sin(PI*v)**.45*(.51+.45*a+.28*b))
  const t=10*c+6*rib+6*p
  // Dense almost-black strut roots frame the lit membrane. The vessels
  // carry the heart's red glow through the same animated emissive map.
  return [38+164*thin+t+126*vein,6+42*thin+t*.4+59*vein,42+36*thin+t,
   1-.54*edge-.08*vein,.57+.14*c-.22*vein,0,.11+.71*(1-thin)+.19*vein+.065*rib+.045*p,1-.32*thin*(1-vein)]
 })
 const metal=tile(256,1.23,(u,v,i,a,b,c,p)=>{
  const cut=cuts[i],oxide=clamp((.5*a+.3*b+.2*c-.57)*6),pit=max(0,.12-p)*oxide*6
  const t=18*c+15*p+21*cut-73*pit
  return [226+t-153*oxide,172+t-82*oxide,85+t-12*oxide,1-.31*oxide-.43*pit-.18*cut,
   .21+.09*c+.1*p+.35*oxide-.13*cut,.94-.66*oxide,.58+.075*p-.28*cut-.15*oxide-.34*pit]
 })
 // Sixteen pointed arches align with the modeled folds. Broken gilt thread
 // changes the relief and metallic response as well as the pigment.
 const brocade=tile(512,.92,(u,v,i,a,b,c,p)=>{
  const x=abs((u*16)%1-.5)*2
  const arch=v-.91+.14*x*x
  const dist=min(abs(arch),abs(arch+.038),abs(v-.966),abs(v-.947),
   abs(v-.842+.021*cos(PI*x))+.06*max(0,x-.53))
  const thread=clamp(2.7-dist*470)*clamp(.68+a+b-.84*c-.24*p)
  const weave=sin(u*turn*137)*sin(v*turn*106),t=24*a+13*b+7*p+7*weave
  return [101+t+109*thread,13+t*.55+131*thread,45+t+21*thread,
   .83+.15*b,.73+.12*c-.42*thread,.74*thread,.37+.045*weave+.045*p+.22*thread]
 })
 // The face has its own unwrapped skin. Both tessellations sample the
 // same orbital creases, mottled temples, tear ducts and capillaries.
 const veins=traces(512,false)
 const face=tile(512,1.36,(u,v,i,a,b,c,p)=>{
  const x=abs(u-.5),y=v+.005*(b-.5)+.002*(c-.5)
  const g=(x,w)=>Math.exp(-((x/w)**2))
  const patch=(cx,cy,w,h)=>g(x-cx,w)*g(y-cy,h)
  const socket=patch(.067,.451,.049,.052)
  const bruise=patch(.069,.415,.058,.058)
  const brow=patch(.074,.52,.069,.061)
  const cheek=patch(.099,.372,.039,.039)
  const hollow=patch(.126,.279,.052,.059)
  const nose=patch(0,.33,.026,.066)
  const nostril=patch(.024,.303,.014,.015)
  const mouth=patch(0,.202,.093,.046)
  const temple=patch(.167,.492,.067,.112)
  // Fine folds follow the orbit and the pull of the snarl.
  const orbit=Math.sqrt(((x-.066)/.044)**2+((y-.449)/.04)**2)
  const bags=(g(orbit-1.07,.115)+.61*g(orbit-1.37,.087))*clamp((.45-y)*39)
  const lipFold=g(x-.036-(.316-y)*.51,.0038)*g(y-.263,.049)
  const frown=g(x-.007-(y-.516)*.16,.003)*g(y-.532,.029)
  const wrinkles=(bags+.78*lipFold+.86*frown)*(.42+.61*b)
  const broken=veins[i]*(.08+.88*temple+.28*bruise+.53*hollow)
  const pore=clamp((.16-p)*7)
  const freckle=clamp((grain(u*1.7,v*1.7)-.72)*6)*clamp((p-.71)*5)
  const warmth=(b-.5)*15+(c-.5)*10
  const shade=clamp(.32*bruise+.37*socket+.14*hollow+.06*brow+.2*nostril+.18*mouth+.1*temple+.14*wrinkles)
  const tone=203+(a-.5)*24+(b-.5)*12+(c-.5)*10+5*p-12*pore-28*freckle-137*shade
  const flush=13*cheek+9*nose+19*nostril+22*mouth
  return [tone+warmth+flush-54*broken,tone-14-.41*flush-25*bruise-23*broken,
   tone-10-.42*warmth-.58*flush+13*temple-12*socket-6*broken,
   1-.49*shade-.09*pore-.14*wrinkles,.49+.17*b+.06*p-.12*nose-.076*cheek,0,
   .51+.075*c+.06*b+.02*p-.12*pore+.07*broken-.17*wrinkles-.08*socket]
 })
 return {skin,web,metal,brocade,face}
}

// A thin-tissue approximation inside the shadowed Three light loop. The
// membrane transmits more red light in the thin spaces between its veins.
function scatter(shader,wing){
 const lighting=T.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
  float incident=dot(geometryNormal,directLight.direction);
  float wrap=max(0.,(incident+.39)/1.39);
  float back=max(0.,-incident)*max(0.,-dot(geometryViewDir,directLight.direction));
  vec3 flux=mix(vec3(dotNL),vec3(wrap),vec3(.74,.33,.22)*denThin);
  flux+=vec3(1.,.21,.11)*denThin*back*back;
  reflectedLight.directDiffuse+=directLight.color*flux*BRDF_Lambert(material.diffuseColor);`)
 shader.fragmentShader=shader.fragmentShader
  .replace('#include <lights_physical_pars_fragment>','float denThin;\n'+lighting)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   denThin=${wing?'1.12-texelRoughness.a':'.83-.44*texelRoughness.a'};`)
}
function lacquer(shader){
 // A real radiance probe supersedes the low-cost sky reflection.
 if(this.envMap)return
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 viewDir=normalize(vViewPosition);
  vec3 reflected=reflect(-viewDir,normal)*mat3(viewMatrix);
  float rim=pow(1.-saturate(dot(normal,viewDir)),4.);
  float skylight=smoothstep(.1,.8,reflected.y);
  float polish=(1.-roughnessFactor)*texelRoughness.r;
  outgoingLight+=polish*(.24+skylight)*(vec3(.19,.23,.34)*rim+.26*diffuseColor.rgb*metalnessFactor);
  #include <opaque_fragment>`)
}
export function denSurfaces(){
 maps??=bake()
 const surface=(set,emissive,options={})=>{
  const Material=options.clearcoat?T.MeshPhysicalMaterial:T.MeshStandardMaterial
  const m=new Material({...set,emissive,emissiveMap:set.map,metalness:1,roughness:1,...options})
  if(options.clearcoat)m.onBeforeCompile=lacquer
  return m
 }
 const skin=surface(maps.skin,0x625665,{metalness:0})
 const web=surface(maps.web,0xdc4768,{metalness:0,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
 skin.onBeforeCompile=shader=>scatter(shader,false)
 web.onBeforeCompile=shader=>scatter(shader,true)
 const gold=surface(maps.metal,0x946539,{clearcoat:.29,clearcoatRoughness:.29})
 const ebony=surface(maps.metal,0x312537,{color:0x332c4f,metalness:.58,clearcoat:.48,clearcoatRoughness:.23})
 const ruby=surface(maps.metal,0xff101b,{color:0xbb0733,metalness:.19,roughness:.51,clearcoat:1,clearcoatRoughness:.09})
 const ivory=surface(maps.skin,0xa28067,{color:0xffefd5,roughness:.64,metalness:0})
 const cloth=surface(maps.brocade,0x902945,{side:T.DoubleSide})
 const veil=surface(maps.brocade,0x373857,{color:0x305ac8,metalness:.07,side:T.DoubleSide})
 const dark=new T.MeshStandardMaterial({color:0x140617,emissive:0x100311})
 const fire=new T.MeshStandardMaterial({color:0xffbd7d,emissive:0xff8026})
 return {skin,web,gold,ebony,ruby,ivory,cloth,veil,dark,fire}
}

export function complexion(skin){
 const face=skin.clone()
 Object.assign(face,maps.face,{emissiveMap:maps.face.map})
 face.emissive.setHex(0x42303c)
 face.onBeforeCompile=skin.onBeforeCompile
 return face
}
