import * as THREE from 'three';

 
 
export function createSpecimenSelection(source,owners){
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',source.attributes.position);
 geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(source.index.count),1));
 geometry.setDrawRange(0,0);
 const groups=Array.from({length:7},()=>[]),ids=source.index.array;
 for(let i=0;i<ids.length;i+=3){
  const owner=owners[ids[i]];
  if(owner!==owners[ids[i+1]]||owner!==owners[ids[i+2]])throw new Error('Triángulo con identidades mezcladas');
  groups[owner].push(ids[i],ids[i+1],ids[i+2]);
 }
 const indices=groups.map(group=>new Uint32Array(group));
 return {geometry,select(owner){
  const selected=Number.isInteger(owner)&&indices[owner]?owner:null;
  const index=geometry.index;
  index.array.fill(0);
  if(selected!==null)index.array.set(indices[selected]);
  index.needsUpdate=true;
  geometry.setDrawRange(0,selected===null?0:indices[selected].length);
  return selected;
 }};
}
