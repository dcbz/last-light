import {earned,rooms,doors,start,hidden,sector} from './descent.js'

// A door is charted from the explored side. The adjacent silhouette
// contains no clues about the room or any of its other connections.
export function discovery(state){
 const known=state.visited|1<<start
 let fringe=0
 const paths=doors.filter(d=>{
  if(d.j===hidden&&!state.secret)return false
  const ends=1<<d.i|1<<d.j
  if(!(ends&known))return false
  fringe|=ends&~known
  return true
 })
 return {known,fringe,paths}
}
const gold='#ffca61',teal='#65eecc',red='#ff7759',white='#fff1d5'
const text=(x,y,label,color,size=13)=>'<text x="'+x+'" y="'+y+'" font-family="Barlow,sans-serif" font-size="'+size+'" text-anchor="middle" letter-spacing=".6" stroke="none" fill="'+color+'">'+label+'</text>'
const rect=(x,y,w,h,fill,border,style='')=>'<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="3" fill="'+fill+'" stroke="'+border+'" '+style+'/>'
const symbols={
 loot:'M0 -23L16 0L0 23L-16 0Z',shop:'M-20 -10H20V15H-20Z M-12 -10V-19H12V-10 M0 -5V10',
 fight:'M-15 -17L16 17M15 -17L-16 17',seal:'M-18 0L0 -21L18 0L0 21Z M0 -12V12M-9 -3H9',
 boss:'M-21 -12L-11 -3L0 -18L11 -3L21 -12L15 13H-15Z',
 entry:'M-17 -18H17M-12 -5H12M-7 8H7M0 8V20',clear:'M-15 0L-5 11L16 -12'
}
function status(r,s){
 const done=s.cleared>>r.i&1,used=s.picks?.[r.i]>=0
 if(r.task&&!done)return ['seal',red,r.task.toUpperCase()]
 if(r.kind==='seal'&&!(s.dead>>r.guard&1))return ['seal',red,'SEAL']
 if(!earned(r,s))return ['seal',teal,r.trial.toUpperCase()]
 if(r.choices&&!used){
  if(r.kind==='shop')return ['shop',teal,'3 COINS']
  return ['loot',gold,'RELIC']
 }
 if(r.kind==='entry')return ['entry',white,'ENTRY']
 if(used||done)return ['clear','#a6b4a5',used?'TAKEN':'CLEAR']
 return ['fight',red,r.rifles?'RIFLES':r.brood?'BROOD':r.guards.length?'COVEN':'SWARM']
}
const X=x=>6.25*x,Y=z=>6.25*z
export function chart(state,hero,compact=false){
 const {known,fringe,paths}=discovery(state)
 let m=''
 const shown=rooms.filter(r=>(known|fringe)>>r.i&1)
 const xs=shown.map(r=>X(r.x)),ys=shown.map(r=>Y(r.z))
 const span=a=>Math.max(...a)-Math.min(...a),mid=a=>(Math.max(...a)+Math.min(...a))/2
 const scale=Math.min(1,414/(Math.max(span(xs),span(ys))+102))
 const dx=256-scale*mid(xs),dy=215-scale*mid(ys)
 for(const d of paths){
  const locked=state.locks&(1<<d.i|1<<d.j)
  const crown=rooms[d.j].kind==='boss'
  const ink=locked?red:crown?(state.count===3?gold:red):'#c9a578'
  m+=rect(X(d.x),Y(d.z),d.across?15:53,d.across?53:15,ink,'#342a1c')
  if(d.low!==undefined){
   // The chevron always points downhill, even on the return trip.
   const angle=Math.atan2(-d.dx,d.dz)*180/Math.PI
   m+='<path d="M-5 -3L0 3L5 -3" stroke="#291b19" stroke-width="3" fill="none" transform="translate('+X(d.x)+' '+Y(d.z)+') rotate('+angle+')"/>'
  }
 }
 for(const r of shown){
  const x=X(r.x),y=Y(r.z)
  if(r.kind==='boss'){
   const opened=state.count===3,color=opened?gold:red
   m+=rect(x,y,86,80,'#38171b',color,'stroke-width="4"')
   m+='<path d="'+symbols.boss+'" transform="translate('+x+' '+(compact?y:y-12)+')" fill="#571e20" stroke="'+color+'" stroke-width="5"/>'
   if(!compact)m+=text(x,y+26,state.escape?'EXIT':opened?'CROWN':'LOCKED',color,14)
   continue
  }
  if(fringe>>r.i&1){
   m+=rect(x,y,68,55,'#141924','#ad9c82','stroke-dasharray="9 5" stroke-width="3"')
   m+=text(x,y+10,'?','#e1c59f',compact?38:27)
   continue
  }
  const [icon,color,note]=status(r,state),here=hero&&sector(hero.x,hero.z)===r.i
  const title=r.kind==='seal'?['CINDER','SALT','VEIL'][r.guard]:r.label.split(' ').at(-1).toUpperCase()
  m+=rect(x,y,84,72,here?'#553923':r.outside?'#162f32':'#282427',here?white:color,'stroke-width="'+(here?5:2)+'"')
  if(compact){
   if(!here)m+='<path d="'+symbols[icon]+'" transform="translate('+x+' '+y+')" fill="none" stroke="'+color+'" stroke-width="7"/>'
  }else{
   m+=text(x,y-9,title,white,title.length>8?11:13)+text(x,y+22,note,color,note.length>8?10:12)
  }
 }
 return {m,dx,dy,scale}
}
const arrow=(x,y,yaw,size)=>'translate('+x+' '+y+') rotate('+(-yaw*180/Math.PI)+') scale('+size+')'
const tip='d="M0 -11L8 9L0 5L-8 9Z" fill="#ff5830" stroke="#fff" stroke-width="1.6"'
export function floorChart(hero,yaw,state,traps=[],ally){
 const {m,dx,dy,scale}=chart(state,hero)
 let overlay=''
 if(hero){
  for(const t of traps)if(t.active)overlay+=rect(X(t.g.position.x),Y(t.g.position.z),6,6,'#70baff','#16111c')
  if(ally)overlay+='<circle cx="'+X(ally.x)+'" cy="'+Y(ally.z)+'" r="6" fill="#68dbff"/>'
  overlay+='<path transform="'+arrow(X(hero.x),Y(hero.z),yaw,1)+'" '+tip+'/>'
 }
 const intro=hero?'':text(256,53,'PILGRIM’S SURVEY',gold,19)+text(256,380,'Explore together to chart the abbey.',white,16)
 return intro+'<g transform="translate('+dx+' '+dy+') scale('+scale+')">'+m+overlay+'</g>'
}

