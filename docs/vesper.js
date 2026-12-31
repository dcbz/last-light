import {columns,rows,lectern} from './routes.js'

// Milestone 1 groundwork: this file is the St. Vesper map. A building module
// exports the same fields the facade in layout.js forwards: geometry arrays plus
// the sector/floorY/annex/inLight/lightPath/inTorchlight queries.
export const name='St. Vesper', id='vesper'


// World metres. The same walls drive the floor plan, movement, shooting,
// visibility and the limits of each shaft of sunlight.
export const entries=[[-8,8],[0,13],[17.62,5.94],[31.8,5.35]]
// Walking bounds in world metres; the nav grid is derived from these at a
// half-metre cell. The west clip is a quirk of the nave floor slab running
// under the drawn west wall, so cells west of it are void.
export const extent=[-11,-39,87,17],navclip=-9.49
export const entryNames=['West aisle','Nave','Cloister','Ossuary']
export const spots=[[-7,-10.5],[0,-9],[7,-10],[-7,-4],[0,-1],[7,-1],[-7,4],[0,5],[7,5],
 [0,9.5],[-4.5,-17.4],[3,-20.6],[11,-18],[16,-13.6],[18.9,-9.1],[11.68,-4.92],[13.47,4.6],
 [26,4.6],[31.8,-3.9],[34.8,-9.3],[27.75,-15],[31.8,-22.5],[21.74,-20],[13.3,-29.25],[30.2,12.95],[41,-17.4],[44.55,-13.35],[51.5,-20.7],[41,-6.8],[53,5.1]]
export const spawns=[[0,2.1],[-7.6,-1.8],[7.85,-11.6],[37.55,-22.6],
 [14.1,-7.3],[25.3,-7.4],[-2.9,-22.6],[12.3,-21.8]]
export const names=['Nave','Cloister','Crypt','Ossuary','Bell foundry','Labyrinth','Scriptorium','Star chapel']
export const sector=(x,z)=>x>55?(z< -9?6:7):x>=39&&z< -25?4:x>=39&&z>=-10?5:x>=43?4:z< -25?3:x>12&&z>7?1:x>23||x>19&&z< -15?3:z< -15?2:x>10?1:0
export const floors=[[-10,-15,10,15],[10,-12,23,7],[-7.5,-25,19,-15],[14,-15,18,-12],
 [23,-25,39,7],[19,-22,23,-18]]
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
strip(-7.5,-25,-7.5,-15,6.1);strip(-7.5,-25,19,-25,6.1)
strip(19,-25,19,-22,6.1);gate(19,-22,19,-18,3.55,6.1);strip(19,-18,19,-15,6.1)
strip(10,-15,14,-15,6.1);strip(18,-15,19,-15,6.1)
gate(14,-15,18,-15,3.6,6.1)
strip(14,-15,14,-12,5.4);strip(18,-15,18,-12,5.4)
strip(10,-12,14,-12,7);strip(18,-12,23,-12,7)
gate(14,-12,18,-12,3.6,7)
strip(23,-12,23,-6.7,7);gate(23,-6.7,23,-4.46,3.48,7);strip(23,-4.46,23,3,7);gate(23,3,23,6,3.48,7);strip(23,6,23,7,7)
strip(10,7,14.5,7,6.4);gate(14.5,7,18,7,3.65,6.4);strip(18,7,23,7,6.4)
// The ossuary joins the two original wings. A pair of offset openings
// in each cross wall lets a hunter flank a guard or loop back under fire.
strip(19,-22,23,-22,5.7);strip(19,-18,23,-18,5.7)
strip(23,-25,23,-22,5.7);strip(23,-18,23,-12,5.7)
strip(23,-25,30.1,-25,5.7);gate(30.1,-25,33.5,-25,3.6,5.7);strip(33.5,-25,39,-25,5.7);strip(39,-25,39,-19,5.7);gate(39,-19,39,-15.8,3.65,5.7);strip(39,-15.8,39,-10.02,5.7)
gate(39,-10.02,39,-7.86,3.48,5.7);strip(39,-7.86,39,3.65,5.7)
gate(39,3.65,39,6.21,3.48,5.7);strip(39,6.21,39,7,5.7)
strip(39,-19,43,-19,5.7);strip(39,-15.8,43,-15.8,5.7)
strip(43,-24,43,-19,8);gate(43,-19,43,-15.8,4,8);strip(43,-15.8,43,-10,8)
strip(43,-24,48.05,-24,8);gate(48.05,-24,51.35,-24,3.6,8);strip(51.35,-24,55,-24,8);strip(55,-24,55,-19,8);gate(55,-19,55,-15,3.7,8);strip(55,-15,55,-10,8);strip(43,-10,47.6,-10,8)
gate(47.6,-10,50.4,-10,3.5,8);strip(50.4,-10,55,-10,8)
strip(39,-10,43,-10,5.4);strip(55,-10,55,3.6,5.4);gate(55,3.6,55,6.5,3.56,5.4);strip(55,6.5,55,7,5.4);strip(39,7,55,7,5.4)
strip(23,7,39,7,5.7)
for(const [z,a,b,c,d] of [[-4,24.1,26.6,29.85,33.75],[-15,25.95,29.55,35.35,37.95]]){
 strip(23,z,a,z,5.7);gate(a,z,b,z,3.55,5.7);strip(b,z,c,z,5.7)
 gate(c,z,d,z,3.55,5.7);strip(d,z,39,z,5.7)
}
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
cover.push({kind:'tree',x:16.7,z:-2.4,w:2.04,d:2.04,h:1.297,radius:2.04,
 sections:[[0,.24,2.04],[.24,.51,1.84],[.51,1.03,1.64],[1.03,1.297,1.82]]})
