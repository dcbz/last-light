import * as T from './three.js'

// Keep all wick tips in a single batch outside the static furniture.
// The lower flame stays on the wick while the hot plume bends in the draft.
export function candleFire(scene,wicks){
 const time={value:0}
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{time},
  vertexShader:`
   uniform float time;
   varying vec2 p;
   varying vec3 flame;
   void main(){
    float seed=float(gl_InstanceID)*2.39996;
    float flutter=sin(time*21.3+seed+sin(time*7.1+seed))+.5*sin(time*39.7-seed*1.7);
    float draft=sin(time*5.2+instanceMatrix[3].x+sin(time*2.8));
    float heat=.13*flutter+.1*sin(time*10.8+seed*3.)+.06*draft;
    flame=vec3(.14*draft+.12*sin(time*12.5+seed),.055*flutter,heat);
    p=position.xy*4.+vec2(0.,.4);
    vec4 root=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    root.xy+=p*vec2(.09,.099+.011*cos(seed)+.067*heat);
    gl_Position=projectionMatrix*root;
   }`,
  fragmentShader:`
   varying vec2 p;
   varying vec3 flame;
   void main(){
    float y=clamp(p.y,0.,1.);
    float x=p.x-y*y*flame.x-y*sin(y*6.)*flame.y;
    float r=.225*sqrt(smoothstep(0.,.26,y))*(1.-y);
    float aa=max(.012,fwidth(x)*.65);
    float edge=(1.-smoothstep(r-aa,r+aa,abs(x)))*smoothstep(0.,.08,y)*(1.-smoothstep(.85,1.,y));
    float core=(1.-smoothstep(.0,r*.8+aa,abs(x)))*(1.-smoothstep(.36,.86,y));
    vec3 fire=mix(vec3(.035,.14,.84),vec3(2.3,.39,.023),smoothstep(.09,.27,y));
    fire+=vec3(3.1,2.2,.9)*core*smoothstep(.13,.38,y);
    vec2 glow=vec2(x,p.y-.36);
    vec3 haze=vec3(.44,.11,.015)*exp(-3.6*dot(glow,glow));
    gl_FragColor=vec4((fire*edge+haze)*(1.+flame.z),1.);
   }`
 })
 const batch=new T.InstancedMesh(new T.PlaneGeometry(),mat,wicks.length)
 const matrix=new T.Matrix4()
 wicks.forEach((p,i)=>batch.setMatrixAt(i,matrix.makeTranslation(p.x,p.y,p.z)))
 batch.name='Candle flames'
 scene.add(batch)
 return time
}
