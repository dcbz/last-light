import * as T from './three.js'
import {mesh,glow,tex,PI,V} from './scene.js'

// Cosmetic variation must never change the next spread roll or encounter.
let seed=48217
export const vary=(a,b)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// Eight stages in each gas jet. The two axial cards share a side view,
// the end card faces back down the bore. All three meet at the crown.
export function ignition(root,id){
 const gas=tex('arm-gas.webp',false)
 const phase={value:0},row={value:0},power={value:0}
 const cards=[]
 for(let j=0;j<3;j++){
  const m=new T.ShaderMaterial({
   uniforms:{gas:{value:gas},phase,row,power,endView:{value:j===0}},
   blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying vec2 st;
    void main(){
     st=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`uniform sampler2D gas;
    uniform float phase,row,power;
    uniform bool endView;
    varying vec2 st;
    vec3 frame(float n){
     return texture2D(gas,(vec2(n,row)+.008+.984*st)/vec2(8.,3.)).rgb;
    }
    void main(){
     vec3 density=mix(frame(floor(phase)),frame(min(7.,ceil(phase))),fract(phase));
     float glow=endView?density.r:density.g;
     vec3 hot=mix(vec3(2.8,.38,.022),vec3(5.,3.8,1.94),glow*glow);
     gl_FragColor=vec4((hot*glow+vec3(4.,1.6,.2)*density.b)*power,1.);
     #include <colorspace_fragment>
    }`
  })
  m.forceSinglePass=true
  const geo=new T.PlaneGeometry(1,1)
  if(j)geo.translate(0,.5,0).rotateX(-PI/2).rotateZ((j-1)*PI/2)
  const card=mesh(root,geo,m)
  if(!j)card.position.z=-.027
  cards.push(card)
 }
 const halo=glow(root,0,0,-.022,0xff923b,.54,.54,.64)
 const ports=[-1,1].map(s=>glow(root,s*.031,.008,.104,0xff7229,.105,.169,.67))
 let width=1,length=1
 function flashRoll(){
  row.value=Math.floor(vary(0,3))
  root.rotation.z=vary(0,2*PI)
  const size=[1,0,1.24,1.09,.77][id]
  width=size*vary(.82,1.14);length=size*vary(.79,1.27)
 }
 function flashLife(p,quiet){
  phase.value=7*(1-p);power.value=p**1.28*(quiet?.19:1)
  const s=width*(quiet?.26:1)*(1.29-.42*p)
  cards[0].scale.setScalar(.37*s)
  for(let i=1;i<3;i++){
   cards[i].visible=!quiet
   cards[i].scale.set(.29*s,.29*s,length*(.48-.21*p))
  }
  halo.scale.setScalar(.58*s);halo.material.opacity=.7*p
  for(const o of ports){o.visible=quiet;o.material.opacity=.5*p}
 }
 return {flashRoll,flashLife}
}

// Integrate density through a camera-facing sphere. Flow in the third
// dimension keeps the smoke turning as it rises. Use fewer taps on mobile.
export function plume(scene,geo,small,light){
 const mat=new T.ShaderMaterial({
  uniforms:{fogMap:{value:tex('arm-mist.webp',false)},tint:{value:new T.Color()},
   opacity:{value:0},age:{value:0},offset:{value:0},flare:{value:light}},
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;
   varying vec3 center;
   void main(){
    st=position.xy;
    center=modelMatrix[3].xyz;
    vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=st*length(modelMatrix[0].xyz);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`uniform sampler2D fogMap;
   uniform vec3 tint;
   uniform vec4 flare;
   varying vec2 st;
   varying vec3 center;
   uniform float opacity,age,offset;
   const int steps=${small?3:6};
   void main(){
    float r=dot(st,st);
    if(r>=1.)discard;
    float d=sqrt(1.-r),trans=1.,light=0.;
    vec2 uv=st*.33+vec2(offset,-age*.28);
    for(int i=0;i<steps;i++){
     float z=d*(2.*(float(i)+.5)/float(steps)-1.);
     float noise=texture2D(fogMap,uv+vec2(z*.17,z*.07)).r;
     noise+=.44*texture2D(fogMap,uv.yx*2.51+vec2(-z*.14,age*.23)).r;
     float mass=max(0.,noise-.37)*(1.-r-z*z)*d*4./float(steps);
     light+=trans*mass*(.56+.31*z+.22*st.y);
     trans*=exp(-mass);
    }
    float f=flare.w*max(0.,1.-distance(center,flare.xyz)*1.77);
    gl_FragColor=vec4(tint*(.42+light)+vec3(1.76,.63,.21)*f,(1.-trans)*(1.-age)*(1.-age)*opacity);
    #include <colorspace_fragment>
   }`
 })
 const o=mesh(scene,geo,mat)
 o.visible=false
 return {o,v:new V(),u:mat.uniforms}
}
