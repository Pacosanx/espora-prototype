 
 
 
 
 
 
 
 
export const FIRST_DAY=1,FOLLOW_UP_DAYS=3.5,MAX_DAYS=365;
export let LAST_DAY=60,DAY_SPAN=LAST_DAY-FIRST_DAY;
import {DURACIONES_REFERENCIA} from './base-de-datos/componentes.js';
import {plateGrowthAtDay,plateColonizedDay,setPlateLag,onPlateLag,plateLag} from './plate-growth.js';
import {plateSurfaceAt} from './plate-heat.js';
export * from './plate-growth.js';
export const clamp=value=>Math.max(0,Math.min(1,Number(value)||0));
export const dayAtTime=time=>FIRST_DAY+clamp(time)*DAY_SPAN;
export const timeAtDay=day=>clamp((day-FIRST_DAY)/DAY_SPAN);
const hourDay=(day,hour='00:00')=>day+Number(hour.split(':')[0])/24+Number(hour.split(':')[1])/1440;
 
 
 
 
export const REFERENCE_DURATIONS=Object.freeze(Object.fromEntries(Object.entries(DURACIONES_REFERENCIA).map(([name,item])=>[name,item.valor])));
 
 
const REFERENCE_CONDITIONS=Object.freeze({plateRate:1,spawnRate:1,bulkRate:1,fruitRate:1});
let conditions={...REFERENCE_CONDITIONS};
const ACTIONS=[
 {id:'plate-inoculation',day:1,hour:'00:00',label:'Inoculación de la placa · tejido → agar',nodeId:'petri',category:'cyan'},
 {id:'extraction',day:15,hour:'08:00',label:'Extracción 1 · fragmento de la placa',nodeId:'extraction',category:'cyan'},
 {id:'grain-inoculation',day:15,hour:'09:00',label:'Inoculación 1 · placa → grano',nodeId:'inoculation1',category:'cyan'},
  
 {id:'plate-contamination',day:24,hour:'00:00',label:'Observación de contaminación · placa',nodeId:'contamination',category:'pink'}
];
const decorate=r=>Object.freeze({...r,at:r.at??hourDay(r.day,r.hour),time:timeAtDay(r.at??hourDay(r.day,r.hour)),file:r.category==='cyan'?'a040d.svg':r.category==='pink'?'d2fff.svg':'d50a5.svg',color:r.category==='cyan'?'#009DFE':r.category==='pink'?'#CF2DF7':'#D4FE00'});
const clockOf=at=>{const day=Math.floor(at+1e-9),minutes=Math.round((at-day)*1440);return {day,hour:`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`};};
const derived=(id,at,label,nodeId,category)=>({id,...clockOf(at),at,label,nodeId,category,derived:true});
export let RECORDS=[],DAYS={},FRUITING_DAY=50,adultDay=56.5;
const scenarioListeners=new Set();
 
 
 
 
let stages=null;
 
 
 
let dates={};
const DATE_KEYS=['inoculation','inoculationBulk','fruiting','harvest'];
const cleanDates=value=>Object.fromEntries(DATE_KEYS.filter(k=>Number.isFinite(value?.[k])&&value[k]>=FIRST_DAY&&value[k]<=MAX_DAYS).map(k=>[k,value[k]]));
 
