import * as THREE from 'three';
import {PackedSplats,SplatMesh} from '@sparkjsdev/spark';
import {dayAtTime,smooth,localMaturation,primordiaSites,primordiumBirth} from './lifecycle.js';
 
export async function createPrimordia(scene){
 const meta=await(await fetch('./data/primordia.json')).json(),response=await fetch('./data/primordia.f32.gz');
 if(!response.ok)throw Error('Faltan los primordios');
 const frames=new Float32Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const group=new THREE.Group();scene.add(group);let last=-1,lastRevision=-1,lastBirth=null,active=0;
 const c=new THREE.Vector3(),s=new THREE.Vector3(),q=new THREE.Quaternion(),n=new THREE.Vector3(),axis=new THREE.Vector3(0,0,1),color=new THREE.Color();
 const alteredColor=new THREE.Color(.37,.34,.28);
 const pins=[];
 for(const [[x,y,birth],size,angle] of primordiaSites.map((site,i)=>[site,...[[2.1,.7],[1.7,2.6],[1.9,-.8]][i]])){
  const packed=new PackedSplats({maxSplats:meta.count});for(let i=0;i<meta.count;i++)packed.pushSplat(c,s.set(.00001,.00001,.00001),q,0,color);
  const mesh=new SplatMesh({packedSplats:packed,raycastable:false});await mesh.initialized;mesh.position.set(x,y,.17);mesh.scale.setScalar(size);mesh.rotation.z=angle;group.add(mesh);pins.push({mesh,packed,x,y,birth});
 }
 function update(time,survival=null,revision=0){
  const birthKey=primordiumBirth(0);if(time===last&&revision===lastRevision&&birthKey===lastBirth)return;last=time;lastRevision=revision;lastBirth=birthKey;active=0;const day=dayAtTime(time);
  for(const pin of pins){const birth=primordiumBirth(pin.birth),local=survival?survival(pin.x,pin.y):{retention:1,blocked:1000},retained=local.retention,growth=smooth(birth,birth+4,Math.min(day,local.blocked));pin.mesh.visible=growth>0.001;if(!pin.mesh.visible)continue;active++;
   pin.mesh.position.z=.17+.05*localMaturation(time,pin.x,pin.y);
   const f=growth*(meta.frames-1),a=Math.floor(f),b=Math.min(meta.frames-1,a+1),u=f-a,opacity=smooth(birth,birth+.6,Math.min(day,local.blocked));
   for(let i=0;i<meta.count;i++){
    const oa=(a*meta.count+i)*meta.stride,ob=(b*meta.count+i)*meta.stride;
    const v=k=>frames[oa+k]+(frames[ob+k]-frames[oa+k])*u;
    c.set(v(0),v(1),v(2));n.set(v(3),v(4),v(5)).normalize();q.setFromUnitVectors(axis,n);
    const radius=v(6);s.set(radius,radius,radius*.15);color.setRGB(v(7),v(8),v(9));
    color.lerp(alteredColor,1-retained);
    pin.packed.setSplat(i,c,s,q,.92*opacity,color);
   }
   pin.packed.needsUpdate=true;pin.mesh.updateVersion();
  }
 }
 return {group,update,get active(){return active;},count:meta.count*pins.length};
}
