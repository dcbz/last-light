import {entries,entryNames,spots} from './layout.js'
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
const pref={vol:65,sense:43,quality:1,motion:!handheld}
try{Object.assign(pref,JSON.parse(localStorage.getItem('lastLightSettings')))}catch{}
let ac,master,playCue,muted=false
function audioInit(){
 if(!window.AudioContext)return
 if(ac&&ac.state!=='closed'){if(ac.state!=='running')ac.resume().catch(()=>{});return}
 ac=new AudioContext();master=ac.createGain();const limiter=ac.createDynamicsCompressor()
 limiter.threshold.value=-8;limiter.ratio.value=7;limiter.attack.value=.002;limiter.release.value=.16
 master.connect(limiter).connect(ac.destination);master.gain.value=muted?0:pref.vol*.007
 const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);let a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 playCue=makeSoundBank(ac,master,noise)
 for(let f of [43.65,65.38,87.6,130.81]){let o=ac.createOscillator(),g=ac.createGain();g.gain.value=.033;o.frequency.value=f;o.connect(g).connect(master);o.start()}
 let wind=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=ac.createGain();wind.buffer=noise;wind.loop=true;filter.frequency.value=320;g.gain.value=.11;wind.connect(filter).connect(g).connect(master);wind.start()
}
function sound(type){
 if(!ac||muted||ac.state==='closed'||ac.state==='interrupted')return
 playCue?.(type)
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
let entry=1,load=0,selected=new Set()
function brief(){screen('brief');draw();$('#brief').scrollTop=0;import('./game.js').catch(()=>{})}
$('#plan').onclick=brief;$('#again').onclick=brief
function draw(){
 if(handheld)$('#trapNote').textContent='Tap up to three blue circles. Use Trap during the assault to place any you keep.'
 for(let [id,labels,sel] of [['entry',entryNames,entry],['load',['Assault rifle','Crossbow'],load]]){
 $('#'+id).innerHTML=labels.map((s,i)=>'<button class="'+(i===sel?'sel':'')+'" aria-pressed="'+(i===sel)+'">'+s+'</button>').join('')
 all('#'+id+' button').forEach((b,i)=>b.onclick=()=>{if(id==='entry')entry=i;else load=i;draw()})
 }
 $('#weaponNote').textContent=load?'Silent, lethal silver bolts. Switch to the rifle with 1.':'Automatic fire, 30-round magazine. Switch to the crossbow with 2.'
 if(handheld)$('#weaponNote').textContent=(load?'Silent, lethal silver bolts.':'Automatic fire, 30-round magazine.')+' Tap Swap to switch weapons.'
 $('#count').textContent=selected.size+' / 3 PLACED'
 $('#map').innerHTML=diagram({entry,selected})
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
function resume(){if($('#resume').disabled)return;screen('play');game.resume()}
$('#resume').onclick=resume;$('#pause').onclick=()=>game.pause()
