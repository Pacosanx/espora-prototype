import {cultivationAt,record,DAY_SPAN,profileValue,extractionSuccessAt} from './cultivation-scenario.js';
import {growthAt,dateLabel} from './calendar.js';
import {medidaSeta} from './medidas-seta.js';
import {setPlateLag,inoculumLag} from './plate-growth.js';
const number=(n,digits=1)=>n.toLocaleString('es-AR',{maximumFractionDigits:digits});
function read(node,label,value){for(const row of node.querySelectorAll('.row'))if(row.querySelector('span')?.textContent===label){const output=row.querySelector('output');if(output)output.textContent=value;}}
let previews=null;
export function setCultivationPreviews(value){previews=value;}
function preview(node,time,key,visible=true,empty='Sin primordios en este instante'){
 const host=node.querySelector('.simulation-preview,.primordium-preview,.substrate-simulation');if(!host)return;
 const img=host.querySelector('img'),status=host.querySelector('[data-simulation-status]');
 const opening=document.querySelector('.node[data-id="substrate3"] [data-module="fruiting-opening"]')?.dataset;
 const matches=previews&&Math.abs(previews.time-time)<.00001&&(!opening||['enabled','height','angle','sizeMm'].every(k=>String(previews.opening[k])===opening['opening'+k[0].toUpperCase()+k.slice(1)]));
 const source=visible&&previews?.[key];
 host.setAttribute('aria-busy',String(visible&&!matches));
 img.hidden=!source;status.hidden=Boolean(source);
 status.textContent=visible?(matches?'Sin superficie visible en este instante':'Preparando simulación…'):empty;
 if(source){if(img.src!==source)img.src=source;img.alt=(key==='substrate'?'Sustrato 3':key==='mushrooms'?'Seta individual':'Primordio · estadio inicial')+' · '+dateLabel(previews.time);host.dataset.previewTime=String(previews.time);}
 else delete host.dataset.previewTime;
}
export function renderCultivationNodes(time){
  
 const inoculo=document.querySelector('[data-field="strain-type"]');if(inoculo)setPlateLag(inoculumLag(inoculo.value).days);
 const s=cultivationAt(time),age=n=>n===null?'Pendiente':number(n)+' días',g=growthAt(time);
 const openingActive=document.querySelector('.node[data-id="substrate3"] [data-module="fruiting-opening"]')?.dataset.openingEnabled!=='false';
 const fruit={...s,pins:openingActive&&s.pins,adult:openingActive&&s.adult,pinAge:openingActive?s.pinAge:null};
 for(const node of document.querySelectorAll('.node')){
  const id=node.dataset.id;
  let state='',days=null;
  if(id==='extraction'){
   const module=node.querySelector('.extraction-success');
   if(module){
    const probability=extractionSuccessAt(time);
    module.querySelector('.metric').textContent=number(probability)+' %';
    module.querySelector('.meter i').style.width=probability+'%';
    module.querySelector('.meter').setAttribute('aria-valuenow',String(probability));
    module.title='Extracción propuesta en '+dateLabel(time)+'. Estimación ilustrativa según el estado de la placa en ese instante; no recalcula la transferencia registrada.';
   }
  }
  if(id==='petri'){const image=node.querySelector('.mycelium-crop img');if(image&&!image.parentElement.dataset.livePreview){const frame=[1,4,7,10,14].reduce((a,b)=>Math.abs(b-s.day)<Math.abs(a-s.day)?b:a,1);image.src='./assets/plate-day-'+frame+'.png';image.alt='Placa de Petri · registro ilustrativo del día '+frame;
    
   const lejos=Math.abs(frame-s.day)>2&&document.documentElement.classList.contains('timeline-embed'),crop=image.parentElement;if(lejos)crop.dataset.pendiente=__en(`Calculando el día ${Math.floor(s.day)}…`);else delete crop.dataset.pendiente;const punto=node.querySelector('.spatial-marker');if(lejos&&punto)punto.hidden=true;}state=s.plate<1?'Colonización de agar':'Cultivo de origen conservado';days=s.day-1;}
  if(id==='spawn'){state=s.grainPhase;days=s.grainAge;const m=node.querySelector('.colonization');if(m){m.querySelector('.metric').textContent=number(s.grain*100)+' %';m.querySelector('.meter i').style.width=s.grain*100+'%';const duration=record('spawn-ready').at-record('grain-inoculation').at,u=Math.max(0,Math.min(1,(s.day-record('grain-inoculation').at)/duration));m.querySelector('output').textContent=number(600*u*(1-u)/duration)+' %/día';m.title=state;}}
  if(id==='substrate3'){state=openingActive?s.bulkPhase:'Sin abertura de fructificación';days=s.bulkAge;node.dataset.bulkProgress=String(s.bulk);preview(node,time,'substrate');read(node,'Humedad del sustrato',s.bulkAge===null?'—':number(profileValue('humidity',3,s.day))+' %');}
  if(id==='primordia'||id==='mushrooms'){state=!openingActive?'Sin abertura de fructificación':!fruit.pins?'Pendiente de primordios en Sustrato 3':id==='primordia'?'Primordios':fruit.adult?'Setas adultas':'En desarrollo';days=fruit.pinAge;preview(node,time,id,fruit.pins,openingActive?'Sin primordios en este instante':'Sin abertura de fructificación');read(node,'Cantidad detectada',fruit.pins?'7':'0');read(node,'Estado',state);read(node,'Cuerpos fructíferos',fruit.pins?'7':'0');read(node,'Estadio',state);read(node,'Días desde primordio',age(days));for(const [label,cual] of [['Diámetro de sombrero','sombrero'],['Longitud de tallo','pie']])read(node,label,fruit.pins?medidaSeta(cual,g).toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1})+' mm':'—');read(node,'Diámetro actual',fruit.pins?'3,2 mm':'—');read(node,'Diámetro proyectado',fruit.pins?'9 mm':'—');read(node,'Simetría',fruit.pins?'0,88':'—');}
  if(['extraction','inoculation1','inoculation2'].includes(id)){const r=record({extraction:'extraction',inoculation1:'grain-inoculation',inoculation2:'bulk-inoculation'}[id]);state=s.day<r.at?'Intervención pendiente':'Intervención registrada';days=s.day<r.at?null:s.day-r.at;}
  if(id==='humidificationSmall'){state=s.day<15?'Pendiente':s.day<30?'Control del ambiente exterior':'Período de incubación finalizado';days=s.day<15?null:s.day-15;}
  if(id==='humidification'){state=!s.fruiting?'Pendiente de fructificación':'Control del ambiente de fructificación';days=!s.fruiting?null:s.day-record('fruiting').at;}
  node.dataset.cultivationState=state;node.dataset.cultivationAge=days===null?'':String(days);
  if(id==='contamination'&&!node.querySelector('[data-mold-reading]')){read(node,'Nivel',s.day<24?'Sin observación':'4 %');read(node,'Organismo detectado',s.day<24?'—':'Trichoderma sp.');read(node,'Estado',s.day<24?'Sin registro':'Observación en la placa · día 24');}
 }
}
