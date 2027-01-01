import {MODULES,getCatalogNode} from './node-catalog.js';
import {inoculumPreview} from './inoculum.js';
import {getDesignedProfile} from './designed-node-profiles.js';
import {renderDesignedModule} from './designed-node-templates.js';
import {renderContaminationModule} from './contamination-map.js';
import {notaDeModulo,esMedible} from './base-de-datos/dependencias.js';
import {FILAS_CALCULADAS} from './propias-readings.js';
import {FILAS_DEL_MAPA} from './lecturas-del-mapa.js';
 
 
const FILAS=Object.freeze({...FILAS_CALCULADAS,...FILAS_DEL_MAPA});
export const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const VISUALIZER_OPENS={
  Sustrato:{preview:'substrate',label:'Abrir visualizador del sustrato completo'},
  Spawn:{preview:'substrate',label:'Abrir visualizador del sustrato completo'},
  Seta:{preview:'mushrooms',label:'Abrir visualizador de la seta individual'},
  Primordio:{preview:'mushrooms',label:'Abrir visualizador de la seta individual'},
  Fructificación:{preview:'mushrooms',label:'Abrir visualizador de la seta individual'}
};
export function moduleDefinition(id,name,variant){
  const item=MODULES[id];
  const profile=getDesignedProfile(name,variant);
  return {...item,...(id==='properties'?{fields:profile?.fields||getCatalogNode(name)?.fields||[]}:{}),...profile?.overrides[id]};
}
export function renderModuleContent(item,{nodeId,name,values={}}){
  if(item.id==='inoculum'&&name==='Cepa')return inoculumPreview({pending:true,newNode:true})+renderFields(item.fields,item,{nodeId,values});
   
  const opens=VISUALIZER_OPENS[name];
  const visual=item.surface?(name==='Placa de Petri'&&item.id==='visualizer-2d'?'<button class="new-node-visual new-node-dish" data-preview="empty" aria-label="Ampliar placa vacía"><img src="./assets/figma/empty-dish.png" alt="Placa vacía"></button>':opens?`<button type="button" class="new-node-visual added-visualizer-surface" data-preview="${opens.preview}" aria-label="${opens.label}"><span>Abrir visualizador</span></button>`:'<div class="new-node-visual added-visualizer-surface"><span>Conectá el nodo para verlo</span></div>'):'';
  return visual+`<div class="catalog-module-content">${renderFields(item.fields,item,{nodeId,values})}${item.sections.map((section,i)=>`<div class="catalog-internal-module"><h4>${escape(section.title)}</h4>${(section.data?renderDataFields:renderFields)(...[section.data?section:section.fields,item,{nodeId,values,offset:item.fields.length+item.sections.slice(0,i).reduce((count,s)=>count+s.fields.length,0)}])}</div>`).join('')}${linkNote(item)}</div>`;
}
 
 
 
const LECTURAS_ESCRITAS={'dose-reading':'dosis','substrate-moisture':'moisture','yield':'rendimiento','efficiency':'eficiencia',
   
  origin:'origen',connections:'conexiones','linked-markers':'sucesos','culture-age':'edad','process-state':'proceso',development:'desarrollo',
   
  condensation:'rocio'};
 
const linkNote=item=>{
   
  if(item.id==='targets')return '<p class="module-note" data-targets-status>—</p>';
  if(item.id==='spawn-rate')return '<p class="module-note" data-spawn-status>—</p>';
  if(item.id==='geometry')return '<p class="module-note" data-geometry-status>—</p>';
  if(item.id==='substrate-moisture')return '<p class="module-note" data-moisture-status>—</p>';
  if(item.id==='dose-reading')return '<p class="module-note" data-dose-status>—</p>';
  if(item.id==='efficiency')return '<p class="module-note" data-harvest-status>—</p>';
  if(item.id==='condensation')return '<p class="module-note" data-condensation-status>—</p>';
  if(item.id==='airflow')return '<p class="module-note" data-airflow-status>—</p><p class="module-note" data-room-co2 hidden></p>';
  if(FILAS[item.id])return '<p class="module-note" data-propia-nota>—</p>';
  const text=notaDeModulo(item);return text?`<p class="module-note" data-link-status>${escape(text)}</p>`:'';};
 
