 
 
import {HORAS,etiquetaHora,lecturaEn} from '/espora-prototype/mapa-nodos/velo-model.js';
import {veloAmbiente,veloRespuesta,veloFieldsIniciales,veloConjunto,veloConjuntoEn} from '/espora-prototype/mapa-nodos/velo-project.js';
const PASOS=480;
const row=(id,name,unit,range,step,series,precision=1)=>({id,name,unit,range,step,precision,source:'56671',series:series.map(([label,origin,type='green'],i)=>({label,origin,type,sourceIndex:i,values:[]}))});
export const veloPresentation={duration:24000,hours:HORAS,label:etiquetaHora,parameters:[
 row('temperature','Temperatura','°C',[10,35],1,[['TEMPERATURA','vn-temperature','pink']]),
 row('humidity','Humedad','%',[30,100],5,[['HUMEDAD RELATIVA','vn-humidity','pink'],['SUELO 1','vn-soil','pink']],0),
 row('light','Luz','lx',[0,1000],50,[['LUZ','vn-light','pink']],0),
 row('co2','Cons. CO₂','ppm',[0,3000],100,[['CO₂','vn-co2','pink']],0),
 row('volva','Apertura de la volva','%',[0,100],5,[['VOLVA 1','vn-volva']],0),
 row('fruits','Cuerpos fructíferos','setas',[0,10],1,[['PRIMORDIO 1','vn-primordium'],['SETA 1','vn-seta']],0),
 row('height','Altura total','mm',[0,300],5,[['SETA 1','vn-seta']]),
 row('stem-height','Longitud de tallo','mm',[0,300],5,[['SETA 1','vn-seta']]),
 row('cap-width','Diámetro de sombrero','mm',[0,60],1,[['SETA 1','vn-seta']]),
 row('veil-width','Ancho del velo','mm',[0,180],5,[['INDUSIO 1','vn-indusium']])
]};
const serie=(id,i=0)=>veloPresentation.parameters.find(p=>p.id===id).series[i];
const numero=text=>{const m=String(text??'').replace(',','.').match(/-?\d+(?:\.\d+)?/);return m?Number(m[0]):null;};
let firma='';
 
export function setVeloCurves({fields=veloFieldsIniciales(),links,muestras}={}){
 const ambiente=veloAmbiente(fields,links),respuesta=veloRespuesta(fields,links),suelo=numero(fields['vn-soil-casing-2']),conjunto=veloConjunto(fields,links);
 const clave=JSON.stringify([ambiente,respuesta,suelo,conjunto.total,muestras?.length||0]);if(clave===firma)return false;firma=clave;
 const fija=v=>Number.isFinite(v)?[{time:0,value:v},{time:1,value:v}]:[];
 serie('temperature').values=fija(ambiente.temperature);serie('humidity').values=fija(ambiente.humidity);serie('humidity',1).values=fija(suelo);
 serie('light').values=fija(ambiente.light);serie('co2').values=fija(ambiente.co2);
 const puntos=Array.from({length:PASOS+1},(_,i)=>i/PASOS).map(t=>[t,lecturaEn(t,respuesta,muestras)]);
 for(const [id,key] of [['volva','apertura'],['height','altura'],['stem-height','pie'],['cap-width','sombrero'],['veil-width','ancho']])serie(id).values=puntos.filter(([,l])=>Number.isFinite(l[key])).map(([time,l])=>({time,value:l[key]}));
  
 serie('fruits').values=fija(conjunto.total);serie('fruits',1).values=puntos.map(([time])=>({time,value:veloConjuntoEn(time,conjunto).emergidos}));
 return true;
}
setVeloCurves();
