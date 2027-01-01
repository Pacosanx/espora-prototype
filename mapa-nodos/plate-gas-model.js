 
 
 
 
 
 
import {PERMEABILIDAD_SELLADO,RESPIRACION_PLACA,GEOMETRIA_SELLADO,AIRE_EXTERIOR} from './base-de-datos/componentes.js';

export function plateGasBalance({diameterMm,heightMm,sealing}={}){
 const film=PERMEABILIDAD_SELLADO[sealing];
 if(!film)return {estimado:false,nota:sealing?`Sin dato de permeabilidad para «${sealing}»: medí el O₂ y el CO₂ dentro de la placa.`:'Elegí el sellado para estimar el intercambio.'};
 const G=GEOMETRIA_SELLADO.valor,R=RESPIRACION_PLACA.valor,A=AIRE_EXTERIOR.valor;
 if(!(diameterMm>0))return {estimado:false,nota:'Falta el tamaño de la placa.'};
 const areaBase=Math.PI*(diameterMm/20)**2;                          
 const bandArea=Math.PI*diameterMm*G.bandaMm/100/1e4;                
 const headspaceMl=areaBase*Math.max(0,(heightMm-G.profundidadAgarMm)/10);
 const produccion=R.co2MlPorCm2Dia*areaBase;                         
 const pO2out=A.o2Pct/100,pCO2out=A.co2Ppm/1e6;
 const kO2=film.valor.o2*bandArea,kCO2=film.valor.co2*bandArea;      
 const flujo=Math.min(produccion/R.cocienteRespiratorio,kO2*pO2out); 
 const o2=Math.max(0,(pO2out-flujo/kO2)*100),co2=(pCO2out+flujo*R.cocienteRespiratorio/kCO2)*1e6;
 return {estimado:true,o2:{value:o2,unit:'%'},co2:{value:co2,unit:'ppm'},flujoMlDia:flujo,produccionMlDia:produccion,headspaceMl,
  limitadoPorO2:flujo<produccion/R.cocienteRespiratorio,
  nota:'Estimado con la placa colonizada y solo con la película de Parafilm (sin fugas de la tapa): el CO₂ real es menor y el O₂ real mayor.'};
}
export const formatGas=(reading,decimals)=>`${reading.value.toFixed(decimals).replace('.',',')} ${reading.unit}`;