// Rebuild the cartography on discoveries, not on every camera movement.
export function liveMap($,listen){
 const node=$('#runMap'),routes=$('#charted'),self=$('#locator'),peer=$('#companion')
 let key='',expanded=false,dx=0,dy=0,scale=1
 self.setAttribute('d','M0 -11L8 9L0 5L-8 9Z')
 function expand(on){
  expanded=on;node.classList.toggle('expanded',on)
  node.setAttribute('aria-expanded',String(on))
 }
 listen(node,'click',()=>expand(!expanded))
 return {expand,update(s,p,yaw,a){
  const stamp=[sector(p.x,p.z),s.visited,s.locks,s.cleared,s.dead,s.count,+s.secret,+s.escape,+expanded,s.events,+(s.vigil>=7),...s.picks].join(',')
  if(key!==stamp){
   key=stamp
   const c=chart(s,p,!expanded)
   dx=c.dx;dy=c.dy;scale=c.scale
   routes.setAttribute('transform','translate('+dx+' '+dy+') scale('+scale+')')
   routes.innerHTML=c.m
  }
  self.setAttribute('transform',arrow(X(p.x)*scale+dx,Y(p.z)*scale+dy,yaw,expanded?1.05:2.45))
  peer.setAttribute('visibility',a?'visible':'hidden')
  if(a)peer.setAttribute('transform','translate('+(X(a.x)*scale+dx)+' '+(Y(a.z)*scale+dy)+') scale('+(expanded?1:2)+')')
 }}
}
