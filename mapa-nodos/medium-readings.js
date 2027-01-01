 
 
 
 
 
import {mediumPH,recipeCN,recipePercents,formatPH,formatCN,formatPercent,RECETA_NUTRIENTES,ORIGEN_TEXTO,toNumber} from './medium-model.js';
import {COMPONENTES} from './base-de-datos/componentes.js';
import {updateInoculumReadings} from './inoculum.js';
import {waterProperties,formatWaterPH,formatConductivity} from './water-model.js';
import {containerGases} from './environment-link.js';
import {plateSpec} from './project-store.js';
import {plateGasBalance,formatGas} from './plate-gas-model.js';
const decimal=(value,digits)=>value.toLocaleString('es-AR',{minimumFractionDigits:digits,maximumFractionDigits:digits});

const value=(element,suffix)=>element.querySelector(`[data-field$="${suffix}"]`)?.value??'';
const has=(element,suffix)=>Boolean(element.querySelector(`[data-field$="${suffix}"]`));


 
export function adjustmentsFor(nodeId,links,fields){
 return links.filter(link=>link.to===nodeId).map(link=>{
  const get=index=>fields[`${link.from}-ph-adjustment-${index}`];
  return {agent:get(0)||'',dose:toNumber(get(1)),buffer:toNumber(get(2))};
 }).filter(adjustment=>adjustment.agent&&adjustment.dose>0);
}
const describe=reading=>reading?`${formatPH(reading)} · ${ORIGEN_TEXTO[reading.origen]}`:'—';
const setReadings=(element,kind,text,title='')=>{for(const output of element.querySelectorAll(`[data-medium-reading="${kind}"]`)){if(output.textContent!==text)output.textContent=text;output.title=title;}};
 
function publish(element,fields,nodeId,suffix,reading){
 const key=`${nodeId}-medium-ph-${suffix}`;
 let input=element.querySelector(`[data-field="${key}"]`);
 if(!input){input=document.createElement('input');input.type='hidden';input.dataset.field=key;input.dataset.derived='';element.append(input);}
 const next=reading?String(Math.round(reading.value*100)/100):'';
 if(input.value!==next){input.value=next;}
 if(fields[key]!==next)fields[key]=next;
}
function renderComposition(element,items){
 const bar=element.querySelector('.composition-bar'),labels=[...element.querySelectorAll('.composition-labels span')];
 if(!bar)return;
 const list=RECETA_NUTRIENTES.map(name=>items.find(item=>item.name===name)||{name,gL:0,percent:0});
 bar.replaceChildren(...list.map((item,index)=>{const span=document.createElement('span');span.style.flex=String(item.percent||0);span.title=`${item.name}: ${formatPercent(item.percent||0)}`;return span;}));
 labels.forEach((label,index)=>{const item=list[index];label.textContent=item&&item.percent?formatPercent(item.percent):'—';label.title=item?item.name:'';});
}

 
const percentOf=text=>{const n=toNumber(text);return Number.isFinite(n)&&n>=0&&n<=100?n:null;};
 
function applyMeasuredPercent(card,input,{statusOutput=null}={}){
 const metric=card.querySelector('.metric'),meter=card.querySelector('.meter i');if(!metric)return false;
 const measured=percentOf(input.value),held=metric.dataset.original!==undefined;
 if(measured===null){
  if(!held)return false;
  metric.textContent=metric.dataset.original;delete metric.dataset.original;
  if(meter){meter.style.width=meter.dataset.original;delete meter.dataset.original;}
  if(statusOutput&&statusOutput.dataset.original!==undefined){statusOutput.textContent=statusOutput.dataset.original;delete statusOutput.dataset.original;}
  card.title='';return true;
 }
 if(!held){metric.dataset.original=metric.textContent;if(meter)meter.dataset.original=meter.style.width;if(statusOutput)statusOutput.dataset.original=statusOutput.textContent;}
 const text=`${String(measured).replace('.',',')} %`;
 if(metric.textContent!==text)metric.textContent=text;
 if(meter)meter.style.width=`${measured}%`;
 if(statusOutput)statusOutput.textContent='Medición propia';
 card.title='Medición propia: reemplaza la lectura ilustrativa';
 return false;
}
 