export function dayFromText(text){
 const value=String(text??'').trim();if(!value)return null;
 const time=value.match(/(\d{1,2}):(\d{2})/),rest=time?value.replace(time[0],''):value;
 const day=rest.replace(',','.').match(/\d+(?:\.\d+)?/);if(!day)return null;
 const at=Number(day[0])+(time?Number(time[1])/24+Number(time[2])/1440:0);
 return at>=FIRST_DAY&&at<=MAX_DAYS?at:null;
}
let ALL=[],SHOW_PLATE=true;
const STAGE_KEYS=['plate','extraction','inoculation','inoculationBulk','spawn','bulk','fruiting','primordia','mushroom','harvest'];
const cleanStages=value=>value&&typeof value==='object'?Object.fromEntries(STAGE_KEYS.map(k=>[k,typeof value[k]==='string'&&value[k]?value[k]:null])):null;
function build(){
 const r=conditions,span=(days,rate)=>rate>0?days/rate:Infinity,s=stages,T=REFERENCE_DURATIONS.transfer;
 const plateColonized=1+(plateColonizedDay()-1)/(r.plateRate||1);
 const fixed=s?dates:{};
  
 const inoculationOf=key=>!s?undefined:key==='bulk'&&s.spawn?fixed.inoculationBulk:(key==='grain')===!!s.spawn?fixed.inoculation:undefined;
 const extractionAt=s?plateColonized+T:hourDay(15,'08:00'),grainStart=s?inoculationOf('grain')??extractionAt+T:hourDay(15,'09:00');
 const spawnReady=grainStart+span(REFERENCE_DURATIONS.grain,r.spawnRate);
  
 const bulkStart=inoculationOf('bulk')??(s&&!s.spawn?extractionAt:spawnReady)+T;
 const bulkReady=bulkStart+span(REFERENCE_DURATIONS.bulk,r.bulkRate);
  
  
 const ready=s&&!s.bulk?spawnReady:bulkReady,fruiting=fixed.fruiting??ready+T;
 const own=(set,label,early,warning)=>set===undefined?label:`${label} · fecha del micólogo${early?` · ${warning}`:''}`;
 const primordia=fruiting+span(REFERENCE_DURATIONS.pins,r.fruitRate),adult=primordia+span(REFERENCE_DURATIONS.adult,r.fruitRate);
 const id=(key,fallback)=>s?s[key]:fallback;
 const actions=s?[
  {id:'plate-inoculation',day:1,hour:'00:00',label:'Inoculación de la placa',nodeId:s.plate,category:'cyan'},
  derived('extraction',extractionAt,'Extracción · fragmento de la placa completa',s.extraction,'cyan'),
  derived('grain-inoculation',grainStart,own(inoculationOf('grain'),'Inoculación · placa → Spawn',grainStart<extractionAt,'antes de la extracción'),s.inoculation||s.spawn,'cyan'),
   
  ACTIONS.find(a=>a.id==='plate-contamination')
 ]:ACTIONS;
 const list=[...actions,
  derived('plate-primordia',plateColonized+span(REFERENCE_DURATIONS.platePins,r.plateRate),'Primordios en placa · escenario de agar',id('plate','petri'),'green'),
  derived('spawn-ready',spawnReady,'Spawn colonizado · listo para transferir',id('spawn','spawn'),'green'),
  derived('bulk-inoculation',bulkStart,s?(s.spawn?own(inoculationOf('bulk'),'Inoculación · Spawn → Sustrato',bulkStart<spawnReady,'antes de que el Spawn esté listo'):own(inoculationOf('bulk'),'Inoculación · placa → Sustrato',bulkStart<extractionAt,'antes de la extracción')):'Inoculación 2 · spawn → Sustrato 3',s?(s.inoculationBulk||(s.spawn?s.bulk:s.inoculation)||s.bulk):'inoculation2','cyan'),
  derived('bulk-ready',bulkReady,s?'Sustrato · colonización completa':'Sustrato 3 · colonización completa',id('bulk','substrate3'),'green'),
  derived('fruiting',fruiting,s?own(fixed.fruiting,'Inicio de condiciones de fructificación',fruiting<ready,s.bulk?'antes de que el Sustrato esté colonizado':'antes de que el Spawn esté colonizado'):'Inicio de condiciones de fructificación',id('fruiting','substrate3'),'cyan'),
  derived('primordia',primordia,s?'Primeros primordios':'Primeros primordios · Sustrato 3',s?(s.primordia||s.fruiting):'primordia','green'),
  derived('adult',adult,'Setas adultas · referencia de cosecha',s?(s.mushroom||s.fruiting):'mushrooms','green'),
   
  ...(s&&s.harvest&&fixed.harvest!==undefined?[derived('harvest',fixed.harvest,own(fixed.harvest,'Cosecha',fixed.harvest<adult,'antes de que las setas sean adultas'),s.harvest,'cyan')]:[])
 ];
  
 const has=s?{plate:!!s.plate,extraction:!!(s.plate&&s.extraction),spawn:!!(s.plate&&s.extraction&&s.spawn)}:null;
 if(has){has.bulk=!!(has.extraction&&s.bulk);has.fruiting=!!(s.fruiting&&(has.bulk||has.spawn));}
 const shown=item=>!has||({'plate-inoculation':has.plate,'plate-primordia':has.plate&&!has.extraction,extraction:has.extraction,'grain-inoculation':has.spawn,'spawn-ready':has.spawn,'bulk-inoculation':has.bulk,'bulk-ready':has.bulk,fruiting:has.fruiting,primordia:has.fruiting,adult:has.fruiting,harvest:true})[item.id];
  
  
 const ats=list.map(item=>item.at??hourDay(item.day,item.hour));
 const reachable=ats.filter((at,i)=>shown(list[i])&&Number.isFinite(at)&&at<=MAX_DAYS);
 if(has?.plate)reachable.push(plateColonized);
  
 LAST_DAY=reachable.length?Math.min(MAX_DAYS,Math.ceil(Math.max(...reachable)+FOLLOW_UP_DAYS-1e-9)):60;DAY_SPAN=LAST_DAY-FIRST_DAY;
 ALL=Object.freeze(list.map((item,i)=>{const late=!(ats[i]<=LAST_DAY);return decorate({...item,...(late?{...clockOf(LAST_DAY),label:`${item.label} · no ocurre con estas condiciones`}:{}),outOfRange:late,at:late?LAST_DAY:ats[i]});}).sort((a,b)=>a.at-b.at));
 RECORDS=Object.freeze(ALL.filter(shown));
 SHOW_PLATE=!has||has.plate;
 DAYS=Object.freeze({plate:1,plateColonized,extraction:s?extractionAt:15,grain:s?grainStart:15,spawnReady,bulk:bulkStart,bulkReady,fruiting,primordia,adult});
 FRUITING_DAY=Math.min(primordia,LAST_DAY);adultDay=Math.min(adult,LAST_DAY);
}
 
