import {inventory,grades,slots} from './progression.js'

// A cell holds the spare copies of one grade of one item. Equipment counts
// stay in the original hunter save. Layout only stores references to them.
export const pageSize=12
export const capacity=inventory.length*grades.length
export const slotNames=['Primary','Secondary','Armor','Gadget','Trap']
export const code=(id,t)=>id*grades.length+t
export const item=key=>({id:Math.floor(key/grades.length),t:key%grades.length})
export const fits=(id,slot)=>id<3?slot===0||slot===1:slot===(id===3?2:id<8?3:4)

export function arrange(h,load){
 const active=slots(load)
 const equipped=active.map(id=>code(id,h.worn[id]))
 const counts=Array(capacity).fill(0)
 for(let key=0;key<capacity;key++){
  const {id,t}=item(key)
  counts[key]=(t?h.stash[id][t]:1)-Number(equipped.includes(key))
 }
 const cells=Array(capacity).fill(null),seen=new Set()
 for(let i=0;i<capacity;i++){
  const key=h.positions?.[i]
  if(Number.isInteger(key)&&counts[key]>0&&!seen.has(key)){
   cells[i]=key;seen.add(key)
  }
 }
 for(let key=0;key<capacity;key++){
  if(counts[key]>0&&!seen.has(key))cells[cells.indexOf(null)]=key
 }
 h.positions=cells
 return {cells,equipped,counts}
}

function place(cells,key,index){
 const old=cells.indexOf(key)
 if(old<0||index<0||index>=capacity)return
 ;[cells[old],cells[index]]=[cells[index],cells[old]]
}

// Both pointer drops and the accessible action buttons use the same
// transaction. Reconcile the layout after the kit changes, never the reverse.
export function transfer(h,kit,from,to){
 const {cells,equipped}=arrange(h,kit)
 const key=from.slot!=null?equipped[from.slot]:cells[from.cell]
 if(key==null)return false
 const {id,t}=item(key)
 if(to.cell!=null){
  if(!Number.isInteger(to.cell)||to.cell<0||to.cell>=capacity)return false
  if(from.cell!=null){
   place(cells,key,to.cell)
   return true
  }
  const target=cells[to.cell]
  if(target!=null&&target!==key&&fits(item(target).id,from.slot)){
   return transfer(h,kit,{cell:to.cell},{slot:from.slot})
  }
  // Removing an upgrade restores the free version of that exact item.
  if(!t)return false
  h.worn[id]=0
  place(arrange(h,kit).cells,key,to.cell)
  return true
 }
 const slot=to.slot
 if(!fits(id,slot))return false
 const previous=equipped[slot],old=item(previous)
 if(previous===key)return false
 const ids=slots(kit)
 if(id<3){
  const other=1-slot
  if(ids[other]===id)ids[other]=ids[slot]
  ids[slot]=id
  if(kit.primary!==ids[0])kit.modified=false
  ;[kit.primary,kit.secondary]=ids
 }else if(slot===3)kit.tool=id-4
 else if(slot===4)kit.trap=id-8
 if(!slots(kit).includes(old.id))h.worn[old.id]=0
 h.worn[id]=t
 const after=arrange(h,kit)
 if(from.cell!=null&&!after.counts[key]){
  // Put the displaced piece in the vacated cell, including when a
  // different grade of the other equipped weapon changed hands.
  const back=equipped.find(k=>!after.equipped.includes(k))
  if(back!=null&&!cells.includes(back))place(after.cells,back,from.cell)
 }
 return true
}
