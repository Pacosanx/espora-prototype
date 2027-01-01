 
 
import {FIRST_DAY,LAST_DAY} from '../calendar.js';
const DEFINITIONS=[
  {id:'temperature',name:'Temperatura',unit:'°C',range:[0,40],step:1},
  {id:'humidity',name:'Humedad',unit:'%',range:[0,100],step:5},
  {id:'ph',name:'pH',unit:'pH',range:[0,14],step:.5},
  {id:'light',name:'Luz',unit:'lx',range:[0,2000],step:100},
  {id:'pressure',name:'P. atmosférica',unit:'hPa',range:[900,1100],step:5},
  {id:'co2',name:'Cons. CO₂',unit:'ppm',range:[0,5000],step:100},
  {id:'o2',name:'Cons. O₂',unit:'%',range:[0,30],step:1},
   
  {id:'growth',name:'Crec. del micelio',unit:'×',range:[0,2],step:.05},
   
  {id:'mushrooms',name:'Cant. de setas',unit:'setas',range:[0,30],step:1}
];
 
const PRECISION={humidity:0,light:0,co2:0,mushrooms:0,growth:2};
const timeAtDay=day=>Math.max(0,Math.min(1,(day-FIRST_DAY)/(LAST_DAY-FIRST_DAY)));
 
function segment({value,startDay,durationDays}){
  const start=Number.isFinite(startDay)?timeAtDay(startDay):0;
  const end=Number.isFinite(durationDays)&&durationDays>0?timeAtDay((Number.isFinite(startDay)?startDay:FIRST_DAY)+durationDays):1;
  return [{time:start,value},{time:Math.max(start+.001,end),value}];
}
export const newPresentation={duration:60000,clock:'days',label:t=>Math.round(t*100)+' %',parameters:[]};
let signature='',lastValues='';
 
 
export function setNewSources(sources=[]){
  const parameters=DEFINITIONS.map(definition=>({
    ...definition,precision:PRECISION[definition.id]??1,source:'56671',
    series:sources.filter(source=>source.parameter===definition.id).map((source,index)=>({
      label:String(source.title).toLocaleUpperCase('es'),origin:source.nodeId,sourceIndex:index,type:'pink',
      values:segment(source)
    }))
  })).filter(parameter=>parameter.series.length);
  const nextSignature=JSON.stringify(parameters.map(p=>[p.id,p.series.map(s=>s.origin)]));
  const valuesKey=JSON.stringify(parameters.map(p=>p.series.map(s=>s.values)));
  if(nextSignature!==signature){
    signature=nextSignature;lastValues=valuesKey;newPresentation.parameters=parameters;
    return 'structure';
  }
  if(valuesKey===lastValues)return null;
   
  lastValues=valuesKey;
  parameters.forEach((parameter,i)=>parameter.series.forEach((series,j)=>{newPresentation.parameters[i].series[j].values=series.values;}));
  return 'values';
}
