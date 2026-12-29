// Low relief underfoot. These meshes never join the collision lists or
// the shadow pass. Geometry is baked in world space once per map.
import * as T from './three.js'
import {currentMap,floors,floorY,inside,sector} from './layout.js'
import {handheld} from './touch.js'
const {sin,cos,abs,min,max,PI}=Math
const tau=2*PI
function stream(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// A soft, broken edge for soil, lamp soot and contact dirt. Use a local
// noise field so the density setting never changes the game's RNG.
let dirt
function weathering(){
 if(dirt)return dirt
 const rand=stream(147),n=128,pixels=new Uint8Array(n*n*4)
 const noise=Float32Array.from({length:n*n},rand)
 const at=(x,y)=>noise[(x&127)+(y&127)*n]
 const sample=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v
 }
 for(let i=0;i<n*n;i++){
  const x=i%n,y=i>>7,r=Math.hypot(x-64,y-64)/64
  const q=.49*sample(x/17,y/17)+.29*sample(x/6,y/6)+.13*sample(x/2,y/2)+.09*rand()
  pixels[i*4+1]=255*min(1,max(0,(q+.2-r*.78)*2.7))*max(0,1-r**3)*(.56+.44*rand())
 }
 dirt=new T.DataTexture(pixels,n,n)
 dirt.generateMipmaps=true;dirt.minFilter=T.LinearMipmapLinearFilter;dirt.magFilter=T.LinearFilter
 dirt.needsUpdate=true;dirt.userData.shared=true
 return dirt
}

