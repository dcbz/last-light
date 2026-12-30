// Blackthorn, a hillside burial ground. The west charnel stair is
// a narrower, more exposed route straight to the ossuary seal.
export const id='graveyard',name='Blackthorn Cemetery',playable=true
export const names=['West graves','Lychgate','East graves','Ossuary','Crypt','Vampire nest','Widow’s walk','Ash garden']
export const entries=[[-4,11],[16,12],[36,11],[7,11]]
export const entryNames=['Yew walk','Lychgate','East gate','Mourners’ path']
export const entryYaw=[-.64,0,.46,-.41]
export const extent=[-35,-37,41,36],navclip=-1e9
export const chute=1
export const stairs=[16,34,chute]
export const halfSpan=x=>x===chute?1.7:2.5
export const floors=[[-8,-7,8,14],[8,-7,24,14],[24,-7,40,14],
 [-6,-36,9,-17],[9,-36,25,-17],[25,-36,40,-17],
 [-8,14,16,34],[16,14,40,34],
 ...stairs.map(x=>[x-halfSpan(x),-17,x+halfSpan(x),-7]),
 [-14,21,-8,25],[-34,14,-14,34]]
export const ceilings=[0,0,0,-.5,-.5,2.5]
export const inside=(x,z)=>floors.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b)
export const sector=(x,z)=>z>14?(x<16?6:7):z<-12?x<9?3:x<25?4:5:x<8?0:x<24?1:2
export const floorY=(x,z)=>Math.min(0,Math.max(-5,(z+7)*.5))
export const heightAboveFloor=p=>p.y-floorY(p.x,p.z)
export const annex=(x,z)=>z< -7&&z> -17?'stair':null
export const courtX=[],courtBays=[],cryptX=[],cryptZ=[],ossuaryX=[],ossuaryZ=[]
export const extensions=[],vaultPiers=[],boundaries=[],portals=[],walls=[],cover=[]
export const lightPath=()=>({start:-999,end:-999,y:0,z:0,fall:0})
export const inLight=()=>false,relic=[17,-29]
function wall(x,z,X,Z,h,kind='wall',low=-5){
 walls.push({kind,x:(x+X)/2,z:(z+Z)/2,w:Math.abs(X-x)/2||.32,d:Math.abs(Z-z)/2||.32,h,low})
}
for(const line of [[-8,14,0,14],[4,14,28,14],[32,14,40,14],
 [-8,-7,-8,21],[-8,25,-8,34],[40,-7,40,34],[-8,34,40,34],[16,14,16,17],[16,21,16,27],[16,31,16,34],[-8,-7,chute-halfSpan(chute),-7],[chute+halfSpan(chute),-7,13.5,-7],[18.5,-7,31.5,-7],[36.5,-7,40,-7]])
 wall(...line,2.25,'fence',0)
// An open bridge links the west wall to Knell Court. The parapets
// are low enough to see over but keep hunters out of the ravine.
for(const edge of [[-8,21,-14,21],[-8,25,-14,25],[-14,14,-14,21],[-14,25,-14,34],
 [-14,14,-34,14],[-14,34,-34,34],[-34,14,-34,34]])wall(...edge,1.17,'parapet',0)
