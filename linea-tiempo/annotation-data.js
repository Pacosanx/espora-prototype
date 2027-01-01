import {timeAtDay,record,DAY_SPAN,LAST_DAY,scenarioDay,onScenarioChange,DAYS} from '../cultivation-scenario.js';
 
 
 
const hourDay=(day,hour='00:00')=>day+Number(hour.split(':')[0])/24+Number(hour.split(':')[1])/1440;
const at=(day,hour)=>timeAtDay(Math.min(LAST_DAY,scenarioDay(hourDay(day,hour))));
const event=(id,day,hour,label,category,series,nodeId)=>({id,kind:'event',time:at(day,hour),label,category,series,nodeId});
const observation=(id,day,hour,label,category,value,nodeId,location,scopeSeries)=>({id,kind:'observation',time:at(day,hour),label,category,value,nodeId,location,scopeSeries});
const milestone=(id,key,series)=>({...record(key),id,kind:'event',markerId:key,series});
export let FIRST_PRIMORDIA=record('primordia');
export const GRAPH_ANNOTATIONS={humidity:{},temperature:{}};
function build(){
 FIRST_PRIMORDIA=record('primordia');
 const fruitingStart=record('fruiting').at;
  
 const uses=Array.from({length:Math.max(0,Math.ceil((LAST_DAY-fruitingStart)*3))},(_,i)=>({id:`humidification-use-${i}`,kind:'usage',time:timeAtDay(fruitingStart+i/3),label:'Uso del control de humedad',nodeId:'humid2',series:1,dose:'3,5 ml por ciclo · ambiente de fructificación'}));
 Object.assign(GRAPH_ANNOTATIONS.humidity,{initialView:[0,100],target:{min:85,max:95,unit:'% HR',name:'Fructificación',label:'AMBIENTE 1 · fructificación',series:2,nodeId:null,start:record('fruiting').time,end:1},records:[
  milestone('humidity-bulk-inoculation','bulk-inoculation',3),milestone('humidity-fruiting','fruiting',2),milestone('humidity-primordia','primordia',3),milestone('humidity-adult','adult',3),
  event('humidity-frequency',52,'08:00','Ajuste de frecuencia · fructificación','cyan',1,'humid2'),
  observation('humidity-local-air',48,'11:15','Lectura local de humedad ambiental','pink',94,null,{frame:'AMBIENTE 1 · fructificación',x:12,y:8,z:30,unit:'cm'},2),
  observation('humidity-local-setas',53,'09:40','Microclima entre las setas','green',96,'mushrooms',{frame:'SETAS · Sustrato 3',x:4,y:2,z:6,unit:'cm'},3),...uses]});
 Object.assign(GRAPH_ANNOTATIONS.temperature,{initialView:[14,27],target:{min:18,max:20,unit:'°C',name:'Fructificación de Sustrato 3',label:'SUSTRATO 3 · fructificación',series:1,nodeId:'substrate3',start:record('fruiting').time,end:1},records:[
  milestone('temperature-bulk-inoculation','bulk-inoculation',1),milestone('temperature-fruiting','fruiting',1),milestone('temperature-primordia','primordia',1),milestone('temperature-adult','adult',1),
  milestone('temperature-plate-primordia','plate-primordia',0),
  event('temperature-air',52,'14:00','Cambio de ventilación · fructificación','pink',1,'substrate3'),
  observation('temperature-local-air',9,'11:15','Lectura local de temperatura en placa','pink',24,'petri',{frame:'PLACA PETRI',x:12,y:8,z:0,unit:'mm'},0),
  observation('temperature-local-setas',53,'09:40','Temperatura del sombrero','green',19.4,'mushrooms',{frame:'SETAS · Sustrato 3',x:4,y:2,z:6,unit:'cm'},1),
  ...[47,50,54,58].map(day=>({id:`ventilation-use-${day}`,kind:'usage',time:at(day,'14:00'),label:'Uso de ventilación · fructificación',nodeId:'substrate3',series:1,dose:'Ciclo ilustrativo'}))]});
 GRAPH_ANNOTATIONS.humidity.targets=[{min:60,max:75,unit:'% HR',name:'Incubación del spawn',label:'HUMID. 1 · ambiente exterior de incubación',series:0,nodeId:'humid1',start:timeAtDay(DAYS.grain),end:timeAtDay(Math.min(LAST_DAY,DAYS.spawnReady))},GRAPH_ANNOTATIONS.humidity.target];
 GRAPH_ANNOTATIONS.temperature.targets=[{min:23,max:25,unit:'°C',name:'Incubación de Sustrato 3',label:'SUSTRATO 3 · incubación',series:1,nodeId:'substrate3',start:record('bulk-inoculation').time,end:record('fruiting').time},GRAPH_ANNOTATIONS.temperature.target];
}
build();
onScenarioChange(build);
export {DAY_SPAN};
