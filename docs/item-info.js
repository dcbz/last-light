import {guns,modFor,isGun,gunIndex,tools,damageFor} from './gear.js'
import {signatures,signatureName,inventory,grades,risk,effect,value,band,unit,perks,worn} from './progression.js'

// Individual viewports keep silhouettes centered without stretching the atlas.
const bounds=['13 42 413 237','429 27 396 267','832 40 413 249','99 315 250 312',
 '540 315 177 313','869 315 339 313','123 628 204 311','470 630 327 305',
 '860 650 353 273','25 945 369 284','430 970 390 253','870 943 363 288']
export function icon(id){
 if(id===10||id===11)return '<img class="gearArt" alt="" draggable="false" src="assets/'+(id===10?'revolver':'smg')+'.webp">'
 const [x,y,w,h]=bounds[id>=12?id-2:id].split(' ')
 return '<svg class="gearArt" viewBox="0 0 '+w+' '+h+'" aria-hidden="true"><svg width="'+w+'" height="'+h+'" overflow="hidden"><image x="-'+x+'" y="-'+y+'" href="assets/arsenal.webp" width="1254" height="1254"/></svg></svg>'
}
export const name=id=>id===13?'Oak stake':inventory[id]
export const grade=t=>t?grades[t]:'Standard issue'
const fmt=n=>Number(n.toFixed(2))
export function details(id,t,profile,modified=false,piece){
 const n=value(id,piece?.stat||0)
 const current=worn(profile,id)
 const delta=piece&&piece!==current?n-value(id,current?.stat||0):null
 const i=gunIndex(id),rows=[],label=modified?modFor(i,modified).label:name(id)
 let note
 if(isGun(id)){
  const gun={...guns[i],...modFor(i,modified)}
  const hit=zone=>fmt(damageFor(i,zone,1,modified)*(1+(n+(zone==='head'?profile.ranks[3]*5:0))/100))
  const pellets=id===2&&modified!==true?' × 10':''
  rows.push(['Body hit',hit('body')+pellets],['Headshot',hit('head')+pellets],['Magazine',gun.cap],
   ['Reserve',Math.ceil(gun.stock*(1+profile.ranks[4]*.1))],['Reload',fmt(gun.reload*(1-profile.ranks[0]*.08-profile.marks[2]*.02))+' s'])
  note=gun.desc
 }else if(id===3){
  rows.push(['Damage blocked',n+'%'],['Health',100])
  note='Reduces damage from strikes, bites and thralls.'
 }else if(id<8){
  const tool=tools[id-4]
  rows.push(['Charges',tool.count],['Duration',tool.time+n+' s'])
  note=tool.desc.replace(tool.time+'s',tool.time+n+'s')
 }else if(id===13){
  rows.push(['Healing',15+profile.ranks[1]*5+' HP'],['Uses','Unlimited'])
  note='Finish a downed vampire at close range. Always carried with four holy water flasks.'
 }else{
  rows.push(['Traps',3],id===8?['Knockdown',5+n+' s']:['Kill threshold',50+n+'% HP'])
  note=id===8?'Drops nearby vampires and burns thralls. Stake them before they rise.':'Kills one weakened vampire. Healthy targets pass safely.'
 }
 if(piece){
  const [lo,hi]=band(id,t)
  rows.push(['Grade range',value(id,lo)+'–'+value(id,hi)+unit(id)+(id===9?' bonus':'')])
  if(delta!=null)rows.push(['vs '+(current?grades[current.t]:'issue')+' '+name(id),(delta>0?'+':'')+fmt(delta)+unit(id)])
 }
 rows.push(['Loss on death',risk[t]+'%'])
 return '<div class="itemTitle">'+icon(id)+'<div><small>'+(id===13?'Permanent':grade(t)+(piece?.source==='bounty'?' · Bounty':''))+'</small><strong>'+label+'</strong></div></div>'+
  (piece?'<div class="affix">'+effect(id,piece.stat)+(piece.tempered?' · Tempered':'')+'</div>':'')+
  (signatureName(piece)?'<p class="perk signature"><b>'+signatureName(piece)+'</b> '+signatures[piece.signature][1]+'</p>':'')+
  perks(piece).map(([title,text])=>'<p class="perk"><b>'+title+'</b> '+text+'</p>').join('')+
  (delta!=null&&current?'<p class="current">Equipped · '+effect(id,current.stat)+' '+perks(current).map(v=>v[0]).join(' / ')+'</p>':'')+
  '<dl>'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><p>'+note+'</p>'
}
