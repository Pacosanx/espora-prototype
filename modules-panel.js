import {record,onScenarioChange} from './cultivation-scenario.js';
import {dateLabel} from './calendar.js';
 
 
const nuevo=()=>typeof window!=='undefined'&&window.esporaProject==='new';
const originTrace=()=>`${nuevo()?'Sustrato · Inoculación':'Sustrato 3 · Inoculación 2'}, ${dateLabel(record('bulk-inoculation').time).replace(' h','')}`;
const growthStart=()=>dateLabel(record('primordia').time).replace(' h','');
 
const FECHAS=[['Inicio de condiciones','fruiting'],['Primeros primordios','primordia'],['Setas adultas','adult']];
const fecha=id=>{const r=record(id);return Number.isFinite(r?.time)&&r.time<=1?dateLabel(r.time):'—';};
onScenarioChange(()=>{if(typeof document!=='undefined')for(const [,id] of FECHAS){const o=document.getElementById('module-date-'+id);if(o)o.textContent=fecha(id);}});
onScenarioChange(()=>{if(typeof document==='undefined')return;const o=document.getElementById('module-origin-trace'),g=document.getElementById('module-growth-start');if(o)o.textContent=originTrace();if(g)g.textContent=growthStart();});
if(typeof window!=='undefined')window.addEventListener('espora-fields',()=>{const c=document.getElementById('module-cultivo'),o=document.getElementById('module-origin-trace');if(c)c.textContent=nuevo()?'Proyecto nuevo':'PO-W-2024';if(o)o.textContent=originTrace();});
import {renderReading,renderModuleSection} from '/espora-prototype/design-system/components/reading.js';
import {linked} from './linked-fields.js';
const reading=(label,id,value='—')=>renderReading(label,value,{id});
 
const protocol=(label,key)=>renderReading(label,linked(key,'—',true),{html:true});
const originLink=name=>`<div class="module-datum"><span>Nodo de origen</span><button class="module-origin" data-origin="${name}"><span>${name}</span><svg class="module-origin-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 13.5 17 7M10 7h7v7"/></svg></button></div>`;
const module=(label,body='',open=false)=>renderModuleSection(label,body,{open});
export function modulesPanel(config){if(config)return config.map(group=>`<p class="module-category">${group.label}</p>`+group.modules.map(m=>module(m.label,m.html||m.readings.map(r=>reading(...r)).join(''),m.open)).join('')).join('');return `<p class="module-category">SE EDITAN EN EL MAPA</p>
 ${module('SUSTRATO DE FRUCTIFICACIÓN',protocol('Tipo','substrate3-0')+originLink('Sustrato 3'))}${module('FRUCTIFICACIÓN',FECHAS.map(([label,id])=>reading(label,'module-date-'+id,fecha(id))).join('')+originLink('Sustrato 3'))}
 ${module('ESTERILIZACIÓN 2',protocol('Temperatura','sterilization2-0')+protocol('Tiempo','sterilization2-1')+protocol('Presión','sterilization2-2')+protocol('Tamaño','sterilization2-3')+originLink('Esterilización 2'))}
 ${module('SUSTRATO 2',protocol('Sustrato','substrate2-0')+protocol('Cantidad','substrate2-1')+originLink('Sustrato 2'))}
 ${module('HUMIDIFICACIÓN 1',protocol('Tipo','humid-small-0')+protocol('Capacidad','humid-small-1')+protocol('Material','humid-small-2')+protocol('Cobertura','humid-small-3')+originLink('Humidificación 1'))}
 ${module('INOCULACIÓN 1',protocol('Material','inoculation1-0')+protocol('Puntos','inoculation1-1')+protocol('Fragmentos','inoculation1-2')+protocol('Técnica','inoculation1-3')+originLink('Inoculación 1'))}
 ${module('SPAWN',protocol('Sustrato','spawn-0')+protocol('Cantidad','spawn-1')+protocol('Contenedor','spawn-2')+originLink('Spawn'))}
 ${module('INOCULACIÓN 2',protocol('Técnica','inoculation2-0')+protocol('Spawn rate','inoculation2-1')+originLink('Inoculación 2'))}
 ${module('HUMIDIFICACIÓN',protocol('Tipo','humid-0')+protocol('Frecuencia','humid-use-0')+protocol('Volumen por ciclo','humid-use-1')+originLink('Humidificación 2'))}
 <p class="module-category">LECTURA</p>
 ${module('AMBIENTE',reading('Humedad relativa','environment-humidity','88 %')+reading('CO₂','environment-co2')+reading('Iluminación','environment-light')+originLink('Sustrato 3'),true)}
 ${module('CEPA Y TRAZABILIDAD',reading('Cultivo','module-cultivo','PO-W-2024')+reading('Origen','module-origin-trace',originTrace()),true)}
 ${module('MORFOLOGÍA 3D',reading('Diámetro del sombrero','module-cap-diameter')+reading('Grosor del sombrero','module-cap-thickness')+reading('Altura total','module-height')+reading('Diámetro del pie','module-stem-diameter')+reading('Cara inferior',null,'Himenio laminar')+reading('Concentración','module-concentration','Sin marcador'),true)}
 ${module('CRECIMIENTO',reading('Inicio','module-growth-start',growthStart())+reading('Momento actual','module-current-time')+reading('Desarrollo','module-growth'))}
 ${module('ESPORULACIÓN',reading('Origen',null,'Himenio laminar')+reading('Cantidad','module-spore-count'))}
 ${module('MARCADORES VINCULADOS','<div id="module-markers" class="module-marker-list">Sin marcadores</div>')}`;}
