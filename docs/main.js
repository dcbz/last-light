import {locker,groundRecords} from './stash.js'
import {setupControls,inputCode,keyName} from './controls.js'
import {weatherAudio} from './weather-audio.js'
import {createSoundtrack} from './soundtrack.js'
import {entries,entryNames,spots,listBuildings,useBuilding} from './layout.js'
import {greatAisle} from './abbessberg.js'
import {guns,snares,kit,plans,tools,mods,alternate,modFor} from './gear.js'
import {grades,slots,inventory,bountyTrait,signatures,choirLock} from './progression.js'
import {rollContract,hunts,huntStage,bountyText} from './contracts.js'
import {retireGL} from './gl.js'
import {coop} from './coop-hideout.js'
import {hunt} from './coop-hunt.js'
import {seatRoll} from './coop.js'
import {refuse} from './endgame-boss.js'
import {diagram} from './plan.js'
import {makeSoundBank} from './report.js'
import {handheld} from './touch.js'
document.documentElement.classList.toggle('handheld', handheld)
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const controls=setupControls(handheld)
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
const pref={subtitles:true,vol:65,music:65,sense:43,quality:1,motion:!handheld,lightning:!matchMedia('(prefers-reduced-motion: reduce)').matches,vrTurn:1,vrSpeed:130,vrStab:true}
try{Object.assign(pref,JSON.parse(localStorage.getItem('lastLightSettings')))}catch{}
// Use supported values even when the browser restores an older profile.
if(![.75,1,1.5].includes(Number(pref.quality)))pref.quality=1
if(pref.vrTurn!==0&&pref.vrTurn!==1)pref.vrTurn=1
if(![90,130,180].includes(pref.vrSpeed))pref.vrSpeed=130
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
 el.oninput=()=>{pref[key]=el.type==='checkbox'?el.checked:+el.value;if(out)out.value=el.value+'%';try{localStorage.setItem('lastLightSettings',JSON.stringify(pref))}catch{}if(key==='vol'){muted=false;volume();sound('ui')}else if(key==='music')soundtrack?.volume(pref.music);else if(state==='hideout')house.resize();else game?.resize()}}