export const bellSites=[[-30,26],[-27,20],[-21,17]],bellStart=[-20,27]
export const bellBays=bellSites.map(([x,z],i)=>{
 const angle=(2-i)*Math.PI/4
 const posts=[-1,1].map(s=>[x+s*2.08*Math.cos(angle),z-s*2.08*Math.sin(angle)])
 for(const [a,b] of posts)wall(a-.52,b-.52,a+.52,b+.52,7.4,'belfry',0)
 wall(x-.93,z-.93,x+.93,z+.93,.78,'plinth',0)
 return {x,z,angle}
})
for(const x of stairs)for(const dx of [-halfSpan(x),halfSpan(x)])wall(x+dx,-7,x+dx,-17,4,'stair')
wall(-6,-36,-6,-17,-.5)
wall(-6,-36,25,-36,-.5)
wall(25,-36,40,-36,2.5)
wall(40,-36,40,-17,2.5)
for(const [l,r] of [[-6,chute-halfSpan(chute)],[chute+halfSpan(chute),13.5],[18.5,25],[25,31.5],[36.5,40]])wall(l,-17,r,-17,l>=25?2.5:-.5)
for(const x of [9,25]){
 for(const [t,b] of [[-36,-33],[-29,-23],[-19,-17]])wall(x,t,x,b,x===25?2.5:-.5)
 for(const z of [-31,-21])portals.push({x,z,width:4,across:false,h:3.7})
}
function add(kind,x,z,w,d,height){
 const low=floorY(x,z)
 cover.push({kind,x,z,w:w/2,d:d/2,low,h:low+height})
}
for(const [x,z] of [[-5,-4],[-1,7],[6,-3],[10,9],[22,-3],[27,9],[30,-4],[38,4]])add('tree',x,z,1.3,1.3,5.5)
for(const [x,z] of [[3.43,-3],[8,3],[12,-2],[20,4],[26,-4],[32,6],[37,-2]])add('tomb',x,z,1.52,2.65,1.26)
for(const [x,zs] of [[-5,[1,5]],[-2,[-2,2,10]],[4,[-1,6,9]],[7,[-4,0,7]],[10,[-1,5]],
 [12,[2,7,10]],[20,[-2,0,9]],[23,[2,6,11]],[28,[-1,4,7]],[32,[-2,2,10]],[36,[1,7]]]){
 for(const z of zs)add('headstone',x,z,1.02,.54,1.1+.62*Math.cos(x*z+z)**2)
}
for(const [x,z] of [[-5,20],[7,18],[13,26],[-1,29],[22,23],[36,19],[35,30],[19,31]])add('tree',x,z,1.3,1.3,5.5)
for(const x of [-4,3,10,20,27,34])for(const z of [17,26,31]){
 if(x===34&&z===31||x===20&&z===31)continue
 add('headstone',x,z,1.1,.64,1.44)
}
for(const [x,z] of [[-3,25],[5,23],[10,29],[19,24],[27,20],[32,25]])add('tomb',x,z,1.56,3.2,1.31)
for(const x of [-3,5,12,22,28,37])for(const z of [-23.5,-30]){
 add('pier',x,z,1.18,1.18,x<25?4.5:7.5)
}
for(const [x,z] of [[1,-21],[1,-32],[13,-26.5],[20,-26.5],[17,-33]])add('tomb',x,z,1.56,2.75,1.21)
for(const [x,z] of [[-4,-26],[6,-26],[29,-34],[36,-34],[38,-27],[27,-27],[31,-20]])add('coffin',x,z,1.32,2.43,1.17)
export const sconces=[
 [1,16],[9,20],[13,31],[-6,30],[17,21],[25,16],[25,29],[38,25],[31,16],
 [13,-6],[19,-6],[13,5],[19,5],[31,-6],[37,-6],[-6,9],[6,5],[30,10],
 [14,-11,1,0],[18,-14,-1,0],[32,-11,1,0],[36,-14,-1,0],
 [-5.5,-21,1,0],[-5.5,-31,1,0],[2,-35.5,0,1],[8.5,-26,-1,0],
 [12,-17.5,0,-1],[21,-17.5,0,-1],[16,-35.5,0,1],[24.5,-26,-1,0],
 [26,-17.5,0,-1],[39.5,-22,-1,0],[39.5,-32,-1,0],[25.5,-26,1,0]
]
export const inTorchlight=(x,z)=>sconces.some(([a,b])=>(x-a)**2+(z-b)**2<10)
export const spots=[[-3,0],[2,6],[5,2],[7,-5],[10,2],[14,8],[16,1],[16,-5],[23,4],[26,6],[30,1],[34,-4],[34,7],
 [16,-19],[34,-19],[9,-21],[9,-31],[25,-21],[25,-31],[17,-24],[11,-32],[23,-33],[2,-24],[6,-32],[-3,-20],[-2,-29],
 [30,-24],[35,-30],[31,-32],[37,-20],[33,-25],[2,14],[30,14],[2,24],[10,22],[16,19],[16,29],[24,27],[36,25],[-11,23],[-18,25],[-24,29],[-30,31],[-18,18],[1,-5.4],[1,-18.6]]
export const spawns=[[1,-1],[10,-4],[28,1],[-1,-30],[19,-23],[35,-29],[6,-20]]
export const graves=[
 [[-5,3],[4.9,-5],[4,4],[6,8]],[[9,-5],[11,3],[18,0],[22,7]],
 [[24,9],[28,-5],[37,9],[34,-2]],[[0,-19],[5,-33],[-4,-29],[7,-22]],
 [[11,-19],[17,-22],[19,-31],[23,-28]],[[27,-19],[36,-21],[38,-32],[31,-34]],
 [[-6,17],[12,18],[7,27],[-6,31],[13,32],[-32,16],[-32,32],[-16,32],[-16,16]],
 [[18,16],[24,19],[38,17],[29,30],[37,32]]
].map(room=>room.map(([x,z])=>({x,z})))
export const patrols=[
 [[1,-1],[-4,-1],[-4,8],[2,8],[5,3,'vigil',2,3]],
 [[10,-4],[15,-4],[17,3,'listen',16,9],[14,6],[9,6],[9,-4]],
 [[28,1],[34,1],[35,9],[29,8],[29,2,'vigil',26,2]],
 // Listen at the foot of the chute, then circle the seal. Coming
 // down the narrow stair gives a clean shot during the westward turn.
 [[-1,-30],[-1,-21],[1,-18.65,'listen',1,-11],[3.14,-20.28],
  [3.14,-26,'vigil',1,-26],[3.14,-30],[.42,-30,'claws',1,-32]],
 [[19,-23],[16,-19],[15,-26],[15,-32],[19,-32],[19,-23]],
 [[35,-29],[35,-21],[33,-21],[30,-24],[30,-31],[35,-31]],
 [[6,-20],[11,-21],[16,-21],[16,-10],[16,-4,'listen',16,6],[16,-19],[11,-21]], []
].map(route=>route.map(([x,z,action,fx,fz])=>({x,z,action,fx,fz})))
