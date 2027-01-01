import * as THREE from 'three';

 
export function createCoarseWireframe(source){
 const reference=source.attributes.position.array,box=new THREE.Box3().setFromBufferAttribute(source.attributes.position);
 const size=box.getSize(new THREE.Vector3()),cell=Math.max(size.x,size.y,size.z)/26;
 const clusters=[],lookup=new Map(),indices=new Map(),faces=[[],[],[]];
 function vertex(id,part){
  const cacheKey=part+':'+id;if(indices.has(cacheKey))return indices.get(cacheKey);
  const offset=id*3,key=part===2?`gill:${id}`:part+':'+[0,1,2].map(axis=>Math.floor((reference[offset+axis]-box.min.getComponent(axis))/cell)).join(',');
  let index=lookup.get(key);if(index===undefined){index=clusters.length;lookup.set(key,index);clusters.push([]);}
  clusters[index].push(id);indices.set(cacheKey,index);return index;
 }
 const seen=new Set();
 for(const group of source.groups)for(let i=group.start;i<group.start+group.count;i+=3){
  const triangle=[0,1,2].map(j=>vertex(source.index.array[i+j],group.materialIndex));
  if(new Set(triangle).size<3)continue;
  const key=group.materialIndex+':'+[...triangle].sort((a,b)=>a-b).join(',');
  if(seen.has(key))continue;seen.add(key);faces[group.materialIndex].push(...triangle);
 }
 const geometry=new THREE.BufferGeometry(),positions=new Float32Array(clusters.length*3);
 const colors=new Float32Array(positions.length),originalColors=source.attributes.color.array;
 clusters.forEach((members,index)=>{for(let axis=0;axis<3;axis++)colors[index*3+axis]=members.reduce((sum,id)=>sum+originalColors[id*3+axis],0)/members.length;});
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setIndex(faces.flat());
 let start=0;faces.forEach((face,i)=>{geometry.addGroup(start,face.length,i);start+=face.length;});
 const mesh=new THREE.Mesh(geometry,faces.map((_,i)=>new THREE.MeshLambertMaterial({vertexColors:true,wireframe:true,side:THREE.DoubleSide,transparent:i===2})));mesh.frustumCulled=false;
 return {mesh,update(current,visible,growth,lamella){
  clusters.forEach((members,index)=>{for(let axis=0;axis<3;axis++)positions[index*3+axis]=members.reduce((sum,id)=>sum+current[id*3+axis],0)/members.length;});
  geometry.attributes.position.needsUpdate=true;
  geometry.computeVertexNormals();
  ['cap','stem','gills'].forEach((part,i)=>mesh.material[i].visible=visible[part]&&(part!=='gills'||lamella>.001));
  mesh.material[2].opacity=lamella;
 }};
}
