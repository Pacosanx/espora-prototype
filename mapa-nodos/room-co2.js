 
 
 
 
 
import {EMISION_CO2_SUSTRATO,DENSIDAD_CO2,AIRE_EXTERIOR} from './base-de-datos/componentes.js';

function tasa(etapa,temperatura){
 if(etapa==='fructificacion'){
  const puntos=EMISION_CO2_SUSTRATO.fructificacion.valor.puntos,t=Number.isFinite(temperatura)?temperatura:21;
  const fuera=t<puntos[0][0]||t>puntos.at(-1)[0],tt=Math.max(puntos[0][0],Math.min(puntos.at(-1)[0],t));
  for(let i=1;i<puntos.length;i++)if(tt<=puntos[i][0]){const [a,av]=puntos[i-1],[b,bv]=puntos[i];return {valor:av+(bv-av)*(tt-a)/(b-a),fuera,rango:'18–24 °C',sinTemperatura:!Number.isFinite(temperatura)};}
 }
 const inc=EMISION_CO2_SUSTRATO.incubacion.valor;
 return {valor:inc.ugPorSegKg,fuera:Number.isFinite(temperatura)&&(temperatura<inc.tMin||temperatura>inc.tMax),rango:`${inc.tMin}–${inc.tMax} °C`,sinTemperatura:false};
}

export function roomCO2({masaKg,etapa='incubacion',temperatura,caudalM3h,exteriorPpm=AIRE_EXTERIOR.valor.co2Ppm}={}){
 if(!(masaKg>0))return null;
 const r=tasa(etapa,temperatura);
 const gramosHora=r.valor*1e-6*masaKg*3600,litrosHora=gramosHora/DENSIDAD_CO2.valor;
 const base={produccionLh:litrosHora,tasa:r.valor,etapa,origen:'estimado',fuera:r.fuera,rango:r.rango};
 if(!(caudalM3h>0))return {...base,ppm:null};
  
 return {...base,ppm:exteriorPpm+litrosHora*1000/caudalM3h};
}

const num=(v,d=0)=>v.toLocaleString('es-AR',{maximumFractionDigits:d,minimumFractionDigits:d,useGrouping:false});
export function roomCO2Text(result,masaKg){
 if(!result)return null;
 const etapa=result.etapa==='fructificacion'?'fructificación':'incubación';
 const aviso=result.fuera?` La tasa publicada vale para ${result.rango}.`:'';
 if(result.ppm===null)return `Sustrato (${num(masaKg,1)} kg en ${etapa}) produce ≈ ${num(result.produccionLh,1)} L de CO₂ por hora · estimado.${aviso}`;
 return `CO₂ estimado con este caudal: ≈ ${num(result.ppm)} ppm (${num(masaKg,1)} kg en ${etapa}, ${num(result.produccionLh,1)} L/h) · estimado.${aviso}`;
}
