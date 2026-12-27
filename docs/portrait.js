// Socket and mouth landmarks are in the head's resting coordinates, in metres.
// The varying follows both facial morphs so the lids and lips stay attached.
export function portraitShader(shader,sight,tint,landmarks){
 shader.uniforms.sight={value:sight}
 shader.uniforms.irisTint={value:tint}
 shader.uniforms.landmarks={value:landmarks}
 shader.vertexShader='varying vec3 restFace;\n'+shader.vertexShader.replace(
  '#include <begin_vertex>','#include <begin_vertex>\n restFace=position;')
 shader.fragmentShader=`varying vec3 restFace;
  uniform vec4 sight,landmarks;
  uniform vec3 irisTint;
 `+shader.fragmentShader
 .replace('#include <color_fragment>',`#include <color_fragment>
  vec3 eyeLight=vec3(0.);
  float wetEye=0.,cavity=0.;
  if(restFace.z>.047){
   vec2 socket=vec2(abs(restFace.x),restFace.y)-landmarks.xy;
   vec2 p=vec2(socket.x,socket.y-.17*socket.x)/.017;
   if(abs(p.x)<1.25&&abs(p.y)<.94){
    // The top lid sweeps lower during a blink. Shade the fold separately
    // from the cornea so even the bright part of the iris is covered.
    float curve=max(0.,1.-p.x*p.x);
    float lid=p.y+.31*curve;
    float aperture=.74*sight.z*curve;
    float edge=min(lid,aperture-lid);
    float inside=smoothstep(-.04,.04,edge)*smoothstep(0.,.09,aperture);
    float fold=(1.-smoothstep(.02,.18,abs(edge)))*(1.-smoothstep(.9,1.15,abs(p.x)));
    float socketShade=1.-smoothstep(.68,1.16,length(p*vec2(1.,1.87)));
    diffuseColor.rgb*=(1.-.67*fold)*(1.-.94*socketShade);
    vec2 pupil=vec2(p.x*sign(restFace.x),p.y)-sight.xy;
    float r=length(pupil);
    float ring=1.-smoothstep(.382,.452,r);
    float angle=atan(pupil.y,pupil.x+.00001);
    float grain=.78+.14*sin(37.*angle+3.*sin(11.*angle)+r*8.)+.08*sin(73.*angle);
    float slit=smoothstep(.104,.153,length(pupil*vec2(1.5,.78)));
    float iris=ring*slit*grain*(.47+.68*(1.-smoothstep(.16,.38,r)));
    float shade=.38+.62*smoothstep(.0,.25,aperture-lid);
    vec3 sclera=vec3(.195,.112,.096)*smoothstep(.43,.56,r)*(1.-.65*abs(p.x));
    vec3 pigment=sclera+irisTint*iris+vec3(.004);
    diffuseColor.rgb=mix(diffuseColor.rgb,pigment*shade,inside);
    vec2 glint=pupil-vec2(-.135,.15);
    float spark=1.-smoothstep(.032,.086,length(glint));
    eyeLight=inside*shade*(irisTint*iris*sight.w+vec3(1.,.93,.8)*spark*1.65);
    wetEye=inside;
   }
   // Keep the inner mouth recessed and dark as the jaw opens. The enamel
   // and curved canines are separate geometry, not part of the lip texture.
   vec2 mouth=vec2(restFace.x/.032,(restFace.y-landmarks.z)/landmarks.w);
   cavity=1.-smoothstep(.82,1.13,length(mouth*vec2(.93,1.)));
   float gum=smoothstep(.27,.9,abs(mouth.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.041,.003,.005)*(.22+gum),cavity);
  }`)
 // The mouth cavity is occluded from the rim light, even when viewed in profile.
 .replace('#include <opaque_fragment>','outgoingLight*=1.-.73*cavity;\n #include <opaque_fragment>')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=eyeLight;')
 .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=mix(mix(roughnessFactor,.23,wetEye),1.,cavity);`)
}
