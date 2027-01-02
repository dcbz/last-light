// Shared portrait topology. The eyes and lips have moving boundaries.
// Each sitter has her own measured depth field and diffuse registration.
import * as T from './three.js'
import {group,mesh,tex,std,PI} from './scene.js'
import {depth} from './iona-depth.js'
import {plan,shop} from './keeper-depth.js'
import {scatterSkin} from './skin-light.js'
import {handheld} from './touch.js'
const {sin,cos,abs,sqrt,exp,min,max,pow}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const bell=x=>exp(-x*x)
function cubic(a,b,c,d,t){
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
function sample(depth,x,y){
 const u=(x-190)/20,v=(y-40)/20,i=Math.floor(u),j=Math.floor(v)
 const read=(q,r)=>depth[45*max(0,min(59,r))+max(0,min(44,q))]
 function row(k){return cubic(read(i-1,k),read(i,k),read(i+1,k),read(i+2,k),u-i)}
 return cubic(row(j-1),row(j),row(j+1),row(j+2),v-j)
}
// Lateral silhouette of the brow, zygoma and mandibular angle.
const width=[154,263,324,363,381,393,395,389,386,378,365,350,339,314,232,149,0]
function span(y){
 if(y>1060)return 246*sqrt(max(.0001,1-((y-980)/204)**2))
 const u=max(0,min(15.999,(y-64)/70)),i=u|0
 return cubic(width[max(0,i-1)],width[i],width[i+1],width[min(16,i+2)],u-i)
}
function centre(y){return 631+12*T.MathUtils.smoothstep(y,480,1020)}
// Registration pixels, outer and inner canthi and iris centres. The
// absolute atlas offsets match the offline landmark measurements.
const profiles={
 training:{depth,eyes:[[369,535,451,514],[728,895,813,513]],
  file:'iona.webp',uv:(x,y)=>[x/1254,1-y/1254],iris:[.137,.137]},
 plan:{depth:plan,eyes:[[378,537,453,515],[740,897,819,515]],
  file:'keepers.webp',uv:(x,y)=>[(446+.88*(x-635))/1774,1-(330+.835*(y-520))/887],iris:[.084,.16]},
 shop:{depth:shop,eyes:[[376,538,453,515],[738,902,820,515]],
  file:'keepers.webp',uv:(x,y)=>[(1340+.88*(x-635))/1774,1-(330+.81*(y-520))/887],iris:[.084,.155]}
}
export function portraitHead(anchor,id,dress,mask){
 const profile=profiles[id],{eyes}=profile
 const iona=id==='training'

 function aperture(e,u,lower){
  const [x0,x1]=eyes[e],t=e?1-u:u
  const arch=sin(PI*t)**.83
  const y=lerp(iona?518:524,iona?536:544,t)+(lower?19:-36)*arch-6*arch*sin(PI*t*2)
  return [lerp(x0,x1,u),y]
 }
 function depthAt(x,y){
  const cheek=abs(x-centre(y)),nose=cheek-65
  const nasolabial=bell((nose-26-.46*(y-786))/14)*bell((y-861)/78)
  const lip=bell((y-918)/17)+1.33*bell((y-963)/21)
  const smooth=T.MathUtils.smoothstep(cheek,208,357)
  const side=74-.139*sample(profile.depth,x,y)
  const contour=77-50*pow(cheek/385,2.7)-18*bell((y-960)/222)-6*bell((y-460)/87)
  return lerp(side,contour,smooth)-1.24*nasolabial+2.05*lip*bell(cheek/108)
   -1.2*bell((y-942)/6)*bell(cheek/123)-1.4*bell((y-784)/8)*bell((nose+17)/13)
 }
 function skin(){
  const m=std(0xfff4ee,0,.87)
  m.map=tex(profile.file)
  m.normalMap=tex('hunter-skin-n.webp',false)
  m.normalScale.set(iona?.48:.37,.48)
  m.roughnessMap=tex('hunter-skin-orm.webp',false)
  m.vertexColors=true
  const [lipU,lipV]=profile.uv(643,942)
  m.customProgramCacheKey=()=>'keeper-skin'
  m.onBeforeCompile=shader=>{
   scatterSkin(shader,'.64')
   shader.uniforms.lipRegion={value:new T.Vector4(lipU,lipV,1.1/profile.iris[0],3/profile.iris[1])}
   shader.fragmentShader='uniform vec4 lipRegion;\n'+shader.fragmentShader
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','(vNormalMapUv*2.4)'))
    .replace('#include <roughnessmap_fragment>',T.ShaderChunk.roughnessmap_fragment+`
     float mouth=length((vMapUv-lipRegion.xy)*lipRegion.zw);
     roughnessFactor=clamp(.88*roughnessFactor+.05+.15*smoothstep(.38,1.,mouth),.37,.88);`)
  }
  return m
 }
 function surface(parent,m,pos,uv,indices){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return mesh(parent,geo,m)
 }
 function buildFace(parent,m,n){
  const pos=[],uv=[],ix=[],color=[],jaw=[],blink=[],rows=[]
  const w=n*8
  // Each annular edge can move independently at its opening. Elsewhere
  // the row index is shared so the cheek has one continuous normal field.
  function contour(k,t,lower){
   const a=t*8
   if(k===1){
    const e=a>=4?1:0,start=1+4*e,u=(a-start)/2
    if(u>=0&&u<=1)return aperture(e,u,lower)
    const L=u<0,R=L?0:1,[cx,cy]=aperture(e,R,lower)
    const end=L?(e?4:0):(e?8:4),fraction=(a-start-R*2)/(end-start-R*2)
    return [lerp(cx,end===4?634:centre(521)+Math.sign(end-4)*span(521),fraction),lerp(cy,521,fraction)]
   }
   if(k===2){
    const u=(a-2)/4,x=lerp(493,793,u)
    const y=iona?944-6*sin(PI*u)+2*sin(u*PI*3):947-4*u+2*cos(u*PI*4)
    if(u>=0&&u<=1)return [x,y+(lower?1:-1)*sin(PI*u)]
    const s=u<0?-1:1
    return [lerp(643+s*150,centre(944)+s*span(944),abs(a-4)*.5-1),944]
   }
   const y=k===0?64:1183
   return [centre(y)+(2*t-1)*span(y),y]
  }
  for(let k=0;k<3;k++){
   const count=[n*3,n*3,n*2][k]
   for(let j=0;j<=count;j++){
    const row=[],v=j/count
    for(let i=0;i<=w;i++){
     const t=i/w,a=t*8
     const split=k===1?(a>1&&a<3||a>5&&a<7):a>2&&a<6
     if(k&&j===0&&!split){row.push(rows.at(-1)[i]);continue}
     const [x0,y0]=contour(k,t,true),[x1,y1]=contour(k+1,t,false)
     const f=k===0?1-(1-v)**1.32:k===2?v**1.2:v
     const y=lerp(y0,y1,f)
     const x=centre(y)+span(y)*lerp((x0-centre(y0))/span(y0),(x1-centre(y1))/span(y1),f)
     const z=depthAt(x,y),Y=(520-y)*.15
     const taper=iona?1:1-.077*bell((y-944)/135)*T.MathUtils.smoothstep(abs(x-635),150,324)
     const X=(x-635)*.148*taper
     const q=abs(x-centre(y)),shade=1-.45*T.MathUtils.smoothstep(abs(2*t-1),.71,1)-.52*bell((y-146)/161)-.13*bell((y-1120)/85)
     row.push(pos.length/3)
     pos.push(X,Y,z);uv.push(...profile.uv(x,y))
     color.push(shade,shade,shade)
     const lower=k===2?1:0
     const weight=lerp(lower,T.MathUtils.smoothstep(y,841,1106),T.MathUtils.smoothstep(q,99,150))
     jaw.push(X,Y-22*weight,z-weight*5)
     const e=x<634?0:1,[l,r]=eyes[e],u=(x-l)/(r-l)
     let drop=0
     if(u>0&&u<1&&k<2){
      const upper=aperture(e,u,false)[1],bottom=aperture(e,u,true)[1]
      const close=lerp(upper,bottom,.78)
      const edge=k?bottom:upper
      drop=(edge-close)*.15*bell((y-edge)/(k?48:64))
     }
     blink.push(X,Y+drop,z+.063*abs(drop))
    }
    if(j){
     const prev=rows.at(-1)
     for(let i=0;i<w;i++)ix.push(prev[i],row[i],prev[i+1],row[i],row[i+1],prev[i+1])
    }
    rows.push(row)
   }
  }
  const object=surface(parent,m,pos,uv,ix),geo=object.geometry
  object.name=id+' · facial skin'
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.morphAttributes.position=[];geo.morphAttributes.normal=[]
  for(const coords of [jaw,blink]){
   const g=new T.BufferGeometry()
   g.setIndex(geo.index);g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.computeVertexNormals()
   geo.morphAttributes.position.push(g.attributes.position);geo.morphAttributes.normal.push(g.attributes.normal)
  }
  object.updateMorphTargets()
  return object
 }
 function eyeSocket(g,e){
  const [,,c,cy]=eyes[e],p=[],uv=[],ix=[],closed=[]
  // A convex corneal cap extends under the lids. Iris coordinates travel
  // independently over the sclera while each eye converges on the viewer.
  // Keep one compiled program for all six eyes. The iris moves inside
  // its atlas cell, independently of the opening and tear duct.
  const [u,v]=profile.uv(c,cy)
  const m=std(iona?0xf4f4f6:0xe5e1df,0,.25),gaze=new T.Vector2()
  m.map=tex(profile.file)
  m.onBeforeCompile=shader=>{
   shader.uniforms.gaze={value:gaze}
   shader.uniforms.irisRegion={value:new T.Vector4(u,v,...profile.iris)}
   shader.uniforms.nasalSide={value:e}
   shader.fragmentShader='uniform vec2 gaze; uniform vec4 irisRegion; uniform float nasalSide;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 pt=vMapUv-.5-gaze;
    float radius=length(pt);
    vec2 iris=irisRegion.xy+pt*irisRegion.zw;
    vec3 pigment=texture2D(map,iris).rgb;
    vec3 white=vec3(.355,.307,.28)*(1.-.65*smoothstep(.24,.52,abs(vMapUv.x-.5)));
    float inner=mix(vMapUv.x,1.-vMapUv.x,nasalSide);
    vec3 caruncle=mix(white,vec3(.42,.154,.116),smoothstep(.814,.958,inner));
    diffuseColor.rgb*=mix(pigment*.78,caruncle,smoothstep(.189,.219,radius));
    diffuseColor.rgb*=1.-.28*smoothstep(.55,.655,vMapUv.y);
   `)
  }
  m.customProgramCacheKey=()=>'keeper-eye'
  for(let j=0;j<=12;j++)for(let i=0;i<=40;i++){
   const t=i/40,v=j/12,[x,y0]=aperture(e,t,false),y=lerp(y0,aperture(e,t,true)[1],v)
   const z=depthAt(x,y)+.11+1.16*sin(v*PI)*sin(t*PI)
   const shutY=lerp(y0,aperture(e,t,true)[1],.78)
   closed.push((x-635)*.148,(520-shutY)*.15,depthAt(x,shutY))
   p.push((x-635)*.148,(520-y)*.15,z);uv.push(.5+(x-c)/170,.5+(cy-y)/170)
   const k=j*41+i
   if(i*j)ix.push(k-42,k-1,k-41,k-1,k,k-41)
  }
  const cap=surface(g,mask?.eye??m,p,uv,ix)
  cap.name=id+' · cornea'
  cap.geometry.morphAttributes.position=[new T.Float32BufferAttribute(closed,3)]
  cap.updateMorphTargets()
  return (shut,x,y)=>{
   gaze.set(x+(e?-.009:.009),y)
   cap.morphTargetInfluences[0]=shut
   cap.visible=shut<.94
  }
 }

 const g=group(anchor,0,100,22),m=mask?.face??skin()
 if(!iona)g.scale.set(id==='shop'?1.08:1.02,id==='shop'?1.01:.98,1)
 const detail=dress(g,id)
 const low=buildFace(g,m,8),high=buildFace(g,m,mask?(handheld?10:14):handheld?14:iona?21:19)
 const sockets=[eyeSocket(g,0),eyeSocket(g,1)]
 const p=[],uv=[],ix=[]
 for(let j=0;j<2;j++)for(let i=0;i<=40;i++){
  const x=493+i*7.5,y=940+j*56
  p.push((x-635)*.148,(520-y)*.15,depthAt(x,940)-(iona?2.8:10))
  uv.push(i/40,j)
  if(i&&j)ix.push(i-1,i+40,i,i,i+40,i+41)
 }
 surface(g,std(0x280f13),p,uv,ix)
 return (near,blink,speech,time=0,look=0)=>{
  high.visible=near;low.visible=!near;detail(near)
  for(const face of [low,high]){
   face.morphTargetInfluences[0]=speech
   face.morphTargetInfluences[1]=blink
  }
  for(const move of sockets)move(blink,.012*sin(time*1.62)+look,-.026+.01*cos(time*.95))
 }
}
