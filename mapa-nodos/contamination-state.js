import {createContaminationSession} from './contamination-session.js';
import {PROJECT} from './project-config.js';
 
 
const projectId=PROJECT.contaminationId;
let storage;try{storage=sessionStorage;}catch{}
const session=createContaminationSession(storage,projectId);
export const getContamination=session.get;
export const setContamination=session.set;
export const subscribeContamination=session.subscribe;
if(typeof window!=='undefined')window.addEventListener('storage',event=>{if(event.key===session.key){try{setContamination(JSON.parse(event.newValue||'{}'));}catch{}}});
