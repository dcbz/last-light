// World metres. The same walls drive the floor plan, movement, shooting,
// visibility and the limits of each shaft of sunlight.
export const entries=[[-8,8],[0,13],[17.62,5.94]]
export const entryNames=['West aisle','Nave','Cloister']
export const spots=[[-7,-10.5],[0,-9],[7,-10],[-7,-4],[0,-1],[7,-1],[-7,4],[0,5],[7,5],
 [0,9.5],[-4.5,-17.4],[3,-20.6],[11,-18],[16,-13.6],[18.9,-9.1],[12.8,-4],[13.47,4.6]]
export const spawns=[[0,2.1],[-7.6,-1.8],[6.6,-2.8],[2.1,-9.4],
 [13.1,-7.3],[20.3,-3.7],[-2.9,-22.6],[12.3,-21.8]]
export const names=['Nave','Cloister','Crypt']
export const sector=(x,z)=>z< -15?2:x>10?1:0
export const floors=[[-10,-15,10,15],[10,-12,23,7],[-7.5,-25,19,-15],[14,-15,18,-12]]
export const inside=(x,z)=>floors.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b)
export const walls=[],portals=[],cover=[]
function strip(x,z,X,Z,h,base=0){
 const o={x:(x+X)/2,z:(z+Z)/2,w:(Math.abs(X-x)||.64)/2,d:(Math.abs(Z-z)||.64)/2,h,base,kind:'wall'}
 walls.push(o)
}
function gate(x,z,X,Z,h,top){
 strip(x,z,X,Z,top,h)
 portals.push({x:(x+X)/2,z:(z+Z)/2,across:x!==X,width:Math.abs(X-x)||Math.abs(Z-z),h})
}
strip(-10,15,10,15,14)
for(const [a,b] of [[-15,-6.7],[-3.3,3.3],[6.7,15]])strip(10,a,10,b,14)
for(const z of [-5,5])gate(10,z-1.7,10,z+1.7,3.45,14)
for(const [a,b] of [[-10,-5.9],[-3.1,3.1],[5.9,10]])strip(a,-15,b,-15,14)
for(const x of [-4.5,4.5])gate(x-1.4,-15,x+1.4,-15,3.65,14)
// The three northern passages make a loop behind the sanctuary.
strip(-7.5,-25,-7.5,-15,6.1);strip(-7.5,-25,19,-25,6.1);strip(19,-25,19,-15,6.1)
strip(10,-15,14,-15,6.1);strip(18,-15,19,-15,6.1)
gate(14,-15,18,-15,3.6,6.1)
strip(14,-15,14,-12,5.4);strip(18,-15,18,-12,5.4)
strip(10,-12,14,-12,7);strip(18,-12,23,-12,7)
gate(14,-12,18,-12,3.6,7)
strip(23,-12,23,7,7);strip(10,7,23,7,6.4)
function add(kind,x,z,w,d,h){cover.push({kind,x,z,w:w/2,d:d/2,h})}
// Broken choir screens shelter the side chapels. The central shrine splits
// the sightline to the altar without closing the two flanking routes.
add('screen',-4,0,.85,4.15,4.5)
add('screen',-4,-10,.85,4,3.85)
add('screen',4,5,.85,4,4.25)
add('screen',4,-5,.85,4,3.7)
add('shrine',0,-4.95,3.55,1.64,3.28)
add('tomb',-6.55,10,3.5,1.41,1.56)
add('tomb',-7.6,-6.7,2.85,1.33,1.46)
add('tomb',6.8,1.95,3.3,1.5,1.68)
add('tomb',6.48,10.7,1.6,3.2,1.56)
add('tomb',-6.42,2.1,1.53,2.98,1.36)
add('tree',16.7,-2.4,3.65,3.65,1.2)
for(const x of [12.65,20.7])for(const z of [-9,-.5,2.3])add('pier',x,z,1.03,1.03,5.98)
add('grave',13.4,-6,2,1.08,1.34);add('grave',20,-6,1.38,2.6,1.56)
add('grave',18.84,2,1.05,2.62,1.52)
for(const x of [-1,7,14.65])for(const z of [-22.64,-17.35])add('pier',x,z,1.14,1.14,5.6)
add('tomb',-4.02,-20.36,3.3,1.5,1.42)
add('screen',1.08,-18.6,1.04,5.33,4.64)
add('tomb',5.48,-21.46,1.44,3.63,1.58)
add('screen',9.52,-22.65,1.18,4.37,4.65)
add('tomb',12.38,-18.64,1.48,3.11,1.4)
add('shrine',16.29,-22.2,2.48,2.25,3.54)

export function lightPath(y,z,colliders){
 const start=-9.91,fall=.128
 // A low hole reaches the paving first. Higher ones die out in the dust.
 let end=Math.min(-3.08,start+(y+.16)/fall)
 for(const c of colliders){
  const near=c.x-c.w
  if(near<=start||near>=end||Math.abs(c.z-z)>c.d+.41)continue
  const height=y-(near-start)*fall
  if(height+.43>=(c.base||0)&&height-.43<c.h)end=near
 }
 return {start,end,y,z,fall}
}
export function inLight(a,p){
 return p.x>a.start&&p.x<a.end&&Math.abs(p.z-a.z)<.68&&
  Math.abs(p.y-a.y+(p.x-a.start)*a.fall)<1.03
}
