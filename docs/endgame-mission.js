import {choirBoss,hpRatio} from './endgame-boss.js'
import {cover,seals} from './endgame-arena.js'
import {huntStage} from './contracts.js'
import {V,box,group,std} from './scene.js'
// The capstone mission (branch endgame). Same dependency surface ritual and
// vaultRites receive from game.js — plus the world-build hook game.js calls
// reshape — and it owns nothing but the machine's events and the extraction
// rule: no rite list, the hall is the weapon. The phases rewrite the room for
// real: a fallen pier leaves the collider lists, the nav grid and every
// hunter's sight lines, and phase III's choir screen shuts the chancel doors
// and both aisle mouths so the last phase is fought in the nave spine with
// the swarm sealed in. The ward gates damage, and the transept doors open
// only when the Ninth Choir falls.
const piers=cover.filter(c=>c.kind==='pier')
// Rows run from the middle of the nave outward: the machine's index 0 is the
// pair at z = -6, index 1 the pair at z = 6, and so on around the ring.
const rows=[...new Set(piers.map(c=>c.z))].sort((a,b)=>Math.abs(a)-Math.abs(b))
export function capstone({scene,hero,enemies,sound,say,burst,damage,horde,ally,open,reshape,wound}){
 // Every field game.js's HUD and the settlement read is declared here, with the
 // unit the reader expects: chant and castProgress are the telegraph's seconds
 // and its fraction, progress is the share of the lord's life already spent,
 // awakened is honest (the choir is awake from the first frame), and required
 // stays empty so the rite advisories never speak in this hall.
 const state={building:'choir',required:[],phase:1,escape:false,level:0,count:0,guards:0,hold:0,
  font:false,bell:false,chant:0,castProgress:0,progress:0,awakened:false,
  warning:'Incoming lunge  ·  Back away',exitName:'Narthex doors'}
 let m=null,boss=null,dead=false
 const taken=[],put=[] // colliders the hall is without, and the ones it gained
 const gate=new V()
 const rub=group(scene),rubble=std(0x6c737c,.78,.92)
 let pierMeshes=[],sealMeshes=[]
 // The hall is the weapon, and it is also the hazard: what stands under a
 // falling pier is buried under it. Thralls die outright; the roster takes a
 // crush heavy enough to floor an elder, and the lord would drop into its
 // downed state the same way — the dais keeps it clear of the ring in play.
 const under=(e,c)=>{const p=e.g.position
  return Math.abs(p.x-c.x)<c.w+1.35&&Math.abs(p.z-c.z)<c.d+1.35}
 const crush=(c)=>{
  let n=0
  for(const e of horde.crowd)if(e.live&&under(e,c)){horde.drop(e,'crush',e.chest);n++}
  for(const e of enemies)if(e.hp>0&&e.state!=='down'&&under(e,c)){wound(e,120,.6);n++}
  return n
 }
 const down=n=>{for(const o of pierMeshes)if(o.userData.pier===n)o.visible=false}
 return {
  state,
  targets:[],
  reset(contract){
   dead=false
   Object.assign(state,{level:contract.level??0,lord:contract.lord,escape:false,phase:1,
    count:0,chant:0,castProgress:0,progress:0,awakened:true})
   // The plan marker, the escape tip and the settlement read the hall's
   // own exit name, not the level row's Vesper default.
   const hunt=huntStage(state.building,state.level)
   state.exitName=hunt.exitName
   gate.set(hunt.exit[0],1.3,hunt.exit[1])
   boss=enemies[7]
   // game.js re-issues the lord's roster hp on every start, so scaling it
   // here is the whole two-head rule: one number, one source.
   boss.maxHp=Math.round(boss.maxHp*hpRatio(contract?.seats||1))
   boss.hp=boss.maxHp;boss.ward=true
   m=choirBoss({seats:contract?.seats||1,frac:()=>boss.hp/boss.maxHp})
   boss.g.position.set(hunt.boss[0],1.25,hunt.boss[1])
   // A re-deployed hall stands up again: put back what came down, take out
   // what was dropped, and let the hook re-flood the crowd's grid.
   pierMeshes=[];sealMeshes=[]
   scene.traverse(o=>{
    if(!o.userData)return
    if(o.userData.pier!==undefined)pierMeshes.push(o)
    if(o.userData.seal!==undefined){sealMeshes.push(o);o.visible=false}
   })
   if(taken.length||put.length)reshape(c=>put.includes(c),taken.splice(0))
   put.length=0
   for(const o of pierMeshes)o.visible=true
   rub.clear()
  },
  tick(dt){
   if(!m||!boss||dead)return
   for(const x of m.update(dt)){
    if(x.e==='summon'){
     // The hall answers every hunter standing in it: one ring around the
     // lone hunter solo, a ring around each seat in co-op, so a pair is
     // flanked instead of one player mobbed while the other watches.
     const posts=[[hero.x,hero.z]]
     const a0=ally&&ally()
     if(a0&&a0.hp>0&&Math.hypot(a0.x-hero.x,a0.z-hero.z)>10)posts.push([a0.x,a0.z])
     for(let i=0;i<x.n;i++){
      const [px,pz]=posts[i%posts.length]
      const at=(i+Math.random())/x.n*6.28+i*2.4
      // Near an edge or a closed door, rotate around the same hunter
      // until there is room to stand. Never spawn inside a solid.
      for(let j=0;j<24;j++){
       const angle=at+j*2.4,sx=px+Math.sin(angle)*7,sz=pz+Math.cos(angle)*5
       if(!open(sx,sz,.32)||horde.crowd.some(e=>e.live&&Math.hypot(e.g.position.x-sx,e.g.position.z-sz)<.67))continue
       horde.spawn(sx,sz);break
      }
     }
    }
    else if(x.e==='telegraph')sound('growl',boss)
    else if(x.e==='lunge'){
     const p=boss.g.position
     if(Math.hypot(hero.x-p.x,hero.z-p.z)<5.5){damage(boss,26);burst(p,8,10,2.4);sound('pain')}
     else sound('whoosh')
    }
    else if(x.e==='collapse'){
     let buried=0
     const z=rows[x.pier%rows.length]
     const gone=reshape(c=>c.kind==='pier'&&c.z===z)
     for(const c of gone){
      taken.push(c);down(c.pier)
      // What a pier was becomes what it fell on: shoulder-high stone that
      // stops a body and lets a sight line, and a lantern shaft, pass over.
      const r={kind:'rubble',x:c.x+(c.x<0?.6:-.6),z:c.z,w:.85,d:.85,h:1.05}
      put.push(r)
      box(rub,rubble,r.x,.5,r.z,r.w*2,r.h,r.d*2).rotation.y=(c.pier*7%6)/6
      buried+=crush(c)
     }
     if(gone.length)reshape(null,put.slice(-gone.length))
     sound('thud');burst(hero,3,9,1.5)
     if(buried)say('A pillar falls  ·  '+buried+' buried under it',2)
    }
    else if(x.e==='screen'){
     // The screen drops for real. Clones, so the data module never carries
     // bounds from a previous hall.
     const added=seals.map(s=>({...s}))
     put.push(...added);reshape(null,added)
     for(const o of sealMeshes)o.visible=true
     say('The choir screen falls — the aisles are sealed',2.4);sound('thud')
    }
    else if(x.e==='grieve'){say('The choir grieves — crossfire and stakes',1.8);sound('bell')}
   }
   boss.ward=!dead&&!!m.state.ward
   // HUD numbers, in the units the panel reads them.
   state.chant=Math.max(0,m.state.telegraph)
   state.castProgress=state.chant?1-state.chant/1.1:0
   state.progress=Math.max(0,Math.min(1,1-boss.hp/boss.maxHp))
   if(boss.hp<=0)this.escaped()
   state.phase=m.state.phase
  },
  escaped(){
   if(dead)return
   dead=true;state.escape=true;boss.ward=false
   state.chant=state.castProgress=0;state.progress=1
   say('The Ninth Choir falls — reach the narthex doors',3);sound('bless')
  },
  atExit:()=>state.escape&&Math.hypot(hero.x-gate.x,hero.z-gate.z)<(state.level?1.9:2.45),
  goal:()=>state.escape?['Reach the '+state.exitName,gate]:['Silence the choir',boss.g.position],
  ring(){return false},
  nearCord(){return false},nearFont(){return false},nearTomb(){return false},
  splash(){},shatter(){},
  fight:{breakPhase(){return false},soak(e){return false},clear(){}},
 }
}
