// Abbessberg Vault — the second grounds (milestone 1, in progress).
// A flooded salt cellar beneath a drowned nunnery: six flat vaulted rooms,
// no stairs, no annex. Walls, doors and props follow the exact shapes the
// wings renderer already understands so the eventual scene pass needs no
// new geometry kinds. The wheel, the canoness, the bell-cote shaft and the
// Abbess herself live in vault-rites.js.
export const name='Abbessberg Vault', id='abbessberg', playable=true
export const entries=[[-2.2,-.6],[3.2,-28],[42.4,-9.2]]
export const entryNames=['South grate','Flood stair','Bell-cote stair']
export const names=['Vestibule','Great vault','Tide hall','Undercroft','Salt cellar','Cistern']
// Everything is on one floor plane until the vault gets its own levels.
export const floorY=()=>0
export const annex=()=>null
export const heightAboveFloor=p=>p.y
export const sectors=6
export const inside=(x,z)=>floors.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b)
export const sector=(x,z)=>x>=38&&z<-8&&z>-30?5:x>20?z<-14?4:2:x>=2?z<-24?3:1:0
// Walking bounds including wall thickness; the nav grid derives from this.
// Cell bounds on the same half-metre nav grid the engine derives from extent.
export const extent=[-9,-33,47,2.5],navclip=-1e9
export const walls=[],portals=[],cover=[]
function strip(x,z,X,Z,h,base=0){
 walls.push({x:(x+X)/2,z:(z+Z)/2,w:(Math.abs(X-x)||.64)/2,d:(Math.abs(Z-z)||.64)/2,h,base,kind:'wall'})
}
function gate(x,z,X,Z,h,top=4.6){
 strip(x,z,X,Z,top,h)
 portals.push({x:(x+X)/2,z:(z+Z)/2,across:x!==X,width:Math.abs(X-x)||Math.abs(Z-z),h})
}
// Vestibule: the south door is the only way in from this side of the wall.
strip(-8,-2,-3.6,-2,4.6);gate(-3.6,-2,-.8,-2,3.5);strip(-.8,-2,2,-2,4.6)
strip(-8,-2,-8,2,4.6);strip(-8,2,2,2,4.6)
strip(2,-2,2,-1.6,4.6);gate(2,-1.6,2,1.6,3.5);strip(2,1.6,2,2,4.6)
// Great vault: pier aisles run north–south between the vestibule door
// and the two southern passages.
strip(2,2,20,2,4.6);strip(2,-24,2,-2,4.6)
strip(20,-14,20,-6.8,4.6);gate(20,-6.8,20,-4,3.5);strip(20,-4,20,2,4.6)
strip(2,-24,10.2,-24,4.6);gate(10.2,-24,13,-24,3.5);strip(13,-24,20,-24,4.6)
strip(20,-24,20,-14,4.6)
// Tide hall and its drowned pews.
strip(20,2,38,2,4.6);strip(38,-14,38,2,4.6)
strip(20,-14,26.8,-14,4.6);gate(26.8,-14,29.6,-14,3.5);strip(29.6,-14,38,-14,4.6)
// Undercroft: a low gallery behind the vault.
strip(2,-32,2,-24,4.6);strip(2,-32,20,-32,4.6)
strip(20,-32,20,-29.4,4.6);gate(20,-29.4,20,-26.6,3.5);strip(20,-26.6,20,-24,4.6)
// Salt cellar: stacked crates between the gallery and the cistern wall.
strip(20,-32,38,-32,4.6)
strip(38,-32,38,-30,4.6)
strip(38,-30,38,-22.4,7.4);gate(38,-22.4,38,-19.6,3.5,7.4);strip(38,-19.6,38,-14,7.4)
// Cistern: the tall room under the drowned bell-cote, lit by the shaft.
strip(38,-8,46,-8,7.4);strip(46,-30,46,-8,7.4);strip(38,-30,46,-30,7.4)
function add(kind,x,z,w,d,h){cover.push({kind,x,z,w:w/2,d:d/2,h})}
for(const x of [7,15])for(const z of [-21,-16,-11,-6,-1])add('pier',x,z,.85,.85,4.5)
add('shrine',11,-.4,2.8,1.4,2.9)
add('screen',5.95,-13,.9,4.4,3.8)
add('bench',26,-3.5,2.8,1.1,1.05)
add('bench',32,-3.5,2.8,1.1,1.05)
add('bench',35,-10,1.1,2.8,1.05)
add('bench',22.5,-27.5,2.2,1.2,1.2)
add('bench',22.5,-16.5,2.2,1.2,1.2)
add('bench',33,-21,1.4,3.4,1.2)
add('bench',29,-28.5,3,1.2,1.2)
add('bench',36.5,-28.5,1.2,2.4,1.2)
add('grave',11,-30.8,2.6,1.2,1.4)
add('grave',5.5,-25.3,1.4,2.4,1.4)
add('screen',42,-24,.9,3.2,3.6)
export const spots=[[-6.5,-1.15],[-1.2,1],[.5,-1],[3.2,-5],[3.2,-17],[11,-2.5],[11,-11.5],
 [18.5,-5],[18.5,-20],[11,-20.5],[4.5,-22.8],[22.5,-6],[28,-3.5],[34,-6],[36.5,-12],
 [21.5,-12.5],[31,1.3],[4,-26.5],[16,-25.3],[13,-30.9],[25,-16.8],[29.5,-20],[35.5,-25],
 [23,-30.6],[33.5,-30.5],[36,-16.5],[22.5,-24],[39.5,-11],[44,-13.5],[40.5,-28.5],[44,-28]]
