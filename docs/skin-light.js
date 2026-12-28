import * as T from './three.js'
// Approximate short-range skin scattering in the existing shadowed light
// loop. Thin regions transmit warm light from behind. Broader wrap softens
// the terminator without tinting the specular lobe or lighting dark rooms.
export function scatterSkin(shader,thickness){
 const physical=T.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
  float thin=${thickness};
  float incident=dot(geometryNormal,directLight.direction);
  float wrap=max(0.,(incident+.34)/1.34);
  float through=max(0.,-incident)*max(0.,-dot(geometryViewDir,directLight.direction));
  vec3 diffuse=mix(vec3(dotNL),vec3(wrap),vec3(.63,.29,.19)*thin);
  diffuse+=vec3(.49,.095,.039)*thin*through*through;
  reflectedLight.directDiffuse+=directLight.color*diffuse*BRDF_Lambert(material.diffuseColor);`)
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>',physical)
}
