import * as T from './three.js'
import {floorY} from './layout.js'

// Cosmetic randomness stays independent of AI, weapon spread and contracts.
let seed=14713
function random(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/4294967296
}
const {sin,cos,max,min,sqrt,PI}=Math
const V=T.Vector3,up=new V(0,1,0),front=new V(0,0,1)

// Paint one reusable spray imprint. Irregular overlapping blots form the
// wet core, with narrow branching streaks and detached satellite droplets.
function imprint(mist=false){
 const size=256,rgba=new Uint8Array(size*size*4)
 function dab(x,y,r,opacity){
  for(let j=max(0,Math.floor(y-r));j<=min(size-1,y+r);j++)
   for(let i=max(0,Math.floor(x-r));i<=min(size-1,x+r);i++){
    const d=((i-x)**2+(j-y)**2)/(r*r)
    if(d>=1)continue
    const k=4*(i+j*size),weight=255*opacity*min(1,(1-d)*5)
    if(weight<=rgba[k+3])continue
    const shine=1-d*.46+.06*random()
    rgba[k]=min(255,245*shine);rgba[k+1]=19*shine;rgba[k+2]=35*shine;rgba[k+3]=weight
   }
 }
 if(mist){
  // Back-spray breaks into plumes of fine droplets as it leaves the wound.
  for(let i=0;i<36;i++){
   const a=random()*PI*2,l=38+76*random(),w=1+random()*8
   for(let j=0;j<83;j++){
    const r=l*random(),spread=w*(.4+r/l),x=128+r*cos(a),y=128+r*sin(a)
    dab(x+(random()-.5)*spread*3,y+(random()-.5)*spread*3,.6+random()**4*4,.26+random()*.73)
    if(j%3===0)dab(x,y,spread*1.75,.17*random())
   }
  }
 }else{
  for(let i=0;i<72;i++){
   const a=random()*PI*2,r=17*sqrt(random())
   dab(128+cos(a)*r,128+sin(a)*r,4+random()*11,.91)
  }
  for(let i=0;i<56;i++){
   const a=random()*PI*2,len=22+random()**2*87,bend=random()-.5,width=1+random()**3*7
   for(let r=8;r<len;r+=1.1){
    const f=r/len,t=a+.32*f*bend+.018*sin(r*.47)
    if(random()>.94-f*.62)continue
    dab(128+cos(t)*r,128+sin(t)*r,.57+width*(1-f)**2*(.6+random()),.55+.45*random())
   }
  }
  for(let i=0;i<365;i++){
   const a=random()*PI*2,r=18+random()*104
   dab(128+r*cos(a),128+r*sin(a),.65+random()**4*4.1,.5+.5*random())
  }
 }
 const map=new T.DataTexture(rgba,size,size)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}