function renderDataFields(section,item,{nodeId,values,offset}){
  const hidden=section.fields.map((label,index)=>{const key=`${nodeId}-${item.id}-${index+offset}`;return `<input type="hidden" class="espora-map-field" id="${key}" data-field="${key}" data-catalog-field data-strain-data aria-label="${escape(label)}" value="${escape(values[key]||'')}">`;}).join('');
  return `${hidden}<p class="module-note">${escape(section.note||'')}</p>`;
}
 
const PISTA={'Instante A':'Día 4','Instante B':'Día 10',Muestras:'12,4; 13,1',Criterio:'Escribir…',Fuente:'Escribir…','Método':'Escribir…',Unidad:'Escribir…',Autor:'Escribir…',Instante:'Día…',Intervalo:'Escribir…'};
function renderFields(fields,item,{nodeId,values,offset=0}){
  return `<div class="fields">${fields.map((label,index)=>{
     
    if(item.id==='colonization'&&offset===0&&[0,1,3].includes(index))return `<div class="row"><span>${escape(label)}</span><output data-reading="colonization-${index}" aria-label="${escape(label)}: sin datos">—</output></div>`;
     
    if(LECTURAS_ESCRITAS[item.id]&&offset===0)return `<div class="row"><span>${escape(label)}</span><output data-reading="${LECTURAS_ESCRITAS[item.id]}-${index}" aria-label="${escape(label)}: sin datos">—</output></div>`;
     
    if(FILAS[item.id]?.includes(index))return `<div class="row"><span>${escape(label)}</span><output data-propia-fila="${index}" aria-label="${escape(label)}">—</output></div>`;
    const propia=!!FILAS[item.id]||esMedible(item);
    if(item.kind==='reading'&&!propia)return `<div class="row"><span>${escape(label)}</span><output aria-label="${escape(label)}: sin datos">—</output></div>`;
     
    if(item.id==='water-quality'&&(label==='pH'||label==='Conductividad'))return `<div class="row"><span>${escape(label)}</span><output data-medium-reading="${label==='pH'?'water-ph':'water-ec'}" aria-label="${escape(label)} calculado">—</output></div>`;
    const key=`${nodeId}-${item.id}-${index+offset}`;
    const unit=label.match(/\((°C|%|h|ppm|mm|ml|g)\)$/)?.[1]||'';
    const type=/^Fecha/.test(label)?'date':'text';
    return `<div class="row"><label for="${key}">${escape(label)}</label><input class="espora-map-field" id="${key}" type="${type}" data-field="${key}" data-catalog-field data-manual${propia?' data-medicion':''}${unit?` data-unit="${unit}"`:''} placeholder="${propia?PISTA[label]||'Sin medición':'—'}" value="${escape(values[key]||'')}"></div>`;
  }).join('')}${gasRows(item,offset)}</div>`;
}
 
const gasRows=(item,offset)=>item.id==='plate-gases'&&offset===0?[['O₂ en la placa','plate-o2'],['CO₂ en la placa','plate-co2']].map(([label,kind])=>`<div class="row"><span>${label}</span><output data-medium-reading="${kind}" aria-label="${label}">—</output></div>`).join(''):'';
export function renderCatalogModule(id,{name,nodeId,variant,values={},classes=''}){
  if(id==='contamination-experiment')return renderContaminationModule();
  const designed=renderDesignedModule(id,{name,nodeId,variant,values});if(designed)return designed;
  const item=moduleDefinition(id,name,variant);if(!item)return '';
  return `<section class="module catalog-module ${classes}" data-module="${id}" data-module-option="${id}" data-module-kind="${item.kind}"${FILAS[id]?` data-propia="${id}"`:''}><h3>${escape(item.title)}</h3>${renderModuleContent(item,{name,nodeId,values})}</section>`;
}
 
const NOTAS_CALCULADAS=['targets','spawn-rate','airflow','geometry','substrate-moisture','dose-reading','efficiency','condensation',...Object.keys(FILAS_DEL_MAPA)];
export function moduleCardHeight(item){
   
  if(item.id==='contamination-experiment')return 331;
  return Math.max(168,56+item.fields.length*32+item.sections.reduce((height,s)=>height+44+(s.data?64:s.fields.length*32),0)+(item.surface?88:0)+(NOTAS_CALCULADAS.includes(item.id)?64:FILAS[item.id]||esMedible(item)?48:notaDeModulo(item)?28:0)+(item.id==='plate-gases'?64:0)+(item.id==='airflow'?64:0));
}
