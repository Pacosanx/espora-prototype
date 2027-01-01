 
 
import {AGUAS} from './base-de-datos/componentes.js';
import {toNumber} from './medium-model.js';
const comma=(value,decimals)=>value.toFixed(decimals).replace('.',',');

export function waterProperties({type,measuredPH,measuredEC}={}){
 const data=AGUAS[type]||null;
 const ph=toNumber(measuredPH),ec=toNumber(measuredEC);
 const pH=Number.isFinite(ph)&&ph>0&&ph<=14?{value:ph,origen:'medicion',detalle:'pH medido con pH-metro'}
  :data?.ph?{value:data.ph.valor,origen:data.ph.origen,min:data.ph.min,max:data.ph.max,detalle:data.ph.fuente}:null;
 const conductivity=Number.isFinite(ec)&&ec>=0?{value:ec,origen:'medicion',detalle:'Conductividad medida'}
  :data?.conductividad?{value:data.conductividad.valor,origen:data.conductividad.origen,cota:data.conductividad.cota,detalle:data.conductividad.fuente}:null;
 return {ph:pH,conductivity,nota:data?.nota||''};
}
export const formatWaterPH=reading=>reading?comma(reading.value,1):'—';
export const formatConductivity=reading=>reading?`${reading.cota==='max'?'≤ ':''}${comma(reading.value,reading.value<10?1:0)} µS/cm`:'—';