function notify(previousSpan){for(const listener of scenarioListeners)listener(RECORDS,{previousSpan,span:DAY_SPAN});}
build();
 
export function setScenarioConditions(next={}){
 const clean=Object.fromEntries(Object.keys(REFERENCE_CONDITIONS).map(k=>[k,Number.isFinite(next[k])&&next[k]>=0?next[k]:1]));
 const lagChanged=Number.isFinite(next.lag)&&next.lag!==plateLag();
 const nextStages='stages' in next?cleanStages(next.stages):stages,stagesChanged=JSON.stringify(nextStages)!==JSON.stringify(stages);
 const nextDates='dates' in next?cleanDates(next.dates):dates,datesChanged=JSON.stringify(nextDates)!==JSON.stringify(dates);
 if(!lagChanged&&!stagesChanged&&!datesChanged&&Object.keys(clean).every(k=>clean[k]===conditions[k]))return false;
 conditions=clean;stages=nextStages;dates=nextDates;if(lagChanged)setPlateLag(next.lag);else{const previous=DAY_SPAN;build();notify(previous);}
 return true;
}
export const scenarioConditions=()=>({...conditions,lag:plateLag(),stages:stages&&{...stages},dates:{...dates}});
export const onScenarioChange=listener=>{scenarioListeners.add(listener);return()=>scenarioListeners.delete(listener);};
onPlateLag(()=>{const previous=DAY_SPAN;build();notify(previous);});
 
 
if(typeof window!=='undefined'){
 const apply=()=>{if(window.esporaEscenario)setScenarioConditions(window.esporaEscenario);};
 window.addEventListener('espora-escenario',apply);apply();
  
 const limits=()=>{if(typeof document==='undefined')return;for(const id of ['day-input','timeline-day','comparison-day','day-value'])document.getElementById(id)?.setAttribute('max',String(LAST_DAY));};
 onScenarioChange(limits);
 if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',limits);
}
 
