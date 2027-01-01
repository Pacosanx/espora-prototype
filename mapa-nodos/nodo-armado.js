 
 
 
import {createNewNodeDefinition} from './new-node-templates.js';
import {renderNodeShell} from './node-shell.js';
import {CONTROL_INICIAL,catalogNameForNode} from './node-catalog.js';
import {enhanceNumericFields,enhanceStrainCodes,enhanceWrittenFields} from './field-controls.js';
import {installDesignedToolControls} from './designed-node-templates.js';
import {installFruitingOpening} from './fruiting-opening.js';
import {installInoculumControls} from './inoculum.js';
import {installFieldEffectNotes} from './campo-sin-efecto.js';
import {renderNewReadings,renderSetaReadings,renderVistas} from './new-readings.js';
import {renderOwnReadings} from './propias-readings.js';
import {renderTraceReadings} from './trace-readings.js';
import {renderVistasConectadas} from './vista-conectada.js';
import {etiquetarModulos} from './module-layout.js';
import {papeles} from './papeles.js';
import {airChanges} from './airflow.js';
import {nodeChart} from './node-charts.js';

 
export function crearNodo({name,category,id,x=0,y=0,designVariant},fields){
  const n=createNewNodeDefinition(name,category,id,x,y,designVariant);
  n.baseHeight=n.height;n.addedModules=[];n.previewModuleId=null;
  const wrapper=document.createElement('div');wrapper.innerHTML=renderNodeShell(n);
  n.element=wrapper.firstElementChild;
  enhanceNumericFields(n.element);
  enhanceWrittenFields(n.element);
  enhanceStrainCodes(n.element);
  n.element.querySelectorAll('.module').forEach((m,i)=>{m.dataset.module ||=n.id+'-module-'+i;});
  for(const [campo,valor] of Object.entries(CONTROL_INICIAL[name]||{})){const input=n.element.querySelector(`[data-field="${id}-${campo}"]`);if(input){input.value=valor;fields[input.dataset.field]=input.value;}}
  return n;
}
export function updateHumidifierChart(el){
 const usage=el.querySelector('.water-use');if(!usage)return;
  
 const chart=usage.querySelector('.water-chart,.designed-chart'),valor=i=>usage.querySelector(`[data-field$="humid-use-${i}"]`)?.value,frequency=valor(0),volume=valor(1);if(!chart)return;
 if(!/\d/.test(frequency||'')||!(Number.parseFloat(String(volume||'').replace(',','.'))>0))return;
 chart.outerHTML=nodeChart('water','water-chart',{frequency,volume});
}
 
export function vestirNodo(n,fields,{propiedades=true}={}){
  const el=n.element;
  if(n.newNode&&n.kind==='designed')installFruitingOpening(el,{pending:true,onValues:values=>Object.assign(fields,values)});
  if(n.id==='extraction'||n.kind==='designed')installDesignedToolControls(el,{prepareControls:root=>{enhanceNumericFields(root);enhanceWrittenFields(root);}});
  installInoculumControls(el);
  installFieldEffectNotes(el,{propiedades});
  updateHumidifierChart(el);
}
 
export function nombrePorPapel(nodes,links,fields){
 const datos=nodes.map(n=>({id:n.id,name:catalogNameForNode(n),tipo:fields[[...n.element.querySelectorAll('[data-module="properties"] label')].find(l=>l.textContent.trim()==='Tipo')?.getAttribute('for')]||''}));
 const {bulk}=papeles(datos,links);
 return n=>{const name=catalogNameForNode(n);return name==='Sustrato'&&n.id!==bulk?'Medio de cultivo':name;};
}
 
export function lecturasProyectoNuevo({nodes,links,fields,time,morfologia=null}){
  const porPapel=nombrePorPapel(nodes,links,fields);
  renderNewReadings({nodes,time,catalogNameOf:porPapel});
  renderSetaReadings({nodes,time,catalogNameOf:catalogNameForNode,morfologia});
  renderOwnReadings({nodes,fields,time,catalogNameOf:porPapel});
  renderTraceReadings({nodes,links,time,catalogNameOf:porPapel});
}
 
export function montarVistaPrevia(root,{time=0,nuevo=true,propiedades=true}={}){
  const marco=root.querySelector('.preview-shared'),lugar=marco?.querySelector('.preview-full-node');if(!lugar)return null;
  const fields={},links=[],n=crearNodo({name:marco.dataset.previewName,category:marco.dataset.category,id:lugar.firstElementChild.dataset.id,designVariant:marco.dataset.variant||undefined},fields),nodes=[n];
  lugar.replaceChildren(n.element);
  vestirNodo(n,fields,{propiedades});etiquetarModulos(n.element);
  renderVistasConectadas({nodes,links,catalogNameOf:nombrePorPapel(nodes,links,fields)});
  if(nuevo)lecturasProyectoNuevo({nodes,links,fields,time});else renderVistas({nodes,time,catalogNameOf:catalogNameForNode});
  const aire=n.element.querySelector('[data-airflow-status]');if(aire)aire.textContent=airChanges({caudal:fields[`${n.id}-airflow-0`],unidad:fields[`${n.id}-airflow-1`]}).texto;
  n.element.querySelectorAll('input,select,button').forEach(control=>control.tabIndex=-1);
  return n;
}
