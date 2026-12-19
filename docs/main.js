import {loadReports} from './report.js'
import {handheld} from './touch.js'
document.documentElement.classList.toggle('handheld', handheld)
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const title=$('#title'),ctx=title.getContext('2d')
document.fonts.load("500px Anton").then(()=>{
 ctx.font='500px Anton';ctx.fillStyle='#eee9dd';ctx.textBaseline='alphabetic'
 for(let [word,y] of [['LAST',453],['LIGHT',930]]){
  let m=ctx.measureText(word)
  ctx.save();ctx.translate(0,y);ctx.scale(960/m.width,440/m.actualBoundingBoxAscent);ctx.fillText(word,0,0);ctx.restore()
 }
 let img=ctx.getImageData(0,0,960,942)
 for(let i=0;i<img.data.length;i+=4){let n=Math.random()**4*51;for(let j=0;j<3;j++)img.data[i+j]-=n}
 ctx.putImageData(img,0,0);ctx.globalCompositeOperation="destination-out"
 let seed=235,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<8600;i++){ctx.globalAlpha=.15+rnd()*.8;let x=rnd()*960,y=rnd()*942,s=.5+rnd()**5*5;for(let j=0;j<6;j++)ctx.fillRect(x+rnd()*s*2,y+rnd()*s,s*rnd(),s*rnd())}
 for(let i=0;i<150;i++){ctx.globalAlpha=rnd()*.7;let x=rnd()*960,y=rnd()*942;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rnd()*100,y-10-rnd()*120);ctx.lineWidth=rnd()*1.6;ctx.stroke()}
})
for(let i=0;i<(handheld?14:45);i++){let e=document.createElement('i');e.style.cssText='left:'+Math.random()*95+'%;bottom:'+Math.random()*50+'%;width:'+(1+Math.random()*2)+'px;height:'+Math.random()*4+'px;animation-delay:-'+Math.random()*16+'s;animation-duration:'+(6+Math.random()*10)+'s';$('#ash').append(e)}
const pref={vol:65,sense:43,quality:1,motion:!handheld}
try{Object.assign(pref,JSON.parse(localStorage.getItem('lastLightSettings')))}catch{}
let ac,master,noise,rifle,muted=false
function audioInit(){
 if(!window.AudioContext)return
 if(ac){ac.resume();return}
 ac=new AudioContext();master=ac.createGain();const limiter=ac.createDynamicsCompressor()
 limiter.threshold.value=-8;limiter.ratio.value=7;limiter.attack.value=.002;limiter.release.value=.16
 master.connect(limiter).connect(ac.destination);master.gain.value=muted?0:pref.vol*.007
 rifle=loadReports(ac)
 noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);let a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 for(let f of [43.65,65.38,87.6,130.81]){let o=ac.createOscillator(),g=ac.createGain();g.gain.value=.033;o.frequency.value=f;o.connect(g).connect(master);o.start()}
 let wind=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=ac.createGain();wind.buffer=noise;wind.loop=true;filter.frequency.value=320;g.gain.value=.11;wind.connect(filter).connect(g).connect(master);wind.start()
}
function sound(type){
 if(!ac||muted)return
 function tone(f,to,d,v,delay=0,w='sine'){
 let t=ac.currentTime+delay,o=w==='noise'?ac.createBufferSource():ac.createOscillator(),g=ac.createGain(),osc=o
 if(w==='noise'){o.buffer=noise;osc=ac.createBiquadFilter();osc.type='lowpass';o.connect(osc)}else o.type=w
 osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+d)
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 osc.connect(g).connect(master);o.start(t);o.stop(t+d)
 }
 const hiss=(...p)=>tone(...p,'noise')
 if(type==='shot')rifle(master)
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
 if(type==='wings'){
  for(let i=0;i<13;i++)hiss(900+Math.random()*2900,100,.19,.19+Math.random()*.13,.081*i+Math.random()*.032)
  tone(190,48,1.12,.13,0,'triangle');tone(3360,1480,.23,.032,.23)
 }
 if(type==='climb'){hiss(4800,390,.28,.23);tone(130,41,.18,.14,0,'triangle')}
 if(type==='shriek'){
  tone(385,1180,.56,.085,0,'sawtooth');tone(763,1670,.41,.045,.057,'triangle')
  hiss(2700,310,.78,.32,.04);tone(148,44,.72,.16,.19)
 }
 if(type==='step')hiss(470,80,.19,.29,0)
}
function volume(){if(master)master.gain.value=muted?0:pref.vol*.007;$('#audio use').setAttribute('href',muted||!pref.vol?'#mute':'#sound')}
for(let key in pref){let el=$('#'+key),out=$('#'+key+'Out');if(key==='motion')el.checked=pref[key];else el.value=pref[key];if(out)out.value=pref[key]+'%'
 el.oninput=()=>{pref[key]=key==='motion'?el.checked:+el.value;if(out)out.value=el.value+'%';try{localStorage.setItem('lastLightSettings',JSON.stringify(pref))}catch{}if(key==='vol'){muted=false;volume();sound('ui')}game?.resize()}}
