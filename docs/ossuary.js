import * as T from './three.js'
import {mesh,line,cyl,std,lit,PI,group} from './scene.js'

import {sconces,ossuaryX,ossuaryZ} from './layout.js'
// One camera-facing quad per flame, batched with the rising sparks.
// Noise is sampled in the moving column, so the tongue stretches and
// breaks up while the base stays attached to the basket.
function flames(parent,places){
 const geo=new T.BufferGeometry(),vertices=[],uv=[],seeds=[],indices=[],shapes=[]
 for(const [i,[x,y,z,size=1,cold=0]] of places.entries()){
  const k=i*4
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   vertices.push(x,y,z);uv.push(u,v);seeds.push(5.73*i);shapes.push(size,cold)
  }
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
 geo.setAttribute('shape',new T.Float32BufferAttribute(shapes,2))
 geo.setIndex(indices)
 const clock={value:0}
 const mat=new T.ShaderMaterial({
  uniforms:{clock},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   attribute float seed;attribute vec2 shape;
   varying vec2 q;varying float phase,cold;
   void main(){
    phase=seed;cold=shape.y;q=vec2(uv.x-.5,uv.y*1.55-.08);
    vec4 p=modelViewMatrix*vec4(position,1.);
    // Hold the flame upright even when the hunter looks up from below.
    vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
    // Keep a little thickness when seen from underneath the basket.
    vec3 axis=normalize(mix(up,vec3(0.,1.,0.),.26*abs(up.z)));
    p.xyz+=(vec3(q.x,0.,0.)+axis*q.y)*shape.x;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 q;varying float phase,cold;uniform float clock;
   float hash(vec2 a){a=fract(a*vec2(.1031,.1030));a+=dot(a,a.yx+33.33);return fract((a.x+a.y)*a.x);}
   float noise(vec2 a){
    vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
   }
   void main(){
    float t=clock+phase,y=max(0.,q.y);
    float x=q.x+.091*y*sin(t*7.-y*9.)+.063*y*cos(t*12.-y*12.);
    vec2 flow=vec2(x*8.+phase,y*4.-t*4.);
    float n=noise(flow)+.44*noise(flow*2.45);
    float f=1.-length(vec2(x*5.6,(y-.1)*1.67))+(n-.61)*(.31+y*.74)-.47*y;
    float edge=smoothstep(-.072,.02,q.y)*smoothstep(-.07,.13,f);
    vec3 c=mix(vec3(1.95,.135,.004),vec3(3.8,1.6,.12),smoothstep(.06,.55,f));
    c+=vec3(1.4,1.8,1.)*smoothstep(.55,.94,f);
    vec3 blue=mix(vec3(.01,.089,.85),vec3(.27,1.35,2.8),smoothstep(.0,.62,f));
    c=mix(c,blue+vec3(1.5,1.,.7)*smoothstep(.56,.98,f),cold);
    float sparks=0.;
    for(int i=0;i<5;i++){
     float k=float(i)*14.91+phase;
     float age=fract(t*(.55+.12*sin(k))+k);
     vec2 b=q-vec2(.19*sin(k+t+age*3.)+.1*age*cos(k),age*1.36);
     sparks+=(1.-age)*(1.-smoothstep(.0,.014,length(b*vec2(1.,.41))));
    }
    float plume=exp(-10.*length(vec2(x*1.23,y-.21)))*smoothstep(-.08,.08,q.y);
    vec3 glow=mix(vec3(1.,.34,.05),vec3(.12,.45,1.),cold)*plume;
    gl_FragColor=vec4(c*edge+glow+mix(vec3(3.,.63,.055),vec3(.38,1.15,2.),cold)*sparks,1.);
   }`
 })
 mesh(parent,geo,mat)
 return clock
}

export function ossuary({skull,colliders,env,fx,block,support,stone,rock,iron,brass,wood,arch,lights}){
 support(rock,31,5.66,-9,16.12,.48,32.1)
 support(stone,21,5.26,-20,4.12,.42,4.05)
 // Ribbed bays, transverse arches and a lower roof over the crypt link.
 for(const z of ossuaryZ){
  for(const [a,b] of [[23.2,28.35],[28.35,35.25],[35.25,38.8]])
   arch(a,3.08,z,b,3.08,z,2.24,.21)
  block(rock,31,5.34,z,15.82,.32,.47)
  for(const x of [23.44,38.56]){
   block(rock,x,2.66,z,.23,5.32,.69)
   colliders.push({x,z,w:.115,d:.345,h:5.32,kind:'buttress'})
  }
 }
 for(const x of ossuaryX){
  for(const [a,b] of [[-24.7,-19.7],[-19.7,-15],[-15,-12.25],[-12.25,-7.3],[-7.3,-4],[-4,2.1],[2.1,6.72]])
   arch(x,3.07,a,x,3.07,b,2.24,.18)
 }
 // Sealed burial niches. Dirty bone catches the fire through the iron bars.
 const dark=std(0x14100e)
 for(const z of [-21.6,-17.28,-9.7,-5.68,-1.08,4.93]){
  const x=38.64
  block(dark,x,1.88,z,.1,3.55,2.17)
  for(const side of [-1,1])block(rock,x-.06,1.84,z+side*1.15,.32,3.69,.18)
  for(let row=0;row<4;row++){
   const y=.46+row*.79
   block(rock,x-.085,y,z,.39,.13,2.18)
   for(let j=0;j<6;j++){
    const v=z-.86+.34*j+.026*Math.sin(row+j)
    const phase=row*31+j*1.7+z
    skull(x-.185+.022*Math.cos(phase),y+.065,v,-PI/2,phase)
   }
  }
  colliders.push({x:x-.19,z,w:.22,d:1.24,h:3.72,kind:"niches"})
  for(const d of [-.69,0,.69])cyl(env,iron,x-.395,2,z+d,.024,.024,3.42,6)
  arch(x,3.43,z-1.15,x,3.43,z+1.15,1.25,.156)
 }
 const places=lights.filter(l=>l.flame).map(l=>l.flame),coals=lit(0xff6920)
 const embers=lit(0xcf3911),frame=std(0x42312b,.66,.49)
 frame.emissive.setHex(0x381407)
 coals.color.multiplyScalar(2.85)
 for(const [i,[x,z,dx,dz]] of sconces.entries()){
  const X=x+.43*dx,Z=z+.43*dz,h=1.92+.19*Math.sin(i*13.1)
  block(iron,x,h-.51,z,dx?.105:.22,.8,dx?.22:.105)
  line(env,iron,[x,h-.8,z],[X,h-.43,Z],.045)
  line(env,wood,[X,h-.69,Z],[X,h,Z],.048,.083)
  // An open basket lets the hot bed show between the iron bars even
  // when you look up at the underside from right against the pillar.
  cyl(env,iron,X,h-.218,Z,.123,.067,.124,16)
  cyl(env,brass,X,h-.196,Z,.126,.116,.029,16)
  cyl(env,embers,X,h-.091,Z,.128,.086,.157,14)
  cyl(env,coals,X,h-.025,Z,.125,.121,.057,14)
  for(const [y,r] of [[-.147,.117],[-.035,.153],[.008,.165]]){
   mesh(env,new T.TorusGeometry(r,.012,6,24),frame,X,h+y,Z).rotation.x=PI/2
  }
  for(let j=0;j<12;j++){
   const a=2*PI*j/12,u=Math.cos(a),v=Math.sin(a)
   const pin=(r,y)=>[X+r*u,h+y,Z+r*v]
   line(env,frame,pin(.111,-.17),pin(.168,.016),.021,.013,6)
   if(!(j%2)){
    line(env,frame,pin(.167,.006),pin(.185,.092),.014,.006,6)
    line(env,brass,pin(.15,-.035),pin(.172,-.035),.012,.009,8)
   }
  }
  const flame=[X,h,Z,.89]
  places.push(flame)
  lights.push({x:X+dx*.16,y:h+.28,z:Z+dz*.16,p:11.4,color:0xff9a49,r:6.8,flame})
 }
 const clock=flames(fx,places)
 return t=>{clock.value=t}
}
