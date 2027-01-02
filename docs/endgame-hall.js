import {flames,flicker,sway} from './fire.js'
import * as T from './three.js'
import {std,surface,tex,hardware,group,mesh,cyl,oval,line,compact,glow,lit,pool} from './scene.js'
import {illumination,lampCount} from './illumination.js'
import {walls,cover,sconces,mouths} from './endgame-arena.js'
import {weather} from './atmosphere.js'
import {handheld} from './touch.js'
import {solidBox} from './solids.js'
// The capstone hall renderer. Split from the geometry module on purpose:
// layout.js must be able to import the choir's DATA without dragging the
// scene.js/touch.js evaluation chain into harness stubs that install
// their globals late. This file only runs through the scene.js dispatch.
const {smoothstep}=T.MathUtils
const PI=Math.PI
export function choir(scene){
 const stone=surface('rough_block_wall',0xc4c2c4,4.2)
 const slates=surface('castle_wall_slates',0xaeb8c5,3.2),wood=surface('wood_table_001',0x9d6653,2)
 const blocks=surface('medieval_blocks_03',0xeae4dc,4.4),dark=hardware(0x8c8186)
 const brass=hardware(0xd59f57),gilt=hardware(0xd2ac57)
 const flag=std(0x9da5b3,.08,.71)
 flag.map=tex('flagstone.webp');flag.normalMap=tex('flagstone-n.webp',false)
 flag.roughnessMap=tex('flagstone-r.webp',false);flag.userData.tile=4.6
 flag.normalScale.setScalar(.66)
 // Keep one shared, mutable Box3 per pier for sight, flasks and bolts.
 // The dais is a walkable deck and gets its height from floorY().
 const colliders=[...walls,...cover].filter(c=>!c.floor).map(c=>{const s={...c}
  if(s.pier)s.routeBox=solidBox(s)
  return s}),shutters=[],mounts=[]
 const firelight={warm:0,cold:0,direction:new T.Vector3()}
 scene.userData.choir=true
 scene.background=new T.Color(0x242132)
 scene.fog=new T.FogExp2(0x302436,.016)
 const rim=new T.DirectionalLight(0xfe5340,2.12),key=new T.DirectionalLight(0xa1c2ff,2.25)
 rim.position.set(-3,16,-32);rim.target.position.set(0,0,-5)
 key.position.set(7,8,8)
 scene.add(rim.target)
 // The rose throws her wing silhouette toward the player. Only the Mother
 // and the eight destructible piers need to cast into this small frustum.
 if(!handheld){
  rim.castShadow=true
  Object.assign(rim.shadow.camera,{left:-16,right:16,bottom:-16,top:17,near:2,far:62})
  rim.shadow.camera.updateProjectionMatrix()
  rim.shadow.mapSize.setScalar(1024)
  rim.shadow.autoUpdate=false
  rim.shadow.normalBias=.035;rim.shadow.bias=-.00034
 }
 const shadow=pool(scene,0,0,8.4,4.5,0,.98,.017)
 shadow.visible=false
 let caster,lastShadow=-1
 function shadowMother(t){
  const mother=scene.userData.denMother
  // Cap skin and cloth shadow refreshes independently of display refresh.
  if(!handheld&&(t<lastShadow||t-lastShadow>=1/30||shadow.visible!==!!mother?.visible)){
   rim.shadow.needsUpdate=true
   lastShadow=t
  }
  shadow.visible=!!mother?.visible
  if(!shadow.visible)return
  if(caster!==mother){
   caster=mother
   if(!handheld)mother.traverse(o=>{
    if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.material.transparent){
     o.castShadow=true;o.receiveShadow=true
    }
   })
  }
  shadow.position.set(mother.position.x,.017,mother.position.z)
  shadow.rotation.z=mother.rotation.y
  shadow.scale.set(8.4*mother.scale.x,4.5*mother.scale.z,1)
 }
 scene.add(new T.HemisphereLight(0xb5d6ff,0x876876,1.64),rim,key)
 const g=new T.Group();scene.add(g)
 function solid(parent,m,x,y,z,w,h,d){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z)
  o.castShadow=o.receiveShadow=true;parent.add(o)
  if(m.userData.tile){
   const a=o.geometry.attributes,du=Math.random(),dv=Math.random(),t=m.userData.tile
   for(let i=0;i<a.uv.count;i++){
    const nx=Math.abs(a.normal.getX(i)),ny=Math.abs(a.normal.getY(i))
    a.uv.setXY(i,du+a.uv.getX(i)*(nx?d:w)/t,dv+a.uv.getY(i)*(ny?d:h)/t)
   }
  }
  return o
 }
 // These small highlights merge into the wall batches. Their silhouette
 // sits inside the glow, so even a close torch needs very few triangles.
 const spark=new T.SphereGeometry(1,handheld?5:8,handheld?4:6)
 const ember=lit(new T.Color(3.5,.29,.045))
 const sinew=std(0x4d0b17,.32,.32)
 const glass=new T.MeshBasicMaterial({map:tex('flagstone.webp'),color:new T.Color(.48,.94,2.1)})
 function ring(parent,m,x,y,z,radius,width,flat=false){
  const band=mesh(parent,new T.TorusGeometry(radius,width,handheld?3:5,radius>3?76:36),m,x,y,z)
  if(flat)band.rotation.x=-PI/2
 }
 solid(g,flag,0,-.15,0,56,.3,44)
 solid(g,slates,0,24.3,0,58,.6,46)
 for(const {x,z,w,d,h} of walls)solid(g,stone,x,h/2,z,w*2,h,d*2)
 // Raised stone ribs, inset lancets and leaded glass. Each bay faces inward.
 function arch(parent,m,x,y,z,r,h,width){
  for(const side of [-1,1]){
   const pts=[]
   for(let k=0;k<=10;k++){
    const u=k/10
    pts.push(new T.Vector3(x+side*r*(1-u*u),y+h*u*(1.45-.45*u),z))
   }
   mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts),handheld?8:14,width,handheld?4:6),m)
  }
 }
 function bay(x,z,angle,w){
  const b=group(g,x,0,z);b.rotation.y=angle
  for(const sign of [-1,1]){
   const u=sign*(w/2-.4)
   solid(b,blocks,u,7,.2,.8,14,.66)
   for(const y of [.6,3.1,13.8])solid(b,brass,u,y,.28,.93,.18,.84)
  }
  arch(b,blocks,0,14,.26,w/2-.4,8,.4)
  arch(b,brass,0,14,.68,w/2-.4,8,.07)
  for(const i of [-1,0,1]){
   const u=i*1.9,h=i?7:10
   solid(b,slates,u,8+h/2,.08,1.88,h+.58,.29)
   solid(b,glass,u,8+h/2,.255,1.43,h,.05)
   solid(b,dark,u,8+h/2,.3,.11,h,.12)
   for(let j=1;j<h;j+=1.4)solid(b,dark,u,8+j,.3,1.55,.072,.12)
   arch(b,brass,u,8+h-1,.36,.82,1.5,.1)
  }
  solid(b,blocks,0,7.72,.3,w,.38,.8)
  solid(b,slates,0,.58,.14,w,1.16,.35)
  // Tendrils fan across the masonry from a hanging blood sac.
  for(let i=-3;i<=3;i++){
   const path=new T.CatmullRomCurve3([[0,6,.62],[i*.39,7.5,.94],[i*.78,9+Math.cos(i),.52],
    [i*1.3,11.7,.55],[i*1.6,13.6+Math.sin(i*13)*2,.68]].map(v=>new T.Vector3(...v)))
   mesh(b,new T.TubeGeometry(path,handheld?7:14,.12-.018*Math.abs(i),handheld?3:5),sinew)
  }
  oval(b,sinew,0,6,.54,.68,1.53,.45)
  mesh(b,spark,ember,0,5.8,.978).scale.set(.047,.51,.038)
  for(const s of [-1,1])line(b,brass,[s*.66,6.4,.74],[0,4.1,.64],.1,.02)
 }
 // Rib vaults meet along the spine of the nave.
 for(const z of [-11,0,11]){
  arch(g,blocks,0,13,z,27.8,10.7,.63)
  arch(g,brass,0,12.5,z,27.8,10.7,.12)
 }
 solid(g,blocks,0,23.7,0,1.1,.87,44)
 for(const side of [-1,1]){
  for(const z of [-16.5,-5.5,5.5,16.5])bay(28*side,z,-side*PI/2,11)
  bay(20*side,-22,0,16)
  for(const x of [7,21])bay(x*side,22,PI,14)
 }
 // The narthex is the extraction landmark. Recess the doors in a tall
 // stone surround and pick out their centre seam in cold light.
 const gate=group(g,0,0,21.62);gate.rotation.y=PI
 solid(gate,slates,0,3.7,.18,6.2,7.4,.22)
 solid(gate,lit(0x86cafa),0,2.9,.32,4.5,5.8,.1)
 for(const side of [-1,1]){
  solid(gate,wood,1.13*side,2.9,.43,2.17,5.7,.16)
  solid(gate,blocks,2.6*side,3,.51,.64,6,.61)
  for(const y of [.45,2.5,5.37])solid(gate,brass,side*1.17,y,.54,2.1,.19,.12)
  ring(gate,brass,.48*side,2.24,.68,.24,.048)
 }
 arch(gate,brass,0,5.77,.55,2.4,1.74,.13)
 // The ninefold rose, with moving cloud seen through the ruby glass.
 const clock={value:0}
 const rose=new T.ShaderMaterial({
  uniforms:{mist:{value:weather()},time:clock},
  vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D mist;uniform float time;
   void main(){
    float r=length(v),a=atan(v.x,v.y);
    float clouds=texture2D(mist,v*.63+vec2(time*.003,.12)).r;
    float grain=texture2D(mist,v*2.7).r;
    float fire=.11+pow(clouds*.91+.35*grain,3.)*2.6;
    float vein=abs(r-.72-.23*cos(9.*a));
    fire*=.2+.8*smoothstep(.008,.031,vein);
    fire*=.46+.54*smoothstep(.0,.67,r);
    fire+=1.75*smoothstep(.88,1.,r);
    vec3 c=mix(vec3(1.,.023,.006),vec3(1.,.28,.08),smoothstep(.82,3.,fire));
    gl_FragColor=vec4(c*fire,1.);
    #include <colorspace_fragment>
   }`
 })
 mesh(g,new T.CircleGeometry(7.1,96),rose,0,12,-21.67)
 for(const r of [3.34,6.93,7.48,8.15])ring(g,r===7.48?brass:dark,0,12,-21.35,r,.16)
 for(const r of [3.49,7.22,7.8])ring(g,ember,0,12,-21.1,r,.047)
 for(let i=0;i<9;i++){
  const a=i*2*PI/9,d=group(g,0,12,-21.05);d.rotation.z=a
  ring(d,brass,0,5.13,0,1.65,.082)
  line(d,dark,[0,3.36,0],[0,9.64,0],.042,.135)
  mesh(d,spark,ember,0,8.45,0).scale.set(.15,.45,.15)
 }
 arch(g,blocks,0,12,-21.34,11.5,11.8,.52)
 for(const s of [-1,1]){
  solid(g,blocks,s*11.5,6,-21.34,1.22,12,1.1)
  for(let i=0;i<11;i++){
   const x=5.1+i*.54,h=4.1+Math.sin(i*3)*1.45+i*.69
   cyl(g,dark,s*x,h/2,-21.24,.26,.26,h)
   cyl(g,brass,s*x,h+.8,-21.24,.01,.26,1.6)
   cyl(g,ember,s*x,h-.27,-21.24,.28,.28,.09)
  }
 }
 // A ring of nine inlaid petals centred on the fighting floor.
 for(const r of [4.1,6.92,7.18,7.83])ring(g,r===7.18?gilt:brass,0,.005,0,r,.034,true)
 for(let i=0;i<9;i++){
  const d=group(g);d.rotation.y=i*PI*2/9
  ring(d,brass,0,.005,4.86,1.64,.035,true)
  for(const side of [-1,1])line(d,brass,[side*1.6,.009,4.86],[0,.009,7.8],.045,.016)
 }
 const lights=[]
 function brazier(parent,x,z,y){
  const l={x,y,z,p:42,r:13,color:0xff9963,flame:[1,1,1,1,0],phase:lights.length*7.33}
  lights.push(l)
  cyl(parent,brass,x,y-.48,z,.41,.14,.55)
  cyl(parent,dark,x,y-.24,z,.44,.42,.12)
  l.flame=[x,y-.18,z,1.57]
  l.halo=glow(parent,x,y,z,0xff5c1c,3.6,4.8,.47)
 }
 for(const [x,z,dx,dz] of sconces){
  line(g,dark,[x,1.8,z],[x+dx*.8,2.69,z+dz*.8],.17,.11)
  brazier(g,x+dx*.8,z+dz*.8,3.3)
 }
 // Dark stone graves below floor level, edged by iron bars. The
 // warning light lies behind them so it can't be mistaken for an altar.
 const vents=mouths.map(([x,z])=>{
  solid(g,slates,x,.017,z,3.36,.022,1.54)
  for(const side of [-1,1]){
   solid(g,brass,x+side*1.61,.04,z,.116,.046,1.54)
   solid(g,brass,x,.04,z+side*.72,3.16,.046,.08)
  }
  for(let j=-7;j<=7;j++)solid(g,dark,x+j*.21,.053,z,.079,.058,1.46)
  const warn=group(scene,x,0,z)
  const flares=lit(0xff2e0a)
  solid(warn,flares,0,.034,0,3.08,.008,1.26)
  for(const s of [-1,1])solid(warn,flares,0,.084,s*.68,3.11,.019,.053)
  const vapor=glow(warn,0,.38,0,0xf32413,4.8,2.55,.68)
  warn.visible=false
  return {warn,vapor,flares}
 })
 scene.userData.broodWarning=(mask,amount)=>{
  for(const [i,{warn,vapor,flares}] of vents.entries()){
   warn.visible=!!(mask&(1<<i))
   if(!warn.visible)continue
   flares.color.setRGB(1.5+amount*4,.135,.024)
   vapor.scale.y=1.24+amount*2.72
  }
 }
 for(const c of cover){
  const {kind,x,z,w,d,h}=c
  if(kind==='pier'){
   const p=group(scene);p.userData.pier=c.pier
   const shaft=cyl(p,slates,x,h/2,z,.73,.84,h,16)
   const uv=shaft.geometry.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*2,uv.getY(k)*2.7)
   for(let i=0;i<8;i++){
    const a=i*PI/4
    cyl(p,blocks,x+.73*Math.sin(a),h/2,z+.73*Math.cos(a),.117,.14,h,6)
   }
   for(const y of [.26,.76,h-.66,h-.18])cyl(p,brass,x,y,z,.96,.96,.23,12)
   cyl(p,blocks,x,h,z,1.08,.88,.55)
   cyl(p,brass,x,h+.3,z,.3,.41,.29)
   brazier(p,x,z,h+.99)
   const l=lights.at(-1)
   // Keep this dynamic assembly independent from the static wall batches.
   l.halo.removeFromParent();compact(p)
   for(const o of p.children)o.castShadow=o.material===slates
   p.add(l.halo)
   flames(p,[l.flame],clock)
   // Only perimeter fires bake a permanent bounce. The pier lamps
   // extinguish with the stone and shine down from above the cover.
   l.pier=p;l.flame=null;l.visible=()=>1
   pool(p,x,z,5,5,0,.95)
  }else if(kind==='organ'){
   pool(scene,x,z,6,11,0,.86)
   solid(g,wood,x,.56,z,1.28,1.12,d*2)
   // Broken flues and two tall end towers frame the surviving ranks.
   // The central carved panel remains solid cover for the supply case.
   solid(g,wood,x,1.74,z,1.09,3.46,2*d)
   for(const end of [-1,1]){
    solid(g,wood,x,3.89,z+end*2.86,1.08,1.08,1.28)
    for(const side of [-1,1])
     line(g,brass,[x+side*.6,3.46,z+end*1.92],[x+side*.6,4.45,z+end*2.44],.07)
   }
   for(const s of [-1,1]){
    const face=x+s*.63
    for(let j=-11;j<=11;j++){
     const length=1.17+1.98*Math.pow(Math.abs(j)/11,1.8)+.13*Math.cos(j*2.4)
     cyl(g,j%3?brass:dark,face,.99+length*.5,z+j*.29,.122,.122,length,9)
     cyl(g,dark,face,1.17,z+j*.29,.133,.133,.094,9)
     cyl(g,dark,face,.998+length,z+j*.29,.102,.102,.024,9)
     solid(g,dark,face+s*.114,1.36,z+j*.29,.038,.105,.108)
    }
    for(const y of [.31,.88,3.41])solid(g,blocks,face,y,z,.27,.18,d*2)
    const crown=group(g,face+s*.1,0,z);crown.rotation.y=s*PI/2
    arch(crown,brass,0,2.42,0,.65,.91,.048)
    ring(crown,brass,0,2.77,0,.24,.045)
   }
   for(const s of [-1,1])solid(g,brass,x,2.27,z+s*(d-.1),1.46,4.54,.18)
   solid(g,blocks,x,3.94,z,1.04,.98,1.21)
   solid(g,brass,x,4.43,z,1.34,.16,1.49)
   brazier(g,x-.04,z,5.24)
  }else if(kind==='stalls'){
   pool(scene,x,z,w*3,4,0,.83)
   solid(g,blocks,x,.18,z,2*w,.36,2*d)
   solid(g,wood,x,h*.57,z-.39,2*w,h*.83,.24)
   solid(g,brass,x,h-.037,z-.39,2*w,.074,.26)
   solid(g,wood,x,.48,z+.06,w*2,.23,.84)
   const count=Math.round(w*1.6)
   for(let j=0;j<=count;j++){
    const u=x+(w-.086)*(j*2/count-1)
    solid(g,wood,u,.53,z,.154,.62,d*1.92)
    solid(g,brass,u,.84,z,.159,.064,d*1.94)
   }
  }else if(kind==='dais'){
   pool(scene,x,z,17,9,0,.96)
   solid(g,blocks,x,h/2,z,w*2,h,d*2)
   for(const y of [.17,.64])solid(g,gilt,x,y,z,w*2+.1,.09,d*2+.1)
  }else{
   pool(scene,x,z,6*w,6*d,0,.94)
   solid(g,kind==='crate'?wood:slates,x,h/2,z,w*2,h,d*2)
   for(const y of [.15,h-.15])solid(g,brass,x,y,z,w*2+.06,.18,d*2+.06)
   for(const side of [-1,1]){
    solid(g,dark,x+side*w*.68,h/2,z,.14,h+.08,d*2+.1)
    const front=z+side*(d+.05)
    if(kind==='confessional'){
     solid(g,wood,x,h*.5,front,1.33,h-.5,.09)
     for(let i=-2;i<=2;i++)solid(g,brass,x+i*.21,h*.6,front+side*.06,.047,1.4,.056)
     arch(g,brass,x,h*.6+.7,front+side*.06,.45,.37,.041)
    }else{
     solid(g,brass,x,h*.49,front,.35,.5,.074)
     ring(g,brass,x,h*.38,front+side*.08,.138,.03)
    }
   }
  }
 }
 for(const l of lights)if(!l.pier)scene.add(l.halo)
 compact(g)
 flames(scene,lights.filter(l=>!l.pier).map(l=>l.flame),clock)
 for(const o of g.children)o.castShadow=false
 const lamps=Array.from({length:lampCount},()=>{
  const l=new T.PointLight(0,0,10,2);scene.add(l);return l
 })
 // Leave a floor of diffuse light everywhere, with a cool pool under the vault.
 const lighting=illumination(scene,lights,colliders,(x,z)=>
  .57+.35*(1-smoothstep(Math.hypot(x,z*.76),5,23)))
 return {colliders,shutters,mounts,weather:()=>0,lighting,lamps,
  configureRoutes:()=>false,firelight,
  animate(t,escaped,dt,eye,actors=[]){
   shadowMother(t)
   clock.value=t
   firelight.direction.set(0,0,0);firelight.warm=firelight.cold=0
   for(const l of lights){
    const flutter=flicker(t,l.phase)
    l.halo.material.opacity=flutter*.49
    if(l.pier&&!l.pier.visible){l.power=0;l.range=1e4;continue}
    l.power=l.p*flutter
    const dx=l.x-eye.x,dy=l.y-eye.y,dz=l.z-eye.z
    l.range=Math.hypot(dx,dz,dy*.55)
    if(l.range<l.r){
     const w=(.12+.88*l.visible(-dx,-dz))*l.power*(1-smoothstep(l.range,1,l.r))/(1.6+dx*dx+dy*dy+dz*dz)
     firelight.warm+=w
     firelight.direction.x+=dx*w;firelight.direction.y+=dy*w;firelight.direction.z+=dz*w
    }
   }
   lights.sort((a,b)=>a.range-b.range)
   const cutoff=lights[lampCount]?lights[lampCount].range:0
   for(const [i,lamp] of lamps.entries()){
    const l=lights[i]
    const mask=lighting.slots[i]
    if(l.mask)mask.copy(l.mask);else mask.set(0,0,0,0)
    lamp.userData.clearPath=l.visible
    lamp.position.set(l.x,l.y,l.z)
    sway(lamp,mask,t,l)
    lamp.color.setHex(l.color);lamp.distance=l.r
    lamp.intensity=l.power*smoothstep(cutoff-l.range,0,1.55)
   }
   lighting.project(actors,lamps)
   return .26
  }}
}
