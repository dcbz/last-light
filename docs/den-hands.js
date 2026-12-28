import * as T from './three.js'
import {compact,mesh} from './scene.js'
import {panel,sweep} from './den-mother.js'

const {sin,cos,exp,PI}=Math,tau=2*PI
const bump=(x,c,w)=>exp(-(((x-c)/w)**2))
// Cubic interpolation of cross sections, including the rounded
// pads and the slight constriction on either side of each joint.
function profile(rows,t){
 const f=t*(rows.length-1),j=Math.min(rows.length-2,Math.floor(f)),u=f-j
 const p=rows[Math.max(0,j-1)],a=rows[j],b=rows[j+1],q=rows[Math.min(j+2,rows.length-1)]
 return a.map((v,k)=>v+.5*u*(b[k]-p[k]+u*(2*p[k]-5*v+4*b[k]-q[k]+u*(3*(v-b[k])+q[k]-p[k]))))
}
const palm=[
 [.05,.079,.071,0,0],[.006,.092,.079,0,0],[-.052,.103,.082,.002,0],
 [-.118,.131,.086,.004,-.008],[-.19,.163,.086,.007,-.01],
 [-.257,.187,.079,.014,-.004],[-.312,.183,.061,.023,0],
 [-.335,.165,.043,.026,-.003],[-.351,.12,.027,.028,-.015],[-.36,.002,.001,.029,-.018]
]
// X, Y, Z of knuckle, digit length, width, spread and resting curl.
const digits=[
 [-.126,-.312,.024,.394,.046,-.205,.01],
 [-.042,-.327,.019,.434,.046,-.043,.07],
 [.05,-.307,.028,.401,.043,.139,.138],
 [.133,-.297,.024,.328,.039,.27,.179],
 [-.082,-.138,.017,.338,.06,-.851,.31]
]
const pads=[
 [-.175,.22,.22],[-.093,1.05,1.08],[0,1.14,1.18],[.135,1.012,1.04],
 [.323,.89,.96],[.396,.937,.98],[.449,.983,1.013],[.509,.907,.952],
 [.586,.819,.912],[.681,.774,.89],[.742,.817,.868],[.794,.77,.791],
 [.882,.727,.794],[.938,.69,.728],[.987,.455,.486],[1,0,0]
]
// Use a transported local frame throughout each phalanx. The flexion angle
// builds over short arcs around the two interphalangeal joints.
function digitFrame(index,curl){
 const [x,y,z,len,r,fan,rest]=digits[index],thumb=index===4
 const angles=thumb?[.414+curl*.13,.27+curl*.33,.39+curl*.27]:
  [rest-.087+curl*(.289+index*.043),.36+index*.063+curl*.57,.301+curl*.21]
 const spread=fan*(1-curl*(thumb?.29:.519))
 const cs=cos(spread),sn=sin(spread),roll=thumb?.801:.103*(index-1.5)
 const cr=cos(roll),sr=sin(roll)
 // The thumb rotates out of the finger plane across the palm.
 const oppose=thumb?.072+.57*curl:0,co=cos(oppose),so=sin(oppose)
 const at=(t,u,v)=>{
  const xx=u*cr+v*sr,zz=v*cr-u*sr
  let a=angles[0],down=t*len*cos(a),depth=t*len*sin(a)
  // Smoothly redirect the centreline after each knuckle.
  for(let i=1;i<3;i++){
   const k=i===1?.452:.75,h=.064,d=t-k
   if(d<=-h)break
   const bend=Math.min(1,(d+h)/(2*h)),delta=angles[i]*bend
   const straight=Math.max(0,d-h),radius=h*2/angles[i]
   down+=len*(radius*(sin(a+delta)-sin(a))+straight*cos(a+delta)-(d+h)*cos(a))
   depth+=len*(radius*(cos(a)-cos(a+delta))+straight*sin(a+delta)-(d+h)*sin(a))
   a+=delta
  }
  const along=down-zz*sin(a),forward=depth+zz*cos(a),across=along*sn+xx*cs
  return [x+across*co+forward*so,y-along*cs+xx*sn,z+forward*co-across*so]
 }
 return {at,r}
}

