import {PerspectiveCamera,Vector3} from './docs/three.js'
import {bearing,levelAt} from './docs/spatial.js'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createSoundtrack} from './docs/soundtrack.js'

// A sound straight ahead must stay centred at diagonal bearings. North
// and south alone cannot catch a transposed camera basis.
{
 const cam=new PerspectiveCamera(),source=new Vector3()
 cam.position.set(4,1.64,-7)
 for(let i=0;i<16;i++){
  cam.rotation.set(.28,i*Math.PI/8,-.066,'YXZ');cam.updateMatrixWorld()
  for(const side of [-1,0,1]){
   source.set(side*3,0,-4).applyMatrix4(cam.matrixWorld)
   const place=bearing(cam,source)
   assert(Math.abs(place.pan-side*.6)<1e-6)
   assert(Math.abs(place.distance-(side===0?4:5))<1e-6)
  }
 }
 source.set(0,0,5).applyMatrix4(cam.matrixWorld)
 const back=bearing(cam,source)
 assert(back.behind>.99&&levelAt(back)<1)
 assert(levelAt({blocked:true})<levelAt({blocked:true},true))
 console.log('16 listener bearings, rolled camera, elevation and obstruction passed')
}
const param=()=>({
 value:1,
 cancelScheduledValues(time){assert(Number.isFinite(time))},
 setTargetAtTime(value,time,rate){
  assert(Number.isFinite(value)&&Number.isFinite(time)&&rate>0)
  this.value=value
 }
})
const sources=[],pans=[]
const node=()=>({connect(bus){this.bus=bus;return bus}})
const ac={
 currentTime:7,
 createGain:()=>({...node(),gain:param()}),
 createStereoPanner(){
  const stereo={...node(),pan:param()}
  pans.push(stereo)
  return stereo
 },
 createBufferSource(){
  return {...node(),playbackRate:param(),stop(at){this.stopped=at},start(at,offset,duration){
   assert(at>=ac.currentTime&&Number.isFinite(offset))
   assert(this.loop?this.loopEnd<=this.buffer.duration:offset+duration<=this.buffer.duration)
   sources.push(Object.assign(this,{at,offset,duration}))
  }}
 },
 async decodeAudioData(bytes){return {duration:bytes.duration}}
}
const original=globalThis.fetch
try{
 const durations={'fledgling.wav':1.22,'totentanz.mp3':81,'werk.mp3':27+2/3,'coven.mp3':40,'whispers.mp3':84,'alarm.mp3':3.8,'howl.mp3':4.4,'stampede.mp3':8}
 globalThis.fetch=async url=>{
  const file=url.pathname.split('/').pop()
  assert((await readFile(url)).length>durations[file]*10000)
  return {ok:true,arrayBuffer:async()=>({duration:durations[file]})}
 }
 const master=node(),score=createSoundtrack(ac,master,'brief',65)
 await score.ready
 assert.equal(sources.length,2)
 const [music,beat]=sources
 assert.equal(music.at,beat.at)
 assert.equal(music.offset,.5)
 assert.equal(beat.loopStart,.5)
 assert.equal(music.loopEnd-music.loopStart,3*(beat.loopEnd-beat.loopStart))
 const mix=music.bus.bus
 assert.equal(mix.bus,master)
 score.screen('play')
 const initial=beat.bus.gain.value
 assert(score.cue('pulse')&&beat.bus.gain.value>initial)
 const combat=beat.bus.gain.value
 assert(score.cue('pursuit')&&beat.bus.gain.value>combat)
 score.screen('paused')
 assert(beat.bus.gain.value<initial)
 score.screen('play')
 score.volume(0)
 assert.equal(mix.gain.value,0)
 assert.equal(sources.length,2)
 assert.equal(score.cue('shot'),false)
 const rates=[]
 for(const pan of [-1,1]){
  ac.currentTime+=2
  const count=sources.length
  score.cue('giggle',{pan,distance:6})
  score.cue('giggle',{pan:-pan,distance:7})
  assert.equal(sources.length,count+1)
  const clip=sources.at(-1)
  assert.equal(clip.duration,1.22)
  assert.equal(Math.sign(pans.at(-1).pan.value),pan)
  rates.push(clip.playbackRate.value)
  clip.onended()
 }
 assert(Math.abs(rates[0]-rates[1])>.1)
 console.log('Fledgling pitch, stereo placement and overlapping call limit passed')
 const names=['stalk','growl','snarl','flinch','downed','shriek','sear','death','recoil','cantor']
 for(const [i,name] of names.entries()){
  const offsets=[]
  for(const pan of [-1,1]){
   ac.currentTime+=4
   const count=sources.length
   assert(score.cue(name,{pan,distance:4}))
   score.cue(name)
   assert.equal(sources.length,count+1)
   const src=sources.at(-1)
   offsets.push(src.offset)
   assert.equal(pans.at(-1).bus,master)
   assert.equal(Math.sign(pans.at(-1).pan.value),pan)
   src.onended()
  }
  assert.deepEqual(offsets.sort((a,b)=>a-b),[i*4,i*4+2])
 }
 ac.currentTime+=5
 let follow,released=false
 assert(score.cue('growl',{pan:-.7,distance:3,track(update){follow=update;return ()=>{released=true}}}))
 const call=sources.at(-1),start=call.bus.gain.value
 assert(pans.at(-1).pan.value<0)
 follow({pan:.6,distance:7,blocked:true})
 assert(call.bus.gain.value<start&&pans.at(-1).pan.value>.5&&sources.at(-1)===call)
 call.onended();assert(released)
 ac.currentTime+=5
 const count=sources.length
 for(const name of ['stalk','growl','flinch','downed','sear','death','recoil'])score.cue(name)
 assert.equal(sources.length,count+5)
 for(const name of ['shriek','snarl','cantor'])score.cue(name)
 assert.equal(sources.length,count+7)
 // A turn repans a single sample. A pause cancels it even when
 // the music is already at zero.
 for(let line=0;line<28;line++){
  ac.currentTime+=4
  assert(score.cue('whisper',{line,distance:4,pan:-.7}))
  const voice=sources.at(-1),pan=pans.at(-1),gain=voice.bus.gain.value
  assert.equal(voice.offset,3*line)
  assert(pan.pan.value<0&&voice.bus.bus===pan&&pan.bus===master)
  score.cue('whisperMove',{pan:.68,distance:9})
  assert(pan.pan.value>0&&voice.bus.gain.value<gain&&sources.at(-1)===voice)
  score.screen('paused');assert(voice.stopped>ac.currentTime)
  voice.onended();score.screen('play')
 }
 console.log('28 spoken takes, live pan, distance falloff and pause passed')
 score.cue('hordeAlarm')
 const [sting,cry]=sources.slice(-2)
 assert(sting.bus.bus===mix&&mix.gain.value===0&&cry.bus.bus===master&&cry.at>sting.at)
 score.cue('stampede',{weight:.2,pan:-.9,blocked:true})
 const feet=sources.at(-1),gain=feet.bus.gain.value,rate=feet.playbackRate.value
 assert(feet.loop&&feet.bus.bus.pan.value<0)
 score.cue('stampede',{weight:1,pan:.8})
 assert.equal(feet,sources.at(-1))
 assert(feet.bus.gain.value>gain*5&&feet.bus.bus.pan.value>0&&feet.playbackRate.value>rate)
 assert(beat.bus.gain.value>combat)
 score.screen('paused')
 assert(feet.stopped&&sting.stopped&&cry.stopped)
 console.log('Horde sting, independent howl, moving footfalls, pressure and pause passed')
 const warn=console.warn
 try{
  console.warn=()=>{}
  globalThis.fetch=async()=>({ok:false,status:404})
  const offline=createSoundtrack(ac,master,'play',65)
  await offline.ready
  assert.equal(offline.cue('shriek'),false)
  assert.equal(offline.cue('pulse'),false)
  const prior=sources.length
  assert(offline.cue('whisper',{line:2}))
  assert.equal(sources.length,prior)
 }finally{console.warn=warn}
 console.log('Music sync, transitions, independent volume, 20 spatial calls, voice limits and fallback passed')
}finally{globalThis.fetch=original}

