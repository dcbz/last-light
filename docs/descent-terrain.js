// Room-local heights in metres. A terrace is described by its lowest
// tread and the edges that recede on the way up. A fixed edge must
// either meet a wall or have a continuous parapet beside it.
const rise=.18, going=.315, all=[1,1,1,1]
export function grade(r,x,z){
 let top=0
 for(const p of r.banks){
  const {west,east,north,south,edges,h}=p
  if(x<=west||x>=east||z<=north||z>=south)continue
  const inset=Math.min(edges[0]?x-west:16,edges[1]?east-x:16,
   edges[2]?z-north:16,edges[3]?south-z:16)
  top=Math.max(top,Math.min(h,inset*rise/going))
 }
 return top
}
export function landscape(r,cover,seed){
 const {i,x,z,type}=r
 r.banks=[];r.spans=[]
 function bank(west,east,north,south,n,edges=all){
  r.banks.push({west,east,north,south,n,edges,h:n*rise})
 }
 // Opposing corner stairs leave the cardinal doorways at datum.
 function corner(a,b,n){
  bank(...(a<0?[-7.86,-2.14]:[2.14,7.86]),...(b<0?[-7.86,-2.14]:[2.14,7.86]),n,
   [+(a>0),+(a<0),+(b>0),+(b<0)])
 }
 function span(style,u,v,length,width,low,height,across=false){
  r.spans.push({style,u,v,length,width,low,height,across})
 }
 function gallery(side,centre,half,n){
  const u=side*centre
  r.gallery=u
  bank(u-half,u+half,-4.73,4.73,n,[0,0,1,1])
  for(const s of [-1,1])cover.push({kind:'rail',i,x:x+u+s*half,z,w:.105,d:4.73,h:n*rise+.72})
 }
 // Keep the covered walk between the door landings. The four springers
 // constrain the sightline, with space to pass on either side.
 function arcade(across){
  const length=across?8.45:9.48,width=across?2.44:3.42
  span('crypt',0,0,length,width,2.82,1.16,across)
  for(const a of [-1,1])for(const b of [-1,1]){
   const u=a*(length/2-.35),v=b*width/2
   cover.push({kind:'springer',i,x:x+(across?v:u),z:z+(across?u:v),w:.315,d:.315,h:2.82})
  }
 }
 const s=(seed>>>2)&1?1:-1
 if(r.notes){
  // The echo gallery has a low open stage and two elevated side choirs.
  bank(-2.56,2.56,-5.18,-2.24,4)
  corner(-1,1,6);corner(1,1,6)
  span('timber',0,-2.8,12,1.36,4.05,.42)
  return
 }
 if(r.suns){
  // Four diagonal approaches share one sightline across the machinery.
  for(const a of [-1,1])for(const b of [-1,1])corner(a,b,4)
  return
 }
 switch(type){
  case 0: // Arrival through the gatehouse, up to the four plinths.
   bank(-4.69,4.69,-4.23,4.38,4)
   span('stone',0,5,10,1.85,3.22,1.02)
   span('stone',0,-5,10,1.66,3.81,.83)
   break
  case 1: // Open centre for boss tells. High refuges on the diagonals.
   for(const a of [-1,1])corner(a,a,9)
   break
  case 2:
   bank(-5.24,5.24,-3.21,3.21,5)
   span('stone',0,1,10,2.1,3.65,.65)
   break
  case 3:
   corner(-1,1,10);corner(1,-1,7)
   span('pipe',-4,0,15.4,1.45,3.96,.83,true)
   break
  case 4: // Carry the casket between two raised burial courts.
   corner(-1,-1,8);corner(1,1,8)
   arcade(false)
   break
  case 5:
   gallery(s,3.11,.99,9)
   span('timber',0,0,15.4,2.1,4.37,.44)
   break
  case 6:
   bank(-5.26,3.55,-5.26,-1.6,4)
   span('market',-1.54,-4.42,6.8,2.64,3.72,.33)
   break
  case 7:
   bank(-5.24,-.45,-3.63,3.63,6)
   bank(.45,5.24,-3.63,3.63,6)
   break
  case 8:
   corner(-1,-1,10);corner(1,1,10)
   break
  case 9:
   bank(-2.32,2.32,-5.24,5.24,5)
   span('timber',0,0,15.4,1.94,3.72,.54)
   break
  case 10:
   gallery(-s,3.18,.95,10)
   span('library',0,0,15.4,2.45,4.66,.38)
   break
  case 11:{
   // Cut a low winding approach between the two rifle ridges.
   const blind=cover.find(c=>c.i===i&&c.kind==='blind')
   const side=Math.sign((blind.x-x)*(blind.z-z))
   corner(1,side,10);corner(-1,-side,8)
   span('windfall',0,-3.78,8.44,.72,3.51,.79)
   break
  }
  case 12:
   corner(-1,-1,7);corner(1,1,7)
   arcade(true)
   break
  case 13:
   bank(-4.92,4.92,-5.2,5.2,9)
   for(const a of [-1,1])span('henge',0,a*3,8.42,1.15,3.81,.76)
   break
  case 14:
   corner(-1,-1,9);corner(1,1,6)
   span('pipe',0,-3.71,15.4,1.66,4.19,.93)
   break
  case 15:
   span('pipe',0,3,8.06,1.62,2.64,.72)
   break
 }
}
// The tread caps and overhead beams stop projectiles, sight and thrown
// flasks. They are excluded from the 2D movement mask (as are vaults).
export function terrainSolids(rooms){
 const list=[]
 for(const r of rooms){
  const {i,x,y,z}=r
  for(const {west,east,north,south,edges,n} of r.banks){
   for(let j=0;j<n;j++){
    const inset=(j+.5)*going
    const a=west+inset*edges[0],b=east-inset*edges[1],c=north+inset*edges[2],d=south-inset*edges[3]
    list.push({kind:'tread',i,x:x+(a+b)/2,z:z+(c+d)/2,w:(b-a)/2,d:(d-c)/2,
     low:y+j*rise,h:y+(j+1)*rise,base:true,top:j===n-1})
   }
  }
  for(const {u,v,length,width,low,height,across} of r.spans){
   list.push({kind:'lintel',i,x:x+u,z:z+v,w:(across?width:length)/2,d:(across?length:width)/2,
    low:y+low,h:y+low+height,base:true})
  }
 }
 return list
}
