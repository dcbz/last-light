// Burn follows the garment's bind space even as the limbs rotate. A
// fading fringe of hot cracks leaves cooler soot on surviving actors.
export const scorch=`
 vec3 singe(vec3 base,vec3 local,vec2 burn){
  if(burn.x<=0.)return base;
  vec3 p=local*17.;
  float fold=sin(p.x+p.z*.77+sin(p.y*1.4))*cos(p.y+p.z*.37);
  float fleck=sin(2.57*p.y+p.z)*cos(3.31*p.x-2.6*p.z);
  float ash=fold+.34*fleck+.12*sin(dot(p,vec3(6.7,4.1,3.9)));
  float edge=ash+burn.x*1.26-.88;
  float black=smoothstep(-.16,.2,edge);
  float crack=(1.-smoothstep(.018,.14,abs(edge)))*(.22+.78*max(fleck,0.));
  vec3 coal=base*vec3(.16,.108,.092)+vec3(.009,.007,.005)*(.6+.4*ash);
  vec3 embers=vec3(4.2,.83,.084)*crack+vec3(.25,.023,.002)*max(0.,.48-abs(edge));
  return mix(base,coal,black)+burn.y*embers;
 }`
