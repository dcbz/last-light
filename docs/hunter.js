// Fitted gloves and coat from the inventory portrait. Pattern pieces are
// measured in millimetres in the local frame of each grip.
import * as T from './three.js'
import {group,mesh,compact,cyl,line,tex,std,V,PI} from './scene.js'
import {RoundedBoxGeometry} from './rounded.js'
import {mergeGeometries} from './merge.js'

function leather(name,color,strength){
 const m=std(color,1,1)
 m.map=tex('arm-'+name+'.webp')
 m.aoMap=m.roughnessMap=m.metalnessMap=tex('arm-'+name+'-orm.webp',false)
 m.normalMap=tex('arm-'+name+'-n.webp',false)
 m.normalScale.setScalar(strength)
 m.userData.shared=1
 return m
}
const kid=leather('glove',0x393638,.91),hide=leather('hide',0x463937,.86)
const cuff=leather('hide',0x302c2e,.82),binding=leather('glove',0x58433a,.5)
const brass=std(0xba9265,.68,.32),thread=std(0x9a795c,.06,.68),hole=std(0x0a0809)
brass.normalMap=tex('arm-steel-n.webp',false)
brass.roughnessMap=tex('arm-steel-orm.webp',false);brass.roughness=1
kid.vertexColors=true
for(const m of [brass,thread,hole])m.userData.shared=1
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
const skinCache=new Map(),coatCache=[]
const {lerp}=T.MathUtils
const bell=x=>Math.exp(-x*x)

// Sweep oval sections along a flexible centreline. The transverse axis
// stays parallel to the knuckle row, including through a tightly bent joint.
function panel(rings,across,palm=false){
 const path=new T.CatmullRomCurve3(rings.map(r=>new V(...r.slice(0,3))),false,'catmullrom',.41)
 const slices=palm?48:16,steps=(rings.length-1)*(palm?4:5)
 const geo=new T.BufferGeometry(),vertices=[],uv=[],colors=[],indices=[]
 const center=new V(),tangent=new V(),width=new V(),out=new V()
 for(let i=0;i<=steps;i++){
  const t=i/steps,hops=t*(rings.length-1),j=Math.min(rings.length-2,Math.floor(hops)),f=hops-j
  path.getPoint(t,center);path.getTangent(t,tangent)
  out.crossVectors(tangent,across).normalize()
  if(palm){
   width.copy(across)
   if(across===Z)out.set(-1,-.16-.72*t*t,0).normalize()
   if(across===Y)out.set(1,0,.25-.55*t).normalize()
  }else width.crossVectors(out,tangent)
  const a=rings[j],b=rings[j+1],w=lerp(a[3],b[3],f),h=lerp(a[4]??a[3],b[4]??b[3],f)
  for(let k=0;k<=slices;k++){
   const u=k/slices,angle=u*PI*2,c=Math.cos(angle),s=Math.sin(angle)
   const fold=palm?bell((t-.3-.055*c)/.032)+.57*bell((t-.42+.044*c)/.037):
    bell((t-.42+.026*c)/.031)+.72*bell((t-.71-.021*c)/.033)
   const edge=bell(s*8)
   const seam=.044*edge-.036*bell((Math.abs(s)-.27)*9)
   const ridge=palm?-.085*Math.cos(4*PI*c)*bell((t-.73)/.24):
    .024*Math.sin(157*t+3*c)*bell((t-.43)/.12)+.018*Math.sin(130*t-4*c)*bell((t-.71)/.08)
   const r=1+seam+ridge-.111*fold+.017*Math.sin(5*angle+19*t)*Math.sin(t*PI)
   const p=center.clone().addScaledVector(width,c*w*r).addScaledVector(out,s*h*r)
   vertices.push(p.x*.001,p.y*.001,p.z*.001)
   const shade=1+.45*edge-.52*fold-(palm?0:.36*Math.abs(c)**4)
   colors.push(shade,shade,shade)
   uv.push(u*(palm?1.63:.45),t*(palm?.9:.78))
   if(k<slices&&i<steps){
    const l=i*(slices+1)+k,n=l+slices+1
    indices.push(l,l+1,n,n,l+1,n+1)
   }
  }
 }
 geo.setIndex(indices)
 for(const [slot,data,size] of [['position',vertices,3],['uv',uv,2],['color',colors,3]])
  geo.setAttribute(slot,new T.Float32BufferAttribute(data,size))
 geo.computeVertexNormals()
 // Weld shading across the UV seam without losing the wrap.
 const normal=geo.attributes.normal,n=new V(),b=new V()
 for(let i=0;i<=steps;i++){
  const j=i*(slices+1)
  n.fromBufferAttribute(normal,j).add(b.fromBufferAttribute(normal,j+slices)).normalize()
  normal.setXYZ(j,n.x,n.y,n.z);normal.setXYZ(j+slices,n.x,n.y,n.z)
 }
 if(!palm)return geo
 // Three raised darts run from the wrist toward the spaces between
 // knuckles. Sample the leather itself so the piping follows the folds.
 const seams=[geo]
 for(const dart of [-1,0,1]){
  const row=[]
  for(let i=6;i<=steps-5;i++){
   const k=(across===X?.75:.25)*slices+dart*(1.5+2.7*i/steps)
   const l=i*(slices+1)+Math.floor(k)
   const p=new V().fromBufferAttribute(geo.attributes.position,l)
   p.lerp(n.fromBufferAttribute(geo.attributes.position,l+1),k%1)
   row.push(p)
  }
  const welt=new T.TubeGeometry(new T.CatmullRomCurve3(row),row.length,.0014,6)
  const uv=welt.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setY(j,uv.getY(j)*.12)
  welt.setAttribute('color',new T.BufferAttribute(new Float32Array(uv.count*3).fill(1.89),3))
  seams.push(welt)
 }
 return mergeGeometries(seams)
}

