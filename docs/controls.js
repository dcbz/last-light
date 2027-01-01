// One live profile is shared by the menus, the HUD and the running game.
const columns=[
 [
  ['Movement',[
   ['forward','Forward','KeyW'],['back','Backward','KeyS'],['left','Strafe left','KeyA'],['right','Strafe right','KeyD'],
   ['sprint','Sprint','ShiftLeft'],['crouch','Crouch / slide','KeyC']
  ]],
  ['View & system',[
   ['lookUp','Look up','ArrowUp'],['lookDown','Look down','ArrowDown'],['lookLeft','Look left','ArrowLeft'],['lookRight','Look right','ArrowRight'],
   ['fullscreen','Fullscreen','KeyM'],['pause','Pause / resume','KeyP']
  ]]
 ],[
  ['Combat',[
   ['fire','Fire','Mouse0'],['aim','Aim down sights','Mouse2'],['reload','Reload','KeyR'],
   ['push','Shove / struggle','Space'],['stake','Stake / interact','KeyE'],['water','Holy water','KeyG']
  ]],
  ['Equipment',[
   ['primary','Primary weapon','Digit1'],['secondary','Secondary weapon','Digit2'],['sword','Cane sword','Digit3'],['swap','Switch weapon','KeyX'],
   ['gadget','Field gadget','KeyQ'],['trap','Place trap','KeyF']
  ]]
 ]
]
const rows=columns.flatMap(col=>col.flatMap(([,items])=>items))
const names=Object.fromEntries(rows.map(([id,label])=>[id,label]))
const initial=Object.fromEntries(rows.map(([id,,code])=>[id,code]))
const labels={Mouse0:'Left mouse',Mouse1:'Middle mouse',Mouse2:'Right mouse',Mouse3:'Mouse 4',Mouse4:'Mouse 5',
 ShiftLeft:'Shift',ControlLeft:'Ctrl',AltLeft:'Alt',ArrowUp:'Up arrow',ArrowDown:'Down arrow',ArrowLeft:'Left arrow',ArrowRight:'Right arrow',
 Minus:'-',Equal:'=',Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Backquote:'`',
 PageUp:'Page up',PageDown:'Page down',CapsLock:'Caps lock'}
