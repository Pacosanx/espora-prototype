import * as THREE from 'three';
import {dyno} from '@sparkjsdev/spark';
import {dayAtTime} from './lifecycle.js';
import {sampleTexture,gpuSplats,surfaceFunctions} from './gpu-splats.js';

 
 
export async function createMaturation(scene,contourAt,competition){
 const count=96000,samples=new Float32Array(count*8);let seed=43071,last=-1,lastRevision=-1,amount=0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<count;i++){
  const r=4.3*Math.sqrt(random()),a=random()*Math.PI*2;
  const x=r*Math.cos(a),y=r*Math.sin(a),cell=Math.round((y/4.3*.5+.5)*(competition.size-1))*competition.size+Math.round((x/4.3*.5+.5)*(competition.size-1));
  samples.set([x,y,random(),random(),random(),random()*Math.PI*2,random(),competition.arrival[cell]],i*8);
 }
 const source=sampleTexture(samples),radii=new Float32Array(180),pixels=new Float32Array(180*4);
 const contour=new THREE.DataTexture(pixels,180,1,THREE.RGBAFormat,THREE.FloatType);contour.needsUpdate=true;
 const inputs={samples:source.input,contour:dyno.dynoSampler2D(contour),day:competition.day,field:competition.field,affected:competition.affected};
 const mesh=gpuSplats(scene,count,inputs,({inputs:i,outputs:o})=>[
  `int base = ${i.index}*2;`,
  `vec4 a = texelFetch(${i.samples},ivec2(base%${source.width},base/${source.width}),0);`,
  `vec4 b = texelFetch(${i.samples},ivec2((base+1)%${source.width},(base+1)/${source.width}),0);`,
  'vec2 p = a.xy; float r = length(p), n = a.z;',
  'float angle = mod(atan(p.y,p.x)+6.28318530718,6.28318530718), bin = angle/6.28318530718*180.0;',
  'int k = int(floor(bin));',
  `float boundary = mix(texelFetch(${i.contour},ivec2(k,0),0).x,texelFetch(${i.contour},ivec2((k+1)%180,0),0).x,fract(bin));`,
  `ivec2 cell = ivec2(floor(clamp(p/4.3*0.5+0.5,0.0,1.0)*float(${competition.size-1})+0.5));`,
  `vec4 localField = texelFetch(${i.field},cell,0);`,
  `float retention = ${i.affected} ? localField.x : 1.0;`,
  `float age = (${i.affected}?min(${i.day},localField.y):${i.day})-b.w, local = esporaMaturation(age,p);`,
   
  'float extension = esporaSmooth(b.z*1.2,b.z*1.2+2.0+b.x*2.0,age);',
  'float arrival = esporaSmooth(0.0,3.0,age);',
  `bool foundation = ${i.index}<12000;`,
  'float height = foundation ? 0.15+local*0.018 : 0.15+local*(0.015+0.18*pow(n,1.8));',
  'float width = 0.002+a.w*0.003, length = 0.012+b.x*0.030;',
  'float flow = atan(sin(p.x*2.3+p.y*0.9),cos(p.y*2.1-p.x*0.7));',
  'float rotation = foundation ? 0.0 : flow+0.8*(b.y-3.14159265359);',
  'float matureLength = length*(0.7+0.3*local), grownLength = matureLength*extension;',
  'float shade = 0.70+0.23*b.z;',
  'float opacity = foundation ? arrival*(0.005+0.040*local) : extension*(0.008+0.95*local)*(0.3+0.7*esporaPatch(p))*(0.15+0.09*n);',
   
   
  'height = 0.15+(height-0.15)*(0.45+0.55*retention);',
  'vec3 rgb = mix(vec3(shade,shade*0.99,shade*0.95),vec3(0.37,0.34,0.28),1.0-retention);',
  `${o.gsplat}.center = vec3(p+(foundation?0.0:(grownLength-matureLength)*0.5)*vec2(cos(rotation),sin(rotation)),height);`,
  `${o.gsplat}.scales = foundation ? vec3(0.055+0.035*n,0.055+0.035*n,0.004+local*0.012) : vec3(max(0.000001,grownLength),width*(0.2+0.8*extension)*(1.0+0.35*local),0.002+local*(0.003+0.005*n));`,
  `${o.gsplat}.quaternion = vec4(0.0,0.0,sin(rotation*0.5),cos(rotation*0.5));`,
  `${o.gsplat}.rgba = vec4(rgb,esporaSmooth(-0.055,0.055,boundary-r)*opacity);`,
  `${o.gsplat}.index = ${i.index}; ${o.gsplat}.flags = GSPLAT_FLAG_ACTIVE;`
 ],[surfaceFunctions]);
 function update(time,revision=0){
  const day=dayAtTime(time);amount=Math.max(0,day-1);
  if(time===last&&revision===lastRevision)return;last=time;lastRevision=revision;contourAt(time,radii);
  for(let i=0;i<180;i++)pixels[i*4]=radii[i];contour.needsUpdate=true;mesh.updateVersion();
 }
 return {mesh,update,get active(){return amount>0;}};
}
