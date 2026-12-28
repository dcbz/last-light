import * as T from './three.js'

// Small linear HDR reflection probe at the chancel. Bake the glowing rose,
// cold aisle windows and braziers once instead of drawing six extra views.
// Three prefilters the panorama by roughness on first use.
let cached
export function denLight(root){
 if(!cached){
  const width=256,height=128,data=new Uint16Array(width*height*4)
  for(let i=0;i<width*height;i++){
   const yaw=((i%width+.5)/width-.5)*Math.PI*2
   const pitch=((Math.floor(i/width)+.5)/height-.5)*Math.PI
   const x=Math.cos(yaw)*Math.cos(pitch),y=Math.sin(pitch),z=Math.sin(yaw)*Math.cos(pitch)
   const rose=Math.hypot(x,y-.32),petal=Math.cos(Math.atan2(y-.32,x)*12)
   const sun=z<0&&rose<.46?(1+.38*petal)*Math.exp(-7*rose*rose)*7:0
   const panes=Math.pow(Math.max(0,Math.cos(yaw*16)),4)
   const ice=(.13+.82*panes)*Math.exp(-18*(y-.44)**2)
   const flame=Math.exp(-240*(y-.08)**2)*Math.pow(Math.max(0,Math.sin(yaw*12)),12)*11
   const bounce=.046+.03*Math.max(0,-y)
   const rgb=[bounce+sun+flame+ice*.4,bounce+sun*.36+flame*.44+ice*.61,bounce+sun*.12+flame*.14+ice]
   for(let j=0;j<4;j++)data[i*4+j]=T.DataUtils.toHalfFloat(rgb[j]??1)
  }
  cached=new T.DataTexture(data,width,height,T.RGBAFormat,T.HalfFloatType)
  cached.mapping=T.EquirectangularReflectionMapping
  cached.minFilter=cached.magFilter=T.LinearFilter
  cached.userData.shared=1;cached.needsUpdate=true
 }
 root.traverse(o=>{
  if(!o.material?.isMeshStandardMaterial)return
  o.material.envMap=cached
  o.material.envMapIntensity=o.material.metalness>.45?.83:.45
 })
}
