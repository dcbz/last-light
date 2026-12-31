import * as T from './three.js'
import {weather} from './atmosphere.js'

// Directional sampling keeps the sky fixed at infinity, including in stereo.
// The clouds move independently of the lunar surface and star field.
export function moonrise(scene,elevation=.43){
 const clock={value:0}
 const sky=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{clock,elevation:{value:elevation},mist:{value:weather()}},
  vertexShader:`varying vec3 ray;
   void main(){
    ray=position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   }`,
  fragmentShader:`varying vec3 ray;
   uniform float clock,elevation;
   uniform sampler2D mist;
   float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float stars(vec2 uv){
    vec2 cell=floor(uv);
    float id=hash(cell);
    vec2 at=fract(uv)-.22-.56*vec2(hash(cell+9.),hash(cell+37.));
    float r=length(at);
    float spark=exp(-r*r*240.)+exp(-r*11.)*.15;
    return spark*step(.84,id)*pow(id,14.)*(.86+.14*sin(clock*2.+id*324.));
   }
   void main(){
    vec3 d=normalize(ray);
    vec3 moon=normalize(vec3(-.47,elevation,-1.));
    float r=length(d-moon);
    vec2 uv=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
    vec3 ice=vec3(.54,.76,1.);
    vec3 c=mix(vec3(.042,.073,.13),vec3(.002,.004,.016),smoothstep(-.08,.64,d.y));
    c+=ice*(.28*exp(-r*6.)+1.15*exp(-r*22.));
    c+=ice*1.32*(stars(uv*33.)+stars(uv*57.)*.48)*smoothstep(.05,.22,d.y);
    vec3 right=normalize(cross(moon,vec3(0,1,0)));
    vec2 p=vec2(dot(d,right),dot(d,cross(right,moon)))/.084;
    float rock=texture2D(mist,.22*p+.49).r+.33*texture2D(mist,1.8*p).r;
    float shade=sqrt(max(0.,1.-dot(p,p)));
    vec3 lunar=vec3(.84,.93,1.)*(.43+1.32*smoothstep(.37,.82,rock)+.48*shade);
    c=mix(c,lunar,1.-smoothstep(.082,.085,r));
    vec2 wind=vec2(clock*.004,-clock*.0005);
    vec2 cloud=uv*vec2(.28,.8);
    float n=texture2D(mist,cloud+wind).r;
    float w=texture2D(mist,cloud*2.7+wind*1.43+n*.087).r;
    float mask=smoothstep(.41,.89,.64*n+.36*w);
    c=mix(c,ice*(.023+.15*exp(-r*6.)+.067*w),mask*.84);
    // Layered ridges and a serrated line of distant firs.
    for(int i=0;i<3;i++){
     float k=float(i);
     float hills=texture2D(mist,vec2(uv.x*.73,k*.28)).r;
     float tree=uv.x*(113.+k*25.)+k*33.;
     float profile=1.-abs(fract(tree)*2.-1.);
     float fir=hash(vec2(floor(tree),k))*profile*profile*(.82+.18*cos(uv.y*880.));
     float horizon=.076-.041*k+.095*hills+.041*fir;
     c=mix(c,vec3(.011,.023,.045)*(1.5-.54*k),1.-smoothstep(horizon,horizon+.004,d.y));
    }
    gl_FragColor=vec4(c,1.);
   }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(57,48,28),sky)
 dome.frustumCulled=false;dome.renderOrder=10
 scene.add(dome)
 return t=>{clock.value=t}
}