export const courtX=[12.65,20.7],courtBays=[-12,-7.25,-2.5,2.25,7]
for(const x of courtX)for(const z of courtBays.slice(1,-1))add('pier',x,z,.97,.97,5.98)
add('grave',12.76,-9.81,2,1.08,1.34);add('grave',20.53,-9.78,1.38,2.24,1.56)
add('grave',18.84,2,1.05,2.62,1.52)
export const cryptX=[-7.21,-1,7,14.65,18.75],cryptZ=[-22.64,-17.35]
for(const x of cryptX)for(const z of cryptZ)add('pier',x,z,1.08,1.08,5.6)
add('tomb',-4.02,-20.36,3.3,1.5,1.42)
add('screen',1.08,-18.6,1.04,5.33,4.64)
add('tomb',5.48,-21.46,1.44,3.63,1.58)
add('screen',9.52,-22.65,1.18,4.37,4.65)
add('tomb',12.38,-18.64,1.48,3.11,1.4)
add('shrine',16.29,-22.2,2.48,2.25,3.54)

export const ossuaryX=[28.35,35.25],ossuaryZ=[2.1,-7.3,-12.25,-19.7]
for(const x of ossuaryX)for(const z of ossuaryZ)add('pier',x,z,1.05,1.05,5.36)
add('grave',26.04,-.64,3.43,1.39,1.32)
add('grave',36.41,4.42,1.5,3.2,1.38)
add('screen',35.36,-1.56,1.05,3.13,3.82)
add('grave',25.31,-10.44,1.53,3.26,1.43)
add('tomb',31.8,-9.82,3.96,1.84,1.31)
add('grave',36.48,-10.1,1.37,3.12,1.48)
add('screen',31.46,-17.5,1.12,4.63,4.02)
add('grave',26.42,-22.78,3.43,1.39,1.51)
add('grave',34.67,-22.45,3.46,1.51,1.34)
// Each bracket is inset from the walking lane. The last two numbers
// point away from the face of the masonry.
export const sconces=[
 [22.57,2.55,-1,0],[23.36,2.36,1,0],[28.35,2.68,0,1],[35.25,2.68,0,1],
 [29.25,-3.61,0,1],[34.24,-4.39,0,-1],[23.37,-8,1,0],
 [28.35,-11.66,0,1],[38.63,-12.74,-1,0],[30.3,-14.62,0,1],
 [35.25,-19.12,0,1],[23.42,-17.48,1,0],[29.65,-24.64,0,1],
 [38.63,-22.4,-1,0],[20.85,-21.64,0,1]
]
// Only the near pool exposes a quiet player across the vault. The flames
// are ordinary fire and never enter the sunlight damage calculations.
export function inTorchlight(x,z){
 return sconces.some(([a,b,dx,dz])=>{
  const u=x-a,v=z-b
  return u*dx+v*dz>0&&(u-dx*.62)**2+(v-dz*.62)**2<10.24
 })
}
export const relic=[31.8,-9.82]
export function lightPath(y,z,colliders,start=-9.91,limit=-3.08){
 const fall=.128
 // A low hole reaches the paving first. Higher ones die out in the dust.
 let end=Math.min(limit,start+(y+.16)/fall)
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

// No stacked walkable surfaces. The two turns hide the ends of the
// stairs, while the same continuous grade drives feet and camera motion.
export const annex=(x,z)=>z< -25&&x<34?'vault':x>12&&z>7?'tower':null
const grade=t=>Math.max(0,Math.min(1,t))
export const floorY=(x,z)=>z< -25?-4.5*grade((28-x)/10):x>12&&z>7?5.04*grade((x-19)/9.6):0
export const heightAboveFloor=p=>p.y-floorY(p.x,p.z)
export const extensions=[
 [13.5,7,19,13.7],[19,9.3,28.6,13.7],[28.6,7.5,38.5,15.5],
 [28,-34,34,-25],[18,-34,28,-30],[7,-37,18,-27]
]
floors.push(...extensions,[39,-19,43,-15.8],[43,-24,55,-10],[39,-10,55,7])
// The pouring yard links the crypt stair to the bell foundry and to
// the market. The crucible masks the street exit from the stair. A
// crouched hunter can cross behind the low moulds or take the long flank.
floors.push([34,-35,55,-25],[43,-25,55,-24])
strip(34,-35,55,-35,7)
strip(34,-35,34,-32.75,5);gate(34,-32.75,34,-29.97,3.12,5);strip(34,-29.97,34,-25,5)
strip(34,-25,43,-25,5);strip(43,-25,43,-24,5)
add('crucible',43.6,-29.6,3.46,3.46,3.16)
add('mould',38.6,-27.45,3.8,1.17,1.18)
add('mould',49.1,-32.87,1.31,2.52,1.32)
spots.push([40,-32.6],[50.3,-26.1])
// Clockmakers’ Row shares the scriptorium's watch. Both entrances are
// full-width passages so a returning party can split around a rush.
floors.push([55,-37,85,-24])
strip(55,-37,55,-29.6,7.1);gate(55,-29.6,55,-25.85,3.8,7.1);strip(55,-25.85,55,-24,7.1);strip(85,-37,85,-24,7.1)
strip(55,-37,85,-37,6.6)
for(const x of [63.5,75])add('barrow',x,x===63.5?-29:-31,3.25,1.6,1.31)
for(const x of [65.5,74.5])add('clockPier',x,-36.15,1.23,1.7,12.6)
// Two routes past the shelves, with a second return via the labyrinth.
floors.push([55,-24,85,-9],[55,-9,85,7])
strip(55,-24,56.2,-24,8);gate(56.2,-24,59.8,-24,4.3,8)
strip(59.8,-24,80.2,-24,8);gate(80.2,-24,83.8,-24,4.3,8)
strip(83.8,-24,85,-24,8);strip(85,-24,85,7,9);strip(55,7,85,7,9)
strip(55,-9,62,-9,9);gate(62,-9,66,-9,4,9);strip(66,-9,78,-9,9)
gate(78,-9,82,-9,4,9);strip(82,-9,85,-9,9)
for(const x of [61,68,75,81])for(const z of [-21,-13])add('shelf',x,z,1.12,4.7,4.35)
for(const x of [60,66,74,80])for(const z of [-5,3])add('pier',x,z,1.34,1.34,9)
for(const x of [63,77])for(const z of [-3,1])add('grave',x,z,3.4,1.15,1.2)
spots.push([58,-17],[71,-17],[78,-21],[64,-9],[80,-9],[70,4],[83,-1])
for(const x of columns.slice(1,-1))for(const z of rows.slice(1,-1))add('pier',x,z,.74,.74,4.6)
cover.push(lectern)
for(const z of [-21,-13]){
 add('kiln',54,z,2,3.5,7.5)
 add('bench',47,z===-21?-20.5:-14,3,1.28,1.12)
}
export const vaultPiers=[8.84,16.16].flatMap(x=>[-35.3,-28.7].map(z=>({x,z,w:.57,d:.57,low:-4.5,h:1.05,kind:'pier'})))
export const boundaries=[
 [13.5,7,13.5,13.7],[13.5,13.7,28.6,13.7],[19,7,19,9.3],[19,9.3,28.6,9.3],
 [28.6,7.5,28.6,9.3],[28.6,13.7,28.6,15.5],[28.6,7.5,38.5,7.5],
 [38.5,7.5,38.5,15.5],[28.6,15.5,38.5,15.5],
 [28,-30,28,-25],[18,-34,34,-34],[18,-30,28,-30],
 [18,-37,18,-34],[18,-30,18,-27],[7,-37,18,-37],[7,-37,7,-27],[7,-27,18,-27]
]

// Sleeping ground packs wake at these markers, indexed by sector(). The
// wander loop and the rite packs share the table, so a building's room
// count is exactly graves.length.
export const graves=[
 [[-7.7,12.6],[2,10.4],[7.7,6.1],[-7.6,-2.8],[.2,-9.1],[7.4,-11.5],[-6.4,-12.7],[.4,3.7]],
 [[14.8,4.8],[21.3,4.7],[11.2,-4.9],[16.3,-9.9],[21,-9.9]],
 [[-5,-23.4],[.1,-17],[3.2,-22],[8.2,-19.3],[12.3,-23.5],[17.4,-17.3]],
 [[25.5,4.8],[32.7,1.1],[37,-5.8],[26.8,-12.5],[30,-21.1],[37.5,-17]],
 [[44.5,-21.8],[48.5,-11.4],[53,-11.4],[52,-22],[44.8,-11.5],[39,-26.35],[46.6,-33.7]],
 [[41,-6.8],[53,-7],[41,5.1],[53,5.1],[45,-2.1],[49,-2.1]],
 [[57,-22],[64,-12],[71,-22],[83,-12],[78,-18],[57,-34],[71,-27],[83,-34]],
 [[58,-4],[63,5],[72,-6],[83,4],[82,-4]]
].map(room=>room.map(([x,z])=>({x,z})))
// Each vampire's walking order. Stop one may carry an action beat and a
// focal point to face. The seventh entry is empty: the boss has no circuit.
export const patrols=[
 [[0,5.4],[.15,10.2,'listen',-6,9],[-1.8,9.5],[0,8.9],[0,4.8,'scent',8,5],[0,1.1,'vigil',0,-5]],
 [[-8.45,.2],[-8.49,4.3,'scent',0,5],[-6,5.75,'listen',-8,10],[-8.45,4.2],[-8.45,-.3],[-6.1,-4.8,'claws',-9,-6]],
 [[8.7,-7.45],[8.84,-.6],[8.86,3.4],[6.25,5.4,'listen',10,5],[8.82,4],[8.86,.23],[5.7,-1,'claws',0,0],[8.68,-6.86],[7.81,-11.56,'scent',5,-13]],
 // The ossuary watch checks the west end of the pouring yard, then
 // returns to the burial vault. Wait for his turn or slip past the moulds.
 [[37.41,-20.98],[31.8,-20.98,'scent',29,-20],[31.8,-31.36],
  [37.4,-31.36,'listen',44,-29.6],[31.8,-31.36],[31.8,-26.95,'claws',28.5,-27],
  [31.8,-20.98]],
 [[15.3,-6.1],[14.12,-3],[14.44,1.6,'scent',17,-2],[16.6,4.42,'listen',10,5],[14.08,2],[14.04,-4.84],[15.64,-8.91,'claws',16,-13]],
 [[25.35,-2.32],[29.1,-2.18],[31.69,1.34,'scent',31.8,6],[29.3,4.55],[25.33,4.5,'listen',20,4],[29.2,4.36],[31.81,.5],[31.8,-6.93,'claws',32,-10],[27.43,-5.59],[25.32,-7.23]],
 [[-1.4,-21.58],[-.13,-20.1],[-.14,-16.27,'listen',-4,-14],[-4.82,-17.68,'scent',-4,-21],[-1.98,-18.76],[-1.16,-21.35],[-4.83,-22.86,'vigil',-4,-20]],
 []
].map(route=>route.map(([x,z,action,fx,fz])=>({x,z,action,fx,fz})))
