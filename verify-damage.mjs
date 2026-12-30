// Exercise the real hit rig, collapse solver, instance pages and remote
// effects without loading a browser or substituting a second damage model.
import assert from 'node:assert/strict'
import * as T from './docs/three.js'
globalThis.matchMedia=()=>({matches:false})
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
T.TextureLoader.prototype.load=()=>new T.Texture()
const {thralls}=await import('./docs/thralls.js')
const hero=new T.Vector3(0,1.65,10),dir=new T.Vector3(0,0,-1)
const nil=()=>{},events=[],sounds=[],scene=new T.Scene()
const h=thralls({scene,hero,groundCover:[],walkable:new Uint8Array(1),idx:()=>0,open:()=>true,
 flood:nil,sound:type=>sounds.push(type),burst:nil,onKill:nil,blood:{hit:nil},visible:()=>true,
 feedback:(e,code)=>events.push([e.id,e.spawnId,code]),breaches:[],water:{pools:[]},traps:[],dirs:[],damage:nil,moveBy:nil})
function advance(frames){
 for(let j=0;j<frames;j++)h.tick(1/60,{building:'choir'})
}
function stand(){
 const e=h.spawn(0,6.5)
 e.age=2;e.stun=1;e.angle=0
 advance(1)
 assert(!e.cut&&!e.charred)
 return e
}
for(const [side,zone,end] of [[0,'hand',7],[1,'hand',8],[0,'foot',11],[1,'foot',12]]){
 const e=stand(),at=e.chest.clone()
 assert(!h.shoot(e,'body',e.chest,dir))
 advance(4)
 assert(e.live&&e.hp===1&&e.chest.distanceTo(at)>.09,'no chest recoil')
 assert(h.shoot(e,'limb',e.limbs[side][zone],dir))
 assert.equal(e.cut,end)
 advance(19)
 assert(e.rag.loose.distanceTo(e.rag.joints[end-2])>.32,'unbroken joint')
 advance(72)
 assert(e.rag.loose.y>0&&e.rag.loose.y<.35)
}
{
 const e=stand()
 assert(h.shoot(e,'head',e.head,dir))
 assert.equal(e.cut,4)
 advance(19)
 assert(e.rag.joints[4].distanceTo(e.rag.joints[2])>.54,'head still constrained')
 advance(70)
}
for(const source of ['holy','sun']){
 const e=stand(),at=e.head.clone()
 h.drop(e,source,e.chest,dir)
 advance(11)
 assert(e.charred&&!e.cut&&e.head.y>at.y+.09&&e.head.z<at.z-.26,'missing burn recoil')
 advance(76)
 assert.equal(events.at(-1)[2],source==='sun'?-2:-1)
}
assert(['scald','sear','flesh','rend'].every(type=>sounds.includes(type)))
assert(scene.children.some(m=>m.name==='Fallen thralls'&&m.instanceColor?.array.some(c=>c>=2)))
h.reset()
for(const late of [false,true]){
 const id=late?1:0,gen=id+12
 h.mirror([[id,0,6,gen,2]])
 const e=h.crowd[id]
 e.age=1
 h.reaction(id,gen-1,-2,Math.PI)
 assert(!e.charred)
 if(late)h.mirror([])
 h.reaction(id,gen,4,Math.PI)
 if(!late)h.mirror([])
 assert(!e.live&&e.cut===4&&e.fall>0)
}
console.log('Directional recoil, separated limbs and head, burn launches, cold char, slot reuse and replica ordering passed')
