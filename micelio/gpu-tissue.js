import {sampleTexture,gpuSplats} from './gpu-splats.js';

 
 
 
export function createGpuTissue(scene,samples,competition){
 const count=samples.length/16,source=sampleTexture(samples);
 const mesh=gpuSplats(scene,count,{samples:source.input,field:competition.field,affected:competition.affected},({inputs:i,outputs:o})=>[
  `int base = ${i.index}*4;`,
  ...['a','b','c','d'].map((name,k)=>`vec4 ${name} = texelFetch(${i.samples},ivec2((base+${k})%${source.width},(base+${k})/${source.width}),0);`),
  `ivec2 cell = ivec2(floor(clamp(a.xy/4.3*0.5+0.5,0.0,1.0)*float(${competition.size-1})+0.5));`,
  `vec4 localField = texelFetch(${i.field},cell,0);`,
  `float alteration = ${i.affected} ? localField.z*(1.0-localField.x)*0.55 : 0.0;`,
  `${o.gsplat}.center = a.xyz;`,
  `${o.gsplat}.scales = vec3(a.w,b.xy);`,
  `${o.gsplat}.quaternion = vec4(b.zw,c.xy);`,
  `${o.gsplat}.rgba = vec4(mix(vec3(c.zw,d.x),vec3(0.40,0.35,0.27),alteration),d.y);`,
  `${o.gsplat}.index = ${i.index}; ${o.gsplat}.flags = GSPLAT_FLAG_ACTIVE;`
 ]);
 return {mesh,update(){mesh.updateVersion();}};
}