export function denHand(hand,{skin,ebony,gold,ruby},low){
 // A baked tint in the cuticles and creases uses the existing vein, normal
 // and scattering response, with no extra material pass.
 const flesh=skin.clone()
 flesh.onBeforeCompile=skin.onBeforeCompile
 flesh.vertexColors=true
 function pose(g,curl){
  // Broad dorsal plane, hollow palm, ball of the thumb and the raised
  // hypothenar pad. Sink folds into the skin rather than drawing stripes.
  const palmColor=[]
  const palmMesh=panel(g,flesh,low?28:56,low?22:52,(u,t)=>{
   const [y,w,h,z,offset]=profile(palm,t),a=tau*u,s=-sin(a),f=cos(a)
   const x=offset+Math.sign(s)*Math.abs(s)**.86*w-.026*bump(s,-1,.32)*bump(y,-.192,.052)
   let depth=h*Math.sign(f)*Math.abs(f)**.71,pinch=0
   if(f>0){
    const mound=bump(x,-.069,.059)*bump(y,-.172,.088)
    const heel=bump(x,.088,.054)*bump(y,-.157,.103)
    const fold=bump(y,-.284+.123*x+.55*x*x,.008)+bump(y,-.227-.24*x,.007)+bump(x,-.028-.33*(y+.107),.007)*bump(y,-.177,.11)
    pinch=fold*f*.31
    depth+=f*(.05*mound+.025*heel-.024*bump(x,0,.084)*bump(y,-.201,.081)-.006*fold)
   }else for(let k=0;k<4;k++){
    const [kx,ky]=digits[k]
    const vein=bump(x,kx*(.19-y*2.49),.011)
    depth+=f*(.016*vein*bump(y,-.186,.115)+.036*bump(x,kx,.036)*bump(y,ky,.045))
   }
   const hue=(.167+.055*cos(68*x+3*y))*bump(y,-.301,.069)+.21*bump(y,-.011,.051)
   palmColor.push(1-pinch-hue,.99-1.12*pinch-1.59*hue,1-.87*pinch-.99*hue)
   // The web recedes between each pair of fingers, with the little
   // finger springing from a slightly higher point on the outside edge.
   const web=.023*bump(y,-.34,.041)*(.5+.5*cos(70*x))
   return [x,y+.021*bump(x,.145,.059)*t*t+web,z+depth]
  },true)
  palmMesh.geometry.setAttribute('color',new T.Float32BufferAttribute(palmColor,3))

  // A pair of barbed gold tracery rails runs from the vambrace along
  // the extensor tendons and curls inward around a small garnet.
  for(const s of [-1,1]){
   sweep(g,gold,[[.047*s,.008,-.06,.009],[.071*s,-.06,-.074,.008],
    [.041*s,-.137,-.092,.005],[.023*s,-.177,-.089,.007],[0,-.241,-.082,.001]],7,3)
   sweep(g,gold,[[.068*s,-.063,-.073,.005],[.091*s,-.121,-.081,.005],
    [.07*s,-.145,-.087,.004],[.054*s,-.137,-.086,.001]],6,3)
  }
  const drop=mesh(g,new T.OctahedronGeometry(1,1),ruby,0,-.179,-.082)
  drop.scale.set(.018,.034,.013)
  for(let i=0;i<5;i++){
   const {at,r}=digitFrame(i,curl)
   const tint=[]
   const finger=panel(g,flesh,low?10:18,low?23:51,(u,t)=>{
    const [d,w,h]=profile(pads,t),a=tau*u,f=cos(a),s=-sin(a)
    const creases=bump(d,.482,.014)+bump(d,.716,.014)
    const creaseDepth=f>0?.081:.025
    const pad=.084*bump(d,.89,.076)*Math.max(0,f)
    const fold=.16*bump(d,.48,.036)+.14*bump(d,.73,.023)+.27*creases*Math.max(0,f)
    const cold=(.45+.03*cos(i*3+f))*bump(d,.963,.157)+.18*bump(d,.02,.124)
    tint.push(.99-fold-.91*cold,.97-fold*1.31-1.27*cold,1-fold*.9-.71*cold)
    const join=i===4?1-.28*bump(d,-.008,.19):1
    return at(d,s*r*w*join,f*r*(h-creaseDepth*creases+pad)*join-r*.072*bump(d,.451,.073))
   },true)
   finger.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
   const uv=finger.geometry.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)+i*.191,uv.getY(k)*.67+i*.113)
   // A curved nail bed becomes a long ridged, narrowing lacquer claw.
   // The root sits under the skin. Hook the tip back into the palm.
   const hook=[
    [.767,.156,-.697,.036],[.826,.586,-.708,.164],[.914,.643,-.674,.219],
    [1.043,.615,-.56,.244],[1.191,.463,-.255,.211],[1.304,.293,.283,.159],
    [1.385,.129,.893,.089],[1.398,0,1.694,0]
   ]
   panel(g,ebony,low?8:14,low?10:22,(u,t)=>{
    const [d,w,z,h]=profile(hook,t),a=tau*u
    const ridge=1+.27*bump(sin(a),0,.22)
    return at(d,-sin(a)*w*r,(z+h*ridge*cos(a))*r)
   },true)
   // Fine raised gold line along the nail ridge.
   const spine=[]
   for(let j=0;j<=8;j++){
    const [d,,z,h]=profile(hook,.095+j*.078)
    spine.push([...at(d,0,(z-1.26*h)*r),r*.039*(1-j/8)])
   }
   sweep(g,gold,spine,5)
   if(i===2){
    for(const t of [.164,.249]){
     panel(g,gold,low?12:24,6,(u,v)=>{
      const a=tau*u,b=tau*v,h=r*(1.034+.076*cos(b))
      return at(t+.022*sin(b),-sin(a)*h,cos(a)*h*1.05)
     },true)
    }
    panel(g,ebony,low?12:24,2,(u,v)=>at(.17+.078*v,-sin(tau*u)*r*1.019,cos(tau*u)*r*1.078),true)
    const stone=mesh(g,new T.OctahedronGeometry(1,1),ruby,...at(.206,0,-r*1.26))
    stone.scale.set(.012,.021,.011)
    const rim=[]
    for(let k=0;k<=16;k++){
     const a=tau*k/16
     rim.push([...at(.206+.062*sin(a),.016*cos(a),-r*1.19),.004])
    }
    sweep(g,gold,rim,6)
    for(const side of [-1,1]){
     sweep(g,gold,[[...at(.163,-r*.83,r*.65*side),.003],[...at(.204,0,r*1.24*side),.006],[...at(.249,r*.83,r*.65*side),.003]],6,3)
    }
   }
  }
  compact(g)
 }
 pose(hand,0)
 const closed=new T.Group()
 pose(closed,1)
 for(let i=0;i<hand.children.length;i++){
  const part=hand.children[i],to=closed.children[i].geometry
  const {position,normal}=to.attributes
  part.geometry.morphAttributes.position=[position]
  part.geometry.morphAttributes.normal=[normal]
  part.updateMorphTargets()
 }
 return (cast,time)=>{
  const weight=.045+.9*cast+.04*sin(time*1.34)
  for(const part of hand.children)part.morphTargetInfluences[0]=weight
 }
}
