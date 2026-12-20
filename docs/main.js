import {weatherAudio} from './weather-audio.js'
import {createSoundtrack} from './soundtrack.js'
import {entries,entryNames,spots} from './layout.js'
import {guns,snares} from './gear.js'
import {diagram} from './plan.js'
import {makeSoundBank} from './report.js'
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
const pref={vol:65,music:65,sense:43,quality:1,motion:!handheld,lightning:!matchMedia('(prefers-reduced-motion: reduce)').matches}
try{Object.assign(pref,JSON.parse(localStorage.getItem('lastLightSettings')))}catch{}
let ac,master,playCue,soundtrack,rain,muted=false
function audioInit(){
 if(!window.AudioContext)return
 if(ac&&ac.state!=='closed'){if(ac.state!=='running')ac.resume().catch(()=>{});return}
 ac=new AudioContext();master=ac.createGain();const limiter=ac.createDynamicsCompressor()
 limiter.threshold.value=-8;limiter.ratio.value=7;limiter.attack.value=.002;limiter.release.value=.16
 master.connect(limiter).connect(ac.destination);master.gain.value=muted?0:pref.vol*.007
 const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);let a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 playCue=makeSoundBank(ac,master,noise)
 soundtrack=createSoundtrack(ac,master,state,pref.music)
 rain=weatherAudio(ac,master);rain.screen(state)
}
function sound(type,location){
 if(type==='weather')return rain?.zone(location.area)
 if(!ac||muted||ac.state==='closed'||ac.state==='interrupted')return
 if(type==='thunder')return rain?.thunder()
 if(!soundtrack?.cue(type,location))playCue?.(type,location)
}
function volume(){if(master)master.gain.value=muted?0:pref.vol*.007;$('#audio use').setAttribute('href',muted||!pref.vol?'#mute':'#sound')}
for(let key in pref){let el=$('#'+key),out=$('#'+key+'Out');if(el.type==='checkbox')el.checked=pref[key];else el.value=pref[key];if(out)out.value=pref[key]+'%'
 el.oninput=()=>{pref[key]=el.type==='checkbox'?el.checked:+el.value;if(out)out.value=el.value+'%';try{localStorage.setItem('lastLightSettings',JSON.stringify(pref))}catch{}if(key==='vol'){muted=false;volume();sound('ui')}else if(key==='music')soundtrack?.volume(pref.music);else game?.resize()}}
