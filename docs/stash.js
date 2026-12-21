import {grades,price,risk,inventory,casePrice,odds,talents,slots,hunter,saveKey,bonuses,buy,buyCase,train,settle,effect} from './progression.js'
import {arrange,transfer,slotNames,fits,item,code,pageSize,capacity} from './storage.js'
import {name,icon,grade,details} from './item-info.js'

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const piece=({id,t})=>'<b data-tier="'+t+'">'+grades[t]+' '+inventory[id]+'</b>'
const pageCount=capacity/pageSize
const ref=el=>el.hasAttribute('data-slot')?{slot:+el.dataset.slot}:{cell:+el.dataset.cell}
const info=el=>item(+el.dataset.key)
const clamp=(x,limit)=>Math.max(6,Math.min(limit-6,x))

export function locker(load,save,planning,brief){
 let profile,section='storage',page=0,shopId=load().primary,tier=1
 try{profile=hunter(JSON.parse(localStorage.getItem(saveKey)))}catch{profile=hunter()}
 const dialog=$('#locker'),grid=$('#cells'),notice=$('#purchase'),tip=$('#inspect'),ghost=$('#dragGear')
 const {worn,ranks}=profile
 let pinned,drag,hover,turnTimer,turnButton,messageTimer
 function persist(){
  try{localStorage.setItem(saveKey,JSON.stringify(profile));$('#volatile').hidden=true}
  catch{$('#volatile').hidden=false}
 }
 function summary(){
  const current=slots(load()).filter(i=>worn[i])
  $('#carried').innerHTML=current.length?current.map(i=>piece({id:i,t:worn[i]})).join(' · '):'Standard issue · No gear at risk'
 }
 function message(html=''){
  clearTimeout(messageTimer)
  notice.innerHTML=html||'Only equipped upgrades can be lost on death.'
  if(html)messageTimer=setTimeout(()=>message(),4200)
 }
 function tile(key,attributes,n=1,label=''){
  const {id,t}=item(key)
  return '<button '+attributes+' data-key="'+key+'" data-tier="'+t+'" aria-label="'+
   [label,grade(t),name(id),n>1?'×'+n:''].filter(Boolean).join(' ')+'">'+
   (label?'<small>'+label+'</small>':'')+icon(id)+'<span>'+name(id)+'</span>'+
   (n>1?'<b>×'+n+'</b>':'')+(t?'<i aria-hidden="true">'+'ⅠⅡⅢⅣⅤ'[t-1]+'</i>':'')+'</button>'
 }
 function shelves(){
  const {cells,counts}=arrange(profile,load())
  $('#quantity').textContent=counts.reduce((a,b)=>a+b,0)+' stored'
  $('#pageNum').textContent=(page+1)+' / '+pageCount
  for(const b of all('[data-page]'))b.disabled=page+Number(b.dataset.page)<0||page+Number(b.dataset.page)>=pageCount
  grid.innerHTML=Array.from({length:pageSize},(_,i)=>{
   const index=page*pageSize+i,k=cells[index]
   return k==null?'<button data-cell="'+index+'" aria-label="Empty cell '+(index+1)+'"></button>':tile(k,'data-cell="'+index+'"',counts[k])
  }).join('')
 }
 function shop(){
  $('#wares').innerHTML=inventory.map((_,i)=>tile(code(i,tier),'data-ware="'+i+'" aria-pressed="'+(shopId===i)+'"')).join('')
  $('#grades').innerHTML=grades.slice(1).map((g,i)=>'<button data-grade="'+(i+1)+'" data-key="'+code(shopId,i+1)+'" data-tier="'+(i+1)+'" aria-pressed="'+(tier===i+1)+'">'+g+'</button>').join('')
  $('#offer').innerHTML='<div data-tier="'+tier+'"><strong>'+grades[tier]+' '+name(shopId)+'</strong><p>'+effect(shopId,tier)+' · '+risk[tier]+'% loss on death</p></div>'+
   '<button class="primary" data-buy="'+tier+'" '+(price[tier]>profile.cash?'disabled':'')+'>Buy $'+price[tier]+'</button>'
  $('#roll').disabled=profile.cash<casePrice
 }
 function refresh(){
  const {equipped}=arrange(profile,load())
  $('#balance').textContent='$'+profile.cash
  $('#points').textContent=profile.points+' PT'
  $('#atRisk').textContent=equipped.filter(k=>item(k).t).length+' at risk'
  $('#loadSlots').innerHTML=equipped.map((k,i)=>tile(k,'data-slot="'+i+'"',1,slotNames[i])).join('')+
   tile(code(11,0),'data-fixed',1,'Permanent')
  for(const b of all('[data-section]')){
   const active=b.dataset.section===section
   b.setAttribute('aria-pressed',String(active));$('#'+b.dataset.section).hidden=!active
  }
  if(section==='storage')shelves()
  if(section==='shop')shop()
  if(section==='training')$('#skills').innerHTML=talents.map(([title,desc],i)=>
   '<div><div><strong>'+title+'</strong><p>'+desc+'</p><div class="ranks" aria-label="Rank '+ranks[i]+' of 3">'+
   [1,2,3].map(r=>'<i class="'+(r<=ranks[i]?'lit':'')+'"></i>').join('')+'</div></div><button data-train="'+i+'" '+
   (!profile.points||ranks[i]===3?'disabled':'')+'>'+(ranks[i]===3?'Max rank':'Train · 1 PT')+'</button></div>').join('')
  summary()
 }
 function update(text){
  dismiss();refresh();persist();message(text)
 }
 function showLoot(loot,title){
  const {cells}=arrange(profile,load())
  page=Math.floor(cells.indexOf(code(loot.id,loot.t))/pageSize)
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
 function inspect(el,pin=false,x,y){
  const {id,t}=info(el)
  const {slot}=ref(el),modified=slot===0&&load().modified
  const actions=[]
  if(pin&&el.hasAttribute('data-cell')){
   slotNames.forEach((label,i)=>{
    if(fits(id,i))actions.push('<button data-place="'+i+'">'+(id<3?label:'Equip')+'</button>')
   })
  }else if(pin&&slot!=null){
   if(t)actions.push('<button data-stow>Stow</button>')
   if(id<3)actions.push('<button data-place="'+(1-slot)+'">Swap weapons</button>')
  }
  dismiss()
  if(pin){pinned=el;el.classList.add('chosen')}else hover=el
  tip.classList.toggle('locked',pin)
  tip.dataset.tier=t
  tip.innerHTML=details(id,t,profile,modified)+(pin?'<div class="itemActions">'+actions.join('')+'<button data-dismiss>Close</button></div>':'')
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
  if('place' in d&&pinned)return move(ref(pinned),{slot:+d.place})
  if('stow' in d&&pinned){
   const {cells}=arrange(profile,load())
   const empty=cells.indexOf(null,page*pageSize)
   return move(ref(pinned),{cell:empty<0?cells.indexOf(null):empty})
  }
  if('page' in d){dismiss();page+=+d.page;shelves();return}
  if('section' in d||'view' in d){
   section=d.section||'storage';dismiss();refresh();message();$('.baseBench').scrollTop=0
  }else if('ware' in d||'grade' in d){
   if('ware' in d)shopId=+d.ware
   else tier=+d.grade
   dismiss();shop()
   if('ware' in d&&matchMedia('(pointer:coarse)').matches)inspect($('[data-ware="'+shopId+'"]'),true)
  }else if('buy' in d){
   if(buy(profile,shopId,tier))showLoot({id:shopId,t:tier},'Purchased')
  }else if(b.id==='roll'){
   const loot=buyCase(profile)
   if(loot)showLoot(loot,'Case opened')
  }else if('train' in d){
   const i=+d.train
   if(train(profile,i))update(talents[i][0]+' advanced to rank '+ranks[i])
  }else if(b.id==='closeLocker')dialog.close()
  else if(b.id==='basePlan'){dialog.close();if(!planning())brief()}
  else if(pinned&&'cell' in pinned.dataset&&('slot' in d||'cell' in d&&!('key' in d)))move(ref(pinned),ref(b))
  else if('key' in d){if(pinned===b)dismiss();else inspect(b,true)}
  else dismiss()
 })
 $('#odds').textContent=grades.slice(1).map((g,i)=>g+' '+odds[i+1]+'%').join(' · ')
 $('#caseArt').innerHTML=icon(10)
 $('#roll').textContent='Open $'+casePrice
 for(const button of all('[data-locker]'))button.onclick=()=>open()
 function open(tab='storage'){
  section=tab;message();refresh();persist()
  $('#basePlan span').textContent=planning()?'Return to plan':'Plan assault'
  dialog.showModal();$('.baseBench').scrollTop=0
 }
 function finish(stats){
  const {score,cash,loot,lost}=settle(profile,load(),stats)
  const {cells}=arrange(profile,load())
  persist()
  if(loot)page=Math.floor(cells.indexOf(code(loot.id,loot.t))/pageSize)
  const line=loot?'Case opened · '+piece(loot)+' added to stash':lost.length?'Lost · '+lost.map(piece).join(', '):'No equipment lost'
  $('#payout').innerHTML='<strong>'+score+' points &nbsp; +$'+cash+(loot?' &nbsp; +1 talent point':'')+'</strong><div>'+line+'</div>'
 }
 return {open,summary,finish,funds:()=>({cash:profile.cash,points:profile.points}),bonuses:()=>bonuses(profile,load())}
}
