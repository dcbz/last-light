import {loadArmory,slots} from './weapon-audio.js'
import {emitter,levelAt} from './spatial.js'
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

// Render the flutter and dive warning once. In combat each cue uses a
// single source, without a burst of new filters and oscillators on iOS.
export function attackSample(rate,kind){
 const wing=kind==='wings',samples=new Float32Array(Math.ceil(rate*(wing?1.16:.8)))
 let seed=3279
 const noise=()=>((seed=seed*16807%2147483647)/1073741823.5)-1
 const tau=2*Math.PI
 function sweep(start,duration,from,to,level,filtered){
  const offset=Math.round(start*rate),n=Math.ceil(duration*rate)
  let phase=0,low=0
  for(let i=0;i<n&&offset+i<samples.length;i++){
   const u=i/n,freq=from*(to/from)**u
   const env=level*Math.min(1,i/(.003*rate))*Math.exp(-6.4*u)
   if(filtered){
    low+=(1-Math.exp(-tau*freq/rate))*(noise()-low)
    samples[offset+i]+=low*env
   }else{
    phase+=tau*freq/rate
    samples[offset+i]+=(Math.sin(phase)+.22*Math.sin(2*phase))*env
   }
  }
 }
 if(wing){
  for(let i=0;i<13;i++)sweep(.081*i+.016*(1+noise()),.19,2350+1350*noise(),115,.32+.09*noise(),true)
  sweep(0,1.12,190,48,.13);sweep(.23,.23,3360,1480,.032)
 }else{
  sweep(0,.56,385,1180,.102);sweep(.057,.41,763,1670,.045)
  sweep(.04,.74,2700,310,.32,true);sweep(.19,.58,148,44,.16)
 }
 return samples
}
export function loadAttacks(context){
 const bank={}
 for(const kind of ['wings','shriek']){
  const wave=attackSample(32000,kind)
  const buffer=context.createBuffer(1,wave.length,32000)
  buffer.copyToChannel(wave,0);bank[kind]=buffer
 }
 return (kind,output)=>{
  const source=context.createBufferSource()
  source.buffer=bank[kind];source.playbackRate.value=.97+Math.random()*.06
  source.connect(output);source.start()
 }
}

