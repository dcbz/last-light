import {rooms,doors,hidden} from './descent.js'
import {stairs} from './graveyard.js'
import {routeWalls} from './routes.js'
import {rites,lords,huntStage} from './contracts.js'
import {boundaries,vaultPiers,cover,entries,entryNames,floors,lightPath,names,sector,spots,walls,sconces,currentMap,extent} from './layout.js'
// Keep the whole hall inside the 512 × 430 planning and pause maps.
let scale,ox,oz
const X=x=>ox+x*scale,Z=z=>oz+z*scale
const rect=(x,z,w,d,fill)=>'<rect x="'+X(x-w/2)+'" y="'+Z(z-d/2)+'" width="'+w*scale+'" height="'+d*scale+'" fill="'+fill+'"/>'
const circle=(x,z,r,color)=>'<circle cx="'+X(x)+'" cy="'+Z(z)+'" r="'+r+'" fill="'+color+'"/>'
const label=(x,z,str,color='#e1d6bd')=>'<text font-family="Barlow, sans-serif" font-size="11" letter-spacing=".8" text-anchor="middle" x="'+X(x)+'" y="'+Z(z)+'" fill="'+color+'" stroke="#17181a" stroke-width="2.8" paint-order="stroke">'+str+'</text>'
export function diagram({entry,selected,hero,yaw,enemies,traps,breaches,mission,gear,drops=[],supplies=[]}){
 const [l,t,r,b]=extent
 scale=Math.min(7.4,482/(r-l),396/(b-t))
 ox=256-(r+l)*scale/2;oz=215-(b+t)*scale/2
 let m=''
 if(currentMap()==='descent')return floorChart(hero,yaw,mission,traps)
 const vesper=currentMap()==='vesper',graveyard=currentMap()==='graveyard'
 for(const [x,z,r,b] of floors){
  const i=sector((x+r)/2,(z+b)/2)
  m+=rect((x+r)/2,(z+b)/2,r-x,b-z,hero&&i===sector(hero.x,hero.z)?'#3d3b34':['#262522','#1b292e','#30211f','#261c18','#35211b','#24242e','#322b21','#1c2834','#18322b'][i])
 }
 for(const c of walls)if(!c.base)m+=rect(c.x,c.z,2*c.w,2*c.d,'#aa9e89')
 if(vesper)for(const c of routeWalls(mission?.seed))m+=rect(c.x,c.z,2*c.w,2*c.d,'#d6a06a')
 if(vesper){
  for(const [x,z,X,Z] of boundaries)m+=rect((x+X)/2,(z+Z)/2,X-x||.5,Z-z||.5,'#aa9e89')
  for(let i=0;i<13;i++)for(const [x,z] of [[18.5,-32],[19.4,11.5]])m+=rect(x+i*.72,z,.14,3.6,'#70614d')
  m+=label(12.5,-34.7,'LOWER CRYPT')+label(33.6,hero?9.65:18.5,'TOWER')
  m+=rect(-10,0,.59,30,'#aa9e89')
  for(let s of [-1,1]){
   for(let z=-12.5;z<=12.5;z+=5)m+=circle(4*s,z,5.9,'#938771')
   for(const z of [-7.5,-2.5,2.5,7.5])m+=rect(s*2.18,z,2.28,.79,'#6b5843')
  }
  m+=rect(0,-12.3,6,2,'#88795e')
 }
 if(currentMap()==='abbessberg'){
  for(let i=0;i<5;i++)for(const s of [-1,1])
   m+=rect(44.5,-3+s*(3.8-i*.58),8.9-i*1.16,.135,'#bbaa8b')
 }
 for(const c of [...cover,...vaultPiers]){
  if(mission?.anchors&&c.kind==='pier'&&((c.z===-6&&mission.phase>=2)||(c.z===6&&mission.phase===3)))continue
  if(currentMap()==='abbessberg'&&c.kind==='tree'){m+=circle(c.x,c.z,3.3,'#51755a');continue}
  if(vesper&&c.kind==='tree'){m+=circle(c.x,c.z,17,'#675949')+circle(c.x,c.z,12,'#272527')+circle(c.x,c.z,5,'#948574');continue}
  m+=rect(c.x,c.z,c.w*2,c.d*2,c.kind==='screen'||c.kind==='pier'?'#a0927a':'#715f50')
 }
 if(vesper)for(let z=-10;z<=10;z+=5){
  const beam=lightPath(1.95,z,cover)
  m+=rect(-10,z,.68,3.1,'#ffae51')
  if(!hero)m+='<path stroke="#f6ac59" stroke-opacity=".68" stroke-dasharray="3 3" d="M'+X(-9.7)+' '+Z(z)+'H'+X(beam.end)+'"/>'
 }
 if(graveyard){
  for(const [l,t,r,b] of floors.slice(names.length,names.length+stairs.length))
   for(let z=t+1;z<b;z++)m+=rect((l+r)/2,z,r-l-1,.2,'#c6bfa9')
 }
 for(const [x,z] of sconces)m+=circle(x,z,2.35,'#ff9038')
 // Leave space for the planning buttons. In play, move the captions
 // back into the rooms so they can carry the live enemy counts.
 const centers=floors.slice(0,names.length).map(([l,t,r,b])=>[(l+r)/2,(t+b)/2])
 if(currentMap()==='abbessberg')centers[7]=[29,20]
 const labels=vesper?(hero?
  [[.3,7.61],[16.83,-5.55],[5.5,-23.17],[31.8,-12.35],[49,-22.1],[46,14.8],[70,-19],[70,1]]:
  [[0,-13.2],[17,-6.25],[2.5,-26.6],[31,-11.35],[49,-26],[48,11],[70,-26],[70,.65]])
  :!hero&&currentMap()==='abbessberg'?
  [[-5,4.5],[11,-14.25],[29,-8],[11,-33.5],[29,-33.5],[42,-19],[11,23],[29,20],[-12,-12]]:centers
 for(const [i,[x,z]] of labels.entries()){
  const count=hero?enemies.filter(e=>e.hp>0&&sector(e.g.position.x,e.g.position.z)===i).length:0
  if(graveyard){
   // Keep the room names clear of trap buttons and mission markers.
   const title=names[i].toUpperCase(),row=i>=6?(hero?23:32):i<3?(hero?-4:-9.2):(hero?-33:-26.5)
   const ink=hero&&!count?'#99d9b3':'#fff3de'
   m+=rect(x,row+(hero?.38:-.56),title.length*1.08+1.3,hero?3.75:1.9,'#111418d9')+label(x,row,title,ink)
   if(hero)m+=label(x,row+1.92,count?String(count):'CLEAR',ink)
   continue
  }
  const text=(vesper?(i===2?'Upper crypt':i===4?'Foundry':names[i]):names[i]).toUpperCase()+(hero?' · '+(count||'CLEAR'):'')
  const w=text.length*.96+1.48
  m+=rect(x,z-.55,w,1.74,'#111418d9')+label(x,z,text,hero&&!count?'#99d9b3':'#fff3de')
 }
 m+='<path fill="#caaf88" d="M39 46l6-19 6 19-6-3z"/>'+label((45-ox)/scale,(61-oz)/scale,'N')
 if(vesper)m+=label(70,-36,'CLOCKMAKERS’ ROW')+label(44.5,-36,'CASTING YARD')
 if(graveyard)m+=label(-24,33,'KNELL COURT')
 if(currentMap()==='abbessberg')m+=label(48,26,'MERCY LOCK')
 const markers=[]
 const hunt=huntStage(mission?.building,mission?.level)
 if(hero&&mission){
  if(mission.anchors&&mission.phase<3)for(const [i,p] of mission.anchors.entries()){
   if(!(mission.mask&(1<<i)))markers.push([p.x,p.z,mission.phase===1?'Crystal':'Altar',true])
  }
  for(const id of mission.required||[]){
   const {x,z}=mission.waypoints?.[id]||rites[id]
   if(x==null||z==null||(id==='casket'?mission.casketDone:mission[id]))continue
   const label=id==='relic'&&mission.carrying?'Altar':id==='tithe'&&mission.offering?'Thrall':rites[id].map
   markers.push([x,z,label,true])
  }
  if(mission.echo?.point){
   const {x,z}=mission.echo.point
   markers.push([x,z,'Six knocks',true])
  }
  if(mission.witchlight){
   const {x,z}=mission.witchlight
   markers.push([x,z,'Witchlight',true])
  }
  if(mission.journey?.locked){
   for(const {p,map} of mission.journey.markers)markers.push([p.x,p.z,map,true])
  }else if(mission.count===mission.required?.length&&!mission.escape&&!mission.guards){
   const target=mission.awakened?enemies[7].g.position:{x:hunt.boss[0],z:hunt.boss[1]}
   markers.push([target.x,target.z,mission.awakened?lords[mission.lord].name:'Summon',true])
  }
  if(mission.escape)markers.push([...hunt.exit,'Exit',true])
 }else if(mission){
  const [x,z]=hunt.exit
  m+='<path d="M'+X(x)+' '+Z(z)+'m0 -10 10 10 -10 10 -10 -10Z" fill="none" stroke="#a5e7bc" stroke-width="2"/>'
  m+=label((256-ox)/scale,(422-oz)/scale,'◇ EXIT   '+hunt.exitName.toUpperCase(),'#a5e7bc')
 }
 for(const [x,z,name,show] of markers){
  if(!show)continue
  const u=X(x),v=Z(z)
  const blocked=direction=>supplies.some(c=>{
   const dx=(X(c.x)-u)*direction
   return c.root.visible&&!c.cool&&dx>0&&dx<21+name.length*9&&Math.abs(Z(c.z)-v)<19
  })
  const left=u>396||name==='Cache'||blocked(1)&&!blocked(-1)
  const ink=name==='Six knocks'?'#61ffcd':name==='Witchlight'?'#d99cff':'#ffd78a'
  m+='<g transform="translate('+u+' '+v+')"><path fill="'+ink+'" stroke="#100d0a" stroke-width="2" d="M0 -7L6 0L0 7L-6 0Z"/><text x="'+(left?-10:10)+'" text-anchor="'+(left?'end':'start')+'" y="'+(name==='Seals'?-7:4)+'" font-family="Barlow,sans-serif" font-size="12" letter-spacing="1" fill="'+ink+'" stroke="#171511" stroke-width="3" paint-order="stroke">'+name.toUpperCase()+'</text></g>'
 }
 if(hero){
  for(const {x,z,cool,root} of supplies)if(root.visible&&!cool){
   m+='<g aria-label="Supplies" transform="translate('+X(x)+' '+Z(z)+')"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="#09211c" stroke="#65ffdb"/>'
   for(const offset of [-4,0,4])m+='<path d="M'+offset+' -6l1.4 3v7h-2.8v-7z" fill="#65ffdb"/>'
   m+='</g>'
  }
  if(gear?.location){
   const {x,z}=gear.location
   m+=circle(x,z,9,gear.lure?'#ff6545':'#9feaff')
  }
  for(const e of enemies){
   const p=gear?.scan(e)
   if(!p)continue
   m+=circle(p.x,p.z,7,'#ffaf6d')+circle(p.x,p.z,4,'#551708')
  }
  for(const {root} of drops)if(root.visible){
   const {x,z}=root.position
   m+='<g aria-label="Gold seal">'+circle(x,z,8,'#261204')+circle(x,z,6,'#ffce57')+circle(x,z,3,'#733b0b')+'</g>'
  }
  for(const t of traps)if(t.active)m+=circle(t.g.position.x,t.g.position.z,5,'#82dfff')
  for(const b of breaches)m+=rect((b.start+b.end)/2,b.z,b.end-b.start,.65,'#efaf5a')
  m+='<g transform="translate('+X(hero.x)+' '+Z(hero.z)+') rotate('+(-yaw*180/Math.PI)+')"><circle r="13" fill="#ff5638" stroke="#161616" stroke-width="2"/><path fill="white" d="M0 -10L7 7L0 4L-7 7Z"/></g>'
  return m
 }
 for(let [i,[x,z]] of [...spots,...entries].entries()){
  const door=i>=spots.length,n=i-spots.length,chosen=door?entry===n:selected.has(i),c=door?'#ff6942':'#89dbff'
  m+='<g transform="translate('+X(x)+' '+Z(z)+') scale('+(door?.83:.74)+')" tabindex="0" role="button" aria-label="'+(door?entryNames[n]:'Trap site '+(i+1))+'" aria-pressed="'+chosen+'" data-i="'+i+'"><circle r="18" fill="transparent" stroke="none"/><circle r="'+(door?13.7:11.8)+'" fill="'+(chosen?c:'#161717')+'" stroke="'+c+'" stroke-width="'+(chosen?2:1.2)+'"/><path d="'+(door?'M-6 5L0 -6L6 5L0 2Z':chosen?'M-6 0L-1 5L7 -5':'M-5 0H5M0 -5V5')+'" fill="none" stroke="'+(chosen?'#181411':c)+'" stroke-width="2"/></g>'
 }
 return m
}

