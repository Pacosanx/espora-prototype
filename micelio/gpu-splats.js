import * as THREE from 'three';
import {SplatGenerator,dyno} from '@sparkjsdev/spark';

export function sampleTexture(data,width=1024){
 const height=Math.ceil(data.length/(width*4)),pixels=new Float32Array(width*height*4);pixels.set(data);
 const texture=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat,THREE.FloatType);texture.needsUpdate=true;
 return {texture,input:dyno.dynoSampler2D(texture),width};
}
export function gpuSplats(scene,count,inputs,statements,globals=[]){
 const generator=dyno.dynoBlock({index:'int'},{gsplat:dyno.Gsplat},({index})=>{
  const values={index,...inputs},inTypes=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,key==='index'?'int':value.type]));
  const node=new dyno.Dyno({inTypes,outTypes:{gsplat:dyno.Gsplat},inputs:values,globals:()=>[dyno.defineGsplat,...globals],statements});
  return {gsplat:node.outputs.gsplat};
 });
 const mesh=new SplatGenerator({numSplats:count,generator});scene.add(mesh);return mesh;
}
export const surfaceFunctions=`
float esporaSmooth(float a,float b,float x){float u=clamp((x-a)/(b-a),0.0,1.0);return u*u*(3.0-2.0*u);}
float esporaPatch(vec2 p){return esporaSmooth(0.20,0.85,0.5+0.25*sin(p.x*2.2+sin(p.y*1.7))+0.25*cos(p.y*2.8-p.x*0.9));}
float esporaMaturation(float age,vec2 p){float outward=esporaSmooth(0.3,4.3,length(p));return esporaSmooth(0.5,6.0,age)*(1.0-0.94*outward)*(0.18+0.82*esporaPatch(p));}
`;
