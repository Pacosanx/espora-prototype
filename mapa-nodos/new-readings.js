 
 
 
import {cultivationAt,dayAtTime,scenarioConditions,DAYS} from './cultivation-scenario.js';
import {growthAt,dateLabel} from './calendar.js';
import {medidaSeta} from './medidas-seta.js';
import {MODULES} from './node-catalog.js';

const ROLES={'Placa de Petri':'plate','Spawn':'grain','Sustrato':'bulk'};
const percent=value=>`${Math.round(Math.max(0,Math.min(1,value))*100)} %`;
 
export function colonizationReading(catalogName,cultivation,day){
 const role=ROLES[catalogName];if(!role||!cultivation)return null;
 const progress=cultivation[role];if(!Number.isFinite(progress))return null;
 return {
  cobertura:role==='plate'?percent(progress):null,
  volumen:role==='plate'?null:percent(progress),
  instante:`Día ${Math.floor(day+1e-9)}`,
  titulo:'Calculado con el cronograma del escenario (estimado): depende de la temperatura, el pH, los gases, el inóculo y la Cepa conectados.'
 };
}
const SLOTS={0:'cobertura',1:'volumen',3:'instante'};
export function renderNewReadings({nodes,time,catalogNameOf}){
 if(!scenarioConditions().stages)return;
 const s=cultivationAt(time),day=dayAtTime(time);
 for(const node of nodes){
  const outputs=node.element?.querySelectorAll('[data-reading^="colonization-"]');if(!outputs?.length)continue;
  const reading=colonizationReading(catalogNameOf(node),s,day);
  for(const output of outputs){
   const slot=SLOTS[Number(output.dataset.reading.split('-')[1])],text=reading?.[slot]??'—';
   if(output.textContent!==text)output.textContent=text;
   output.title=reading&&reading[slot]?reading.titulo:slot==='cobertura'?'La cobertura se mide sobre la superficie del agar: aplica a la placa.':slot==='volumen'?'El volumen colonizado aplica al grano y al sustrato.':'';
  }
 }
}
 
 
const mm=v=>`≈ ${Math.round(v)} mm`; 
const diasDe=n=>`${n.toLocaleString('es-AR',{maximumFractionDigits:1})} días`;
export function setaReading({day,g,morfologia,especie,dias}){
 if(!morfologia)return null;
 const pins=day>=dias.primordia,adulta=day>=dias.adult,r=morfologia.ratios||{};
 const estadio=day<dias.fruiting?'Sin inducir':!pins?'Pendiente de primordios':adulta?'Setas adultas':'En desarrollo',cantidad=pins?String(morfologia.count):'0';
 return {'Especie':especie||morfologia.species||'—','Cuerpos fructíferos':cantidad,'Estadio':estadio,'Días desde primordio':pins?diasDe(day-dias.primordia):'Pendiente',
  'Cantidad detectada':cantidad,'Estado':estadio,
  'Diámetro de sombrero':pins?mm(medidaSeta('sombrero',g)*(r.capDiameter??1)):'—','Longitud de tallo':pins?mm(medidaSeta('pie',g)*(r.stipeLength??1)):'—',
  'Diámetro actual':pins?mm(medidaSeta('sombrero',g)*(r.capDiameter??1)):'—','Diámetro proyectado':mm(medidaSeta('sombrero',1)*(r.capDiameter??1))};
}
 
export function renderVistas({nodes,time,catalogNameOf}){
 const instante=dateLabel(time);
 for(const node of nodes)for(const card of node.element.querySelectorAll('[data-module]')){
  if(!MODULES[card.dataset.module]?.surface)continue;
   
  const textos=[card.dataset.vista||(catalogNameOf(node)==='Placa de Petri'?'Superior · 2D':'Orbital · 3D'),instante];
  card.querySelectorAll('.row output').forEach((output,i)=>{if(textos[i]&&output.textContent!==textos[i])output.textContent=textos[i];});
 }
}
export function renderSetaReadings({nodes,time,catalogNameOf,morfologia}){
 renderVistas({nodes,time,catalogNameOf});
 const conEtapa=!!(scenarioConditions().stages?.fruiting||scenarioConditions().stages?.mushroom);
 const lectura=conEtapa&&morfologia?setaReading({day:dayAtTime(time),g:growthAt(time),morfologia,dias:DAYS}):null;
 for(const node of nodes){
  if(!['Seta','Primordio'].includes(catalogNameOf(node)))continue;
  for(const row of node.element.querySelectorAll('[data-module="properties"] .row,[data-module="morphology"] .row')){
   const output=row.querySelector('output'),rotulo=row.querySelector('span')?.textContent.trim();if(!output||!(rotulo in CLAVES))continue;
   const texto=lectura?.[rotulo]??'—';if(output.textContent!==texto)output.textContent=texto;
   output.title=lectura?'Calculado con el cronograma, la Cepa, el Sustrato y el ambiente conectados (reglas simuladas).':'Agregá un Sustrato o Spawn y su recorrido para calcularlo.';
  }
 }
}
const CLAVES=Object.fromEntries(['Especie','Cuerpos fructíferos','Estadio','Días desde primordio','Cantidad detectada','Estado','Diámetro de sombrero','Longitud de tallo','Diámetro actual','Diámetro proyectado'].map(k=>[k,1]));
