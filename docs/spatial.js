import {Vector3} from './three.js'

// Measure against the camera's world-space axes (matrix columns). The
// camera may be looking over a shoulder, rolled, or in a finisher.
export function bearing(camera,p,out={}){
 const m=camera.matrixWorld.elements
 const x=p.x-m[12],y=p.y-m[13],z=p.z-m[14]
 const d=Math.hypot(x,y,z)
 out.distance=d
 out.pan=Math.max(-1,Math.min(1,(x*m[0]+y*m[1]+z*m[2])/Math.max(.36,d)))
 out.behind=Math.max(0,(x*m[8]+y*m[9]+z*m[10])/Math.max(.36,d))
 return out
}

// A planted foot stays at its impact point. Voices and wings travel with
// their owner. In bat form the hidden skeleton jumps to the destination
// halfway through the arc, so use the same trajectory as the visible bats.
export function acoustics(camera,hunters){
 const active=new Set(),ear=new Vector3()
 let listener=camera
 function locate(type,e){
  const p=new Vector3(),step=/^(pace|stride)[LR]$/.test(type)
  const fixed=e.isVector3||step||type==='land'||type==='thud'||type==='thrallHit'
  const loc={kind:e.kind,line:e.line}
  let wallTime=0
  function place(){
   if(e.isVector3)p.copy(e)
   else if(e.fledgling)p.copy(e.g.position)
   else if(step&&e.legs)e.legs.find(l=>l.s===(type.endsWith('L')?-1:1)).foot.getWorldPosition(p)
   else if(e.state==='swarm'&&e.source)hunters.swarmCenter(e,p)
   else if(type==='land'||type==='thud')p.copy(e.g.position)
   else if(e.thrall)p.copy(e.head)
   else if(type==='wings')e.torso.getWorldPosition(p)
   else e.head.getWorldPosition(p)
  }
  function sample(dt){
   bearing(listener,p,loc)
   wallTime-=dt
   if(wallTime<=0){
    ear.setFromMatrixPosition(listener.matrixWorld)
    loc.blocked=loc.distance>1.6&&!hunters.visible(ear,p)
    wallTime=.115
   }
  }
  place();listener.updateWorldMatrix(true,false);sample(0)
  loc.track=(update,life)=>{
   const spawn=e.spawnId
   const entry={update,life,age:0,tick(dt){
    if(!fixed&&(!e.thrall||e.live&&e.spawnId===spawn))place()
    sample(dt);update(loc)
   }}
   active.add(entry)
   return ()=>active.delete(entry)
  }
  return loc
 }
 function frame(view,dt){
  listener=view;view.updateWorldMatrix(true,false)
  for(const entry of active){
   entry.life-=dt;entry.age+=dt
   if(entry.life<=0){active.delete(entry);continue}
   if(entry.age<1/40)continue
   try{entry.tick(entry.age)}catch{active.delete(entry)}
   entry.age=0
  }
 }
 function reset(){
  for(const entry of active)try{entry.update(null)}catch{}
  active.clear();listener=camera
 }
 return {locate,frame,reset}
}

// Keep warning calls audible through cover while preserving distance and
// front/back cues. No HRTF nodes or audio source restarts on a camera turn.
export function levelAt({blocked,behind=0},warning=false){
 return (blocked?(warning?.76:.46):1)*(1-.19*behind)
}

// A single gain/pan pair serves all layers of a cue. Snap its attack to
// the correct side, then interpolate between listener updates.
export function emitter(ac,master,loc,gainAt,width,seconds){
 const volume=ac.createGain(),stereo=ac.createStereoPanner?.()
 if(stereo)volume.connect(stereo).connect(master)
 else volume.connect(master)
 volume.gain.value=gainAt(loc)
 if(stereo)stereo.pan.value=width*loc.pan
 function move(next){
  const now=ac.currentTime
  volume.gain.setTargetAtTime(next?gainAt(next):0,now,.022)
  if(stereo&&next)stereo.pan.setTargetAtTime(width*next.pan,now,.016)
 }
 const release=volume.gain.setTargetAtTime&&loc.track?.(move,seconds)
 return {volume,release}
}
