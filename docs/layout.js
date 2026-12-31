import * as descent from './descent.js'
import * as vesper from './vesper.js'
import * as abbessberg from './abbessberg.js'
import * as graveyard from './graveyard.js'
import * as choir from './endgame-arena.js'

// World metres. The same walls drive the floor plan, movement, shooting,
// visibility and the limits of each shaft of sunlight.
//
// Milestone 1 groundwork: this file is now a facade over the active building.
// A building module (see vesper.js) exports the same geometry arrays and
// query functions; the live bindings below forward them so every consumer can
// keep importing './layout.js'. useBuilding() swaps the world before the next
// mission builds its colliders.
// The capstone hall registers like any ground: the endgame boss hunt
// gates its own table entry in main.js on per-ground level 3 clears.
const catalog={vesper,abbessberg,graveyard,choir,descent}
let map=vesper
export let entries,entryNames,spots,spawns,names,floors,walls,portals,cover,courtX,courtBays,
 cryptX,cryptZ,ossuaryX,ossuaryZ,sconces,relic,extensions,vaultPiers,boundaries,graves,patrols,
 extent,navclip
function sync(){
 ({entries,entryNames,spots,spawns,names,floors,walls,portals,cover,courtX,courtBays,
  cryptX,cryptZ,ossuaryX,ossuaryZ,sconces,relic,extensions,vaultPiers,boundaries,graves,patrols,
  extent,navclip}=map)
}
sync()
export const listBuildings=()=>Object.entries(catalog).map(([id,m])=>({id,name:m.name,playable:m.playable!==false}))
export const currentMap=()=>map.id
export function useBuilding(id,seed){
 if(id===descent.id&&seed!=null)descent.generate(seed)
 if(!(id in catalog))return false
 const m=catalog[id]
 if(m===map)return true
 map=m;sync()
 return true
}
export function registerBuilding(mod){
 catalog[mod.id]=mod
 return mod.id
}
export const sector=(x,z)=>map.sector(x,z)
export const inside=(x,z)=>map.inside(x,z)
export const floorY=(x,z)=>map.floorY(x,z)
export const heightAboveFloor=p=>map.heightAboveFloor(p)
export const annex=(x,z)=>map.annex(x,z)
export const inLight=(a,p)=>map.inLight(a,p)
export const lightPath=(y,z,colliders,start)=>map.lightPath(y,z,colliders,start)
export const inTorchlight=(x,z)=>map.inTorchlight(x,z)
