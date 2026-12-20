import * as T from './three.js'
import {mesh,line,glow,cyl,pool,std,lit,PI,group} from './scene.js'

import {sconces} from './layout.js'
const {smoothstep}=T.MathUtils
export function darkness(x,z){
 if(z< -25)return 1-.12*smoothstep(28-x,0,11)
 if(z>7&&x>12)return 0
 return z< -15?smoothstep(x,18.6,22.7):smoothstep(x,22.1,25.5)
}

// One camera-facing quad per flame, batched with the rising sparks.
// Noise is sampled in the moving column, so the tongue stretches and
// breaks up while the base stays attached to the basket.
function flames(parent,places){
 const geo=new T.BufferGeometry(),vertices=[],uv=[],seeds=[],indices=[]
 for(const [i,[x,y,z]] of places.entries()){
  const k=i*4
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   vertices.push(x,y,z);uv.push(u,v);seeds.push(5.73*i)
  }
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
 geo.setIndex(indices)
 const clock={value:0}
 const mat=new T.ShaderMaterial({
  uniforms:{clock},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   attribute float seed;
   varying vec2 q;varying float phase;
   void main(){
    phase=seed;q=vec2(uv.x-.5,uv.y*1.55-.08);
    vec4 p=modelViewMatrix*vec4(position,1.);
    p.xy+=q;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 q;varying float phase;uniform float clock;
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
    float sparks=0.;
    for(int i=0;i<5;i++){
     float k=float(i)*14.91+phase;
     float age=fract(t*(.55+.12*sin(k))+k);
     vec2 b=q-vec2(.19*sin(k+t+age*3.)+.1*age*cos(k),age*1.36);
     sparks+=(1.-age)*(1.-smoothstep(.0,.014,length(b*vec2(1.,.41))));
    }
    gl_FragColor=vec4(c*edge+vec3(3.,.63,.055)*sparks,1.);
   }`
 })
 mesh(parent,geo,mat)
 return clock
}

export function ossuary({env,fx,block,support,stone,rock,iron,brass,wood,arch,lights}){
 support(rock,31,5.66,-9,16.12,.48,32.1)
 support(stone,21,5.26,-20,4.12,.42,4.05)
 // Ribbed bays, transverse arches and a lower roof over the crypt link.
 for(const z of [2.1,-7.3,-12.25,-19.7]){
  for(const [a,b] of [[23.2,28.35],[28.35,35.25],[35.25,38.8]])
   arch(a,3.08,z,b,3.08,z,2.24,.21)
  block(rock,31,5.34,z,15.82,.32,.47)
  for(const x of [23.44,38.56])block(rock,x,2.66,z,.23,5.32,.69)
 }
 for(const x of [28.35,35.25]){
  for(const [a,b] of [[-24.7,-19.7],[-19.7,-15],[-15,-12.25],[-12.25,-7.3],[-7.3,-4],[-4,2.1],[2.1,6.72]])
   arch(x,3.07,a,x,3.07,b,2.24,.18)
 }
 // Sealed burial niches. Dirty bone catches the fire through the iron bars.
 const bone=std(0xb7a17b),dark=std(0x14100e),skull=new T.IcosahedronGeometry(.13,1)
 const socket=new T.IcosahedronGeometry(.039,0)
 for(const z of [-21.6,-17.28,-9.7,-5.68,-1.08,4.93]){
  const x=38.64
  block(dark,x,1.88,z,.1,3.55,2.17)
  for(const side of [-1,1])block(rock,x-.06,1.84,z+side*1.15,.32,3.69,.18)
  for(let row=0;row<4;row++){
   const y=.46+row*.79
   block(rock,x-.085,y,z,.39,.13,2.18)
   for(let j=0;j<6;j++){
    const v=z-.86+.34*j+.026*Math.sin(row+j)
    const h=y+.219+.014*Math.sin(j*5+row)
    const head=group(env,x-.156,h,v),a=row*31+j*1.7+z
    head.rotation.set(.18*Math.cos(a),.52*Math.sin(a),.17*Math.cos(a*3))
    mesh(head,skull,bone).scale.set(1.12,1,.91)
    mesh(head,skull,bone,-.054,-.082,0).scale.set(.76,.69,.69)
    for(const s of [-1,1]){
     const eye=mesh(head,socket,dark,-.127,-.032,s*.05)
     eye.scale.set(.62,1.16,1);eye.rotation.x=.29*s
     mesh(head,socket,bone,-.099,-.078,s*.069).scale.set(.83,.6,.57)
    }
    mesh(head,socket,dark,-.138,-.084,0).scale.set(.47,.67,.37)
    if(Math.sin(a)>.04)block(bone,-.073,-.172,0,.112,.041,.118,head)
    for(let tooth=-2;tooth<=2;tooth++)block(bone,-.127+.004*tooth*tooth,-.13,.019*tooth,.019,.037,.016,head)
   }
  }
  for(const d of [-.69,0,.69])cyl(env,iron,x-.32,2,z+d,.024,.024,3.42,6)
  arch(x,3.43,z-1.15,x,3.43,z+1.15,1.25,.156)
 }
 const places=[],coals=lit(0xff6920)
 coals.color.multiplyScalar(2.85)
 for(const [i,[x,z,dx,dz]] of sconces.entries()){
  const X=x+.43*dx,Z=z+.43*dz,h=1.92+.19*Math.sin(i*13.1)
  block(iron,x,h-.51,z,dx?.105:.22,.8,dx?.22:.105)
  line(env,iron,[x,h-.8,z],[X,h-.43,Z],.045)
  line(env,wood,[X,h-.69,Z],[X,h,Z],.048,.083)
  cyl(env,iron,X,h-.13,Z,.173,.086,.28,9)
  cyl(env,brass,X,h-.202,Z,.129,.124,.057,9)
  cyl(env,coals,X,h,Z,.129,.127,.04,8)
  for(let j=0;j<7;j++){
   const a=2*PI*j/7
   line(env,iron,[X+.11*Math.cos(a),h-.18,Z+.11*Math.sin(a)],[X+.2*Math.cos(a),h+.115,Z+.2*Math.sin(a)],.019,.01,5)
  }
  places.push([X,h,Z])
  const halo=glow(fx,X,h+.24,Z,0xff6d19,2.5,3.34,.58)
  lights.push({x:X+dx*.19,y:h+.32,z:Z+dz*.19,p:17.8,color:0xff862c,r:5.18,halo})
  pool(fx,X+.38*dx,Z+.38*dz,3.2,3.2,0xfa5310,.067)
 }
 const clock=flames(fx,places)
 return t=>{clock.value=t}
}
