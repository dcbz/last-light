import * as T from './three.js'
import {V,PI,group,mesh,box,oval,cyl,line,std,lit,compact,pool,glow,tex,prop,hardware,surface as tiled} from './scene.js'
import {archivolt,pier} from './masonry.js'
import {weapon} from './models.js'
import {stations,piers,shelves,posts} from './refuge-plan.js'
import {chart,print,carpet,glass} from './refuge-art.js'
import {handheld} from './touch.js'

// Keep all wick tips in a single batch outside the static furniture.
// The lower flame stays on the wick while the hot plume bends in the draft.
function candleFire(scene,wicks){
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
 scene.add(batch)
 return time
}

export function chapterHouse(){
 const scene=new T.Scene(),shell=group(scene)
 scene.background=new T.Color(0x101924);scene.fog=new T.FogExp2(0x293344,.032)
 function surface(file,color,ext='.jpg',rough=.78){
  const m=std(color,0,rough)
  m.map=tex(file+ext);m.normalMap=tex(file+'-n'+ext,false);return m
 }
 const oak=tiled('wood_table_001',0xb68662,1.4,.72),walnut=tiled('wood_table_001',0x845740,1.2,.68)
 const stone=surface('medieval_blocks_03',0x91887d),rock=surface('rough_block_wall',0x807774)
 const paving=surface('flagstone',0x847971,'.webp',.53)
 paving.roughnessMap=tex('flagstone-r.webp',false)
 const iron=hardware(0x555158),brass=hardware(0xd69a4f),gilt=hardware(0xffcf7b)
 const linen=std(0xe1bd87),wine=std(0x6c2417),green=hardware(0x496459)
 linen.normalMap=tex('weave-n.webp',false);linen.normalScale.setScalar(.38)
 wine.normalMap=tex('leather-n.webp',false)
 const covers=prop('binding',0xffffff,.68,true),leaves=prop('leaves',0xffffff,.57)
 const folio=prop('folio',0xc6bdae,.55,true)
 const wax=prop('wax',0xffefc8,.52),bulb=lit(0xffda95)
 bulb.color.setRGB(3.4,2.3,.95)
 let lectern
 const wicks=[],candleLights=[],rack=[]
 function block(m,x,y,z,w,h,d,parent=shell,size=2.5){
  const geo=new T.BoxGeometry(w,h,d),{position:p,normal:n,uv}=geo.attributes
  for(let i=0;i<uv.count;i++){
   const u=n.getX(i)?p.getZ(i):p.getX(i),v=n.getY(i)?p.getZ(i):p.getY(i)
   uv.setXY(i,(u+x+z)/size,(v+y)/size)
  }
  return mesh(parent,geo,m,x,y,z)
 }
 function point(x,y,z,col,power,r){
  const light=new T.PointLight(col,power,r,2);light.position.set(x,y,z);scene.add(light);return light
 }
 function candles(parent,x,y,z,n=3){
  const g=group(parent,x,y,z)
  for(let j=0;j<n;j++){
   const X=.18*Math.sin(j*2.4),Z=.125*Math.cos(j*2.4),h=.16+.13*Math.cos(j*7.8)**2+.08*(j%2)
   cyl(g,brass,X,.019,Z,.067,.079,.038,12)
   // Recess the wick into a melted lip. Keep the drips below the rim.
   const rim=[[.051,0],[.046,h-.008],[.042,h],[.038,h],[.028,h-.012],[0,h-.014]]
   const waxBody=new T.LatheGeometry(rim.map(([r,y])=>new T.Vector2(r,y)),20)
   mesh(g,waxBody,wax,X,.036,Z)
   cyl(g,iron,X,h+.037,Z,.002,.003,.031,6)
   for(let i=0;i<3;i++){
    const d=.05+.032*Math.cos(i+j)
    oval(g,wax,X+.044*Math.sin(i*2.1),h+.033-d,Z+.044*Math.cos(i*2.1),.008,d,.008)
   }
   wicks.push(g.localToWorld(new V(X,h+.039,Z)))
  }
 }
 function cross(parent,x,y,z,h,m=gilt){
  box(parent,m,x,y,z,h*.096,h,.029);box(parent,m,x,y+h*.19,z,h*.62,h*.096,.031)
  box(parent,m,x,y+h*.19,z+.01,h*.16,h*.16,.04).rotation.z=PI/4
 }
 function book(parent,x,y,z,seed,flat=false){
  const g=group(parent,x,y,z)
  if(flat)g.rotation.z=PI/2
  const h=.28+.11*Math.sin(seed*5)**2,d=.244
  // Rotate page edges across the thickness of an upright volume.
  const pages=new T.BoxGeometry(.072,h-.02,d-.02)
  const {uv,position}=pages.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),.5+position.getX(i)/.072)
  mesh(g,pages,leaves)
  // Both covers and all eight spines share one material after batching.
  for(const s of [-1,1]){
   const board=new T.BoxGeometry(.012,h,d),a=board.attributes.uv
   for(let i=0;i<a.count;i++)a.setXY(i,(seed%2+.014+.972*a.getX(i))*.5,.007+.486*a.getY(i))
   mesh(g,board,covers,s*.041,0,0)
   box(g,brass,0,s*h*.31,d*.5+.007,.095,.005,.017)
  }
  const spine=new T.PlaneGeometry(.094,h,6,1),a=spine.attributes
  for(let i=0;i<a.uv.count;i++){
   const u=a.uv.getX(i),v=a.uv.getY(i)
   a.position.setZ(i,.014*(1-(2*u-1)**2))
   a.uv.setXY(i,(seed%8+.036+.928*u)/8,.507+.486*v)
  }
  spine.computeVertexNormals()
  mesh(g,spine,covers,0,0,d*.5)
 }
 function chest(parent,x,y,z,k=1){
  const g=group(parent,x,y,z);g.scale.setScalar(k)
  box(g,green,0,.235,0,.89,.47,.54);box(g,iron,0,.39,0,.91,.024,.55)
  for(const s of [-1,1]){
   box(g,iron,s*.31,.24,0,.067,.49,.55)
   box(g,brass,s*.31,.33,.284,.09,.131,.042)
   for(let i=0;i<4;i++)box(g,green,.19*s,.1+.058*i,.275,.088,.035,.011)
  }
  cross(g,0,.257,.277,.2,linen)
 }
 // The wall bays and collision pilasters are laid out from the same plan.
 block(paving,0,-.135,0,12.4,.27,14)
 block(rock,0,6.4,0,12.5,.4,14)
 for(const s of [-1,1]){
  block(rock,s*6.2,3,0,.4,6.5,14)
  block(stone,0,3,s*7,12.4,6.5,.4)
  for(const y of [.2,3.16,5.19]){
   block(stone,0,y,6.73*s,12,.16,.21)
   block(stone,5.94*s,y,0,.18,.16,13.6)
  }
  for(const z of [-2.28,2.28])archivolt(shell,stone,s*5.61,3.16,z-2.27,s*5.61,z+2.27,1.86,.18)
 }
 for(const c of piers)pier(shell,block,stone,rock,{...c,h:3.08},3.04)
 for(const z of [-4.56,0,4.56]){
  archivolt(shell,stone,-5.64,3.14,z,5.64,z,2.94,.19)
  for(let s of [-1,1]){
   archivolt(shell,rock,-5.66,3.18,z+s*2.05,5.66,z-s*2.05,2.81,.118)
  }
 }
 const runner=std(0xb09782);runner.map=print(512,1024,carpet);runner.normalMap=tex('weave-n.webp',false)
 for(const z of [-3.24,3.24])box(shell,runner,0,.011,z,2.62,.022,6.44)
 const pane=new T.MeshBasicMaterial({map:print(256,768,glass),color:0xadd8ff})
 pane.color.multiplyScalar(2.5)
 function windowBay(x,z,angle){
  const g=group(shell,x,0,z);g.rotation.y=angle
  const shape=new T.Shape()
  shape.moveTo(-.81,.88);shape.lineTo(.81,.88);shape.lineTo(.81,3.58)
  shape.quadraticCurveTo(.81,4.03,0,4.82);shape.quadraticCurveTo(-.81,4.03,-.81,3.58)
  const geo=new T.ShapeGeometry(shape),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/1.62,(uv.getY(i)-.88)/3.94)
  mesh(g,geo,pane);archivolt(g,stone,-.92,3.56,.03,.92,.03,1.39,.114)
  for(const s of [-1,1]){
   block(stone,s*.93,2.2,.02,.23,2.75,.36,g)
   box(g,iron,s*.29,2.39,.029,.042,3.05,.053)
  }
  for(const y of [1,2,3,3.58])box(g,iron,0,y,.02,1.7,.035,.046)
  block(stone,0,.837,.12,2.29,.16,.54,g)
  mesh(g,new T.TorusGeometry(.344,.046,6,24),iron,0,3.99,.05)
  cross(g,0,3.93,.067,.64,iron)
 }
 for(const s of [-1,1]){
  windowBay(s*3.87,-6.59,0);windowBay(s*5.78,-5.71,-s*PI/2);windowBay(s*5.78,5.71,-s*PI/2)
  point(s*3.92,2.72,-5.71,0x729eff,10,6)
  candles(shell,s*3.92,.93,-6.33,3)
 }
 windowBay(0,6.57,PI)
 const curtain=std(0x79181b);curtain.normalMap=tex('weave-n.webp',false);curtain.side=T.DoubleSide
 for(const s of [-1,1])for(const face of [-1,1]){
  const g=group(shell,s*2.1,0,6.42*face);g.rotation.y=face===1?PI:0
  line(g,brass,[-.68,4.71,0],[.68,4.71,0],.035)
  const cloth=new T.PlaneGeometry(1.04,3.62,26,13),p=cloth.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   p.setZ(i,.047*Math.sin(x*25+y*.3))
   p.setY(i,y+.64*Math.abs(x)*Math.max(0,-y/1.81)**5)
  }
  cloth.computeVertexNormals();mesh(g,cloth,curtain,0,2.88,0)
  cross(g,0,3.19,.057,1.35)
  mesh(g,new T.TorusGeometry(.377,.018,5,32),brass,0,3.445,.066)
  for(const u of [-.46,.46])box(g,brass,u,3,.047,.014,3.26,.01)
 }
 // Banded double doors and the brass seal of the order.
 const gate=group(shell,0,0,-6.51)
 for(let i=-6;i<6;i++)block(walnut,(i+.5)*.217,1.63,0,.209,3.25,.19,gate,1.24)
 for(const s of [-1,1]){
  block(rock,1.43*s,1.67,0,.25,3.36,.45,gate)
  for(const y of [.38,1.63,2.92]){
   box(gate,iron,s*.74,y,.116,1.13,.12,.056)
   for(let i=0;i<6;i++)oval(gate,brass,s*(.24+i*.18),y,.153,.025,.025,.02)
  }
  box(gate,brass,s*.055,1.57,.133,.028,3.16,.06)
  mesh(gate,new T.TorusGeometry(.107,.021,7,20),brass,s*.23,1.18,.17)
 }
 block(oak,0,3.26,0,2.74,.22,.33,gate)
 archivolt(gate,stone,-1.42,3.24,0,1.42,0,1.43,.156)
 cross(gate,0,2.02,.18,1.14)
 mesh(gate,new T.TorusGeometry(.42,.037,6,32),brass,0,2.22,.174)
 mesh(gate,new T.TorusGeometry(.461,.045,7,36),iron,0,3.89,.08)
 cross(gate,0,3.82,.133,.74)
 point(0,2.79,-5.4,0xffa053,5.7,4.9)
 const atlas=chart(),paper=std(0xffffff);paper.map=atlas.texture
 function desk(parent,w,d){
  block(oak,0,.894,0,w,.142,d,parent,1.54)
  block(walnut,0,.716,0,w-.14,.24,d-.15,parent)
  for(const s of [-1,1]){
   box(parent,brass,0,.844,s*(d*.5+.004),w,.025,.012)
   block(oak,0,.21,s*(d*.5-.18),w-.24,.096,.092,parent)
   for(const t of [-1,1]){
    const x=(w/2-.185)*s,z=(d/2-.182)*t
    block(walnut,x,.387,z,.175,.748,.175,parent)
    for(const y of [.085,.61])box(parent,brass,x,y,z,.19,.069,.19)
   }
  }
 }
 const deskTop=group(shell)
 desk(deskTop,3.24,1.86)
 const sheet=mesh(deskTop,new T.PlaneGeometry(2.14,1.605),paper,0,.974,0)
 sheet.rotation.x=-PI/2
 for(const s of [-1,1]){
  const scroll=cyl(deskTop,linen,s*1.054,1.012,0,.038,.038,1.61,16);scroll.rotation.x=PI/2
  for(const t of [-1,1])oval(deskTop,brass,s*1.054,1.012,t*.82,.045,.045,.045)
  candles(deskTop,s*1.3,.965,-.58,3)
 }
 for(let i=0;i<3;i++)book(deskTop,-1.336,1.02+i*.1,.21,i+1,true)
 for(let i=0;i<5;i++){
  const x=1.21+.055*i
  cyl(deskTop,brass,x,1.044,.31,.019,.021,.15)
  cyl(deskTop,iron,x,1.139,.31,.002,.017,.043)
 }
 cyl(deskTop,brass,1.33,.992,.613,.112,.121,.052,24)
 cyl(deskTop,linen,1.33,1.022,.613,.098,.098,.01,24)
 box(deskTop,iron,1.33,1.032,.613,.013,.012,.18).rotation.y=.44
 // Practical lamp, with one cached soft shadow map for the table.
 const lamp=group(shell,0,2.74,0)
 cyl(lamp,iron,0,1.72,0,.016,.016,3.42)
 cyl(lamp,brass,0,.244,0,.077,.077,.18)
 cyl(lamp,green,0,.11,0,.137,.4,.222,32)
 cyl(lamp,brass,0,.008,0,.404,.404,.036,32)
 cyl(lamp,bulb,0,-.017,0,.366,.358,.027,32)
 oval(lamp,bulb,0,-.045,0,.092,.125,.092)
 glow(scene,0,2.648,0,0xffbc66,1.8,1.4,.45)
 const spot=new T.SpotLight(0xffcd86,10,8,1.16,.72,1.6)
 spot.position.set(0,2.57,0);spot.castShadow=true
 spot.shadow.mapSize.setScalar(handheld?512:1024);spot.shadow.bias=-.0006;spot.shadow.normalBias=.014
 spot.shadow.autoUpdate=false;spot.shadow.needsUpdate=true;scene.add(spot,spot.target)
 pool(scene,0,0,5,3.8,0,.86,.033)
 for(const b of shelves){
  const g=group(shell,b.x,0,b.z);g.rotation.y=b.x>5?-PI/2:PI
  block(walnut,0,1.43,-.23,3.19,2.86,.16,g)
  for(let i=-1;i<=1;i++)block(walnut,i*1.56,1.43,0,.105,2.86,.61,g)
  for(let i=0;i<6;i++){
   const y=.23+.51*i
   block(oak,0,y,0,3.24,.071,.65,g)
   if(i===5)break
   for(const s of [-1,1]){
    if((i+s+3)%4===0){chest(g,s*.81,y+.04,.04,.82);continue}
    for(let j=0;j<12;j++){
     const seed=i*37+j*9+s+5,h=.28+.11*Math.sin(seed*5)**2
     book(g,s*(.15+j*.106),y+.04+h/2,.07+.04*Math.cos(seed),seed)
    }
   }
  }
 }
 for(const b of stations.slice(1,4)){
  const g=group(shell,b.x,0,b.z);g.rotation.y=b.x<0?PI/2:-PI/2
  desk(g,3.4,1.31)
  candles(g,1.32,.97,.26,4)
  const power=b.id==='training'?6.8:5.4
  const light=point(Math.sign(b.x)*4.48,2.15,b.z,b.id==='storage'?0xffbf78:0xff883c,power,4.8)
  const bank={light,power}
  candleLights.push(bank)
  if(b.id==='storage'){
   for(let j=0;j<12;j++)block(walnut,0,1.093+j*.149,-.46,3.21,.14,.1,g)
   for(const s of [-1,1])box(g,iron,s*1.58,1.94,-.399,.08,1.84,.07)
   const display=group(scene,b.x,0,b.z);display.rotation.y=g.rotation.y
   for(let i=0;i<5;i++){
    const mount=group(display,-.97,1.58+.336*i,-.18)
    mount.rotation.y=-PI/2
    if(i===1){mount.position.set(.86,1.41,-.18);mount.rotation.set(PI/2,0,0)}
    if(i>=3)mount.position.set(.44,2.15+.41*(i-3),-.18)
    const gun=weapon(mount,i===1,i===2,true,i)
    gun.scale.setScalar(1.08);rack.push(gun)
    if(i>=3)continue
    for(const x of [-.88,-.085])box(g,brass,i===1?.86+x*.26:x,i===1?1.65:1.52+.336*i,-.26,.055,.062,.41)
   }
   chest(g,-1.12,.97,.18,.84)
   for(let j=0;j<17;j++){
    const x=.25+.05*(j%6),z=.22+.055*Math.floor(j/6)
    cyl(g,brass,x,1.029,z,.018,.019,.121,8);cyl(g,iron,x,1.11,z,.002,.015,.041,8)
   }
  }else if(b.id==='shop'){
   chest(g,-.75,.97,.09,1.27);chest(g,.57,.97,-.12,.84)
   for(let j=0;j<2;j++){
    block(oak,0,1.79+j*.63,-.31,3.28,.077,.45,g)
    for(let i=0;i<10;i++){
     const x=-1.35+i*.3,y=1.83+j*.63
     box(g,i%3?green:walnut,x,y+.17,-.29,.258,.33,.34)
     box(g,linen,x,y+.21,-.117,.185,.075,.012)
     box(g,iron,x-.026,y+.212,-.109,.097,.012,.009)
    }
   }
   for(const s of [-1,1])block(walnut,s*1.56,1.97,-.39,.084,1.99,.31,g)
  }else{
   lectern=bank
   cross(g,0,2.11,-.48,1.49)
   mesh(g,new T.TorusGeometry(.55,.036,6,48),brass,0,2.39,-.46)
   for(const s of [-1,1]){
    const page=group(g,s*.281,1.211,.141)
    page.rotation.set(.44,0,s*.17)
    box(page,wine,0,-.061,0,.564,.027,.735)
    box(page,leaves,0,0,0,.534,.107,.696)
    // Give the parchment a gutter and curl the two outer tips upward.
    const sheet=new T.PlaneGeometry(.549,.705,22,10),{position:p,uv}=sheet.attributes
    for(let i=0;i<p.count;i++){
     const u=uv.getX(i),v=uv.getY(i),t=s<0?1-u:u
     p.setZ(i,.026*Math.sin(PI*t)+.014*t**7*(2*v-1)**4)
     uv.setX(i,(s<0?0:.5)+.004+.492*u)
    }
    sheet.computeVertexNormals()
    mesh(page,sheet,folio,0,.055,0).rotation.x=-PI/2
   }
   box(g,wine,0,1.091,.141,.071,.08,.396).rotation.x=.44
   candles(g,-1.21,.97,.28,5)
   for(let j=0;j<3;j++)book(g,-.87,1.019+j*.1,-.24,2+j,true)
  }
  pool(scene,b.x,b.z,2.23,4.4,0,.77,.027)
 }
 compact(shell)
 const fire=candleFire(scene,wicks)
 for(const m of shell.children)m.receiveShadow=true
 scene.add(new T.HemisphereLight(0xc6d9ff,0x94838a,1.13))
 const fill=new T.DirectionalLight(0xa0c4ff,1.04);fill.position.set(4,6,-5);scene.add(fill)
 // Raking light on the east shelves reveals the raised spine bands.
 const edge=point(4.24,2.43,2.03,0xffd4a0,4.3,3.6)
 point(0,3.6,4.7,0x99bce0,12,7)
 point(0,3.4,-1.8,0xffaa62,4.1,6)
 const flecks=new T.BufferGeometry(),count=handheld?120:380
 const motes=new Float32Array(count*3)
 for(let j=0;j<count;j++){
  motes[j*3]=Math.sin(j*19.1)*4.7;motes[j*3+1]=(j*.617)%4.8;motes[j*3+2]=Math.cos(j*.73)*5.2
 }
 flecks.setAttribute('position',new T.BufferAttribute(motes,3))
 const dust=new T.Points(flecks,new T.PointsMaterial({size:.013,color:0xffca8a,opacity:.43,transparent:true,depthWrite:false}))
 scene.add(dust)
 let talking=false
 function animate(t){
  fire.value=t
  // A bank of candles throws a steadier light than any individual tip.
  // Reuse the existing keys and damp the pulse for portrait close-ups.
  for(let i=0;i<candleLights.length;i++){
   const {light,power}=candleLights[i],phase=i*2.4
   const pulse=.055*Math.sin(5.2*t+light.position.x+Math.sin(t*2.8))+.03*Math.sin(10.8*t+phase)+.016*Math.sin(21.3*t-phase)
   light.intensity=power*(1+pulse*(talking?.42:1))
  }
  dust.position.set(.22*Math.sin(t*.17),.22*Math.sin(t*.24),.38*Math.cos(t*.146))
 }
 // Reuse the shelf light for a cool rim, with the hemisphere as
 // fill. Keep the same light count so conversations use warm shaders.
 function portrait(id){
  talking=!!id
  lectern.power=lectern.light.intensity=id==='training'?3.65:6.8
  if(id==='training'){
   edge.position.set(4.83,2.12,-3.38);edge.color.setHex(0xbfd7ff)
   edge.intensity=2.6
  }else{
   edge.position.set(4.24,2.43,2.03);edge.color.setHex(0xffd4a0)
   edge.intensity=4.3
   if(id){
    // Backlight opposite the key, just above the active keeper.
    const {x,z,yaw}=posts[id]
    edge.position.set(x-.82*Math.sin(yaw-1),2.13,z-.82*Math.cos(yaw-1))
    edge.color.setHex(0xaacfff);edge.intensity=id==='shop'?1.55:2.25
   }
  }
 }
 return {scene,rack,animate,portrait,update:atlas.update,refresh(){spot.shadow.needsUpdate=true}}
}
