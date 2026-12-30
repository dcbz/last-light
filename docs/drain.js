// A counterweighted rescue hoist above the old storm drain. Stay in
// the choir sector so that a pack can pursue through either opening.
import * as T from './three.js'
import {group,box,oval,line,cyl,mesh,compact,lit,glow,PI} from './scene.js'
import {archivolt} from './masonry.js'

import {floorY,lockPlates} from './abbessberg.js'

export const drainSites=[[43,14],...lockPlates]

// The vault owns the moving parts. The quest can seek to any frame,
// including a late co-op join, without queuing incremental animations.
export function drainEvent(scene){
 return (t,step,progress)=>{
  scene.userData.mercyLock?.(t,step,progress)
 }
}
const {cos,sin}=Math
const rad=(i,n)=>2*PI*i/n
function ring(g,m,x,y,z,r,w){
 return mesh(g,new T.TorusGeometry(r,w,6,44),m,x,y,z)
}
function hoop(g,m,y,r,w){ring(g,m,0,y,0,r,w).rotation.x=PI/2}

// Curved sheets of falling water, narrower where they leave the mouth.
// The two layers of moving streaks break into spray at the collector.
function spillway(g,x,z,water){
 const fall=new T.PlaneGeometry(3.16,1,16,16)
 const {position,uv}=fall.attributes
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i)*2-1,v=1-uv.getY(i)
  position.setXYZ(i,x-1.35*Math.sqrt(v)-.047*sin(30*u+3*v),
   5.35-4.25*v-.21*u*u,z+u*(1.37+.31*v))
 }
 fall.computeVertexNormals()
 mesh(g,fall,water)
}
export function mercyLock(scene,{solid,light,blocks,slates,wood,dark,brass}){
 const structure=group(scene),pit=group(structure,48,0,14)
 const glass=lit(0x47bfce),fire=lit(0xff9b38),black=lit(0x071718)
 glass.color.multiplyScalar(1.5)
 fire.color.multiplyScalar(2.8)
 const clock={value:0}
 const water=new T.ShaderMaterial({
  uniforms:{clock},side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 flow;
   void main(){
    flow=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 flow;
   uniform float clock;
   float noise(vec2 p){
    vec2 k=floor(p);
    vec2 f=fract(p);
    f=f*f*(3.-2.*f);
    vec4 v=dot(k,vec2(73.,173.))+vec4(0.,73.,173.,246.);
    vec4 n=fract(sin(v)*6531.53);
    return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
   }
   void main(){
    float x=flow.x,y=flow.y;
    float spray=1.-smoothstep(.0,.21,y);
    vec2 sweep=vec2(x*15.,sqrt(1.01-y)*4.-clock*3.);
    float turbulence=noise(sweep)+.42*noise(sweep*2.7);
    float a=x*54.+sin(13.*x+clock+4.*y)*.7+turbulence;
    float streak=sin(a*2.+sin(y*8.+clock*5.))*.5+.5;
    float ripple=sin(a*7.+sin(clock*8.+y*21.+a)*2.)*.5+.5;
    float rim=smoothstep(.0,.14,min(x,1.-x));
    float foam=smoothstep(.48,1.19,turbulence+spray*.51);
    vec3 c=mix(vec3(.019,.13,.17),vec3(.29,.81,.96),.28*streak*ripple+foam*.66);
    c+=vec3(.41,.66,.73)*pow(ripple*streak,4.);
    gl_FragColor=vec4(c,rim*(.37+.47*streak+.16*spray));
   }`
 })
 // Three cast pressure plates. The six-knocks objective adds a
 // lit ring beyond this recessed tread only while its pad is live.
 for(const [x,z] of drainSites.slice(1)){
  const pad=group(structure,x,floorY(x,z),z)
  cyl(pad,dark,0,.022,0,1.52,1.52,.028,36)
  for(const r of [.51,1.25,1.52])hoop(pad,brass,.043,r,.022)
  for(let i=0;i<18;i++){
   const a=rad(i,18)
   box(pad,brass,.86*sin(a),.04,.86*cos(a),.042,.01,.72).rotation.y=a
   cyl(pad,brass,1.388*sin(a),.043,1.388*cos(a),.03,.04,.02,6)
  }
  for(const s of [-1,1]){
   const east=x>48
   const a=east?x-1.46:x+s*.19,b=east?z+s*.19:z-Math.sign(z-14)*1.46
   const c=east?50.14:a,d=east?b:14+Math.sign(z-14)*2.14
   line(structure,brass,[a,.024,b],[c,.024,d],.039,.039,6)
  }
 }
 // The paired spillways light the wet floor from the east. Oversized
 // bolted iron collars frame the masonry mouths above a retaining wall.
 for(const z of [6,22]){
  const mouth=group(structure,57.52,5.74,z)
  mouth.rotation.y=-PI/2
  mesh(mouth,new T.CircleGeometry(1.96,42),black)
  ring(mouth,dark,0,0,0,2.13,.29)
  ring(mouth,brass,0,0,.22,2.09,.065)
  for(let j=0;j<20;j++){
   const a=rad(j,20)
   cyl(mouth,brass,2.24*sin(a),2.24*cos(a),.29,.07,.1,.085,6).rotation.x=PI/2
  }
  for(let j=-4;j<=4;j++){
   const u=.41*j,v=Math.sqrt(4-u*u)
   line(mouth,dark,[u,-v,.13],[u,v,.13],.064)
  }
  solid(structure,blocks,56.12,.59,z,.39,1.18,4.7)
  solid(structure,brass,56.12,1.09,z,.43,.083,4.7)
  for(const s of [-1,1])solid(structure,blocks,56.93,.57,z+s*2.18,1.62,1.14,.34)
  spillway(structure,57.39,z,water)
  // The catchment overflows through three broken sections of the lip.
  for(const [offset,width] of [[-1.31,.48],[-.21,1.29],[1.18,.71]]){
   const lip=new T.PlaneGeometry(width,1,8,8)
   const {position,uv}=lip.attributes
   for(let i=0;i<position.count;i++){
    const v=1-uv.getY(i),u=uv.getX(i)-.5
    position.setXYZ(i,56.22-.65*Math.sqrt(v),1.225-.96*v*v,z+offset+width*u*(1+v*.19))
   }
   mesh(structure,lip,water)
  }
  glow(scene,55.96,1.4,z,0x70eaff,5,2.1,.61)
  light(55.14,3.44,z,58,10,0x4ce1ff,true)
 }
 // Stepped arches and a pair of iron trusses above the lift. The rails
 // run past the top of the lift and carry the drum at the apex.
 for(const z of [10.5,17.5]){
  for(const [a,b,r] of [[38,43,2.54],[43,53,4.54],[53,58,2.54]])
   archivolt(structure,blocks,a,5.1,z,b,z,r,.24)
  solid(structure,wood,48,8.32,z,12.6,.45,.36)
  for(let i=0;i<12;i++)line(structure,brass,[42+i,8.52,z],[43+i,9.7,z],.067,.067,6)
  solid(structure,dark,48,9.7,z,13,.27,.31)
 }
 for(const x of [43,53])for(const [a,b] of [[2,10.5],[10.5,17.5],[17.5,30]])
  archivolt(structure,blocks,x,5.1,a,x,b,4.17,.19)
 for(const s of [-1,1]){
  const x=48+s*1.72
  solid(structure,wood,x,8.56,14,.27,.41,8.15)
  line(structure,brass,[x,1,14],[x,8.85,14],.058)
  light(48+s*3.45,3.74,14,49,11,0xffa94f)
  light(48,4.42,14+s*5,46,10,0x65d7ff,true)
 }
 // An outfall in the south wall. A grate of parallel iron bars turns
 // a single emissive window into a fan of bronze-lit ribs.
 const grate=group(structure,48,4.81,29.53)
 grate.rotation.y=PI
 mesh(grate,new T.CircleGeometry(3.76,52),glass)
 for(const [r,w,m] of [[3.92,.28,slates],[3.65,.12,brass],[2.84,.085,dark],[1.46,.15,dark]])ring(grate,m,0,0,.2,r,w)
 for(let i=0;i<24;i++){
  const a=rad(i,24)
  line(grate,dark,[0,0,.28],[3.6*cos(a),3.6*sin(a),.28],.052)
 }
 cyl(grate,brass,0,0,.31,.68,.68,.23,16).rotation.x=PI/2
 glow(scene,48,4.65,28.97,0x52efff,11,11,.32)
 light(48,4.34,27.36,75,14,0x83dcff,true)
 // The keeper's hammer is still lashed by its bootlace to the anvil.
 // The notches on the stem repeat the pattern of the six knocks.
 const anvil=group(structure,41.8,0,14)
 solid(anvil,wood,0,.33,0,.96,.66,1.34)
 for(const y of [.14,.54])box(anvil,dark,0,y,0,1,.075,1.4)
 for(const [y,w,h,d] of [[.69,.74,.07,1.27],[.81,.38,.19,.76],[.97,.52,.15,1.22]])
  box(anvil,dark,0,y,0,w,h,d)
 const hammer=group(anvil,0,1.092,0)
 hammer.rotation.y=-.39
 cyl(hammer,wood,0,0,0,.052,.043,.86,8).rotation.x=PI/2
 for(let i=0;i<6;i++)cyl(hammer,brass,0,0,.06+.04*i,.053,.055,.013,8).rotation.x=PI/2
 box(hammer,brass,0,.033,-.32,.42,.17,.16)
 for(const s of [-1,1])box(hammer,dark,s*.2,.033,-.32,.095,.18,.17)
 ring(hammer,dark,.15,0,.38,.128,.011).rotation.x=PI/2
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const z=(i-2.5)*.131+.08*(Math.floor(i/2)-1)
   box(anvil,brass,.194*s,.81,z,.028,.097,.028).rotation.x=.29
   oval(anvil,brass,s*.494,.54,z,.025,.025,.025)
  }
 }
 light(41.8,2.3,14,8,5,0xff9d56)
 // A fixed stone well, high enough to keep hunters out of the cable
 // path. Counterweights slide down opposing guide channels.
 const weights=group(scene,48,0,14)
 for(const s of [-1,1]){
  for(const d of [-1,1]){
   solid(pit,wood,s*1.99,4.38,d*1.99,.4,8.76,.4)
   for(const y of [1.31,4.39,7.96])box(pit,brass,s*1.99,y,d*1.99,.45,.31,.45)
   box(pit,dark,s*.52,4.6,d*2,.1,8.2,.16)
  }
  box(weights,dark,0,0,s*2,.83,1.62,.37)
  for(const y of [-.59,0,.59])box(weights,brass,0,y,s*2,.87,.11,.42)
 }
 for(const [y,r,h,m] of [[.46,2.19,.91,slates],[.91,2.2,.11,brass],[1.01,2.16,.09,black]])
  cyl(pit,m,0,y,0,r,r,h,40)
 for(const r of [2.1,1.8])hoop(pit,brass,1.055,r,.042)
 hoop(pit,glass,1.04,1.91,.061)
 for(let i=0;i<16;i++){
  const a=rad(i,16)
  box(pit,dark,2.12*sin(a),.5,2.12*cos(a),.14,.77,.21).rotation.y=a
 }
 // The pressure piston passes through the annular lantern rack.
 cyl(pit,dark,0,4.77,0,.48,.56,7.45,32)
 for(let i=0;i<7;i++){
  hoop(pit,brass,1.33+i,.54,.047)
  hoop(pit,glass,1.47+i,.537,.016)
 }
 // Diagonal cross-bracing makes the shaft's solid exclusion zone
 // legible even when the cage is at the top of its travel.
 for(const s of [-1,1])for(const y of [1.13,5.31]){
  line(pit,dark,[1.99*s,y,-1.9],[1.99*s,y+2.34,1.9],.066)
  line(pit,dark,[-1.9,y,1.99*s],[1.9,y+2.34,1.99*s],.066)
 }
 // Hoist drum and reduction gears turn one revolution per pair.
 const drum=group(scene,48,8.42,14)
 cyl(drum,dark,0,0,0,.48,.48,3.85,28).rotation.z=PI/2
 for(const s of [-1,1]){
  const gear=group(drum,s*1.74,0,0)
  gear.rotation.y=PI/2
  ring(gear,brass,0,0,0,1.12,.12)
  for(let i=0;i<24;i++){
   const tooth=group(gear);tooth.rotation.z=rad(i,24)
   box(tooth,dark,0,1.23,0,.17,.22,.29)
   if(i%4===0)box(tooth,brass,0,.63,0,.09,1.1,.15)
  }
 }
 compact(drum);compact(weights)
 // Six extinguished lamps ride within the brass cradle. Each stroke
 // pulls a pair of lights up from the drain, in time with the knocks.
 const lift=group(scene,48,0,14),frame=group(lift),lamps=[]
 for(const y of [0,1.86])cyl(frame,dark,0,y,0,1.59,1.59,.16,32)
 for(const y of [.12,.32,1.72,1.91])hoop(frame,brass,y,1.53,.046)
 for(let i=0;i<12;i++){
  const a=rad(i,12),x=1.48*cos(a),z=1.48*sin(a)
  cyl(frame,brass,x,.93,z,.041,.055,1.84,8)
  if(i%2===0)continue
  const lamp=group(lift,x*.81,.91,z*.81)
  for(const h of [.35,1.47])cyl(frame,brass,x*.81,h,z*.81,.31,.24,.14,10)
  cyl(lamp,fire,0,0,0,.18,.22,.98,8)
  glow(lamp,0,0,0,0xff9c35,2.14,2.6,.63)
  lamps.push(lamp)
 }
 compact(frame)
 compact(structure)
 // Drive the machine from normalized progress, independent of the
 // animation clock. No collision surface moves with the cosmetic lift.
 scene.userData.mercyLock=(t,step,progress)=>{
  const pairs=T.MathUtils.clamp(step-1+progress,0,3)
  const rise=pairs*1.56
  lift.position.y=1.21+rise
  weights.position.y=6.93-rise
  drum.rotation.x=-pairs*2*PI
  for(const [i,lamp] of lamps.entries()){
   lamp.visible=pairs*2>=i+1
   if(lamp.visible)lamp.scale.y=.94+.06*sin(t*4+i)
  }
 }
 scene.userData.mercyLock(0,0,0)
 return t=>{clock.value=t}
}
