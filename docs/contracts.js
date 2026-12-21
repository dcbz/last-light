// Route and difficulty are public. Draw the sealed orders only at deployment.
export const rites={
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
 vault:{label:'Defend the tomb',map:'Tomb',x:11,z:-32,room:3}
}
export const lords=[
 {name:'The Cantor',warning:'Dodge the thorns',hp:380,color:0xff3217},
 {name:'The Widow',warning:'Flee the brood',hp:310,color:0xcf65ff},
 {name:'The Warden',warning:'Sidestep the storm',hp:455,color:0x80deff},
 {name:'The Leech',warning:'Break line of sight',hp:340,color:0x8aff64},
 {name:'The Headsman',warning:'Duck under the blades',hp:415,color:0xffa22d}
]
export function rollContract(last,random=Math.random){
 const choices=Object.keys(rites),sets=[]
 for(let i=0;i<choices.length;i++)for(let j=i+1;j<choices.length;j++)for(let k=j+1;k<choices.length;k++){
  const set=[choices[i],choices[j],choices[k]]
  if(!set.some(id=>['tower','vault','forge','relic'].includes(id)))continue
  if(last&&set.every(id=>last.required.includes(id)))continue
  sets.push(set)
 }
 const bosses=lords.map((_,i)=>i).filter(i=>i!==last?.lord)
 return {required:sets[Math.floor(random()*sets.length)],lord:bosses[Math.floor(random()*bosses.length)]}
}

// Each hunt has its own route, encounter rules and extraction rewards.
export const hunts=[
 {name:'Vespers',bounty:'stake',goal:3,rank:'Standard',arena:'Upper crypt',room:2,boss:[12.3,-21.8],exit:[0,14.42],exitName:'South doors',
  hp:1,bossHp:1,hit:1,tempo:1,pay:1,drops:2,points:1,odds:[0,0,54,34,10,2],
  rule:'Three sealed orders. Escape through the south doors.'},
 {name:'Iron Choir',bounty:'sun',goal:1,rank:'Veteran',arena:'Bell foundry',room:4,boss:[51,-17.4],exit:[36.3,11.6],exitName:'Bell tower',
  hp:1.17,bossHp:1.32,hit:1.18,tempo:1.15,pay:1.5,drops:3,points:2,odds:[0,0,0,65,29,6],
  rule:'Each rite draws a pack. Escape up the tower.'},
 {name:'Last Mass',bounty:'stake',goal:5,rank:'Nightmare',arena:'Nave',room:0,boss:[0,-9.7],exit:[9.2,-32],exitName:'Lower crypt',
  hp:1.32,bossHp:1.7,hit:1.35,tempo:1.28,pay:2,drops:4,points:3,odds:[0,0,0,0,80,20],
  rule:'Eliminate all seven guards. Expect reinforcements. Escape into the lower crypt.'}
]

export function bountyText(hunt,stats){
 const action=hunt.bounty==='sun'?'Sunlight kill':'Hand stakes'
 return action+' '+(stats?Math.min(stats[hunt.bounty]||0,hunt.goal)+'/':'× ')+hunt.goal
}
