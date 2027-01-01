// Route and difficulty are public. Draw the sealed orders only at deployment.
import {seals,throne,spawns as descentSpawns,exit as dawn} from './descent.js'
export const rites={
 cinder:{label:'Clear the Cinder Kiln',building:'descent'},
 salt:{label:'Clear the Salt Sepulchre',building:'descent'},
 veil:{label:'Clear the Veil of Bells',building:'descent'},
 relic:{label:'Return the lost relic',map:'Relic',x:49,z:.625,room:5},
 quarry:{label:'Slay the marked guard',map:'Mark',room:-1},
 dawn:{label:'Shoot two sun sigils',map:'Sun',room:0},
 tithe:{label:'Awaken the blood chalice',map:'Chalice',x:20.53,z:-9.78,room:1},
 forge:{label:'Shoot the foundry seal',map:'Forge',x:50,z:-17.4,room:4},
 bell:{label:'Ring the bell',map:'Bell',x:0,z:-4.95,room:0},
 font:{label:'Cleanse the font',map:'Font',x:16.7,z:-2.4,room:1},
 supplied:{label:'Recover the cache',map:'Cache',x:31.8,z:-9.82,room:3},
 heart:{label:'Shoot the altar heart',map:'Heart',x:0,z:-12.55,room:0},
 tower:{label:'Shoot the tower seals',map:'Seals',x:35,z:11.5,room:1},
 vault:{label:'Defend the tomb',map:'Tomb',x:11,z:-32,room:3},
 lantern:{label:'Take the gravekeeper’s lantern',map:'Lantern',x:2,z:3,room:0,building:'graveyard'},
 thorn:{label:'Shoot the east grave seal',map:'Thorn',x:26,z:2,room:2,building:'graveyard'},
 marrow:{label:'Shoot the ossuary seal',map:'Marrow',x:1,z:-26,room:3,building:'graveyard'},
 vigil:{label:'Hold the crypt circle',map:'Vigil',x:17,z:-29,room:4,building:'graveyard'},
 wheel:{label:'Turn the sluice wheel',map:'Sluice',x:23,z:-6,room:2,building:'abbessberg'},
 casket:{label:'Return the drowned canoness',map:'Casket',x:11.5,z:-22,room:1,building:'abbessberg'},
 shaft:{label:'Break the bell-cote sigils',map:'Sigils',x:42,z:-16,room:5,building:'abbessberg'}
}
export const lords=[
 {name:'The Cantor',warning:'Dodge the thorns',hp:380,color:0xff3217},
 {name:'The Widow',warning:'Flee the brood',hp:310,color:0xcf65ff},
 {name:'The Warden',warning:'Sidestep the storm',hp:455,color:0x80deff},
 {name:'The Leech',warning:'Break line of sight',hp:340,color:0x8aff64},
 {name:'The Headsman',warning:'Duck under the blades',hp:415,color:0xffa22d},
 {name:'The Abbess',warning:'Leave the flood ring',hp:395,color:0x7fd8c9,building:'abbessberg'},
 // The capstone lord: never drawn by rollContract (the building filters it
 // out of every normal keep list); the choir contract pins it by index.
 {name:'The Den Mother',warning:'Dodge the blood strike',hp:2000,color:0xd8c27a,building:'choir'}
]
export function rollContract(last,random=Math.random,building='vesper',extra=0){
 // The capstone draw: no rite pack, just the hall and its choir.
 if(building==='descent')return {required:[...seals],lord:Math.floor(random()*6)}
 if(building==='choir')return {required:[],lord:lords.length-1}
 if(building==='graveyard'){
  const seal=last?.required.includes('thorn')?'marrow':last?.required.includes('marrow')?'thorn':random()<.5?'thorn':'marrow'
  return {journey:true,required:['lantern',...(extra?['thorn','marrow']:[seal]),'vigil'],lord:1}
 }
 // Shared rites (the marked guard, a supply cache) fit any ground; the rest
 // belong to the building that declared them.
 const choices=Object.keys(rites).filter(k=>rites[k].building?rites[k].building===building:building==='vesper'||['quarry','supplied'].includes(k))
 const anchor=building==='abbessberg'?['wheel','casket','shaft']:['tower','vault','forge','relic']
 const sets=[]
 for(let i=0;i<choices.length;i++)for(let j=i+1;j<choices.length;j++)for(let k=j+1;k<choices.length;k++){
  const set=[choices[i],choices[j],choices[k]]
  if(!set.some(id=>anchor.includes(id)))continue
  if(last&&set.every(id=>last.required.includes(id)))continue
  sets.push(set)
 }
 // The Abbess keeps her own ground: the sealed build never shows Vesper's lords.
 const keep=lords.map((_,i)=>i).filter(i=>building==='abbessberg'?lords[i].building==='abbessberg':!lords[i].building)
 const bosses=keep.filter(i=>i!==last?.lord)
 // Rite packs scale +1 per extra hunter (owner ruling): one more rite
 // the ground supports, deterministic, no extra draws. extra=0 solo.
 const base=sets[Math.floor(random()*sets.length)],pack=[...base]
 for(let i=0;extra>0&&i<choices.length;i++)
  if(!pack.includes(choices[i])&&(rites[choices[i]].building?rites[choices[i]].building===building:true)){pack.push(choices[i]);extra--}
 return {journey:true,required:pack,lord:(bosses.length?bosses:keep)[Math.floor(random()*(bosses.length||keep.length))]}
}

