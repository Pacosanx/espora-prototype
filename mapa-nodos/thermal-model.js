import {strainToThermalFields,resolveStrain} from './base-de-datos/base.js';
import {RESPUESTAS_AMBIENTE} from './base-de-datos/componentes.js';
 
 
 
 
 
 
 
 
 
 
 
 
 
export const BUILTIN_MODELS=Object.freeze({
  vegetative:Object.freeze({label:'Crecimiento vegetativo (micelio)',min:5,optimum:28,max:38,reference:24,humidity:90,co2:980,light:0,ph:Object.freeze({min:3.5,optimum:6,max:9,reference:5.81})}),
  fruiting:Object.freeze({label:'Desarrollo de la seta',min:8,optimum:20,max:30,reference:19,humidity:88,co2:980,light:500})
});
export let GROWTH_MODELS=BUILTIN_MODELS;
export let GROWTH_SOURCE=Object.freeze({id:null,label:'modelo ilustrativo incorporado',database:false});
 
export function setDefaultStrain(strain,schema){
  const fields=Object.fromEntries(Object.entries(strainToThermalFields(strain,schema)).map(([index,value])=>[`default-thermal-response-${index}`,{value}]));
  const model=modelFromFields(fields,BUILTIN_MODELS);
  const clean=(stage,label)=>{const {custom,...rest}=model[stage];return Object.freeze({...rest,label});};
  GROWTH_MODELS=Object.freeze({vegetative:clean('vegetative',BUILTIN_MODELS.vegetative.label),fruiting:clean('fruiting',BUILTIN_MODELS.fruiting.label)});
  const origin=resolveStrain(strain).por_defecto?.origen;
  GROWTH_SOURCE=Object.freeze({id:strain.id,label:`${origin==='simulado'?'datos simulados':'datos'} de ${strain.identidad.cepa} (base de datos)`,database:true});
}
const rate=(T,{min,optimum,max})=>T<=min||T>=max?0:((max-T)/(max-optimum))*Math.pow((T-min)/(optimum-min),(optimum-min)/(max-optimum));
const clamp=(value,low=0,high=1)=>Math.max(low,Math.min(high,value));
 
export function rateFactor(temperature,model){
  const T=Number(temperature);
  if(temperature===undefined||temperature===null||!Number.isFinite(T))return 1;
  const reference=rate(model.reference,model);
  return reference>0?rate(T,model)/reference:1;
}
const number=text=>{const m=String(text??'').replace(',','.').match(/-?\d+(?:\.\d+)?/);return m?Number(m[0]):null;};

 
 
 
 
export function parseCurve(text){
  const points=String(text??'').split(/;|\n/).map(pair=>pair.trim()).filter(Boolean).map(pair=>{
    const [x,y]=pair.split(':').map(part=>Number(part.trim().replace(',','.')));return {x,y};
  }).filter(point=>Number.isFinite(point.x)&&Number.isFinite(point.y)&&point.y>=0).sort((a,b)=>a.x-b.x);
  return points.length>=2?points:null;
}
export const formatCurve=points=>points.map(({x,y})=>`${Number(x.toFixed(4))}:${Number(y.toFixed(4))}`).join('; ');
function interpolate(points,x){
  if(x<=points[0].x)return points[0].y;
  if(x>=points.at(-1).x)return points.at(-1).y;
  for(let i=1;i<points.length;i++)if(x<=points[i].x){const a=points[i-1],b=points[i],t=(x-a.x)/((b.x-a.x)||1);return a.y+(b.y-a.y)*t;}
  return points.at(-1).y;
}
export function curveRatio(points,value,reference){
  const base=interpolate(points,reference);
  return base>0?clamp(interpolate(points,Number(value))/base,0,2):1;
}

 
 
 
 