// Ring radii taper from the base to a rounded leather fingertip. A second
// set of sections forms the release pose, including the fingertip normals.
function finger(points,axis,r){
 const radii=[.48,1,1.04,.95,.99,.91,.89,.74,.42,.018]
 return panel(points.map(([x,y,z],i)=>[x,y,z,r*radii[i],r*radii[i]*.97]),axis)
}
function supportHand(open){
 const parts=[panel([[-58,-16,60,2,2],[-63,-23,44,32,23],[-69,-31,27,47,24],
  [-71,-42,12,56,23],[-68,-54,4,60,22],[-57,-65,0,59,20],[-43,-72,0,54,16],[-23,-75,0,41,1]],Z,true)]
 for(let i=0;i<4;i++){
  const z=[-44,-14,15,42][i],tip=[0,6,1,-13][i],splay=(i-1.5)*open*7
  parts.push(finger([[-50,-66,z],[-33,-74,z],[-10,-76,z],[19,-75,z],[42,-70,z+splay*.35],
   [58+open*10,-59-open*14,z+splay*.6],[69+open*19,-39-open*24,z+splay],
   [71+open*27,-24+tip-open*36,z+splay],[70+open*31,-18+tip-open*38,z+splay],
   [69+open*33,-16+tip-open*38,z+splay]],Z,[15,15.2,14.3,12.6][i]))
 }
 parts.push(finger([[-64,-48,37],[-72,-34,30],[-74,-21,22],[-75,-7,3],
  [-77-9*open,5,-15],[-74-16*open,9,-36],[-71-20*open,10,-50],
  [-70-22*open,9,-60],[-69-23*open,8,-65],[-69-23*open,8,-67]],X,19))
 return parts
}
function firingHand(press,pistol,stake){
 const parts=[panel([[32,-5,90,2,2],[40,-6,76,31,30],[52,-3,55,44,34],
  [61,0,31,54,29],[64,0,7,58,23],[62,2,-19,56,22],[55,1,-35,47,15],[49,0,-43,36,1]],Y,true)]
 for(let i=0;i<4;i++){
  const y=[43,14,-15,-42][i],z=i*5
  if(!i&&!stake){
   const d=pistol?-125:-109
   parts.push(finger([[55,y,7],[64,y,-18],[63,y+5,-45],[54,y+6,-68],
    [40,y+6,d+20],[22,y+4,d+7*press],[6,y+2,d+9*press],
    [-5,y+1,d+9*press],[-10,y,d+9*press],[-12,y,d+9*press]],Y,13))
  }else{
   const tail=i===3?-2:0
   parts.push(finger([[60,y,0],[59,y,-25+z],[49,y,-52+z],[33,y,-68+z],[8,y,-72+z],
    [-21,y,-66+z],[-47,y,-48+z],[-54,y,-17+z+tail],[-52,y,-8+z+tail],[-51,y,-5+z+tail]],Y,[14,15,14.5,13][i]))
  }
 }
 // The heel wraps under the grip and overlaps the little finger.
 parts.push(panel([[39,-16,72,4,4],[29,-22,60,21,23],[19,-31,39,24,24],
  [16,-39,15,25,20],[22,-42,-13,22,16],[30,-41,-34,14,13],[37,-39,-39,2,2]],X))
 // The fleshy base of the thumb fills the web behind the backstrap.
 parts.push(panel([[44,0,51,16,15],[26,2,63,38,24],[6,5,67,45,24],
  [-20,7,62,43,22],[-39,14,50,37,18],[-51,23,37,23,14],[-54,28,17,4,3]],Y))
 parts.push(finger([[31,8,54],[20,25,67],[1,36,68],[-25,42,59],[-45,47,43],
  [-56,48,18],[-60,45,-2],[-58,39,-18],[-56,37,-25],[-55,36,-29]],Y,20))
 return parts
}
function braceHand(flex){
 const parts=[panel([[0,-77,36,1,1],[0,-60,23,34,28],[0,-35,12,45,26],
  [0,-7,3,56,25],[0,22,0,58,21],[0,43,-4,52,16],[0,53,-9,44,1]],X,true)]
 for(let i=0;i<4;i++){
  const x=[-43,-14,15,42][i],tip=[5,13,5,-11][i],u=x*.26*(1-flex*.69)
  parts.push(finger([[x*.88,12,0],[x*.96,35,1],[x+u*.4,58,-1],[x+u*.7,77,-7],
   [x+u,91,-17],[x+u,103+tip,-25-flex*9],[x+u,114+tip-flex*14,-35-flex*15],
   [x+u,121+tip-flex*24,-42-flex*20],[x+u,124+tip-flex*29,-46-flex*23],[x+u,125+tip-flex*32,-48-flex*23]],X,[13.7,14,13.5,11.6][i]))
 }
 parts.push(finger([[-16,-30,7],[-37,-20,0],[-55,-11,-7],[-69,-1,-20],[-78,9,-33],
  [-79,18,-48],[-77,25,-59],[-74,28,-66],[-72,30,-69],[-71,30,-71]],Y,19))
 return parts
}

