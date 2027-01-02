import * as T from './three.js'
import {weather} from './atmosphere.js'

// A steady draft with irregular surges and short dips. Only real fires
// move the highlights and the edge of their baked visibility masks.
export function flicker(t,phase){
 const wind=Math.sin(t*3.7+phase)
 return .96+.115*wind+.083*Math.sin(t*10.3+phase+wind*2)+.053*Math.cos(t*19.4-phase)+.035*Math.sin(t*29+phase)
}
export function sway(lamp,mask,t,l){
 const dx=.046*Math.sin(t*4.8+l.phase),dz=.034*Math.cos(t*6.1-l.phase)
 lamp.position.x+=dx;lamp.position.y+=.04*Math.sin(t*9+l.phase);lamp.position.z+=dz
 mask.x-=dx*mask.z;mask.y-=dz*mask.z
}

// One camera-facing quad per flame, batched with the rising sparks.
// Noise is sampled in the moving column, so the tongue stretches and
// breaks up while the base stays attached to the basket.
export function flames(parent,places,clock={value:0}){
 if(!places.length)return clock
 const geo=new T.BufferGeometry(),vertices=[],uv=[],seeds=[],indices=[],shapes=[]
 for(const [i,[x,y,z,size=1,cold=0]] of places.entries()){
  const k=i*4
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   vertices.push(x,y,z);uv.push(u,v);seeds.push(5.73*i+.67*x+.31*z);shapes.push(size,cold)
  }
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
 geo.setAttribute('shape',new T.Float32BufferAttribute(shapes,2))
 geo.setIndex(indices)
 const mat=new T.ShaderMaterial({
  uniforms:{clock,mist:{value:weather()}},transparent:true,premultipliedAlpha:true,depthWrite:false,
  vertexShader:`
   attribute float seed;attribute vec2 shape;
   varying vec2 q;varying float phase,cold,smoking;
   void main(){
    phase=seed;cold=shape.y;
    smoking=step(.72,shape.x);
    q=vec2((uv.x-.5)*(1.+.55*smoking),uv.y*(1.55+1.22*smoking)-.08);
    vec4 p=modelViewMatrix*vec4(position,1.);
    // Hold the flame upright even when the hunter looks up from below.
    vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
    // Keep a little thickness when seen from underneath the basket.
    vec3 axis=normalize(mix(up,vec3(0.,1.,0.),.26*abs(up.z)));
    p.xyz+=(vec3(q.x,0.,0.)+axis*q.y)*shape.x;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 q;varying float phase,cold,smoking;uniform float clock;uniform sampler2D mist;
   float hash(vec2 a){a=fract(a*vec2(.1031,.1030));a+=dot(a,a.yx+33.33);return fract((a.x+a.y)*a.x);}
   float noise(vec2 a){
    vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
   }
   void main(){
    float t=clock+phase,y=max(0.,q.y);
    // Cool ash curls apart as it rises. Premultiplied blending allows
    // absorption against bright stone and additive fire in the same draw.
    float ash=0.;
    if(smoking>0.&&y>.32){
     vec2 uv=vec2(q.x*.39+phase,y*.28-clock*.26);
     float curl=texture2D(mist,uv).r-.5;
     float grain=texture2D(mist,uv*2.2+curl*.24+vec2(.04*clock,0.)).r;
     float drift=.12*sin(t*1.83-y*3.)+.23*curl;
     float core=1.-smoothstep(.01,min(.55,.12+.214*y),abs(q.x-drift));
     ash=core*smoothstep(.32,.81,y)*(1.-smoothstep(1.,2.64,y))*smoothstep(.14,.9,grain+curl*.65)*.44;
    }
    vec3 soot=mix(vec3(.067,.069,.082),mix(vec3(.48,.145,.035),vec3(.071,.23,.55),cold),exp(-y*2.1));
    gl_FragColor=vec4(soot*ash,ash);
    if(y>1.44||abs(q.x)>.49)return;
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
    gl_FragColor.rgb+=c*edge+glow+mix(vec3(3.,.63,.055),vec3(.38,1.15,2.),cold)*sparks;
   }`
 })
 geo.computeBoundingSphere()
 geo.boundingSphere.radius+=3*Math.max(...places.map(p=>p[3]??1))
 const batch=new T.Mesh(geo,mat)
 batch.name='Torch fire and smoke'
 parent.add(batch)
 // Collapse only the affected billboards. The baked shadow atlas stays put.
 clock.out=(x,z,off)=>{
  const a=geo.attributes.shape
  for(const [i,[u,,v,size=1]] of places.entries()){
   if(Math.abs(x-u)>=8||Math.abs(z-v)>=8)continue
   for(let j=i*4;j<i*4+4;j++)a.setX(j,off?0:size)
   a.needsUpdate=true
  }
 }
 return clock
}
