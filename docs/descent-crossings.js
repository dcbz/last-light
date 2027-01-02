import * as T from './three.js'
import {group,mesh,box,cyl,line,lit,std,PI} from './scene.js'
import {archivolt} from './masonry.js'
import {terrain,obstacles,rooms} from './descent.js'

// All world-space meshes below join the existing shell batches. Keep
// the steps in register with the shot volumes, including on a low tier.
export function crossings(shell,kit){
 const {solid,stone,slates,blocks,flag,brass,wood,dark,light}=kit
 const flame=lit(0xffbf65),frost=lit(0x8fcfff),red=std(0x701727),ink=std(0x241824)
 for(const c of terrain){
  const r=rooms[c.i]
  if(c.kind!=='tread'||r.type===11)continue
  const {x,z,low,h,w,d}=c
  const timber=r.type===10||r.type===5
  const lip=timber?dark:r.type===13?slates:blocks
  solid(shell,timber?wood:stone,x,(h+low)/2-.025,z,w*2,h-low-.05,d*2)
  solid(shell,c.top?(timber?wood:flag):lip,x,h-.026,z,w*2+.026,.052,d*2+.026)
  if(timber||r.type===9||r.type===0){
   for(const s of [-1,1])box(shell,brass,x,h-.058,z+s*d,w*2,.022,.018)
  }
 }
 for(const c of obstacles())if(c.kind==='rail'){
  const {x,z,w,d,h,low}=c
  solid(shell,slates,x,(h+low)/2-.055,z,w*2,h-low-.11,d*2)
  solid(shell,wood,x,h-.06,z,w*2+.084,.12,d*2)
  box(shell,brass,x,h-.125,z,w*2+.04,.038,d*2)
  if(Math.abs(z-rooms[c.i].z)<.1||Math.abs(z-rooms[c.i].z)>4.3){
   solid(shell,blocks,x,h-.5,z,.33,1.28,.31)
   cyl(shell,brass,x,h+.16,z,.21,.21,.12,8)
   cyl(shell,flame,x,h+.33,z,.053,.12,.24,6)
   cyl(shell,dark,x,h+.52,z,.011,.18,.15,6)
   light(x,h+.38,z,8,4,0xffad59)
  }
 }
 for(const r of rooms)for(const a of r.spans){
  const {style,u,v,length,width,low,height,across}=a
  if(style==='windfall')continue // batched with the grove
  const cx=r.x+u,cy=r.y+low,cz=r.z+v
  const g=group(shell,cx,cy,cz),half=length/2,b=width/2
  if(across)g.rotation.y=PI/2
  if(style==='pipe'){
   // Hanging penstocks have iron collars, drop rods, copper feed lines
   // and amber seams in the hot rooms, cold running lights at the sluice.
   const cold=r.type===15
   for(const s of [-1,1]){
    const z=s*b*.5
    line(g,dark,[-half,height*.48,z],[half,height*.48,z],b*.44,b*.44,16)
    line(g,brass,[-half,height*.84,z],[half,height*.84,z],.058)
    for(let j=-3;j<=3;j++){
     const x=j*length/7
     line(g,slates,[x-.09,height*.48,z],[x+.09,height*.48,z],b*.53,b*.53,16)
     line(g,cold?frost:flame,[x-.014,height*.48,z],[x+.014,height*.48,z],b*.545,b*.545,16)
     if(j%2)cyl(g,brass,x,(8-low)/2,z,.039,.039,8-low)
    }
   }
   for(const s of [-1,1])light(cx+(across?0:s*3),cy-.2,cz+(across?s*3:0),16,6,cold?0x60dbff:0xff742e)
   continue
  }
  if(style==='henge'){
   for(let j=-3;j<=3;j++){
    const slab=solid(g,stone,j*length/7,height/2,0,length/7-.02,height+.073*Math.sin(j*3),width)
    slab.rotation.x=.041*Math.cos(j)
    for(const s of [-1,1])box(g,frost,j*length/7,.38,s*b,.14,.14,.07).rotation.z=PI/4
   }
   continue
  }
  if(style==='timber'||style==='library'||style==='market'){
   const market=style==='market',count=market?11:24
   solid(g,wood,0,height/2,0,length,height,width)
   for(let j=0;j<=count;j++){
    const x=(j/count-.5)*(length-.11)
    if(j%4===0)solid(g,dark,x,-.072,0,.14,.19,width+.15)
    for(const s of [-1,1]){
     const z=s*b
     if(!market){
      cyl(g,brass,x,height+.49,z,.036,.06,.98,6)
      if(!(j%4)){
       cyl(g,dark,x,(8-low)/2,z,.043,.043,8-low)
       box(g,brass,x,height+.96,z,.21,.21,.21).rotation.z=PI/4
      }
     }
     if(market||style==='timber'&&Math.abs(x)>4&&Math.abs(x)<5.32){
      const cloth=market?ink:red,w=length/count
      const drop=market?.26:.95
      box(g,cloth,x,-drop*.38,z,w*.97,drop,.053)
      box(g,brass,x,-drop*.86,z,w*.96,.026,.058)
     }
    }
   }
   for(const s of [-1,1]){
    solid(g,wood,0,.075,s*b,length,.29,.18)
    box(g,brass,0,.18,s*(b+.1),length,.044,.042)
    if(!market)solid(g,wood,0,height+.98,s*b,length,.1,.14)
   }
   continue
  }
  const crypt=style==='crypt'
  if(crypt){
   // Gabled end faces make the covered passage legible from either stair.
   for(const s of [-1,1]){
    const end=group(g,s*half,0,0)
    end.rotation.y=s*PI/2
    solid(end,blocks,0,.074,0,width+.38,.15,.27)
    solid(end,blocks,0,height-.04,0,width+.38,.16,.27)
    solid(end,ink,0,height*.5,.035,width-.28,.78,.087)
    for(const t of [-1,1]){
     line(end,brass,[t*(b-.15),height-.25,.088],[0,.22,.088],.043)
     line(end,blocks,[t*(b+.22),height,.04],[0,height+.78,.04],.123,.123,6)
     cyl(end,slates,t*b,height+.36,0,.011,.17,.81,6)
    }
    mesh(end,new T.TorusGeometry(.37,.056,6,24),brass,0,.66,.13)
    box(end,frost,0,.66,.15,.088,.63,.046)
    box(end,frost,0,.76,.15,.46,.082,.049)
    mesh(end,new T.OctahedronGeometry(.21),brass,0,height+.83,0).scale.y=1.8
   }
  }
  if(style==='stone'){
   for(const side of [-1,1])for(const s of [-1,1]){
    const x=s*(half-.06),z=b*side
    // The great spandrels carry the span back to the existing piers.
    line(g,slates,[x,-.92,z],[x-s*1.66,0,z],.26,.23,6)
   }
  }
  solid(g,slates,0,height/2,0,length,height,width)
  for(const side of [-1,1]){
   const z=side*b
   for(const h of [.08,height-.04])solid(g,blocks,0,h,z,length+.08,.17,.26)
   // Recessed reliquaries and pointed window mouldings above the road.
   const n=length>11?5:3,bay=length/n
   for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*bay
    solid(g,ink,x,height*.49,z,bay*.86,height*.64,.044)
    for(const sign of [-1,1]){
     const x0=x+sign*bay*.42
     solid(g,blocks,x0,height*.49,z,.16,height*.87,.34)
     line(g,brass,[x0,height*.19,z+side*.05],[x,height*.79,z+side*.05],.045)
    }
    const face=side*(b+.084)
    const gem=mesh(g,new T.OctahedronGeometry(.163),crypt?frost:flame,x,height*.51,face)
    gem.scale.y=1.49
    if(!crypt)archivolt(g,slates,x-bay*.47,height,z,x+bay*.47,z,1.82,.13)
   }
   if(crypt){
    for(const s of [-1,1]){
     const x=s*(half-.35)
     solid(g,stone,x,-low/2,z,.56,low,.56)
     for(const y of [-low+.19,-low+.49,-.21])solid(g,blocks,x,y,z,.688,.23,.688)
     for(const y of [-low+.41,-.42])box(g,brass,x,y,z,.62,.049,.62)
     for(const sign of [-1,1])cyl(g,slates,x+sign*.23,-low/2,z+side*.25,.104,.14,low-.61,8)
     line(g,blocks,[x,-.57,z],[x-s*.97,-.059,z],.12,.2,6)
    }
    archivolt(g,blocks,-half+.35,-.49,z,half-.35,z,.44,.094)
    continue
   }
   for(const s of [-1,1]){
    const u=s*(half-.3)
    solid(g,stone,u,-.45,z,.55,1.08,.51)
    line(g,blocks,[u,-.97,z],[u-s*1.68,0,z],.19,.22,6)
   }
  }
  for(const s of [-1,1]){
   const x=s*length*.24
   for(const z of [-b*.8,0,b*.8])solid(g,blocks,x,-.079,z,.29,.18,b*.8)
   light(cx+(across?0:x),cy-.27,cz+(across?x:0),14,5,crypt?0x91cdff:0xffbd70)
  }
 }
}
