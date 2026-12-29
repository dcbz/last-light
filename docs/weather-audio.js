// Original stereo rain and thunder. Generate once at a fixed rate so the
// storm needs no network requests or new audio work during a strike.
export const weatherRate=24000
export function weatherSamples(){
 const rate=weatherRate
 let seed=3907
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const rain=[],thunder=[]
 for(let channel=0;channel<2;channel++){
  const bed=new Float32Array(rate*6),roll=new Float32Array(rate*4)
  let low=0,mid=0,bass=0
  for(let i=0;i<bed.length;i++){
   const t=i/rate,w=rand()*2-1
   mid+=.55*(w-mid);low+=.074*(mid-low)
   bed[i]=(.118*mid+.15*low)*(.83+.12*Math.sin(t*1.0472)+.05*Math.sin(t*4.18879+channel))
  }
  // Individual impacts wrap through the loop seam.
  for(let i=0;i<620;i++){
   const at=Math.floor(rand()*bed.length),amp=.018+.135*rand()**4
   const step=(900+rand()*5200)*2*Math.PI/rate
   for(let j=0;j<580;j++){
    bed[(at+j)%bed.length]+=amp*Math.exp(-j*.014)*(.5*Math.sin(step*j)+rand()-.5)
   }
  }
  for(let i=0;i<roll.length;i++){
   const t=i/rate,w=rand()*2-1
   mid+=.32*(w-mid);low+=.067*(mid-low);bass+=.021*(low-bass)
   const crack=Math.exp(-t*17)+.36*Math.exp(-Math.abs(t-.119)*27)
   const rumble=(.7+.28*Math.cos(11*t)+.16*Math.cos(24*t+channel))*
    (Math.exp(-1.05*t)+.39*Math.exp(-3.2*Math.abs(t-.83))+.18*Math.exp(-2.3*Math.abs(t-1.74)))
   const body=.19*Math.sin(2*Math.PI*(41*t-4*Math.exp(-t*9)))
   roll[i]=Math.tanh((mid*.75+low*1.47)*crack+(bass*5+body)*rumble)*Math.min(1,t*220,4-t)
  }
  rain.push(bed);thunder.push(roll)
 }
 return {rain,thunder}
}

export function weatherAudio(ac,master){
 const {rain,thunder}=weatherSamples()
 function buffer(channels){
  const b=ac.createBuffer(2,channels[0].length,weatherRate)
  channels.forEach((samples,i)=>b.copyToChannel(samples,i))
  return b
 }
 const bed=ac.createBufferSource(),volume=ac.createGain(),filter=ac.createBiquadFilter()
 const boom=buffer(thunder)
 bed.buffer=buffer(rain);bed.loop=true
 filter.type='lowpass';volume.gain.value=0
 bed.connect(filter).connect(volume).connect(master);bed.start()
 let playing=false,area=0
 function mix(){
  filter.frequency.setTargetAtTime([4800,9800,890,420,675,535,2700,2900][area],ac.currentTime,.21)
  volume.gain.setTargetAtTime(playing?[.64,.92,.29,.11,.19,.12,.41,.44][area]:0,ac.currentTime,playing?.28:.055)
 }
 return {
  screen(name){playing=name==='play'||name==='hideout';if(name==='hideout')area=2;mix()},
  zone(i){area=i;mix()},
  thunder(){
   if(!playing)return
   const s=ac.createBufferSource(),gain=ac.createGain()
   s.buffer=boom;s.playbackRate.value=.89+Math.random()*.2
   gain.gain.value=[.62,.78,.33,.17,.26,.21,.43,.47][area]
   s.connect(gain).connect(master);s.start()
  }
 }
}
