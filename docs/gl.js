// WebGL context hygiene. iOS/WebKit (the owner's iPhone, in Brave) caps live
// contexts per page brutally low — historically one or two — and when the cap
// is hit it fails new contexts outright ("Unable to load OpenGL") rather than
// evicting the oldest. St. Vesper loaded, and selecting the Abbessberg ground
// failed, which is exactly a second-context signature. So: one canvas and one
// live renderer for the page lifetime. Every construction is wrapped in
// track() so this registry can be audited (the phone harness proves at most
// one live context across 20 ground swaps), and retireGL() disposes the old
// renderer and forceContextLoss()es its context before a retry builds a
// replacement on the same canvas.
const live=new Set()
export const liveContexts=()=>live.size
export function track(renderer){live.add(renderer);return renderer}
export function retireGL(display){
 const r=display.renderer
 if(!r)return false
 live.delete(r)
 // Keep the canvas: a replacement renderer binds to it, never a second one.
 if(r.domElement)display.canvas=r.domElement
 try{r.dispose()}catch(e){console.warn('GL dispose failed',e)}
 try{r.forceContextLoss()}catch(e){console.warn('GL forceContextLoss failed',e)}
 display.renderer=display.lens=null
 return true
}
// Free the GPU memory of a world being thrown away on the shared context.
// Geometries and per-instance materials go; the module-level primitives
// (scene.js cube/sphere/plane, sprites, and the skins in coven.js and
// models.js) are flagged shared and survive, as do cached textures, which
// every later build reuses.
export function disposeWorld(...roots){
 const gone=new Set()
 for(const root of roots){
  if(!root)continue
  root.traverse(o=>{
   if(o.isSprite){if(o.material)o.material.dispose();return}
   if(o.isInstancedMesh)o.dispose()
   const geo=o.geometry
   if(geo&&!gone.has(geo)&&!geo.userData.shared){gone.add(geo);geo.dispose()}
   for(const m of[].concat(o.material||[]))if(m&&!gone.has(m)&&!m.userData.shared){gone.add(m);m.dispose()}
   if(o.isLight&&o.shadow?.map&&!gone.has(o.shadow.map)){gone.add(o.shadow.map);o.shadow.map.dispose()}
  })
  root.clear()
 }
}
