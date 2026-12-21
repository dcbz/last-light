// A briefing is rolled once. Re-equipping never changes the assignment.
export const rites={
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
 {name:'The Warden',warning:'Sidestep the storm',hp:455,color:0x80deff}
]
export function rollContract(last,random=Math.random){
 const choices=Object.keys(rites).filter(id=>id!=='forge'),sets=[]
 for(let i=0;i<choices.length;i++)for(let j=i+1;j<choices.length;j++)for(let k=j+1;k<choices.length;k++){
  const set=[choices[i],choices[j],choices[k]]
  if(!set.includes('tower')&&!set.includes('vault'))continue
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
  rule:'Complete three rites. Hunt the lord in the upper crypt and escape south.'},
 {name:'Iron Choir',bounty:'sun',goal:1,rank:'Veteran',arena:'Bell foundry',room:4,boss:[51,-17.4],exit:[36.3,11.6],exitName:'Bell tower',
  hp:1.17,bossHp:1.32,hit:1.18,tempo:1.15,pay:1.5,drops:3,points:2,odds:[0,0,0,65,29,6],
  rule:'Each rite draws a pack. Cross the ossuary to the foundry. Escape up the tower.'},
 {name:'Last Mass',bounty:'stake',goal:5,rank:'Nightmare',arena:'Nave',room:0,boss:[0,-9.7],exit:[9.2,-32],exitName:'Lower crypt',
  hp:1.32,bossHp:1.7,hit:1.35,tempo:1.28,pay:2,drops:4,points:3,odds:[0,0,0,0,80,20],
  rule:'Finish all seven guards and three rites. Fight the lord and reinforcements in the nave. Escape into the lower crypt.'}
]

// Retain the original briefing across difficulty and equipment changes.
export function atLevel(contract,level){
 const base=contract.base||contract.required,required=base.slice()
 if(level===1)required[required.findIndex(id=>id!=='tower'&&id!=='vault')]='forge'
 return {...contract,base,required,level}
}
export function bountyText(hunt,stats){
 const action=hunt.bounty==='sun'?'Sunlight kill':'Hand stakes'
 return action+' '+(stats?Math.min(stats[hunt.bounty]||0,hunt.goal)+'/':'× ')+hunt.goal
}
