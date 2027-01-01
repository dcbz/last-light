import * as T from './three.js'
import {group,box,cyl,mesh,hardware,lit,glow,pool,compact,V} from './scene.js'
import {RoundedBoxGeometry} from './rounded.js'
import {currentMap,sector,floorY,entries} from './layout.js'
import {floodLevel} from './abbessberg.js'
import {rooms} from './descent.js'
import {tools} from './gear.js'

// One landmark per sector, close to a through route but out of the doorway.
// The route seed can put a wall at a landmark. Resolve to the closest
// reachable cell with room for a case after the mission has built its walls.
const landmarks={
 descent:[],
 vesper:[[-5.8,4.3],[19.3,3.2],[2.8,-20.8],[32.5,-6.4],[45,-16],[52,3],[64,-20],[72,4]],
 abbessberg:[[-6.6,-.5],[9.5,-8],[29,-9],[16,-29],[25.5,-20],[45.25,-3],[5,20],[35,13],[-21.6,-12.7]],
 graveyard:[[-2,4],[13.5,1.5],[32.5,4],[5,-24],[20,-22],[31,-24],[7,21],[23,31]],
 choir:[[-6,4],[6,-19],[-20,-7],[20,-7],[7,17]]
}
const recharge=28

// Brass-bound field case, shell rack and stoppered flasks. All the copies
// share their static geometry. Only the marker needs to face the camera.
function model(){
 const iron=hardware(0x57716b),brass=hardware(0xffbd63),blue=lit(0x64ffde)
 const chest=new T.Group(),stock=new T.Group(),mark=new T.Group()
 const chamfer=(g,m,x,y,z,w,h,d,r)=>mesh(g,new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z)
 chamfer(chest,iron,0,.19,0,.87,.35,.49,.035)
 for(const y of [.046,.32])box(chest,brass,0,y,0,.892,.037,.514)
 for(const s of [-1,1]){
  box(chest,brass,s*.345,.19,0,.059,.353,.52)
  box(chest,iron,s*.459,.19,0,.063,.12,.249)
  box(chest,brass,s*.488,.21,0,.037,.054,.204)
  for(const side of [-1,1]){
   box(chest,brass,s*.23,.318,side*.26,.069,.125,.026)
   box(chest,iron,s*.23,.313,side*.28,.034,.05,.026)
   for(const x of [.084,0,-.084])box(stock,blue,x,.19,.25*side,.042,.132,.016)
  }
 }
 chamfer(chest,iron,0,.562,-.286,.88,.128,.51,.022).rotation.x=1.32
 for(const s of [-1,1])box(chest,brass,s*.345,.562,-.286,.056,.14,.52).rotation.x=1.32
 for(let i=0;i<6;i++){
  const x=i*.072-.318
  cyl(stock,brass,x,.416,.087,.029,.029,.128,9)
  cyl(stock,iron,x,.51,.087,.009,.026,.062,9)
 }
 for(const x of [.185,.314]){
  cyl(stock,blue,x,.425,.071,.053,.053,.14,9)
  cyl(stock,brass,x,.513,.071,.027,.056,.045,9)
  cyl(stock,iron,x,.55,.071,.023,.025,.033,8)
 }
 for(const x of [-.098,0,.098]){
  cyl(mark,blue,x,-.04,0,.03,.03,.155,8)
  cyl(mark,blue,x,.085,0,.005,.028,.087,8)
  cyl(mark,blue,x,-.142,0,.034,.034,.022,8)
 }
 for(const part of [chest,stock,mark]){
  compact(part)
  for(const o of part.children)o.castShadow=false
 }
 glow(mark,0,0,0,0x20ffca,1.22,.94,.31)
 pool(stock,0,0,2.4,1.6,0x21dcb0,.42)
 return {chest,stock,mark}
}

