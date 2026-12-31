// Abbessberg Vault, the flooded cloister below the nunnery. The high walks
// and choir sanctuary stay dry above the flooded lower aisles.
export const name='Abbessberg Vault', id='abbessberg', playable=true
export const entries=[[-2.2,-.6],[3.2,-28],[42.4,-9.2],[11,-2.6]]
export const entryNames=['South grate','Flood stair','Bell-cote stair','Great aisle']
export const greatAisle=3
export const names=['Vestibule','Great vault','Tide hall','Undercroft','Salt cellar','Cistern','Pump house','Sunken choir','Thornwood']
export const heights=[5,10,7.5,4.8,7.5,10,7.5,10,0,6.45]
// Look through the arch on arrival, including both west entrances.
export const entryYaw=[-1.65,-Math.PI/2,.035,0]
// Half-extents at the waterline. Walking follows the pitch line through
// the middle of each tread so the camera does not jump at every riser.
// The visible nosings and bullet impacts use the same steps.
export const terraces=[
 {x:11,z:-12,w:3.12,d:8.6,n:7,run:.28,rise:.15},
 {x:29,z:-22,w:5.15,d:5.15,n:6,run:.35,rise:.15},
 {x:29.75,z:27.8,w:6.55,d:8.6,n:8,run:.32,rise:.16},
 {x:48,z:28.4,w:7.45,d:4.84,n:6,run:.36,rise:.15}
]
// All open doorways communicate, so depth changes with the bed. The
// pressure plates and the mill crossing must stand above the highest wave.
export const floodLevel=.395
export const lockPlates=[[48,7],[54,14],[48,21]]
// The forest sits on the raised bank beyond the two flooded arches.
export const inWood=(x,z)=>x<2&&x>=-26&&z< -2&&z>=-24
export const woodBank={x:-12,z:-13,w:13.08,d:10.08,n:4,run:.35,rise:.17}
const crossings=[
 woodBank,
 // An elevated cut between the bell stair and the hoist. The flat shelf
 // at the crest gives a view through both gates. Both flanks stay wet.
 {x:44.5,z:-3,w:4.45,d:3.8,n:9,run:.30,rise:.18},
 {x:23.91,z:-5.67,w:1.92,d:1.76,n:3,run:.22,rise:.18},
 ...lockPlates.map(([x,z])=>({x,z,w:2.32,d:2.25,n:3,run:.24,rise:.18})),
 // Low landings still wash over, unlike the sanctuary and rescue treads.
 {x:10.4,z:-28,w:3.7,d:1.78,n:2,run:.36,rise:.15},
 {x:10.8,z:12.5,w:4.15,d:1.64,n:2,run:.34,rise:.14}
]
export const treads=[...terraces,...crossings].flatMap(({x,z,w,d,n,run,rise})=>
 Array.from({length:n},(_,i)=>({x,z,w:w-i*run,d:d-i*run,h:(i+1)*rise,rise})))
