import * as T from './three.js'
import {weather} from './atmosphere.js'
import {floors} from './abbessberg.js'
import {mesh} from './scene.js'

// An ankle-deep film over the flagstones. Distort reflections of the same
// lamp slots the room sees, without a second scene render or depth texture.
export function floodwater(scene,lamps){
 const sources=lamps.map(l=>l.position),tints=lamps.map(()=>new T.Color())
 const time={value:0}
 const water=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{mist:{value:weather()},time,sources:{value:sources},tints:{value:tints}},
  vertexShader:`varying vec3 p;
   void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec3 p;
   uniform sampler2D mist;
   uniform float time;
   uniform vec3 sources[${lamps.length}], tints[${lamps.length}];
   void main(){
    vec2 uv=p.xz;
    vec2 drift=vec2(.026,.044)*time;
    float a=texture2D(mist,uv*vec2(.16,.74)+drift).r;
    float b=texture2D(mist,uv.yx*vec2(.63,.23)-drift).r;
    float ripple=texture2D(mist,uv*vec2(.36,1.25)+.13*b-drift).r-.5;
    float crosswave=texture2D(mist,uv*vec2(1.15,.55)+.19*a+drift).r-.5;
    vec3 n=normalize(vec3((a-.5)*.23+.12*crosswave,1.,(b-.5)*.28+.135*ripple));
    vec3 eye=normalize(cameraPosition-p);
    vec3 ray=reflect(-eye,n);
    float rim=pow(1.-max(0.,dot(eye,n)),3.);
    vec3 c=mix(vec3(.009,.058,.064),vec3(.036,.106,.126),rim)*(.73+.36*a+.28*ripple);
    for(int i=0;i<${lamps.length};i++){
     vec3 delta=sources[i]-p;
     float glossy=max(0.,dot(normalize(delta),ray));
     float shine=.03*pow(glossy,11.)+1.7*pow(glossy,180.);
     c+=tints[i]*shine/(2.+dot(delta,delta));
    }
    gl_FragColor=vec4(c,.34+.32*rim);
   }`
 })
 for(const [l,t,r,b] of floors){
  const sheet=mesh(scene,new T.PlaneGeometry(r-l,b-t),water,(l+r)/2,.009,(t+b)/2)
  sheet.rotation.x=-Math.PI/2;sheet.renderOrder=-1
 }
 return t=>{
  time.value=t
  for(const [i,l] of lamps.entries())tints[i].copy(l.color).multiplyScalar(l.intensity)
 }
}