export function supplies({scene,hero,walkable,idx,cx,cz,flood,open,visible,sound,say}){
 const flooded=currentMap()==='abbessberg'
 const kit=model(),field=new Int16Array(walkable.length)
 const descent=currentMap()==='descent'
 const points=descent?rooms.map(r=>[r.x-6.26,r.z+4.85]):landmarks[currentMap()]
 const sites=points.map(([u,v])=>{
  const root=group(scene),stock=kit.stock.clone(),mark=kit.mark.clone()
  root.name='Supply case'
  root.add(kit.chest.clone(),stock,mark)
  const plinth=flooded?box(root,kit.chest.children[0].material,0,-.24,0,1.01,.48,.64):null
  root.visible=false
  return {u,v,root,mark,stock,plinth,eye:new V(),cool:0}
 })
 let held,ammo,time
 function reset(inventory){
  held=inventory
  time=0
  const {guns,loadout,bonus=0}=held
  ammo=[loadout.primary,loadout.secondary].map(i=>({
   i,max:Math.ceil(guns[i].stock*(1+bonus/100)),amount:Math.ceil(guns[i].stock*.65)
  }))
  flood(idx(hero.x,hero.z),walkable,field)
  for(const [room,c] of sites.entries()){
   if(descent&&!rooms[room].task&&rooms[room].kind!=='boss')continue
   c.cool=0;c.stock.visible=c.mark.visible=true
   let score=Infinity
   for(let i=0;i<field.length;i++){
    if(!walkable[i]||!descent&&field[i]===9999)continue
    const x=cx(i),z=cz(i),d=(x-c.u)**2+(z-c.v)**2
    if(d>=score||sector(x,z)!==room||!open(x,z,.6))continue
    if(entries.some(([a,b])=>(a-x)**2+(b-z)**2<8))continue
    const y=floorY(x,z)
    if(floorY(x-.6,z-.6)!==y||floorY(x+.6,z+.6)!==y)continue
    score=d;c.x=x;c.z=z
    const height=flooded?Math.max(y,floodLevel+.06):y
    if(c.plinth)c.plinth.visible=height>y
    c.root.position.set(x,height,z);c.eye.set(x,height+.52,z)
   }
   c.root.visible=Number.isFinite(score)
   c.mark.position.y=1.16
  }
 }
 function needed(){
  return held.water()<=2||!held.gear.charges||held.trap()<3||
   ammo.some(a=>held.reserve[a.i]<=.75*a.max)
 }
 function refill(){
  const {reserve,gear,loadout}=held
  const gains=[]
  let rounds=0
  for(const {i,max,amount} of ammo){
   // A rite may already have rewarded more than the starting stock.
   const n=Math.max(0,Math.min(amount,max-reserve[i]))
   rounds+=n;reserve[i]+=n
  }
  if(rounds)gains.push('Ammo +'+rounds)
  const water=Math.min(2,4-held.water())
  if(water>0){held.addWater(water);gains.push('Water +'+water)}
  if(gear.charges<tools[loadout.tool].count){gear.resupply();gains.push('Gear +1')}
  if(held.trap()<3){held.addTrap();gains.push('Trap +1')}
  return gains
 }
 function collect(c){
  const gains=refill()
  c.cool=recharge;c.stock.visible=c.mark.visible=false
  say(gains.join(' · '),2)
  sound('reload')
 }
 function tick(dt){
  time+=dt
  for(const c of sites){
   if(!c.root.visible)continue
   if(c.cool>0){
    c.cool=Math.max(0,c.cool-dt)
    if(c.cool)continue
    c.stock.visible=c.mark.visible=true
   }
   const dx=hero.x-c.x,dz=hero.z-c.z
   c.mark.rotation.y=Math.atan2(dx,dz)
   c.mark.position.y=1.16+.058*Math.sin(time*2.7+c.x)
   if(dx*dx+dz*dz<1.35**2&&Math.abs(hero.y-c.eye.y)<2&&needed()&&visible(hero,c.eye))collect(c)
  }
 }
 function hint(){
  let text='',nearest=8
  for(const c of sites){
   if(!c.root.visible)continue
   const d=Math.hypot(hero.x-c.x,hero.z-c.z)
   if(d>nearest||Math.abs(hero.y-c.eye.y)>2||c.cool&&d>1.55||!c.cool&&!needed()||!visible(hero,c.eye))continue
   nearest=d
   text=c.cool?'Supplies in '+Math.ceil(c.cool)+'s':'Ammo and gear · '+Math.ceil(d)+' m'
  }
  return text
 }
 return {reset,tick,hint,sites,refill}
}