{
 const {makeSoundBank}=await import('./docs/report.js')
 const {shotCue,reloadCues,slots}=await import('./docs/weapon-audio.js')
 const file=new URL('./docs/assets/audio/armory.wav',import.meta.url)
 const pcm=await readFile(file)
 assert.equal(pcm.toString('ascii',0,4),'RIFF')
 assert.equal(pcm.readUInt16LE(20),1)
 assert.equal(pcm.readUInt16LE(22),2)
 assert.equal(pcm.readUInt16LE(34),16)
 const rate=pcm.readUInt32LE(24),frames=pcm.readUInt32LE(40)/4
 assert.equal(rate,32000)
 assert.equal(pcm.length,44+frames*4)
 let cursor=0
 for(const [name,[offset,duration,n]] of Object.entries(slots)){
  assert.equal(offset,cursor,name)
  for(let take=0;take<n;take++){
   const start=cursor*32
   let peak=0,attack=0,tail=0
   for(let i=0;i<duration*32;i++){
    const p=44+4*(start+i)
    const amp=Math.max(Math.abs(pcm.readInt16LE(p)),Math.abs(pcm.readInt16LE(p+2)))/32768
    if(i<320)attack=Math.max(attack,amp)
    if(i>=duration*32-8)tail=Math.max(tail,amp)
    peak=Math.max(peak,amp)
   }
   assert(peak>.07&&peak<.99&&tail<.001,name+' silent, clipped or cut short')
   if(!['span','click','latch','rack'].includes(name))assert(attack>.05,name+' delayed attack')
   cursor+=duration
  }
 }
 assert.equal(cursor*32,frames)
 for(const cues of reloadCues){
  let last=0
  for(const [phase,type] of cues){assert(slots[type]&&phase>last&&phase<1);last=phase}
 }
 const shots=[0,1,2,3,4].map(i=>shotCue(i,false))
 assert.deepEqual(shots,['shot','bow','shotgun','revolver','smg'])
 assert.equal(shotCue(4,true),'quietSmg');assert.equal(shotCue(0,true),'quietShot')
 const soundAC={...ac,createBuffer:()=>({copyToChannel(){}}),
  decodeAudioData:async bytes=>({numberOfChannels:bytes.readUInt16LE(22),duration:frames/rate})}
 try{
  globalThis.fetch=async url=>{assert.equal(url.href,file.href);return {ok:true,arrayBuffer:async()=>pcm}}
  const play=makeSoundBank(soundAC,node(),{})
  await play.ready
  for(const [type,[offset,duration,n]] of Object.entries(slots)){
   for(let i=0;i<=n;i++){
    const before=sources.length
    play(type,{pan:-.8,distance:4})
    assert.equal(sources.length,before+1)
    const source=sources.at(-1)
    assert.equal(source.offset,(offset+(i%n)*duration)/1000)
    assert.equal(source.duration,duration/1000)
    assert(source.playbackRate.value>=.975&&source.playbackRate.value<=1.025)
    assert(source.bus.bus.pan.value<-.6)
    assert(source.bus.gain.value>0&&source.bus.gain.value<.5)
   }
  }
 }finally{globalThis.fetch=original}
 console.log('Weapon attacks, peak headroom, stereo slots, variation, spatial playback and reload cues passed')
}
