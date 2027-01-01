import * as THREE from 'three';
import {interpolate,smooth} from '../motion.js';

 
 
const PRIMORDIUM_GROWTH=.075;
export async function createIndividualNodePreviews(renderer){
 const manifest=await(await fetch('/espora-prototype/data/manifest.json')).json();
 const binary=async(name,Type)=>{const response=await fetch('/espora-prototype/data/'+name+'.gz');if(!response.ok)throw new Error('Falta el modelo individual: '+name);return new Type(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());};
 const [frames,indices,materials,colors]=await Promise.all([
  Promise.all(manifest.keys.map((_,i)=>binary('key_'+String(i).padStart(2,'0')+'.f32',Float32Array))),
  binary('triangles.u32',Uint32Array),binary('triangle_material.u8',Uint8Array),binary('albedo.f32',Float32Array)
 ]);
 const flesh=[],gills=[];
 for(let i=0;i<materials.length;i++)(materials[i]===manifest.gillMaterial?gills:flesh).push(...indices.subarray(i*3,i*3+3));
 const geometry=new THREE.BufferGeometry(),positions=new Float32Array(frames[0].length);
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
 geometry.setIndex(flesh.concat(gills));geometry.addGroup(0,flesh.length,0);geometry.addGroup(flesh.length,gills.length,1);
 const surface=new THREE.Mesh(geometry,[new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true})]);
 const scene=new THREE.Scene();scene.add(surface,new THREE.AmbientLight(0xffffff,.65));
 for(const [intensity,position] of [[.9,[-2.5,1,2.4]],[.55,[2,-3,1.5]]]){const light=new THREE.DirectionalLight(0xffffff,intensity);light.position.fromArray(position);scene.add(light);}
 const camera=new THREE.PerspectiveCamera(38,4/3,.001,100);camera.up.set(0,0,1);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;const context=canvas.getContext('2d');
 function capture(growth){
  interpolate(manifest.keys,frames,growth,positions);geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const lamella=smooth(.001,.018,smooth(.16,.90,growth));surface.material[1].visible=lamella>.001;surface.material[1].opacity=lamella;
  const box=geometry.boundingBox,center=box.getCenter(new THREE.Vector3()),eye=new THREE.Vector3(2.65,-3.8,1).normalize(),right=new THREE.Vector3().crossVectors(camera.up,eye).normalize(),up=new THREE.Vector3().crossVectors(eye,right),tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  let distance=.01;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new THREE.Vector3(x,y,z).sub(center),depth=p.dot(eye);distance=Math.max(distance,Math.abs(p.dot(right))/(tan*camera.aspect)+depth,Math.abs(p.dot(up))/tan+depth);}
  camera.position.copy(center).addScaledVector(eye,distance*1.15);camera.lookAt(center);camera.updateMatrixWorld();
  const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio(),clear=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
  try{renderer.setPixelRatio(1);renderer.setSize(512,384,false);renderer.setClearColor(0x040506,1);renderer.render(scene,camera);context.drawImage(renderer.domElement,0,0);return canvas.toDataURL('image/jpeg',.9);}
  finally{renderer.setPixelRatio(ratio);renderer.setSize(Math.max(1,size.x),Math.max(1,size.y),false);renderer.setClearColor(clear,alpha);}
 }
 const primordia=capture(PRIMORDIUM_GROWTH);let previousGrowth=null,mushrooms=null;
 return ({growth,visible})=>{
  if(!visible)return {mushrooms:null,primordia:null};
  const stage=Math.max(.025,Math.min(1,growth));
  if(stage!==previousGrowth){mushrooms=capture(stage);previousGrowth=stage;}
  return {mushrooms,primordia,individualModel:manifest.source,primordiumGrowth:PRIMORDIUM_GROWTH};
 };
}
