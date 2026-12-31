// A choice persists as the index on its original altar. Reconstruct all
// modifiers from these indices on both seats, never mutate worn gear.
export const relics=[
 ['Thorn round','+18% vampire shot damage','lead'],
 ['Glass eye','+40% headshot damage','eye'],
 ['Hound tooth','+35% damage within 5 m','close'],
 ['Pilgrim lens','+40% damage beyond 8 m','far'],
 ['Kingbreaker','+35% damage to the lord','crown'],
 ['Mercy knife','+50% damage below half enemy health','finish'],
 ['Silver nail','+40% damage to stunned or pinned foes','nail'],
 ['Frost rosary','+55% damage against soaked foes','ice'],
 ['Bleeding heart','+45% damage while under 50 HP','blood'],
 ['Bell hammer','+65% shot stagger on guards','force'],
 ['Salt phial','+28 holy water damage','salt'],
 ['Wide chalice','+1 m holy water radius','splash'],
 ['Drowned lace','+3 s soak from holy water','soak'],
 ['Black mail','Take 12% less damage','armor'],
 ['Quick stitch','Reload 20% faster','reload'],
 ['Sleight','Swap weapons 45% faster','swap'],
 ['Saint’s grip','25% tighter shot spread','aim'],
 ['Bone spoon','Heal 2 HP per thrall slain','feast'],
 ['Red tithe','Heal 14 HP per vampire slain','heal'],
 ['Halo shard','Gain a 15 HP ward per vampire slain','ward'],
 ['Last candle','+4 s to stake fallen vampires','down'],
 ['Censer','Each seal restores 18 extra HP','seal'],
 ['Brass purse','+1 coin now & per vampire · +3% damage per coin','purse'],
 ['Ash oath','+9% damage per broken seal','oath'],
 ['Quicksilver','+28% damage on a full magazine’s first shot','first'],
 ['Funeral pyre','Vampire kills burn nearby thralls in a 4 m burst','pyre'],
 ['Rain of salt','New guards arrive soaked for 6 s','rain'],
 ['Bell tongue','Every fifth thrall kill stuns the local horde','toll'],
 ['Gravedigger','+15% stake trap threshold and +2 s UV mine stun','digger'],
 ['Sentinel','Gain a 15 HP ward on entering a new fight','sentinel']
]
export function powers(rooms,picks){
 const b={}
 for(const r of rooms)if(r.choices&&picks[r.i]>=0){
  const key=relics[r.choices[picks[r.i]]][2]
  b[key]=(b[key]||0)+1
 }
 return b
}
export function shot(b,e,range,zone,full,health,state){
 return 1+(.18*b.lead||0)+(zone==='head'?.4*b.eye||0:0)+(range<=5?.35*b.close||0:range>8?.4*b.far||0:0)
  +(e.id===7?.35*b.crown||0:0)+(e.hp<e.maxHp/2?.5*b.finish||0:0)
  +(e.stun||e.pin?.4*b.nail||0:0)+(e.wet?.55*b.ice||0:0)
  +(health<50?.45*b.blood||0:0)+(.03*state.coins*b.purse||0)+(.09*state.count*b.oath||0)+(full?.28*b.first||0:0)
}
