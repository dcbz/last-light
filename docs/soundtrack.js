import {emitter,levelAt} from './spatial.js'
// Each pair in coven.mp3 occupies two consecutive two-second slots.
// [first take, level, minimum seconds between calls, attack warning]
const voices={
 horde:[18,1,1.15],thrall:[2,.51,.47],thrallClaw:[4,.38,.37],thrallHit:[6,.25,.19],
 stalk:[0,.28,2.7],growl:[2,.49,.52],snarl:[4,.46,.22,true],
 flinch:[6,.31,.35],downed:[8,.49,.29],shriek:[10,.66,.15,true],
 sear:[12,.58,.28],death:[14,.5,.3],recoil:[16,.39,.62],cantor:[18,.74,2,true]
}
const intensity={choir:.56,pulse:.96,pursuit:1.2}

export function createSoundtrack(ac,master,initialScreen,level){
 const mix=ac.createGain(),duck=ac.createGain(),beat=ac.createGain()
 beat.connect(duck);duck.connect(mix);mix.connect(master)
 mix.gain.value=beat.gain.value=0
 let screen=initialScreen,drive=intensity.choir,bank,playing=false
 let pressure=0
 const last=new Map(),take=new Map(),active=new Set()
 function fade(param,value,time){
  const now=ac.currentTime
  param.cancelScheduledValues(now)
  param.setTargetAtTime(value,now,time)
 }
 function balance(){
  const live=screen==='play',quiet=screen==='paused'||screen==='end'
  fade(mix.gain,level*.005*(live?1:quiet?.29:.82),.12)
  fade(beat.gain,live?Math.max(drive,pressure*1.72):quiet?.07:.31,.43)
 }
 async function load(name,extension='.mp3'){
  try{
   const response=await fetch(new URL('./assets/audio/'+name+extension,import.meta.url))
   if(!response.ok)throw Error(response.status)
   return await ac.decodeAudioData(await response.arrayBuffer())
  }catch(error){console.warn('Could not load '+name,error)}
 }
 // Rendered at 144 BPM with half a second of wrapped music on either
 // side. Loop inside the padding to bypass MP3 encoder delay and silence.
 const music=Promise.all([load('totentanz'),load('werk')]).then(([score,drums])=>{
  if(ac.state==='closed')return
  const at=ac.currentTime+.06
  for(const [buffer,bars,bus] of [[score,48,duck],[drums,16,beat]]){
   const end=.5+bars*4*60/144
   if(!buffer||buffer.duration<end)continue
   const loop=ac.createBufferSource()
   loop.buffer=buffer;loop.loop=true;loop.loopStart=.5;loop.loopEnd=end
   loop.connect(bus);loop.start(at,.5);playing=true
  }
  balance()
 }).catch(error=>console.warn('Score unavailable',error))
 let giggle
 const brood=load('fledgling','.wav').then(buffer=>{giggle=buffer})
 const calls=load('coven').then(buffer=>{bank=buffer})
 // One crowd bed per listener, independent of the number of runners.
 // The sting follows Music. The answering cry and footfalls follow FX.
 let alarm,howl,boots,running
 const herd=Promise.all([
  load('alarm').then(b=>{alarm=b}),load('howl').then(b=>{howl=b}),load('stampede').then(b=>{boots=b})
 ])
 const alerts=new Set()
 function alertClip(buffer,bus,gain,delay){
  if(!buffer)return
  const source=ac.createBufferSource(),level=ac.createGain()
  source.buffer=buffer;level.gain.value=gain;source.connect(level).connect(bus)
  source.onended=()=>alerts.delete(source)
  alerts.add(source);source.start(ac.currentTime+delay,0,buffer.duration)
 }
 function rush({weight=0,pan=0,blocked=false}){
  const amount=Math.min(1,weight)
  if(!amount&&running){
   fade(running.volume.gain,0,.074)
   running.source.stop(ac.currentTime+.36);running=null
  }
  if(amount&&boots){
   if(!running){
    const source=ac.createBufferSource(),volume=ac.createGain(),stereo=ac.createStereoPanner?.()
    source.buffer=boots;source.loop=true;source.loopStart=0;source.loopEnd=boots.duration
    volume.gain.value=0;source.connect(volume)
    if(stereo)volume.connect(stereo).connect(master)
    else volume.connect(master)
    source.start(ac.currentTime,0)
    running={source,volume,stereo}
   }
   fade(running.volume.gain,amount*(blocked?.64:1.25),.12)
   if(running.stereo)fade(running.stereo.pan,.74*pan,.15)
   running.source.playbackRate.value=.94+.19*amount
  }
  if(Math.abs(pressure-amount)>.055||!amount&&pressure){pressure=amount;balance()}
 }
 // Spoken lines go to the effects bus, independent of music volume.
 // Reserve one source. Moving the listener never retriggers the sample.
 let dialogue,voice
 const whispers=load('whispers').then(buffer=>{dialogue=buffer})
 function silence(){
  if(!voice)return
  const {source,volume}=voice
  voice=null
  fade(volume.gain,0,.025)
  source.stop(ac.currentTime+.12)
  fade(duck.gain,1,.21)
 }
 function speech(type,{line,distance,pan,...where}){
  if(type==='silence'){silence();return true}
  const gain=1.175*levelAt(where,true)/(1+.081*Math.max(0,distance-2))
  if(type==='whisperMove'){
   if(voice){
    fade(voice.volume.gain,gain,.045)
    if(voice.stereo)fade(voice.stereo.pan,.91*pan,.035)
   }
   return true
  }
  const offset=line*3
  if(!dialogue||screen!=='play'||!Number.isInteger(line)||line<0||offset+2.97>dialogue.duration)return true
  silence()
  const source=ac.createBufferSource(),volume=ac.createGain(),stereo=ac.createStereoPanner?.()
  source.buffer=dialogue
  source.connect(volume);volume.gain.value=gain
  if(stereo){stereo.pan.value=.91*pan;volume.connect(stereo).connect(master)}
  else volume.connect(master)
  source.onended=()=>{if(voice?.source===source)voice=null}
  source.start(ac.currentTime,offset,2.97)
  voice={source,volume,stereo}
  fade(duck.gain,.43,.064)
  duck.gain.setTargetAtTime(1,ac.currentTime+2.22,.32)
  return true
 }
 function cue(type,location={}){
  const {distance=0,pan=0,kind}=location
  if(type==='hordeAlarm'){
   if(screen!=='play')return true
   silence()
   alertClip(alarm,mix,1.68,0)
   alertClip(howl,master,.86,.38)
   fade(duck.gain,.32,.035);duck.gain.setTargetAtTime(1,ac.currentTime+1.48,.35)
   return !!howl
  }
  if(type==='stampede'){
   if(screen==='play')rush(location)
   return true
  }
  if(type==='whisper'||type==='whisperMove'||type==='silence')return speech(type,{...location,distance,pan})
  if(Object.hasOwn(intensity,type)){
   if(drive!==intensity[type]){drive=intensity[type];balance()}
   return playing
  }
  // Share the positional effects bus, crowd budget and occlusion filter.
  // Leave the warning channels free for dives even during a full brood.
  const baby=type==='giggle'
  if(baby&&(!giggle||screen!=='play'||distance>23))return true
  if(!baby&&(!bank||!Object.hasOwn(voices,type)))return false
  const [first,gain,cooldown,warning]=baby?[0,.84,.76,false]:voices[type],now=ac.currentTime
  // Reserve two channels for the wind-up of a swipe or a dive.
  if(now<(last.get(type)??0)||active.size>=(warning?7:5))return true
  const source=ac.createBufferSource()
  const variation=take.has(type)?1-take.get(type):Math.floor(Math.random()*2)
  const offset=baby?0:(first+variation)*2
  const duration=baby?giggle.duration:1.95
  source.buffer=baby?giggle:bank
  if(offset+duration>source.buffer.duration)return false
  source.playbackRate.value=baby?(.82+variation*.19+Math.random()*.08):
   (kind==='The Cantor'?.77:kind==='Ravager'?.88:kind==='Thrall'?1.18:1)*(.95+Math.random()*.1)
  const {volume,release}=emitter(ac,master,{...location,pan,distance},
   p=>gain*levelAt(p,warning)/(1+Math.max(0,p.distance-2)*(warning?.086:.16)),.91,2.8)
  source.connect(volume)
  source.onended=()=>{release?.();active.delete(source)}
  source.start(now,offset,duration)
  active.add(source);last.set(type,now+cooldown);take.set(type,variation)
  if(warning){
   if(voice)silence()
   fade(duck.gain,.42,.032)
   duck.gain.setTargetAtTime(1,now+.31,.23)
  }
  return true
 }
 return {
  ready:Promise.all([music,calls,whispers,herd,brood]),cue,
  volume(value){level=value;balance()},
  screen(value){
   if(value!=='play'){
    silence();rush({})
    for(const source of alerts)source.stop(ac.currentTime)
    alerts.clear()
   }
   screen=value
   if(value==='home'||value==='brief')drive=intensity.choir
   balance()
  }
 }
}
