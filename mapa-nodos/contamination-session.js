import {normalizeManagement,normalizeProjectManagement} from './contamination-management.js';

export function createContaminationSession(storage,projectId='PO-W-2024'){
 const demo=projectId==='PO-W-2024';
 const normalize=demo?normalizeProjectManagement:normalizeManagement;
 const key=demo?'espora:po-w-2024:contamination-video:v3':'espora:new:contamination-management:v2';
 let config=normalize();
 try{config=normalize(JSON.parse(storage?.getItem(key)||'{}'));}catch{}
 const listeners=new Set();
 return {key,get:()=>structuredClone(config),set(value){
  const next=normalize(value);if(JSON.stringify(next)===JSON.stringify(config))return;
  config=next;try{storage?.setItem(key,JSON.stringify(config));}catch{}
  for(const callback of listeners)callback(structuredClone(config));
 },subscribe(callback){listeners.add(callback);return()=>listeners.delete(callback);}};
}
