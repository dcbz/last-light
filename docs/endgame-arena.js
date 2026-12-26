

// The Ninth Choir's hall: DATA ONLY (the renderer lives in endgame-hall.js,
// so layout.js can import this module without the scene.js evaluation chain).
// One colossal arena for the campaign capstone. The
// data arrays mirror the abbessberg building-module shape
// (walls/cover/floors/portals/sconces + inside/sector), registered in
// layout.js per the coordinator's graduation ruling. The renderer joins
// the same lighting pipeline the item-7 gate demands: atlas materials, the
// ten-lamp budget, and illumination() so the aerial pass never samples an
// unbound field.
export const name='The Ninth Choir',id='choir',playable=true
export const entries=[[0,18],[-20,18],[20,18]]
export const entryNames=['Narthex door','West transept door','East transept door']
export const names=['Nave','Chancel','West aisle','East aisle','South transept']
// The dais is a step, not a wall: the choir's only raised deck, and the
// lord's platform. Anything that walks on it follows this line; nothing is
// stopped by it, so the chancel graves stay open ground.
export const dais=[-4,-21,4,-17]
export const floorY=(x,z)=>x>=dais[0]&&x<=dais[2]&&z>=dais[1]&&z<=dais[3]?.85:0
export const annex=()=>null
export const heightAboveFloor=p=>p.y-floorY(p.x,p.z)
export const sectors=5
export const navclip=-1e9
export const courtX=[],courtBays=[],cryptX=[],cryptZ=[],ossuaryX=[],ossuaryZ=[]
export const extensions=[],vaultPiers=[],boundaries=[],relic=[0,-18]
export const patrols=[
 [[0,-12],[0,-6],[0,0],[0,6],[0,12,'vigil',0,-18]],
 [[-6,-10],[-6,-2],[-6,6],[-2,10],[-6,-10]],
 // The two aisle walkers each hand over to the transept, so both ends of
 // the hall are watched by both routes.
 [[-22,-18],[-22,-6],[-22,6],[-20,14],[-10,18],[0,17]],
 [[22,-18],[22,-6],[22,8],[20,14],[10,18],[0,17]],
 [[-24,18],[-10,18],[0,18],[12,18],[24,18]],
 [[-20,-10],[-16,0],[-12,8],[-6,-4],[2,-8]],
 [[-8,-18],[-4,-19],[4,-19],[8,-18],[14,-16],[20,-12]],
 [],
].map(route=>route.map(([x,z,action,fx,fz])=>({x,z,action,fx,fz})))
export const inLight=()=>false
export const lightPath=()=>1
export function inTorchlight(x,z){
 return sconces.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<9)
}
let gateOpen=false
export function setOpen(v){gateOpen=!!v}
export const isOpen=()=>gateOpen
export const extent=[-30,-24,30,24]
export const walls=[],portals=[],cover=[]
function strip(x,z,X,Z,h,base=0){
 walls.push({x:(x+X)/2,z:(z+Z)/2,w:(Math.abs(X-x)||.64)/2,d:(Math.abs(Z-z)||.64)/2,h,base,kind:'wall'})
}
function gate(x,z,X,Z,h,top=7.4){
 strip(x,z,X,Z,top,h)
 portals.push({x:(x+X)/2,z:(z+Z)/2,across:x!==X,width:Math.abs(X-x)||Math.abs(Z-z),h})
}
export const floors=[
 [-12,-14,12,14], // nave
 [-12,-22,12,-14], // chancel (boss dais)
 [-28,-22,-12,14], // west aisle
 [12,-22,28,14], // east aisle
 [-28,14,28,22], // south transept
]
// Outer shell: the hall reads as one volume; the walls are skirt boxes.
strip(-30,-24,-28,-22,9);strip(-28,-22,-12,-22,9);strip(-12,-24,12,-24,9)
strip(12,-22,28,-22,9);strip(28,-24,30,-22,9)
strip(-30,22,30,24,9)
strip(-30,-24,-28,22,9);strip(28,-24,30,22,9)
strip(-30,-24,-30,-22,9);strip(30,-24,30,-22,9)
// Narthex doors (south wall of the transept) and the transept screen.
strip(-12,14,-4.5,14,7.4);gate(-4.5,14,4.5,14,5.5);strip(4.5,14,12,14,7.4)
// Nave arcades: two-storey openings between the nave and each aisle.
for(const[x0,x1] of [[-12,-6.5],[-6.5,-1],[-1,4.5],[4.5,9.5],[9.5,12]])gate(x0,-8,x1,-8,6)
for(const[x0,x1] of [[-12,-6.5],[-6.5,-1],[-1,4.5],[4.5,9.5],[9.5,12]])gate(x0,8,x1,8,6)
// Chancel: the choir screen at the north, low doors east and west.
strip(-12,-14,-3.5,-14,7.4);gate(-3.5,-14,3.5,-14,5.5);strip(3.5,-14,12,-14,7.4)
strip(-12,-22,-12,-18,7.4);gate(-12,-18,-12,-16,4);strip(-12,-16,-12,-14,7.4)
strip(12,-22,12,-18,7.4);gate(12,-18,12,-16,4);strip(12,-16,12,-14,7.4)
// Aisle partitions from the transept.
strip(-28,14,-22,14,7.4);gate(-22,14,-16,14,4.5);strip(-16,14,-12,14,7.4)
strip(12,14,16,14,7.4);gate(16,14,22,14,4.5);strip(22,14,28,14,7.4)
// Cover: the pier ring the boss circles, the dais, and confessionals.
let pierId=0
for(const x of [-9,9])for(let z=-12;z<=12;z+=6)
 if(Math.abs(z)>3)cover.push({kind:'pier',x,z,w:.9,d:.9,h:6.8,pier:++pierId})
