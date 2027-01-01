 
 
 
 
 
import {grams} from './substrate-moisture.js';
const show=g=>g>=1000?{valor:(g/1000).toLocaleString('es-AR',{maximumFractionDigits:2,useGrouping:false}),unidad:'kg'}:{valor:g.toLocaleString('es-AR',{maximumFractionDigits:1,useGrouping:false}),unidad:'g'};
const conUnidad=text=>/\d/.test(String(text??''))&&!/[a-z]/i.test(String(text))?`${text} g`:text;
export const harvestGrams=text=>{const g=grams(conUnidad(text));return g!==null&&g>0?g:null;};

export function harvestReadings({masa,oleada,acumuladoG,sustratoCantidad}={}){
 const g=harvestGrams(masa);
 if(g===null)return {estado:'sin-masa',texto:'Cargá la «Masa cosechada» en las Propiedades de la Cosecha (por ejemplo «350 g»).',rendimiento:null,eficiencia:null};
 const fresh=show(g),total=show(Math.max(g,acumuladoG||0));
 const rendimiento={masa:fresh.valor,unidad:fresh.unidad,oleada:String(oleada??'').trim()||'—',acumulado:`${total.valor} ${total.unidad}`};
 const seco=/\bsec[oa]s?\b/i.test(String(sustratoCantidad??''))?grams(sustratoCantidad):null;
 if(sustratoCantidad===undefined)return {estado:'sin-sustrato',texto:'Para la eficiencia biológica, la Cosecha tiene que venir de un Sustrato (conexión aguas arriba).',rendimiento,eficiencia:null};
 if(!(seco>0))return {estado:'sin-masa-seca',texto:'Para la eficiencia biológica, indicá la cantidad del Sustrato en seco (p. ej. «1 kg seco»).',rendimiento,eficiencia:null};
 const be=g/seco*100,dry=show(seco);
 return {estado:'calculada',texto:'Eficiencia biológica = masa fresca / masa seca de sustrato × 100.',rendimiento,
  eficiencia:{fresca:`${fresh.valor} ${fresh.unidad}`,seca:`${dry.valor} ${dry.unidad}`,eficiencia:`${be.toFixed(1).replace('.',',')} %`,fuente:'Medición propia'}};
}
