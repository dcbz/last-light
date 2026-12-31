import {voiceLine} from './keeper-voice.js'
import {guns} from './gear.js'
import {huntStage} from './contracts.js'

const offices={
 plan:{name:'Mara Vale',role:'Cartographer',service:'Plan assault',
  hello:p=>'I’ve marked '+p.grounds+' in red. Keep your finger on the way out while we talk.',
  ask:'Where should I look for trouble?',
  advice:p=>({
   vesper:'Look for the violet lantern between the shelves of the Scriptorium. I found three circles worn into the floor beneath it.',
   abbessberg:'The Pump House has a violet lantern hanging over the water. The things below can hear every step you take.',
   graveyard:'Look for violet light in the crypt below Blackthorn. Leave enough room to run between the tombs.',
   descent:'Those red diamonds over the doors mark a keeper. If you find violet light leaking through a wall, put a round through the rune. Salma swears there’s a shrine behind it.',
   choir:'Follow the red threads to the crystals. You need to get close to break them. Keep an eye on the Mother while you move.'
  })[p.contract.building],
  topic:'Why is there a street under the gate?',
  story:'That’s a drain. My sister Nell found it on an old survey. Wide enough for a child, she said. Then she spent a week measuring every child in the parish.',
  next:'Did she take them through it?',
  clue:'During the siege. She led them under the dead and right up to our door. I drew this street in afterwards. It deserves a name.'},
 storage:{name:'Bran Holt',role:'Gunsmith',service:'Inspect weapons',
  hello:p=>(p.primary===4?'An SMG':'A '+guns[p.primary].name.toLowerCase())+'. I can tell by the wear on your glove. Let’s see what you’ve done to it.',
  ask:'Any advice for my primary?',
  advice:p=>['Short bursts. Let the barrel settle between them. Aim down the sights when you need the rounds to land together.',
   'Wait until there’s a wall behind your target. A bolt can pin a vampire to stone, but it won’t pin one to thin air.',
   'Ten pellets. Make them count up close. Keep a second weapon ready for the long walk between doorways.',
   'Six rounds. Take a breath and put the first one through the skull. Saves you five very loud arguments.',
   'Eight metres. Beyond that you’re paying good silver for very little bite. Let them come to you.'][p.primary],
  topic:'What happened to that hammer?',
  story:'See the little dents? Nell borrowed it the night the dead took the street. I found it under the gate, still tied to her wrist with bootlace.',
  next:'She fought them with it?',
  clue:'She struck the drain cover from below. Twice, then twice, then twice. It took me all night to hear it over the guns.'},
 shop:{name:'Dr. Salma Reed',role:'Apothecary',service:'Browse supplies',
  hello:p=>p.cash?'You have $'+p.cash+'. Keep some for tomorrow. I plan on seeing you again.':'Empty pockets? Then listen carefully. There are supplies out in the field.',
  ask:'What if I run out on a hunt?',
  advice:()=>'Look for turquoise cartridges on your field map. The cases hold ammunition, holy water and tools. Come back later and you can draw from them again.',
  topic:'Who are those small bottles for?',
  story:'Six children came up through a drain after the siege, each with a cough like a rusty hinge. I still make up their medicine every winter.',
  next:'Who brought them here?',
  clue:'Nell passed them up one at a time. When I reached down for her, she pressed the smallest child’s shoe into my hand and pulled the cover shut.'},
 training:{name:'Sister Iona',role:'Preceptor',service:'Train talents',
  hello:p=>p.points?'You have '+p.points+' training point'+(p.points===1?'':'s')+' to spend. Tell me what hurt most last time.':'Come in. We can study the forms while you rest. Bring back a training point and we’ll put them into practice.',
  ask:'How do I survive a rush?',
  advice:()=>'Push when they surround you. The blow reaches behind you too. If the next wave catches you reloading, study Quick hands. Fortitude helps you heal when you stake a vampire.',
  topic:'Why do you tap the lectern in pairs?',
  story:'When the bells cracked, the children needed a signal they could feel through the floor. I taught them in this room. Put your hand here.',
  next:'What do three pairs mean?',
  clue:'Six knocks mean “all the children are in.” The one who stays outside listens for a single bell. It means “we have them.”'},
 gate:{name:'Osric Bell',role:'Gatekeeper',service:'Review departure',
  hello:p=>p.guest?'Your partner holds the orders. You can check your pack here while they get ready.':'I can get you into '+p.grounds+'. Getting back is the part I want to discuss.',
  ask:'Where do I get out?',
  advice:p=>'Remember the exit marked “'+huntStage(p.contract.building,p.contract.level).exitName+'”. Once the lord falls, make for it. Any seals you’re carrying are worth twenty dollars each if you get out.',
  topic:'Why is the bell wrapped in cloth?',
  story:'I hear six knocks below this threshold every night. I’ve kept the bell quiet since the siege. What if I answer and the wrong thing hears?',
  next:'Who else heard them?',
  clue:'Ask the others about the siege. The map, the hammer, the little bottles and the lesson. Bring me the whole account and I’ll untie the bell.'}
}
const witnesses=['plan','storage','shop','training']
const memories=new Map()
function journal(key){
 if(!memories.has(key)){
  let saved
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  memories.set(key,new Set(Array.isArray(saved)?saved:[]))
 }
 const heard=memories.get(key)
 return {has:id=>heard.has(id),record(id){
  heard.add(id)
  try{localStorage.setItem(key,JSON.stringify([...heard]))}catch{}
 }}
}

