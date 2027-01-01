import {dyno} from '@sparkjsdev/spark';
import {sampleTexture,gpuSplats} from './gpu-splats.js';
export function createGpuMold(scene,competition,tissueSurface=new Float32Array()){
 const agarCount=46000,count=agarCount+tissueSurface.length/4,samples=new Float32Array(count*8);let seed=8216;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<agarCount;i++){
  const a=random()*Math.PI*2,r=4.3*Math.sqrt(random());
  samples.set([r*Math.cos(a),r*Math.sin(a),random(),random(),random()*Math.PI*2,.15,0,0],i*8);
 }
  
  
 for(let j=0;j<tissueSurface.length/4;j++){
  const o=j*4;samples.set([tissueSurface[o],tissueSurface[o+1],random(),random(),random()*Math.PI*2,tissueSurface[o+2]+.003,1,0],(agarCount+j)*8);
 }
 const source=sampleTexture(samples),opacity=dyno.dynoFloat(1);
 const mesh=gpuSplats(scene,count,{samples:source.input,field:competition.field,affected:competition.affected,opacity},({inputs:i,outputs:o})=>[
  `int base = ${i.index}*2;`,
  `vec4 a = texelFetch(${i.samples},ivec2(base%${source.width},base/${source.width}),0);`,
  `vec4 b = texelFetch(${i.samples},ivec2((base+1)%${source.width},(base+1)/${source.width}),0);`,
  'float angle = b.x;',
  `ivec2 cell = ivec2(floor(clamp(a.xy/4.3*0.5+0.5,0.0,1.0)*float(${competition.size-1})+0.5));`,
  `vec4 localField = texelFetch(${i.field},cell,0);`,
  `float density = ${i.affected} ? localField.z : 0.0, green = localField.w, tuft = a.z, shade = 0.65+0.25*a.w;`,
  `${o.gsplat}.center = vec3(a.xy,b.y+density*(0.015+0.09*tuft));`,
  'float formed = sqrt(density); float surfaceScale = b.z>0.5 ? 0.35 : 1.0;',
  `${o.gsplat}.scales = vec3((0.015+0.025*a.w)*surfaceScale,(0.004+0.008*tuft)*surfaceScale,0.002+0.004*density)*max(0.0001,formed);`,
  `${o.gsplat}.quaternion = vec4(0.0,0.0,sin(angle*0.5),cos(angle*0.5));`,
  `${o.gsplat}.rgba = vec4(shade*(1.0-0.58*green),shade*(1.0-0.40*green),shade*(0.91-0.72*green),${i.opacity}*min(0.9,density*2.0)*(0.25+0.65*tuft));`,
  `${o.gsplat}.index = ${i.index}; ${o.gsplat}.flags = GSPLAT_FLAG_ACTIVE;`
 ]);
 return {mesh,update(value){opacity.value=value;mesh.updateVersion();}};
}