export function bloodEffects(scene,small,hero){
 const stamp=imprint(),matrix=new T.Object3D(),normal=new V(),forward=new V(),across=new V()
 function batch(n,geometry,material){
  const mesh=new T.InstancedMesh(geometry,material,n)
  // Compile the instanced colour path on the first frame, before combat.
  mesh.setColorAt(0,new T.Color())
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)
  return mesh
 }
 const size=small?9:18,limit=small?96:230,capacity=small?32:76
 const plane=new T.PlaneGeometry()
 const plume=new T.MeshBasicMaterial({map:imprint(true),transparent:true,depthWrite:false,side:T.DoubleSide})
 // The red channel of each instance controls the fade, independent of hue.
 plume.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
   'diffuseColor.a*=vColor.r;diffuseColor.rgb*=vec3(.68,.31,.38);')
 }
 const spray=batch(size,plane,plume)
 const stains=batch(capacity,plane,new T.MeshBasicMaterial({map:stamp,transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 const drops=batch(limit,new T.IcosahedronGeometry(.9,0),new T.MeshBasicMaterial({color:0xc80d1b}))
 const clouds=Array.from({length:size},()=>({p:new V(),v:new V(),age:1}))
 const streaks=Array.from({length:limit},()=>({p:new V(),v:new V(),age:1.75}))
 let cloud=0,drop=0,stain=0
 const tint=new T.Color()
 function mark(x,z,scale){
  const h=floorY(x,z)
  normal.set((floorY(x-.06,z)-floorY(x+.06,z))/.12,1,(floorY(x,z-.06)-floorY(x,z+.06))/.12).normalize()
  matrix.position.set(x,h+.021,z)
  matrix.quaternion.setFromUnitVectors(front,normal)
  matrix.rotateZ(random()*2*PI)
  matrix.scale.set(scale,scale*(.57+.46*random()),1)
  matrix.updateMatrix()
  const i=stain++%capacity
  stains.setMatrixAt(i,matrix.matrix)
  stains.setColorAt(i,tint.setScalar(.115+random()*.12))
  stains.count=min(stain,capacity)
  stains.instanceMatrix.needsUpdate=stains.instanceColor.needsUpdate=true
 }
 function hit(p,dir,power=1){
  const a=clouds[cloud++%size]
  a.p.copy(p);a.age=0;a.scale=power;a.angle=random()*PI*2
  forward.copy(dir).normalize()
  across.crossVectors(up,forward)
  if(across.lengthSq()<.001)across.set(1,0,0)
  else across.normalize()
  a.v.copy(forward).multiplyScalar(-.85).addScaledVector(across,random()-.5)
  a.v.y+=.65
  // Blood fans back from the entry point, with a smaller through spray.
  for(let i=0;i<(small?12:21)*power;i++){
   const d=streaks[drop++%limit]
   d.p.copy(p);d.age=0;d.r=(.005+.012*random())*power
   d.v.copy(forward).multiplyScalar((i%4?-.6:1)*(1+random()*3))
   d.v.addScaledVector(across,5*(random()-.5)*power)
   d.v.y+=random()*3.5-1
   d.stamp=i===0?1.42*power:i%6===0?.42*power:0
   if(!i)d.v.multiplyScalar(.23)
  }
 }
 function update(dt){
  let n=0
  for(const a of clouds)if(a.age<.38){
   a.age+=dt
   const f=min(1,a.age/.38),w=(.38+1.02*(1-(1-f)**4))*a.scale
   a.p.addScaledVector(a.v,dt);a.v.y-=dt*6.5
   matrix.position.copy(a.p);matrix.lookAt(hero);matrix.rotateZ(a.angle)
   matrix.scale.set(w,w*.78,1);matrix.updateMatrix()
   spray.setMatrixAt(n,matrix.matrix)
   spray.setColorAt(n++,tint.setScalar((1-f)**1.25))
  }
  spray.count=n
  if(n)spray.instanceMatrix.needsUpdate=spray.instanceColor.needsUpdate=true
  n=0
  for(const d of streaks)if(d.age<1.75){
   d.age+=dt;d.v.y-=dt*11.4;d.p.addScaledVector(d.v,dt)
   if(d.p.y<=floorY(d.p.x,d.p.z)+.025){
    if(d.stamp)mark(d.p.x,d.p.z,d.stamp)
    d.age=1.75;continue
   }
   const speed=d.v.length(),r=d.r*max(.1,1-.69*d.age)
   matrix.position.copy(d.p)
   matrix.quaternion.setFromUnitVectors(up,normal.copy(d.v).normalize())
   matrix.scale.set(r,r*(1.6+min(5,speed)*.91),r)
   matrix.updateMatrix();drops.setMatrixAt(n,matrix.matrix)
   drops.setColorAt(n++,tint.setScalar(.29+.68*max(0,1-d.age)))
  }
  drops.count=n
  if(n)drops.instanceMatrix.needsUpdate=drops.instanceColor.needsUpdate=true
 }
 function reset(){
  for(const d of streaks)d.age=1.75
  for(const a of clouds)a.age=1
  spray.count=drops.count=stains.count=cloud=drop=stain=0
 }
 return {hit,update,reset,spray,drops,stains}
}
