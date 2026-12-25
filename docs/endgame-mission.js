import {choirBoss} from './endgame-boss.js'
// The capstone mission (branch endgame). Same dependency surface ritual and
// vaultRites receive from game.js; it owns nothing but the machine's events
// and the extraction rule: no rite list — the hall is the puzzle, the ward
// gates the damage, and the transept doors open only when the Ninth Choir
// falls. HUD phase roman numerals and the Warded readout come free through
// state.phase and the boss entity's existing ward field.
export function capstone({scene,hero,enemies,sound,say,burst,damage,horde}){
 const state={required:[],phase:1,escape:false,level:0,count:0,warning:'Grieve breaks the ward',chant:false}
 let m=null,boss=null,dead=false,pierMeshes=[]
 const hide=(n)=>{
  // Visual collapse of a pier pair (physics removal is increment 2 work —
  // the collider set is cloned at world build, so the mission cannot see it).
  for(const o of pierMeshes)if(o.userData.pier===n)o.visible=false
  for(const o of pierMeshes)if(o.userData.pier===9-n)o.visible=false
 }
 return {
  state,
  targets:[],
  reset(contract){
   dead=false;state.escape=false;state.phase=1;state.count=0
   boss=enemies[7]
   m=choirBoss({seats:contract?.seats||1,frac:()=>boss.hp/boss.maxHp})
   boss.g.position.set(0,1.25,-18)
   pierMeshes=[]
   scene.traverse(o=>{if(o.userData&&o.userData.pier)pierMeshes.push(o)})
  },
  tick(dt){
   if(!m||!boss)return
   for(const x of m.update(dt)){
    if(x.e==='summon')for(let i=0;i<x.n;i++){
     const a=(i+Math.random())/x.n*6.28
     horde.spawn(Math.sin(a)*13,4+Math.cos(a)*7)
    }
    else if(x.e==='telegraph')sound('growl',boss)
    else if(x.e==='lunge'){
     const p=boss.g.position
     if(Math.hypot(hero.x-p.x,hero.z-p.z)<5.5){damage(boss,26);burst(p,8,10,2.4);sound('pain')}
     else sound('whoosh')
    }
    else if(x.e==='collapse'){hide(x.pier*2+1);hide(x.pier*2+2);sound('thud');burst(hero,3,9,1.5)}
    else if(x.e==='grieve'){say('The choir grieves — crossfire and stakes',1.8);sound('bell')}
    else if(x.e==='screen')say('The choir screen falls — the aisles are sealed',2.4)
   }
   boss.ward=!dead&&!!m.state.ward
   if(boss.hp<=0)this.escaped()
   state.phase=m.state.phase
  },
  escaped(){
   if(dead)return
   dead=true;state.escape=true;boss.ward=false
   say('The Ninth Choir falls — reach the transept doors',3);sound('bless')
  },
  atExit:()=>state.escape,
  goal:()=>['Silence the choir',[0,-18]],
  ring(){return false},
  nearCord(){return false},nearFont(){return false},nearTomb(){return false},
  splash(){},shatter(){},
  fight:{breakPhase(){return false},soak(e){return false},clear(){}},
 }
}