cover.push({kind:'dais',x:0,z:-19,w:4,d:2,h:.85,floor:true})
// Confessionals are boxes a man kneels in, not chapels: two metres wide,
// just over three deep, so the aisle grave fields beside them stay open ground.
for(const[x,z] of [[-20,-18],[20,-18],[-20,6],[20,6]])cover.push({kind:'confessional',x,z,w:1.1,d:1.6,h:3.2})
for(const[x,z] of [[-17,2],[17,2],[-6,19],[6,19]])cover.push({kind:'crate',x,z,w:1.2,d:.9,h:1.7})
export const sconces=[
 [-11.6,-6,1,0],[-11.6,6,1,0],[11.6,-6,-1,0],[11.6,6,-1,0],
 [-8,-13.8,0,-1],[8,-13.8,0,-1],[0,-21.8,0,1],
 [-27,-16,1,0],[27,-16,-1,0],[-27,10,1,0],[27,10,-1,0],[0,13.9,0,1],
]
export const inside=(x,z)=>floors.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b)
export const sector=(x,z)=>z>14?4:x<-12?2:x>12?3:z<-14?1:0
export const graves=[
 // Two-head doctrine: every seat's resting spot lies within one room of a
 // grave field, so the swarm flanks a pair instead of mobbing one hunter.
 // Sites stand clear of the furniture — the harness checks that, because a
 // thrall birthed inside a confessional never gets out of it.
 [[-6,-10],[6,-10],[0,-4],[-7,5],[7,5]], // nave
 [[-4,-20],[4,-20]], // chancel: the lord's own ground stays thin
 [[-25,-19],[-15,-14],[-25,-6],[-20,-11],[-24,12]], // west aisle
 [[25,-19],[15,-14],[25,-6],[20,-11],[24,12]], // east aisle
 [[-16,18],[0,19],[16,18],[-24,17],[24,17]], // transept
].map(room=>room.map(([x,z])=>({x,z})))
// Phase III's choir screen and the two aisle mouths it shuts. Half-extent
// footprints, so game.js's reshape() can drop them into the live collider
// list; endgame-hall renders them hidden in place and the mission reveals
// the mesh with the same index.
export const seals=[
 {kind:'screen',x:-12,z:-17,w:.45,d:1.15,h:4.6}, // west chancel door
 {kind:'screen',x:12,z:-17,w:.45,d:1.15,h:4.6}, // east chancel door
 {kind:'screen',x:-19,z:14,w:3.1,d:.4,h:5.2}, // west aisle mouth
 {kind:'screen',x:19,z:14,w:3.1,d:.4,h:5.2}, // east aisle mouth
]
export const spawns=[[0,12],[-12,18],[12,18],[-20,-10],[20,-10],[-6,12],[6,12],[0,-12]]
export const spots=[]