function grade(a,x,z){
 const inset=Math.min(a.w-Math.abs(x-a.x),a.d-Math.abs(z-a.z))
 return inset<=-a.run*.5?0:Math.min(a.n,inset/a.run+.5)*a.rise
}
export function floorY(x,z){
 const h=grade(terraces[z<2?x<20?0:1:x<38?2:3],x,z)
 if(h)return h
 for(const a of crossings)if(Math.abs(x-a.x)<a.w+a.run*.5&&Math.abs(z-a.z)<a.d+a.run*.5)return grade(a,x,z)
 return 0
}
export const annex=()=>null
export const heightAboveFloor=p=>p.y-floorY(p.x,p.z)
export const sectors=9
export const inside=(x,z)=>floors.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b)
export const sector=(x,z)=>inWood(x,z)?8:z>2?(x<20?6:7):x>=38&&z>-30?5:x>20?z<-14?4:2:x>=2?z<-24?3:1:0
// Walking bounds including wall thickness; the nav grid derives from this.
// Cell bounds on the same half-metre nav grid the engine derives from extent.
export const extent=[-27,-33,59,32],navclip=-1e9
export const walls=[],portals=[],cover=[]
function strip(x,z,X,Z,h,base=0){
 walls.push({x:(x+X)/2,z:(z+Z)/2,w:(Math.abs(X-x)||.64)/2,d:(Math.abs(Z-z)||.64)/2,h,base,kind:'wall'})
}
function gate(x,z,X,Z,top){
 strip(x,z,X,Z,top,3.5)
 portals.push({x:(x+X)/2,z:(z+Z)/2,across:x!==X,width:Math.abs(X-x)||Math.abs(Z-z),h:3.5})
}
const [porch,nave,tide,crypt,salt,tower]=heights
// South grate and return altar.
strip(-8,-2,-3.6,-2,porch);gate(-3.6,-2,-.8,-2,porch);strip(-.8,-2,2,-2,porch)
strip(-8,-2,-8,2,porch);strip(-8,2,2,2,porch)
strip(2,-2,2,-1.6,nave);gate(2,-1.6,2,1.6,nave);strip(2,1.6,2,2,nave)
// The north aisle opens straight into the cellar. Approach the Abbess
// through the crypt for cover, or cross the exposed nave for speed.
strip(2,2,4,2,nave);gate(4,2,7.4,2,nave);strip(7.4,2,20,2,nave);strip(2,-24,2,-10.25,nave)
gate(2,-10.25,2,-6.55,nave);strip(2,-6.55,2,-2,nave)
strip(-26,-24,2,-24,1.74);strip(-26,-24,-26,-2,1.81);strip(-26,-2,-8,-2,1.62)
strip(20,-24,20,-19.8,nave);gate(20,-19.8,20,-16.8,nave)
strip(20,-16.8,20,-6.8,nave);gate(20,-6.8,20,-4,nave);strip(20,-4,20,2,nave)
strip(2,-24,10.2,-24,nave);gate(10.2,-24,13,-24,nave);strip(13,-24,20,-24,nave)
// A second entrance to the bell-cote lets a hunter circle back through
// the sluice hall after opening the shaft.
strip(20,2,28,2,tide);gate(28,2,32,2,tide);strip(32,2,38,2,tide)
strip(2,2,2,30,tide);strip(2,30,58,30,nave)
// Mercy Lock forms a circuit through the eastern side of the choir.
// It shares the choir's sector, flood sheet and acoustic volume.
strip(38,2,46.1,2,nave);gate(46.1,2,49.9,2,nave);strip(49.9,2,58,2,nave);strip(58,2,58,30,nave)
strip(38,2,38,3.2,nave);gate(38,3.2,38,6.8,nave)
strip(38,6.8,38,21.2,nave);gate(38,21.2,38,24.8,nave)
strip(38,24.8,38,30,nave)
strip(20,2,20,7,nave);gate(20,7,20,11,nave);strip(20,11,20,23,nave)
gate(20,23,20,27,nave);strip(20,27,20,30,nave)
for(const [a,b] of [[2,9],[13,20],[23,29],[33,38]])strip(a,16,b,16,4.2)
strip(38,-14,38,-12.4,tower);gate(38,-12.4,38,-9.6,tower);strip(38,-9.6,38,-8,tower)
strip(38,-8,38,2,tide)
strip(20,-14,26.8,-14,tide);gate(26.8,-14,29.6,-14,tide);strip(29.6,-14,38,-14,tide)
strip(2,-32,2,-24,crypt);strip(2,-32,20,-32,crypt)
strip(20,-32,20,-29.4,salt);gate(20,-29.4,20,-26.6,salt);strip(20,-26.6,20,-24,salt)
strip(20,-32,38,-32,salt);strip(38,-32,38,-30,salt)
strip(38,-30,38,-22.4,tower);gate(38,-22.4,38,-19.6,tower);strip(38,-19.6,38,-14,tower)
strip(38,-8,40.55,-8,tower);gate(40.55,-8,43.45,-8,tower);strip(43.45,-8,46,-8,tower)
strip(46,-8,51,-8,6.45);strip(51,-8,51,2,6.45)
strip(46,-30,46,-8,tower);strip(38,-30,46,-30,tower)
function add(kind,x,z,w,d,h){cover.push({kind,x,z,w:w/2,d:d/2,h:h+floorY(x,z)})}
for(const x of [7,15])for(const z of [-21,-16,-11,-6,-1])add('pier',x,z,.85,.85,5.1)
add('shrine',11,-.4,2.8,1.4,2.9)
add('screen',5.95,-13,.9,4.4,3.8)
add('mill',24,-13.1,4.6,.86,5.4)
add('bench',26,-3.5,2.8,1.1,1.05)
add('bench',32,-3.5,2.8,1.1,1.05)
add('bench',35,-10,1.1,2.8,1.05)
add('bench',22.5,-27.5,2.2,1.2,1.2)
add('bench',22.5,-16.5,2.2,1.2,1.2)
add('bench',34.7,-21,1.4,3.4,1.2)
add('bench',29,-28.5,3,1.2,1.2)
add('bench',36.5,-28.5,1.2,2.4,1.2)
add('grave',11,-30.8,2.6,1.2,1.4)
add('grave',5.5,-25.3,1.4,2.4,1.4)
add('altar',11.5,-21.9,1.65,.85,1)
for(const z of [8,23]){
 for(const x of [6,16,25,34])add('pier',x,z,1.28,1.28,x<20?7.5:10)
 add('mill',11,z,4.6,1.12,5.4)
}
for(const z of [6,10,18,24])for(const x of [27.5,32])add('bench',x,z,3,1,1.2)
// The fixed grate and guide rails occupy the full shaft, even as the
// cradle rises. The paired overflow races are bounded by chest-high weirs.
add('lift',48,14,4.4,4.4,10)
add('anvil',41.8,14,1,1.4,1.04)
for(const x of [43,53])for(const z of [10.5,17.5])add('pier',x,z,1.25,1.25,10)
for(const z of [6,22])add('weir',56.8,z,1.75,4.7,1.18)
add('governor',43.48,-3.48,1.22,1.16,3.32)
add('pier',39.18,-3,1.04,1.04,6.45)
add('pier',49.11,-5.14,1.04,1.04,6.45)
add('screen',42,-24,.9,3.2,3.6)
// Stone faces, firing lanes and trunk collisions use the same footprints
// as the art. The centre stays open for crossing fire and a western flank.
export const blinds=[[-7.4,-9],[-13.4,-17.4],[-19,-10.6]]
export const pines=[
 [-3.2,-6.1,.41],[-4.2,-12,.54],[-2,-15,.39],[-1,-19.3,.53],[-5,-20,.37],
 [-8.1,-15.8,.43],[-10.9,-20.4,.45],[-15.8,-21,.41],[-19.2,-19.4,.61],
 [-21,-18,.39],[-23,-15.6,.44],[-22.3,-8,.48],[-22.9,-5.1,.52],
 [-17.6,-5.3,.43],[-15,-6.4,.34],[-9,-4.8,.62],[-11.4,-8.2,.36],
 [-16,-13.4,.46],[-17.6,-16.3,.31],[-6.3,-17.9,.31]]
