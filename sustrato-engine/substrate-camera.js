import * as THREE from 'three';
import {BAG_SCALE} from './calibration.js';

 
export function frameSubstrateCamera(camera,box,referenceAngle){
 const center=new THREE.Vector3(0,0,(-2.15+3.2*.5)*BAG_SCALE);
 const eye=new THREE.Vector3(-Math.cos(referenceAngle),-Math.sin(referenceAngle),0);
 camera.up.set(0,0,1);
 const right=new THREE.Vector3().crossVectors(camera.up,eye).normalize(),up=new THREE.Vector3().crossVectors(eye,right),tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
 let distance=.2;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const offset=new THREE.Vector3(x,y,z).sub(center),depth=offset.dot(eye);
  distance=Math.max(distance,Math.abs(offset.dot(right))/(tan*camera.aspect)+depth,Math.abs(offset.dot(up))/tan+depth);
 }
 camera.position.copy(center).addScaledVector(eye,distance*1.12);
 camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 return center;
}
