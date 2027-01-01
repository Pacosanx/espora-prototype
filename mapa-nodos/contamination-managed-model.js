import {createCompetition} from './contamination-model.js';
import {normalizeManagement,exposureFor,interventionAt} from './contamination-management.js';
export function createManagedCompetition(reference,value){
 const config=normalizeManagement(value),base=createCompetition(reference,exposureFor(config));
 const discarded=config.interventions.find(e=>e.action==='discard')?.day;
 const effectiveDay=day=>discarded!==undefined?Math.min(day,discarded):day;
 function frameAt(day){
  const frame=base.frameAt(effectiveDay(day)),action=interventionAt(config,day);
  return {...frame,readings:{...frame.readings,state:action==='discard'?'Cultivo descartado':frame.readings.moldArea===0?'Sin evidencia visible':frame.readings.state,handling:action==='discard'?'Descartada · registro final':action==='isolate'?'Aislada · el moho continúa':'En observación',action,detected:frame.readings.moldArea>0,trial:config.trial}};
 }
 return {...base,config,effectiveDay,frameAt,activeAt:day=>base.activeAt(effectiveDay(day)),sampleWorld(x,y,day){return base.sampleWorld(x,y,effectiveDay(day));}};
}
