// Hybrid tablets can report a mouse as the primary pointer even while playing by touch.
export const handheld = matchMedia('(pointer: coarse)').matches ||
  (Number(globalThis.navigator?.maxTouchPoints) > 0 && Math.min(innerWidth,innerHeight) <= 900)

const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))

// Distances in CSS pixels inside the phone's safe area. The buttons form a
// thumb-sized arc, independent of the camera's aspect ratio and pixel density.
export function layout(width,height){
 const portrait=height>width
 const scale=clamp(Math.min(width/355,height/324),.88,1.16)
 const bottom=portrait?clamp(height*.085,24,98):clamp((height-310)*.14,0,46)
 const right=(x,y,size)=>({x:width-x*scale,y:height-bottom-y*scale,size:size*scale})
 return {
  stick:{x:72*scale,y:height-bottom-94*scale,size:112*scale},
  fire:right(50,107,76),
  aim:right(121,133,54),
  reload:right(119,65,54),
  swap:right(51,32,54),
  trap:right(51,181,54),
  stake:right(117,197,54),
  push:right(183,100,54),
  crouch:right(183,37,54),
  gadget:{x:121*scale,y:height-bottom-189*scale,size:55*scale},
  water:{x:60*scale,y:height-bottom-189*scale,size:55*scale}
 }
}

export function bindTouch({canvas,pad,controls,move,active,look,shoot,actions}){
 const {stick,fire}=controls, knob=stick.firstElementChild
 let center,home,extended=false,walking=null,trigger=null,tracking=null
 const down=new Map()
 function place(el,p){
  el.style.left=p.x+'px'
  el.style.top=p.y+'px'
  el.style.width=el.style.height=p.size+'px'
 }
 function resize(){
  reset()
  const rect=pad.getBoundingClientRect()
  if(!rect.width||!rect.height)return
  const positions=layout(rect.width,rect.height)
  home=positions.stick
  for(const [id,point] of Object.entries(positions))if(controls[id])place(controls[id],point)
 }
 function release(id){
  const finger=down.get(id)
  if(!finger)return
  down.delete(id)
  finger.el.classList.remove('pressed')
  if(id===walking){
   walking=null;extended=false;move.x=move.z=0;move.sprint=false
   knob.style.transform='none'
   stick.classList.remove('running')
   if(home)place(stick,home)
  }
  if(finger.el===controls.aim)actions.aim(false)
  if(id===tracking)tracking=null
  if(id===trigger){trigger=null;shoot(false)}
  if(finger.el.hasPointerCapture?.(id))finger.el.releasePointerCapture(id)
 }
 function reset(){for(const id of [...down.keys()])release(id)}
 function steer(x,y){
  const dx=x-center.x,dy=y-center.y,d=Math.hypot(dx,dy)
  const radius=home.size*.32
  const speed=clamp((d-5)/(radius-5),0,1)
  move.x=dx/Math.max(1,d)*speed;move.z=dy/Math.max(1,d)*speed
  move.sprint=d>radius*1.38 && move.z<-.55
  // Re-arm below the outer threshold so small finger movements cannot
  // toggle sprint repeatedly during the same forward push.
  if(move.sprint&&!extended){extended=true;actions.sprint()}
  if(d<radius*1.1||move.z>-.35)extended=false
  knob.style.transform='translate('+move.x*radius+'px,'+move.z*radius+'px)'
 }
 function begin(e,kind,el){
  if(!active()||e.pointerType==='mouse'&&el===canvas)return
  e.preventDefault()
  const id=e.pointerId,x=e.clientX,y=e.clientY
  if(kind==='surface')kind=x<innerWidth*.44?'stick':'look'
  if(kind==='stick'&&walking!==null||kind==='look'&&tracking!==null||kind==='fire'&&trigger!==null)return
  if(!home)resize()
  if(!home)return
  down.set(id,{el,x,y})
  el.setPointerCapture(id)
  if(el!==canvas)el.classList.add('pressed')
  if(kind==='stick'){
   walking=id
   const rect=pad.getBoundingClientRect()
   // A direct hit on the resting stick works instantly. Elsewhere, start a
   // floating stick under this finger and leave the second finger free.
   const point=el===stick?home:{
    size:home.size,x:clamp(x-rect.left,home.size/2,rect.width*.43),
    y:clamp(y-rect.top,home.size/2,rect.height-home.size/2)
   }
   center={x:rect.left+point.x,y:rect.top+point.y}
   place(stick,point);steer(x,y)
  }else if(kind==='look')tracking=id
  else if(kind==='fire'){trigger=id;shoot(true)}
  else actions[kind]()
 }
 function motion(e){
  const p=down.get(e.pointerId)
  if(!p||!active())return
  const x=e.clientX,y=e.clientY
  if(e.pointerId===walking)steer(x,y)
  if(e.pointerId===tracking||e.pointerId===trigger||p.el===controls.aim)look(x-p.x,y-p.y)
  p.x=x;p.y=y
 }
 const offs=[]
 const add=(el,type,fn)=>{el.addEventListener(type,fn);offs.push(()=>el.removeEventListener(type,fn))}
 for(const [kind,el] of Object.entries({surface:canvas,...controls})){
  add(el,'pointerdown',e=>begin(e,kind,el))
  add(el,'pointermove',motion)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
   add(el,type,e=>release(e.pointerId))
  add(el,'contextmenu',e=>e.preventDefault())
  if(actions[kind])add(el,'click',e=>{if(e.detail===0&&active())actions[kind]()})
 }
 resize()
 return {resize,reset,dispose(){for(const off of offs)off();offs.length=0}}
}
