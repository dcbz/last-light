export const guns=[
 {name:'Rifle',cap:30,stock:150,reload:1.65,delay:.092,desc:'Heavy hip recoil. Aim down sights for tight bursts at range.'},
 {name:'Crossbow',cap:1,stock:23,reload:1.06,delay:.61,desc:'Quiet bolts pin only against a nearby wall or ceiling.'},
 {name:'Shotgun',cap:6,stock:36,reload:2.25,delay:.79,desc:'Ten silver pellets per shell. Devastating within five metres.'},
 {name:'Revolver',cap:6,stock:54,reload:1.85,delay:.39,spread:.63,recoil:1.65,desc:'Six heavy rounds. Accurate from the hip with a strong headshot bonus.'},
 {name:'SMG',cap:36,stock:216,reload:1.38,delay:.059,spread:1.26,recoil:.7,desc:'Fast automatic fire. Damage falls off beyond eight metres.'}
]
// Armour, tools and traps keep their original save slots (3–9).
export const weaponIds=[0,1,2,10,11]
export const gunIndex=id=>weaponIds.indexOf(id)
export const isGun=id=>weaponIds.includes(id)
export const snares=[
 {name:'UV mine',desc:'Drops a group for five seconds. Move in and stake them.'},
 {name:'Stake trap',desc:'Kills one vampire at half strength or less. Healthy targets pass safely.'}
]
export function kit(load){
 if(typeof load==='number')load={primary:load,secondary:load===0?1:0,trap:0}
 const {primary,secondary,trap,tool,modified}=load
 return {primary,secondary,trap,tool:tools[tool]?tool:0,modified:modified===2?2:modified===true}
}
export function damageFor(id,zone,distance,modified=false){
 if(id===3){
  const hit=zone==='head'?76:zone==='limb'?20:35
  return hit*(modified===2?.8:modified?1.2:1)
 }
 if(id===4){
  const hit=zone==='head'?15:zone==='limb'?5:9
  return hit*(modified===true?.85:1)*Math.max(.39,Math.min(1,1-(distance-8)/19))
 }
 if(modified===2)return damageFor(id,zone,distance)*(id===1?1.32:1)
 if(modified){
  if(id===2)return zone==='head'?92:zone==='limb'?32:54
  return damageFor(id,zone,distance)*(id===0?.8:.75)
 }
 if(id===2)return (zone==='head'?8.4:zone==='limb'?4.1:6.7)*Math.max(.24,Math.min(1,1-(distance-5)/13))
 if(id===1)return zone==='head'?67:zone==='limb'?31:46
 return zone==='head'?24:zone==='limb'?8:12
}

// Only the primary can be modified. The backup always retains its normal
// behaviour, so swapping a weapon to the other slot changes its role.
export const mods=[
 {name:'Suppressor',quiet:7,label:'Suppressed rifle',desc:'Cuts hearing range from 17 m to 7 m. Deals 20% less damage.'},
 {name:'Repeater',label:'Repeating bow',desc:'Three quick shots per load. Light bolts deal 25% less damage and cannot pin.',cap:3,stock:21,reload:1.65,delay:.29},
 {name:'Silver slug',label:'Slug shotgun',desc:'One accurate slug instead of ten pellets. Harder to hit a swarm, stronger at range.'},
 {name:'Magnum',label:'Magnum',desc:'20% more damage. The heavier rounds take longer to fire and reload.',delay:.55,reload:2.14,recoil:2.3},
 {name:'Silencer',label:'Silent SMG',desc:'Guards hear shots within 6 m. Deals 15% less damage.',quiet:6}
]
export const alternate=[
 {name:'Drum',label:'Drum rifle',desc:'60 rounds per load. Slower reload and 20% more recoil.',cap:60,stock:120,reload:2.45,recoil:1.2},
 {name:'Steel limbs',label:'Siege bow',desc:'Heavy bolts deal 32% more damage and still pin. Slower to span.',reload:1.55,delay:.8},
 {name:'Choke',label:'Choked shotgun',desc:'Tighter pellet spread for mid-range shots. Holds four shells.',cap:4,stock:38,pattern:.48},
 {name:'Fanning',label:'Fan revolver',desc:'Fire twice as fast. Wider spread and 20% less damage.',delay:.195,spread:1.55,recoil:1.25},
 {name:'Brace',label:'Braced SMG',desc:'Lower recoil and tighter groups at a slower rate of fire.',recoil:.4,spread:.68,delay:.077}
]
export const modFor=(id,mode)=>mode===2?alternate[id]:mode?mods[id]:guns[id]
export const tools=[
 {name:'Blood lure',short:'Lure',count:2,time:8,desc:'Aim at the floor or a trap. Draw nearby guards and thralls for 8s. Close attackers and the boss resist.'},
 {name:'Echo lens',short:'Scan',count:3,time:10,desc:'Track vampires through walls within 18 m for 10s. Check the field map for targets behind you.'},
 {name:'UV lantern',short:'Lamp',count:1,time:7,desc:'Hold a 3.5 m circle for 7s. Stuns exposed vampires, scatters bats and kills thralls. The boss resists.'},
 {name:'Adrenaline',short:'Stim',count:2,time:5,desc:'Restore 35 health and move 25% faster for 5s. Slip through crowds on the way out.'}
]
export const plans=[
 {name:'Ambush',entry:0,primary:1,secondary:2,modified:false,trap:0,tool:0,sites:[3,14],hint:'Lure guards onto a mine or into the west aisle. Break the shutters as they cross.'},
 {name:'Ghost',entry:3,primary:0,secondary:1,modified:true,trap:1,tool:1,sites:[21,11],hint:'Scan the dark passages. Bypass patrols, then weaken pursuers before they reach the stakes.'},
 {name:'Bulwark',entry:2,primary:2,secondary:0,modified:false,trap:0,tool:2,sites:[15,12],hint:'Hold your ground with the lantern. Save the last mine for the escape route.'},
 {name:'Breakout',entry:1,primary:2,secondary:1,modified:true,trap:1,tool:3,sites:[9,12],hint:'Use slugs on the boss. Keep a stim for the sprint through the horde.'}
]
export function armory(load){
 const gunsForRun=guns.slice()
 const i=load.primary
 if(load.modified){
  const mod=modFor(i,load.modified)
  gunsForRun[i]={...guns[i],...mod,name:mod.label}
 }
 return gunsForRun
}
