import {guns,mods,tools,damageFor} from './gear.js'
import {inventory,grades,risk,effect,damage,armor,duration,threshold} from './progression.js'

// Individual viewports keep silhouettes centered without stretching the atlas.
const bounds=['13 42 413 237','429 27 396 267','832 40 413 249','99 315 250 312',
 '540 315 177 313','869 315 339 313','123 628 204 311','470 630 327 305',
 '860 650 353 273','25 945 369 284','430 970 390 253','870 943 363 288']
export function icon(id){
 const [x,y,w,h]=bounds[id].split(' ')
 return '<svg class="gearArt" viewBox="0 0 '+w+' '+h+'" aria-hidden="true"><svg width="'+w+'" height="'+h+'" overflow="hidden"><image x="-'+x+'" y="-'+y+'" href="assets/arsenal.webp" width="1254" height="1254"/></svg></svg>'
}
export const name=id=>id===11?'Oak stake':inventory[id]
export const grade=t=>t?grades[t]:'Standard issue'
const fmt=n=>Number(n.toFixed(2))
export function details(id,t,profile,modified=false){
 const rows=[],label=modified?mods[id].label:name(id)
 let note
 if(id<3){
  const gun=modified?{...guns[id],...mods[id]}:guns[id]
  const hit=zone=>fmt(damageFor(id,zone,1,modified)*(1+damage[t]/100))
  const pellets=id===2&&!modified?' × 10':''
  rows.push(['Body hit',hit('body')+pellets],['Headshot',hit('head')+pellets],['Magazine',gun.cap],
   ['Reload',fmt(gun.reload*(1-profile.ranks[0]*.08))+' s'])
  note=gun.desc
 }else if(id===3){
  rows.push(['Damage blocked',armor[t]+'%'],['Health',100])
  note='Reduces damage from strikes, bites and thralls.'
 }else if(id<8){
  const tool=tools[id-4]
  rows.push(['Charges',tool.count],['Duration',tool.time+duration[t]+' s'])
  note=tool.desc.replace(tool.time+'s',tool.time+duration[t]+'s')
 }else if(id===11){
  rows.push(['Healing',15+profile.ranks[1]*5+' HP'],['Uses','Unlimited'])
  note='Finish a downed vampire at close range. Always carried with four holy water flasks.'
 }else{
  rows.push(['Traps',3],id===8?['Knockdown',5+duration[t]+' s']:['Kill threshold',50+threshold[t]+'% HP'])
  note=id===8?'Drops nearby vampires and burns thralls. Stake them before they rise.':'Kills one weakened vampire. Healthy targets pass safely.'
 }
 rows.push(['Loss on death',risk[t]+'%'])
 return '<div class="itemTitle">'+icon(id)+'<div><small>'+(id===11?'Permanent':grade(t))+'</small><strong>'+label+'</strong></div></div>'+
  (t?'<div class="affix">'+effect(id,t)+'</div>':'')+
  '<dl>'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><p>'+note+'</p>'
}
