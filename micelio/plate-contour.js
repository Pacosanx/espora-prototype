import {colonizationAt,smooth,AGAR_RADIUS,thermalTime} from './lifecycle.js';
import {ACTIVE_RETENTION,retentionAt} from './active-area.js';
 
 
export function contourOf(data,time,competition,target=new Float32Array(data.bins)){
 const g=colonizationAt(thermalTime(competition?.effectiveTime(time)??time)),frame=g*(data.frames-1),a=Math.floor(frame),b=Math.min(data.frames-1,a+1),u=frame-a;
  
 const margin=smooth(.82,1,g);
 for(let i=0;i<data.bins;i++){
  const r=data.radii[a][i]+(data.radii[b][i]-data.radii[a][i])*u;target[i]=r+(AGAR_RADIUS-r)*margin;
 }
 return target;
}
 
export function heatActivity(competition,time){
 if(!competition?.activeAt(time))return null;
 const {model}=competition,frame=competition.frameAt(time);
 return (x,y)=>smooth(ACTIVE_RETENTION/2,ACTIVE_RETENTION*1.5,retentionAt(model,frame,x,y));
}
