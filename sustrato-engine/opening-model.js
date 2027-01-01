import {BAG_SCALE,MM_PER_UNIT} from './calibration.js';

export const DEFAULT_FRUITING_OPENING=Object.freeze({enabled:true,height:.6556354525133169,angle:0,sizeMm:30});
 
 
export const CLUSTER_ROOT_SPREAD=.48;
const finite=(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback;
const bound=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));

 
export function normalizeFruitingOpening(config={}){
 const height=bound(finite(config.height,DEFAULT_FRUITING_OPENING.height),.15,.83);
 const angle=finite(config.angle,0);
 return {enabled:config.enabled===undefined?true:Boolean(config.enabled),height,angle:((angle%360)+360)%360,sizeMm:bound(finite(config.sizeMm,DEFAULT_FRUITING_OPENING.sizeMm),10,100)};
}

export function openingReference(roots){
 const center=[0,0,0];
 for(const p of roots)for(let axis=0;axis<3;axis++)center[axis]+=p[axis]/roots.length;
 return {center,angle:Math.atan2(center[1],center[0])};
}

export function rigidOpeningPlacement(reference,target,angle){
 const radians=angle*Math.PI/180;
 return {source:[...reference.center],target:[...target],cos:Math.cos(radians),sin:Math.sin(radians)};
}

 
export function isNativeOpeningPosition(config){
 const angle=((config.angle%360)+360)%360;
 return Math.abs(config.height-DEFAULT_FRUITING_OPENING.height)<1e-6&&(angle<1e-6||360-angle<1e-6);
}

export function openingConfigFromPoint(reference,point,config=DEFAULT_FRUITING_OPENING){
 if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return null;
 const height=(point[2]/BAG_SCALE+2.15)/3.2;
 if(height<.15||height>.83)return null;
 return normalizeFruitingOpening({...config,height,angle:(Math.atan2(point[1],point[0])-reference.angle)*180/Math.PI});
}

 
 
export function attachedOpeningPlacement(reference,roots,target,angle,project,depths,sizeMm=DEFAULT_FRUITING_OPENING.sizeMm){
 const coarse=rigidOpeningPlacement(reference,target,angle);
  
  
 const spread=CLUSTER_ROOT_SPREAD*Math.min(1,normalizeFruitingOpening({sizeMm}).sizeMm/30);
 return {owners:roots.map((root,owner)=>{
  const proposed=root.map((value,axis)=>reference.center[axis]+(value-reference.center[axis])*spread);applyOpeningPlacement(proposed,coarse);
  const surface=project(proposed);
  if(!surface)throw new Error('No se encontró superficie para la base de la seta');
  const depth=depths?.[owner]??5/MM_PER_UNIT;
  const attached=surface.point.map((value,axis)=>value-surface.normal[axis]*depth);
  return rigidOpeningPlacement({center:root},attached,angle);
 })};
}

 
 
export function applyOpeningPlacement(positions,placement,owners){
 if(placement.owners&&(!owners||owners.length*3!==positions.length))throw new Error('Identidades necesarias para ubicar las bases');
 for(let i=0;i<positions.length;i+=3){
  const {source,target,cos,sin}=placement.owners?placement.owners[owners[i/3]]:placement;
  const x=positions[i]-source[0],y=positions[i+1]-source[1];
  positions[i]=target[0]+cos*x-sin*y;
  positions[i+1]=target[1]+sin*x+cos*y;
  positions[i+2]+=target[2]-source[2];
 }
 return positions;
}

export function openingRadius(config){return config.sizeMm/(2*MM_PER_UNIT);}
