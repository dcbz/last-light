// Strike beats in the hunter's local frame. Each row sets time, wrist
// position, chest turn, forward drive, body lean, and wrist yaw. X and
// the rotations around Y are mirrored for the other arm.
export const contact=.61
const rake=[
 [0,    .32,.91,.26,   0,0,0,0],
 [.19,  .57,1.35,.24, .28,-.04,-.03,.31],
 [.39,  .68,1.78,.12, .64,-.08,-.13,.61],
 [.48,  .65,1.84,.54, .33,.02,-.05,.28],
 [.55,  .44,1.75,.98,-.28,.16,.16,-.04],
 [contact,.04,1.59,1.26,-.65,.24,.27,-.34],
 [.71, -.42,1.32,.89,-.88,.19,.36,-.86],
 [.86, -.46,1.08,.52,-.72,.12,.28,-1.07],
 [1,   -.23,.99,.41, -.42,.07,.18,-.81],
 [1.5,  .23,.88,.23,   0,0,0,0]
]
const hook=[
 [0,    .29,.92,.31,   0,0,0,0],
 [.21,  .42,1.07,.31, .33,-.042,.09,.36],
 [.39,  .61,.93,.28,  .54,-.07,.22,.61],
 [.5,   .64,1.09,.78, .13,.07,.18,.04],
 [.56,  .38,1.34,1.05,-.29,.17,.25,-.25],
 [contact,.04,1.58,1.25,-.61,.23,.21,-.37],
 [.7,  -.38,1.77,.89,-.89,.14,.06,-.65],
 [.85, -.51,1.69,.53,-.79,.08,-.04,-.81],
 [1,   -.27,1.31,.46,-.41,.04,-.05,-.48],
 [1.5,  .26,.95,.32,   0,0,0,0]
]
// Time-weighted Hermite tangents keep the claw moving through contact,
// including at low frame rates. No per-frame key or vector allocation.
export function sampleStrike(out,time,underhand){
 const keys=underhand?hook:rake
 let i=0
 while(i<keys.length-2&&keys[i+1][0]<time)i++
 const a=keys[Math.max(i-1,0)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)]
 const span=c[0]-b[0],u=Math.min(1,Math.max(0,(time-b[0])/span)),v=1-u
 for(let j=1;j<b.length;j++){
  const left=(c[j]-a[j])*span/(c[0]-a[0]),right=(d[j]-b[j])*span/(d[0]-b[0])
  out[j]=b[j]+(c[j]-b[j])*u*u*(3-2*u)+u*v*(v*left-u*right)
 }
}

// One full stride, starting at heel contact. The ankle lifts after
// toe-off, folds under the hip, then reaches out ahead of the knee.
// Phase, ankle height over rest, toe pitch, shoulder, elbow and wrist.
const sprint=[
 [0,    0,    0,     1.13,-1.08, .18],
 [.11,  0,    0,      .87,-1.19, .21],
 [.23,  0,    0,      .22,-1.28, .14],
 [.35,  0,    0,     -.29,-1.47, .04],
 [.47, .155, .97,    -.55,-1.58,-.08],
 [.57, .315,1.18,    -.56,-1.45,-.14],
 [.68, .36,  .87,    -.24,-1.26,-.09],
 [.79, .29,  .27,     .39,-1.09, .02],
 [.91, .113,-.18,     .98,-1.03, .12],
 [1,    0,    0,     1.13,-1.08, .18]
]
export function sampleRun(out,u){
 let i=0
 while(i<sprint.length-2&&sprint[i+1][0]<u)i++
 const a=sprint[i-1]||sprint[sprint.length-2],b=sprint[i],c=sprint[i+1],d=sprint[i+2]||sprint[1]
 const span=c[0]-b[0],t=(u-b[0])/span,v=1-t
 for(let j=1;j<b.length;j++){
  const left=(c[j]-a[j])*span/(c[0]-a[0]+(i===0?1:0))
  const right=(d[j]-b[j])*span/(d[0]-b[0]+(i===sprint.length-2?1:0))
  out[j]=b[j]+(c[j]-b[j])*t*t*(3-2*t)+t*v*(v*left-t*right)
 }
}