// The capstone hall: one room at three difficulties. Its geometry fields and
 // its bonus rule are its own, so no brief line, plan marker or settlement
 // sentence can borrow Vesper's crypt for the choir's doors — and the lord
 // falling IS the bounty, because the hall holds no rite to complete.
 const choirStage={name:'The Ninth Choir',rule:'Silence the choir. Escape by the narthex doors.',
  arena:'Great nave',room:0,boss:[0,-12],exit:[0,18],exitName:'Narthex doors',
  bounty:'bossSlain',goal:1}

const burialHunt=(name,rule,exit,exitName,goal)=>({
 name,rule,exit,exitName,room:5,arena:'Vampire nest',boss:[32,-27],bounty:'stake',goal
})

// Each hunt has its own route, encounter rules and extraction rewards.
// Buildings override the geometry-bound fields; payouts stay shared.
export const hunts=[
 {name:'Vespers',bounty:'stake',goal:3,rank:'Standard',arena:'Upper crypt',room:2,boss:[12.3,-21.8],exit:[0,14.42],exitName:'South doors',
  hp:1,bossHp:1,hit:1,tempo:1,pay:1,drops:2,points:1,odds:[0,0,54,34,10,2],
  rule:'Complete the orders and align the orrery. Escape south.',
  buildings:{graveyard:burialHunt('Night watch','Guide the lost mourner and break the crypt ward. Return to the lychgate.',[16,12.8],'Lychgate',3),abbessberg:{name:'Compline',rule:'Complete the orders and silence the drowned choir. Escape south.',arena:'Salt cellar',room:4,boss:[29,-22],exit:[-2.2,-1.3],exitName:'South grate'},choir:choirStage}},
 {name:'Iron Choir',bounty:'sun',goal:1,rank:'Veteran',arena:'Bell foundry',room:4,boss:[51,-17.4],exit:[36.3,11.6],exitName:'Bell tower',
  hp:1.17,bossHp:1.32,hit:1.18,tempo:1.15,pay:1.5,drops:3,points:2,odds:[0,0,0,65,29,6],
  rule:'Each rite draws a pack. Escape up the tower.',
  buildings:{graveyard:burialHunt('Blood moon','Each rite draws a pack. Escape through the east gate.',[36,12.8],'East gate',4),abbessberg:{name:'Salt Matins',rule:'Each rite draws a pack. Escape up the bell-cote stair.',arena:'Cistern',room:5,boss:[42,-19],exit:[42.4,-9],exitName:'Bell-cote stair'},choir:choirStage}},
 {name:'Last Mass',bounty:'stake',goal:5,rank:'Nightmare',arena:'Nave',room:0,boss:[0,-9.7],exit:[9.2,-32],exitName:'Lower crypt',
  hp:1.65,bossHp:2.05,hit:1.35,tempo:1.28,pay:2,drops:4,points:3,odds:[0,0,0,0,80,20],
  rule:'Eliminate all seven guards. Expect reinforcements. Escape into the lower crypt.',
  buildings:{graveyard:burialHunt('Last vigil','Kill all seven wardens. Escape along the yew walk.',[-4,12.8],'Yew walk',5),abbessberg:{name:'Drowned Prime',rule:'Eliminate all seven wardens. Expect reinforcements. Escape up the flood stair.',arena:'Great vault',room:1,boss:[11,-13],exit:[3.4,-28],exitName:'Flood stair'},choir:choirStage}}
]
export function huntStage(building,level){
 const h=hunts[hunts[level]?level:0]
 if(building==='descent')return {...h,name:'The Sunken Abbey',room:throne,arena:'Crown of Ash',boss:descentSpawns[7],
  exit:dawn,exitName:'Dawn arch',bounty:'stake',goal:3,bossHp:h.bossHp*1.45,
  rule:'Clear the three keeper rooms to reach the lord. Choose one relic per altar for both hunters. Relics expire after the run. Your gear is safe.'}
 const over=building&&building!=='vesper'&&(h.buildings||{})[building]
 return over?{...h,...over}:h
}

// Every deployment has one shared random seed. Reopening the briefing or
// replaying the same seed cannot reroll the curse on just one client.
const curses=[
 {name:'Black tide',hint:'Larger summoned packs',brood:1.55},
 {name:'Blood fever',hint:'Thralls run 20% faster',speed:1.2},
 {name:'Blood wake',hint:'Dead vampires explode. Leave the ring',wake:true}
]
export function curseFor({level,seed,building}){
 if(level!==2)return
 // The Choir has no ordinary vampires for Blood wake to trigger on.
 return curses[(seed>>>0)%(building==='choir'?2:3)]
}
export function bountyText(hunt,stats){
 // Each bounty verb names itself; a boolean stat counts as one when it fires.
 const action={sun:'Sunlight kill',stake:'Hand stakes',bossSlain:'The lord falls'}[hunt.bounty]||'Hand stakes'
 return action+' '+(stats?Math.min(stats[hunt.bounty]||0,hunt.goal)+'/':'× ')+hunt.goal
}
