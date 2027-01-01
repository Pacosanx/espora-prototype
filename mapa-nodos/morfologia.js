 
 
 
 
 
import {parseCurve,curveRatio} from './thermal-model.js';
import {findField} from './project-store.js';
import {PERFIL_MORFOLOGICO_DEFECTO,SUSTRATOS_MORFOLOGIA,RESPUESTAS_MORFOLOGIA} from './base-de-datos/componentes.js';

const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
const number=text=>{const m=String(text??'').replace(',','.').match(/-?\d+(?:\.\d+)?/);return m?Number(m[0]):null;};

 
 
const D=PERFIL_MORFOLOGICO_DEFECTO.valor;
export const DEFAULT_PROFILE=Object.freeze({
  custom:false,
  base:Object.freeze({...D.base}),
  reference:Object.freeze({...D.reference}),
  curves:Object.freeze({})
});
 
const SUBSTRATE_TYPES=[
  [/paja|straw/i,SUSTRATOS_MORFOLOGIA.paja.valor],
  [/aserr|madera|wood|sawdust|viruta/i,SUSTRATOS_MORFOLOGIA.aserrin.valor],
  [/caf[eé]|coffee/i,SUSTRATOS_MORFOLOGIA.cafe.valor],
  [/coco/i,SUSTRATOS_MORFOLOGIA.coco.valor],
  [/grano|cereal|trigo|mijo|centeno/i,SUSTRATOS_MORFOLOGIA.grano.valor]
];
export const substrateKind=type=>SUBSTRATE_TYPES.find(([pattern])=>pattern.test(String(type??'')))?.[1]||{label:String(type||'sin tipo'),size:1,yield:1,generic:true};

 
export function morphologyProfile(fields={}){
  const key=Object.keys(fields).find(name=>/-thermal-response-0$/.test(name));
  if(!key)return DEFAULT_PROFILE;
  const base=key.replace(/0$/,''),text=index=>fields[base+index]?.value,value=index=>number(text(index));
  const baseTraits={stipeLength:value(31),stipeWidth:value(32),capDiameter:value(33),perKg:value(34)};
  if(!Object.values(baseTraits).every(v=>Number.isFinite(v)&&v>0))return DEFAULT_PROFILE;
  const shape=String(text(35)||'').trim()||DEFAULT_PROFILE.base.shape;
  const reference={temperature:value(7),humidity:value(8),co2:value(9),light:value(10)};
  for(const name of Object.keys(reference))if(!Number.isFinite(reference[name]))reference[name]=DEFAULT_PROFILE.reference[name];
  const curves=Object.fromEntries([['co2Stipe',36],['co2Cap',37],['lightCap',38],['humidityCap',39],['temperaturePrimordia',40]].map(([name,index])=>[name,parseCurve(text(index))]).filter(([,curve])=>curve));
  return {custom:true,base:{...baseTraits,shape},reference,curves};
}

 
const lineal=({base,pendiente,desde,rango})=>v=>base+pendiente*clamp((v-desde)/rango,0,1);
const RM=RESPUESTAS_MORFOLOGIA,TP=RM.temperaturePrimordia.valor;
const FALLBACKS={
  co2Stipe:lineal(RM.co2Stipe.valor),
  co2Cap:lineal(RM.co2Cap.valor),
  lightCap:lineal(RM.lightCap.valor),
  humidityCap:lineal(RM.humidityCap.valor),
  temperaturePrimordia:v=>clamp(1-Math.abs(v-TP.optimo)/TP.ancho,TP.piso,1)
};
 
