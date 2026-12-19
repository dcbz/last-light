export const guns=[
 {name:'Rifle',cap:30,stock:150,reload:1.65,delay:.092,desc:'Automatic fire. Short bursts keep the red dot steady.'},
 {name:'Crossbow',cap:1,stock:23,reload:1.06,delay:.61,desc:'Quiet silver bolts pin a target and suppress bat flight.'},
 {name:'Shotgun',cap:6,stock:36,reload:2.25,delay:.79,desc:'Ten silver pellets per shell. Devastating within five metres.'}
]
export const snares=[
 {name:'UV mine',desc:'Drops a group for five seconds. Move in and stake them.'},
 {name:'Stake trap',desc:'Kills one vampire at half strength or less. Healthy targets pass safely.'}
]
export function kit(load){
 if(typeof load==='number')return {primary:load,secondary:load===0?1:0,trap:0}
 return load
}
export function damageFor(id,zone,distance){
 if(id===2)return (zone==='head'?8.4:zone==='limb'?4.1:6.7)*Math.max(.24,Math.min(1,1-(distance-5)/13))
 if(id===1)return zone==='head'?67:zone==='limb'?31:46
 return zone==='head'?24:zone==='limb'?8:12
}