volume()
document.addEventListener('pointerdown',audioInit,{capture:true})
document.addEventListener('visibilitychange',()=>{
 if(!ac)return
 if(document.hidden)ac.suspend().catch(()=>{})
 else ac.resume().catch(()=>{})
})
document.addEventListener('click',e=>{if(e.target.closest('button')){audioInit();sound('ui')}},true)
$('#audio').onclick=()=>{muted=!muted;if(!muted&&pref.vol===0){pref.vol=65;$('#vol').value=65;$('#volOut').value='65%'}volume()}
const fullControls=all('[data-full]'),root=document.documentElement
const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
const requestFull=root.requestFullscreen||root.webkitRequestFullscreen
const exitFull=document.exitFullscreen||document.webkitExitFullscreen
function reflectFullscreen(){
 for(const button of fullControls){
  button.hidden=!requestFull||!exitFull||(document.fullscreenEnabled??document.webkitFullscreenEnabled)===false
  button.querySelector('span').textContent=isFull()?'Exit fullscreen':'Fullscreen'
  button.setAttribute('aria-pressed',String(isFull()))
 }
}
async function fullscreen(){
 if(!requestFull||!exitFull)return
 try{
  if(isFull())await exitFull.call(document)
  else await requestFull.call(root)
 }catch{
  for(const b of fullControls)b.querySelector('span').textContent='Fullscreen unavailable'
 }
}
for(const button of fullControls)button.onclick=fullscreen
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,()=>{
 reflectFullscreen();game?.resize()
})
reflectFullscreen()
window.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat)fullscreen()})
let state='home',game,sub,loading=false
function screen(name){
 state=name;soundtrack?.screen(name);rain?.screen(name);for(let id of ['home','brief','world','hud','utility','art','ash'])$('#'+id).hidden=!({home:['home','utility','art','ash'],brief:['brief','art'],play:['world','hud'],paused:['world'],end:['world']}[name].includes(id))
 panel(['paused','end'].includes(name)?name:null)
}
function panel(name){
 sub=name;$('#overlay').hidden=!name;$('#dismiss').hidden=name==='end'
 for(let id of ['manual','settings','mapView','paused','end'])$('#'+id).hidden=name!==id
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
let entry=1,load={primary:0,secondary:1,trap:0},selected=new Set()
try{
 const saved=JSON.parse(localStorage.getItem('lastLightKit'))
 if(saved&&guns[saved.primary]&&guns[saved.secondary]&&saved.primary!==saved.secondary&&snares[saved.trap])load=saved
}catch{}
function brief(){screen('brief');draw();$('#brief').scrollTop=0;import('./game.js').catch(()=>{})}
$('#plan').onclick=brief;$('#again').onclick=brief
function draw(){
 const weapons=guns.map(g=>g.name)
 for(const [id,labels,sel] of [['entry',entryNames,entry],['load',weapons,load.primary],
  ['second',weapons,load.secondary],['snare',snares.map(s=>s.name),load.trap]]){
  $('#'+id).innerHTML=labels.map((s,i)=>'<button class="'+(i===sel?'sel':'')+'" aria-pressed="'+(i===sel)+'">'+s+'</button>').join('')
  all('#'+id+' button').forEach((b,i)=>b.onclick=()=>{
   if(id==='entry')entry=i
   else if(id==='snare')load.trap=i
   else{
    const [slot,other]=id==='load'?['primary','secondary']:['secondary','primary']
    if(i===load[other])load[other]=load[slot]
    load[slot]=i
   }
   try{localStorage.setItem('lastLightKit',JSON.stringify(load))}catch{}
   draw()
  })
 }
 $('#weaponNote').textContent=[load.primary,load.secondary].map(id=>guns[id].desc).join(' ')
 $('#trapNote').textContent=snares[load.trap].desc+' '+(handheld?'Tap':'Click')+' blue circles to pre-place traps or carry them in.'
 $('#count').textContent=selected.size+' / 3 PLACED'
 $('#map').innerHTML=diagram({entry,selected})
 all('#map [role]').forEach(b=>{let click=()=>{let i=+b.dataset.i;if(i>=spots.length)entry=i-spots.length;else if(selected.has(i))selected.delete(i);else if(selected.size<3)selected.add(i);else{$('#count').textContent='3 / 3 · REMOVE ONE FIRST';return}sound('ui');draw()};b.onclick=click;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click()}}})
}
function elapsed(seconds){
 return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
function finish(stats){
 screen('end');$('#end h2').textContent=stats.escaped?'Extracted':'Hunter fallen'
 $('#end p').textContent=stats.escaped?'The Cantor is dead. You made it out of St. Vesper before nightfall.':stats.cantor?'The horde caught you. Use holy water to clear the route to the south doors.':'The rite continues. Try the other approach or use the bell to stagger the pack.'
 let best=0
 try{
  best=Number(localStorage.getItem('lastLightRitualTime'))||0
  if(stats.escaped&&(!best||stats.time<best)){
   best=stats.time;localStorage.setItem('lastLightRitualTime',String(best))
  }
 }catch{}
 const results=[['Cantor',stats.cantor?'Slain':'Alive'],['Vampires slain',stats.kills+' / 8'],['Thralls slain',stats.thralls],['Best thrall streak',stats.bestStreak],['Headshots',stats.heads],['Accuracy',stats.shots?Math.round(stats.hits/stats.shots*100)+'%':'—'],['Sunlight kills',stats.sun],['Hand stakes',stats.stake],['Stake trap kills',stats.trap],['Knockdowns',stats.downs],['Open breaches',stats.holes],['Time',elapsed(stats.time)]]
 if(best)results.push(['Fastest escape',elapsed(best)])
 $('#results').innerHTML=results.map(([k,v])=>'<span>'+k+'</span><b>'+v+'</b>').join('')
}
$('#deploy').onclick=async()=>{
 if(loading)return;loading=true;$('#deploy span').textContent='Entering cathedral…'
 $('#brief').inert=true
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 try{if(!game)game=(await import('./game.js')).createGame({pref,sound,finish,onPause:()=>screen('paused')})
 screen('play');game.start(entries[entry],{...load},[...selected].map(i=>spots[i]));sound('start')
 }catch(e){console.error(e);screen('brief');$('#weaponNote').textContent='Unable to start 3D rendering. Enable WebGL 2 or try another browser.'}
 finally{loading=false;$('#brief').inert=false;$('#deploy span').textContent='Begin assault'}
}
function resume(){if($('#resume').disabled)return;screen('play');game.resume()}
$('#resume').onclick=resume;$('#pause').onclick=()=>game.pause()
