// Room-local metres. The same terraces build the rendered causeway,
// settle actors on the riverbed and decide who touches the holy water.
export const pads=[
 [0,0,1.04,8],[0,0,8,1.04],[0,0,2.56,2.1]
]
// Dry thresholds span the full four-metre doorway.
for(const side of [-6.95,6.95])pads.push([side,0,1.05,2],[0,side,2,1.05])
for(const x of [-5.6,5.6])for(const z of [-2.92,2.92])pads.push([x,z,2.4,1.2])
export function depth(x,z){
 let gap=Infinity
 for(const [cx,cz,w,d] of pads)gap=Math.min(gap,Math.max(Math.abs(x-cx)-w,Math.abs(z-cz)-d))
 return gap<=0?0:gap<=.24?.14:.28
}
