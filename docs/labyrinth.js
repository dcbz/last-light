import * as T from './three.js'
import {group,cyl,mesh,compact,line,PI,lit,pool,setPanel} from './scene.js'
import {solidBox} from './solids.js'
import {rows,columns,lectern,partitions,routeWalls} from './routes.js'

// Permanent piers carry the vaults. Only the infill and the doors change
// between assaults. Batch the partitions once just like the breach panels.
export function labyrinth({skull,scene,env,fx,colliders,lights,block,support,arch,stone,rock,wood,iron,brass,floor,cloth,candles,batchPanels}){
 block(floor,47,-.13,-1.5,16.05,.25,17.08)
 support(rock,47,4.8,-1.5,16.1,.48,17.16)
 const votive=lit(0xffc364)
 for(const x of columns.slice(1,-1)){
  for(let i=0;i<4;i++)arch(x,2.94,rows[i],x,2.94,rows[i+1],1.61,.145)
 }
 for(const z of rows.slice(1,-1)){
  for(let i=0;i<4;i++)arch(columns[i],2.94,z,columns[i+1],2.94,z,1.61,.145)
 }
 // Lit bays alternate with dark bays. Anchor the flame and its visibility
 // mask to the same bowl. A blue lamp marks the reliquary from any route.
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const x=41+4*i,z=(rows[j]+rows[j+1])/2
  if(i===2&&j===2)continue
  if((i+j)%2)continue
  for(const s of [-1,1])line(env,iron,[x+s*.28,2.96,z],[x,4.64,z],.021)
  cyl(env,iron,x,2.88,z,.32,.104,.23,10)
  cyl(env,brass,x,2.99,z,.345,.345,.045,10)
  cyl(env,votive,x,3.02,z,.279,.28,.017,10)
  lights.push({x,y:2.7,z,p:15,r:6.3,color:0xff984f,flame:[x,3.01,z,.76,0]})
 }
 for(const [x,z,turn] of [[45,6.61,0],[53,6.61,0],[54.61,-7,PI/2],[54.61,1.5,PI/2],[45,-9.61,PI],[53,-9.61,PI]]){
  const pennant=group(env,x,2.42,z)
  pennant.rotation.y=turn
  block(cloth,0,0,0,1.68,3.27,.052,pennant)
  for(const s of [-1,1])block(brass,s*.74,0,0,.042,3.27,.082,pennant)
  block(brass,0,.02,0,.088,1.78,.086,pennant)
  block(brass,0,.4,0,.77,.066,.086,pennant)
  for(const r of [.47,.52])mesh(pennant,new T.TorusGeometry(r,.016,6,24),brass,0,.4,-.048)
 }
 // Bone niches flank the west entrance and the southern branch. Each
 // shallow ledge is supported by the outside wall rather than a door.
 for(const [x,z,s] of [[41,-9.41,1],[41,6.41,-1],[49,6.41,-1]]){
  colliders.push({x,z,w:1.28,d:.31,h:3.07,kind:'niches'})
  block(iron,x,1.51,z-s*.21,2.53,3,.12)
  for(const sign of [-1,1])block(rock,x+sign*1.2,1.53,z,.16,3.06,.58)
  arch(x-1.21,2.99,z+s*.18,x+1.21,2.99,z+s*.18,1.07,.15)
  for(let i=0;i<4;i++){
   const y=.43+.68*i
   block(rock,x,y,z,2.38,.136,.56)
   for(let j=-3;j<=3;j++){
    const phase=x*2.9+z+i*7+j
    skull(x+j*.314,y+.068,z+s*(.026+.045*Math.sin(phase)),s>0?0:PI,phase)
   }
  }
  for(const k of [-.97,-.32,.32,.97])cyl(env,iron,x+k,1.57,z+s*.276,.022,.022,3,6)
 }
 const {x,z}=lectern
 block(rock,x,.17,z,1.04,.34,1.04)
 cyl(env,stone,x,.72,z,.393,.48,.81,8)
 for(const y of [.35,.46,1.04])cyl(env,brass,x,y,z,.483,.467,.065,8)
 block(rock,x,1.15,z,1.04,.2,1.04)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  cyl(env,brass,x+.39*Math.cos(a),.73,z+.39*Math.sin(a),.036,.043,.58,6)
 }
 candles(x+.25,z+.175,1.25,3)
 lights.push({x,y:2.65,z,p:17,r:6,color:0x81c7f7,flame:[x,3.21,z,.62,1]})
 line(env,iron,[x,3.19,z],[x,4.71,z],.027)
 cyl(env,brass,x,3.1,z,.23,.07,.21)
 pool(fx,x,z,3.6,3.6,0x459ded,.2)
 const panels=partitions.map((wall,i)=>{
  const {x,z,w,d,h,maze}=wall,across=w>d,length=2*Math.max(w,d)
  const part=group(scene),leaf=group(part,x,0,z)
  if(!across)leaf.rotation.y=PI/2
  const slice=(m,u,y,v,W,H,D)=>block(m,u,y,v,W,H,D,leaf)
  if(maze){
   slice(stone,0,h/2,0,length,h,.38)
   for(const y of [.2,2.92,3.22])slice(rock,0,y,0,length,y===.2?.395:.14,.475)
   // Paired recessed memorial slabs and bronze crosses.
   for(const s of [-1,1])for(const sign of [-1,1]){
    const u=length*.211*sign
    slice(rock,u,1.62,.205*s,length*.315,2.22,.12)
    slice(iron,u,1.62,.276*s,length*.26,2,.042)
    slice(brass,u,1.85,.31*s,.061,1.05,.028)
    slice(brass,u,2.06,.31*s,.51,.052,.028)
    for(let k=0;k<3;k++)slice(brass,u,1.12-.106*k,.308*s,.54-.07*k,.022,.025)
   }
  }else{
   slice(wood,0,h/2,0,length,h,.3)
   for(let j=0;j<=10;j++)slice(iron,length*(j/10-.5),h/2,0,j===5?.088:.021,h,.32)
   for(const y of [.26,h*.43,h-.3])slice(iron,0,y,0,length,.16,.36)
   for(const s of [-1,1]){
    slice(brass,0,1.93,s*.206,.091,1.24,.046)
    slice(brass,0,2.16,s*.206,.68,.09,.046)
    mesh(leaf,new T.TorusGeometry(.46,.028,6,24),brass,0,2.16,s*.205)
   }
  }
  compact(part)
  const c={x,z,w,d,h,kind:'wall'}
  c.routeBox=solidBox(c)
  colliders.push(c)
  return {part,c,wall}
 })
 batchPanels(scene,panels)
 let last=Symbol()
 function configure(seed){
  if(seed===last)return false
  last=seed
  const closed=new Set(routeWalls(seed))
  for(const panel of panels){
   const {c,wall}=panel,active=closed.has(wall)
   setPanel(panel,active)
   // Keep all consumers' references stable. Inactive leaves sit outside
   // the world bounds and never participate in the lamp visibility bake.
   c.x=active?wall.x:-200
   c.routeBox.min.x=c.x-c.w;c.routeBox.max.x=c.x+c.w
  }
  return true
 }
 configure()
 return configure
}
