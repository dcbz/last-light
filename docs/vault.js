import * as T from './three.js'
import {std} from './scene.js'
import {walls,portals,cover,floors,sconces} from './layout.js'

// The Abbessberg renderer. Where cathedral() hand-dresses St. Vesper, the
// vault assembles entirely from the building's data arrays: every wall, prop
// and torch on the tables in abbessberg.js. The cistern under the drowned
// bell-cote stands taller than the cellars around it.
const ROOMH=[4.6,4.6,4.6,4.6,4.6,7.4]
export function vault(scene){
 const stone=std(0x6f7680,.84),dark=std(0x23282e,.92),wet=std(0x3d464d,.5,.36)
 const wood=std(0x6b5236,.78),slab=std(0x8a8e94,.7)
 const colliders=[...walls,...cover].map(c=>({...c})),shutters=[],mounts=[]
 const firelight={warm:0,cold:0,direction:new T.Vector3()}
 scene.fog=new T.FogExp2(0x05080b,.052)
 scene.add(new T.HemisphereLight(0x2c3640,0x07090b,.5))
 const g=new T.Group();scene.add(g)
 const put=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z)
  o.castShadow=o.receiveShadow=true;g.add(o);return o}
 for(let i=0;i<floors.length;i++){
  const [l,t,r,b]=floors[i],w=r-l,d=b-t,x=(l+r)/2,z=(t+b)/2,h=ROOMH[i]??4.6
  put(new T.BoxGeometry(w,.32,d),wet,x,-.14,z)
  put(new T.BoxGeometry(w+1.4,.5,d+1.4),dark,x,h+.1,z)
 }
 for(const c of walls){
  const {x,z,w,d,h,base}=c
  put(new T.BoxGeometry(w*2,h-base,d*2),stone,x,(h+base)/2,z)
  if(!base)put(new T.BoxGeometry(w*2+.16,.22,d*2+.16),dark,x,.14,z)
 }
 for(const {kind,x,z,w,d,h} of cover){
  if(kind==='pier'){
   put(new T.CylinderGeometry(w*.9,w,h,12),stone,x,h/2,z)
   put(new T.BoxGeometry(w*2.6,.22,d*2.6),dark,x,h,z)
  }else put(new T.BoxGeometry(w*2,h,d*2),kind==='bench'?wood:kind==='screen'?stone:slab,x,h/2,z)
 }
 for(const {x,z,across,width} of portals)for(const s of [-1,1]){
  // Slim brass reveals mark each doorway across the salt-stained masonry.
  put(new T.BoxGeometry(across?.12:width/2,.12,across?width/2:.12),std(0xb4864a,.45,.34),
   x+(across?0:width/2*s),2.4,z+(across?width/2*s:0))
 }
 // Torchlight drives both the tracked light pool and the firelight value
 // the shaders, exposure and crackle audio read, matching cathedral.
 const torches=sconces.map(([x,z,dx,dz])=>({x:x+dx*.3,y:2.62,z:z+dz*.3,p:2.4+((x*7+z*13)%9)/6,phase:(x*3+z*5)%6.28}))
 const pool=[new T.PointLight(0xffd7a0,0,9.5),new T.PointLight(0xffd7a0,0,9.5)]
 for(const p of pool)scene.add(p)
 return {colliders,shutters,mounts,weather:()=>0,lighting:{prepare(){}},
  configureRoutes:()=>false,firelight,
  animate(t,escaped,dt,eye){
   firelight.direction.set(0,0,0);firelight.warm=firelight.cold=0
   let a=null,b=null,da=1e18,db=1e18
   for(const l of torches){
    l.power=l.p*(.979+.058*Math.sin(t*7+l.phase)+.032*Math.cos(t*19.4+l.phase))
    const dx=l.x-eye.x,dz=l.z-eye.z,dy=l.y-eye.y
    if(dx*dx+dz*dz<db){
     const d=dx*dx+dz*dz
     if(d<da){db=da;b=a;da=d;a=l}else{db=d;b=l}
     if(dx*dx+dy*dy+dz*dz<64)firelight.warm+=.6*l.power/(1.6+dx*dx+dy*dy+dz*dz)
    }
   }
   firelight.warm*=.5
   if(a&&b){
    pool[0].position.set(a.x,a.y,a.z);pool[0].intensity=a.power*3.2
    pool[1].position.set(b.x,b.y,b.z);pool[1].intensity=b.power*3.2
   }
   return .58
  }}
}