export const record=id=>ALL.find(r=>r.id===id);
 
 
export function plateColonizedMarker(day=DAYS.plateColonized){
 const at=Math.max(FIRST_DAY,Math.min(LAST_DAY,day)),whole=Math.floor(at),minutes=Math.round((at-whole)*1440);
 const hour=`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
 return {id:'plate-colonized',day:whole,hour,label:'Placa completa · calculada con el inóculo y las condiciones',nodeId:stages?stages.plate:'petri',category:'green',derived:true,at,time:timeAtDay(at),file:'d50a5.svg',color:'#D4FE00'};
}
export const markers=()=>[...RECORDS.map(r=>({...r})),...(SHOW_PLATE?[plateColonizedMarker()]:[])].sort((a,b)=>a.time-b.time);
export const progressBetween=(day,start,end)=>clamp((day-start)/(end-start));
export const smoothProgress=(day,start,end)=>{const u=progressBetween(day,start,end);return u*u*(3-2*u);};
 
 
 
export function extractionSuccessAt(time){
  
  
 const colonized=DAYS.plateColonized,day=dayAtTime(time),points=[[DAYS.plate,0],[colonized,71.2]];
 for(const [at,value] of [[record('extraction').at,71.2],[record('plate-primordia').at,58],[record('plate-contamination').at,38],[LAST_DAY,12]])points.push([Math.max(at,points.at(-1)[0]+1e-6),value]);
 for(let i=1;i<points.length;i++){
  const [start,a]=points[i-1],[end,b]=points[i];
  if(day<=end)return Math.round((a+(b-a)*smoothProgress(day,start,end))*10)/10;
 }
 return points.at(-1)[1];
}
export function cultivationAt(time){
 const day=dayAtTime(time),grainStart=record('grain-inoculation').at,bulkStart=record('bulk-inoculation').at;
 const grain=smoothProgress(day,grainStart,record('spawn-ready').at),bulk=smoothProgress(day,bulkStart,record('bulk-ready').at);
 const fruiting=day>=record('fruiting').at,pins=day>=DAYS.primordia,adult=day>=adultDay;
 return {day,plate:plateGrowthAtDay(day),grain,bulk,fruiting,pins,adult,
  grainAge:day<grainStart?null:day-grainStart,bulkAge:day<bulkStart?null:day-bulkStart,pinAge:pins?day-DAYS.primordia:null,
  grainPhase:day<grainStart?'Grano preparado · pendiente de Inoculación 1':day<record('spawn-ready').at?'Colonización del grano':day<bulkStart?'Spawn listo para transferir':'Spawn transferido · cultivo de origen conservado',
  bulkPhase:day<bulkStart?'Paja preparada · pendiente de Inoculación 2':day<record('bulk-ready').at?'Colonización de Sustrato 3':!fruiting?'Colonizado · pendiente de fructificación':!pins?'Fructificación · sin primordios':!adult?'Primordios y desarrollo de setas':'Setas adultas · referencia de cosecha'};
}
export function nodeStart(id){return ({spawn:record('grain-inoculation').at,substrate3:record('bulk-inoculation').at,primordia:DAYS.primordia,mushrooms:DAYS.primordia,humidificationSmall:DAYS.grain,humidification:record('fruiting').at})[id]??FIRST_DAY;}
export function seriesWindow(parameter,index){
 const origins={temperature:['petri','substrate3','strain','spawn'],humidity:['humidificationSmall','humidification','environment','substrate3'],light:['spawn','strain','primordia','mushrooms'],pressure:['spawn','substrate3','mushrooms','petri'],co2:['spawn','substrate3','primordia','mushrooms'],o2:['spawn','substrate3','primordia','mushrooms'],ph:['nutrients','substrate1','humidification','substrate3']};
 return [timeAtDay(nodeStart(origins[parameter]?.[index])),parameter==='humidity'&&index===0?timeAtDay(DAYS.spawnReady):1];
}
 
 
 
const REFERENCE_ANCHORS=[1,15.375,hourDay(30,'08:00'),hourDay(30,'09:00'),hourDay(46,'08:00'),hourDay(46,'09:00'),50,56.5];
const currentAnchors=()=>[1,15.375,DAYS.spawnReady,DAYS.bulk,DAYS.bulkReady,DAYS.fruiting,DAYS.primordia,DAYS.adult].map(v=>Number.isFinite(v)?v:LAST_DAY+1000);
function mapBetween(day,from,to){
 if(day<=from[0])return to[0]+(day-from[0]);
 for(let i=1;i<from.length;i++)if(day<=from[i])return to[i-1]+(to[i]-to[i-1])*(day-from[i-1])/(from[i]-from[i-1]||1);
 return to.at(-1)+(day-from.at(-1));
}
export const scenarioDay=refDay=>mapBetween(refDay,REFERENCE_ANCHORS,currentAnchors());
export const referenceDay=day=>mapBetween(day,currentAnchors(),REFERENCE_ANCHORS);
 
const profileOverrides={};
export function setProfileOverrides(value={}){for(const key of Object.keys(profileOverrides))delete profileOverrides[key];Object.assign(profileOverrides,value);}
export const profileOverride=(parameter,index)=>{const value=profileOverrides[parameter]?.[index];return Number.isFinite(value)?value:undefined;};
export function profileValue(parameter,index,day){
 const knots=parameter==='temperature'?[
  null, 
  [[30.375,24],[38,25],[46.333333,24],[46.375,20],[50,18],[56.5,20],[60,20]],
  [[1,23],[60,23]],[[15.375,23],[23,24.5],[30.333333,23.5],[60,23]]
 ]:parameter==='humidity'?[
  [[15,65],[20,68],[25,66],[30,65]],[[46.375,90],[50,94],[56.5,90],[60,88]],
  [[1,68],[30,68],[46.333333,68],[46.375,90],[50,94],[56.5,90],[60,88]],
  [[30.375,65],[38,64],[46,63],[50,62],[56.5,61],[60,60]]
 ]:null;
 if(!knots)return null;
 const forced=profileOverrides[parameter]?.[index];
  
 if(parameter==='temperature'&&index===0)return plateSurfaceAt(day,forced);
 if(Number.isFinite(forced))return forced;
  
 day=referenceDay(day);
 const points=knots[index];if(day<=points[0][0])return points[0][1];
 for(let i=1;i<points.length;i++){const [a,av]=points[i-1],[b,bv]=points[i];if(day<=b)return av+(bv-av)*(day-a)/(b-a);}
 return points.at(-1)[1];
}
