import {routeWalls} from './routes.js'
import * as T from './three.js'
import {entries,entryNames,spots,walls,floors,boundaries,listBuildings} from './layout.js'
import {huntStage} from './contracts.js'

// Physical charts and fabric are drawn at print resolution, independent
// of screen size. The brass pins refer to the actual mission coordinates.
export function print(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function grain(g,w,h,amount){
 let seed=7357
 const rnd=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296
 for(let i=0;i<w*h/7;i++){
  g.fillStyle=rnd()<.5?'rgba(30,11,6,'+amount+')':'rgba(255,225,173,'+amount+')'
  g.fillRect(w*rnd(),h*rnd(),2,1)
 }
}
export function chart(){
 const texture=print(1024,768,()=>{})
 function update({entry,contract,selected}){
  const g=texture.image.getContext('2d')
  const ground=contract.building||'vesper',choir=ground==='choir',descent=ground==='descent'
  const ink='#362417',blood='#92281e',x=a=>(choir?370:142)+9.88*a,y=b=>(choir||descent?380:492)+(descent?10:11.8)*b
  g.fillStyle='#c9af82';g.fillRect(0,0,1024,768)
  g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(22,22,980,724);g.strokeRect(29,29,966,710)
  g.fillStyle='#ae966e'
  if(!descent)for(const [a,b,c,d] of floors)g.fillRect(x(a),y(b),9.88*(c-a),y(d)-y(b))
  g.lineWidth=1;g.strokeStyle='#493a2438'
  for(let i=0;i<20;i++){
   g.beginPath();g.moveTo(48+34*i,43);g.lineTo(48+34*i,708);g.stroke()
   g.beginPath();g.moveTo(47,49+34*i);g.lineTo(699,49+34*i);g.stroke()
  }
  g.fillStyle=ink
  if(!descent)for(const c of walls)if(!c.base)g.fillRect(x(c.x-c.w),y(c.z-c.d),c.w*19.76,c.d*(descent?20:23.6))
  g.fillStyle=blood
  if(ground==='vesper')for(const c of routeWalls(contract.seed))g.fillRect(x(c.x-c.w),y(c.z-c.d),c.w*19.76,c.d*(descent?20:23.6))
  g.fillStyle=ink
  for(const [a,b,c,d] of boundaries)g.fillRect(x(a),y(b),(c-a)*9.88||6,(d-b)*11.8||6)
  const text=(str,X,Y,size=22,color=ink)=>{
   g.fillStyle=color;g.font='bold '+size+'px Georgia,serif';g.fillText(str,X,Y,266)
  }
  const hunt=huntStage(ground,contract.level)
  text(listBuildings().find(b=>b.id===ground).name.toUpperCase(),718,115,43)
  text(hunt.rank.toUpperCase(),720,148,21)
  text(hunt.name.toUpperCase(),720,183,23,blood)
  text('TARGET',720,233,18,blood);text(choir?'NINTH CHOIR':'UNKNOWN',720,273,35)
  text(choir?'Grieve breaks the ward':'Await the summoning',720,307,20)
  text(choir?'OBJECTIVE':'RITES',720,350,18,blood)
  function pin([a,b],color,r){
   g.fillStyle=color;g.beginPath();g.arc(x(a),y(b),r,0,2*Math.PI);g.fill()
  }
  text(descent?'BREAK THREE SEALS':choir?'SILENCE THE CHOIR':'ORDERS SEALED',720,393,24,blood)
  text(descent?'Stake the keepers':choir?'Escape through the nave':'Open on entry',720,425,21)
  text('PLAN  '+(contract.seed||0).toString(36).toUpperCase(),720,470,18)
  for(const i of selected)pin(spots[i],'#214e61',10)
  if(descent){
   // The survey starts at the two guaranteed doors in the threshold.
   g.strokeStyle=ink;g.lineWidth=5
   g.strokeRect(202,373,135,100)
   g.fillStyle=ink;g.fillRect(264,318,11,55);g.fillRect(337,417,55,11)
   for(const [a,b] of [[202,218],[392,373]]){
    g.strokeRect(a,b,135,100)
    text('?',a+52,b+69,54,blood)
   }
   text('ENTRY',229,432,23,blood)
   text('Survey as you descend',204,560,25)
  }else pin(entries[entry],'#253a25',13)
  text('EXIT   '+hunt.exitName.toUpperCase(),720,526,19,blood)
  if(!descent)pin(hunt.exit,'#416c51',12)
  text('ENTRY',720,572,18,blood);text(entryNames[entry],720,614,32)
  text(descent?'3 traps carried':selected.size+' / 3 traps placed',720,678,21)
  text('N',74,97,22)
  if(ground==='vesper'){text('NAVE',117,504,19);text('CHOIR',157,277,17)}
  grain(g,1024,768,.15);texture.needsUpdate=true
 }
 return {texture,update}
}
export function carpet(g,w,h){
 g.fillStyle='#491516';g.fillRect(0,0,w,h)
 g.translate(w/2,h/2)
 function diamond(x,y,r,fill){
  g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle=fill
  g.fillRect(-r,-r,r*2,r*2);g.restore()
 }
 for(let i=-6;i<=6;i++)for(let j=-2;j<=2;j++){
  diamond(j*82,i*84,28,'#69231e');diamond(j*82,i*84,19,'#4a1715');diamond(j*82,i*84,6,'#8e5032')
 }
 for(const d of [5,11,20,45,51,59]){
  g.strokeStyle=d===20?'#301d1c':'#9e693d';g.lineWidth=d===20?11:3;g.strokeRect(-w/2+d,-h/2+d,w-d*2,h-d*2)
 }
 for(const s of [-1,1])for(let i=-12;i<=12;i++){
  diamond(s*(w/2-32),40*i,10,'#b58a4a');diamond(s*(w/2-32),40*i,6,'#351e19')
 }
 for(const [r,c] of [[118,'#92613f'],[112,'#2a1719'],[101,'#84422c'],[92,'#421617'],[64,'#271918']])diamond(0,0,r,c)
 g.fillStyle='#b78149';g.fillRect(-6,-75,12,151);g.fillRect(-45,-33,90,11)
 g.translate(w/2,h/2);grain(g,w,h,.2)
}
export function glass(g,w,h){
 const grad=g.createLinearGradient(0,0,0,h)
 grad.addColorStop(0,'#284568');grad.addColorStop(.45,'#9abfe4');grad.addColorStop(1,'#23334e')
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 g.lineWidth=3;g.strokeStyle='#17232d'
 for(let i=-8;i<25;i++)for(let s of [-1,1]){
  g.beginPath();g.moveTo(0,i*82);g.lineTo(w,i*82+s*w*1.55);g.stroke()
 }
 for(let i=0;i<350;i++){
  g.fillStyle='#caebff40';g.fillRect((i*117.3)%w,(i*253.4)%h,1,2+Math.sin(i*49)**2*50)
 }
 grain(g,w,h,.25)
}