export function ground(scene,colliders,{tex,hardware}){
 const name=currentMap(),yard=name==='graveyard',wet=name==='abbessberg',den=name==='choir',vesper=name==='vesper'
 let rand=stream(8531)
 const range=(a,b)=>a+rand()*(b-a)
 const ink=new T.Color()
 const root=new T.Group()
 root.name='Ground detail'
 scene.add(root)
 // Build directly into arrays instead of allocating a mesh for each flake.
 const stone=new T.MeshStandardMaterial({map:tex('flagstone.webp'),normalMap:tex('flagstone-n.webp',false),roughnessMap:tex('flagstone-r.webp',false)})
 const metal=hardware(0xffffff)
 const debris=new T.MeshStandardMaterial({roughness:.86})
 const stains=new T.MeshBasicMaterial({alphaMap:weathering(),transparent:true,depthWrite:false,opacity:.64})
 stains.forceSinglePass=true
 const batches=new Map()
 function batch(mat,x,z){
  // Keep fine rubble local. The architectural inlays span the whole level.
  const key=mat===debris?Math.floor((x+10)/22)+','+Math.floor((z+15)/22):mat
  if(!batches.has(key)){
   mat.vertexColors=true;mat.side=T.DoubleSide
   batches.set(key,{mat,positions:[],colors:[],uv:[],indices:[]})
  }
  return batches.get(key)
 }
 function vertex(b,p,c,light=1,u=p[0]*.52,v=p[2]*.52){
  b.positions.push(...p)
  ink.setHex(c)
  b.colors.push(ink.r*light,ink.g*light,ink.b*light)
  b.uv.push(u,v)
  return b.positions.length/3-1
 }
 function quad(b,a,p,q,r,c){
  const i=vertex(b,a,c)
  vertex(b,p,c);vertex(b,q,c);vertex(b,r,c)
  b.indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 const local=(x,y,z,a)=>(u,v,h=0)=>[x+cos(a)*u-sin(a)*v,y+h,z+sin(a)*u+cos(a)*v]
 function patch(x,y,z,w,d,a,c=0x17100c){
  const b=batch(stains,x,z),p=local(x,y+.003,z,a)
  const i=vertex(b,p(-w,-d),c,1,0,0)
  vertex(b,p(-w,d),c,1,0,1);vertex(b,p(w,d),c,1,1,1);vertex(b,p(w,-d),c,1,1,0)
  b.indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 function strip(b,p,x1,z1,x2,z2,r,c,h=0,end=r){
  const l=Math.hypot(x1-x2,z1-z2),u=(z2-z1)/l,v=(x1-x2)/l
  quad(b,p(x1+u*r,z1+v*r,h),p(x1-u*r,z1-v*r,h),p(x2-u*end,z2-v*end,h),p(x2+u*end,z2+v*end,h),c)
 }
 // Chipped corners with a warmer, lighter bevel than the split face.
 function slab(x,y,z,w,d,a,c,h=.018){
  const b=batch(stone,x,z),p=local(x,y,z,a),face=[],edge=[]
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
   const cut=range(.07,.34)
   for(const k of [1,-1]){
    const i=u*(1-(k===u*v?cut:0)),j=v*(1-(k!==u*v?cut:0))
    face.push(vertex(b,p(i*w,j*d,h),c,range(.72,1.18)))
    edge.push(vertex(b,p(i*(w+.014),j*(d+.014),-.004),c,.41))
   }
  }
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   if(i>0&&i<7)b.indices.push(face[0],face[i],face[j])
   b.indices.push(face[i],edge[i],edge[j],face[i],edge[j],face[j])
  }
 }
 const brass=0xeab367
 function medallion(x,y,z,size,n){
  const b=batch(metal,x,z)
  for(let i=0;i<n;i++){
   const p=local(x,y,z,i*tau/n),w=size*sin(PI/n)
   for(const s of [-1,1]){
    quad(b,p(.03*size,0),p(.36*size,s*w*.47),p(size*.9,0),p(.42*size,s*w*.08),s===1?brass:0xa76c39)
    strip(b,p,size,0,size*cos(PI/n),w*s,.012,brass)
   }
  }
 }
 // Keep piles off changes in grade and the lip of the raised dais.
 function flat(x,z,r){
  const h=floorY(x,z)
  return inside(x,z)&&floorY(x-r,z-r)===h&&floorY(x+r,z+r)===h&&
   floorY(x-r,z+r)===h&&floorY(x+r,z-r)===h
 }
 function chip(b,x,y,z,r,c){
  const n=r>.09?6:4,a=rand()*tau,h=r*range(.19,.55)
  const j=vertex(b,[x,y+h,z],c,1.15)
  for(let i=0;i<n;i++){
   const t=a+i*tau/n,d=r*range(.61,1.29)
   vertex(b,[x+d*cos(t),y-.002,z+.72*d*sin(t)],c,range(.23,.73))
   b.indices.push(j,j+1+(i+1)%n,j+1+i)
  }
 }
 function leaf(b,x,y,z,a,r,c){
  const p=local(x,y,z,a)
  const i=vertex(b,p(-r,0,.008),c,.5)
  vertex(b,p(-r*.14,r*.44,.026),c,1.2)
  vertex(b,p(r,0,r*.34),c,.91)
  vertex(b,p(.12*r,-r*.5,.013),c,.65)
  vertex(b,p(0,0,.003),c,.54)
  b.indices.push(i,i+1,i+4,i+1,i+2,i+4,i+2,i+3,i+4,i+3,i,i+4)
 }
 function folio(b,x,y,z,a){
  const p=local(x,y+range(.007,.019),z,a)
  quad(b,p(-.122,-.164),p(-.122,.164),p(.122,.164),p(.122,-.164),0xcfb486)
  quad(b,p(-.122,-.164),p(.122,-.164),p(.112,-.192,.024),p(-.094,-.19,.039),0xe8cd98)
  strip(b,p,-.086,-.123,-.086,.12,.005,0x8a281a,.002)
  for(let i=0;i<8;i++)strip(b,p,-.067,i*.03-.106,range(.013,.097),i*.03-.106,.005,0x53382a,.002)
 }
 function splinter(b,x,y,z,a,l){
  const p=local(x,y,z,a),r=range(.012,.054)
  quad(b,p(-l,0),p(-l,r),p(l,r*.32,.036),p(l,0,.031),0x986640)
  quad(b,p(-l,0),p(l,0,.031),p(l,-r,.013),p(-l,-r,.007),0x583324)
 }
 function grass(b,x,y,z){
  const p=local(x,y,z,rand()*tau)
  for(let k=0;k<9;k++){
   const u=range(-.13,.13),v=range(-.14,.14),h=range(.075,.24)
   const i=vertex(b,p(u-.02,v),0x3c4123)
   vertex(b,p(u+.02,v+.018),0x242e20)
   vertex(b,p(u*1.98,v*2,h),k%3?0xa89e58:0x687539)
   b.indices.push(i,i+1,i+2)
  }
 }
 // Split ribs, long bones and a handful of knuckles washed out of
 // the crypt niches. Low ridges give them a rounded highlight.
 function ossuary(x,z){
  if(!flat(x,z,.94))return
  const b=batch(debris,x,z),y=floorY(x,z)
  patch(x,y+.004,z,1.36,.81,rand()*tau)
  const p=local(x,y+.006,z,rand()*tau)
  for(let i=0;i<4;i++){
   const r=.31-i*.048
   for(let j=0;j<6;j++){
    const a=j*.46,t=a+.46
    strip(b,p,r*cos(a),r*sin(a),r*cos(t),r*sin(t),.014,0xbfa37d,.012+i*.001)
   }
  }
  for(let j=0;j<3;j++){
   const q=local(x+range(-.42,.42),y+.014,z+range(-.37,.37),rand()*tau),l=range(.16,.3)
   for(const k of [-1,1]){
    quad(b,q(-l,k*.025),q(l,k*.026),q(l,0,.031),q(-l,0,.031),k>0?0xc3ae8c:0x806c58)
    const [a,,c]=q(k*l,0)
    chip(b,a,y+.003,c,.076,0xc3b496)
   }
  }
 }
 // Windrows close to headstones and the torn edges of the path.
 function verge(x,z,dense){
  const b=batch(debris,x,z)
  patch(x,.001,z,.88,.71,rand()*tau,0x1f220f)
  for(let i=0;i<(handheld?3:6);i++)grass(b,x+range(-.34,.34),0,z+range(-.34,.34))
  for(let i=0;i<(dense?22:7);i++){
   const a=rand()*tau,d=range(.08,.86)
   leaf(b,x+cos(a)*d,.008,z+sin(a)*d,rand()*tau,range(.069,.152),i%3?0xc77633:0x967444)
  }
  // Curved, pleated dock leaves with light ribs over the darker rosette.
  if(!dense)return
  for(let k=0;k<10;k++){
   const p=local(x,0,z,k*2.4),l=range(.24,.47),h=range(.11,.27)
   for(const side of [-1,1]){
    const i=vertex(b,p(0,0),0x272c10)
    vertex(b,p(.45*l,side*.064,h*.54),0x475528)
    vertex(b,p(l,0,h*.66),0x93a14b)
    vertex(b,p(.55*l,0,h),0x909443)
    b.indices.push(i,i+1,i+3,i+1,i+2,i+3)
   }
  }
 }
 // A coil of discarded hawser. The tapering tail lies across the
 // water after the last turn, catching a narrow highlight along its lay.
 function hawser(x,z,a){
  const p=local(x,.017,z,a),b=batch(debris,x,z)
  let left,top,right
  const n=handheld?56:96
  for(let i=0;i<=n;i++){
   const f=i/n,t=f*8*PI,r=.118+f*.241
   const u=r*cos(t)+max(0,f-.94)*6,v=.83*r*sin(t)
   const l=p(u+.028*cos(t),v+.028*sin(t)),m=p(u,v,.035),q=p(u-.028*cos(t),v-.028*sin(t))
   if(i){
    quad(b,left,l,m,top,0x926438)
    quad(b,top,m,q,right,0xb38751)
   }
   left=l;top=m;right=q
  }
  patch(x,.013,z,.66,.66,a,0x1b1209)
 }
 function pile(x,z,r,rich=false){
  if(!flat(x,z,r+.24))return
  if(vesper&&abs(x)<.85&&z> -11&&z<14||den&&Math.hypot(x,z)<8)return
  const y=floorY(x,z)+(wet?.012:.002),b=batch(debris,x,z)
  const outside=yard&&z>=-7&&x>=-8,library=vesper&&x>55&&z>-24&&z< -9
  const leafFall=outside||vesper&&(sector(x,z)===1||z< -24&&x>55)
  const a=rand()*tau,bog=wet&&y<.02
  patch(x,y,z,1.68*r,.98*r,a,bog?0x14241e:outside?0x251912:0x1f1616)
  const count=(rich?16:8)*(handheld?.64:1)
  for(let j=0;j<count;j++){
   const t=a+rand()*tau,d=r*rand()**.73,u=x+cos(t)*d,v=z+sin(t)*d
   const size=range(.033,.125)*(j===0?1.48:1)
   if(library&&j<2||vesper&&j===0&&rand()<.095)folio(b,u,y,v,t)
   else if(leafFall&&j%4!==0)leaf(b,u,y,v,t,size,[0x96552a,0xc89142,0x8a632f,0x6a3824,0xb74d22][j%5])
   else if(bog&&j%3===0)leaf(b,u,y,v,t,size,0x898439)
   else if((bog||outside||vesper)&&j%5===1)splinter(b,u,y,v,t,range(.09,.34))
   else if(den&&j%3!==0){
    const p=local(u,y,v,t)
    const m=batch(metal,u,v),i=vertex(m,p(-size,-size*.55),0x94112b)
    vertex(m,p(-size,size*.45,.02),j%2?0xf45042:0xf6a342)
    vertex(m,p(size*1.4,0,.008),0x480917)
    m.indices.push(i,i+1,i+2)
   }else chip(b,u,y,v,size,j%3===0?0x554b45:j%2?0xb0a492:0x837b6d)
  }
  if(outside&&rich)grass(b,x,y,z)
 }

 // Accumulations against uprights follow their actual footprints, with
 // smaller islands in the open where the stone has worn through.
 for(const c of colliders){
  if(c.base||c.routeBox||c.floor||c.kind==='fence')continue
  const w=c.radius||c.w,d=c.radius||c.d
  const n=min(8,Math.ceil((w+d)*.86))
  for(let j=0;j<n;j++){
   const s=rand()<.5?-1:1
   const along=rand()*(w+d)<w
   const x=c.x+(along?range(-w,w):s*(w+.19)),z=c.z+(along?s*(d+.19):range(-d,d))
   if(!inside(x,z))continue
   if(rand()<.82)pile(x,z,range(.39,.88),true)
  }
 }
 for(const [l,t,r,b] of floors){
  const n=(r-l)*(b-t)/(yard?7:11)
  for(let i=0;i<n;i++){
   const x=range(l,r),z=range(t,b)
   if(wet&&x>38&&abs(x-48)<1.7)continue
   pile(x,z,range(.38,.9))
  }
 }

 // Keep architectural inlays independent of the scatter density.
 rand=stream(7983)
 if(vesper||yard){
  for(const c of colliders){
   if(!['tomb','coffin','grave'].includes(c.kind)||yard&&c.z>=-7)continue
   for(const s of [-1,1])if(rand()<.7)ossuary(c.x+s*(c.w+.51),c.z+range(-c.d,c.d))
  }
 }
 rand=stream(7237)
 if(vesper){
  // Slate and brass in the worn central aisle.
  for(let j=0;j<22;j++){
   const z=13.38-j*1.13
   if(abs(z+4.95)<1.3)continue
   for(const s of [-1,1]){
    slab(s*.828,0,z,.163,.54,0,0x706660,.011)
    const b=batch(metal,0,z),p=local(s*.83,.016,z,0)
    for(const f of [-1,1])for(const k of [-1,1])strip(b,p,0,f*.31,k*.119,0,.011,brass)
   }
   if(j%3===1)medallion(0,.012,z,.48,8)
  }
 }
 if(yard){
  for(const c of colliders){
   if(c.low<0||!['headstone','tree','tomb'].includes(c.kind))continue
   for(const s of [-1,1])verge(c.x+s*(c.w+.1),c.z+range(-c.d,c.d),s===1||c.kind==='tree')
  }
  // Broken slabs follow the same three bends as the soil and grass.
  function causeway(length,point,a){
   const borders=[]
   rand=stream(379+length)
   for(let i=0;i<length;i++){
    const [x,z,angle]=point(i)
    for(const side of [-1,1]){
     if(rand()<.14)continue
     const p=local(x,0,z,a+angle),[u,,v]=p(.407*side,range(-.072,.072))
     if(!flat(u,v,.52))continue
     patch(u,.002,v,.72,.74,angle,0x2c2419)
     slab(u,0,v,range(.33,.385),range(.246,.318),a+angle+range(-.113,.113),i%3?0xe4dccc:0xcaba9d,range(.018,.037))
     const [m,,n]=p(side*range(.96,1.29),range(-.3,.3))
     if(rand()<.52&&flat(m,n,.6))borders.push([m,n])
    }
   }
   for(const [u,v] of borders)verge(u,v,false)
  }
  causeway(28,i=>{const z=13.45-i*.72;return [16+.8*sin((z+7)*.32),z,-.25*cos((z+7)*.32)]},0)
  causeway(65,i=>{const x=-7.3+i*.72;return [x,3+.8*sin(x*.35),.28*cos(x*.35)]},PI/2)
  causeway(13,i=>{const z=2.43-i*.72;return [34+.84*sin((z+7)*.33),z,-.28*cos((z+7)*.33)]},0)
 }
 if(den){
  // Radial mosaic continues the ninefold rose outside its original
  // combat ring. Leave the centre clear for the Mother's telegraphs.
  const b=batch(metal,0,0)
  for(let j=0;j<36;j++){
   const p=local(0,.012,0,j*tau/36),l=j%4===0?12.65:j%2?9.34:10.3
   for(const s of [-1,1]){
    quad(b,p(8.06,0),p(8.72,.41*s),p(l,0),p(8.68,.042*s),s===1?0xa46c43:0x57352b)
    strip(b,p,8.72,.41*s,l,0,.016,brass,.004)
   }
  }
  for(const side of [-1,1])for(const x of [2.15,17.85,22.15]){
   for(let j=0;j<33;j++){
    const z=20.8-j*1.2
    if(x===2.15&&(abs(z)<12.9||z< -16.4))continue
    slab(side*x,0,z,.23,.57,0,0x735c60,.012)
    const p=local(side*x,.016,z,0)
    for(const s of [-1,1])strip(b,p,s*.17,-.57,s*.17,.57,.015,brass)
    if(j%2===0)medallion(x*side,.017,z,.16,4)
   }
  }
 }
 if(wet){
  for(const [x,z] of [[25,-4.54],[33,-2.6],[34,-11],[8.1,8.31],[13.75,22],[42.3,10],[53.8,18.2],[41.3,14.97],[51.5,12.4]])
   hawser(x,z,rand()*tau)
  // Cast-iron drains, silt and brass retainers on the lower waterline.
  for(const [x,z] of [[-5,0],[5,-6],[17,-12],[26,-8],[30,-.5],[11,-27],[42,-13],[15,16],[29,8],[22,21],[44,6],[52,23],[55,17]]){
   const b=batch(metal,x,z),p=local(x,.023,z,0)
   patch(x,.013,z,1.29,1.22,0,0x102325)
   quad(b,p(-.54,-.54),p(-.54,.54),p(.54,.54),p(.54,-.54),0x151718)
   for(let i=-5;i<=5;i++)strip(b,p,i*.089,-.49,i*.089,.49,.022,0x8a8277,.007)
   for(const s of [-1,1]){
    strip(b,p,s*.52,.52,s*.52,-.52,.032,brass,.012)
    strip(b,p,-.52,s*.52,.52,s*.52,.032,brass,.012)
    for(const k of [-1,1])strip(b,p,.41*s,.42*k,.46*s,.42*k,.019,0xa5855c,.014)
   }
  }
 }
 for(const {positions,colors,uv,indices,mat} of batches.values()){
  if(!indices.length)continue
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,mat)
  mesh.receiveShadow=true
  if(mat===stains)mesh.renderOrder=-2
  root.add(mesh)
 }
}