for(const [x,z,r] of pines)add('tree',x,z,r*2,r*2,9.6)
for(const [x,z] of blinds)add('menhir',x,z,1.04,2.22,2.84)
for(const [x,z,w,d] of [[-5.8,-5.1,1,2.36],[-7,-13.7,2.6,1],[-14,-9.8,2.5,.94],[-19.1,-15.1,2.4,1]])
 add('ruin',x,z,w,d,1.15)
export const spots=[[-6.5,-1.15],[-1.2,1],[.5,-1],[3.2,-5],[3.2,-17],[9,-6.8],[11,-11.5],
 [18.5,-5],[18.5,-20],[11,-20.5],[4.5,-22.8],[21.5,-5.1],[28,-3.5],[34,-6],[36.5,-12],
 [21.5,-11.8],[31,1.3],[4,-26.5],[16,-25.3],[13,-30.9],[25,-16.8],[29.5,-20],[35.5,-25],
 [23,-30.6],[33.5,-30.5],[34.5,-18.1],[22.5,-24],[39.5,-11],[44,-13.5],[40.5,-28.5],[44,-28],[5,4],[10,13],[11,19],[16,27],[20,9],[20,25],[30,13],[32,27],
 [41,5],[50,7],[55,12],[51,20],[44,24],[52,27]]