export function glove(parent,pose){
 if(!skinCache.has(pose)){
  const build=amount=>mergeGeometries(pose==='support'?supportHand(amount):pose==='brace'?braceHand(amount):
   firingHand(amount,pose==='pistol',pose==='stake'))
  const geo=build(0),flex=build(1)
  for(const name of ['position','normal'])geo.morphAttributes[name]=[flex.attributes[name]]
  geo.userData.shared=1;skinCache.set(pose,geo)
 }
 const hand=mesh(parent,skinCache.get(pose),kid)
 hand.name='Glove '+pose
 return hand
}

// The cuff and sleeve share a wrist axis. Bias and compress the cloth
// around the forearm so ridges break up the silhouette in side light.
function section(g,m,rings,fold=0){
 const geom=new T.PlaneGeometry(1,1,40,rings.length-1)
 const {position,uv}=geom.attributes
 for(const [j,[z,r]] of rings.entries())for(let i=0;i<=40;i++){
  const k=j*41+i,a=i*PI/20
  const dr=fold*(.026*Math.sin(4*a+z*.06)+.019*Math.sin(7*a-z*.017))
  const dz=fold*(6*Math.sin(2*a+z*.026)+3*Math.cos(5*a-z*.015))
  const rad=r*(1+dr)*.001
  position.setXYZ(k,-Math.cos(a)*rad,Math.sin(a)*rad,(z+dz)*.001)
  uv.setXY(k,i/15,z*.006)
 }
 if(m.vertexColors)geom.setAttribute('color',new T.BufferAttribute(new Float32Array(position.count*3).fill(1),3))
 geom.computeVertexNormals()
 mesh(g,geom,m)
}
function cuffBand(g,z,r,w,side){
 section(g,hide,[[z-w-2,r-6],[z-w,r],[z-w+2,r+2],[z+w-2,r+2],[z+w,r],[z+w+2,r-6]])
 const rim=(r+2)*.001
 for(const sign of [-1,1]){
  const h=(z+sign*(w-3))*.001
  mesh(g,new T.TorusGeometry(rim,.0016,6,48),binding,0,0,h)
  for(let j=0;j<42;j++){
   const a=j*PI/21,b=a+.082,d=h-sign*.0036
   line(g,thread,[rim*Math.cos(a),rim*Math.sin(a),d],[rim*Math.cos(b),rim*Math.sin(b),d],.00072,.00072,5)
  }
 }
 // Strap keeper, bevelled frame, pin and eyelets.
 const tab=group(g,0,0,z*.001)
 tab.rotation.z=side*.24
 const plate=(m,x,y,z,w,h,d)=>mesh(tab,new RoundedBoxGeometry(w,h,d,2,.002),m,x,rim+y,z)
 plate(binding,0,.001,0,.065,.007,.0015*w)
 for(const s of [-1,1]){
  plate(brass,.022*s,.006,0,.005,.007,.00165*w)
  plate(brass,0,.006,s*w*.0008,.047,.007,.005)
 }
 plate(brass,-.005,.01,0,.038,.004,.004)
 plate(hide,-.035,-.001,0,.009,.01,.00185*w).rotation.z=.37
 for(let i=0;i<5;i++){
  const point=group(tab);point.rotation.z=-.57-i*.21
  cyl(point,brass,0,rim,0,.0047,.0049,.002,14)
  cyl(point,hole,0,rim+.001,0,.0031,.0031,.001,12)
 }
}
export function jacket(parent,left){
 const id=+left
 if(!coatCache[id]){
  const arm=new T.Group()
  section(arm,kid,[[-22,2],[-17,20],[-7,31],[0,35],[14,40],[23,44],[30,43],[37,47],[44,42],[51,48],[63,45],[70,49],[80,48]],.35)
  section(arm,cuff,[[56,42],[58,54],[63,57],[79,58],[98,56],[108,55],[115,60],
   [122,57],[128,52],[135,55],[144,62],[151,63],[159,58],[165,57],[178,66],
   [191,68],[196,62],[201,61],[214,68],[237,71],[251,67],[259,70],[270,77],[278,76],
   [286,70],[292,74],[306,81],[316,79],[327,73],[341,81],[356,83],[371,78],[381,81],
   [390,86],[430,90],[482,88],[530,95],[701,101],[920,106]],1)
  cuffBand(arm,83,60,23,left?-1:1)
  cuffBand(arm,229,72,19,left?3:-3)
  for(const [z,r] of [[60,58],[107,57],[256,70]])mesh(arm,new T.TorusGeometry(r*.001,.0023,7,40),binding,0,0,z*.001)
  compact(arm)
  for(const o of arm.children){o.geometry.userData.shared=1;o.castShadow=false}
  coatCache[id]=arm
 }
 const sleeve=coatCache[id].clone()
 sleeve.name=left?'Left cuff':'Right cuff'
 parent.add(sleeve)
 return sleeve
}
