import * as T from './three.js'
import {handheld} from './touch.js'
import {mergeGeometries} from './merge.js'
export const V=T.Vector3, PI=Math.PI,rand=(a,b)=>a+Math.random()*(b-a)
export function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
export function mesh(p,geo,mat,x=0,y=0,z=0){let m=new T.Mesh(geo,mat);p.add(m);m.position.set(x,y,z);return m}
export const std=(color,metalness=0,roughness=.8)=>new T.MeshStandardMaterial({color,roughness,metalness}),lit=color=>new T.MeshBasicMaterial({color})
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,10)
export function box(p,m,x,y,z,w,h,d){let o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o}
export function oval(p,m,x,y,z,w,h,d){let o=mesh(p,sphere,m,x,y,z);o.scale.set(w,h,d);return o}
export function cyl(p,m,x,y,z,top,base,h,n=12){return mesh(p,new T.CylinderGeometry(top,base,h,n),m,x,y,z)}
export function line(p,m,a,b,r,s=r,n=10){let v=new V(...a),u=new V(...b),c=v.clone().lerp(u,.5),o=cyl(p,m,...c.toArray(),s,r,v.distanceTo(u),n);o.quaternion.setFromUnitVectors(new V(0,1,0),u.sub(v).normalize());return o}
export function compact(g){
 const batch=new Map();g.updateWorldMatrix(true,true)
 let inv=g.matrixWorld.clone().invert()
 g.traverse(o=>{if(!o.isMesh)return;let geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(!geo.index){let ix=[];for(let i=0;i<geo.attributes.position.count;i++)ix.push(i);geo.setIndex(ix)}
 if(!batch.has(o.material))batch.set(o.material,[]);batch.get(o.material).push(geo)})
 g.clear();for(let [m,arr] of batch){let o=mesh(g,mergeGeometries(arr),m);o.castShadow=!m.isMeshBasicMaterial;o.receiveShadow=true}
}
const loader=new T.TextureLoader()
const textures=new Map()
function tex(file,col=true){
 if(textures.has(file))return textures.get(file)
 const path=handheld?'assets/mobile/'+file.split('.')[0]+'.webp':'assets/'+file
 const t=loader.load(path)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=handheld?1:4
 if(col)t.colorSpace=T.SRGBColorSpace
 textures.set(file,t)
 return t
}
function surface(file,color,size,roughness=.85){
 let mat=std(color,0,roughness);mat.map=tex(file+'.jpg');mat.normalMap=tex(file+'-n.jpg',false);mat.normalScale.set(.7,.7);mat.userData.tile=size;return mat
}
function gradient(){
 let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d'),r=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [i,a] of [[0,1],[.16,.7],[.45,.23],[1,0]])r.addColorStop(i,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=r;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const soft=gradient()
export function glow(g,x,y,z,color,w,h,opacity=.7){
 let o=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity}))
 g.add(o);o.position.set(x,y,z);o.scale.set(w,h,1);return o
}
const plane=new T.PlaneGeometry()
export function pool(g,x,z,w,d,color,opacity,y=.014){
 let o=mesh(g,plane,new T.MeshBasicMaterial({map:soft,color,transparent:true,depthWrite:false,blending:color?T.AdditiveBlending:T.NormalBlending,opacity}),x,y,z);o.scale.set(w,d,1);o.rotation.x=-PI/2;return o
}
function shaft(g,x,y,z,length,w,h,opacity,fall){
 const geo=new T.CylinderGeometry(.5,.5,1,18,1,true)
 let pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){let t=pos.getY(i)+.5;pos.setXYZ(i,t*length,pos.getX(i)*h*(1+t*.22)-fall*t,pos.getZ(i)*w*(1+t*.18))}
 geo.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:{power:{value:opacity}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying vec2 v; varying float edge; void main(){ v=uv; vec4 p=modelViewMatrix*vec4(position,1.);edge=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 v; varying float edge; uniform float power;void main(){float t=1.-v.y;float streak=.85+.1*sin(v.x*104.)+.05*cos(v.x*70.);gl_FragColor=vec4(1.,.62,.23,power*pow(t,.86)*streak*sqrt(edge));}'})
 return mesh(g,geo,mat,x,y,z)
}
export function sunlight(g,y,z,width){
 let splinters=group(g),splinterMat=std(0x54331c),edge=lit(0xffd06a)
 for(let i=0;i<22;i++){
 let s=i%2?1:-1,v=rand(-.43,.43),r=rand(.031,.126)
 let o=mesh(splinters,new T.DodecahedronGeometry(r),i%6===0?edge:splinterMat,-9.96,y+(i<11?s*.459:v),z+(i<11?v:s*.49))
 o.scale.set(1,rand(.55,1.4),rand(.55,1.55));o.rotation.x=rand(0,6)
 }
 compact(splinters)
 shaft(g,-9.95,y,z,20,width,1.05,.32,.88)
 if(!handheld)for(let i=-1;i<=1;i++)shaft(g,-9.93,y+i*.22,z+i*.18,19,width*.28,.13,.125,.88)
 glow(g,-9.74,y,z,0xffae40,4.5,4,.95)
 pool(g,-.8,z,26,width*2.3,0xffa435,.8)
 let m=new T.MeshBasicMaterial({color:0xffbd50,transparent:true,opacity:.26,blending:T.AdditiveBlending,depthWrite:false})
 let o=mesh(g,plane,m,0,.024,z);o.scale.set(20,width,1);o.rotation.x=-PI/2
}
// Panel geometry is already in world space after compact(). Draw one mesh
// per material and edit only the breached panel's triangle indices.
function batchPanels(scene,panels){
 const batches=new Map()
 for(const panel of panels){
  panel.ranges=[]
  for(const obj of panel.part.children){
   if(!batches.has(obj.material))batches.set(obj.material,[])
   batches.get(obj.material).push({panel,geometry:obj.geometry})
  }
  panel.part.removeFromParent()
  panel.part.clear()
 }
 for(const [material,items] of batches){
  const geometry=mergeGeometries(items.map(item=>item.geometry))
  const obj=mesh(scene,geometry,material)
  obj.castShadow=!material.isMeshBasicMaterial
  obj.receiveShadow=true
  const index=geometry.index
  let start=0
  for(const item of items){
   const end=start+item.geometry.index.count
   item.panel.ranges.push({index,start,original:index.array.slice(start,end)})
   start=end
  }
 }
}
export function setPanel(panel,visible){
 if(panel.part.visible===visible)return
 panel.part.visible=visible
 if(!panel.ranges)return
 for(const {index,start,original} of panel.ranges){
  if(visible)index.array.set(original,start)
  else index.array.fill(0,start,start+original.length)
  index.needsUpdate=true
 }
}
export function cathedral(scene){
 let stone=surface('medieval_blocks_03',0xb0a8a0,4),rock=surface('rough_block_wall',0x978e83,3),floor=surface('castle_wall_slates',0xa7a3a0,4,.48),wood=surface('wood_table_001',0x886b50,2),boards=surface('wood_table_001',0xe9b278,2),iron=std(0x292625,.62),brass=std(0xb4864a,.45,.34),cloth=std(0x671618),flame=lit(0xffedaa),wax=std(0xe1ceab),black=std(0x100e0c),hot=lit(0xffbe5b),white=lit(0xfff0bc)
 let env=group(scene),colliders=[],shutters=[],lights=[],fx=group(scene)
 function block(m,x,y,z,w,h,d,p=env){
 let o=mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z),a=o.geometry.attributes
 if(m.userData.tile){let du=Math.random(),dv=Math.random();for(let i=0;i<a.uv.count;i++){let nx=Math.abs(a.normal.getX(i)),ny=Math.abs(a.normal.getY(i));a.uv.setXY(i,du+a.uv.getX(i)*(nx?d:w)/m.userData.tile,dv+a.uv.getY(i)*(ny?d:h)/m.userData.tile)}}
 return o}
 function obstacle(x,z,w,d,h){colliders.push({x,z,w:w/2,d:d/2,h})}
 block(floor,0,-.13,0,21,.25,31)
 for(let s of [-1,1]){
 block(stone,0,7,15.35*s,21,14,.7)
 block(stone,s*10.4,8.65,0,.8,10.7,30)
 block(rock,s*10.4,.29,0,.8,.58,30)
 if(s===1)block(stone,10.4,2,0,.8,3,30)
 for(let z of [-12.5,-7.5,-2.5,2.5,7.5,12.5]){
 if(s>0)block(rock,s*9.95,5.3,z,.7,10.6,1.24)
 else{
 block(rock,-9.95,6.94,z,.7,7.32,1.24)
 block(rock,-9.95,.41,z,.7,.82,1.24)
 for(let k of [-1,1])block(rock,-10.12,2.05,z+k*.78,.62,2.48,.47)
 block(hot,-10.46,2.04,z,.06,2.49,1.22)
 for(let j=0;j<3;j++){
 let y=1.23+j*.82,part=group(scene)
 for(let r=0;r<3;r++){
 let split=rand(-.34,.34),yy=y+(r-1)*.272
 for(let k of [-1,1]){
 let w=.593-split*k
 let o=block(stone,-9.99+rand(-.055,.055),yy,z+(split+k*.599)*.5,.55,.264,w,part)
 o.rotation.x=rand(-.018,.018)
 }
 }
 let crackZ=z+rand(-.21,.21)
 for(let k=0;k<5;k++){let yy=y-.38+k*.151,next=crackZ+rand(-.165,.165);line(part,hot,[-9.64,yy,crackZ],[-9.64,yy+.151,next],.008,.013,5);crackZ=next}
 compact(part);shutters.push({part,y,z,stone:true})
 }
 }

 
 let x=s*4;obstacle(x,z,1.35,1.35,9)
 pool(fx,x,z,4.6,4.6,0,.95)
 for(let [y,a,b,h] of [[.14,.85,.88,.28],[.37,.66,.8,.2],[.53,.61,.66,.13],[3.4,.49,.55,5.8],[6.3,.65,.54,.32],[6.55,.79,.67,.21],[6.73,.8,.8,.15],[10,.44,.5,6.4]]){
 let o=cyl(env,rock,x,y,z,a,b,h,12),uv=o.geometry.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*a*2.5,uv.getY(j)*h/2.5)
 }
 for(let a=0;a<8;a++){let t=a*PI/4;cyl(env,stone,x+.5*Math.cos(t),3.41,z+.5*Math.sin(t),.1,.14,5.76,8)}
 for(let y of [.65,3.85,6.1,6.85])cyl(env,rock,x,y,z,.68,.68,.105)
 if(z<12.5)arch(x,6.7,z,x,6.7,z+5,3.05,.24)
 arch(x,6.7,z,s*10,6.7,z,3.6,.22)
 if(s===1)arch(-4,6.7,z,4,6.7,z,5.45,.29)
 if(z===-12.5||z===-2.5||z===7.5){
 block(cloth,x,4.75,z+.67,1.12,3.95,.06)
 for(let k of [-1,1])block(brass,x+k*.48,4.75,z+.71,.025,3.9,.025)
 block(brass,x,4.8,z+.72,.078,1.38,.025);block(brass,x,5.12,z+.73,.62,.07,.025)
 for(let k=-4;k<=4;k++)block(cloth,x+k*.12,2.73,z+.67,.12,rand(.12,.55),.05)
 }
 candles(x-s*.84,z+.43,0,4)
 }
 for(let z of [-10,-5,0,5,10]){
 if(s<0){
 block(hot,-10.65,1.95,z,.03,2.8,3.1)
 for(let ix=-1;ix<=1;ix++)for(let iy=0;iy<3;iy++){
 let y=1.04+iy*.91,zz=z+ix*.99,part=group(scene)
 for(let k=-1;k<=1;k++){let o=block(boards,-10,y+k*.301,zz,.17,.294,.99,part);o.rotation.x=rand(-.023,.023)}
 block(wood,-9.9,y,zz,.055,.13,1.08,part).rotation.x=ix===-1?.62:-.62
 for(let side of [-1,1])for(let v of [-1,1])box(part,iron,-9.9,y+v*.31,zz+side*.4,.05,.052,.052)
 compact(part);shutters.push({part,y,z:zz})
 }
 for(let u of [-1,1])block(rock,-9.87,1.93,z+u*1.59,.42,2.96,.25)
 block(rock,-9.87,.54,z,.48,.14,3.48);block(rock,-9.87,3.4,z,.48,.18,3.48)
 glow(fx,-9.62,1.8,z,0xff7e21,4,3,.26);pool(fx,-8.75,z,5,4,0xff962c,.43)
 }else{
 block(wood,9.94,1.7,z,.2,3.4,2.6)
 for(let k=-4;k<=4;k++)block(iron,9.8,1.7,z+k*.3,.08,3.4,.042)
 for(let y of [.5,2.4,3.2])block(iron,9.79,y,z,.1,.12,2.7)
 }
 for(let k of [-1,1]){
 let x=s*9.94,zz=z+k*.62
 block(s<0?hot:brass,x,6.12,zz,.09,4.1,1.02)
 for(let j=-1;j<=1;j++)block(iron,s*9.84,6.1,zz+j*.36,.12,4.2,.036)
 for(let j=0;j<6;j++)block(iron,s*9.83,4.1+j*.8,zz,.12,.055,1.06)
 for(let j of [-1,1])line(env,rock,[s*9.82,8.1,zz+j*.5],[s*9.82,8.88,zz],.13)
 }
 if(s<0){
 shaft(fx,-9.9,6.15,z,18,2.3,3.6,.13,3.35);glow(fx,-9.62,6,z,0xffb14f,5,7,.66)
 pool(fx,3,z,14,3.2,0xf7943f,.34)
 }
 }
 for(let z of [-7.5,-2.5,2.5,7.5]){
 let x=s*2.18;obstacle(x,z,2.28,.79,1)
 block(wood,x,.48,z,2.24,.14,.75);block(wood,x,.74,z+.34,2.24,.54,.12).rotation.x=.12
 block(wood,x,1.02,z+.38,2.34,.08,.17)
 for(let k of [-1,1]){block(wood,x+k*1.05,.4,z,.14,.8,.83);block(wood,x+k*1.05,.85,z,.18,.1,.88)}
 pool(fx,x,z,4.2,2.6,0,.95)
 }
 for(let z=-14;z<=14;z+=2)block(rock,s*1.05,.001,z,.14,.01,1.96)
 for(let z of [-14.4,14.4]){block(rock,6*s,5,z,.98,10,.95);arch(0,4,z,s*6,4,z,4.5,.28)}
 }
 function arch(x,y,z,X,Y,Z,h,r){
 for(let k of [-1,1]){let pts=[];for(let i=0;i<=14;i++){let a=i/14,t=.5+k*.5*(1-a*a);pts.push(new V(x+(X-x)*t,y+h*a*(1.55-.55*a),z+(Z-z)*t))}
 mesh(env,new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,r,8,false),rock)}
 }
 function candles(x,z,y,n){
 let high=0;for(let i=0;i<n;i++){let h=rand(.13,.47),a=x+rand(-.3,.3),b=z+rand(-.24,.24);high=Math.max(h,high);cyl(env,wax,a,y+h/2,b,.045,.05,h,8);oval(env,flame,a,y+h+.06,b,.029,.079,.029)}
 glow(fx,x,y+high,z,0xff8f23,1.55,1.4,.85);pool(fx,x,z,3,3,0xff8422,.64,y+.017)
 }
 for(let s of [-1,1])block(stone,-10.35,1.93,14.24*s,.7,2.76,1.54)
 // The shattered roof lets the sun reach the nave.
 for(let s of [-1,1])for(let i=0;i<20;i++){
 let w=rand(3.4,9.2),z=-14.25+1.5*i
 block(rock,s*(10-w/2),12.82,z,w,.42,1.49).rotation.z=-s*.094
 if(i%3===0)block(wood,s*5,12.38,z,10,.23,.28).rotation.z=-s*.1
 }
 let sky=lit(0xffb765);block(sky,0,14.12,0,24,.2,33)
 for(let z of [-10,0,10]){
 let y=6.45;line(env,iron,[0,y,z],[0,13.5,z],.035)
 mesh(env,new T.TorusGeometry(1.35,.069,7,36),iron,0,y,z).rotation.x=PI/2
 for(let i=0;i<12;i++){let a=PI*i/6,x=1.35*Math.cos(a),b=z+1.35*Math.sin(a);cyl(env,brass,x,y+.14,b,.06,.075,.32);oval(env,flame,x,y+.36,b,.044,.11,.044)
 if(i%3===0)line(env,iron,[x,y,b],[0,y+2,z],.023)}
 glow(fx,0,y+.3,z,0xffb269,6,2,.4)
 }
 let rose=new T.MeshBasicMaterial({map:tex('rose.png')})
 mesh(env,new T.CircleGeometry(3.68,80),rose,0,8.6,-14.85)
 for(let [r,m] of [[3.75,brass],[3.97,rock],[4.17,stone]])mesh(env,new T.TorusGeometry(r,.12,10,72),m,0,8.6,-14.78)
 glow(fx,0,8.55,-14.45,0xff9c3c,13,13,.3)
 for(let s of [-1,1]){block(wood,s*1.65,2.75,14.92,3.25,5.5,.22);for(let y of [.7,2.5,4.8])block(iron,s*1.6,y,14.73,3.2,.15,.13)
 for(let z of [-12,-6,1,9])candles(s*9.1,z,0,8)}
 obstacle(0,-12.3,6,2,1.45)
 block(rock,0,.22,-12.3,6,.44,2);block(stone,0,.88,-12.3,4.8,.92,1.44);block(rock,0,1.39,-12.3,5.3,.18,1.8)
 block(cloth,0,.99,-11.54,1.4,1.08,.09);block(cloth,0,1.5,-12.25,1.4,.06,1.75)
 block(brass,0,2.98,-12.7,.16,3.04,.16);block(brass,0,3.55,-12.7,1.64,.16,.16)
 for(let s of [-1,1]){candles(s*1.78,-12,1.49,10);candles(s*2.9,-10.85,0,9)}
 for(let i=0;i<370;i++){
 let x=rand(-9.6,9.6),z=rand(-14.6,14.6),r=rand(.025,.19)*(Math.abs(x)>5?1.4:.7)
 let o=mesh(env,new T.DodecahedronGeometry(r,0),rock,x,.035,z);o.rotation.set(rand(0,3),rand(0,3),rand(0,3));o.scale.y=.64
 }
 for(let i=0;i<40;i++){let x=rand(-9,9),z=rand(-14,14);pool(fx,x,z,rand(.6,3),rand(.5,4),0,.33)}
 compact(env)
 if(handheld)batchPanels(scene,shutters)
 const ambient=new T.HemisphereLight(0xffe5ca,0x786b7b,1.15);scene.add(ambient)
 const sun=new T.DirectionalLight(0xffc180,2.35);sun.position.set(-8,10,3);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.1,far:45});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(handheld?1024:2048);sun.shadow.normalBias=.024;sun.shadow.bias=-.0004;scene.add(sun)
 for(let [x,y,z,p] of [[0,3,-11,72],[-7,3,6,42],[6,3,1,36],[0,4,11,48],[-7,3,-5,43]]){
 let l=new T.PointLight(0xff942f,p,10,2);l.position.set(x,y,z);scene.add(l);lights.push([l,p])
 }
 let dustGeo=new T.BufferGeometry(),dust=[]
 for(let i=0;i<(handheld?600:1900);i++)dust.push(rand(-10,10),rand(.01,10),rand(-15,15))
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(dust,3))
 let motes=new T.Points(dustGeo,new T.PointsMaterial({map:soft,color:0xffce88,size:.052,transparent:true,opacity:.63,blending:T.AdditiveBlending,depthWrite:false}));scene.add(motes)
 return {colliders,shutters,animate(t){motes.position.y=.17*Math.sin(t*.55);motes.position.x=.22*Math.sin(t*.4);for(let [l,p] of lights)l.intensity=p*(.98+.04*Math.sin(t*9+p)+.03*Math.sin(t*18+p))}}
}