function renderMeasuredReadings(nodes){
 for(const node of nodes){
  const element=node.element;
  const viability=element.querySelector('.viability,[data-module="viability"]'),viabilityInput=viability&&element.querySelector('[data-field$="viability-measured"],[data-field$="-inoculum-1"]');
  if(viabilityInput){
    
   const restored=applyMeasuredPercent(viability,viabilityInput,{statusOutput:viability.querySelector('.row output')});
   if(restored&&!element.classList.contains('new-node-designed'))updateInoculumReadings(element);
  }
  const retention=element.querySelector('.water-retention,[data-module="water-retention"]'),retentionInput=retention&&element.querySelector('[data-field$="substrate1-4"],[data-field$="-properties-5"]');
  if(retentionInput)applyMeasuredPercent(retention,retentionInput);
 }
}

 
function renderPlateGases(nodes,fields){
 for(const node of nodes){
  const element=node.element;
  if(!element.querySelector('[data-medium-reading="plate-co2"],[data-medium-reading="plate-o2"]'))continue;
   
  const measured=containerGases(node.id,fields),spec=plateSpec(Object.fromEntries(Object.entries(fields).map(([key,text])=>[key,{value:text}])));
  const balance=plateGasBalance({diameterMm:spec.diameterMm,heightMm:spec.heightMm,sealing:fields[`${node.id}-plate-gases-0`]});
  for(const [kind,key,decimals] of [['plate-co2','co2',0],['plate-o2','o2',1]]){
   if(measured[key])setReadings(element,kind,`${formatGas(measured[key],decimals)} · medición`,'Medición propia dentro de la placa (módulo «Gases de la placa»).');
   else if(balance.estimado)setReadings(element,kind,`${formatGas(balance[key],decimals)} · estimado`,`${balance.nota} Producción estimada ${decimal(balance.produccionMlDia,2)} mL/día.`);
   else setReadings(element,kind,'—',balance.nota);
  }
 }
}
export function renderMedia({nodes,links,fields}){
 const results=new Map();
 renderMeasuredReadings(nodes);
 renderPlateGases(nodes,fields);
  
 for(const node of nodes){
  const element=node.element;if(!has(element,'nutrients-composition-0'))continue;
  const recipe=RECETA_NUTRIENTES.map((name,index)=>({name,gL:toNumber(value(element,`nutrients-composition-${index}`))??0}));
  const ph=mediumPH({recipe,measured:value(element,'nutrients-2'),adjustments:adjustmentsFor(node.id,links,fields)}),cn=recipeCN(recipe);
  results.set(node.id,{ph,cn});
  setReadings(element,'ph',describe(ph),ph?.detalle||'Sin componentes con dato de pH');
  setReadings(element,'cn',formatCN(cn),cn?`Carbono ${decimal(cn.carbon,1)} g/L · nitrógeno ${decimal(cn.nitrogen,2)} g/L · ${ORIGEN_TEXTO[cn.origen]}. El agar no se cuenta como carbono.`:'Sin componentes con dato');
  renderComposition(element,recipePercents(recipe).items);
  publish(element,fields,node.id,'nutrients',ph);
 }
  
 for(const node of nodes){
  const element=node.element;if(!has(element,'substrate1-0'))continue;
  const feed=links.filter(link=>link.to===node.id).map(link=>results.get(link.from)?.ph).find(Boolean)||null;
  const own=['substrate1-1','substrate1-2'].map(suffix=>value(element,suffix)).filter(name=>COMPONENTES[name]).map(name=>({name,gL:1}));
  const ph=mediumPH({recipe:own,measured:value(element,'substrate1-3'),adjustments:adjustmentsFor(node.id,links,fields),feed});
  results.set(node.id,{ph});
  setReadings(element,'ph',describe(ph),ph?.detalle||'Elegí los componentes o conectá Nutrientes');
  publish(element,fields,node.id,'gel',ph);
 }
  
 for(const node of nodes){
  const element=node.element;if(!has(element,'substrate3-0'))continue;
  const ph=mediumPH({substrate:value(element,'substrate3-0'),measured:value(element,'substrate3-2'),adjustments:adjustmentsFor(node.id,links,fields)});
  results.set(node.id,{ph});
  setReadings(element,'ph',describe(ph),ph?.detalle||'Sin dato de pH para este tipo de sustrato: medilo con un pH-metro');
 }
  
 for(const node of nodes){
  const element=node.element;
   
  const keys=has(element,'humid-water-0')?['humid-water-0','humid-water-1','humid-water-2']:has(element,'water-quality-0')?['water-quality-0','water-quality-3','water-quality-4']:null;
  if(!keys)continue;
  const water=waterProperties({type:value(element,keys[0]),measuredPH:value(element,keys[1]),measuredEC:value(element,keys[2])});
  if(water.ph)results.set(node.id,{ph:water.ph}); 
  const range=water.ph?.min!==undefined?` (rango ${formatWaterPH({value:water.ph.min})}–${formatWaterPH({value:water.ph.max})})`:'';
  setReadings(element,'water-ph',water.ph?`${formatWaterPH(water.ph)} · ${ORIGEN_TEXTO[water.ph.origen]}`:'—',water.ph?`${water.ph.detalle}${range}`:water.nota||'Sin dato para este tipo de agua: medilo con un pH-metro');
  setReadings(element,'water-ec',water.conductivity?`${formatConductivity(water.conductivity)} · ${ORIGEN_TEXTO[water.conductivity.origen]}`:'—',water.conductivity?water.conductivity.detalle:water.nota||'Sin dato para este tipo de agua: medilo con un conductímetro');
 }
 return results;
}
