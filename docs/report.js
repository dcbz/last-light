// Bake the close crack, action, wall reflections and decay into a small stereo
// sample bank. A long burst only needs one new buffer source per round.
export function report(rate,variant){
 const n=Math.round(rate*1.54),channels=[new Float32Array(n),new Float32Array(n)]
 let seed=5179+variant*31
 const noise=()=>((seed=seed*16807%2147483647)/1073741823.5)-1
 const tau=2*Math.PI
 const dry=new Float32Array(Math.floor(.26*rate))
 let bass=0,mid=0,last=0,phase=0
 for(let i=0;i<dry.length;i++){
  const t=i/rate,w=noise()
  bass+=.035*(w-bass);mid+=.39*(w-mid)
  phase+=tau*(64+5*variant+152*Math.exp(-t*61))/rate
  const attack=1-Math.exp(-t*6500)
  const snap=(w-last)*1.13*Math.exp(-t*155)
  const pressure=(.67*Math.sin(phase)+3.2*bass)*Math.exp(-t*25)
  const bark=(2*mid+.24*w)*Math.exp(-t*45)
  const mech=t<.043?0:(w+.43*Math.sin(t*14650))*.32*Math.exp(-135*(t-.043))
  dry[i]=.85*Math.tanh(attack*(snap+pressure+bark+mech))
  last=w
 }
 for(const [side,out] of channels.entries()){
  out.set(dry)
  for(let [delay,gain] of [[.027,.28],[.047,.18],[.081,.135],[.112,.114],[.148,.066],[.204,.051]]){
   let lp=0,offset=Math.round((delay+noise()*.004)*rate)
   for(let i=0;i<dry.length;i++){
    lp+=.27*(dry[i]-lp)
    out[i+offset]+=lp*gain
   }
  }
  let air=0,woof=0
  const bounce=.29+.024*variant+.018*side
  for(let i=0;i<n;i++){
   const t=i/rate,v=noise()
   air+=.23*(v-air);woof+=.022*(air-woof)
   if(t>.029)out[i]+=(air*.11+woof*.43)*Math.exp(-4.65*t)
   if(t>bounce&&t<bounce+.24){
    const u=t-bounce
    out[i]+=(side?.035:.014)*(Math.sin(3820*tau*u)+.54*Math.sin(6124*tau*u))*Math.exp(-u*39)
   }
   out[i]=Math.tanh(1.18*out[i])
  }
 }
 return channels
}
export function loadReports(context){
 const bank=[]
 for(let i=0;i<3;i++){
  const pair=report(32000,i),buffer=context.createBuffer(2,pair[0].length,32000)
  pair.forEach((wave,side)=>buffer.copyToChannel(wave,side));bank.push(buffer)
 }
 let current=0
 return output=>{
  const source=context.createBufferSource()
  source.buffer=bank[current++%bank.length]
  source.playbackRate.value=.979+Math.random()*.042
  source.connect(output);source.start()
 }
}