function floorChart(hero,yaw,state,traps){
 const colors={seal:'#ff8266',entry:'#ffdaa3',boss:'#ff5150',gift:'#ffce68',shop:'#74e3c8',secret:'#cd94ff'}
 let m=''
 for(const d of doors){
  if(d.j===hidden&&!state.secret)continue
  m+=rect(d.x,d.z,d.across?2:9,d.across?9:2,'#b58f65')
 }
 for(const {i,x,z,label:name,kind,guard} of rooms){
  if(i===hidden&&!state.secret)continue
  const here=hero&&sector(hero.x,hero.z)===i
  const clear=state.dead>>guard&1,used=state.picks?.[i]>=0
  const title=kind==='boss'?'CROWN':kind==='seal'?['CINDER','SALT','VEIL'][guard]:name.split(' ').at(-1).toUpperCase()
  const note=kind==='seal'?(clear?'BROKEN':'SEAL'):kind==='boss'?(state.escape?'EXIT':state.count===3?'OPEN':'LOCKED'):
   kind==='shop'?'3 COINS':kind==='entry'?'START':kind==='guard'?(clear?'SLAIN':'GUARD'):kind==='pack'?'PACK':'RELIC'
  const color=colors[kind]||'#d5c5b3'
  m+=rect(x,z,13.1,12,here?'#ffe7ae':colors[kind]||'#5f5146')
  m+=rect(x,z,12.7,11.6,here?'#4a3022':state.visited>>i&1?'#393839':'#1b191c')
  m+=label(x,z-1,title,color)+label(x,z+2.1,used?'✓ TAKEN':note,'#b9b2aa')
 }
 if(hero){
  for(const t of traps)if(t.active)m+=circle(t.g.position.x,t.g.position.z,3,'#66c4ff')
  m+='<path transform="translate('+X(hero.x)+' '+Z(hero.z)+') rotate('+(-yaw*180/Math.PI)+')" d="M0 -10L7 8L0 5L-7 8Z" fill="#ff4229" stroke="white"/>'
 }
 return m
}
