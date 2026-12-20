// A briefing is rolled once. Re-equipping never changes the assignment.
export const rites={
 bell:{label:'Ring the bell',map:'Bell',x:0,z:-4.95,room:0},
 font:{label:'Cleanse the font',map:'Font',x:16.7,z:-2.4,room:1},
 supplied:{label:'Recover the cache',map:'Cache',x:31.8,z:-9.82,room:3},
 heart:{label:'Shoot the altar heart',map:'Heart',x:0,z:-12.55,room:0},
 tower:{label:'Shoot the tower seals',map:'Seals',x:35,z:11.5,room:1},
 vault:{label:'Defend the tomb',map:'Tomb',x:11,z:-32,room:3}
}
export const lords=[
 {name:'The Cantor',warning:'Leave the red circle',hp:380,color:0xff3217},
 {name:'The Widow',warning:'Kill the brood',hp:310,color:0xcf65ff},
 {name:'The Warden',warning:'Step out of the beam',hp:455,color:0x80deff}
]
export function rollContract(last,random=Math.random){
 const choices=Object.keys(rites),sets=[]
 for(let i=0;i<choices.length;i++)for(let j=i+1;j<choices.length;j++)for(let k=j+1;k<choices.length;k++){
  const set=[choices[i],choices[j],choices[k]]
  if(!set.includes('tower')&&!set.includes('vault'))continue
  if(last&&set.every(id=>last.required.includes(id)))continue
  sets.push(set)
 }
 const bosses=lords.map((_,i)=>i).filter(i=>i!==last?.lord)
 return {required:sets[Math.floor(random()*sets.length)],lord:bosses[Math.floor(random()*bosses.length)]}
}
