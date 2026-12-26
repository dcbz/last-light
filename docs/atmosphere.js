import * as T from './three.js'

// Periodic noise shared by the low mist, moon and cloud wisps. Bake it once
// so that a phone doesn't have to evaluate octaves at every pixel every frame.
let noise
export function weather(){
 if(noise)return noise
 const size=256,field=new Float32Array(size*size)
 let seed=7001
 const smooth=x=>x*x*(3-2*x)
 for(let n=4,weight=.48;n<=128;n*=2,weight*=.58){
  const grid=Float32Array.from({length:n*n},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5)
  const sample=(x,y)=>grid[(y%n)*n+x%n]
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const u=i*n/size,v=j*n/size,x=Math.floor(u),y=Math.floor(v),a=smooth(u-x),b=smooth(v-y)
   field[j*size+i]+=weight*((1-b)*((1-a)*sample(x,y)+a*sample(x+1,y))+b*((1-a)*sample(x,y+1)+a*sample(x+1,y+1)))
  }
 }
 const pixels=Uint8Array.from(field,x=>Math.min(255,Math.max(0,128+420*x)))
 noise=new T.DataTexture(pixels,size,size,T.RedFormat)
 noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.generateMipmaps=noise.needsUpdate=true
 return noise
}

// The dome follows the viewer. Use world direction for the lunar disc, so the
// cloud layer can slide past it without dragging the moon across the skyline.
export function dusk(clouds){
 clouds.wrapT=T.ClampToEdgeWrapping
 const sky=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{flash:{value:0},sideSign:{value:1},skyPlate:{value:clouds},mist:{value:weather()},clock:{value:0}},
  vertexShader:`varying vec3 ray;
   void main(){
    ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec3 ray;
   uniform sampler2D skyPlate,mist;
   uniform float clock,flash,sideSign;
   void main(){
    vec3 d=normalize(ray);
    float alt=asin(clamp(d.y,-1.,1.));
    float az=atan(d.x,d.z);
    float u=fract(.5+(az+.26)*.159155);
    float v=clamp(alt*.380,0.,.998);
    vec2 wind=vec2(clock*.002,-clock*.0007);
    float w=texture2D(mist,d.xz*.53+wind).r;
    vec2 uv=vec2(.05+.90*u+.014*sin(clock*.045)+.022*(w-.5),v+.026*(w-.5));
    // Crossfade across the wrap and collapse longitude at the zenith.
    vec3 c=texture2D(skyPlate,uv).rgb;
    if(u<.05||u>.95){
     vec3 other=texture2D(skyPlate,uv+vec2(u<.5?.90:-.90,0.)).rgb;
     c=mix(c,other,.5*smoothstep(.45,.5,abs(u-.5)));
    }
    c=mix(c,vec3(.016,.031,.061)*(.5+w),smoothstep(1.32,1.565,alt));
    c+=vec3(.038,.064,.11)*smoothstep(.46,.89,w)*smoothstep(.24,.8,alt);
    vec3 sun=normalize(vec3(-.17,.76,.62));
    float r=length(d-sun);
    c+=vec3(1.,.48,.17)*(.19*exp(-r*4.)+1.8*exp(-r*26.));
    // Broken bands of sunlight fan down from the opening as the cloud
    // cover changes. Sample by angular distance to keep them on the sky.
    if(r<.69){
     float down=.872-alt;
     float angle=atan(az+.26,max(.015,down));
     float gaps=texture2D(mist,vec2(angle*.84,.52+clock*.009)).r;
     float shafts=smoothstep(.35,.68,gaps)*smoothstep(.015,.18,down);
     c+=vec3(1.,.54,.19)*shafts*.37*(1.-smoothstep(.16,.69,r));
    }
    vec3 moon=normalize(vec3(.178,.61,-.766));
    float dist=length(d-moon);
    vec3 ice=vec3(.59,.80,1.);
    c+=ice*(.21*exp(-dist*7.)+.33*exp(-dist*20.));
    if(dist<.080){
     vec3 right=normalize(cross(moon,vec3(0.,1.,0.)));
     vec2 p=vec2(dot(d,right),dot(d,cross(right,moon)))/.078;
     float relief=texture2D(mist,p*.31+.62).r+.32*texture2D(mist,p*.97).r;
     float limb=sqrt(max(0.,1.-dot(p,p)));
     float maria=.32+.81*smoothstep(.4,.8,relief);
     vec3 disk=vec3(.91,.92,.87)*maria*(.62+.68*limb-.28*p.x);
     c=mix(c,disk,1.-smoothstep(.075,.079,dist));
    }
    // Thin moving foreground cloud occasionally veils the lunar limb.
    float veil=texture2D(mist,d.xz*1.3+wind*2.1).r;
    c=mix(c,vec3(.064,.10,.16),smoothstep(.55,.94,veil)*.68*exp(-dist*2.));
    float fire=length(d-normalize(vec3(.21*sideSign,.73,-1.)));
    c+=flash*vec3(.4,.61,1.)*(.065+.62*exp(-fire*3.))*(.58+veil);
    gl_FragColor=vec4(c,1.);
   }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(58,40,26),sky)
 dome.renderOrder=10
 return dome
}

// Compute scattering only up to the first visible surface. The distance
// through each shaft is the clipped chord of an elliptical cylinder in the
// plane perpendicular to the light. This avoids a per-pixel ray march.
export const air=`
 uniform mat4 inverseLens,viewWorld;
 uniform sampler2D mist;
 uniform float darkness;
 uniform bool localLight,flooded,cemetery;
 uniform sampler2D field;
 float chord(vec2 a,vec2 b,float distanceToWall,out float along){
  float invLen=inversesqrt(max(dot(b,b),.00001));
  vec2 n=b*invLen;
  float centre=-dot(a,n);
  float edge=dot(a,vec2(-n.y,n.x));
  float halfWidth=sqrt(max(0.,1.-edge*edge));
  float start=max(0.,(centre-halfWidth)*invLen);
  float end=min(distanceToWall,(centre+halfWidth)*invLen);
  along=(start+end)*.5;
  return min(3.5,max(0.,end-start))*halfWidth*halfWidth;
 }
 vec3 atmosphere(vec3 c,float depth){
  vec3 eye=viewWorld[3].xyz;
  vec3 ray=mat3(viewWorld)*(inverseLens*vec4(uv0*2.-1.,1.,1.)).xyz;
  vec3 delta=ray*depth;
  float len=length(delta);
  vec3 dir=normalize(ray);
  // Intersect the lower part of the view ray with the moving ground layer.
  float reach=min(len,18.);
  float h=max(0.,eye.y+dir.y*reach);
  vec3 sampleAt=eye+dir*(reach*.82);
  vec2 uv=sampleAt.xz*.058+time*vec2(.007,-.002);
  float billow=texture2D(mist,uv).r;
  float wisps=texture2D(mist,uv*2.7+vec2(-.011*time,0.)+billow*.14).r;
  float fog=smoothstep(.21,.84,.68*billow+.32*wisps);
  if(cemetery){
   // Keep the moving ground fog close to each landing and the stair grade.
   float z=eye.z+dir.z*reach;
   float elevation=eye.y+dir.y*reach-clamp((z+7.)*.5,-5.,0.);
   float outside=smoothstep(-16.,-6.,z);
   float low=1.-smoothstep(.1,1.+fog*1.28,elevation);
   vec3 color=mix(vec3(.065,.017,.029),vec3(.09,.156,.24),outside);
   float density=low*(.13+.66*fog)*(.62+.38*outside);
   return mix(c,color,density*(1.-exp(-reach*.136)));
  }
  float floorMist=(1.-smoothstep(.04,1.24+fog*.76,h))*(.12+.88*fog);
  float amount=(1.-exp(-reach*.134))*floorMist;
  float court=smoothstep(9.7,13.,sampleAt.x)*(1.-smoothstep(20.,23.,sampleAt.x))*smoothstep(-15.,-11.,sampleAt.z);
  float crypt=1.-smoothstep(-18.,-14.,sampleAt.z);
  vec3 vapor=mix(vec3(.115,.164,.22),vec3(.125,.27,.39),court);
  vapor=flooded?vec3(.061,.153,.187):mix(vapor,vec3(.196,.12,.11),crypt);
  // The mist picks up light along the sightline. At a threshold the
  // courtyard can remain cool and bright behind a dark foreground arch.
  float shade=darkness;
  vec3 bounce=vec3(0.);
  if(localLight){
   vec2 fieldSpan=vec2(textureSize(field,0))*.25;
   vec4 airLight=texture2D(field,(sampleAt.xz+vec2(16.,40.))/fieldSpan);
   vec4 surfaceLight=texture2D(field,(eye.xz+delta.xz+vec2(16.,40.))/fieldSpan);
   shade=1.-mix(airLight.r,surfaceLight.r,.43);
   bounce=airLight.b*vec3(.044,.017,.004)+airLight.a*vec3(.005,.02,.047);
  }
  vapor=mix(vapor,vec3(.012,.011,.014),shade)+bounce;
  c=mix(c,vapor,amount*(.49+.18*court));
  if(shade>.985)return c;
  float light=0.;
  if(flooded){
   // Moonlight slants through three banks of west lancets in the great vault.
   vec2 slant=vec2(.62,.17);
   vec2 slope=dir.yz+dir.x*slant;
   for(int i=0;i<3;i++){
    float z=i==0?-18.5:i==1?-8.5:-3.5;
    vec2 offset=eye.yz+slant*(eye.x-2.39)-vec2(4.3,z);
    float t;
    vec2 scale=vec2(.53,.62);
    float path=chord(offset*scale,slope*scale,len,t);
    float x=eye.x+dir.x*t;
    float fade=smoothstep(2.39,2.94,x)*(1.-smoothstep(6.,11.,x));
    float panes=.64+.36*cos((offset.y+slope.y*t)*5.32);
    light+=path*fade*panes;
   }
   return c+vec3(.23,.69,1.)*light*(.023+.025*wisps);
  }
  // Light from the tall west windows falls across the nave. Destructible
  // boards below the windows have their own brighter, lethal shafts.
  if(eye.x<12.&&eye.z> -17.){
   vec2 offset=vec2(eye.y+.54*(eye.x+9.9)-6.14,eye.z+.16*(eye.x+9.9));
   vec2 slope=dir.yz+dir.x*vec2(.54,.16);
   for(int i=-2;i<=2;i++){
    float t;
    vec2 scale=vec2(.53,.78);
    float path=chord((offset-vec2(0.,float(i)*5.))*scale,slope*scale,len,t);
    float x=eye.x+dir.x*t;
    float fade=smoothstep(-10.,-9.,x)*(1.-smoothstep(-7.,4.,x));
    // A narrower bright core falls between the mullions.
    vec2 impact=offset+slope*t-vec2(0.,float(i)*5.);
    float core=1.-smoothstep(.12,.65,abs(impact.y));
    float streak=.88+.12*cos(impact.y*20.+impact.x*12.);
    light+=path*fade*(.55+core*.98)*streak*(i==1||i==-1?1.:.54);
   }
  }
  float nave=(1.-smoothstep(9.8,12.,eye.x))*smoothstep(-17.,-15.,eye.z);
  vec3 scatter=vec3(1.,.52,.205)*light*(.033+.023*billow)*nave;
  if(eye.x>8.&&eye.x<24.&&eye.z> -16.){
   float t;
   float path=chord((eye.xz-vec2(15.6,-1.)-eye.y*vec2(.21,-.65))*.34,
     (dir.xz-dir.y*vec2(.21,-.65))*.34,len,t);
   float height=eye.y+dir.y*t;
   float gate=smoothstep(8.,10.,eye.x)*(1.-smoothstep(22.,24.,eye.x))*smoothstep(-16.,-14.,eye.z);
   scatter+=vec3(.24,.53,.92)*gate*path*(.012+.022*wisps)*(1.-smoothstep(5.,12.,height));
   // Sun falling through two gaps in the canopy opposite the font.
   vec2 slant=vec2(-.224,.816);
   for(int j=0;j<2;j++){
    vec2 root=vec2(16.6+float(j)*2.4,-7.5+float(j)*1.14);
    vec2 a=eye.xz-root-eye.y*slant,b=dir.xz-dir.y*slant;
    float beam=chord(a*vec2(.98,.46),b*vec2(.98,.46),len,t);
    float streaks=.85+.15*cos((a.x+b.x*t)*16.);
    scatter+=vec3(.033,.018,.007)*gate*beam*streaks*(1.-smoothstep(5.,13.,eye.y+dir.y*t));
   }
  }
  return c+scatter*(1.-shade);
 }`

// Dust catches the light independently in each bay. Cinders rise from the
// crypt braziers in the same draw, with no per-frame particle allocation.
export function particles(positions,braziers){
 for(const [x,z] of braziers){
  for(let i=0;i<36;i++)positions.push(x+(i%6-2.5)*.059,3.64+i*.05,z+Math.sin(i*7.6)*.16)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{clock:{value:0}},
  vertexShader:`uniform float clock;
   varying vec3 tint;
   void main(){
    vec3 p=position;
    float a=dot(p,vec3(5.1,2.7,4.5));
    float phase=clock*(.48+.18*sin(a))+a;
    bool coal=p.z< -15.;
    if(coal){
     float h=fract(a+clock*(.23+.08*cos(a)));
     p.y=3.62+h*1.76;
     p.xz+=h*vec2(.33*sin(phase*3.),.19*cos(phase*5.));
     tint=vec3(1.,.24,.018)*(1.-h)*1.95;
    }else{
     p+=vec3(.36*sin(phase),.29*cos(phase*.75),.24*sin(phase*.61));
     float beam=1.-smoothstep(.5,2.,abs(p.y+.54*(p.x+9.9)-6.14));
     tint=vec3(1.,.73,.39)*(.18+beam*.85)*(.71+.29*cos(phase*3.));
    }
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp((coal?28.:17.)/max(-view.z,.01),1.,7.);
    tint*=smoothstep(.45,1.6,-view.z)*(1.-smoothstep(12.,25.,-view.z));
   }`,
  fragmentShader:`varying vec3 tint;
   void main(){
    vec2 p=gl_PointCoord-.5;
    gl_FragColor=vec4(tint,1.-smoothstep(.01,.25,dot(p,p)));
   }`
 })
 return new T.Points(geometry,mat)
}
