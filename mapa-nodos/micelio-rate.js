 
 
import {vegetativeFactor,modelFromFields} from './thermal-model.js';
import {plateSpec,findField} from './project-store.js';
import {inoculumLag,plateColonizedDay,PLATE_REFERENCE_SPAN} from './plate-growth.js';
import {mediumPH as calculateMediumPH,toNumber,RECETA_NUTRIENTES} from './medium-model.js';

 
 
 
export function mediumPH(fields={}){
  const published=findField(fields,'medium-ph-gel')||findField(fields,'medium-ph-nutrients');
  if(published&&String(published.value??'')!=='')return String(published.value);
  const recipe=RECETA_NUTRIENTES.map((name,i)=>({name,gL:toNumber(findField(fields,`nutrients-composition-${i}`)?.value)??0}));
  const result=calculateMediumPH({recipe,measured:findField(fields,'nutrients-2')?.value});
  return result?String(Math.round(result.value*100)/100):undefined;
}
export function micelioRate(fields={},ambient={}){
  const a=ambient||{},model=modelFromFields(fields),plate=plateSpec(fields);
  const biological=vegetativeFactor({temperature:a.temperature?.value,humidity:a.humidity?.value,co2:a.co2?.value,light:a.light?.value,o2:a.o2?.value,pressure:a.pressure?.value,ph:mediumPH(fields)},model.vegetative);
   
   
  let inoculum=inoculumLag(Object.keys(fields||{}).length?findField(fields,'strain-type')?.value:'Tejido de carpóforo');
   
   
  const measured=Number(String(findField(fields,'thermal-response-41')?.value??'').replace(',','.'));
  let measuredFactor=1;
  if(Number.isFinite(measured)&&measured>0){
    measuredFactor=measured<PLATE_REFERENCE_SPAN?PLATE_REFERENCE_SPAN/measured:1;
    inoculum={...inoculum,days:Math.max(0,measured-PLATE_REFERENCE_SPAN),known:true,origin:'medicion',measuredDays:measured,
      note:`Medición propia: placa completa a los ${String(measured).replace('.',',')} días de inocular.`,source:null};
  }
  const rate=biological/plate.timeFactor*measuredFactor;
   
  const colonizedDay=rate>0?1+(plateColonizedDay(inoculum.days)-1)/rate:Infinity;
  return {rate,biological,plate,model,inoculum,colonizedDay};
}
 
export function propagationNotes({plate,model,inoculum}){
  const notes=[];
  if(inoculum&&!inoculum.known)notes.push(inoculum.note);
  if(plate.sizeChanged)notes.push(`Placa de ${String(plate.diameterMm).replace('.',',')} mm: el tiempo de colonización se escala con el diámetro (a igual velocidad lineal); la placa 3D conserva el tamaño de referencia.`);
  if(!plate.circular)notes.push(`Forma ${plate.shape.toLowerCase()}: se registra como dato; el modelo de colonia solo simula la placa circular y no recalcula el crecimiento para esa forma.`);
  if(!model.custom)notes.push('Sin parámetros de Cepa en el proyecto: la velocidad usa la referencia ilustrativa.');
  return notes;
}