export function inputCode(code){
 // Either side of a modifier works, as with the original sprint control.
 return code?.replace(/^(Shift|Control|Alt)Right$/,'$1Left')
}
const series=(prefix,count,start=0)=>Array.from({length:count},(_,i)=>prefix+(start+i))
const inputs=new Set([
 ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',letter=>'Key'+letter),...series('Digit',10),
 'Space','Enter','Tab','Backspace','Delete','Insert','Home','End',...Object.keys(labels),
 ...series('Numpad',10),...series('F',12,1)
])
const valid=code=>inputs.has(code)
export const keyName=code=>labels[code]||code.replace(/^(Key|Digit)/,'').replace('Numpad','Num ')
export function profile(touch,saved){
 const keys={...initial},custom=saved?.keys
 if(custom){
  // Profiles saved before the sword may already use 3 for another action.
  const taken=Object.values(custom)
  const sword=custom.sword??(taken.includes(initial.sword)?[...inputs].find(code=>!taken.includes(code)):initial.sword)
  const codes=Object.keys(keys).map(id=>id==='sword'?sword:custom[id])
  if(codes.every(valid)&&new Set(codes).size===codes.length){
   Object.keys(keys).forEach((id,i)=>keys[id]=codes[i])
  }
 }
 return {keys,toggleAim:typeof saved?.toggleAim==='boolean'?saved.toggleAim:touch,toggleSprint:saved?.toggleSprint===true}
}
export function assign(keys,id,code){
 if(!Object.hasOwn(initial,id)||!valid(code))return false
 const other=Object.keys(keys).find(k=>k!==id&&keys[k]===code)
 if(other)keys[other]=keys[id]
 keys[id]=code
 return other||true
}
export function setupControls(touch){
 const $=id=>document.getElementById(id),store='lastLightControls'
 let saved
 try{saved=JSON.parse(localStorage.getItem(store))}catch{}
 const controls=profile(touch,saved),{keys}=controls,buttons={}
 const capture=$('captureKey'),status=$('controlsStatus'),picker=$('inputList')
 if(touch){
  picker.hidden=false
  for(const code of inputs)picker.add(new Option(keyName(code),code))
  picker.onchange=()=>bind(picker.value)
 }
 let selected
 for(const col of columns){
  const section=document.createElement('div')
  for(const [title,actions] of col){
   const heading=document.createElement('h3')
   heading.textContent=title;section.append(heading)
   for(const [id,name] of actions){
    const button=document.createElement('button')
    button.type='button';button.dataset.bind=id
    button.append(name,document.createElement('kbd'))
    button.onclick=()=>{
     selected=id
     $('captureName').textContent=name
     picker.value=''
     $('captureHint').textContent=touch?'Choose a binding below or press a physical key.':'Press a key or mouse button'
     capture.showModal()
    }
    section.append(button);buttons[id]=button
   }
  }
  $('bindings').append(section)
 }
 function refresh(){
  const {toggleAim:toggle,toggleSprint}=controls
  for(const id of Object.keys(keys))buttons[id].lastElementChild.textContent=keyName(keys[id])
  $('aimHold').setAttribute('aria-pressed',String(!toggle))
  $('aimToggle').setAttribute('aria-pressed',String(toggle))
  $('aimHelp').textContent=toggle?'Press once to aim and again to lower your weapon.':'Keep the aim control pressed to stay zoomed in.'
  $('touchAimHelp').textContent=toggle?'Tap Aim':'Hold Aim'
  $('sprintHold').setAttribute('aria-pressed',String(!toggleSprint))
  $('sprintToggle').setAttribute('aria-pressed',String(toggleSprint))
  $('sprintHelp').textContent=touch
   ?toggleSprint?'Push the stick fully forward once to sprint. Ease back and push again to walk.':'Keep the stick fully forward to sprint.'
   :toggleSprint?'Press once to sprint and again to walk.':'Keep the sprint control pressed while moving.'
  $('touchSprintHelp').textContent=toggleSprint?'Push fully forward to switch on or off':'Hold fully forward'
  $('wide').title='Fullscreen ('+keyName(keys.fullscreen)+')'
  const manual=$('manualKeys')
  manual.replaceChildren()
  for(const [id,name] of rows){
   const label=document.createElement('span'),key=document.createElement('b')
   const mode=id==='aim'?toggle:id==='sprint'?toggleSprint:null
   label.textContent=name+(mode===null?'':mode?' (toggle)':' (hold)')
   key.textContent=keyName(keys[id])+(id==='pause'?' / Esc':id==='swap'?' / Wheel':'')
   manual.append(label,key)
  }
 }
 function save(message='Controls saved'){
  refresh()
  try{localStorage.setItem(store,JSON.stringify(controls));status.textContent=message}
  catch{status.textContent='Storage unavailable. Changes apply this session.'}
 }
 $('aimHold').onclick=()=>{controls.toggleAim=false;save()}
 $('aimToggle').onclick=()=>{controls.toggleAim=true;save()}
 $('sprintHold').onclick=()=>{controls.toggleSprint=false;save()}
 $('sprintToggle').onclick=()=>{controls.toggleSprint=true;save()}
 $('resetControls').onclick=()=>{
  Object.assign(keys,initial);controls.toggleAim=touch;controls.toggleSprint=false;save('Defaults restored')
 }
 function bind(code){
  const swapped=assign(keys,selected,code)
  if(!swapped){$('captureHint').textContent='Choose another key. Esc cancels.';return}
  capture.close()
  save(swapped===true?names[selected]+' bound to '+keyName(code):'Swapped '+names[selected]+' and '+names[swapped])
 }
 $('cancelKey').onclick=()=>capture.close()
 window.addEventListener('keydown',e=>{
  if(!capture.open||e.target===picker)return
  e.stopImmediatePropagation()
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='Escape'){capture.close();return}
  bind(inputCode(e.code))
 },true)
 capture.oncontextmenu=e=>e.preventDefault()
 capture.onmousedown=e=>{
  if(e.target.closest('button,select')||e.sourceCapabilities?.firesTouchEvents)return
  e.preventDefault()
  if(e.button!==0)bind('Mouse'+e.button)
 }
 capture.onclick=e=>{
  if(!e.target.closest('button,select')&&e.button===0&&e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents)bind('Mouse0')
 }
 refresh()
 return controls
}
