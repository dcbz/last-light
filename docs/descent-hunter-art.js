import * as T from './three.js'
import {PI,V,group,mesh,oval,box,line,cyl,lit,hardware,limestone,prop,compact,pool,glow} from './scene.js'

const sides=[-1,1],{sin,cos}=Math
const ring=(p,m,x,y,z,r,t=.015)=>mesh(p,new T.TorusGeometry(r,t,6,32),m,x,y,z)
// Cross sections run from the hem to the crown. Warp the folds across
// the bias of the cloth and stitch the normal at the back UV seam.
function shape(p,m,rows,fold=0){
 const geo=new T.BufferGeometry(),points=[],uv=[],ix=[],n=40
 for(const [j,[y,w,d,z=0,x=0]] of rows.entries())for(let i=0;i<=n;i++){
  const a=i*2*PI/n-PI,k=1+fold*(.7*sin(9*a+y)+.3*sin(13*a-y*2))
  points.push(x+sin(a)*w*k,y+fold*.13*cos(a*5),z+cos(a)*d*k)
  uv.push(i/n,y*.8)
  if(i<n&&j){
   const b=j*(n+1)+i
   ix.push(b-n-1,b-n,b,b,b-n,b+1)
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 const normals=geo.attributes.normal
 for(let i=0;i<normals.count;i+=n+1){
  const v=new V().fromBufferAttribute(normals,i).add(new V().fromBufferAttribute(normals,i+n)).normalize()
  for(const j of [i,i+n])normals.setXYZ(j,v.x,v.y,v.z)
 }
 return mesh(p,geo,m)
}
function bell(p,gold,fire){
 shape(p,gold,[[-.14,.01,.01],[-.13,.14,.14],[-.1,.14,.14],[-.04,.098,.098],[.074,.079,.079],[.105,.049,.049],[.108,0,0]])
 oval(p,fire,0,-.14,0,.042,.056,.042)
 ring(p,gold,0,.14,0,.041)
}
function dog(model,iron,bone,coal,fire){
 const hide=prop('binding',0xa8302b),body=group(model),legs=[]
 const chest=shape(body,hide,[[-.75,0,0],[-.64,.205,.22],[-.49,.228,.241],[-.24,.164,.17],[-.05,.205,.25],[.18,.277,.35],[.39,.246,.29],[.63,.147,.19],[.68,0,0]])
 chest.rotation.x=PI/2
 for(const s of sides){
  if(s>0)for(let j=0;j<6;j++){
   const rib=ring(body,bone,0,.035,.28-j*.085,.245-j*.013,.019)
   rib.scale.y=1.36;rib.rotation.y=s*.25
  }
  oval(body,hide,s*.19,.06,.29,.119,.259,.28).rotation.x=-.38
  for(const front of [true,false]){
   const leg=group(model,s*.191,0,front?.35:-.49),h=front?-.115:.18
   oval(leg,hide,0,-.12,h/2,.11,.204,.144).rotation.x=-h*3
   line(leg,hide,[0,-.18,h],[0,-.43,-h*.54],.081,.052)
   line(leg,bone,[0,-.43,-h*.54],[0,-.587,.055],.044,.037)
   oval(leg,coal,0,-.596,.088,.075,.051,.107)
   for(let i=-1;i<=1;i++)line(leg,bone,[.038*i,-.59,.143],[.048*i,-.627,.235],.019,.001)
   compact(leg);legs.push(leg)
  }
  line(body,bone,[s*.11,.25,.61],[s*.222,.47,.455],.079,.002)
  oval(body,coal,s*.105,.162,.75,.091,.063,.065)
  oval(body,fire,s*.118,.172,.795,.058,.022,.037).rotation.z=s*.33
  for(let i=0;i<6;i++)line(body,bone,[s*(.111-i*.009),.012,.76+i*.046],[s*(.101-i*.009),i===3?-.108:-.041,.776+i*.046],.021,.001)
 }
 oval(body,bone,0,.149,.642,.186,.18,.235)
 oval(body,bone,0,.075,.85,.124,.095,.214)
 oval(body,coal,0,.09,1.021,.087,.062,.06)
 oval(body,hide,0,-.095,.847,.112,.049,.19).rotation.x=.18
 ring(body,iron,0,.06,.483,.231,.034)
 for(let i=0;i<9;i++)line(body,bone,[0,.26,.41-i*.102],[0,.46-.016*i,.3-i*.102],.049,.001)
 compact(body)
 const tail=group(model,0,.03,-.63)
 line(tail,hide,[0,0,0],[0,.16,-.37],.059,.032)
 line(tail,hide,[0,.16,-.37],[0,.42,-.64],.032,.002)
 compact(tail)
 return (t,step,load,strike,hit)=>{
  tail.rotation.y=sin(t*9)*.65
  body.rotation.x=.17*load-.24*strike-.22*hit
  for(const [i,l] of legs.entries()){
   const a=t*16+(i>>1)*1.04+(i%2)*PI
   l.rotation.x=sin(a)*step*.7-(i%2?-1:1)*strike*.94
   l.position.y=Math.max(0,cos(a))*.12*step
  }
 }
}
function vestments(model,id,iron,bone,coal,fire,gold){
 const witch=id==='witch',saint=id==='saint',bearer=id==='bearer',knight=id==='confessor'
 const skin=saint?bone:knight?iron:bearer?prop('binding',0x875346):coal
 const robe=saint?bone:prop('binding',witch?0x421941:knight?0x6b1b1a:0x4e3025)
 const trim=saint?bone:gold,body=group(model),arms=[],legs=[],relics=[]
 const w=witch?.24:saint?.298:bearer?.51:.425
 const skirt=shape(body,robe,[[-.94,w*1.52,.357,-.09],[-.87,w*1.48,.33,-.083],[-.52,w*1.17,.282,-.049],[-.25,w*.93,.21],[-.1,w*.76,.196],[.09,w*.77,.18],[.35,w,.232],[.48,w,.19],[.57,.133,.123]],.111)
 if(bearer||knight)skirt.scale.y=.69
 shape(body,trim,[[-.135,w*.86,.22],[-.087,w*.836,.214],[-.057,w*.825,.21]],.035)
 if(knight||bearer){
  shape(body,skin,[[-.08,w*.71,.214],[.09,w*.88,.235],[.32,w*1.06,.317],[.48,w,.26],[.55,.21,.14]],.025)
  for(let j=0;j<4;j++){
   const y=.09*j
   shape(body,knight?iron:robe,[[y,w*(.94+.04*j),.26+j*.025],[y+.038,w*(.93+.04*j),.253+j*.025],[y+.093,w*(.89+.04*j),.245+j*.025]])
  }
 }
 const faceZ=bearer?.329:.125
 oval(body,skin,0,.55,faceZ*.55,.138,.208,.156)
 shape(body,skin,[[.464,.055,.06,faceZ+.04],[.51,.113,.135,faceZ+.043],[.642,.161,.166,faceZ],[.76,.165,.155,faceZ],[.85,.123,.095,faceZ],[.878,0,0,faceZ]])
 if(witch||saint){
  shape(body,robe,[[.38,.287,.21,-.071],[.57,.208,.196],[.798,.201,.198,.05],[.917,.147,.151,.047],[.975,0,0,.023]],.09)
  const halo=ring(body,trim,0,.695,-.143,witch?.478:.332,.019)
  halo.rotation.x=-.18
  for(let j=-5;j<=5;j++){
   const a=j*.256
   line(body,trim,[.318*sin(a),.69+.318*cos(a),-.16],[.45*sin(a),.69+.45*cos(a),-.2],.021,.002)
  }
 }else{
  shape(body,iron,[[.562,.178,.191,faceZ],[.807,.189,.197,faceZ],[.89,.124,.131,faceZ],[.943,0,0,faceZ]])
  for(let j=-3;j<=3;j++)line(body,trim,[j*.037,.49+.011*Math.abs(j),faceZ+.189],[j*.046,.671,faceZ+.195],.012)
 }
 const front=faceZ+(witch||saint?.155:.202)
 if(saint){
  shape(body,bone,[[.59,.016,.024,front],[.612,.033,.043,front+.008],[.637,.021,.033,front],[.722,.017,.016,front]])
  oval(body,bone,0,.555,front+.006,.049,.014,.017)
  line(body,coal,[-.044,.558,front+.02],[.044,.558,front+.02],.004)
  for(const s of sides){
   oval(body,bone,s*.078,.755,front-.003,.091,.031,.044).rotation.z=s*.21
   for(let j=0;j<4;j++)oval(body,bone,s*(.152+.015*j),.72-.082*j,.123,.046,.128,.093).rotation.z=s*.125
  }
 }
 if(witch){
  shape(body,robe,[[-.67,.436,.113,-.258],[-.22,.33,.118,-.215],[.46,.269,.106,-.159],[.787,.192,.124,-.041]],.165)
  for(let i=-5;i<=5;i++){
   const x=i*.026
   line(body,coal,[x,.651,.276],[x*1.36,.273+.12*Math.abs(i/5),.317],.015,.011)
  }
 }
 for(const s of sides){
  oval(body,coal,s*.072,.699,front,.079,.036,.025).rotation.z=.28*s
  oval(body,fire,s*.069,.698,front+.018,.039,.014,.017).rotation.z=.28*s
  if(saint)line(body,coal,[s*.078,.699,front],[s*.091,.536,front-.019],.013,.003)
  if(knight){
   line(body,gold,[s*.13,.821,faceZ],[s*.24,1.133,faceZ-.08],.067,.001)
   for(let j=0;j<4;j++){
    const y=.058+.09*j
    line(body,gold,[0,y,.282+.025*j],[s*.313,y+.075,.207+.011*j],.014)
    oval(body,gold,s*.222,y+.055,.255+.019*j,.023,.023,.023)
   }
   for(let j=0;j<7;j++){
    const u=j/6
    ring(body,gold,s*(.058+.296*u),.135+.355*u*u,.346-.166*u*u,.039,.009).rotation.y=j%2?1.14:.07
   }
  }
  const arm=group(model,w*s,.401,.023)
  oval(arm,skin,.042*s,-.171,0,w*.42,.288,.158).rotation.z=.28*s
  line(arm,skin,[s*.09,-.35,0],[s*.045,-.599,.245],w*.32,.078)
  oval(arm,skin,s*.051,-.621,.26,.082,.105,.098)
  for(let j=0;j<4;j++)line(arm,skin,[s*(.004+.033*j),-.654,.307],[s*(.011+.035*j),-.76,.35-j*.012],.019,.011)
  if(knight||bearer)for(let j=0;j<3;j++){
   const y=.05-.103*j
   shape(arm,iron,[[y-.085,.229,.238],[y-.063,.232,.241],[y+.036,.192,.205],[y+.091,.08,.09],[y+.102,0,0]])
   ring(arm,gold,0,y-.071,0,.235,.014).rotation.x=PI/2
  }
  compact(arm);arms.push(arm)
  if(knight&&s===1)arm.name='censer hand'
  if(knight||bearer){
   const leg=group(model,s*.207,-.22,0)
   line(leg,robe,[0,0,0],[0,-.402,.083],.173,.121)
   oval(leg,iron,0,-.424,.115,.149,.176,.139)
   line(leg,iron,[0,-.404,.066],[0,-.827,0],.122,.087)
   oval(leg,coal,0,-.812,.087,.126,.102,.23)
   compact(leg);legs.push(leg)
  }
  if(saint){
   for(let i=0;i<13;i++){
    const a=i/12
    const blade=shape(body,bone,[[0,.01,.018],[.14,.103,.062],[.49,.133,.058],[.95,.079,.042],[1.13,.002,.001]])
    blade.position.set(s*.17,.18-a*.32,-.146)
    blade.rotation.z=-s*(.38+a*1.6);blade.rotation.x=-.27
    blade.scale.y=1.18-a*.43
   }
  }
 }
 if(witch){
  for(let j=0;j<7;j++){
   const a=2*j*PI/7,b=group(model)
   bell(b,gold,fire);compact(b);relics.push({b,a})
  }
 }
 if(knight){
  ring(body,gold,0,.128,.361,.093,.022)
  oval(body,fire,0,.128,.363,.043,.066,.026)
  shape(body,robe,[[-.898,.023,.028,.342],[-.706,.149,.038,.345],[-.32,.125,.031,.335],[-.082,.106,.03,.229]],.062)
  box(body,gold,0,-.532,.381,.026,.351,.02)
  box(body,gold,0,-.447,.381,.146,.031,.02)
 }
 if(bearer){
  const coffin=group(body,0,.25,-.426)
  shape(coffin,robe,[[-.965,.251,.177],[-.891,.29,.19],[.531,.533,.211],[1.03,.33,.2],[1.048,0,0]])
  for(const s of sides){
   line(coffin,gold,[s*.265,-.947,.19],[s*.534,.531,.194],.032)
   line(coffin,gold,[s*.534,.531,.194],[s*.33,1.033,.19],.032)
   line(coffin,iron,[s*.457,.707,.176],[s*.138,-.379,.753],.046)
   line(coffin,iron,[s*.385,.291,.588],[s*.156,-.413,.734],.05)
   for(let i=0;i<10;i++)ring(coffin,iron,s*(.41-.011*i),.71-i*.11,-.215,.062,.018).rotation.y=.93*(i%2)
  }
  for(const y of [-.562,.21,.685])box(coffin,iron,0,y,0,y<0?.721:1.011,.084,.443)
  for(const z of [-.218,.218]){
   box(coffin,gold,0,.54,z,.073,.802,.046)
   box(coffin,gold,0,.72,z,.352,.078,.046)
  }
 }
 compact(body)
 return (t,step,load,strike,hit)=>{
  body.rotation.x=hit*-.29+.125*load-.065*strike
  body.position.y=.033*step*sin(t*13)
  for(const [i,arm] of arms.entries()){
   const s=i?1:-1,walk=sin(t*6.5)*s*step
   arm.rotation.z=s*(witch?.88:saint?.42:.16)
   arm.rotation.x=saint?-1.24:witch?-.54-load:knight&&i?-.84-.54*load:-.29+.31*walk-.75*strike
   if(legs[i]){
    legs[i].rotation.x=-.49*walk
    legs[i].position.y=-.22+.112*step*Math.max(0,s*cos(t*6.5))
   }
  }
  for(const {b,a} of relics){
   const turn=t*1.25+a
   // Keep the near arc below the veil as the bells spiral upwards.
   const front=Math.max(0,cos(turn))
   b.position.set(.932*sin(turn),.04+.324*cos(2*a+t*2)+.67*load-front*(.26+.6*load),.84*cos(turn))
   b.rotation.z=.32*sin(turn*3)
  }
 }
}

export function sculpt(scene,e,targets){
 const {g,id,height}=e,doglike=id==='hound',knight=id==='confessor'
 const iron=hardware(0x514957),gold=hardware(0xd3964b),bone=limestone(0xd4c8b5)
 const color=id==='witch'?0xc660ff:knight?0xff8618:0xff2912
 const coal=prop('binding',0x211a20),fire=lit(color),model=group(g)
 const pose=doglike?dog(model,iron,bone,coal,fire):vestments(model,id,iron,bone,coal,fire,gold)
 const shade=pool(scene,0,0,2.2,1.61,0,.76)
 const locks=[]
 if(id==='bearer')for(const s of sides){
  const pad=group(scene)
  ring(pad,gold,0,.102,0,.093,.027)
  box(pad,gold,0,-.035,0,.231,.218,.098)
  box(pad,fire,0,-.03,.052,.125,.125,.024).rotation.z=PI/4
  compact(pad);glow(pad,0,0,.078,color,.62,.62,.57)
  const bit=1<<locks.length
  const lock={g:pad,seal:true,bounds:[.16,.186,.147],unlock:()=>e.breakLock(bit)}
  targets.push(lock);locks.push({pad,bit,s})
 }
 const mark=group(scene),circ=ring(mark,fire,0,0,0,e.radius,.021)
 circ.rotation.x=PI/2
 const tick=ring(mark,fire,0,.007,0,e.radius,.014)
 tick.rotation.x=PI/2
 const ash=group(mark)
 let flail
 if(knight){
  flail=group(model.getObjectByName('censer hand'),.052,-.621,.289)
  for(let j=0;j<8;j++){
   const link=ring(flail,iron,0,0,(j+.5)*.132,.085,.019)
   link.rotation.y=PI/2;link.rotation.z=j%2*PI/2
  }
  const lamp=group(flail,0,0,1.18)
  oval(lamp,fire,0,0,0,.176,.206,.174)
  for(let i=0;i<6;i++){
   const hoop=ring(lamp,iron,0,0,0,.197,.021)
   hoop.rotation.y=PI*i/6;hoop.scale.y=1.2
  }
  for(const y of [-.16,0,.16])ring(lamp,gold,0,y,0,y?.153:.206,.028).rotation.x=PI/2
  compact(flail);glow(flail,0,0,1.18,color,1.56,1.56,.68)
  for(let i=0;i<16;i++)glow(ash,sin(i*2.4)*(1+i%3*.66),0,cos(i*2.4)*(1+i%3*.66),0xff7520,1.72,1.9)
 }
 const aura=glow(model,0,doglike?.141:.679,doglike?.84:.392,color,.62,.43)
 let clock=0
 return (dt,floor,step,load,strike,flinch,frozen,cloud,death)=>{
  const p=g.position,live=e.hp>0
  g.visible=live||death>0
  shade.visible=live
  mark.visible=live&&(e.casting||cloud)
  for(const {pad,s,bit} of locks){
   pad.visible=live&&!!(e.locks&bit)
   pad.position.set(s*.293,.361,.345).applyQuaternion(g.quaternion).add(p)
   pad.rotation.y=g.rotation.y
  }
  if(!g.visible)return
  if(!frozen)clock+=dt
  shade.position.set(p.x,floor+.033,p.z)
  shade.material.opacity=.75/(1+Math.max(0,p.y-height-floor))
  model.position.y=id==='witch'?.088*sin(clock*3):0
  model.rotation.z=e.bank
  model.scale.setScalar(live?1:death)
  model.rotation.x=live?0:1.52*(1-death)
  aura.material.opacity=frozen?.04:.37+.55*load
  pose(clock,step,load,strike,flinch)
  if(knight){
   flail.rotation.order='XYZ'
   flail.rotation.y=strike?-1.24+Math.sin((1-strike)*PI)*2.65:-1.24*load+(.64+sin(clock*3)*.29)*(1-load)
   flail.rotation.x=-flail.parent.rotation.x+.84*(1-load)*(strike?0:1)
  }
  if(!mark.visible)return
  mark.position.copy(e.mark);mark.position.y+=.065
  tick.scale.setScalar(1-load)
  ash.visible=cloud
  if(cloud)for(const [j,m] of ash.children.entries()){
   const f=(clock*.72+j*.17)%1
   m.position.y=f*1.23
   m.material.opacity=.34*sin(f*PI)
  }
 }
}