export const spawns=[[10,-14],[-6,1],[30,-7],[14,-29],[26,-22],[44,-20],[16,-2]]
export const courtX=[],courtBays=[],cryptX=[],cryptZ=[],ossuaryX=[],ossuaryZ=[]
export const extensions=[],vaultPiers=[],boundaries=[]
export const sconces=[
 [-4.4,-1.47,0,1],[.4,1.47,0,-1],
 [2.5,-10.95,1,0],[3.25,1.5,0,-1],[17.5,1.5,0,-1],[19.5,-8,-1,0],
 [8.8,-23.5,0,1],[14.4,-23.5,0,1],
 [22.4,1.5,0,-1],[32.87,1.5,0,-1],[20.5,-10,1,0],[37.5,-6,-1,0],
 [4.5,-24.5,0,-1],[16,-24.5,0,-1],[11,-31.5,0,1],
 [20.5,-25,1,0],[37.5,-26,-1,0],[26,-14.5,0,-1],[30,-31.5,0,1],
 [45.24,-8.5,0,-1],[45.5,-13,-1,0],[45.5,-25,-1,0],[38.5,-18,1,0],
 [2.5,8,1,0],[2.5,24,1,0],[13,29.5,0,-1],[19.5,14,-1,0],[11,2.5,0,1],
 [20.5,20,1,0],[37.5,25,-1,0],[37.5,8,-1,0],[30,29.5,0,-1],[25,2.5,0,1],
 [38.5,-6,1,0],[50.5,-1,-1,0],[38.5,8,1,0],[38.5,20,1,0],[43,2.5,0,1],[53,2.5,0,1],[57.5,14,-1,0],[45,29.5,0,-1],[53,29.5,0,-1]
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
export const inShaft=p=>Math.abs(p.x-42)<1.2&&Math.abs(p.z+16)<1.2
export const relic=[42,-16]
export const floors=[[-8,-2,2,2],[2,-24,20,2],[20,-14,38,2],[2,-32,20,-24],
 [20,-32,38,-14],[38,-30,46,-8],[2,2,20,30],[20,2,58,30],[-26,-24,2,-2],[38,-8,51,2]]
// Sleeper markers per room, walked in order by the rite packs and wander.
export const graves=[
 [[-6,-.6],[-1.5,-.9],[-6.5,1],[-3.4,1]],
 [[4.5,-2.5],[4.5,-9],[4.5,-15.5],[4.5,-21.5],[12.8,-21.7],[17.5,-3.5]],
 [[22.5,-1],[28,-9],[34,-2.5],[36,-12.5],[31,1.2],[23.5,-11.6]],
 [[4,-30.8],[16,-26.5],[8.8,-29],[17.5,-27]],
 [[22,-19],[35,-17.5],[26.5,-24],[33.5,-30.5],[22.5,-25]],
 [[40,-11],[44,-21],[42.5,-28],[40.5,-21.5]],
 [[4,6],[18,6],[8,13],[11,19],[4,26],[18,28]],
 [[23,4],[36,5],[22,13],[35,19],[23,27],[36,27],[41,8],[55,9],[40,24],[54,28]],
 [[-5,-10],[-12,-12],[-21,-13],[-11,-16]]
].map(room=>room.map(([x,z])=>({x,z})))
// Seven wardens walk; the vault keeps the eighth slot for its lord.
export const patrols=[
 [[11,-2.6],[11,-7],[9.5,-12],[11,-18],[12.5,-21.5],[11,-22.95,'listen',7,-16],[8.5,-3,'scent',11,-6],[13,-1,'vigil',15,-1]],
 [[-6,0],[-3,0],[1,0],[3.2,0],[5,0,'scent',4.5,-3],[3.5,-1.5],[-1.5,1],[-6,1.2]],
 [[36,-13],[36,-7],[31,.5],[24,-2],[21.5,-4,'claws',26,-11],[27,-12.5],[33,-12.5],[36,-10,'vigil',33,-13]],
 [[4,-26],[10,-25.3],[16,-26],[17,-29.5],[13.5,-30.9],[8.8,-30.8],[4,-29,'vigil',2,-28]],
 [[22,-15.5],[22,-22],[26.5,-25.5,'claws',33,-21],[28,-30.5],[34,-30.6],[36.5,-16],[33,-16,'scent',24,-17],[26,-15.6]],
 [[42,-11,'listen',42,-7],[42,-6],[45,-3,'vigil',48,6],[48,.5],[49.9,-3],[47,-6.4],[42,-8.8],[44.5,-16],[43,-21.5,'vigil',42,-24],[44,-27],[40,-28.5],[39.3,-16,'claws',42,-12],[40,-13]],
 [[29,-4],[26,-7,'scent',21,-4],[22,-10],[25,-11.5],[28,-14],[31,-16.5,'listen',28,-19],[34,-12.85],[31,-6]],
 []
].map(route=>route.map(([x,z,action,fx,fz])=>({x,z,action,fx,fz})))