volume()
document.addEventListener('pointerdown',audioInit,{capture:true})
document.addEventListener('visibilitychange',()=>{
 if(!ac)return
 if(document.hidden)ac.suspend().catch(()=>{})
 else ac.resume().catch(()=>{})
})
document.addEventListener('click',e=>{if(e.target.closest('button')){audioInit();sound('ui')}},true)
$('#audio').onclick=()=>{muted=!muted;if(!muted&&pref.vol===0){pref.vol=65;$('#vol').value=65;$('#volOut').value='65%'}volume()}
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#fullscreen').hidden=true}}
if(!document.fullscreenEnabled)$('#fullscreen').hidden=true
let state='home',game,sub,loading=false
function screen(name){
 state=name;for(let id of ['home','brief','world','hud','utility','art','ash'])$('#'+id).hidden=!({home:['home','utility','art','ash'],brief:['brief','art'],play:['world','hud'],paused:['world'],end:['world']}[name].includes(id))
 panel(['paused','end'].includes(name)?name:null)
}
function panel(name){
 sub=name;$('#overlay').hidden=!name;$('#dismiss').hidden=name==='end'
 for(let id of ['manual','settings','paused','end'])$('#'+id).hidden=name!==id
 $('#overlay').scrollTop=0
}
all('[data-panel]').forEach(e=>e.onclick=()=>panel(e.dataset.panel))
all('[data-back]').forEach(e=>e.onclick=()=>{game?.stop();screen('home')})
function back(){
 if(loading)return
 if(state==='play'){game.pause();return}
 if(sub==='paused'){resume();return}
 if(sub==='end'||state==='brief'){screen('home');return}
 panel(state==='paused'?'paused':null)
}
$('#dismiss').onclick=back
window.addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP'&&['play','paused'].includes(state))back();else if(e.code==='Enter'&&state==='home'&&!sub&&document.activeElement===document.body)brief()})
const entries=[[-8,8],[0,13],[8,8]],spots=[[-7,-10],[0,-10],[7,-10],[-7,-5],[0,-5],[7,-5],[-7,0],[0,0],[7,0],[-7,5],[0,5],[7,5],[0,10]]
let entry=1,load=0,selected=new Set()
function brief(){screen('brief');draw();$('#brief').scrollTop=0;import('./game.js').catch(()=>{})}
$('#plan').onclick=brief;$('#again').onclick=brief
function draw(){
 if(handheld)$('#trapNote').textContent='Tap up to three blue circles. Use Trap during the assault to place any you keep.'
 for(let [id,labels,sel] of [['entry',['West aisle','Nave','East aisle'],entry],['load',['Assault rifle','Crossbow'],load]]){
 $('#'+id).innerHTML=labels.map((s,i)=>'<button class="'+(i===sel?'sel':'')+'" aria-pressed="'+(i===sel)+'">'+s+'</button>').join('')
 all('#'+id+' button').forEach((b,i)=>b.onclick=()=>{if(id==='entry')entry=i;else load=i;draw()})
 }
 $('#weaponNote').textContent=load?'Silent, lethal silver bolts. Switch to the rifle with 1.':'Automatic fire, 30-round magazine. Switch to the crossbow with 2.'
 if(handheld)$('#weaponNote').textContent=(load?'Silent, lethal silver bolts.':'Automatic fire, 30-round magazine.')+' Tap Swap to switch weapons.'
 $('#count').textContent=selected.size+' / 3 PLACED'
 let m='<g stroke="#ad9f84" fill="#201f1cd9" stroke-width="4"><path d="M60 395V35H125L150 12H210L235 35H300V395H206V405H154V395Z"/><path d="M140 67h80v14h-80z" stroke-width="2"/></g><g fill="#bbb099" font-size="12" font-family="monospace" text-anchor="middle"><text x="180" y="54">ALTAR</text><text x="180" y="426">SOUTH</text></g>'
 for(let x of [132,228]){for(let z=-12.5;z<=12.5;z+=5)m+='<circle fill="#796f5e" cx="'+x+'" cy="'+(215+12*z)+'" r="8"/>';for(let z of [-7.5,-2.5,2.5,7.5])m+='<rect x="'+(x<180?140:192)+'" y="'+(211+z*12)+'" width="28" height="8" fill="#564937"/>'}
 for(let z of [-10,-5,0,5,10])m+='<path stroke="#f4ac55" stroke-width="6" d="M60 '+(198+12*z)+'v34"/><path stroke="#efaf6159" stroke-dasharray="4 5" d="M63 '+(215+12*z)+'h216"/>'
 m+='<g font-family="Barlow" fill="#f5bd78" font-size="14"><text transform="translate(36 264) rotate(-90)">WEST · SUNLIGHT</text></g>'
 for(let [i,[x,z]] of [...spots,...entries].entries()){
 let door=i>=spots.length,n=i-spots.length,chosen=door?entry===n:selected.has(i),c=door?'#ff6942':'#89dbff'
 m+='<g transform="translate('+(x*12+180)+' '+(215+12*z)+')" tabindex="0" role="button" aria-label="'+(door?['West aisle','Nave','East aisle'][n]:'Trap site '+(i+1))+'" aria-pressed="'+chosen+'" data-i="'+i+'"><circle r="23" fill="transparent" stroke="none"/><circle r="15" fill="'+(chosen?c:'#161717')+'" stroke="'+c+'" stroke-width="'+(chosen?2:1)+'"/><path d="'+(door?'M-6 5L0 -6L6 5L0 2Z':chosen?'M-6 0L-1 5L7 -5':'M-5 0H5M0 -5V5')+'" fill="none" stroke="'+(chosen?'#181411':c)+'" stroke-width="2"/></g>'
 }
 $('#map').innerHTML=m
 all('#map [role]').forEach(b=>{let click=()=>{let i=+b.dataset.i;if(i>=spots.length)entry=i-spots.length;else if(selected.has(i))selected.delete(i);else if(selected.size<3)selected.add(i);else{$('#count').textContent='3 / 3 · REMOVE ONE FIRST';return}sound('ui');draw()};b.onclick=click;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click()}}})
}
function finish(stats){
 screen('end');$('#end h2').textContent=stats.kills===8?'Lair cleared':'Hunter fallen'
 $('#end p').textContent=stats.kills===8?'St. Vesper is silent. You ended the coven before nightfall.':'The coven survived the assault. Try a different entry or lead them into sunlight.'
 $('#results').innerHTML=[['Vampires slain',stats.kills+' / 8'],['Headshots',stats.heads],['Accuracy',stats.shots?Math.round(stats.hits/stats.shots*100)+'%':'—'],['Sunlight kills',stats.sun],['UV trap kills',stats.trap],['Open breaches',stats.holes],['Time',Math.floor(stats.time/60)+':'+String(Math.floor(stats.time%60)).padStart(2,'0')]].map(([k,v])=>'<span>'+k+'</span><b>'+v+'</b>').join('')
}
$('#deploy').onclick=async()=>{
 if(loading)return;loading=true;$('#deploy span').textContent='Entering cathedral…'
 $('#brief').inert=true
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 try{if(!game)game=(await import('./game.js')).createGame({pref,sound,finish,onPause:()=>screen('paused')})
 screen('play');game.start(entries[entry],load,[...selected].map(i=>spots[i]));sound('start')
 }catch(e){console.error(e);screen('brief');$('#weaponNote').textContent='Unable to start 3D rendering. Enable WebGL 2 or try another browser.'}
 finally{loading=false;$('#brief').inert=false;$('#deploy span').textContent='Begin assault'}
}
function resume(){screen('play');game.resume()}
$('#resume').onclick=resume;$('#pause').onclick=()=>game.pause()