function factor(profile,name,value,reference){
  const v=Number(value);
  if(value===undefined||value===null||value===''||!Number.isFinite(v))return 1;
  const curve=profile.curves?.[name];
  if(curve)return curveRatio(curve,v,reference);
  const response=FALLBACKS[name],base=response(reference);
  return base>0?clamp(response(v)/base,0,2):1;
}

 
export function substrateMassKg(quantity,unit){
  const q=number(quantity);if(!Number.isFinite(q)||q<0)return null;
  let u=String(unit||'').trim().toLowerCase();
   
  if(!u)u=String(quantity).toLowerCase().match(/\d\s*(kg|g|gr|gramos?|l|lt|litros?)\b/)?.[1]||'';
  if(/^(g|gr|gramos?)$/.test(u))return q/1000;
  return q;
}

 
export function morfologia(conditions={},profile=DEFAULT_PROFILE){
  const ref=profile.reference,drivers=[],notes=[];
  const massKnown=Number.isFinite(conditions.substrateMassKg);
  const mass=massKnown?Math.max(0,conditions.substrateMassKg):1;
  const kind=substrateKind(conditions.substrateType);
  const note=(trait,name,value,f)=>{if(Number.isFinite(Number(value))&&Math.abs(f-1)>.005)drivers.push({trait,condition:name,value:Number(value),factor:Number(f.toFixed(3))});};

  const stipeCo2=factor(profile,'co2Stipe',conditions.co2,ref.co2);note('stipeLength','co2',conditions.co2,stipeCo2);
   
  const lightKnown=conditions.light!==undefined&&conditions.light!==null&&Number.isFinite(Number(conditions.light));
  const stipeLight=lightKnown&&ref.light>0?1+.3*clamp(1-Number(conditions.light)/ref.light,0,1):1;note('stipeLength','light',conditions.light,stipeLight);
  const capCo2=factor(profile,'co2Cap',conditions.co2,ref.co2);note('capDiameter','co2',conditions.co2,capCo2);
  const capLight=factor(profile,'lightCap',conditions.light,ref.light);note('capDiameter','light',conditions.light,capLight);
  const capHumidity=factor(profile,'humidityCap',conditions.humidity,ref.humidity);note('capDiameter','humidity',conditions.humidity,capHumidity);
  const primordia=factor(profile,'temperaturePrimordia',conditions.temperature,ref.temperature);note('count','temperature',conditions.temperature,primordia);
   
  const countHumidity=factor(profile,'humidityCap',conditions.humidity,ref.humidity)**.5;

  const referenceCount=profile.base.perKg*mass;
  const rawCount=referenceCount*kind.yield*primordia*countHumidity;
  const count=mass>0?Math.max(1,Math.round(rawCount)):0;
  const maxCount=Math.max(mass>0?1:0,Math.round(referenceCount*kind.yield*2.5));
   
  const competition=count>0&&referenceCount>0?clamp((count/referenceCount)**-.12,.75,1.15):1;
  if(Math.abs(competition-1)>.005)drivers.push({trait:'capDiameter',condition:'cantidad de setas',value:count,factor:Number(competition.toFixed(3))});
  if(Math.abs(kind.size-1)>.005)drivers.push({trait:'capDiameter',condition:`sustrato ${kind.label}`,value:null,factor:kind.size});

  const capFactor=capCo2*capLight*capHumidity*competition*kind.size;
  const stipeFactor=stipeCo2*stipeLight;
  const stipeLength=profile.base.stipeLength*stipeFactor;
  const capDiameter=profile.base.capDiameter*capFactor;
   
  const stipeWidth=profile.base.stipeWidth*Math.sqrt(capFactor)/stipeFactor**.3;
   
  const open=clamp(.6*(capLight>1?1:capLight)+.4*capCo2,0,1.2);

  if(!profile.custom)notes.push('Sin Cepa con morfología en el proyecto: los rasgos parten de un perfil genérico ilustrativo.');
  if(!massKnown)notes.push('El Sustrato no declara cantidad: se asume 1 kg.');
  if(kind.generic)notes.push('Tipo de sustrato sin regla propia: no cambia el tamaño ni la cantidad.');
  notes.push('Reglas simuladas: no se midieron; la forma 3D se aproxima deformando la seta modelada.');

  return {
    stipeLength:round(stipeLength),stipeWidth:round(stipeWidth),capDiameter:round(capDiameter),
    shape:profile.base.shape,capOpen:Number(open.toFixed(2)),
    count,maxCount,
    primordiaFactor:Number(primordia.toFixed(3)),primordiaDelay:Number((1/Math.max(.2,primordia)).toFixed(2)),
    ratios:{stipeLength:Number(stipeFactor.toFixed(3)),stipeWidth:Number((stipeWidth/profile.base.stipeWidth).toFixed(3)),capDiameter:Number(capFactor.toFixed(3)),count:referenceCount>0?Number((count/referenceCount).toFixed(3)):0},
    drivers,notes,custom:profile.custom,substrate:{kg:mass,type:kind.label}
  };
}
const round=value=>Math.round(value*10)/10;

 
 
 
 
const TYPE_KEYS=['substrate3-0','substrate1-0','substrate2-0','spawn-0','properties-0'];
const QUANTITY_KEYS=['substrate3-1','substrate2-1','spawn-1','properties-1'];
function nodeField(fields,id,keys){
  for(const key of keys){
    const entry=id?fields[`${id}-${key}`]:findField(fields,key);
    if(entry&&String(entry.value??'').trim())return {key,value:String(entry.value).trim()};
  }
  return null;
}
export function morfologiaDesdeNodos(fields={},ambient={},substrateId=null){
  const a=ambient||{},type=nodeField(fields,substrateId,TYPE_KEYS),quantity=nodeField(fields,substrateId,QUANTITY_KEYS);
  const unit=quantity?.key==='properties-1'?(substrateId?fields[`${substrateId}-properties-2`]:findField(fields,'properties-2'))?.value:null;
  const conditions={
    co2:a.co2?.value,humidity:a.humidity?.value,light:a.light?.value,temperature:a.temperature?.value,
    substrateType:type?.value,substrateMassKg:quantity?substrateMassKg(quantity.value,unit):null
  };
  const profile=morphologyProfile(fields);
  return {...morfologia(conditions,profile),conditions};
}