export const spawns=[[-3,-.5],[7,-20],[29,-4],[11,-29],[29,-22],[42,-18],[16,-2]]
export const courtX=[],courtBays=[],cryptX=[],cryptZ=[],ossuaryX=[],ossuaryZ=[]
export const extensions=[],vaultPiers=[],boundaries=[]
export const sconces=[
 [2.7,-12,1,0],[11,1.6,0,-1],[19.3,-6,-1,0],[24,1.6,0,-1],[34,1.6,0,-1],
 [20.7,-12,1,0],[37.3,-6,-1,0],[11,-24.7,0,1],[20.7,-28,1,0],[37.3,-26,-1,0],
 [42,-8.7,0,-1],[45.3,-14,-1,0],[45.3,-24,-1,0]
]
export function inTorchlight(x,z){
 return sconces.some(([a,b,dx,dz])=>{
  const u=x-a,v=z-b
  return u*dx+v*dz>0&&(u-dx*.62)**2+(v-dz*.62)**2<10.24
 })
}
// The bell-cote shaft stands closed until both sigils break. The beam is a
// column over the cistern drain: lightPath keeps the west→east beam shape so
// daylight and the field map read it like any other shaft.
let shaftOpen=false
export function openShaft(v){shaftOpen=!!v}
export const isOpen=()=>shaftOpen
export function lightPath(){
 return shaftOpen?{start:40.9,end:43.1,y:1.05,z:-16,fall:0}:{start:-999,end:-999.1,y:0,z:0,fall:0}
}
export function inLight(a,p){
 return shaftOpen&&a.start>39&&p.x>a.start-.42&&p.x<a.end+.42&&
  Math.abs(p.z-a.z)<1.25&&p.y-a.y<2.05
}
export const relic=[42,-16]
export const floors=[[-8,-2,2,2],[2,-24,20,2],[20,-14,38,2],[2,-32,20,-24],
 [20,-32,38,-14],[38,-30,46,-8]]
// Sleeper markers per room, walked in order by the rite packs and wander.
export const graves=[
 [[-6,-.6],[-1.5,-.9],[-6.5,1],[-3.4,1]],
 [[4.5,-2.5],[4.5,-9],[4.5,-15.5],[4.5,-21.5],[11.5,-22],[17.5,-3.5]],
 [[22.5,-1],[28,-9],[34,-2.5],[36,-12.5],[31,1.2],[23.5,-12.5]],
 [[4,-30.8],[16,-26.5],[8.8,-29],[17.5,-27]],
 [[22,-19],[35,-17.5],[26.5,-24],[33.5,-30.5],[22.5,-25]],
 [[40,-11],[44,-21],[42.5,-28],[40.5,-21.5]]
].map(room=>room.map(([x,z])=>({x,z})))
// Seven wardens walk; the vault keeps the eighth slot for its lord.
export const patrols=[
 [[11,-2.6],[11,-7],[9.5,-12],[11,-18],[12.5,-21.5],[11,-22.8,'listen',7,-16],[8.5,-3,'scent',11,-6],[13,-1,'vigil',15,-1]],
 [[-6,0],[-3,0],[1,0],[3.2,0],[5,0,'scent',4.5,-3],[3.5,-1.5],[-1.5,1],[-6,1.2]],
 [[36,-13],[36,-7],[31,.5],[24,-2],[21.5,-4,'claws',26,-11],[27,-12.5],[33,-12.5],[36,-10,'vigil',33,-13]],
 [[4,-26],[10,-25.3],[16,-26],[17,-29.5],[13.5,-30.9],[8.8,-30.8],[4,-29,'vigil',2,-28]],
 [[22,-15.5],[22,-22],[26.5,-25.5,'claws',33,-21],[28,-30.5],[34,-30.6],[36.5,-16],[33,-16,'scent',24,-17],[26,-15.6]],
 [[40,-10.5],[44,-10],[44.5,-16],[43,-21.5,'vigil',42,-24],[44,-27],[40,-28.5],[39.3,-16,'claws',42,-12],[40,-13]],
 [[29,-4],[26,-7,'scent',21,-4],[22,-10],[25,-12.9],[28,-14],[31,-16.5,'listen',28,-19],[34,-12.85],[31,-6]],
 []
].map(route=>route.map(([x,z,action,fx,fz])=>({x,z,action,fx,fz})))