function syncTurnSpeed(){
 const speed=$('#vrSpeed')
 speed.disabled=pref.vrTurn!==1
 speed.parentElement.hidden=speed.disabled
}
$('#vrTurn').addEventListener('input',syncTurnSpeed)
syncTurnSpeed()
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
const display={}
let state='home',game,sub,loading=false,house,fromHouse=false,previous
function screen(name){
 state=name;soundtrack?.screen(name);rain?.screen(name);for(let id of ['home','brief','world','hud','utility','art','ash','refuge'])$('#'+id).hidden=!({home:['home','utility','art','ash'],brief:['brief','art'],hideout:['world','refuge'],rest:['world'],play:['world','hud'],paused:['world'],end:['world']}[name].includes(id))
 panel(['paused','end'].includes(name)?name:null)
}
function panel(name){
 sub=name;$('#overlay').hidden=!name;$('#dismiss').hidden=name==='end'
 $('#overlay').classList.toggle('editing',name==='controls')
 for(let id of ['lobby','controls','manual','settings','mapView','paused','end','refugeMenu','departure'])$('#'+id).hidden=name!==id
 $('#overlay').scrollTop=0
 if(name==='controls'){
  $('#controlsStatus').textContent=''
  $('#dismiss').focus({preventScroll:true})
 }
 $('#home').inert=!!name;$('#utility').inert=!!name
}
all('[data-panel]').forEach(e=>e.onclick=()=>panel(e.dataset.panel))
all('[data-back]').forEach(e=>e.onclick=()=>{
 if(state==='brief'&&fromHouse)return returnToHouse()
 if(state==='paused'){hunt.end(true);contract=null}
 game?.stop();house?.stop();screen('home')
})
function back(){
 if(loading)return
 if(state==='hideout')return houseMenu()
 if(state==='rest'){
  if(!$('#inspection').hidden||sub==='refugeMenu'||sub==='departure')return returnToHouse()
  return panel('refugeMenu')
 }
 if(state==='brief'&&fromHouse)return returnToHouse()
 if(state==='play'){game.pause();return}
 if(sub==='paused'){resume();return}
 if(sub==='end'||state==='brief'){screen('home');return}
 panel(state==='paused'?'paused':null)
}
$('#dismiss').onclick=$('#controlsDone').onclick=back
window.addEventListener('keydown',e=>{
 if($('#locker').open||e.repeat||e.defaultPrevented||e.metaKey)return
 const code=inputCode(e.code)
 if(code==='Escape'){back();return}
 if(sub&&sub!=='paused'&&sub!=='refugeMenu')return
 if(!['play','hideout'].includes(state)&&['Tab','Space','Enter'].includes(code)&&e.target.closest?.('button,select,input'))return
 if(code===controls.keys.pause&&['play','paused','hideout','rest'].includes(state)){e.preventDefault();back();return}
 if(code===controls.keys.fullscreen&&(!e.ctrlKey||code==='ControlLeft')&&(!e.altKey||code==='AltLeft')){e.preventDefault();fullscreen();return}
 if(code==='Enter'&&state==='home'&&!sub&&document.activeElement===document.body)enterHouse()
})
let contract,riteCount,rollSeat,focus=0,entry=1,building='vesper',lastGround='vesper',load=kit(0),selected=new Set()
const stash=locker(()=>load,save,()=>state==='brief',brief)
// A saved Choir plan needs the hunter's record before its ground can be restored.
// Each plan keeps its own entrance while switching between the grounds.
const entrances={abbessberg:greatAisle}
function selectGround(id){
 if(building===id)return
 entrances[building]=entry
 building=id
 entry=entrances[id]??1
}
function activatePlan(){
 useBuilding(building)
 if(!entries[entry])entry=0
 for(const i of selected)if(!spots[i])selected.delete(i)
}
let kitKey='lastLightKit'
function restoreKit(){
 try{
  const saved=JSON.parse(localStorage.getItem(kitKey))
  if(saved&&guns[saved.primary]&&guns[saved.secondary]&&saved.primary!==saved.secondary&&snares[saved.trap]){
   load=kit(saved)
   if(Number.isInteger(saved.focus)&&saved.focus>=0&&saved.focus<5)focus=saved.focus
   if(Number.isInteger(saved.entry))entry=saved.entry
   if(listBuildings().some(b=>b.id===saved.building&&b.playable&&stash.available(0,b.id)))building=saved.building
   if(Array.isArray(saved.sites))selected=new Set(saved.sites.filter(Number.isInteger).slice(0,3))
  }
 }catch{}
 activatePlan()
}
restoreKit()
coop.configure({choirReady:()=>!refuse(stash.profile(),load),onSeat(seat){
 if(seat!==2)return
 stash.guest()
 kitKey='lastLightKit:guest'
 contract=null
 restoreKit()
 if(!stash.available(0,building)){building='vesper';activatePlan()}
 if(state==='hideout'){house.stop();returnToHouse()}
 else if(state==='brief')draw()
}})
// BroadcastChannel pairs same-profile windows only. Surface the table
// before loading a 3D hideout and keep the role visible at deployment.
let lobbyFull=false
function lobbyStatus(text){
 const status=$('#lobbyStatus')
 if(status.textContent!==text)status.textContent=text
}
coop.configure({
 onFull(){lobbyFull=true;lobbyStatus('Both seats are taken. Close a hunter window and try again.')},
 onUnavailable(){lobbyStatus('Local co-op requires a browser that supports BroadcastChannel.')},
 onPresence(live,host,ready){
  const role=host?'Host':'Guest'
  const text=live?role+' · '+(ready?'2 hunters ready':'Connecting partner…'):''
  const status=$('#teamStatus')
  if(status.textContent!==text)status.textContent=text
  status.hidden=!live
  if(sub!=='lobby'||lobbyFull)return
  $('#secondWindow').hidden=!host||live
  $('#coopPlan').hidden=!live||!ready
  if(live)$('#popupError').hidden=true
  lobbyStatus(live?text+(host?' · You start the hunt.':' · Choose your kit. The host starts the hunt.'):
   host?'Host · Waiting for a second hunter':'Guest · Waiting for host')
 }
})
function localCoop(){
 panel('lobby')
 $('#popupError').hidden=$('#secondWindow').hidden=$('#coopPlan').hidden=true
 lobbyStatus('Finding hunters…')
 if(lobbyFull){coop.stop();lobbyFull=false}
 try{coop.start()}catch{lobbyStatus('Browser privacy settings blocked local co-op.')}
}
$('#localCoop').onclick=localCoop
$('#secondWindow').onclick=()=>{
 const url=new URL(location.href)
 url.searchParams.set('coop','join')
 const partner=window.open(url.href,'lastlightPartner','popup,width=860,height=700')
 $('#popupError').hidden=!!partner
 partner?.focus()
}
$('#coopPlan').onclick=brief
if(new URLSearchParams(globalThis.location?.search).get('coop')==='join')localCoop()
function save(){
 activatePlan()
 try{localStorage.setItem(kitKey,JSON.stringify({...load,entry,focus,building,sites:[...selected]}))}catch{}
 if(state==='brief')draw()
}
function assignment(){
 if(!contract){
  const seed=1+Math.floor(Math.random()*2147483646)
  contract={seed,level:stash.level(undefined,building),building}
 }
 return contract
}
function brief(){
 if(loading)return
 fromHouse=state==='rest'||state==='hideout'
 house?.stop();assignment();screen('brief')
 $('#returnPlan').hidden=!fromHouse
 $('#brief .close').setAttribute('aria-label',fromHouse?'Back to hideout':'Back to menu')
 draw();$('#brief').scrollTop=0;import('./game.js').catch(()=>{})
}
function houseMenu(){
 if(state!=='hideout')return
 house.stop();screen('rest');panel('refugeMenu')
}
function visit(id){
 screen('rest')
 if(id==='plan')return brief()
 if(id==='storage')return house.armory.open(load,stash.bonuses(),(i,modified)=>{
  selectWeapon('primary',i);load.modified=modified;save();sound('ui')
 })
 if(id!=='gate')return stash.open(id)
 const hunt=huntStage(building,contract.level)
 $('#ordersBrief').textContent=building==='choir'?hunt.rule:'Sealed orders open on entry. The lord remains unknown until the summoning.'
 $('#departure h2').textContent=hunt.name
 const pack=[['Grounds',groundsName()],['Difficulty',hunt.rank],['Bonus',inventory[slots(load)[focus]]],['Escape',hunt.exitName],['Entry',entryNames[entry]],['Primary',load.modified?modFor(load.primary,load.modified).label:guns[load.primary].name],['Secondary',guns[load.secondary].name],['Gadget',tools[load.tool].name],['Traps',snares[load.trap].name+' × '+selected.size+' placed']]
 $('#packList').innerHTML=pack.map(([label,value])=>'<span>'+label+'</span><b>'+value+'</b>').join('')
 panel('departure')
}
function returnToHouse(fresh=false){
 house.armory.close()
 activatePlan()
 screen('hideout')
 house.enter({contract:assignment(),entry,selected,...stash.funds()},fresh)
}
function progress(label,stage){
 const stageLabel=$('#loadStage')
 if(stageLabel.textContent!==label)stageLabel.textContent=label
 $('#loadMeter').value=stage
}
function loadingScreen(name){
 $('#loadName').textContent=name
 progress('Building the scene',1)
 $('#loading').hidden=false
}
async function enterHouse(){
 if(loading)return
 loading=true;$('#startError').hidden=true;loadingScreen('Hunter’s hideout')
 $('#enterRefuge span').textContent='Entering…';$('#home').inert=true
 try{
  game?.stop()
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  if(!house){
   house=(await import('./hideout.js')).hideout({display,pref,controls,sound,visit,pause:houseMenu,fullscreen})
   await house.prepare(progress)
  }
  returnToHouse(true)
 }catch(e){
  console.error(e);house?.stop();screen('home')
  $('#startError').hidden=false;$('#startError').textContent='Could not open the hideout. Check WebGL 2 or use Plan assault.'
 }finally{
  loading=false;$('#loading').hidden=true;$('#home').inert=false;$('#enterRefuge span').textContent='Enter hideout'
 }
}
$('#benchClose').onclick=()=>returnToHouse()
$('#benchStash').onclick=()=>{house.armory.close();stash.open()}
$('#locker').addEventListener('close',()=>{if(state==='rest'&&!sub)returnToHouse()})
$('#returnPlan').onclick=$('#backToHouse').onclick=$('#stay').onclick=()=>returnToHouse()
$('#deskShortcut').onclick=$('#editPlan').onclick=$('#plan').onclick=brief
$('#again').onclick=$('#enterRefuge').onclick=enterHouse
$('#retreat').onclick=()=>{hunt.end(true);contract=null;if(game)useBuilding(game.building());enterHouse()}
const toolIcons=[
 '<path d="M14 3h12v4H14zM16 7v6L9 24a9 9 0 0 0 8 13h6a9 9 0 0 0 8-13l-7-11V7M11 21h18"/><path fill="currentColor" d="M20 24l-3 5a3.4 3.4 0 1 0 6 0z"/>',
 '<circle cx="20" cy="20" r="16"/><circle cx="20" cy="20" r="10"/><path d="M20 20L30 8M4 20h5m22 0h5M20 4v5m0 22v5"/><circle cx="20" cy="20" r="2"/>',
 '<path d="M16 8V6a4 4 0 0 1 8 0v2M11 9h18l2 5H9zM12 14l2 17h12l2-17M10 36l3-5h14l3 5zM20 17v11m-4-7h8M5 19l-3-2m3 9-3 2m33-9 3-2m-3 9 3 2"/>',
 '<path d="M24 5l11 11m-9-3 5-5m-3-3 7 7M22 9 8 23l9 9 14-14M12 28l-9 9M16 16l4 4m-8 0 4 4M8 20l12 12"/>'
]
function choices(id,labels,current,select){
 const root=$('#'+id)
 // Reuse focused buttons when the rest of the plan updates.
 if(root.children.length!==labels.length)root.innerHTML=labels.map(()=>'<button></button>').join('')
 Array.from(root.children).forEach((b,i)=>{
  b.innerHTML=(id==='tools'?'<svg aria-hidden="true" viewBox="0 0 40 40">'+toolIcons[i]+'</svg>':'')+labels[i]
  b.classList.toggle('sel',i===current)
  b.setAttribute('aria-pressed',String(i===current))
  b.onclick=()=>{select(i);save()}
 })
}
function selectWeapon(slot,i){
 const other=slot==='primary'?'secondary':'primary'
 if(i===load[slot])return
 if(slot==='primary'||i===load.primary)load.modified=false
 if(i===load[other])load[other]=load[slot]
 load[slot]=i
}
const groundsName=()=>(listBuildings().find(b=>b.id===building)||listBuildings()[0]).name
function draw(){
 stash.summary()
 assignment()
 activatePlan()
 const hunt=huntStage(building,contract.level)
 const grounds=$('#buildings')
 const buildings=listBuildings()
 for(const [i,b] of buildings.entries()){
  let el=grounds.children[i]
  if(!el){
   el=document.createElement('button')
   el.onclick=()=>{if(building!==b.id){selectGround(b.id);contract=null;save()}}
   grounds.append(el)
  }
  // A win can unlock the hall while the original buttons are still mounted.
  const lock=b.id==='choir'?choirLock(stash.profile()):''
  el.innerHTML='<small>GROUNDS</small><strong>'+b.name+'</strong>'+(b.playable&&!lock?'':'<span>'+(lock||"Sealed — the survey is unfinished")+'</span>')
  el.disabled=!b.playable||!!lock
  el.setAttribute('aria-pressed',String(b.id===building))
 }
 const board=$('#hunts')
 if(!board.children.length){
  for(const [i,stage] of hunts.entries()){
   const b=document.createElement('button')
   b.innerHTML='<small></small><strong></strong><span></span>'
   b.onclick=()=>{contract.level=stash.level(i,building);draw()}
   board.append(b)
  }
 }
 Array.from(board.children).forEach((b,i)=>{
  const stage=huntStage(building,i)
  b.querySelector('small').textContent='0'+(i+1)+' / '+stage.rank
  b.querySelector('strong').textContent=stage.name
  b.setAttribute('aria-pressed',String(i===contract.level))
  b.disabled=!stash.available(i,building)
  const wins=stash.wins(i,building)
  b.querySelector('span').textContent=b.disabled?'Clear Veteran':wins?'✓ '+wins+' clear'+(wins===1?'':'s'):stage.drops+' drops'
 })
 $('#planGround').textContent=building==='vesper'?'St. Vesper Cathedral':groundsName()
 $('#huntRule').textContent=hunt.rule
 const drops=building==='choir'?hunt.drops+' random drops + 1 Red':hunt.drops+' drops'
 $('#huntPay').textContent=hunt.pay+'× pay  ·  '+drops+'  ·  '+hunt.points+' PT  ·  '+hunt.odds.map((n,i)=>n?grades[i]+' '+n+'%':'').filter(Boolean).join(' / ')
 $('.bounty small').textContent=building==='choir'?'Guaranteed Red bounty':'Optional bounty'
 $('#bountyGoal').textContent=(building==='choir'?'Slay the boss and extract for a Red item with ':bountyText(hunt)+' and extract for an extra drop with ')+bountyTrait(slots(load)[focus])
 const target=$('#bountyTarget')
 target.innerHTML=slots(load).map((id,i)=>'<option value="'+i+'">'+inventory[id]+'</option>').join('')
 target.value=focus
 target.onchange=()=>{focus=+target.value;save()}
 const weapons=guns.map(g=>g.name)
 const preset=plans.findIndex(p=>p.entry===entry&&Object.keys(load).every(k=>p[k]===load[k])&&p.sites.length===selected.size&&p.sites.every(i=>selected.has(i)))
 choices('plans',plans.map(p=>p.name),preset,i=>{
  const p=plans[i];entry=p.entry;load=kit(p);selected=new Set(p.sites)
 })
 $('#sectorCode').textContent=contract.seed.toString(36).padStart(6,'0').toUpperCase()
 $('#strategy').textContent=building==='graveyard'?'Find the blue lantern in the west graves. The central stairs lead to the crypt, the eastern stairs to the nest.':building==='abbessberg'?[
  'Follow the lanterns to the Great Vault. Bring the canoness back to the cross by the grate.',
  'Pass the burial niches to reach the salt cellar under cover.',
  'Look up for the bell-cote sigils. The western arch leads to the sluice wheel.',
  'Follow the raised aisle to the altar. Turn right before the altar for a shortcut to the salt cellar.'
 ][entry]:building==='choir'?'Break her reliquaries, bait her strikes into altars, then reflect her gaze.':plans[preset]?.hint||'Finish the marked rites in any order. Choose an entry and place up to three traps.'
 choices('entry',entryNames,entry,i=>entry=i)
 choices('load',weapons,load.primary,i=>selectWeapon('primary',i))
 choices('second',weapons,load.secondary,i=>selectWeapon('secondary',i))
 const mod=modFor(load.primary,load.modified),tool=tools[load.tool]
 $('#cacheNote').textContent=(building==='choir'?'Choose a weapon above to earn ':'Collect 3 gold seals from fallen guards and escape for ')+signatures[building][0]+'. '+signatures[building][1]
 choices('tuning',['Standard',mods[load.primary].name,alternate[load.primary].name],Number(load.modified),i=>load.modified=[false,true,2][i])
 choices('tools',tools.map(t=>t.name),load.tool,i=>load.tool=i)
 choices('snare',snares.map(s=>s.name),load.trap,i=>load.trap=i)
 $('#weaponNote').textContent=mod.desc
 $('#uses').textContent=tool.count+(tool.count===1?' charge':' charges')+'  /  '+(handheld?'Tap '+tool.short:keyName(controls.keys.gadget))
 const bonuses=stash.bonuses()
 $('#toolNote').textContent=tool.desc.replace(tool.time+'s',tool.time+bonuses.duration+'s')
 const trapText=snares[load.trap].desc.replace('five seconds',5+bonuses.mine+' seconds').replace('half strength',50+bonuses.stake+'% health')
 $('#trapNote').textContent=trapText+(spots.length?' '+(handheld?'Tap':'Click')+' blue sites to place or remove traps.':' Place traps during the hunt.')
 $('#count').textContent=spots.length?selected.size+' / 3 PLACED':'3 CARRIED'
 $('#map').innerHTML=diagram({entry,selected,mission:contract})
 all('#map [role]').forEach(b=>{let click=()=>{let i=+b.dataset.i;if(i>=spots.length)entry=i-spots.length;else if(selected.has(i))selected.delete(i);else if(selected.size<3)selected.add(i);else{$('#count').textContent='3 / 3 · REMOVE ONE FIRST';return}sound('ui');save()};b.onclick=click;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click()}}})
}
function elapsed(seconds){
 return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
// Use the contract seed and the seat at launch, even if the other hunter left.
function lootRandom(seed,seat){
 let n=seatRoll(seed,seat)
 return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
function finish(stats){
 const grounds=(contract&&contract.building)||'vesper'
 const stage=huntStage(grounds,stats.level)
 const random=rollSeat?lootRandom(contract.seed,rollSeat):Math.random
 hunt.end()
 contract=null
 // Hand the settled ground to the profile: v5 wins are keyed per ground.
 stats.building=grounds
 stash.finish(stats,random)
 screen('end');$('#end h2').textContent=stats.escaped?'Extracted':'Hunter fallen'
 const tip=grounds==='graveyard'?'The eastern stair is a shortcut from the nest back to the graves.':grounds==='choir'?'Stand in an altar’s circle until the strike locks, then dodge. In the final rite, face her and push as the beam fires.':'Try a different approach or use the bell to stagger the pack.'
 $('#end p').textContent=stage.name+' · '+stage.rank+'  /  '+(stats.escaped?stats.boss+' is dead. Select a drop to inspect it.':stats.bossSlain?'The horde caught you. Clear a path to the '+stage.exitName.toLowerCase()+' with holy water.':tip)
 let best=0
 // Records are keyed per ground. Vesper's legacy unkeyed times are folded
 // in on read; new times only ever land on the modern key.
 const keys=['lastLightRitualTime:'+grounds+':'+(stats.level||0),...(grounds==='vesper'?['lastLightRitualTime'+(stats.level||'')]:[])]
 try{
  for(const key of keys){const n=Number(localStorage.getItem(key))||0;if(n&&(!best||n<best))best=n}
  if(stats.escaped&&(!best||stats.time<best)){
   best=stats.time;localStorage.setItem(keys[0],String(best))
  }
 }catch{}
 const results=[['Bounty',bountyText(stage,stats)],...(riteCount?[['Rites complete',(stats.rites||0)+' / '+riteCount]]:[]),[stats.boss,stats.bossSlain?'Slain':'Alive'],['Vampires slain',stats.kills],['Thralls slain',stats.thralls],['Best thrall streak',stats.bestStreak],['Headshots',stats.heads],['Accuracy',stats.shots?Math.round(stats.hits/stats.shots*100)+'%':'—'],['Sunlight kills',stats.sun],['Hand stakes',stats.stake],['Stake trap kills',stats.trap],['Knockdowns',stats.downs],['Gadget uses',stats.gadgets],['Open breaches',stats.holes],['Time',elapsed(stats.time)]]
 // Records live per ground; show every ground's fastest escape for this
 // hunt, so the vault and the basilica never borrow each other's times.
 for(const g of groundRecords())if(g.times[stats.level||0])
  results.push(['Fastest escape · '+g.name,elapsed(g.times[stats.level||0])])
 $('#results').innerHTML=results.map(([k,v])=>'<span>'+k+'</span><b>'+v+'</b>').join('')
}
// Co-op lock-out: a guest tab never starts a hunt; solo sees false instantly.
$('#depart').onclick=$('#deploy').onclick=()=>deployHunt(false)
async function deployHunt(vr){
 if(loading)return
 const shared=hunt.takeContract()
 if(!shared&&coop.lockedOut()){
  coop.refuse()
  if(state==='rest')brief()
  $('#deploymentError').textContent='The host starts the hunt.'
  $('#deploymentError').hidden=false
  return
 }
 if(shared){
  house?.stop()
  if($('#locker').open)$('#locker').close()
  house?.armory.close()
  contract=shared.contract
  selectGround(contract.building)
  activatePlan()
 }
 if(state==='rest')brief()
 assignment()
 // The capstone names every shortfall at the gate: preparation is the price.
 // The rule and its words live in endgame-boss.js; this is the whole seam.
 if(building==='choir'){
  const partner=!shared&&coop.active()&&!coop.session.roster.get(2)?.choirReady
  const no=refuse(stash.profile(),load)||(partner?'Your partner still needs to prepare for the Ninth Choir.':'')
  const e=$('#deploymentError')
  if(no){screen('brief');draw();e.textContent=no;e.hidden=false;return}
  e.hidden=true
 }
 const duo=hunt.active()
 if(duo&&![1,2].every(s=>coop.session.roster.get(s)?.ready)){
  const error=$('#deploymentError')
  screen('brief');draw();error.textContent='Waiting for both hunters to be ready.';error.hidden=false
  return
 }
 loading=true;$('#deploy span').textContent='Entering '+groundsName()+'…'
 $('#brief').inert=true
 let session
 const error=$('#deploymentError')
 error.hidden=true
 // One canvas, one live WebGL context for the page lifetime (gl.js):
 // iOS/WebKit refuses the second context outright instead of evicting.
 // A swap disposes the discarded scene's GPU memory; a full rebuild after
 // a failure retires the context itself and reuses the same canvas.
 const boot=async()=>{
  // A different ground means a freshly assembled world. The renderer
  // survives; the game scene is rebuilt around the active building.
  if(!game||game.building()!==building||duo!==hunt.attached()){game?.destroy();game=null}
  activatePlan();loadingScreen(groundsName())
  if(!game)game=(await import('./game.js')).createGame({display,pref,controls,sound,finish,onFullscreen:fullscreen,onPause:()=>screen('paused'),hunt:hunt.hook()})
 }
 const orders=async()=>{
  if(!previous)try{previous=JSON.parse(localStorage.getItem('lastLightOrders'))}catch{}
  if(!Array.isArray(previous?.required))previous=null
  return rollContract(previous,Math.random,building,duo?1:0)
 }
 const run=async sealed=>{
  screen('play')
  const begin=await game.start(entries[entry],{...load,standby:duo,contract:{...sealed,...contract},focus,bonuses:stash.bonuses(),xrSession:session},[...selected].map(i=>spots[i]),progress)
  riteCount=sealed.required.length
  rollSeat=duo?coop.seat:0
  if(duo){
   // The host holds simulation at frame zero until the guest has uploaded
   // this particular hunt. Replaying a plan must not reuse a stale ready bit.
   const id=shared?.launchId??performance.now()
   progress('Waiting for your partner',5)
   let paired=coop.active()
   if(shared){
    if(paired)coop.session.publish({loaded:id})
   }else{
    paired=paired&&hunt.announce(contract,sealed,id)
    const deadline=performance.now()+90000
    while(paired&&coop.session.roster.get(2)?.loaded!==id){
     await new Promise(r=>setTimeout(r,80))
     paired=coop.active()&&performance.now()<deadline
    }
   }
   if(!paired){
    hunt.end(true);game.stop();screen('brief');draw()
    error.textContent='Partner unavailable. Check both windows and deploy again.'
    error.hidden=false
    return
   }
   await begin()
  }
  previous=sealed;lastGround=building
  try{localStorage.setItem('lastLightOrders',JSON.stringify(sealed))}catch{}
  sound('start')
 }
 try{
  // requestSession must run in the click's transient activation.
  if(vr)session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
  else await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  await boot()
  const sealed=shared?shared.sealed:await orders()
  await run(sealed)
 }catch(e){
  if(session)await session.end().catch(()=>{})
  game?.stop()
  console.error(e)
  const gpu=String(e&&e.message||e)
  // Fail soft, once: tear the whole GL stack down (retire the context),
  // rebuild this ground from scratch, and replay the deploy.
  let ok=false
  try{
   game?.destroy();game=null;house?.stop?.();house=null;retireGL(display)
   await boot()
   await run(shared?shared.sealed:await orders())
   ok=true
  }catch(f){console.error(f);game?.stop()}
  const failedGround=building
  if(!ok&&building!==lastGround){
   // Last resort: fall back onto the ground that last rendered, with the
   // GPU error surfaced, so the hunt is not a dead end on a bad context.
   try{
    building=lastGround;contract=null;assignment()
    game?.destroy();game=null;house?.stop?.();house=null;retireGL(display)
    await boot()
    save()
   }catch(f){console.error(f)}
  }
  if(!ok){
   screen('brief')
   error.textContent=(vr?'Could not start VR. Check headset permissions or use Begin assault. ':'Unable to start 3D rendering. ')+(failedGround===lastGround?'Enable WebGL 2 or try another browser. '+gpu:'Returned to '+groundsName()+'. '+gpu)
   error.hidden=false;error.scrollIntoView({block:'nearest'})
  }
 }
 finally{loading=false;$('#loading').hidden=true;$('#brief').inert=false;$('#deploy span').textContent='Begin assault'}
}
hunt.bindDeploy(deployHunt)
// Host left the table: the hunt ends for the guest too (COOP_DESIGN).
hunt.bindAbort(()=>{hunt.end();contract=null;if(game)useBuilding(game.building());enterHouse()})
// Test seam: verify.mjs drives deployment through the shipped path — the same
// boot/run helpers and fail-soft recovery below — so contract draws, building
// activation and the context retire cannot hide in a module API the page never
// calls. The page itself never touches this.
export const deployment={
 get game(){return game},get display(){return display},get state(){return state},get building(){return building},get loading(){return loading},
 // The locker facade, for the same eyes only: the training panel renders
 // through the shipped stash closure, whose handle the page keeps private.
 get locker(){return stash},
 // Switching grounds mirrors a selector click: clear the sealed draw, then
 // re-issue the assignment exactly as the plan table would.
 ground(b){selectGround(b);contract=null;assignment()},
 deploy:deployHunt
}
function resume(){if($('#resume').disabled)return;screen('play');game.resume()}
$('#resume').onclick=resume;$('#pause').onclick=()=>game.pause()

// Never start an immersive session from a saved preference or a flat launch.
async function detectHeadset(){
 let supported=false
 try{supported=!!await navigator.xr?.isSessionSupported('immersive-vr')}catch{}
 for(const b of all('[data-vr]')){
  b.hidden=!supported
  b.onclick=()=>deployHunt(true)
 }
 $('#xrStatus').textContent=supported?'Available · Choose Begin in VR at the table or gate.':'Immersive VR unavailable here. Open the game in a compatible headset browser with two tracked controllers.'
}
detectHeadset()
navigator.xr?.addEventListener?.('devicechange',detectHeadset)
