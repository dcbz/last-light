import * as T from './three.js'
import {group,compact} from './scene.js'
import {masonry} from './stonework.js'
import {walls,portals,cover,floors,sconces,heights,sector,isOpen} from './abbessberg.js'
import {mercyLock} from './drain.js'
import {thornwood} from './thornwood.js'
import {abbey} from './abbey.js'
import {floodwater} from './floodwater.js'

export function vault(scene){
 const kit=masonry(scene,walls,cover)
 const {solid,light,stone,slates,blocks,flag,lamps}=kit
 scene.userData.flooded=true
 scene.fog=new T.FogExp2(0x477685,.037)
 scene.add(new T.HemisphereLight(0xb5dbff,0x506172,1.34))
 const g=group(scene)
 for(const [i,[l,t,r,b]] of floors.entries()){
  const w=r-l,d=b-t,x=(l+r)/2,z=(t+b)/2
  solid(g,flag,x,-.16,z,w,.32,d)
  if(heights[i])solid(g,slates,x,heights[i]+.1,z,w,.2,d)
 }
 for(const {x,z,w,d,h,base} of walls){
  solid(g,h>8?stone:blocks,x,(h+base)/2,z,w*2,h-base,d*2)
  if(base)continue
  for(const [y,thick,lip,m] of [[.32,.58,.14,slates],[.67,.12,.24,blocks],[h-.34,.24,.44,blocks]]){
   solid(g,m,x,y,z,w*2+lip,thick,d*2+lip)
  }
 }
 compact(g)
 const animate=abbey(scene,{...kit,cover,portals,sconces})
 const lock=mercyLock(scene,kit)
 const shaft=light(42,5.7,-16,0,9,0xffe6a2,true)
 const water=floodwater(scene,lamps)
 // The light field scales all ambient irradiance. Even the low gallery
 // gets some reflected light from the water, without creating lethal sun.
 const woods=thornwood(scene,kit)
 const bounce=[.38,.52,.46,.32,.39,.56,.48,.54,.83]
 return kit.build((x,z)=>bounce[sector(x,z)],(t,eye)=>{
  woods(t,eye)
  animate(t);lock(t)
  shaft.p=isOpen()?100:0
  return .51
 },water)
}
