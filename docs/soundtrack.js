import {emitter,levelAt} from './spatial.js'
// Each pair in coven.mp3 occupies two consecutive two-second slots.
// [first take, level, minimum seconds between calls, attack warning]
const voices={
 horde:[18,.86,1.15],thrall:[2,.29,.51],thrallClaw:[4,.26,.37],thrallHit:[6,.25,.19],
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
 const last=new Map(),take=new Map(),active=new Set()
 function fade(param,value,time){
  const now=ac.currentTime
  param.cancelScheduledValues(now)
  param.setTargetAtTime(value,now,time)
 }
 function balance(){
  const live=screen==='play',quiet=screen==='paused'||screen==='end'
  fade(mix.gain,level*.005*(live?1:quiet?.29:.82),.12)
  fade(beat.gain,live?drive:quiet?.07:.31,.43)
 }
 async function load(name){
  try{
   const response=await fetch(new URL('./assets/audio/'+name+'.mp3',import.meta.url))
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
 const calls=load('coven').then(buffer=>{bank=buffer})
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
  if(type==='whisper'||type==='whisperMove'||type==='silence')return speech(type,{...location,distance,pan})
  if(Object.hasOwn(intensity,type)){
   if(drive!==intensity[type]){drive=intensity[type];balance()}
   return playing
  }
  if(!bank||!Object.hasOwn(voices,type))return false
  const [first,gain,cooldown,warning]=voices[type],now=ac.currentTime
  // Reserve two channels for the wind-up of a swipe or a dive.
  if(now<(last.get(type)??0)||active.size>=(warning?7:5))return true
  const source=ac.createBufferSource()
  const variation=take.has(type)?1-take.get(type):Math.floor(Math.random()*2)
  const offset=(first+variation)*2
  if(offset+1.95>bank.duration)return false
  source.buffer=bank
  source.playbackRate.value=(kind==='The Cantor'?.77:kind==='Ravager'?.88:kind==='Thrall'?1.18:1)*(.95+Math.random()*.1)
  const {volume,release}=emitter(ac,master,{...location,pan,distance},
   p=>gain*levelAt(p,warning)/(1+Math.max(0,p.distance-2)*(warning?.086:.16)),.91,2.8)
  source.connect(volume)
  source.onended=()=>{release?.();active.delete(source)}
  source.start(now,offset,1.95)
  active.add(source);last.set(type,now+cooldown);take.set(type,variation)
  if(warning){
   if(voice)silence()
   fade(duck.gain,.42,.032)
   duck.gain.setTargetAtTime(1,now+.31,.23)
  }
  return true
 }
 return {
  ready:Promise.all([music,calls,whispers]),cue,
  volume(value){level=value;balance()},
  screen(value){
   if(value!=='play')silence()
   screen=value
   if(value==='home'||value==='brief')drive=intensity.choir
   balance()
  }
 }
}
