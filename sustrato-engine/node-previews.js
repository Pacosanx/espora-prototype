import * as THREE from 'three';
import {frameSubstrateCamera} from './substrate-camera.js';

 
export function createNodePreviewCapture({renderer,scene,groups,materials,cutUniform,myceliumUniform,condensationUniform,prepare,openingReference}){
 const camera=new THREE.PerspectiveCamera(37,4/3,.02,200);camera.up.set(0,0,1);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
 const context=canvas.getContext('2d');
 function image(){renderer.render(scene,camera);context.drawImage(renderer.domElement,0,0,512,384);return canvas.toDataURL('image/jpeg',.88);}
 return ({fruitVisible,inoculated,openingGuide})=>{
  const restoreGeometry=prepare();
  const visibility=new Map(scene.children.map(child=>[child,child.visible]));
  const styles=[...materials,...(openingGuide?[openingGuide.material]:[])].map(material=>({material,clippingPlanes:material.clippingPlanes,wireframe:material.wireframe}));
  const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio(),clear=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
  const oldCut=cutUniform.value,oldMycelium=myceliumUniform.value,oldCondensation=condensationUniform.value;
  try{
   renderer.setPixelRatio(1);renderer.setSize(512,384,false);renderer.setClearColor(0x040506,1);
   cutUniform.value=0;myceliumUniform.value=1;condensationUniform.value=0;
   for(const {material} of styles){material.clippingPlanes=null;material.wireframe=false;}
   for(const child of scene.children)child.visible=Boolean(child.isLight);
   for(const [key,group] of Object.entries(groups))group.visible=key==='fungus'?fruitVisible:key==='spawn'?inoculated:true;
   if(openingGuide)openingGuide.visible=true;
   frameSubstrateCamera(camera,new THREE.Box3().setFromObject(groups.bag),openingReference.angle);
   const substrate=image();
   return {substrate};
  }finally{
   for(const [child,visible] of visibility)child.visible=visible;
   for(const {material,clippingPlanes,wireframe} of styles){material.clippingPlanes=clippingPlanes;material.wireframe=wireframe;}
   cutUniform.value=oldCut;myceliumUniform.value=oldMycelium;condensationUniform.value=oldCondensation;
   restoreGeometry?.();
   renderer.setPixelRatio(ratio);renderer.setSize(Math.max(1,size.x),Math.max(1,size.y),false);renderer.setClearColor(clear,alpha);
  }
 };
}
