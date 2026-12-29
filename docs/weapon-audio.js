// One stereo bank, decoded before combat. [offset ms, slot ms, takes].
// Each slot includes the mechanism and its own faded room reflections.
export const slots={
 shot:[0,680,3],bow:[2040,710,2],shotgun:[3460,1320,2],revolver:[6100,940,2],
 smg:[7980,360,3],quietShot:[9060,400,2],quietSmg:[9860,320,2],
 span:[10500,460,1],latch:[10960,340,1],rack:[11300,340,1],click:[11640,340,1]
}
const shots=['shot','bow','shotgun','revolver','smg']
export function shotCue(id,quiet){
 return quiet&&id===4?'quietSmg':quiet&&id===0?'quietShot':shots[id]
}

// Match the motion of the magazine, cylinder, string and bolt in models.js.
// Crossings use animation progress so reload perks and cancellations work.
const magazine=[[.19,'click'],[.69,'latch'],[.84,'rack'],[.92,'click']]
export const reloadCues=[
 magazine,[[.13,'span'],[.7,'latch'],[.82,'click']],
 [[.23,'rack'],[.53,'latch'],[.84,'rack'],[.92,'click']],
 [[.29,'click'],[.39,'rack'],[.52,'click'],[.71,'latch']],magazine
]

export function loadArmory(ac){
 let bank
 const next=new Map()
 const play=(name,out)=>{
  if(!bank||!Object.hasOwn(slots,name))return false
  const [offset,length,count]=slots[name]
  const take=next.get(name)??0
  next.set(name,(take+1)%count)
  const source=ac.createBufferSource()
  source.buffer=bank
  source.playbackRate.value=.975+Math.random()*.05
  source.connect(out)
  source.start(ac.currentTime,(offset+take*length)/1000,length/1000)
  return true
 }
 play.ready=(async()=>{
  if(!ac.decodeAudioData)return
  try{
   const response=await fetch(new URL('./assets/audio/armory.wav',import.meta.url))
   if(!response.ok)throw Error(response.status)
   const decoded=await ac.decodeAudioData(await response.arrayBuffer())
   if(decoded.duration<11.979||decoded.numberOfChannels!==2)throw Error('Incomplete weapon bank')
   bank=decoded
  }catch(error){console.warn('Using synthesized weapon effects',error)}
 })()
 return play
}
