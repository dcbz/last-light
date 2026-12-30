// The recorded part of a greeting omits the live balance, weapon or
// destination. The complete text stays in the existing dialogue panel.
export function voiceLine(id,branch,plan,quiet){
 if(branch==='story')return id+'-story'
 if(branch!=='home')return null
 if(id==='shop'&&!plan.cash)return 'shop-empty'
 if(id==='training'&&!plan.points)return 'training-rest'
 if(id==='gate'&&quiet)return 'gate-quiet'
 if(id==='gate'&&plan.guest)return 'gate-guest'
 return id
}

// Follow the audio clock, including during frame drops. Average a short
// window around the syllable so the jaw leads a vowel by a few ms.
function mouth(buffer){
 const samples=buffer.getChannelData(0),n=Math.round(buffer.sampleRate*.02)
 const envelope=new Float32Array(Math.ceil(samples.length/n))
 let level=0
 for(let i=0;i<envelope.length;i++){
  const end=Math.min(samples.length,(i+2)*n)
  let sum=0
  for(let j=i*n;j<end;j+=4)sum+=samples[j]**2
  const strength=Math.min(1,Math.sqrt(sum*2/n)*5.1)
  level+=(strength-level)*(strength>level?.74:.43)
  envelope[i]=level
 }
 return envelope
}

export function keeperVoice(output){
 const cache=new Map()
 let pending,current
 function stop(){
  pending?.abort()
  pending=null
  if(current){
   const {gain,source}=current,now=gain.context.currentTime
   gain.gain.setTargetAtTime(0,now,.008)
   source.stop(now+.04)
   current=null
  }
 }
 async function play(name){
  stop()
  const master=output?.()
  if(!name||!master||master.context.state!=='running')return
  const ac=master.context,request=new AbortController()
  pending=request
  try{
   let clip=cache.get(name)
   if(!clip){
    const response=await fetch('assets/voices/'+name+'.mp3',{signal:request.signal})
    if(!response.ok)return
    const buffer=await ac.decodeAudioData(await response.arrayBuffer())
    if(request.signal.aborted)return
    clip={buffer,envelope:mouth(buffer)}
    // Keep only the few most recent clips decoded on mobile.
    if(cache.size>=4)cache.delete(cache.keys().next().value)
    cache.set(name,clip)
   }
   if(document.hidden||ac.state!=='running')return
   const source=ac.createBufferSource(),gain=ac.createGain()
   source.buffer=clip.buffer
   source.connect(gain).connect(master)
   const line=current={source,gain,start:ac.currentTime,envelope:clip.envelope}
   source.onended=()=>{
    if(current===line)current=null
    source.disconnect();gain.disconnect()
   }
   source.start()
  }catch{
   // A missing clip or suspended device must never block the choices.
  }finally{
   if(pending===request)pending=null
  }
 }
 function amplitude(){
  if(!current)return 0
  const f=(current.gain.context.currentTime-current.start)*50,i=Math.floor(f)
  return (1+i-f)*(current.envelope[i]||0)+(f-i)*(current.envelope[i+1]||0)
 }
 return {stop,play,amplitude}
}
