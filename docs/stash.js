import {isGun,gunIndex,kit,plans,weaponIds,mods,alternate,modFor} from './gear.js'
import {signatureName,grades,price,risk,inventory,casePrice,odds,talents,marks,hunter,saveKey,bonuses,buy,buyCase,train,choose,trainSpec,trainMark,markOpen,markRecord,settle,effect,restock,perks,value,unit,band,fee,temper,sell,resale,unlocked,groundWins} from './progression.js'
import {arrange,transfer,slotNames,fits,item,code,pageSize} from './storage.js'
import {name,icon,grade,details} from './item-info.js'
import {listBuildings} from './layout.js'
import {hunts,huntStage} from './contracts.js'

// Fastest-escape records are stored per ground as lastLightRitualTime:<ground>:<level>.
// St. Vesper's legacy unkeyed times fold in on read; writes live in main.js,
// this side feeds the stash screen and the results board.
export function groundRecords(){
 const rows=[]
 try{
  for(const b of listBuildings()){
   if(!b.playable)continue
   const times=hunts.map((_,level)=>{
    let best=0
    for(const k of ['lastLightRitualTime:'+b.id+':'+level,...(b.id==='vesper'?['lastLightRitualTime'+(level||'')]:[])]){
     const n=Number(localStorage.getItem(k))||0
     if(n&&(!best||n<best))best=n
    }
    return best
   })
   rows.push({id:b.id,name:b.name,times})
  }
 }catch{}
 return rows
}

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const elapsed=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const titleOf=p=>signatureName(p)?signatureName(p)+' · '+inventory[p.id]:inventory[p.id]
const piece=p=>'<b data-tier="'+p.t+'">'+grades[p.t]+' '+titleOf(p)+' +'+value(p.id,p.stat)+unit(p.id)+'</b>'

const ref=el=>el.hasAttribute('data-slot')?{slot:+el.dataset.slot}:{cell:+el.dataset.cell}
const info=el=>item(+el.dataset.key)
const clamp=(x,limit)=>Math.max(6,Math.min(limit-6,x))

