import {grades,price,risk,inventory,casePrice,odds,talents,slots,hunter,saveKey,bonuses,buy,buyCase,train,settle,effect} from './progression.js'

const $=s=>document.querySelector(s)
const piece=({id,t})=>'<b data-tier="'+t+'">'+grades[t]+' '+inventory[id]+'</b>'
const itemTotal=row=>row.reduce((n,x)=>n+x,0)

export function locker(load,save){
 let profile,volatile=false,id=load().primary
 try{profile=hunter(JSON.parse(localStorage.getItem(saveKey)))}catch{profile=hunter()}
 function persist(){
  try{localStorage.setItem(saveKey,JSON.stringify(profile));volatile=false}catch{volatile=true}
  $('#volatile').hidden=!volatile
 }
 const dialog=$('#locker'),list=$('#inventory'),rows=$('#tiers'),notice=$('#purchase')
 const {stash,worn,ranks}=profile
 function summary(){
  const current=slots(load()).filter(i=>worn[i])
  $('#carried').innerHTML=current.length?current.map(i=>piece({id:i,t:worn[i]})).join(' · '):'Standard issue · No gear at risk'
 }
 function refresh(){
  const active=slots(load())
  $('#balance').textContent='$'+profile.cash
  $('#points').textContent=profile.points+' PT'
  list.innerHTML=inventory.map((name,i)=>{
   const count=itemTotal(stash[i])
   return '<option value="'+i+'">'+name+(count?'  ×'+count:'')+(active.includes(i)?'  ·  Loadout':'')+'</option>'
  }).join('')
  list.value=id
  const ready=active.includes(id),t=worn[id]
  $('#equipped').innerHTML=t?piece({id,t})+(ready?' in loadout':' in reserve'):'Standard issue'+(ready?' in loadout':'')
  $('#stow').disabled=!t
  rows.innerHTML=grades.slice(1).map((grade,i)=>{
   const k=i+1,n=stash[id][k],on=ready&&k===t
   return '<div class="tierRow" data-tier="'+k+'"><span><strong>'+grade+'</strong> ×'+n+'<small>'+effect(id,k)+'</small></span>'+
    '<span class="risk">'+risk[k]+'%</span><button data-buy="'+k+'" '+(price[k]>profile.cash?'disabled':'')+'>Buy $'+price[k]+'</button>'+
    '<button data-equip="'+k+'" '+(!n||on?'disabled':'')+'>'+(on?'Equipped':'Equip')+'</button></div>'
  }).join('')
  $('#roll').disabled=profile.cash<casePrice
  $('#skills').innerHTML=talents.map(([name,info],i)=>'<div><span>'+name+'  ·  '+ranks[i]+' / 3<small>'+info+'</small></span><button data-train="'+i+'" '+(!profile.points||ranks[i]>=3?'disabled':'')+'>'+(ranks[i]===3?'Max':'Train · 1 PT')+'</button></div>').join('')
  $('#equipHint').textContent=ready?'':id<3?'Equipping replaces your primary weapon.':'Equipping replaces your selected '+(id<8?'gadget.':'trap.')
  summary()
 }
 function update(message){
  persist();refresh();notice.innerHTML=message
 }
 for(const button of document.querySelectorAll('[data-locker]'))button.onclick=()=>{
  notice.textContent='';persist();refresh();dialog.showModal();dialog.scrollTop=0
 }
 $('#closeLocker').onclick=()=>dialog.close()
 list.onchange=()=>{id=Number(list.value);notice.textContent='';refresh()}
 $('#stow').onclick=()=>{worn[id]=0;save();update('Stowed · Standard issue restored')}
 rows.onclick=event=>{
  const button=event.target.closest('button')
  if(!button||button.disabled)return
  const t=Number(button.dataset.buy||button.dataset.equip)
  if(button.dataset.buy){
   if(buy(profile,id,t))update('Added to stash · '+piece({id,t}))
  }else if(stash[id][t]){
   const kit=load()
   if(!slots(kit).includes(id)){
    if(id<3){kit.primary=id;kit.modified=false}
    else if(id<8)kit.tool=id-4
    else kit.trap=id-8
   }
   worn[id]=t;save();update('Equipped · '+piece({id,t}))
  }
 }
 $('#odds').textContent=grades.slice(1).map((grade,i)=>grade+' '+odds[i+1]+'%').join('  ·  ')
 $('#roll').textContent='Buy case · $'+casePrice
 $('#roll').onclick=()=>{
  const loot=buyCase(profile)
  if(loot){id=loot.id;update('Case opened · '+piece(loot))}
 }
 $('#skills').onclick=event=>{
  const index=Number(event.target.dataset.train)
  if(train(profile,index))update(talents[index][0]+' advanced to rank '+ranks[index])
 }
 function finish(stats){
  const {score,cash,loot,lost}=settle(profile,load(),stats)
  persist()
  if(loot)id=loot.id
  const line=loot?'Case opened · '+piece(loot)+' added to stash':lost.length?'Lost · '+lost.map(piece).join(', '):'No equipment lost'
  $('#payout').innerHTML='<strong>'+score+' points &nbsp; +$'+cash+(loot?' &nbsp; +1 talent point':'')+'</strong><div>'+line+'</div>'
 }
 return {summary,finish,bonuses:()=>bonuses(profile,load())}
}
