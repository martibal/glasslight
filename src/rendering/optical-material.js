import {MeshPhysicalMaterial} from 'three';

// No texture overlay, normal noise or baked highlights. Existing facet normals,
// PMREM environment and actual scene lights provide the view-dependent reflection.
// Opaque logical backing stays in place: the transmission term is an inexpensive
// Beer-Lambert-style chromatic attenuation, NOT screen-space refraction.
export function createOpticalMaterial(original,finish){
 const roughness=finish==='satin'?Math.max(.38,original.roughness*.62):finish==='cut'?.13:.21;
 const m=new MeshPhysicalMaterial({
  map:original.map,emissiveMap:original.emissiveMap,color:original.color.clone(),
  emissive:original.emissive.clone(),emissiveIntensity:original.emissiveIntensity,
  metalness:0,roughness,ior:1.5,specularIntensity:.78,
  clearcoat:finish==='satin'?.12:.38,clearcoatRoughness:finish==='satin'?.37:.18,
  envMapIntensity:1.15,side:original.side
 });
 m.onBeforeCompile=shader=>{
  const anchor='#include <normal_fragment_maps>';
  if(!shader.fragmentShader.includes(anchor))throw Error('Optical absorption shader anchor missing');
  shader.fragmentShader=shader.fragmentShader.replace(anchor,anchor+`
   // Longer path through tinted glass at grazing angles. Chroma-selective,
   // bounded attenuation keeps white markings and black lead legible.
   float opticalCos = max(0.30, abs(dot(normal, normalize(vViewPosition))));
   vec3 opticalBase = clamp(diffuseColor.rgb, 0.0, 1.0);
   float opticalChroma = max(max(opticalBase.r,opticalBase.g),opticalBase.b)-min(min(opticalBase.r,opticalBase.g),opticalBase.b);
   vec3 opticalDensity = (vec3(1.0)-opticalBase)*0.13;
   diffuseColor.rgb *= mix(vec3(1.0), exp(-opticalDensity*(1.0/opticalCos-1.0)), smoothstep(0.035,0.20,opticalChroma));
  `);
 };
 m.customProgramCacheKey=()=> 'glasslight-optical-v1';
 return m;
}
