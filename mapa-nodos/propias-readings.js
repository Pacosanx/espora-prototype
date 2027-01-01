 
 
 
import {cultivationAt,dayFromText,timeAtDay,dayAtTime,markers,scenarioConditions} from './cultivation-scenario.js';
import {developmentReading} from './trace-readings.js';
import {modelFromFields,GROWTH_SOURCE} from './thermal-model.js';

const numero=text=>{const m=String(text??'').replace(/−/g,'-').replace(',','.').match(/-?\d+(?:\.\d+)?/);return m?Number(m[0]):null;};
const numeros=text=>String(text??'').replace(/−/g,'-').split(/[;\n\s]+/).map(t=>t.trim()).filter(Boolean).map(t=>Number(t.replace(',','.')));
const es=(value,decimales=2)=>String(Number(value.toFixed(decimales))).replace('.',',').replace('-','−');

export function balance(entrada,salida){
 const a=numero(entrada),b=numero(salida);
 if(a===null||b===null)return {filas:['—'],texto:'Cargá la entrada y la salida para calcular la pérdida.'};
 return b>a?{filas:['—'],texto:'La salida supera a la entrada. Revisá las dos cantidades.'}:{filas:[es(a-b)],texto:`Pérdida = entrada − salida${a>0?`: ${es((a-b)/a*100,1)} % de la entrada`:''}.`};
}
export function estadistica(texto){
 const datos=numeros(texto);
 if(!datos.length)return {filas:['—','—','—'],texto:'Escribí las muestras separadas por punto y coma. Por ejemplo: 12,4; 13,1; 12,8.'};
 if(datos.some(n=>!Number.isFinite(n)))return {filas:['—','—','—'],texto:'Hay una muestra que no es un número.'};
 const media=datos.reduce((s,n)=>s+n,0)/datos.length;
 const desvio=datos.length>1?Math.sqrt(datos.reduce((s,n)=>s+(n-media)**2,0)/(datos.length-1)):null;
 return {filas:[es(media),desvio===null?'—':`± ${es(desvio)}`,`${es(Math.min(...datos))} a ${es(Math.max(...datos))}`],
  texto:datos.length>1?`${datos.length} muestras. Dispersión: desvío estándar muestral.`:'Con una sola muestra no hay dispersión.'};
}
const MEDIO={'Placa de Petri':['plate','Cobertura de la placa'],Spawn:['grain','Volumen colonizado'],Sustrato:['bulk','Volumen colonizado']};
export function comparacion(nombre,a,b,avance=day=>cultivationAt(timeAtDay(day)),hayCronograma=!!scenarioConditions().stages){
 const medio=MEDIO[nombre],vacio=['—','—'];
 if(!medio)return {filas:vacio,texto:'La variación se calcula en Placa de Petri, Spawn y Sustrato. Acá se guardan los dos instantes.'};
 if(!hayCronograma)return {filas:vacio,texto:'Falta el cronograma del cultivo.'};
 const da=dayFromText(a),db=dayFromText(b);
 if(!Number.isFinite(da)||!Number.isFinite(db))return {filas:vacio,texto:'Escribí dos días para compararlos. Por ejemplo: Día 4 y Día 10.'};
 const pa=Math.round(avance(da)[medio[0]]*100),pb=Math.round(avance(db)[medio[0]]*100),dif=pb-pa;
 return {filas:[`${dif>0?'+':dif<0?'−':''}${Math.abs(dif)} puntos`,'Cronograma'],texto:`${medio[1]}: ${pa} % → ${pb} %.`};
}
const FRUCTIFICACION=new Set(['Fructificación','Primordio','Seta','Racimo','Cámara de fructificación']);
export function referencia(nombre,modelo,fuente){
 const fruta=FRUCTIFICACION.has(nombre),m=fruta?modelo.fruiting:modelo.vegetative;
 return {filas:[fruta?'Fructificación':'Micelio','Temperatura',`${es(m.min,1)} a ${es(m.max,1)} °C`,fuente],texto:`Óptima: ${es(m.optimum,1)} °C.${fruta&&Number.isFinite(m.humidity)?` Humedad de referencia: ${es(m.humidity,0)} %.`:''}`};
}

 
export const FILAS_CALCULADAS=Object.freeze({'material-balance':[2],statistics:[1,2,3],'time-comparison':[2,3],'optimal-conditions':[0,1,2,3],maturity:[0,2,3]});

export function renderOwnReadings({nodes,fields,time,catalogNameOf}){
 let modelo=null;
 for(const node of nodes){
  for(const [id,indices] of Object.entries(FILAS_CALCULADAS)){
   const card=node.element?.querySelector(`[data-propia="${id}"]`);if(!card)continue;
   const campo=i=>fields[`${node.id}-${id}-${i}`],nombre=catalogNameOf(node);let r;
   if(id==='material-balance')r=balance(campo(0),campo(1));
   else if(id==='statistics')r=estadistica(campo(0));
   else if(id==='time-comparison')r=comparacion(nombre,campo(0),campo(1));
   else if(id==='optimal-conditions'){
    modelo??=modelFromFields(Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,{value:v}])));
    const propio=(FRUCTIFICACION.has(nombre)?modelo.fruiting:modelo.vegetative).custom;
    r=referencia(nombre,modelo,propio?'Nodo Cepa':'Base de datos');
    if(!propio)r.texto+=` Son ${GROWTH_SOURCE.label.replace(' (base de datos)','')}.`;
   }else{
    const d=scenarioConditions().stages?developmentReading(markers(),dayAtTime(time)):null;
    r=d?{filas:[d.estadio,d.siguiente==='—'?'Alcanzada':d.siguiente,'Cronograma'],texto:'Estadio calculado con el cronograma. El criterio de madurez lo escribís vos.'}:{filas:['—','—','—'],texto:'Falta el cronograma del cultivo.'};
   }
   indices.forEach((indice,i)=>{const output=card.querySelector(`[data-propia-fila="${indice}"]`);if(output&&output.textContent!==r.filas[i])output.textContent=r.filas[i];});
   const nota=card.querySelector('[data-propia-nota]');if(nota&&nota.textContent!==r.texto)nota.textContent=r.texto;
  }
 }
}