// Conversation progress belongs to this hunter, independently of a hunt
// contract or the host's network snapshot. Any witness can be heard first.
export const keeperJournal=kitKey=>journal(kitKey+':sixKnocks')
// Follow up with the witnesses, even if the field chapter came first.
const testimony={
 plan:['vesper','Where did Nell run?','Past the clock shops north of the Scriptorium. Start on the west drain and follow the brass covers. I’ve marked a faster route. Five seconds can save a life.','I ran the drain covers.','Six pairs of boots on iron. Nell used to say that clock was fast. I think she set it ahead to get them home before dark.'],
 storage:['abbessberg','Why is your hammer by the lift?','East of the Sunken Choir. Nell wedged it under the brake at Mercy Lock. Leave it there. It buys time on each pressure plate.','The brake still holds.','She filed one side flat. I kept telling her that was no way to treat a good hammer. I was wrong.'],
 shop:['abbessberg','How did you lift six children?','Two to a cage. Take the east arch in the Sunken Choir. Stand on the green plates and shove the dead off. I’ll prime the pump for you.','I raised the cage at Mercy Lock.','One of them works the morning shift here. He still leaves room beside him when he steps into a lift.'],
 training:['graveyard','Teach me the bell signal.','Cross the bridge west of Widow’s Walk to Knell Court. Strike left twice, right twice, then the middle twice. Keep the rhythm and the dead will miss their cue.','I rang the six knocks.','Good. The bells are far enough apart that a child inside the drain could tell which way to crawl.'],
 gate:['graveyard','What lies beyond the yews?','The old bell court. Shoot the lit bells in pairs. I wrapped the clappers after the siege, but the bronze remembers.','The bells answered.','That last note carried all the way here. For the first time in years I let the gate stand open until morning.']
}
export function exchange(id,plan){
 const office=offices[id],book=keeperJournal(plan.kitKey)
 const [ground,ask,lead,report,reply]=testimony[id]
 const returned=()=>book.has('field-'+ground)
 const missing=()=>witnesses.filter(key=>!book.has(key))
 const ready=()=>id==='gate'&&!missing().length
 const ended=()=>book.has('bell')
 const page=(line,choices=[],bell=false)=>({line,choices,bell})
 function menu(line){
  const choices=[[office.ask,'advice'],[office.topic,'story']]
  if(ready())choices.push(ended()?['How is the gate tonight?','after']:['I know who’s knocking.','answer'])
  if(returned()||book.has(id))choices.push([returned()?report:ask,'field'])
  if(id==='gate'&&ended()&&['vesper','abbessberg','graveyard'].every(k=>book.has('field-'+k)))
   choices.push(['Who lights the lamps on Nell’s Walk?','lamps'])
  return page(line,choices)
 }
 function speak(branch){
  switch(branch){
   case 'field':return menu(returned()?reply:lead)
   case 'lamps':return menu('The six of them. They take turns. I used to think the last lamp was mine to light, until I found a little brass hammer hanging from its hook.')
   case 'advice':return menu(office.advice(plan))
   case 'story':return page(office.story,[[office.next,'clue'],['Something else…','home']])
   case 'clue':{
    book.record(id)
    const left=missing()
    const hint=left.length?'Speak to '+offices[left[0]].name+' next.':'Take the story to Osric at the gate.'
    if(id==='gate'&&ready())return speak(ended()?'after':'answer')
    return {...menu(office.clue),note:ended()?'':'Six knocks  ·  '+(4-left.length)+'/4   ·   '+hint}
   }
   case 'answer':return page('Nell got all six inside? And she’s still waiting for me to tell her they’re safe? Here. Take the rope. My hands won’t do it.',[['Ring once for Nell.','bell'],['I need a moment.','home']])
   case 'bell':
    if(!ready()||ended())return speak('home')
    book.record('bell')
    return page('Listen. The knocking’s stopped. All these years I thought it was something trying to get in.',[['Stay with him a while.','after']],true)
   case 'after':return menu('Quiet. Mara’s given the street a name. Nell’s Walk. I take it every morning when I go to light the lamps.')
   default:return menu(id==='gate'&&ended()?'No knocks tonight. Just the rain.':office.hello(plan))
  }
 }
 return {office,speak}
}
export const keeperName=id=>offices[id].name

export function conversation(service,leave,reply){
 const get=id=>document.getElementById(id),panel=get('conversation'),options=get('questions')
 const action=get('keeperService')
 function open(id,plan){
  const {office,speak}=exchange(id,plan)
  get('keeperName').textContent=office.name
  get('keeperRole').textContent=office.role
  action.textContent=office.service
  action.onclick=service
  function show(branch){
   const {line,choices,bell,note}=speak(branch)
   get('speech').textContent=line
   get('sixKnocks').textContent=note||''
   options.replaceChildren(...choices.map(([text,next])=>{
    const button=document.createElement('button')
    button.textContent=text
    button.onclick=()=>{show(next);options.firstElementChild.focus({preventScroll:true})}
    return button
   }))
   get('exchange').scrollTop=0
   reply(bell,Math.min(6,line.length/19),voiceLine(id,branch,plan,keeperJournal(plan.kitKey).has('bell')))
  }
  show('home')
  panel.showModal()
  action.focus({preventScroll:true})
 }
 panel.oncancel=e=>{e.preventDefault();leave()}
 get('leaveKeeper').onclick=leave
 return {open,close(){if(panel.open)panel.close()}}
}
