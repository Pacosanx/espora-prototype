 
import {EXPOSICION_CONTAMINACION} from './base-de-datos/componentes.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DEFAULT_CONDITIONS=Object.freeze({workspace:'flow',seconds:30,tool:'sterile'});
export const VIDEO_SCENARIO='po-w-2024-video-v1';
 
export const VIDEO_FOCUS=Object.freeze({load:.6884349199257851,day:15+8/24,xMm:-24,yMm:15,speed:6});
export const isVideoScenario=value=>value?.scenario===VIDEO_SCENARIO;
export function normalizeConditions(value={},fallback=DEFAULT_CONDITIONS){
 return {workspace:['flow','box','bench'].includes(value.workspace)?value.workspace:fallback.workspace,seconds:clamp(Number.isFinite(Number(value.seconds))?Number(value.seconds):fallback.seconds,5,600),tool:['sterile','unsterile'].includes(value.tool)?value.tool:fallback.tool};
}
export function normalizeManagement(value={}){
 const conditions=normalizeConditions(value.conditions),draft=normalizeConditions(value.draft,conditions);
 const interventions=(Array.isArray(value.interventions)?value.interventions:[]).filter(e=>['isolate','discard'].includes(e.action)&&Number.isFinite(e.day)&&e.day>=1&&e.day<=365).sort((a,b)=>a.day-b.day).map(e=>({action:e.action,day:e.day}));
 const history=(Array.isArray(value.history)?value.history:[]).slice(-10).map(e=>({trial:Math.max(1,Number(e.trial)||1),conditions:normalizeConditions(e.conditions),...(isVideoScenario(e)?{scenario:VIDEO_SCENARIO}:{}),interventions:Array.isArray(e.interventions)?e.interventions.filter(a=>['isolate','discard'].includes(a.action)).map(a=>({action:a.action,day:Number(a.day)||1})):[]}));
 return {trial:Math.max(1,Math.floor(Number(value.trial)||1)),conditions,draft,interventions,history,...(isVideoScenario(value)?{scenario:VIDEO_SCENARIO}:{})};
}
export const normalizeProjectManagement=value=>normalizeManagement({...value,scenario:VIDEO_SCENARIO});
export function exposureFor(value){
 const config=normalizeManagement(value),c=config.conditions;
 if(isVideoScenario(config))return {...VIDEO_FOCUS};
  
 const e=EXPOSICION_CONTAMINACION.valor;
 const exposure=1-Math.exp(-(e.tasaPorMinuto[c.workspace]*c.seconds/60+(c.tool==='unsterile'?e.herramientaSinEsterilizar:0)));
 return {load:exposure>e.umbral?e.cargaBase+e.cargaPendiente*exposure:0,day:15+8/24,xMm:-24,yMm:15,speed:6};
}
export function startTrial(value){const c=normalizeManagement(value);return normalizeManagement({...c,trial:c.trial+1,conditions:c.draft,interventions:[],history:[...c.history,{trial:c.trial,conditions:c.conditions,interventions:c.interventions,...(isVideoScenario(c)?{scenario:VIDEO_SCENARIO}:{})}]});}
export function interventionAt(value,day){return normalizeManagement(value).interventions.filter(e=>e.day<=day+1e-9).at(-1)?.action||'observe';}
export function recordIntervention(value,action,day,detected){
 const c=normalizeManagement(value),last=c.interventions.at(-1);
 if(!detected||!['isolate','discard'].includes(action)||day<(last?.day||1)||last?.action==='discard'||last?.action===action)return c;
 return normalizeManagement({...c,interventions:[...c.interventions,{action,day}]});
}
export const WORKSPACE_LABELS={flow:'Flujo laminar',box:'Caja de aire quieto',bench:'Mesa sin protección de aire'};
