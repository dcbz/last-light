import {locker,groundRecords} from './stash.js'
import {setupControls,inputCode} from './controls.js'
import {weatherAudio} from './weather-audio.js'
import {createSoundtrack} from './soundtrack.js'
import {entries,entryNames,spots,listBuildings,useBuilding} from './layout.js'
import {greatAisle} from './abbessberg.js'
import {guns,snares,kit,plans,tools,modFor} from './gear.js'
import {grades,slots,inventory,bountyTrait,signatures,choirLock} from './progression.js'
import {rollContract,hunts,huntStage,bountyText,curseFor} from './contracts.js'
import {retireGL} from './gl.js'
import {coop} from './coop-hideout.js'
import {hunt} from './coop-hunt.js'
import {setupLobby} from './lobby.js'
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
const pref={fullHud:false,subtitles:true,vol:65,music:65,sense:43,quality:1,motion:!handheld,lightning:!matchMedia('(prefers-reduced-motion: reduce)').matches,vrTurn:1,vrSpeed:130,vrStab:true}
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
function hudMode(){document.documentElement.classList.toggle('detailed',!!pref.fullHud)}
hudMode()
for(let key in pref){let el=$('#'+key),out=$('#'+key+'Out');if(el.type==='checkbox')el.checked=pref[key];else el.value=pref[key];if(out)out.value=pref[key]+'%'
 el.oninput=()=>{pref[key]=el.type==='checkbox'?el.checked:+el.value;if(out)out.value=el.value+'%';try{localStorage.setItem('lastLightSettings',JSON.stringify(pref))}catch{}if(key==='fullHud')hudMode();else if(key==='vol'){muted=false;volume();sound('ui')}else if(key==='music')soundtrack?.volume(pref.music);else if(state==='hideout')house.resize();else game?.resize()}}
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
 if(name==='home')leaveDescent()
 if(name!=='hideout'&&name!=='rest'&&(state==='hideout'||state==='rest'))coop.exit()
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
 if(sub==='lobby')lobby.dismiss()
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
 if($('#locker').open||$('#conversation').open||e.repeat||e.defaultPrevented||e.metaKey)return
 const code=inputCode(e.code)
 if(code==='Escape'){back();return}
 if(sub&&sub!=='paused'&&sub!=='refugeMenu')return
 if(!['play','hideout'].includes(state)&&['Tab','Space','Enter'].includes(code)&&e.target.closest?.('button,select,input'))return
 if(code===controls.keys.pause&&['play','paused','hideout','rest'].includes(state)){e.preventDefault();back();return}
 if(code===controls.keys.fullscreen&&(!e.ctrlKey||code==='ControlLeft')&&(!e.altKey||code==='AltLeft')){e.preventDefault();fullscreen();return}
 if(code==='Enter'&&state==='home'&&!sub&&document.activeElement===document.body)enterHouse()
})
let contract,riteCount,rollSeat,focus=0,entry=1,building='vesper',lastGround='vesper',load=kit(0),selected=new Set()
const stash=locker(()=>load,save,()=>state==='brief'?building:null,()=>{leaveDescent();brief()})
// A saved Choir plan needs the hunter's record before its ground can be restored.
// Each plan keeps its own entrance while switching between the grounds.
const entrances={abbessberg:greatAisle}
// A run borrows the hunter's loadout but never edits the assault route.
let assaultPlan
function leaveDescent(){
 if(!assaultPlan)return
 ;({building,entry,selected,contract}=assaultPlan)
 assaultPlan=null
 activatePlan()
}
function selectGround(id){
 if(building===id)return
 if(id==='descent'){
  assaultPlan={building,entry,selected,contract}
  building=id;entry=0;selected=new Set();contract=null
  return
 }
 leaveDescent()
 entrances[building]=entry
 building=id
 entry=entrances[id]??1
}
function activatePlan(){
 useBuilding(building,contract?.seed)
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
   if(saved.building!=='descent'){
    if(Number.isInteger(saved.entry))entry=saved.entry
    if(listBuildings().some(b=>b.id===saved.building&&b.playable&&stash.available(0,b.id)))building=saved.building
    if(Array.isArray(saved.sites))selected=new Set(saved.sites.filter(Number.isInteger).slice(0,3))
   }
  }
 }catch{}
 activatePlan()
}
restoreKit()
coop.configure({choirReady:()=>!refuse(stash.profile(),load),onSeat(seat){
 if(seat!==2||coop.online)return
 stash.guest()
 kitKey='lastLightKit:guest'
 contract=null
 restoreKit()
 if(!stash.available(0,building)){building='vesper';activatePlan()}
 if(state==='hideout'){house.stop();returnToHouse()}
 else if(state==='brief')draw()
}})
function descent(){
 if(loading)return
 selectGround('descent')
 brief()
}
const lobby=setupLobby(panel,brief,enterHouse,descent)
function save(){
 activatePlan()
 const route=assaultPlan??{entry,building,selected}
 try{localStorage.setItem(kitKey,JSON.stringify({...load,entry:route.entry,focus,building:route.building,sites:[...route.selected]}))}catch{}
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
 $('#deploymentError').hidden=true
 showPlan('hunt');draw();$('#brief').scrollTop=0;import('./game.js').catch(()=>{})
}
function houseMenu(){
 if(state!=='hideout')return
 house.stop();screen('rest');panel('refugeMenu')
}
function visit(id){
 screen('rest')
 if(id==='plan')return brief()
 if(id==='storage')return house.armory.open(load,stash.bonuses(),(i,modified)=>{
  house.armory.close();stash.preview(i,modified)
 })
 if(id!=='gate')return stash.open(id)
 const hunt=huntStage(building,contract.level)
 const curse=!coop.lockedOut()&&curseFor(contract)
 $('#ordersBrief').textContent=curse?curse.name+'  ·  '+curse.hint:['choir','descent'].includes(building)?hunt.rule:'Sealed orders open on entry. The lord remains unknown until the summoning.'
 $('#departure h2').textContent=hunt.name
 const pack=[['Grounds',groundsName()],['Difficulty',hunt.rank],['Bonus',inventory[slots(load)[focus]]],['Escape',hunt.exitName],['Entry',entryNames[entry]],['Primary',load.modified?modFor(load.primary,load.modified).label:guns[load.primary].name],['Secondary',guns[load.secondary].name],['Gadget',tools[load.tool].name],['Traps',snares[load.trap].name+' × '+selected.size+' placed']]
 $('#packList').innerHTML=pack.map(([label,value])=>'<span>'+label+'</span><b>'+value+'</b>').join('')
 panel('departure')
}
function returnToHouse(fresh=false){
 house.armory.close()
 activatePlan()
 screen('hideout')
 house.enter({contract:assignment(),entry,selected,kitKey,primary:load.primary,...stash.funds()},fresh)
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
let preparingHouse=false,pendingHunt=false
async function enterHouse(){
 if(loading)return
 leaveDescent()
 preparingHouse=true
 if(coop.active())coop.session.publish({loading:true,houseLoading:true})
 loading=true;$('#startError').hidden=true;loadingScreen('Hunter’s hideout')
 $('#enterRefuge span').textContent='Entering…';$('#home').inert=true
 try{
  game?.stop()
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  if(!house){
   house=(await import('./hideout.js')).hideout({display,pref,controls,sound,voiceOutput:()=>master,visit,pause:houseMenu,fullscreen})
   await house.prepare(progress)
  }
  returnToHouse(true)
 }catch(e){
  console.error(e);house?.stop();screen('home')
  $('#startError').hidden=false;$('#startError').textContent='Could not open the hideout. Check WebGL 2 or use Plan assault.'
 }finally{
  preparingHouse=false
  if(coop.session?.roster.get(coop.seat)?.houseLoading)coop.session.publish({loading:false,houseLoading:false})
  loading=false;$('#loading').hidden=true;$('#home').inert=false;$('#enterRefuge span').textContent='Enter hideout'
  if(pendingHunt){pendingHunt=false;if(coop.lockedOut())deployHunt(false)}
 }
}
$('#benchClose').onclick=()=>returnToHouse()
$('#locker').addEventListener('close',()=>{if(state==='rest'&&!sub)returnToHouse()})
$('#returnPlan').onclick=$('#backToHouse').onclick=$('#stay').onclick=()=>returnToHouse()
$('#deskShortcut').onclick=$('#editPlan').onclick=$('#plan').onclick=brief
$('#descent').onclick=descent
$('#again').onclick=$('#enterRefuge').onclick=enterHouse
$('#retreat').onclick=()=>{hunt.end(true);contract=null;if(game)useBuilding(game.building());enterHouse()}
function showPlan(name){
 for(const b of all('[data-plan]')){
  const active=b.dataset.plan===name
  b.setAttribute('aria-pressed',String(active))
  $('#'+b.dataset.plan+'Page').hidden=!active
 }
 $('#planBody').scrollTop=0
}
for(const b of all('[data-plan]'))b.onclick=()=>showPlan(b.dataset.plan)
$('#reviewRoute').onclick=()=>{showPlan('route');$('[data-plan="route"]').focus()}
function choices(id,labels,current,select){
 const root=$('#'+id)
 // Reuse focused buttons when the rest of the plan updates.
 if(root.children.length!==labels.length)root.innerHTML=labels.map(()=>'<button></button>').join('')
 Array.from(root.children).forEach((b,i)=>{
  b.textContent=labels[i]
  b.classList.toggle('sel',i===current)
  b.setAttribute('aria-pressed',String(i===current))
  b.onclick=()=>{select(i);save()}
 })
}
const groundsName=()=>(listBuildings().find(b=>b.id===building)||listBuildings()[0]).name
function draw(){
 stash.summary()
 assignment()
 activatePlan()
 const hunt=huntStage(building,contract.level)
 const run=building==='descent'
 $('#brief').classList.toggle('runSetup',run)
 $('#modeTitle').textContent=run?'The Descent':'Assault plan'
 $('#planBody').setAttribute('aria-label',run?'Run options':'Plan options')
 $('#descentIntro').hidden=!run
 $('#planTabs').hidden=$('#assaultGrounds').hidden=$('#reviewRoute').hidden=$('#huntName').hidden=run
 if(run){
  $('#huntPage').hidden=$('#rewardsPage').hidden=false
  $('#routePage').hidden=true
 }
 $('#deploy span').textContent=coop.lockedOut()?'Waiting for host':run?'Begin descent':'Begin assault'
 const grounds=$('#buildings')
 const buildings=listBuildings().filter(b=>b.id!=='descent')
 for(const [i,b] of buildings.entries()){
  let el=grounds.children[i]
  if(!el){
   el=document.createElement('button')
   el.onclick=()=>{if(building!==b.id){selectGround(b.id);contract=null;save()}}
   grounds.append(el)
  }
  // A win can unlock the hall while the original buttons are still mounted.
  const lock=b.id==='choir'?choirLock(stash.profile()):''
  el.innerHTML='<small>0'+(i+1)+'</small><strong>'+b.name+'</strong>'+(b.playable&&!lock?'':'<span>'+(lock||"Sealed — the survey is unfinished")+'</span>')
  el.disabled=!b.playable||!!lock
  el.setAttribute('aria-pressed',String(b.id===building))
 }
 const board=$('#hunts')
 if(!board.children.length){
  for(const [i,stage] of hunts.entries()){
   const b=document.createElement('button')
   b.innerHTML='<strong></strong><span></span>'
   b.onclick=()=>{contract.level=stash.level(i,building);draw()}
   board.append(b)
  }
 }
 Array.from(board.children).forEach((b,i)=>{
  const stage=huntStage(building,i)
  b.querySelector('strong').textContent=stage.rank
  b.setAttribute('aria-pressed',String(i===contract.level))
  b.disabled=!stash.available(i,building)
  const wins=stash.wins(i,building)
  b.querySelector('span').textContent=b.disabled?'Clear Veteran':wins?'✓ '+wins:''
 })
 $('#huntName').textContent=hunt.name
 $('#routeSummary').textContent=entryNames[entry]+(spots.length?'  ·  '+selected.size+(selected.size===1?' trap':' traps'):'')
 const curse=!coop.lockedOut()&&curseFor(contract)
 $('#huntRule').textContent=run?(curse?curse.name+'  ·  '+curse.hint:'Hold Tab or tap the map to see your route.'):hunt.rule+(curse?' '+curse.name+'  ·  '+curse.hint+'.':'')
 const drops=building==='choir'?hunt.drops+' random drops + 1 Red':hunt.drops+' drops'
 $('#huntPay').textContent=hunt.pay+'× pay  ·  '+drops+'  ·  '+hunt.points+' PT'
 $('#dropOdds').textContent=hunt.odds.map((n,i)=>n?grades[i]+' '+n+'%':'').filter(Boolean).join(' / ')
 $('.bounty small').textContent=building==='choir'?'Guaranteed Red bounty':'Optional bounty'
 $('#bountyGoal').textContent=(building==='choir'?'Slay the boss and extract for a Red item with ':bountyText(hunt)+' and extract for an extra drop with ')+bountyTrait(slots(load)[focus])
 const target=$('#bountyTarget')
 target.innerHTML=slots(load).map((id,i)=>'<option value="'+i+'">'+inventory[id]+'</option>').join('')
 target.value=focus
 target.onchange=()=>{focus=+target.value;save()}
 $('#cacheNote').textContent=run?'Extract with all three seals for First Light. Your first shot from a full magazine deals 35% more damage.':(building==='choir'?'Choose a weapon above to earn ':'Collect 3 gold seals from fallen guards and escape for ')+signatures[building][0]+'. '+signatures[building][1]
 if(run)return
 // Route templates never write to the hunter's kit.
 const routes=plans.filter(p=>entries[p.entry]&&p.sites.every(i=>spots[i]))
 $('#routes').hidden=!routes.length
 const preset=routes.findIndex(p=>p.entry===entry&&p.sites.length===selected.size&&p.sites.every(i=>selected.has(i)))
 choices('plans',routes.map(p=>p.name),preset,i=>{
  entry=routes[i].entry;selected=new Set(routes[i].sites)
 })
 $('#sectorCode').textContent=contract.seed.toString(36).padStart(6,'0').toUpperCase()
 $('#strategy').textContent=building==='graveyard'?'West stairs lead to the ossuary, central stairs to the crypt, east stairs to the nest.':building==='abbessberg'?[
  'The raised grate leads into Thornwood. Bring the canoness back to the cross.',
  'Pass the burial niches to reach the salt cellar under cover.',
  'Look up for the sigils. Go west to the sluice or follow blue lamps south to Mercy Lock.',
  'Left at the glowing runes for Thornwood and supplies. Straight ahead for the altar.'
 ][entry]:building==='choir'?'Break her reliquaries, bait her strikes into altars, then reflect her gaze.':'Search the library east of the foundry for two star charts.'
 choices('entry',entryNames,entry,i=>entry=i)
 $('#trapType').textContent=snares[load.trap].name
 $('#trapNote').textContent=spots.length?'Select blue sites to place or remove traps.':'Place traps during the hunt.'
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
 const tip=grounds==='descent'?'Your gear is safe. Try stacking relics, and look for the violet rune on your next descent.':grounds==='graveyard'?'The eastern stair is a shortcut from the nest back to the graves.':grounds==='choir'?'Stand in an altar’s circle until the strike locks, then dodge. In the final rite, face her and push as the beam fires.':'Try a different approach or use the bell to stagger the pack.'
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
 const label=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
 $('#results').innerHTML=results.map(([k,v])=>'<span>'+label(k)+'</span><b>'+label(v)+'</b>').join('')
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
  selectGround(shared.contract.building)
  contract=shared.contract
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
 if(duo)coop.session.publish({loading:true})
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
  if(!game||building==='descent'||game.building()!==building||duo!==hunt.attached()||duo&&hunt.replica()!==!!shared){game?.destroy();game=null}
  activatePlan();loadingScreen(groundsName())
  if(!game)game=(await import('./game.js')).createGame({display,pref,controls,sound,finish,onFullscreen:fullscreen,onPause:()=>screen('paused'),hunt:hunt.hook()})
 }
 const orders=async()=>{
  if(!previous)try{previous=JSON.parse(localStorage.getItem('lastLightOrders'))}catch{}
  if(!Array.isArray(previous?.required))previous=null
  return rollContract(previous,building==='descent'?()=>((contract.seed>>>8)%6)/6:Math.random,building,duo?1:0)
 }
 const run=async sealed=>{
  screen('play')
  const spawn=entries[shared?.contract.entry]||entries[entry]
  const sites=shared?.contract.sites??[...selected]
  const begin=await game.start(spawn,{...load,kitKey,standby:duo,contract:{...sealed,...contract},focus,bonuses:stash.bonuses(),xrSession:session},sites.map(i=>spots[i]).filter(Boolean),progress)
  riteCount=sealed.required.length+Number(!!sealed.journey)
  rollSeat=duo?coop.seat:0
  if(duo){
   // The host holds simulation at frame zero until the guest has uploaded
   // this particular hunt. Replaying a plan must not reuse a stale ready bit.
   const id=shared?.launchId??performance.now()
   progress('Waiting for your partner',5)
   let paired=coop.active()
   if(shared){
    if(paired)paired=hunt.loaded(id)
   }else{
    paired=paired&&hunt.announce({...contract,entry,sites:[...selected]},sealed,id)
    const deadline=performance.now()+90000
    while(paired&&coop.session.roster.get(2)?.loaded!==id){
     await new Promise(r=>setTimeout(r,80))
     paired=coop.active()&&performance.now()<deadline
    }
    if(paired)paired=hunt.loaded(id)
   }
   if(!paired){
    hunt.end(true);game.stop();screen('brief');draw()
    error.textContent='Partner unavailable. Rejoin co-op and deploy again.'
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
  if(!ok&&building!==lastGround&&building!=='descent'&&lastGround!=='descent'){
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
   error.textContent=(vr?'Could not start VR. Check headset permissions or use Begin assault. ':'Unable to start 3D rendering. ')+(failedGround===building?'Enable WebGL 2 or try another browser. '+gpu:'Returned to '+groundsName()+'. '+gpu)
   error.hidden=false;error.scrollIntoView({block:'nearest'})
  }
 }
 finally{
  if(duo)coop.session?.publish({loading:false})
  loading=false;$('#loading').hidden=true;$('#brief').inert=false;$('#deploy span').textContent=coop.lockedOut()?'Waiting for host':building==='descent'?'Begin descent':'Begin assault'
 }
}
// The host can start while the guest is still warming the hideout shaders.
hunt.bindDeploy(vr=>{
 if(preparingHouse){pendingHunt=true;return}
 return deployHunt(vr)
})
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
