import {isGun,gunIndex} from './gear.js'
import {inventory,slots,code,item} from './progression.js'
export {code,item}
export const pageSize=12
export const slotNames=['Primary','Secondary','Armor','Gadget','Trap']
export const fits=(id,slot)=>isGun(id)?slot===0||slot===1:slot===(id===3?2:id<8?3:4)

// Owned pieces have stable individual keys, including two identical rolls.
// Keep five pages available for manual sorting and expand before filling up.
export function arrange(h,load){
 const active=slots(load)
 const equipped=active.map(id=>h.worn[id]||code(id,0))
 const spare=new Set([...Object.keys(h.gear).map(Number),...inventory.map((_,i)=>code(i,0))])
 for(const k of equipped)spare.delete(k)
 const size=Math.max(60,h.positions.length,Math.ceil((spare.size+1)/pageSize)*pageSize)
 const cells=Array(Math.ceil(size/pageSize)*pageSize).fill(null)
 for(let i=0;i<h.positions.length;i++)if(spare.delete(h.positions[i]))cells[i]=h.positions[i]
 let index=0
 for(const key of spare){
  while(cells[index]!=null)index++
  cells[index++]=key
 }
 h.positions=cells
 return {cells,equipped}
}
function place(cells,key,index){
 const old=cells.indexOf(key)
 if(old<0||index<0||index>=cells.length)return
 ;[cells[old],cells[index]]=[cells[index],cells[old]]
}
export function transfer(h,kit,from,to){
 const {cells,equipped}=arrange(h,kit)
 const key=from.slot!=null?equipped[from.slot]:cells[from.cell]
 if(key==null)return false
 const {id,t}=item(key)
 if(to.cell!=null){
  if(!Number.isInteger(to.cell)||to.cell<0||to.cell>=cells.length)return false
  if(from.cell!=null){place(cells,key,to.cell);return true}
  const target=cells[to.cell]
  if(target!=null&&fits(item(target).id,from.slot))return transfer(h,kit,{cell:to.cell},{slot:from.slot})
  if(!t)return false
  h.worn[id]=0
  place(arrange(h,kit).cells,key,to.cell)
  return true
 }
 const slot=to.slot
 if(!fits(id,slot)||equipped[slot]==null||equipped[slot]===key)return false
 const ids=slots(kit),old=ids[slot]
 if(isGun(id)){
  const other=1-slot
  if(ids[other]===id)ids[other]=ids[slot]
  ids[slot]=id
  if(kit.primary!==gunIndex(ids[0]))kit.modified=false
  kit.primary=gunIndex(ids[0]);kit.secondary=gunIndex(ids[1])
 }else if(slot===3)kit.tool=id-4
 else if(slot===4)kit.trap=id-8
 if(!slots(kit).includes(old))h.worn[old]=0
 h.worn[id]=t?key:0
 const after=arrange(h,kit)
 if(from.cell!=null){
  const back=equipped.find(k=>!after.equipped.includes(k))
  if(back!=null)place(after.cells,back,from.cell)
 }
 return true
}
