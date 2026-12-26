import * as T from './three.js'
import {handheld} from './touch.js'
import {weather,air} from './atmosphere.js'

// Render the cathedral and the close-focus weapon on separate depth layers.
// All tiers use one world depth sample for the air. Only desktop adds AO.
export function film(renderer,pref){
 const full=!handheld && renderer.extensions?.has('EXT_color_buffer_float')
 // Eight-bit linear targets lose almost all shadow gradations. sRGB attachments
 // encode on write and decode on sampling, leaving the lighting math linear.
 const format=full?{type:T.HalfFloatType}:{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace}
 const combined=new T.WebGLRenderTarget(1,1,format)
 const world=new T.WebGLRenderTarget(1,1,{...format,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const bloom=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{...format,depthBuffer:false}))
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false
 const px={value:new T.Vector2()},time={value:0},direction={value:new T.Vector2()}
 const vertexShader='varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const pass=(uniforms,code)=>new T.ShaderMaterial({
  vertexShader,depthTest:false,depthWrite:false,uniforms:{px,time,...uniforms},
  fragmentShader:'varying vec2 uv0;uniform vec2 px; uniform float time;\n'+code
 })
 const aerial=pass({
  frame:{value:world.texture},depthMap:{value:world.depthTexture},mist:{value:weather()},
  inverseLens:{value:null},viewWorld:{value:null},darkness:{value:0},field:{value:null},localLight:{value:false},cemetery:{value:false},flooded:{value:false},occlusion:{value:false}
 },`
  ${air}
  uniform bool occlusion;
  uniform sampler2D frame;
  uniform highp sampler2D depthMap;
  // The finisher camera and normal sight use different clip planes.
  float depth(vec2 uv){
   float z=texture2D(depthMap,uv).r*2.-1.;
   return 1./(inverseLens[2][3]*z+inverseLens[3][3]);
  }
  void main(){
   vec3 c=clamp(texture2D(frame,uv0).rgb,0.,24.);
   float d=depth(uv0);
   float occ=0.;
   if(occlusion){
    vec2 stepUV=px*clamp(72./max(d,.1),2.,20.);
    vec2 axis=vec2(.71934,.69466);
    for(int i=0;i<6;i++){
     vec2 s=stepUV*axis*(.3+.13*float(i));
     float a=d-depth(uv0+s),b=d-depth(uv0-s);
     float nearEdge=smoothstep(.009,.14,min(a+b,.55))*(1.-smoothstep(.26,.85,max(abs(a),abs(b))));
     occ+=nearEdge;
     axis=mat2(.866,.5,-.5,.866)*axis;
    }
   }
   gl_FragColor=vec4(atmosphere(c*max(.49,1.-occ*.102),d),1.);
  }`)
 const blur=pass({source:{value:combined.texture},direction,threshold:{value:1}},`
  uniform sampler2D source;uniform vec2 direction;uniform float threshold;
  vec3 light(vec2 uv){
   vec3 v=texture2D(source,uv).rgb;
   if(threshold>.5){
    // Prefilter the quarter-resolution bloom. A hot point must not flash
    // in and out as it crosses the gaps between downsampled texels.
    vec2 p=px*1.13;
    v=(v*2.+texture2D(source,uv+p).rgb+texture2D(source,uv-p).rgb
      +texture2D(source,uv+vec2(-p.x,p.y)).rgb+texture2D(source,uv+vec2(p.x,-p.y)).rgb)/6.;
   }
   return min(v,vec3(4.))*mix(1.,smoothstep(.29,1.08,max(v.r,max(v.g,v.b))),threshold);
  }
  void main(){
   vec3 c=light(uv0)*.227;
   c+=(light(uv0+direction*1.385)+light(uv0-direction*1.385))*.316;
   c+=(light(uv0+direction*3.231)+light(uv0-direction*3.231))*.0705;
   gl_FragColor=vec4(c,1.);
  }`)
 const grade=pass({frame:{value:combined.texture},glowTex:{value:bloom[1].texture},strength:{value:0}},`
  uniform sampler2D frame,glowTex;uniform float strength;
  float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
  void main(){
   vec3 c=clamp(texture2D(frame,uv0).rgb,0.,24.);
   vec3 up=texture2D(frame,uv0+vec2(0.,px.y)).rgb;
   vec3 dn=texture2D(frame,uv0-vec2(0.,px.y)).rgb;
   vec3 rt=texture2D(frame,uv0+vec2(px.x,0.)).rgb;
   vec3 lt=texture2D(frame,uv0-vec2(px.x,0.)).rgb;
   vec3 avg=clamp((up+dn+rt+lt)*.25,0.,24.);
   float diff=abs(lum(avg)-lum(c));
   // Limit sharpening to low contrast detail. Preserve tiny highlights,
   // without punching black pinholes into the light beside them.
   vec3 detail=clamp((c-avg)*.12,-c*.10,c*.12);
   c=mix(c+detail,avg,.28*smoothstep(.06,.33,diff));
   c+=texture2D(glowTex,uv0).rgb*strength;
   vec2 mid=uv0-.5;
   c*=1.15-.64*dot(mid,mid);
   c=mix(vec3(lum(c)),c,.86);
   c=max(c,vec3(0.));
   c=c*(2.36*c+.17)/(c*(2.26*c+.83)+.178);
   c+=vec3(.00055,.00078,.00125)*(1.-smoothstep(0.,.12,lum(c)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+floor(time*24.)*.139));
   gl_FragColor.rgb+=(noise-.5)*.005*(1.-smoothstep(.28,.78,lum(c)));
  }`)
 function draw(mat,target){
  quad.material=mat;renderer.setRenderTarget(target);renderer.render(quad,camera)
 }
 return {
  resize(w,h){
   const x=Math.max(1,Math.round(w)),y=Math.max(1,Math.round(h))
   px.value.set(1/x,1/y)
   combined.setSize(x,y);world.setSize(x,y)
   for(let b of bloom)b.setSize(Math.max(1,x>>2),Math.max(1,y>>2))
  },
  render(scene,cam,rig,view,t,dark=0){
   aerial.uniforms.cemetery.value=!!scene.userData.cemetery
   aerial.uniforms.flooded.value=!!scene.userData.flooded
   aerial.uniforms.localLight.value=!!scene.userData.lightField
   aerial.uniforms.field.value=scene.userData.lightField??null
   time.value=t
   renderer.setRenderTarget(world);renderer.clear();renderer.render(scene,cam)
   aerial.uniforms.occlusion.value=!!full&&pref.quality>=1
   aerial.uniforms.inverseLens.value=cam.projectionMatrixInverse
   aerial.uniforms.viewWorld.value=cam.matrixWorld
   aerial.uniforms.darkness.value=dark
   draw(aerial,combined)
   renderer.clearDepth();renderer.render(rig,view)
   if(pref.quality>=1){
    direction.value.set(3.05*px.value.x,0);blur.uniforms.source.value=combined.texture;blur.uniforms.threshold.value=1
    draw(blur,bloom[0])
    direction.value.set(0,3.05*px.value.y);blur.uniforms.source.value=bloom[0].texture;blur.uniforms.threshold.value=0
    draw(blur,bloom[1])
   }
   grade.uniforms.strength.value=pref.quality>=1?.185:0
   draw(grade,null)
  }
 }
}
