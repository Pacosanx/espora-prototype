import * as THREE from 'three';
import {SplatMesh,PackedSplats} from '@sparkjsdev/spark';
import {clamp} from './motion.js';
import {createGpuTissue} from './gpu-tissue.js';
 
 
export async function createSpecimen(scene,source){
 const c=new THREE.Vector3(),s=new THREE.Vector3(),q=new THREE.Quaternion(),col=new THREE.Color(),zAxis=new THREE.Vector3(0,0,1);
 let vessel=new PackedSplats({maxSplats:30000});
 function ring(radius,z,width,alpha){
  const n=1800;
  for(let i=0;i<n;i++){
   const a=i/n*Math.PI*2;
   c.set(radius*Math.cos(a),radius*Math.sin(a),z);s.set(width,width,Math.PI*radius/n*.72);
   q.setFromUnitVectors(zAxis,new THREE.Vector3(-Math.sin(a),Math.cos(a),0));
   col.setRGB(.60,.60,.60);
   vessel.pushSplat(c,s,q,alpha*(.65+.35*Math.pow(Math.cos(a-.7),2)),col);
  }
 }
 ring(4.52,-.02,.011,.16);ring(4.44,-.02,.007,.075);
 ring(4.52,.48,.012,.26);ring(4.44,.48,.009,.14);
 for(let j=1;j<7;j++)ring(4.50,j*.075,.012,.014);
 const plate=new SplatMesh({packedSplats:vessel,raycastable:false});await plate.initialized;scene.add(plate);
 const plateCount=vessel.numSplats;vessel=new PackedSplats({maxSplats:4000});
 ring(4.30,.1435,.009,.025);ring(4.30,.039,.006,.012);
 const agar=new SplatMesh({packedSplats:vessel,raycastable:false});await agar.initialized;scene.add(agar);
 let seed=1017;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 const tissue=new PackedSplats({maxSplats:10000});
 const tissueSamples=new Float32Array(10000*16),tissueSurface=new Float32Array(7700*4);
  
  
 for(let i=0;i<10000;i++){
  const angle=rand()*Math.PI*2,r=Math.sqrt(rand());
  const rim=1+.13*Math.sin(angle*3+.4)+.075*Math.cos(angle*7)+.032*Math.sin(angle*19);
  const x=.205*r*rim*Math.cos(angle)+.027*r*r*Math.sin(angle*2);
  const y=.045+.295*r*rim*Math.sin(angle);
  const grain=Math.sin(x*270+5*Math.sin(y*27)+2*Math.sin(x*83+y*44));
  const height=.10*Math.pow(1-r*r,.55)*(1+.15*Math.sin(y*24+x*12));
  const top=.155+height+.0015*grain;
  const surface=i<7700;
  c.set(x,y,surface?top:.15+rand()*height);
  s.set(.0025+rand()*.002,.007+rand()*.006,.0025+rand()*.002);
  q.setFromAxisAngle(zAxis,.17*Math.sin(y*16)+.12*(rand()-.5));
  const shade=(surface?.60:.40)+.028*grain+.035*Math.sin(x*32+y*19)+.055*(rand()-.5);
  col.setRGB(shade,shade*(surface?.94:.88),shade*(surface?.81:.69));
  tissue.pushSplat(c,s,q,surface?.70:.60,col);
  tissueSamples.set([...c.toArray(),...s.toArray(),...q.toArray(),...col.toArray(),surface?.70:.60,0,0],i*16);
  if(surface)tissueSurface.set([x,y,top,0],i*4);
 }
 let inoculum=new SplatMesh({packedSplats:tissue,raycastable:false}),tissueRenderer;await inoculum.initialized;scene.add(inoculum);
 const drops=[];
 for(const def of source.drops){
  const packed=new PackedSplats({maxSplats:361});
  for(let i=0;i<360;i++){
   const h=1-2*(i+.5)/360,a=i*2.399963229728653,xy=Math.sqrt(1-h*h);
   c.set(xy*Math.cos(a)*def.radius,xy*Math.sin(a)*def.radius*.93,h*def.radius*.82);
   s.set(def.radius*.13,def.radius*.13,def.radius*.025);
   q.setFromUnitVectors(zAxis,c.clone().normalize());
   const light=.48+.30*Math.max(0,h);
   col.setRGB(light,light*.87,light*.57);
   packed.pushSplat(c,s,q,.075,col);
  }
  c.set(-def.radius*.28,-def.radius*.35,def.radius*.70);s.set(def.radius*.14,def.radius*.08,def.radius*.05);q.identity();col.setRGB(.85,.83,.73);
  packed.pushSplat(c,s,q,.40,col);
  const mesh=new SplatMesh({packedSplats:packed,raycastable:false});await mesh.initialized;
  mesh.position.fromArray(def.center);scene.add(mesh);drops.push({mesh,def});
 }
 return {count:plateCount+vessel.numSplats+tissue.numSplats+722,update(growth,showDrops){
  for(const {mesh,def} of drops){const f=clamp((growth-def.birth)/def.duration);mesh.visible=showDrops&&f>0;mesh.scale.setScalar(Math.max(.0001,f));}
 },plate,agar,get inoculum(){return inoculum;},tissueSurface,
 attachContamination(competition){
  const original=inoculum;tissueRenderer=createGpuTissue(scene,tissueSamples,competition);inoculum=tissueRenderer.mesh;
  inoculum.visible=original.visible;scene.remove(original);original.dispose();
 },
 updateContamination(){tissueRenderer?.update();}};
}