export function locker(load,save,planning,brief){
 let key=saveKey,profile,section='storage',page=0,offer=0
 try{profile=hunter(JSON.parse(localStorage.getItem(saveKey)))}catch{profile=hunter()}
 const dialog=$('#locker'),grid=$('#cells'),notice=$('#purchase'),tip=$('#inspect'),ghost=$('#dragGear')
 if(!profile.stock.length)restock(profile)
 persist()
 let pinned,drag,hover,turnTimer,turnButton,messageTimer
 function persist(){
  try{localStorage.setItem(key,JSON.stringify(profile));$('#volatile').hidden=true}
  catch{$('#volatile').hidden=false}
 }
 function summary(){
  const board=$('#vaultRecords')
  if(board){
   const text=groundRecords().filter(r=>r.times.some(Boolean)).map(r=>{
    const best=r.times.some(Boolean)?Math.min(...r.times.filter(Boolean)):0
    return '<span><b>'+r.name+'</b> '+(best?elapsed(best):'—')+'</span>'
   }).join(' · ')
   board.innerHTML=text?'<small>Fastest escape</small> '+text:''
   board.hidden=!text
  }
 }
 function message(html=''){
  clearTimeout(messageTimer)
  notice.innerHTML=html
  if(html)messageTimer=setTimeout(()=>message(),4200)
 }
 function tile(key,attributes,label='',p=profile.gear[key]){
  const {id,t}=item(key)
  return '<button '+attributes+' data-key="'+key+'" data-tier="'+t+'" aria-label="'+
   [label,grade(t),signatureName(p),name(id),p?effect(id,p.stat):''].filter(Boolean).join(' ')+'">'+
   (label?'<small>'+label+'</small>':'')+icon(id)+'<span>'+(signatureName(p)||name(id))+'</span>'+
   (p?'<b class="rollValue">+'+value(id,p.stat)+unit(id)+'</b>':'')+(p&&attributes.startsWith('data-cell')&&perks(p).length?'<em>'+perks(p)[0][0]+(perks(p).length>1?' +':'')+'</em>':'')+(t?'<i aria-hidden="true">'+'ⅠⅡⅢⅣⅤ'[t-1]+'</i>':'')+'</button>'
 }
 function shelves(){
  const {cells}=arrange(profile,load()),pageCount=cells.length/pageSize
  page=Math.max(0,Math.min(pageCount-1,page))
  $('#quantity').textContent=cells.filter(k=>k!=null).length+' stored'
  $('#pageNum').textContent=(page+1)+' / '+pageCount
  for(const b of all('[data-page]'))b.disabled=page+Number(b.dataset.page)<0||page+Number(b.dataset.page)>=pageCount
  grid.innerHTML=Array.from({length:pageSize},(_,i)=>{
   const index=page*pageSize+i,k=cells[index]
   return k==null?'<button data-cell="'+index+'" aria-label="Empty cell '+(index+1)+'"></button>':tile(k,'data-cell="'+index+'"')
  }).join('')
 }
 function shop(){
  const {stock}=profile
  if(!stock[offer])offer=stock.findIndex(Boolean)
  $('#wares').innerHTML=stock.map((p,i)=>p?tile(code(p.id,p.t),'data-ware="'+i+'" aria-pressed="'+(offer===i)+'"','',p):'<div class="sold">Sold</div>').join('')
  const p=stock[offer]
  $('#offer').innerHTML=p?'<div data-tier="'+p.t+'"><strong>'+grades[p.t]+' '+name(p.id)+'</strong><p>'+effect(p.id,p.stat)+' · '+risk[p.t]+'% loss on death</p>'+
   perks(p).map(([title,text])=>'<p class="perk"><b>'+title+'</b> '+text+'</p>').join('')+'</div>'+
   '<button class="primary" data-buy="'+offer+'" '+(price[p.t]>profile.cash?'disabled':'')+'>Buy $'+price[p.t]+'</button>':'<p>Sold out. Return from a hunt for new stock.</p>'
  $('#roll').disabled=profile.cash<casePrice
 }
 // Only the equipment fields go into a kit. Entry and trap sites
 // belong to the route and survive every loadout edit.
 const preset=$('#kitPreset'),mod=$('#kitMod')
 preset.innerHTML='<option value="-1" disabled>Custom</option>'+plans.map((p,i)=>'<option value="'+i+'">'+p.name+'</option>').join('')
 preset.onchange=()=>{
  const plan=plans[+preset.value]
  if(!plan)return
  Object.assign(load(),kit(plan))
  save();update(plan.name+' equipped')
 }
 mod.onchange=()=>{
  const l=load()
  l.modified=[false,true,2][+mod.value]
  save();update(modFor(l.primary,l.modified).desc)
 }
 function refreshKit(){
  const l=load(),id=l.primary
  preset.value=plans.findIndex(p=>Object.keys(kit(p)).every(k=>p[k]===l[k]))
  mod.innerHTML=['Standard',mods[id].name,alternate[id].name].map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
  mod.value=Number(l.modified)
  mod.title=modFor(id,l.modified).desc
 }
 function refresh(){
  refreshKit()
  const {equipped}=arrange(profile,load())
  $('#balance').textContent='$'+profile.cash
  $('#points').textContent=profile.points+' PT'
  const riskCount=equipped.filter(k=>item(k).t).length
  $('#atRisk').textContent=riskCount?riskCount+' at risk':''
  $('#loadSlots').innerHTML=equipped.map((k,i)=>tile(k,'data-slot="'+i+'"',slotNames[i])).join('')+
   tile(code(13,0),'data-fixed','Permanent')
  for(const b of all('[data-section]')){
   const active=b.dataset.section===section
   b.setAttribute('aria-pressed',String(active));$('#'+b.dataset.section).hidden=!active
  }
  if(section==='storage')shelves()
  if(section==='shop')shop()
  if(section==='training'){
   const {ranks}=profile
   const pips=n=>[1,2,3].map(r=>'<i class="'+(r<=n?'lit':'')+'"></i>').join('')
   const lines=talents.map(([title,desc,branches],i)=>{
    const spec=profile.spec[i]??-1,sr=profile.specRanks[i]??0
    const rank='<div><div><strong>'+title+'</strong><p>'+desc+'</p><div class="ranks" aria-label="Rank '+ranks[i]+' of 3">'+
     pips(ranks[i])+'</div></div><button data-train="'+i+'" '+
     (!profile.points||ranks[i]===3?'disabled':'')+'>'+(ranks[i]===3?'Max rank':'Train · 1 PT')+'</button></div>'
    if(ranks[i]<3)return rank+'<div class="spec"><small class="baseHint">Rank 3 unlocks a specialization</small></div>'
    if(spec<0)return rank+branches.map(([bt,bd],k)=>'<div class="spec"><div><strong>'+bt+'</strong><p>'+bd+
     '</p></div><button data-choose="'+i+':'+k+'">Choose</button></div>').join('')
    return rank+'<div class="spec"><div><strong>'+branches[spec][0]+'</strong><p>'+branches[spec][1]+
     '</p><div class="ranks" aria-label="Specialization rank '+sr+' of 3">'+pips(sr)+
     '</div></div><button data-spec="'+i+'" '+(!profile.points||sr===3?'disabled':'')+'>'+
     (sr===3?'Max rank':'Train · 1 PT')+'</button></div>'
   }).join('')
   // Marks show the clear count needed for each rank alongside the point cost.
   const records=[markRecord(profile,0),markRecord(profile,1)]
   $('#skills').innerHTML=lines+'<div class="lineHead"><div><strong>Marks of the long hunt</strong><p>'+
    'Each rank costs 1 PT. Clear Nightmare on the other grounds or silence the Ninth Choir on any difficulty.</p></div>'+
    '<small class="baseHint">'+records[0]+' Nightmare clears · '+records[1]+' choirs silenced</small></div>'+
    marks.map((m,i)=>{const r=profile.marks[i],open=markOpen(profile,i)
     const left=m.need*(r+1)-records[m.line]
     const need=left+(m.line?' Choir':' Nightmare')+' clear'+(left===1?'':'s')+' left'
     return '<div class="mark"><div><strong>'+m.name+'</strong><p>'+m.desc+
      '</p><div class="ranks" aria-label="Mark rank '+r+' of 3">'+pips(r)+'</div></div><button data-mark="'+i+'" '+
      (open&&profile.points?'':'disabled')+'>'+
      (r===3?'Max rank':open?'Train · 1 PT':need)+'</button></div>'
    }).join('')
  }
  summary()
 }
 function update(text){
  dismiss();refresh();persist();message(text)
 }
 function showLoot(loot,title){
  const {cells}=arrange(profile,load())
  page=Math.floor(cells.indexOf(loot.key)/pageSize)
  update(title+' · '+piece(loot)+' <button data-view>View in stash ›</button>')
 }
 function move(from,to){
  if(!transfer(profile,load(),from,to)){
   message('Choose a matching slot. Replace standard gear with another item.')
   return
  }
  save();update(to.slot!=null?'Loadout updated':from.slot!=null?'Returned to stash':'Stash saved')
 }
 function dismiss(){
  pinned=hover=null;tip.hidden=true
  for(const el of all('#locker .chosen'))el.classList.remove('chosen')
 }
 function position(el,x,y){
  const rect=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight
  const left=x??rect.right,top=y??rect.top
  const rightSide=left+16+w<innerWidth
  tip.style.left=clamp(rightSide?left+16:(x??rect.left)-w-16,innerWidth-w)+'px'
  tip.style.top=clamp(top+(y!=null?12:0),innerHeight-h)+'px'
 }
 function inspect(el,pin=false,x,y,previewMod){
  const {id,t}=info(el)
  const {slot}=ref(el),modified=previewMod??(load().primary===gunIndex(id)?load().modified:false)
  const key=+el.dataset.key,p='ware' in el.dataset?profile.stock[+el.dataset.ware]:profile.gear[key]
  const actions=[]
  if(previewMod!==undefined){
   if(slot!==0||modified!==load().modified)actions.push('<button data-fit="'+Number(modified)+'">Equip primary</button>')
  }else if(pin&&el.hasAttribute('data-cell')){
   slotNames.forEach((label,i)=>{
    if(fits(id,i))actions.push('<button data-place="'+i+'">'+(isGun(id)?label:'Equip')+'</button>')
   })
  }else if(pin&&slot!=null){
   if(t)actions.push('<button data-stow>Stow</button>')
   if(isGun(id))actions.push('<button data-place="'+(1-slot)+'">Swap weapons</button>')
  }
  if(pin&&profile.gear[key]){
   if(!p.tempered&&p.stat<band(id,t)[1])actions.push('<button data-temper '+(profile.cash<fee[t]?'disabled':'')+'>Temper $'+fee[t]+'</button>')
   if(slot==null)actions.push('<button data-sell>Sell $'+resale[t]+'</button>')
  }
  dismiss()
  if(pin){pinned=el;el.classList.add('chosen')}else hover=el
  tip.classList.toggle('locked',pin)
  tip.dataset.tier=t
  tip.innerHTML=details(id,t,profile,modified,p)+(pin&&actions.some(a=>a.includes('data-temper'))?'<p class="forge">Temper once to reroll the base stat and keep the higher value. Traits stay fixed.</p>':'')+(pin?'<div class="itemActions">'+actions.join('')+'<button data-dismiss>Close</button></div>':'')
  tip.hidden=false;tip.scrollTop=0;position(el,x,y)
 }
 dialog.addEventListener('pointermove',event=>{
  if(drag)return dragging(event)
  if(pinned||event.pointerType==='touch')return
  const el=event.target.closest('[data-key]')
  if(!el){if(hover)dismiss();return}
  if(hover!==el)inspect(el,false,event.clientX,event.clientY)
  else position(el,event.clientX,event.clientY)
 })
 dialog.addEventListener('pointerleave',()=>{if(!pinned)dismiss()})
 dialog.addEventListener('focusin',event=>{
  const el=event.target.closest('[data-key]')
  if(!drag&&!pinned&&el?.matches(':focus-visible'))inspect(el)
 })
 dialog.addEventListener('focusout',()=>{if(!pinned&&!drag)dismiss()})
 dialog.addEventListener('scroll',()=>{if(hover)dismiss()},true)
 function clearTargets(){
  clearTimeout(turnTimer);turnButton=null
  for(const el of all('#locker .drop,#locker .accept,#locker .moving'))el.classList.remove('drop','accept','moving')
  ghost.hidden=true;dialog.classList.remove('carrying')
 }
 function cancelDrag(){
  const current=drag;drag=null
  if(!current)return
  if(dialog.hasPointerCapture(current.pointer))dialog.releasePointerCapture(current.pointer)
  clearTargets()
 }
 function under(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('#locker [data-cell],#locker [data-slot],#locker [data-page]')}
 function dragging(e){
  if(e.pointerId!==drag.pointer)return
  if(!drag.active){
   if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<7)return
   drag.active=true;dismiss()
   dialog.setPointerCapture(e.pointerId)
   drag.el.classList.add('moving');dialog.classList.add('carrying')
   const {id,t}=info(drag.el)
   ghost.innerHTML=icon(id);ghost.dataset.tier=t;ghost.hidden=false
   for(const el of all('[data-slot]'))if(fits(id,+el.dataset.slot))el.classList.add('accept')
  }
  ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)'
  const target=under(e)
  if(target!==turnButton){
   clearTimeout(turnTimer);turnButton=target
   if(target?.hasAttribute('data-page')&&!target.disabled){
    turnTimer=setTimeout(()=>{page+=+target.dataset.page;shelves();turnButton=null},480)
   }
  }
  for(const el of all('#locker .drop'))el.classList.remove('drop')
  if(target&&(!target.hasAttribute('data-slot')||target.classList.contains('accept')))target.classList.add('drop')
 }
 dialog.addEventListener('pointerdown',e=>{
  if(drag||e.button!==0||!e.isPrimary)return
  const el=e.target.closest('[data-cell][data-key],[data-slot]')
  if(!el||section!=='storage')return
  drag={el,x:e.clientX,y:e.clientY,pointer:e.pointerId,from:ref(el),active:false}
 })
 dialog.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.pointer)return
  const {from,active,el}=drag,target=under(e)
  cancelDrag()
  if(!active)return
  e.preventDefault()
  if(target&&target!==el&&!target.hasAttribute('data-page'))move(from,ref(target))
 })
 // Touch starts with implicit capture on the tile. Transferring it to
 // the dialog fires a bubbling loss event on that tile, not on the dialog.
 dialog.addEventListener('lostpointercapture',e=>{
  if(e.target===dialog&&e.pointerId===drag?.pointer)cancelDrag()
 })
 dialog.addEventListener('pointercancel',e=>{if(e.pointerId===drag?.pointer)cancelDrag()})
 window.addEventListener('blur',()=>{cancelDrag();dismiss()})
 window.addEventListener('resize',()=>{if(dialog.open){cancelDrag();dismiss()}})
 dialog.addEventListener('cancel',e=>{if(pinned||drag){e.preventDefault();cancelDrag();dismiss()}})
 dialog.addEventListener('close',()=>{cancelDrag();dismiss()})
 dialog.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b){if(!tip.contains(event.target))dismiss();return}
  const d=b.dataset
  if('dismiss' in d)return dismiss()
  if('sell' in d&&pinned){b.dataset.confirmSale='';delete b.dataset.sell;b.textContent='Confirm sale';return}
  if('confirmSale' in d&&pinned){
   const key=+pinned.dataset.key,p=profile.gear[key]
   if(sell(profile,key,load())){arrange(profile,load());save();update('Sold '+piece(p)+' · +$'+resale[p.t])}
   return
  }
  if('temper' in d&&pinned){
   const key=+pinned.dataset.key,p=profile.gear[key],old=p.stat
   if(temper(profile,key)){
    save();update((p.stat>old?'Improved':'Kept higher roll')+' · '+piece(p))
    const tile=dialog.querySelector('[data-key="'+key+'"]')
    if(tile)inspect(tile,true)
   }
   return
  }
  if('fit' in d&&pinned){
   const from=ref(pinned),l=load()
   if(from.slot!==0&&!transfer(profile,l,from,{slot:0}))return
   l.modified=[false,true,2][+d.fit]
   save();update('Primary equipped')
   return
  }
  if('place' in d&&pinned)return move(ref(pinned),{slot:+d.place})
  if('stow' in d&&pinned){
   const {cells}=arrange(profile,load())
   const empty=cells.indexOf(null,page*pageSize)
   return move(ref(pinned),{cell:empty<0?cells.indexOf(null):empty})
  }
  if('page' in d){dismiss();page+=+d.page;shelves();return}
  if('section' in d||'view' in d){
   section=d.section||'storage';dismiss();refresh();message();$('.baseBench').scrollTop=0
  }else if('ware' in d){
   offer=+d.ware;dismiss();shop()
   if(matchMedia('(pointer:coarse)').matches)inspect($('[data-ware="'+offer+'"]'),true)
  }else if('buy' in d){
   const loot=buy(profile,+d.buy)
   if(loot)showLoot(loot,'Purchased')
  }else if(b.id==='roll'){
   const loot=buyCase(profile)
   if(loot)showLoot(loot,'Case opened')
  }else if('train' in d){
   const i=+d.train
   if(train(profile,i))update(talents[i][0]+' advanced to rank '+profile.ranks[i])
  }else if('choose' in d){
   const [i,k]=d.choose.split(':').map(Number)
   if(choose(profile,i,k))update(talents[i][2][k][0]+' chosen · permanent')
  }else if('spec' in d){
   const i=+d.spec
   if(trainSpec(profile,i))update(talents[i][2][profile.spec[i]][0]+' advanced to rank '+profile.specRanks[i])
  }else if('mark' in d){
   const i=+d.mark
   if(trainMark(profile,i))update(marks[i].name+' marked · rank '+profile.marks[i])
  }else if(b.id==='closeLocker')dialog.close()
  else if(b.id==='basePlan'){dialog.close();if(!planning())brief()}
  else if(pinned&&'cell' in pinned.dataset&&('slot' in d||'cell' in d&&!('key' in d)))move(ref(pinned),ref(b))
  else if('key' in d){if(pinned===b)dismiss();else inspect(b,true)}
  else dismiss()
 })
 $('#odds').textContent=grades.slice(1,4).map((g,i)=>g+' '+odds[i+1]+'%').join(' · ')
 $('#caseArt').innerHTML=icon(12)
 $('#roll').textContent='Open $'+casePrice
 for(const button of all('[data-locker]'))button.onclick=()=>open()
 function open(tab='storage'){
  section=tab;message();refresh();persist()
  const mode=planning()
  $('#basePlan span').textContent=mode==='descent'?'Return to run':mode?'Return to plan':'Plan assault'
  dialog.showModal();$('.baseBench').scrollTop=0
 }
 // The armory is a preview. Confirm the exact weapon and mod here,
 // using the same inventory transfer as a drag onto the primary slot.
 function preview(i,modified){
  const id=weaponIds[i],key=profile.worn[id]||code(id,0)
  const {cells}=arrange(profile,load())
  page=Math.max(0,Math.floor(cells.indexOf(key)/pageSize))
  open()
  const tile=dialog.querySelector('[data-key="'+key+'"]')
  if(tile)inspect(tile,true,undefined,undefined,modified)
 }
 function reveal(key){
  const {cells}=arrange(profile,load())
  const i=cells.indexOf(key)
  if(i<0)return open()
  page=Math.floor(i/pageSize);open()
  const el=grid.querySelector('[data-key="'+key+'"]')
  if(el)inspect(el,true)
 }
 $('#payout').addEventListener('click',e=>{
  const b=e.target.closest('[data-reward]')
  if(b)reveal(+b.dataset.reward)
 })
 // BroadcastChannel peers share localStorage. Seed the guest's own slot
 // from the current hunter once, then keep gear, losses and rewards separate.
 function guest(){
  key=saveKey+':guest'
  try{
   const saved=localStorage.getItem(key)
   if(saved)profile=hunter(JSON.parse(saved))
  }catch{}
  if(!profile.stock.length)restock(profile)
  persist()
  if(dialog.open)refresh()
 }
 function finish(stats,random){
  const result=settle(profile,load(),stats,random)
  const {score,cash,loot,lost,points}=result
  const {cells}=arrange(profile,load())
  persist()
  if(loot.length)page=Math.floor(cells.indexOf(loot[0].key)/pageSize)
  const line=loot.length?loot.map(p=>'<button class="reward" data-tier="'+p.t+'" data-reward="'+p.key+'">'+icon(p.id)+'<span>'+piece(p)+'<small>'+(p===result.bounty?'Bounty · ':p===result.cache?'Gold seals · ':'')+perks(p).map(a=>a[0]).join(' · ')+'</small></span>›</button>').join(''):
   lost.length?'Lost · '+lost.map(piece).join(', '):'No equipment lost'
  $('#payout').innerHTML='<strong>'+score+' points &nbsp; +$'+cash+(result.chain?' &nbsp; +'+Math.round(result.chain*100)+'% chain':'')+(points?' &nbsp; +'+points+' talent PT':'')+'</strong>'+
   (result.seals?'<p>'+result.seals+' gold seals · $'+20*result.seals+' included'+(result.cache?' · '+signatureName(result.cache):'')+'</p>':'')+
   (result.unlocked?'<p>Nightmare unlocked · '+huntStage(profile.building,2).name+'</p>':'')+'<div>'+line+'</div>'
 }
 function level(i,b){
  if(i!=null&&unlocked(profile,i,b)){profile.level=i;persist()}
  // The stored pick must still be earned on the ground being planned.
  const ground=b??profile.building
  return profile.level===2&&!unlocked(profile,2,ground)?1:profile.level
 }
 return {open,preview,summary,guest,finish,level,profile:()=>profile,available:(i,b)=>unlocked(profile,i,b),wins:(i,b)=>groundWins(profile,b)[i],funds:()=>({cash:profile.cash,points:profile.points}),bonuses:()=>bonuses(profile,load())}
}