export function parseMeasurements(text){
  const lines=String(text??'').replace(/^﻿/,'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if(!lines.length)return {points:[],stage:null};
  const separator=lines.some(line=>line.includes(';'))?';':lines.some(line=>line.includes('\t'))?'\t':',';
  const cells=line=>line.split(separator).map(cell=>cell.trim().replace(/^"|"$/g,''));
  const toNumber=cell=>Number(String(cell).replace(',','.'));
  const points=[];let stage=null;
  for(const line of lines){
    const [t,y,s]=cells(line),temperature=toNumber(t),rate=toNumber(y);
    if(Number.isFinite(temperature)&&Number.isFinite(rate)&&t!==''&&y!==''&&!/[a-z]/i.test(t+y)){points.push({temperature,rate});if(s&&!stage)stage=s;}
  }
  return {points,stage:stage&&/fruct/i.test(stage)?'fruiting':'vegetative'};
}
 
 
const VARIABLES=[[/temp/i,'temperature'],[/hum/i,'humidity'],[/co\s*2|co₂|dióxido|dioxido/i,'co2'],[/luz|light|lux/i,'light'],[/^ph$|ph /i,'ph'],[/o\s*2|o₂|ox[ií]geno/i,'o2']];
export function parseMeasurementSets(text){
  const lines=String(text??'').replace(/^﻿/,'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const header=lines.find(line=>/[a-zñ]/i.test(line));
  if(!header||!/variable/i.test(header)){
    const {points,stage}=parseMeasurements(text);
    return points.length?[{variable:'temperature',stage,points:points.map(p=>({x:p.temperature,y:p.rate}))}]:[];
  }
  const separator=header.includes(';')?';':header.includes('\t')?'\t':',';
  const cells=line=>line.split(separator).map(cell=>cell.trim().replace(/^"|"$/g,''));
  const names=cells(header),column=pattern=>names.findIndex(name=>pattern.test(name));
  const [iVariable,iValue,iRate,iStage]=[column(/variable/i),column(/valor|^x$|value/i),column(/veloc|rate|^y$|respuesta/i),column(/etapa|stage/i)];
  const sets=new Map();
  for(const line of lines.slice(lines.indexOf(header)+1)){
    const row=cells(line),name=row[iVariable]??'';
    const variable=VARIABLES.find(([pattern])=>pattern.test(name))?.[1];
    const x=Number(String(row[iValue]).replace(',','.')),y=Number(String(row[iRate]).replace(',','.'));
    if(!variable||!Number.isFinite(x)||!Number.isFinite(y))continue;
    const stage=iStage>=0&&/fruct/i.test(row[iStage]??'')?'fruiting':'vegetative',key=`${variable}|${stage}`;
    if(!sets.has(key))sets.set(key,{variable,stage,points:[]});
    sets.get(key).points.push({x,y});
  }
  return [...sets.values()];
}
const sumSquares=(points,params)=>points.reduce((total,{temperature,y})=>{const model=rate(temperature,params);return total+(model-y)**2;},0);
export function fitCardinals(measurements){
  const raw=measurements.filter(p=>Number.isFinite(p.temperature)&&Number.isFinite(p.rate)&&p.rate>=0);
  if(raw.length<4)throw new Error('Hacen falta al menos 4 mediciones de temperatura y velocidad.');
  const top=Math.max(...raw.map(p=>p.rate));
  if(!(top>0))throw new Error('Todas las velocidades son cero.');
  const points=raw.map(p=>({temperature:p.temperature,y:p.rate/top})).sort((a,b)=>a.temperature-b.temperature);
  const positive=points.filter(p=>p.y>0),best=points.reduce((a,b)=>b.y>a.y?b:a);
  let params={min:(positive[0]?.temperature??points[0].temperature)-3,optimum:best.temperature,max:(positive.at(-1)?.temperature??points.at(-1).temperature)+3};
  if(params.max<=params.optimum+1)params.max=params.optimum+8;
  if(params.min>=params.optimum-1)params.min=params.optimum-8;
  let error=sumSquares(points,params),step=4;
  const valid=p=>p.min<p.optimum-.5&&p.optimum<p.max-.5;
  while(step>.005){
    let improved=false;
    for(const key of ['min','optimum','max'])for(const direction of [-1,1]){
      const candidate={...params,[key]:params[key]+direction*step};
      if(!valid(candidate))continue;
      const candidateError=sumSquares(points,candidate);
      if(candidateError<error-1e-12){params=candidate;error=candidateError;improved=true;}
    }
    if(!improved)step/=2;
  }
  const round=value=>Math.round(value*10)/10;
  return {min:round(params.min),optimum:round(params.optimum),max:round(params.max),rmse:Math.sqrt(error/points.length),points:points.length};
}
 
export function modelFromFields(fields={},defaults=GROWTH_MODELS){
  const key=Object.keys(fields).find(name=>/-thermal-response-0$/.test(name));
  if(!key)return {vegetative:defaults.vegetative,fruiting:defaults.fruiting,custom:false};
  const base=key.replace(/0$/,''),value=index=>number(fields[base+index]?.value);
  const cardinal=(offset,fallback)=>{
    const [min,optimum,max,reference]=[0,1,2,3].map(i=>value(offset+i));
    const ok=[min,optimum,max].every(Number.isFinite)&&min<optimum&&optimum<max;
    return ok?{...fallback,min,optimum,max,reference:Number.isFinite(reference)&&reference>min&&reference<max?reference:fallback.reference,custom:true}:fallback;
  };
  const fruiting={...cardinal(4,defaults.fruiting)},extras={humidity:value(8),co2:value(9),light:value(10)};
  for(const [name,extra] of Object.entries(extras))if(Number.isFinite(extra)&&extra>=0)fruiting[name]=extra;
  const vegetative={...cardinal(0,defaults.vegetative)},[pMin,pOpt,pMax,pRef]=[11,12,13,14].map(value);
  if([pMin,pOpt,pMax].every(Number.isFinite)&&pMin<pOpt&&pOpt<pMax)vegetative.ph={min:pMin,optimum:pOpt,max:pMax,reference:Number.isFinite(pRef)&&pRef>pMin&&pRef<pMax?pRef:defaults.vegetative.ph.reference};
  for(const [name,index] of [['humidity',15],['co2',16],['light',17]]){const extra=value(index);if(Number.isFinite(extra)&&extra>=0)vegetative[name]=extra;}
   
  const curves=(entries)=>Object.fromEntries(entries.map(([name,index])=>[name,parseCurve(fields[base+index]?.value)]).filter(([,curve])=>curve));
  const vegetativeCurves=curves([['humidity',18],['co2',19],['light',20],['ph',21],['o2',22]]),fruitingCurves=curves([['humidity',23],['co2',24],['light',25],['o2',26]]);
  if(Object.keys(vegetativeCurves).length)vegetative.curves=vegetativeCurves;
  if(Object.keys(fruitingCurves).length)fruiting.curves=fruitingCurves;
  return {vegetative,fruiting:{...fruiting},custom:Boolean(key)};
}
 
 
 
const R=RESPUESTAS_AMBIENTE,AIR_O2=R.oxigeno.valor.aire,SEA_LEVEL_HPA=R.presionNivelMar.valor;
const oxygenResponse=partial=>clamp((partial-R.oxigeno.valor.umbral)/(AIR_O2-R.oxigeno.valor.umbral),0,1.1);
 
export function oxygenFactor({o2,pressure}={},curve=null){
  const hasO2=o2!==undefined&&o2!==null&&Number.isFinite(Number(o2)),hasP=pressure!==undefined&&pressure!==null&&Number.isFinite(Number(pressure));
  if(!hasO2&&!hasP)return 1;
  const partial=(hasO2?Number(o2):AIR_O2)*(hasP?Number(pressure):SEA_LEVEL_HPA)/SEA_LEVEL_HPA;
  if(curve)return curveRatio(curve,partial,AIR_O2);
  return oxygenResponse(partial)/oxygenResponse(AIR_O2);
}
 
const mycelialLightResponse=value=>1-R.luzMicelio.valor.caida*clamp(value/R.luzMicelio.valor.rango);
 
const humidityResponse=value=>R.humedad.valor.base+R.humedad.valor.pendiente*clamp((value-R.humedad.valor.desde)/R.humedad.valor.rango);   
const co2Response=value=>R.co2.valor.base-R.co2.valor.caida*clamp((value-R.co2.valor.desde)/R.co2.valor.rango);                               
const lightResponse=value=>R.luz.valor.base+R.luz.valor.pendiente*clamp(value/R.luz.valor.rango);                                            
const normalized=(response,value,reference,curve=null)=>{
  const v=Number(value);
  if(value===undefined||value===null||!Number.isFinite(v)||!Number.isFinite(reference))return 1;
  if(curve)return curveRatio(curve,v,reference);
  const base=response(reference);
  return base>0?clamp(response(v)/base,0,1.25):1;
};
 
export function vegetativeFactor(ambient={},model=GROWTH_MODELS.vegetative){
  const {temperature,ph,humidity,co2,light,o2,pressure}=ambient,curves=model.curves||{};
  const value=Number(ph),limits=model.ph||GROWTH_MODELS.vegetative.ph;
  const phKnown=!(ph===undefined||ph===null||ph===''||!Number.isFinite(value));
  const phFactor=!phKnown?1:curves.ph?curveRatio(curves.ph,value,limits.reference):(rate(limits.reference,limits)>0?rate(value,limits)/rate(limits.reference,limits):1);
  return rateFactor(temperature,model)*phFactor
    *normalized(humidityResponse,humidity,model.humidity,curves.humidity)*normalized(co2Response,co2,model.co2,curves.co2)*normalized(mycelialLightResponse,light,model.light,curves.light)
    *oxygenFactor({o2,pressure},curves.o2);
}
 
export function fruitingFactor(ambient={},model=GROWTH_MODELS.fruiting){
  const curves=model.curves||{};
  return rateFactor(ambient.temperature?.value,model)
    *normalized(humidityResponse,ambient.humidity?.value,model.humidity,curves.humidity)
    *normalized(co2Response,ambient.co2?.value,model.co2,curves.co2)
    *normalized(lightResponse,ambient.light?.value,model.light,curves.light)
    *oxygenFactor({o2:ambient.o2?.value,pressure:ambient.pressure?.value},curves.o2);
}
 
if(typeof window!=='undefined'&&/^https?:$/.test(window.location.protocol)){
  try{
    const {loadDatabase}=await import('./base-de-datos/cargar.js'),db=await loadDatabase();
    const strain=db.strains.find(item=>item.id===db.defaultId);
    if(strain)setDefaultStrain(strain,db.schema);
  }catch{}
}