// All cue scheduling, including the no-delay climb, uses numeric times.
export function makeSoundBank(ac,mix,noise){
 let nextStrike=0,nextSear=0
 const armory=loadArmory(ac),rifle=loadReports(ac),attacks=loadAttacks(ac)
 play.ready=armory.ready
 return play
 function play(type,location){
  // Share a short mix budget between simultaneous pellets and wave kills.
  if(type==='rend'||type==='flesh'){
   if(ac.currentTime<nextStrike&&type==='flesh')return
   nextStrike=ac.currentTime+.047
  }
  if(type==='scald'){
   if(ac.currentTime<nextSear)return
   nextSear=ac.currentTime+.16
  }
  let master=mix
  if(location&&Number.isFinite(location.pan)){
   const step=type==='paceL'||type==='paceR'
   const warning=type==='shadowTell'||type==='shriek'||type==='wings'||type==='claw'||type==='rakeWind'||type==='bloodCall'||type==='quakeWind'
   const life=step?.23:type.startsWith('stride')?.18:type==='land'||type==='climb'||type==='thud'?.43:2.2
   // The stereo panner folds the opposite channel into the near ear.
   // Leave headroom for correlated weapon transients at hard pans.
   const weapon=Object.hasOwn(slots,type)
   const attenuation=p=>levelAt(p,warning)/(weapon?1+Math.sin(Math.abs(p.pan)*.91*Math.PI/2):1)/(step?1+.074*p.distance*p.distance:
    1+Math.max(0,p.distance-1.8)*(warning?.10:.195))
   master=emitter(ac,mix,location,attenuation,.91,life).volume
  }
  if(armory(type,master))return
  // Keep the first shot immediate on slow or offline connections.
  if(type==='quietSmg')type='quietShot'
  function tone(f,to,d,v,delay=0,w='sine',rise=0){
   const t=ac.currentTime+delay,g=ac.createGain()
   const o=w==='noise'?ac.createBufferSource():ac.createOscillator()
   let osc=o
   if(w==='noise'){
    o.buffer=noise;osc=ac.createBiquadFilter();osc.type='lowpass';o.connect(osc)
   }else o.type=w
   osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+d)
   g.gain.setValueAtTime(rise?v*.16:v,t)
   if(rise)g.gain.exponentialRampToValueAtTime(v,t+rise)
   g.gain.exponentialRampToValueAtTime(.0001,t+d)
   osc.connect(g).connect(master);o.start(t);o.stop(t+d)
  }
  // Keep the wave type in the sixth argument, even with no delay.
  const hiss=(f,to,d,v,delay=0)=>tone(f,to,d,v,delay,'noise')
  if(type==='flesh'||type==='rend'){
   const torn=type==='rend'
   tone(torn?205:152,46,.16,.31,.024)
   hiss(1760,165,.17,.59,.027)
   hiss(torn?8100:4250,570,.089,torn?.57:.32,.041)
   if(torn){
    tone(576,108,.067,.17,.052,'triangle')
    hiss(3500,220,.22,.35,.091)
   }
   return
  }
  if(type==='scald'){
   hiss(8200,950,.74,.52)
   hiss(4200,6700,.54,.29,.12)
   tone(438,163,.41,.085,.024,'triangle')
   for(let i=0;i<5;i++)hiss(7400-i*470,870,.049,.22,.066+i*.081)
   return
  }
  if(type==='span'){hiss(1800,4800,.48,.13);return}
  if(type==='click'||type==='latch'||type==='rack'){
   hiss(type==='click'?7700:4600,730,.1,.26)
   tone(type==='rack'?490:840,190,.08,.1,.004,'triangle')
   return
  }
  if(type==='brass'||type==='hull'){
   const metal=type==='brass'
   hiss(metal?7400:4100,900,.061,metal?.065:.106)
   tone(metal?3460:1380,metal?3290:1090,.115,.044)
   tone(metal?5240:2170,metal?4970:2020,.08,.026,.003)
   return
  }
  if(type==='bite'){
   tone(90,33,.23,.29);tone(77,29,.25,.18,.16)
   hiss(3400,320,.29,.34);hiss(440,158,.38,.48,.08)
   return
  }
  // A heel and a soft scrape mark the actual planted foot. Keep these
  // quieter than a charge and audible from behind nearby cover.
  if(type==='hordeAlarm'){
   for(const d of [0,.28,.91]){tone(165,47,.63,.29,d);hiss(2400,130,.45,.34,d)}
   return
  }
  if(type==='runnerStep'){
   tone(128,43,.16,.225);hiss(830,140,.14,.37);hiss(4100,670,.112,.17,.017)
   return
  }
  if(type==='paceL'||type==='paceR'){
   tone(type==='paceL'?111:98,54,.12,.078)
   tone(1750,290,.19,.086,.019,'noise')
   return
  }
  if(type==='wings'||type==='shriek')return attacks?.(type,master)
  if(type==='scan')for(const d of [0,.21,.52])tone(940,1300,.37,.115,d)
  if(type==='lure'){hiss(2200,360,.22,.25);tone(275,89,.31,.15)}
  if(type==='lurePulse'){tone(93,58,.27,.14);tone(81,50,.26,.096,.17)}
  if(type==='lantern'){tone(270,1230,.52,.17);hiss(2300,450,1.2,.23)}
  if(type==='stim'){hiss(7200,1000,.49,.2);tone(61,107,.47,.24)}
  if(type==='quietShot'){hiss(1780,240,.21,.55);tone(151,49,.23,.36);hiss(5400,620,.12,.1,.047)}
  if(type==='revolver'){
   // A sharp crack followed by the low cylinder report and hammer click.
   hiss(7900,450,.18,.87);tone(182,39,.39,.8);hiss(1410,72,.52,.66)
   hiss(5100,1450,.055,.35,.135)
  }
  if(type==='smg'){
   // Short tails leave space between rounds at full automatic speed.
   hiss(6800,380,.1,.68);tone(216,60,.115,.49);hiss(2700,660,.056,.29,.035)
  }
  if(type==='shot')rifle(master)
  if(type==='shotgun'){rifle(master);tone(126,31,.53,.87);hiss(2600,50,.79,.88);hiss(6100,310,.16,.54,.19);hiss(5000,110,.15,.63,.39)}
  if(type==='glass'){hiss(9100,1400,.67,.47);tone(2300,1310,.28,.12);tone(3440,2770,.31,.08,.08);hiss(1400,340,.76,.5,.11)}
  if(type==='courtLow'||type==='courtMid'||type==='courtHigh'){
   // Different castings, short tails so the second knock stays distinct.
   const f=type==='courtLow'?133:type==='courtMid'?182:239
   hiss(2700,210,.17,.18)
   for(const [ratio,gain] of [[1,.19],[2,.13],[2.39,.087],[3.01,.063],[4.13,.042]])
    tone(f*ratio,f*ratio*.997,2.3/Math.sqrt(ratio),gain)
  }
  if(type==='liftCatch'){
   for(const delay of [0,.13,.26]){
    tone(273,81,.18,.19,delay,'triangle');hiss(1790,118,.21,.22,delay)
   }
   tone(100,38,.61,.26,.36)
  }
  if(type==='bell'){
   for(const [f,v] of [[98,.34],[196,.28],[233,.15],[294,.11],[395,.087],[537,.04],[807,.042],[1192,.03]])tone(f,f*.998,6.8,v)
   hiss(2400,160,.7,.36)
  }
  if(type==='bless')for(const [i,f] of [294,440,587,880,1175].entries())tone(f,f*.998,2.3,.12,i*.096)
  if(type==='pulse'||type==='pursuit'){
   const loud=type==='pursuit'
   tone(87,39,.33,loud?.36:.18);tone(92,44,.26,.14,.18)
   if(loud){hiss(570,75,.32,.4);tone(73.42,73.15,.57,.14,.1,'triangle')}
  }
  if(type==='choir')for(const f of [146.83,219.6,220.8,261.63])tone(f,f*.993,4.3,.03,.1,'triangle')
  if(type==='wardBreak'){
   for(const [i,f] of [1175,880,587].entries())tone(f,f*.95,.39,.095,i*.053)
   hiss(7200,930,.34,.18)
  }
  if(type==='broodCall'){
   for(const f of [147,220,293])tone(f,f*.47,1.4,.11,0,'triangle')
   for(let i=0;i<7;i++)hiss(410,1800,.29,.15,i*.115)
  }
  if(type==='poke'||type==='sweep'||type==='dodge'){
   const wide=type==='sweep',d=wide?.31:type==='poke'?.14:.21
   hiss(wide?3300:1850,240,d,wide?.57:.32)
   hiss(610,115,d*.72,.28,.012)
   if(type!=='dodge')tone(940,430,d*.7,.048)
  }
  if(type==='drawSword'||type==='guard'){
   const clash=type==='guard'
   hiss(clash?5200:1400,clash?750:5500,clash?.105:.32,.3)
   for(const f of [1210,1983,3632])tone(f*.98,f,clash?.45:.26,clash?.085:.042,clash?0:.095)
  }
  if(type==='shadowSlip'){
   hiss(840,240,.59,.24);tone(1640,520,.72,.25,.12,'noise',.43)
   tone(111,39,.65,.17,.04,'triangle')
  }
  if(type==='shadowTell'){
   // Two dry intakes and a rising rasp. Leave a short silence before impact.
   for(const d of [0,.145]){
    hiss(7200,610,.16,.56,d)
    tone(1620,391,.15,.13,d,'triangle')
   }
   tone(470,4800,.54,.38,.19,'noise',.42)
   for(const f of [174,181])tone(f,700,.6,.105,.135,'triangle',.39)
  }
  if(type==='shadowCut'){
   hiss(8100,181,.37,.61);tone(353,46,.41,.36,0,'triangle')
   tone(124,33,.46,.42,.055);hiss(1310,107,.36,.47,.061)
  }
  if(type==='rakeWind'){
   hiss(470,6200,.93,.25);tone(173,680,.86,.091,0,'triangle')
   for(let i=0;i<3;i++)tone(1370+i*150,320,.37,.053,i*.114)
  }
  if(type==='quakeWind'){
   for(let i=0;i<4;i++){tone(114+14*i,34,.34,.22,.29*i);hiss(340,130,.19,.17,.29*i)}
  }
  if(type==='bloodCall'||type==='bloodRush'){
   const draw=type==='bloodCall'
   hiss(draw?137:3200,draw?2600:174,draw?1.16:.68,.38)
   for(let i=0;i<9;i++)tone(draw?93+i*i*4:278-i*21,draw?50+i*i*6:49,.15,.086,i*(draw?.111:.068),'triangle')
  }
  if(type==='bellDrag'){
   // A dragging lip, followed by loose links coming to rest.
   hiss(2240,139,.83,.29)
   tone(174,103,.74,.13,0,'triangle')
   for(const d of [.19,.38,.51]){
    hiss(7200,700,.066,.19,d)
    tone(809,685,.19,.087,d)
   }
  }
  if(type==='drip'){
   for(const delay of [0,.31]){
    tone(489,1240,.089,.14,delay)
    tone(271,391,.14,.18,delay+.012)
    hiss(2800,750,.057,.092,delay+.034)
   }
  }
  if(type==='siphon'){
   // A reversed breath over two rising, beating pipes.
   hiss(150,3700,1.82,.34)
   for(const f of [82,86])tone(f,369,1.8,.15,0,'triangle')
   for(const d of [0,.51,.91,1.19])tone(145,48,.27,.24,d)
  }
  if(type==='drain'){
   tone(395,52,.55,.35,0,'triangle');hiss(830,150,.56,.36)
  }
  if(type==='unsheathe'){
   hiss(370,7230,1.38,.32)
   for(const [i,f] of [530,813,1516,2475].entries())tone(f,f*1.19,1.5,.104,i*.066)
  }
  if(type==='guillotine'){
   hiss(8400,170,.4,.64);tone(774,68,.34,.21,0,'triangle')
   tone(122,32,.5,.44,.07);tone(381,356,.78,.15,.09)
  }
  if(type==='stormCall'){
   tone(73,293,1.47,.16,0,'sawtooth')
   for(let i=0;i<6;i++)hiss(6700,1500,.16,.23,.24*i)
  }
  if(type==='thunderclap'){
   hiss(9300,110,.62,.71);hiss(1800,46,1.57,.61,.055)
   tone(125,31,.78,.64);tone(69,27,1.14,.38,.18)
  }
  if(type==='curse'){tone(147,497,1.91,.21,0,'triangle');hiss(440,4020,1.92,.25)}
  if(type==='cantor'||type==='escape'){
   for(let j=0;j<3;j++){tone(98-j*8,29,1.25,.37,j*.33,'triangle');hiss(990,46,.99,.44,j*.33)}
   if(type==='cantor')attacks('shriek',master)
  }
  if(type==='draw'){hiss(3100,180,.32,.37);tone(156,85,.18,.18);hiss(420,3100,.16,.53,.25)}
  if(type==='ash'){hiss(4400,90,.92,.46);tone(81,26,.79,.5)}
  if(type==='stake'){hiss(1800,80,.31,.81);tone(137,34,.44,.71);hiss(6100,610,.1,.76,.036);tone(58,24,.8,.48,.04);tone(392,63,.51,.17,.044,'sawtooth');tone(296,56,.54,.19,.06,'triangle')}
  if(type==='bow'){hiss(9500,640,.09,.63,0);tone(260,64,.25,.33,0,'triangle');tone(148,110,.27,.14,.04);hiss(2800,180,.58,.19,.019)}
  if(type==='impact'){hiss(8100,680,.22,.22,.037);tone(1240,532,.12,.043,.055)}
  if(type==='timber'){hiss(3700,160,.28,.45,.036);tone(248,84,.16,.22,.04,'triangle');hiss(1450,210,.24,.19,.12)}
  if(type==='confirm'){tone(1480,650,.088,.115);tone(910,610,.14,.066,.036);hiss(9000,420,.12,.21,0)}
  if(type==='nock'){hiss(2400,230,.42,.22,.14);hiss(4100,330,.12,.39,.64);tone(380,160,.095,.22,.73,'triangle')}
  if(type==='ui'){tone(620,270,.07,.13);hiss(6000,130,.08,.18,0)}
  if(type==='start'){tone(120,28,1.6,.65);tone(320,100,1.4,.08);hiss(700,150,1.4,.45,0)}
  if(type==='hit'){tone(470,150,.1,.19);hiss(1100,290,.25,.36,0)}
  if(type==='reload'){[.19,.31,1.12,1.34,1.44].forEach(t=>{hiss(6500,140,.2,.38,t);tone(420,60,.1,.13,t)})}
  if(type==='burn'){hiss(6000,410,1.8,.68,0);tone(650,120,1.3,.13,0,'triangle')}
  if(type==='pain'||type==='growl'){tone(115,39,.63,.16,0,'sawtooth');hiss(950,150,.9,.5,0)}
  if(type==='climb'){hiss(4800,390,.28,.23);tone(130,41,.18,.14,0,'triangle')}
  if(type==='recoil'){hiss(6800,760,.43,.31);tone(265,91,.36,.068,0,'sawtooth');hiss(1250,320,.32,.3,.045)}
  if(type==='claw'){hiss(1250,5200,.085,.28);hiss(5900,350,.19,.47,.037);hiss(2800,210,.18,.2,.065)}
  if(type==='push'){hiss(740,3200,.19,.21);tone(157,58,.15,.086)}
  if(type==='thud'){tone(96,37,.21,.24);hiss(520,86,.22,.37);hiss(3400,610,.14,.12,.035)}
  if(type==='land'){tone(103,34,.29,.33);hiss(1250,73,.26,.58);hiss(3150,400,.18,.16,.065)}
  if(type==='strideL'||type==='strideR'){
   tone(type==='strideL'?103:94,48,.135,.095);hiss(1260,235,.146,.105,.008)
  }
  if(type==='torch'){
   hiss(520,145,.49,.062)
   for(let i=0;i<3;i++)hiss(2400+Math.random()*2800,360,.023+Math.random()*.036,.052+Math.random()*.058,Math.random()*.31)
  }
  if(type==='softStep')hiss(320,70,.14,.064)
  if(type==='slide'){
   tone(107,41,.23,.15);hiss(830,110,.41,.34)
   hiss(3600,510,.68,.21,.028);hiss(1580,195,.45,.13,.22)
  }
  if(type==='wade'||type==='wadeSoft'){
   const gain=type==='wadeSoft'?.34:1
   hiss(620,96,.24,gain*.29)
   hiss(3100,580,.29,gain*.21,.035)
   for(let i=0;i<3;i++){
    const f=330+Math.random()*390
    tone(f,f*1.68,.067,.042*gain,.045+i*.044+Math.random()*.032)
   }
  }
  if(type==='step')hiss(470,80,.19,.29,0)
 }
}
