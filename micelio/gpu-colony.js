import * as THREE from 'three';
import {SplatGenerator,dyno} from '@sparkjsdev/spark';
import {plateGrowthGLSL,plateLag,DAY_SPAN} from '../cultivation-scenario.js';

 
 
export function createGpuColony(scene,edges,competition){
 const count=edges.length/12,width=1536,height=Math.ceil(count*3/width);
 const data=new Float32Array(width*height*4);data.set(edges);
 const graph=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.FloatType);
 graph.needsUpdate=true;
  
  
 const colorWidth=1024,colors=new Uint8Array(colorWidth*Math.ceil(count/colorWidth)*4);
 for(let i=0;i<count;i++){const shade=.77+.10*Math.sin(edges[i*12]*18+edges[i*12+1]*23)+.05*Math.cos(i*1.618);
  colors[i*4]=Math.round(.73*shade*255);colors[i*4+1]=Math.round(.72*shade*255);colors[i*4+2]=Math.round(.65*shade*255);colors[i*4+3]=255;
 }
 const colorTexture=new THREE.DataTexture(colors,colorWidth,colors.length/colorWidth/4,THREE.RGBAFormat,THREE.UnsignedByteType);colorTexture.needsUpdate=true;
 const size=competition.model.size,pixels=new Float32Array(size*size*4);
 const field=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat,THREE.FloatType);field.needsUpdate=true;
 const growth=dyno.dynoFloat(0),affected=dyno.dynoBool(false),day=dyno.dynoFloat(1);
 const graphInput=dyno.dynoSampler2D(graph),fieldInput=dyno.dynoSampler2D(field),colorInput=dyno.dynoSampler2D(colorTexture);
 const generator=dyno.dynoBlock({index:'int'},{gsplat:dyno.Gsplat},({index})=>{
  const node=new dyno.Dyno({inTypes:{index:'int',graph:'sampler2D',field:'sampler2D',colors:'sampler2D',growth:'float',affected:'bool'},outTypes:{gsplat:dyno.Gsplat},inputs:{index,graph:graphInput,field:fieldInput,colors:colorInput,growth,affected},globals:()=>[dyno.defineGsplat,plateGrowthGLSL],statements:({inputs:i,outputs:o})=>[
   `int edgeTexel = ${i.index} * 3;`,
   `vec4 a = texelFetch(${i.graph}, ivec2(edgeTexel % ${width}, edgeTexel / ${width}), 0);`,
   `vec4 b = texelFetch(${i.graph}, ivec2((edgeTexel+1) % ${width}, (edgeTexel+1) / ${width}), 0);`,
   `vec4 dates = texelFetch(${i.graph}, ivec2((edgeTexel+2) % ${width}, (edgeTexel+2) / ${width}), 0);`,
   'vec3 start = a.xyz, end = vec3(a.w,b.xy), delta = end-start;',
   `ivec2 cell = ivec2(floor(clamp((start.xy+end.xy)*0.5/4.3*0.5+0.5,0.0,1.0)*float(${size-1})+0.5));`,
   `vec4 localField = texelFetch(${i.field},cell,0);`,
   `float g = ${i.affected} ? min(${i.growth},esporaPlateGrowth(localField.y)) : ${i.growth};`,
   `float retention = ${i.affected} ? localField.x : 1.0;`,
   'float f = clamp((g-dates.x)/max(0.0000001,dates.y-dates.x),0.0,1.0);',
   'float ma = 0.26+0.74*clamp((g-dates.z)/0.14,0.0,1.0), mb = 0.26+0.74*clamp((g-dates.w)/0.14,0.0,1.0);',
   'float radius = max(0.000015,(b.z*ma+b.w*f*mb)*0.5);',
   'float length = length(delta), grownLength = length*f;',
   'vec3 direction = grownLength>0.000000001 ? delta/max(length,0.000000001) : vec3(0.0,0.0,1.0);',
   'vec4 rotation = direction.z < -0.999999 ? vec4(0.0,1.0,0.0,0.0) : normalize(vec4(-direction.y,direction.x,0.0,1.0+direction.z));',
   `vec3 rgb = texelFetch(${i.colors},ivec2(${i.index}%${colorWidth},${i.index}/${colorWidth}),0).rgb;`,
    
   'rgb = mix(rgb,vec3(0.37,0.34,0.28),1.0-retention);',
   `${o.gsplat}.center = start+delta*f*0.5;`,
   `${o.gsplat}.scales = vec3(radius*0.60,radius*0.60,max(0.000001,grownLength*0.52));`,
   `${o.gsplat}.quaternion = rotation;`,
   `${o.gsplat}.rgba = vec4(rgb, g<=dates.x ? 0.0 : 0.90*clamp(f/0.08,0.0,1.0));`,
   `${o.gsplat}.index = ${i.index};`,
   `${o.gsplat}.flags = GSPLAT_FLAG_ACTIVE;`
  ]});return {gsplat:node.outputs.gsplat};
 });
 const mesh=new SplatGenerator({numSplats:count,generator});scene.add(mesh);
 let lastTime=-1,lastRevision=-1;
 return {mesh,field:fieldInput,affected,day,size,arrival:competition.model.arrival,update(colony,time){
  if(time===lastTime&&competition.revision===lastRevision)return;
  lastTime=time;lastRevision=competition.revision;growth.value=colony;affected.value=competition.activeAt(time);day.value=1+DAY_SPAN*competition.effectiveTime(time);
  if(affected.value){const frame=competition.frameAt(time),blocked=competition.model.blocked;
    
   const lag=plateLag();
   for(let i=0;i<blocked.length;i++){pixels[i*4]=frame.retention[i];pixels[i*4+1]=blocked[i]-lag;pixels[i*4+2]=frame.materialMold[i];pixels[i*4+3]=frame.depositedSpores[i];}
   field.needsUpdate=true;
  }
  mesh.updateVersion();
 }};
}
