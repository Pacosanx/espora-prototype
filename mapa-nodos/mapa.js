import {PROJECT} from './project-config.js';
import {spawnProportion} from './spawn-rate.js';
import {airChanges} from './airflow.js';
import {geometryVolume} from './geometry-volume.js';
import {roomCO2,roomCO2Text} from './room-co2.js';
import {substrateMoisture,grams} from './substrate-moisture.js';
import {doseReading} from './dose-reading.js';
import {harvestReadings,harvestGrams} from './harvest-yield.js';
import {condensationReading} from './condensation.js';
import {renderVistasConectadas} from './vista-conectada.js';
import {renderSetaReadings,renderVistas} from './new-readings.js';
import {linkedEnvironment,TRANSMITEN,containerGases,compareTargets,formatEnvironment,environmentSources,READING_LABELS} from './environment-link.js';
import {LAST_DAY,calendarAt,timeAtDate,dayLabel,dateLabel} from './calendar.js';
import {PALETTE} from './palette.js';
import {additionalNodes,geometry} from './graph-nodes.js';
import {ajustarNodoAGrilla} from '../design-system/relieve/relieve-vivo.js';
import {initialNodes} from './designed-original-nodes.js';
import {renderNodeShell} from './node-shell.js';
import {createGraphCamera} from './graph-camera.js?output-link-drag';
import {crearNodo,vestirNodo,updateHumidifierChart,montarVistaPrevia,nombrePorPapel,lecturasProyectoNuevo} from './nodo-armado.js';
import {getModuleOptions,catalogNameForNode} from './node-catalog.js';
import {renderCatalogModule,moduleDefinition,moduleCardHeight} from './catalog-module-content.js';
import {variantForNode} from './designed-node-profiles.js';
import {renderExtractionTool,extractionTools} from './extraction-tools.js';
import {renderExtractionPreview} from './extraction-preview.js';
import {enhanceNumericFields,enhanceStrainCodes,enhanceWrittenFields} from './field-controls.js';
import {installSelectMenus} from './select-menu.js';
import {installDatePickers} from './date-picker.js';
import {installDishShapes,dishImage} from './plate-shape.js';
import {renderMedia} from './medium-readings.js';
import {renderLecturasDelMapa,SELECTOR_LECTURAS} from './lecturas-del-mapa.js';
import {inoculumPreview,updateInoculumReadings} from './inoculum.js';

import {markers as scenarioMarkers,cultivationAt,record,dayAtTime,DAY_SPAN} from './cultivation-scenario.js';
import {renderCultivationNodes,setCultivationPreviews} from './cultivation-nodes.js';
import {installFruitingOpening} from './fruiting-opening.js';
import {instalarDiseñoAdaptable,repartoDeSumados,filasDeSumados} from './module-layout.js';
import {installCultivationPreviewBridge} from './cultivation-preview-bridge.js';
import {installContaminationMap} from './contamination-map.js';
import {MODULES,CONTROL_DE} from './node-catalog.js';
import {createHistory} from './history.js';
import {veloNodes,veloLinks,veloLayout,veloMarkers,renderVeloReadings,renderVeloConjunto} from './velo-project.js';

installSelectMenus(document);
installDatePickers(document);
installDishShapes(document);

const emptyProject=PROJECT.empty;
const veloProject=PROJECT.velo;

const $=id=>document.getElementById(id);
const img=(file,alt='',className='')=>`<img src="./assets/figma/${file}" alt="${alt}" class="${className}" draggable="false">`;
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const field=(label,value,key,width)=>`<div class="row"><label for="${key}">${label}</label><input class="espora-map-field" id="${key}" data-field="${key}" data-default="${escape(value)}" value="${escape(value)}"${width?` style="width:${width}px"`:''}></div>`;
const reading=(label,value)=>`<div class="row"><span>${label}</span><output>${value}</output></div>`;
const module=(title,content,classes='',key='')=>`<section class="module ${classes}"${key?` data-module="${key}"`:''}><h3>${title}</h3>${content}</section>`;
const mycelium=()=>`<div class="mycelium-crop">${img('mycelium.png','Micelio en placa de Petri')}</div><span class="spatial-marker" hidden>${img('152af.svg')}<small>04</small></span>`;
const metric=(value,label,detail)=>`<div class="metric-body"><p class="metric">${value}</p><div class="meter"><i></i></div>${reading(label,detail)}</div>`;
const nodes=initialNodes({img,field,reading,module,metric,mycelium});

if(veloProject){nodes.splice(0,nodes.length,...veloNodes());}
else if(!emptyProject){nodes.push(...additionalNodes({img,field,reading,module,metric}));
nodes.forEach(n=>{const [x,y,width,height,type,figma]=geometry[n.id];Object.assign(n,{x,y,width,height,type,figma:`748:${figma+193000}`});});}
else nodes.length=0;
function renderNode(n){return renderNodeShell(n,{selected:n.id==='petri'&&!emptyProject});}
$('nodes').innerHTML=nodes.map(renderNode).join('');
nodes.forEach(n=>{n.element=document.querySelector(`.node[data-id="${n.id}"]`);n.baseHeight=n.height;n.element.querySelectorAll('.module').forEach((m,i)=>{m.dataset.module ||=n.id+'-module-'+i;});});
 
enhanceNumericFields($('nodes'));
enhanceWrittenFields($('nodes'));
enhanceStrainCodes($('nodes'));
const state={selected:emptyProject?null:'petri',time:emptyProject?timeAtDate(1,'14:30'):timeAtDate(56,'12:00'),zoom:1,simplified:false,offset:{x:0,y:0},fields:{},playing:false,temporalZoom:1,visibleModules:['properties','empty','temperature','mycelium']};
let veloPreview=null;
const veloLecturasAhora=()=>renderVeloReadings(document,state.time,veloPreview,{fields:state.fields,links:camera?.getLinks?.()});
let lastLinked={};  
let lastMedia=new Map();  
let lastEnvironmentSources='{"sources":[],"linked":{}}';  
let noticeTimer,lastFocus,camera,fruitingOpeningControls,extractionPreview,standalonePreviewBridge,contaminationMap;
for(const n of nodes)Object.assign(state.fields,n.initialFields||{});
 
const embeddedTimeline=new URLSearchParams(location.search).get('embed')==='timeline'&&parent!==window;
let timelineParentReady=false;
function emit(type,detail){recordChange(type,detail);if(type==='connection-add'||type==='connection-remove')syncEnvironment();window.dispatchEvent(new CustomEvent(`espora:${type}`,{detail}));if(embeddedTimeline)parent.postMessage({source:'espora-node-map',type,detail},location.origin);persistProject(type);}
 
const STORE_KEY='espora:new:project:v1';
const PERSIST_EVENTS=new Set(['node-add','node-remove','node-change','node-move','modules-change','connection-add','connection-remove','autocomplete']);
let restoring=false,saveTimer=0;
 
let projectMarkers=[];
if(emptyProject){
  try{const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'null')?.markers;if(Array.isArray(saved))projectMarkers=saved.filter(m=>typeof m?.id==='string'&&typeof m.label==='string'&&m.time>=0&&m.time<=1);}catch{}
  window.esporaProjectMarkers={get:()=>projectMarkers,set(list){if(JSON.stringify(list)===JSON.stringify(projectMarkers))return;projectMarkers=list;clearTimeout(saveTimer);saveTimer=setTimeout(saveProject,150);}};
  window.dispatchEvent(new Event('espora-marcadores-guardados'));
}
function persistProject(type){
  if(!emptyProject||restoring||!camera||!PERSIST_EVENTS.has(type))return;
  clearTimeout(saveTimer);saveTimer=setTimeout(saveProject,150);
}
function saveProject(){
  try{localStorage.setItem(STORE_KEY,JSON.stringify({v:1,sequence:newNodeSequence,
    nodes:nodes.map(n=>({id:n.id,name:n.catalogName,x:n.x,y:n.y,designVariant:n.designVariant,addedModules:[...(n.addedModules||[])],hiddenModules:[...(n.hiddenModules||[])]})),
    links:camera.getLinks().map(({from,to})=>({from,to})),fields:state.fields,markers:projectMarkers,report:reportSnapshot(),savedAt:Date.now()}));}catch{}
}
 
function reportSnapshot(){
  return nodes.map(n=>({id:n.id,title:n.title,category:n.category||({green:'Fungi',pink:'Ambiente',cyan:'Herramienta'}[n.type]||''),
    modules:[...n.element.querySelectorAll('.module')].filter(m=>!m.hidden&&m.querySelector('[data-field]')).map(m=>({
      title:m.querySelector('h3')?.textContent.trim()||'Módulo',
      fields:[...m.querySelectorAll('[data-field]')].map(input=>({label:(m.querySelector(`label[for="${CSS.escape(input.id)}"]`)||input.closest('.row')?.querySelector('label,span'))?.textContent.trim()||input.dataset.field,value:input.value}))
    }))}));
}
function notify(message,action){$('notice').textContent=message;if(action){const button=document.createElement('button');button.type='button';button.textContent=action.label;button.onclick=()=>{$('notice').hidden=true;button.blur();action.run();};$('notice').append(button);}$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,action?8000:4200);}
function closePopover(){const anchor=lastFocus;$('popover').hidden=true;document.querySelectorAll('#connections .link-elegida').forEach(path=>path.classList.remove('link-elegida'));anchor?.setAttribute('aria-expanded','false');return anchor;}

function selectedElement(){return nodes.find(n=>n.id===state.selected)?.element;}
function pendingModules(){return [...(selectedElement()?.querySelectorAll('.module')||[])].filter(m=>[...m.querySelectorAll('[data-field]:not([data-manual])')].some(input=>!input.value.trim())||(!m.classList.contains('catalog-module')&&Boolean(m.querySelector('[data-autocomplete-image][hidden]'))));}
function updateAutocomplete(){const button=document.querySelector('[data-action="autocomplete"]');button.disabled=!state.selected||pendingModules().length===0;button.title=button.disabled?(!state.selected?'Elegí un nodo para completar sus módulos':selectedElement()?.classList.contains('new-node')?'Ingresá los valores en los módulos':'Todos los módulos están completos'):'Completar módulos pendientes';}
 
function updateToolbar(){
  if(emptyProject&&!veloProject){
    let box=$('map-empty');
    if(!box){
      box=document.createElement('section');box.id='map-empty';box.setAttribute('aria-label','Proyecto vacío');
      box.innerHTML='<h2>El mapa está vacío</h2><p>Agregá un nodo o empezá con un recorrido ya conectado.</p><div><button type="button" data-empty="nodes">Agregar nodos</button><button type="button" data-empty="templates">Empezar con una plantilla</button><button type="button" data-empty="previous">Recuperar el anterior</button></div>';
      box.onclick=event=>{const action=event.target.closest('[data-empty]')?.dataset.empty;if(action==='previous')projectCommands['restore-previous']();else if(action)emit('catalog-open',{category:action==='templates'?'Templates':null});};
      $('map').after(box);
    }
    box.hidden=nodes.length>0;box.querySelector('[data-empty=previous]').hidden=!read(PREVIOUS_KEY);
  }
  const bar=$('selection-toolbar'),title=nodes.find(n=>n.id===state.selected)?.title;bar.hidden=false;
  bar.setAttribute('aria-label',title?'Herramientas de '+title:'Herramientas del mapa');
  const modules=bar.querySelector('[data-action=modules]');modules.disabled=!title;modules.title=title?'':'Elegí un nodo para agregarle módulos';
  bar.querySelector('[data-action=nodes]').setAttribute('aria-haspopup',title?'menu':'false');
}
function selectNode(id){
  if(id&&!nodes.some(n=>n.id===id))id=null;
  if(state.selected!==id)clearModulePreview();
  state.selected=id;
  nodes.forEach(n=>{const active=n.id===id;n.element.classList.toggle('selected',active);n.element.querySelector('.node-title').setAttribute('aria-pressed',String(active));});
  updateToolbar();
  camera?.renderMini();updateAutocomplete();closePopover();emit('node-select',{nodeId:id});
}
 
function fit(){camera.fit();if(veloProject)camera.focusNode('vn-seta');}
function focusNode(id){camera.focusNode(id);}
let pendingOpeningFocus=false,openingFocusFrame=0;
function scheduleOpeningFocus(){
  if(!pendingOpeningFocus||openingFocusFrame)return;
  openingFocusFrame=requestAnimationFrame(()=>{
    openingFocusFrame=0;
    if(!pendingOpeningFocus||!$('map').clientWidth||!$('map').clientHeight)return;
     
     
    camera.resize();focusNode('substrate3');fruitingOpeningControls?.focus({preventScroll:true});
    pendingOpeningFocus=false;
  });
}
function highlightNode(id){if(!nodes.some(n=>n.id===id))return;camera.fitAll();selectNode(id);}
function searchNodes(query){const normalized=String(query||'').trim().toLocaleLowerCase('es');const matches=nodes.filter(n=>(n.title+' '+__en(n.title)).toLocaleLowerCase('en').includes(normalized));nodes.forEach(n=>n.element.classList.toggle('dim',Boolean(normalized)&&!matches.includes(n)));if(matches.length===1)focusNode(matches[0].id);}
 
$('map').before($('selection-toolbar'));
const zoomBar=document.createElement('div');zoomBar.id='map-zoom';zoomBar.setAttribute('role','group');zoomBar.setAttribute('aria-label','Zoom del mapa');
zoomBar.innerHTML='<button type="button" data-zoom="-1" aria-label="Alejar" title="Alejar (−)">−</button><output aria-live="off"></output><button type="button" data-zoom="1" aria-label="Acercar" title="Acercar (+)">+</button><button type="button" data-zoom="all" title="Ver todos los nodos (0)">Ver todo</button>';
$('map').after(zoomBar);
zoomBar.onclick=event=>{const zoom=event.target.closest('[data-zoom]')?.dataset.zoom;if(zoom==='all')camera.fitAll();else if(zoom)camera.zoomStep(Number(zoom));};
function renderZoom(scale){zoomBar.querySelector('output').textContent=scale===null?'Todo':Math.round(scale*100)+' %';zoomBar.querySelector('[data-zoom="-1"]').disabled=scale===null;}
camera=createGraphCamera({nodes,state,selectNode,emit,closePopover,graphLinks:veloProject?veloLinks:emptyProject?[]:undefined,layout:veloProject?veloLayout:emptyProject?{}:undefined,emptyProject,onLinkPick:showLinkMenu,onZoom:renderZoom});
 
instalarDiseñoAdaptable({root:$('nodes'),nodes,renderCamera:()=>camera.renderCamera()});
document.querySelector('.brand').onclick=()=>{fit();selectNode(emptyProject?null:veloProject?'vn-seta':'petri');};
document.querySelector('.close-app').onclick=()=>selectNode(null);
function bindNode(n){
  const el=n.element;
  if(n.id==='substrate3')fruitingOpeningControls=installFruitingOpening(el,{emit:(type,detail)=>{renderTime();emit(type,detail);},onValues:values=>Object.assign(state.fields,values)});
  if(n.id==='extraction'){
    const card=el.querySelector('.graph-tool');card.classList.add('designed-module');
    card.innerHTML='<h3>Herramienta</h3>'+renderExtractionTool(n.id,'Asa de siembra');
  }
  vestirNodo(n,state.fields,{propiedades:!veloProject});
  el.addEventListener('click',event=>{if(state.selected!==n.id)selectNode(n.id);if(event.target.closest('.more'))showActions('node',event.target.closest('button'));else if(event.target.closest('.port'))showActions(event.target.closest('.input')?'input':'output',event.target.closest('button'));else if(event.target.closest('[data-preview]'))openPreview(event.target.closest('[data-preview]'),n);});
  el.addEventListener('contextmenu',event=>{event.preventDefault();event.stopPropagation();selectNode(n.id);showActions('node',el.querySelector('.more'));});
  for(const type of ['pointerdown','focusin'])el.addEventListener(type,()=>anotarValores(el),true);
  el.addEventListener('input',event=>{const input=event.target.closest('[data-field]');if(!input)return;
    registrarValor(n,input);
    state.fields[input.dataset.field]=input.value;updateAutocomplete();syncEnvironment();
    if(input.closest('.water-use'))updateHumidifierChart(el);
    emit('node-change',{nodeId:n.id,field:input.dataset.field,value:input.value});
  });
}
nodes.forEach(bindNode);
if(veloProject)for(const n of nodes){renderReadingModules(n);for(const input of n.element.querySelectorAll('[data-field]'))if(state.fields[input.dataset.field]!==undefined)input.value=state.fields[input.dataset.field];}
if(!emptyProject&&!veloProject){
 contaminationMap=installContaminationMap({root:$('nodes'),onChange:(config,{restart=false}={})=>{if(restart&&!embeddedTimeline){state.time=0;renderTime();}emit('contamination-change',{nodeId:'contamination',config,restart});}, 
 onResize:()=>camera.renderCamera(),onModel:lecturasDelMapa});
 const contaminationNode=nodes.find(n=>n.id==='contamination');contaminationNode.addedModules=['contamination-experiment'];renderReadingModules(contaminationNode);
}

 
 
function renderDifferential(){
 for(const n of nodes){
  const card=n.element.querySelector('.temperature,[data-module="surface-temperature"]');if(!card)continue;
  const output=[...card.querySelectorAll('.row')].find(row=>row.querySelector('span')?.textContent.trim()==='Diferencial con ambiente')?.querySelector('output');if(!output)continue;
  const match=(card.querySelector('.metric')?.textContent||'').replace(',','.').match(/-?\d+(?:\.\d+)?/),ambient=lastLinked[n.id]?.temperature?.value;
  const diff=match&&Number.isFinite(ambient)?Number(match[0])-ambient:null;
  const text=diff===null?'—':`${diff>0?'+':diff<0?'−':''}${Math.abs(diff).toFixed(1).replace('.',',')} °C`;
  if(output.textContent!==text)output.textContent=text;
  if(n.id==='petri')card.querySelector('.metric').title='Promedio de todo el agar, según la simulación';
  output.title=diff===null?'Conectá un nodo de temperatura a la placa para comparar':'Temperatura de superficie menos temperatura del ambiente conectado';
 }
}
let morfologiaDelShell=null; 
function papelDeNodos(){return nombrePorPapel(nodes,camera?.getLinks?.()||[],state.fields);}
function lecturasNuevas(){if(emptyProject&&!veloProject)lecturasProyectoNuevo({nodes,links:camera?.getLinks?.()||[],fields:state.fields,time:state.time,morfologia:morfologiaDelShell});}
function vistasConectadas(){const links=camera?.getLinks?.();if(links)renderVistasConectadas({nodes,links,catalogNameOf:papelDeNodos()});
  if(links&&(!emptyProject||veloProject))renderVistas({nodes:nodes.filter(n=>n.newNode||n.addedModules?.length),time:state.time,catalogNameOf:catalogNameForNode});}
function transmiteAmbiente(id){const n=nodes.find(item=>item.id===id);return Boolean(n)&&TRANSMITEN.has(catalogNameForNode(n));}
 
 
 
function lecturasDelMapa(){
  const links=camera?.getLinks?.();if(!links)return;
   
  if(!$('nodes').querySelector(SELECTOR_LECTURAS))return;
   
  const campos=Object.fromEntries([...$('nodes').querySelectorAll('[data-field]')].map(input=>[input.dataset.field,{value:input.value}]));
  const titulo=id=>nodes.find(item=>item.id===id)?.title||id;
  renderLecturasDelMapa({nodes,links,media:lastMedia,ambiente:lastLinked,campos,titulo,catalogNameOf:catalogNameForNode,simulaMoho:Boolean(contaminationMap),
    contaminacion:contaminationMap?.getReadings(dayAtTime(state.time))||null});
}
function syncEnvironment(){
  const links=camera?.getLinks?.();if(!links)return;
   
  const media=renderMedia({nodes,links,fields:state.fields});lastMedia=media;
   
   
  const sources=environmentSources(nodes,state.fields),linked={};
  for(const n of nodes){
    const found={...linkedEnvironment(n.id,links,state.fields,transmiteAmbiente),...containerGases(n.id,state.fields)};
    if(Object.keys(found).length)linked[n.id]=Object.fromEntries(Object.entries(found).map(([parameter,r])=>[parameter,{value:r.value,unit:r.unit,decimals:r.decimals}]));
  }
   
   
  for(const n of nodes){const ph=media.get(n.id)?.ph;if(!ph)continue;linked[n.id]={...linked[n.id],ph:{value:Math.round(ph.value*100)/100,unit:'',decimals:1}};sources.push({nodeId:n.id,title:n.title,parameter:'ph',value:Math.round(ph.value*100)/100,unit:'',startDay:null,durationDays:null});}
  lastLinked=linked;renderDifferential();
  vistasConectadas();
  const key=JSON.stringify({sources,linked});
  if(key!==lastEnvironmentSources){lastEnvironmentSources=key;emit('environment-change',{sources,linked});}
  if(veloProject)veloLecturasAhora();
   
  for(const n of nodes){
    const status=n.element.querySelector('[data-targets-status]');if(!status)continue;
    const result=compareTargets(n.id,state.fields,{...linkedEnvironment(n.id,links,state.fields,transmiteAmbiente),...containerGases(n.id,state.fields)});
    if(status.textContent!==result.texto)status.textContent=result.texto;
    status.dataset.targetsStatus=result.estado;
  }
  lecturasNuevas();
   
  for(const n of nodes){
    const status=n.element.querySelector('[data-spawn-status]');if(!status)continue;
    const result=spawnProportion(n.id,state.fields);
    if(status.textContent!==result.texto)status.textContent=result.texto;
    status.dataset.spawnStatus=result.estado;
  }
   
  const propertyValue=(nodeId,label)=>{
    const element=nodes.find(item=>item.id===nodeId)?.element;
    const field=[...(element?.querySelectorAll('[data-module="properties"] label')||[])].find(item=>item.textContent.trim()===label)?.getAttribute('for');
    return field?state.fields[field]:undefined;
  };
  const neighbours=nodeId=>[...new Set(links.flatMap(link=>link.to===nodeId?[link.from]:link.from===nodeId?[link.to]:[]))];
  const catalogNameOf=nodeId=>{const node=nodes.find(item=>item.id===nodeId);return node?catalogNameForNode(node):null;};
  for(const n of nodes){
    const status=n.element.querySelector('[data-airflow-status]');if(!status)continue;
    const owner=[n.id,...links.filter(link=>link.to===n.id).map(link=>link.from)].find(id=>String(propertyValue(id,'Volumen')??'').trim());
    const field=index=>state.fields[`${n.id}-airflow-${index}`];
    const result=airChanges({caudal:field(0),unidad:field(1),tipeadas:field(3),volumen:owner&&propertyValue(owner,'Volumen'),unidadVolumen:owner&&propertyValue(owner,'Unidad')});
    if(status.textContent!==result.texto)status.textContent=result.texto;
    status.dataset.airflowStatus=result.estado;
     
    const co2Note=n.element.querySelector('[data-room-co2]');if(!co2Note)continue;
    const kilos=neighbours(n.id).filter(id=>['Sustrato','Spawn'].includes(catalogNameOf(id))).map(id=>grams(`${propertyValue(id,'Cantidad')??''} ${propertyValue(id,'Unidad')??''}`)).filter(g=>g>0).reduce((sum,g)=>sum+g/1000,0);
    const temperature=Number.parseFloat(String(state.fields[`${n.id}-temperature-control-0`]??'').replace(',','.'));
    const co2=roomCO2({masaKg:kilos,etapa:catalogNameOf(n.id)==='Cámara de fructificación'?'fructificacion':'incubacion',
      temperatura:Number.isFinite(temperature)?temperature:linkedEnvironment(n.id,links,state.fields,transmiteAmbiente).temperature?.value,caudalM3h:result.caudalM3h});
    const text=roomCO2Text(co2,kilos)||'';
    co2Note.hidden=!text;if(co2Note.textContent!==text)co2Note.textContent=text;
    co2Note.dataset.roomCo2=co2?.ppm==null?'':String(Math.round(co2.ppm));
  }
   
  for(const n of nodes){
    const status=n.element.querySelector('[data-dose-status]');if(!status)continue;
    const source=links.find(link=>link.to===n.id)?.from,sourceNode=nodes.find(item=>item.id===source);
    const result=doseReading({masaSpawn:state.fields[`${n.id}-spawn-rate-2`],inicio:state.fields[`${n.id}-schedule-0`]||propertyValue(n.id,'Inicio'),origen:sourceNode?.title});
    if(status.textContent!==result.texto)status.textContent=result.texto;
    status.dataset.doseStatus=result.estado;
    const lecturas=result.lecturas||{};
    ['cantidad','unidad','instante','origen'].forEach((key,index)=>{const output=n.element.querySelector(`[data-reading="dosis-${index}"]`);const value=lecturas[key]??'—';if(output&&output.textContent!==value)output.textContent=value;});
  }
   
  for(const n of nodes){
    const status=n.element.querySelector('[data-condensation-status]');if(!status)continue;
    const own=key=>Number.parseFloat(String(state.fields[`${n.id}-${key}-0`]??'').replace(',','.')),linked=linkedEnvironment(n.id,links,state.fields,transmiteAmbiente);
    const temperature=Number.isFinite(own('temperature-control'))?own('temperature-control'):linked.temperature?.value;
    const humidity=Number.isFinite(own('humidity-control'))?own('humidity-control'):linked.humidity?.value;
    const result=condensationReading(temperature,humidity);
    if(status.textContent!==result.texto)status.textContent=result.texto;
    status.dataset.condensationStatus=result.estado;
    ['cobertura','rocio','diferencial','fuente'].forEach((key,index)=>{const output=n.element.querySelector(`[data-reading="rocio-${index}"]`);const value=result.lecturas?.[key]??'—';if(output&&output.textContent!==value)output.textContent=value;});
  }
   
   
  const upstreamSubstrate=nodeId=>{const seen=new Set([nodeId]);let frontier=[nodeId];
    while(frontier.length){const next=[];for(const id of frontier)for(const link of links)if(link.to===id&&!seen.has(link.from)){if(catalogNameOf(link.from)==='Sustrato')return link.from;seen.add(link.from);next.push(link.from);}frontier=next;}
    return null;};
  const harvests=nodes.filter(n=>n.element.querySelector('[data-reading^="rendimiento-"],[data-harvest-status]'));
  const harvestSource=new Map(harvests.map(n=>[n.id,upstreamSubstrate(n.id)]));
  for(const n of harvests){
    const source=harvestSource.get(n.id);
    const acumuladoG=source?nodes.filter(m=>catalogNameOf(m.id)==='Cosecha'&&upstreamSubstrate(m.id)===source).reduce((sum,m)=>sum+(harvestGrams(propertyValue(m.id,'Masa cosechada'))||0),0):0;
    const result=harvestReadings({masa:propertyValue(n.id,'Masa cosechada'),oleada:propertyValue(n.id,'Oleada'),acumuladoG,sustratoCantidad:source?`${propertyValue(source,'Cantidad')??''} ${propertyValue(source,'Tipo')??''}`:undefined});
    const status=n.element.querySelector('[data-harvest-status]');
    if(status){if(status.textContent!==result.texto)status.textContent=result.texto;status.dataset.harvestStatus=result.estado;}
    const write=(prefix,keys,values)=>keys.forEach((key,index)=>{const output=n.element.querySelector(`[data-reading="${prefix}-${index}"]`);const value=values?.[key]??'—';if(output&&output.textContent!==value)output.textContent=value;});
    write('rendimiento',['masa','unidad','oleada','acumulado'],result.rendimiento);
    write('eficiencia',['fresca','seca','eficiencia','fuente'],result.eficiencia);
  }
   
  for(const n of nodes){
    const status=n.element.querySelector('[data-moisture-status]');if(!status)continue;
    const hasHydration=!!n.element.querySelector(`[data-field="${n.id}-hydration-0"]`);
    const substrate=neighbours(n.id).find(id=>catalogNameOf(id)==='Sustrato');
    const field=index=>state.fields[`${n.id}-hydration-${index}`];
    const result=hasHydration?substrateMoisture({agua:field(0),unidad:field(1),instante:field(3),
      ...(substrate?{cantidad:propertyValue(substrate,'Cantidad'),unidadCantidad:propertyValue(substrate,'Unidad'),estado:`${propertyValue(substrate,'Estado inicial')??''} ${propertyValue(substrate,'Tipo')??''}`}:{})})
      :{estado:'sin-hidratacion',texto:'Se calcula en un nodo con «Hidratación»: agua añadida / (sustrato seco + agua).'};
    if(status.textContent!==result.texto)status.textContent=result.texto;
    status.dataset.moistureStatus=result.estado;
    const lecturas=result.lecturas||{};
    ['humedad','base','metodo','instante'].forEach((key,index)=>{const output=n.element.querySelector(`[data-reading="moisture-${index}"]`);const value=lecturas[key]??'—';if(output&&output.textContent!==value)output.textContent=value;});
  }
   
  for(const n of nodes){
    const status=n.element.querySelector('[data-geometry-status]');if(!status)continue;
    const field=index=>state.fields[`${n.id}-geometry-${index}`];
     
    const result=geometryVolume({forma:field(0),dimensiones:field(1),volumen:String(field(2)??'').trim()?field(2):state.fields[`${n.id}-container-1`]});
    if(status.textContent!==result.texto)status.textContent=result.texto;
    status.dataset.geometryStatus=result.estado;
  }
  lecturasDelMapa();
  for(const n of nodes){
    const card=n.element.querySelector('[data-module="environment"]');if(!card)continue;
    const environment=linkedEnvironment(n.id,links,state.fields,transmiteAmbiente);
    const parameterByLabel=Object.fromEntries(Object.entries(READING_LABELS).map(([parameter,label])=>[label,parameter]));
    for(const row of card.querySelectorAll('.row')){
      const output=row.querySelector('output'),parameter=parameterByLabel[row.querySelector('span')?.textContent.trim()];
      if(output&&parameter)output.textContent=environment[parameter]?formatEnvironment(environment[parameter]):'—';
    }
  }
}
function optionsForNode(n){
  const name=catalogNameForNode(n),options=getModuleOptions(name,variantForNode(n));
  if(n.id==='contamination')options.push({...MODULES['contamination-experiment'],fixed:false});
  const tool=name==='Extracción'&&extractionTools.find(t=>t.name===n.element?.querySelector('[data-tool-select]')?.value);
  return tool?options.map(m=>m.id==='properties'?{...m,fields:m.fields.map(f=>f==='Tamaño'?tool.characteristic:f)}:m):options;
}
function renderReadingModules(n){
  n.element.querySelector('.node-extra-modules')?.remove();
  const ids=[...new Set([...(n.addedModules||[]),...(n.previewModuleId?[n.previewModuleId]:[])])];
  n.anchoDiseno??=n.width-(n.extraAncho||0);
  const anchoPara=width=>{if(n.width===width)return;n.width=width;const estilo=n.element.style,grilla=estilo.getPropertyValue('--relieve-grilla');estilo.width=`${width}px`;
     
    if(grilla){n.grillaDiseno??=grilla;estilo.setProperty('--relieve-grilla',width===n.anchoDiseno?n.grillaDiseno:`${width}px`);}};
  if(!ids.length){anchoPara(n.anchoDiseno);n.height=n.baseHeight;n.element.style.height=`${n.height}px`;camera.renderCamera();return;}
  const name=catalogNameForNode(n),variant=variantForNode(n),visible=ids.filter(id=>!n.hiddenModules?.includes(id));
   
  const {columns,width}=repartoDeSumados(visible,n.anchoDiseno,name);anchoPara(width);
  const filas=filasDeSumados(visible,columns,name),rowHeights=filas.map(fila=>Math.max(...fila.map(id=>moduleCardHeight(moduleDefinition(id,name,variant)))));
  n.height=n.baseHeight+rowHeights.reduce((height,row)=>height+row+8,0);n.element.style.height=`${n.height}px`;
  const container=document.createElement('div');container.className='node-extra-modules';
  container.style.top=`${n.baseHeight-3}px`;
  container.style.gridTemplateColumns='repeat(6,minmax(0,1fr))';
   
  container.innerHTML=ids.map(id=>renderCatalogModule(id,{name,nodeId:n.id,variant,values:state.fields,classes:'added-catalog-module'+(id===n.previewModuleId&&!n.addedModules?.includes(id)?' module-preview':'')})).join('');
  container.querySelectorAll('.module[data-module]').forEach(card=>{card.hidden=n.hiddenModules?.includes(card.dataset.module)||false;const fila=filas.findIndex(f=>f.includes(card.dataset.module));if(fila>=0)card.style.gridColumn=`span ${6/filas[fila].length}`;if(fila>=0) 
  card.style.minHeight=`${rowHeights[fila]}px`;});
  n.element.append(container);enhanceNumericFields(container);enhanceWrittenFields(container);camera.renderCamera();syncEnvironment();
  if(veloProject)veloLecturasAhora();
  if(n.id==='contamination')contaminationMap?.bind();
}
 
function hacerLugar(n){
  const alto=item=>Math.max(item.height,item.element.offsetHeight),derecha=n.x+n.width+48;
  const tapados=nodes.filter(item=>item!==n&&item.x>n.x&&item.x<derecha&&item.y<n.y+alto(n)&&item.y+alto(item)>n.y);if(!tapados.length)return;
  const desde=Math.min(...tapados.map(item=>item.x)),dx=Math.ceil((derecha-desde)/48)*48;
  for(const item of nodes)if(item!==n&&item.x>=desde){camera.placeNode(item.id,item.x+dx,item.y);emit('node-move',{nodeId:item.id,x:item.x,y:item.y});}
}
function previewModule(id){
  const n=nodes.find(item=>item.id===state.selected);if(!n||!optionsForNode(n).some(m=>m.id===id))return;
  if(getNodeModules(n.id).some(m=>m.optionId===id&&m.visible)){clearModulePreview();return;}
  const nextPreview=(n.addedModules||[]).includes(id)?null:id;if(n.previewModuleId===nextPreview)return;
  n.previewModuleId=nextPreview;renderReadingModules(n);
}
function clearModulePreview(){
  const n=nodes.find(item=>item.id===state.selected);if(!n||!n.previewModuleId)return;
  n.previewModuleId=null;renderReadingModules(n);
}
function addReadingModule(id){
  const n=nodes.find(item=>item.id===state.selected);if(!n||!optionsForNode(n).some(m=>m.id===id))return;
  clearModulePreview();
  const existing=getNodeModules(n.id).find(m=>m.optionId===id);
  if(existing){setModuleVisible(n.id,existing.id,true);return;}
  n.addedModules ||= [];if(!n.addedModules.includes(id))n.addedModules.push(id);
  n.previewModuleId=null;const anchoPrevio=n.width;renderReadingModules(n);if(!restoring&&n.width>anchoPrevio)hacerLugar(n);
  camera.reveal(n.element.querySelector(`.node-extra-modules .module[data-module="${CSS.escape(id)}"]`));
  emit('modules-change',{nodeId:n.id,modules:getNodeModules(n.id).filter(m=>m.visible).map(m=>m.id)});
}

function getNodeModules(nodeId){
  const n=nodes.find(item=>item.id===nodeId);if(!n)return [];
  return [...n.element.querySelectorAll('.module')].filter(m=>m.dataset.module!==n.previewModuleId||n.addedModules?.includes(m.dataset.module)).map(m=>{
    const title=m.querySelector('h3')?.textContent||'Módulo';
    const aliases={'Visualizador 1':'visualizer-2d','Visualizador 2':'network-view','Probabilidad de éxito':'success','Colonización':'colonization','Morfología':'morphology','Temperatura de superficie':'surface-temperature'};
    const optionId=m.dataset.moduleOption||optionsForNode(n).find(item=>item.title===title)?.id||aliases[title]||(title==='Visualizador'?getModuleOptions(catalogNameForNode(n)).find(item=>item.surface)?.id:undefined);
    const option=optionsForNode(n).find(item=>item.id===optionId);
    return {id:m.dataset.module,title,optionId,kind:m.dataset.moduleKind||option?.kind||(m.querySelector('[data-field]')?'editable':'reading'),fixed:Boolean(option?.fixed),visible:!m.hidden};
  });
}
function setModuleVisible(nodeId,id,visible){
  const n=nodes.find(item=>item.id===nodeId);if(!n)return;
  if(!visible&&getNodeModules(nodeId).some(item=>item.id===id&&item.fixed))return;
  if(n.previewModuleId){n.previewModuleId=null;renderReadingModules(n);}
  if(n.addedModules?.includes(id)){
    n.hiddenModules=[...(n.hiddenModules||[]).filter(item=>item!==id),...(!visible?[id]:[])];renderReadingModules(n);
  }
  else {n.element.querySelectorAll('.module').forEach(m=>{if(m.dataset.module===id)m.hidden=!visible;});camera.renderCamera();}
  if(nodeId==='petri')state.visibleModules=getNodeModules(nodeId).filter(m=>m.visible).map(m=>m.id);
  emit('modules-change',{nodeId,modules:getNodeModules(nodeId).filter(m=>m.visible).map(m=>m.id)});
}

let newNodeSequence=0;
function addNode({name,category,x,y,connectFrom=null,connectTo=null,designVariant,id:forcedId}){
  const id=forcedId||`new-${++newNodeSequence}`;
  if(forcedId&&/^new-\d+$/.test(forcedId))newNodeSequence=Math.max(newNodeSequence,Number(forcedId.slice(4)));
  const n=crearNodo({name,category,id,x,y,designVariant},state.fields);
  nodes.push(n);$('nodes').append(n.element);bindNode(n);camera.addNode(n);
  if(connectFrom){camera.addLink(connectFrom,id);camera.clearOutputPreview();}
  if(connectTo)camera.addLink(id,connectTo);
  selectNode(id);syncEnvironment();
  emit('node-add',{nodeId:id,name,category,x,y,connectFrom,connectTo});
  return n.element;
}
 
 
 
const nodeTitle=id=>escape(nodes.find(n=>n.id===id)?.title||id);
function removeConnection(from,to){if(camera.removeLink(from,to))emit('connection-remove',{from,to,kind:'connection'});}
function linkAnchor(x,y){
  let anchor=$('link-anchor');
  if(!anchor){anchor=document.createElement('span');anchor.id='link-anchor';anchor.tabIndex=-1;anchor.setAttribute('aria-hidden','true');anchor.style.cssText='position:fixed;width:1px;height:1px;pointer-events:none';document.body.append(anchor);}
  anchor.style.left=`${x}px`;anchor.style.top=`${y}px`;return anchor;
}
function showLinkMenu({from,to},x,y){
  showPopover(linkAnchor(x,y),`<h2>Conexión</h2><p>${nodeTitle(from)} → ${nodeTitle(to)}</p><button id="remove-link">Quitar conexión</button>`);
  document.querySelector(`#connections .graph-link[data-link="${CSS.escape(from)} ${CSS.escape(to)}"]`)?.classList.add('link-elegida');
  $('remove-link').onclick=()=>{closePopover();removeConnection(from,to);};
}
 
const history=createHistory();
const places=new Map();
const remember=id=>{if(nodes.some(n=>n.id===id))places.set(id,camera.getPlace(id));};
function recordChange(type,detail){
  if(!['node-add','node-move','connection-add','connection-remove'].includes(type)||!camera)return;
  const id=detail.nodeId,skip=restoring||history.applying;
  if(type==='node-move'){
    const before=places.get(id),after=camera.getPlace(id);places.set(id,after);
    if(!skip&&before)history.record('Mover '+plainTitle(id),{undo:()=>movePlace(id,before),redo:()=>movePlace(id,after)},{merge:'mover-'+id});
    return;
  }
  if(type==='node-add'){remember(id);const nuevo=nodes.find(n=>n.id===id);if(nuevo)anotarValores(nuevo.element);if(skip)return;let removed=null;history.record('Agregar '+plainTitle(id),{undo:()=>{removed=removeNode(id);},redo:()=>restoreNode(removed)});return;}
  if(skip)return;
  const {from,to,kind}=detail,add=()=>{if(camera.addLink(from,to,kind))emit('connection-add',{from,to,kind});},remove=()=>removeConnection(from,to);
  if(type==='connection-add')history.record('Conectar',{undo:remove,redo:add});else history.record('Quitar la conexión',{undo:add,redo:remove});
}
 
 
const previos=new Map();let tanda=null;
const anotarValores=el=>{for(const input of el.querySelectorAll('[data-field]'))if(input.matches('input,select,textarea'))previos.set(input.dataset.field,input.value);};
function registrarValor(n,input){
  const key=input.dataset.field,before=previos.get(key)??state.fields[key],after=input.value;previos.set(key,after);
  if(before===undefined||before===after||restoring||history.applying)return;
  if(!tanda){tanda='campo-'+key;setTimeout(()=>{tanda=null;});}
  const label=n.element.querySelector(`label[for="${CSS.escape(input.id)}"]`)?.textContent.trim()||input.getAttribute('aria-label')||input.closest('.row')?.querySelector('label')?.textContent.trim();
  history.record(`Cambiar ${label?`«${label}»`:'un valor'} en ${plainTitle(n.id)}`,{undo:()=>ponerValor(n,key,before),redo:()=>ponerValor(n,key,after)},{merge:tanda});
}
function ponerValor(n,key,value){
  previos.set(key,value);const input=n.element.querySelector(`[data-field="${CSS.escape(key)}"]`);
  if(!input){state.fields[key]=value;return;}
  input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));if(input.matches('select'))input.dispatchEvent(new Event('change',{bubbles:true}));
}
function ponerCodigo(output,nombre){
  if(!output)return;if(nombre)output.dataset.propio=nombre;else delete output.dataset.propio;
  if(nombre)state.fields[output.dataset.codigo]=nombre;else delete state.fields[output.dataset.codigo];
  output.dispatchEvent(new Event('codigo-propio'));persistProject('node-change');
}
const plainTitle=id=>nodes.find(n=>n.id===id)?.title||'nodo';
function movePlace(id,place){camera.setPlace(id,place);emit('node-move',{nodeId:id,x:place.x,y:place.y});}
 
function restoreNode(removed){
  if(!removed)return;const {node,index,fields,links,place}=removed;
  nodes.splice(Math.min(index,nodes.length),0,node);$('nodes').append(node.element);Object.assign(state.fields,fields);camera.addNode(node);camera.setPlace(node.id,place);
  for(const link of links)camera.addLink(link.from,link.to,link.kind);
  selectNode(node.id);syncEnvironment();updateToolbar();emit('node-add',{nodeId:node.id,name:catalogNameForNode(node),category:node.category,x:node.x,y:node.y,connectFrom:null,connectTo:null});
}
const lower=text=>text[0].toLowerCase()+text.slice(1);
 
function keepFocus(){if(document.activeElement===document.body||!document.activeElement)(selectedElement()?.querySelector('.node-title')||$('map')).focus({preventScroll:true});}
function undoChange(){const entry=history.undo();keepFocus();notify(entry?`Se deshizo: ${lower(entry.label)}.`:'No hay nada para deshacer.',entry?{label:'Rehacer',run:redoChange}:null);}
function redoChange(){const entry=history.redo();keepFocus();notify(entry?`Se rehizo: ${lower(entry.label)}.`:'No hay nada para rehacer.');}
function deleteNode(id){
  const title=plainTitle(id),focused=document.activeElement?.closest?.('.node')?.dataset.id===id,removed=removeNode(id);if(!removed)return;
  history.record('Eliminar '+title,{undo:()=>restoreNode(removed),redo:()=>removeNode(id)});
  notify(`Se eliminó ${title}.`,{label:'Deshacer',run:undoChange});if(focused||document.activeElement===document.body)$('map').focus({preventScroll:true});
}
function removeNode(id){
  const index=nodes.findIndex(n=>n.id===id);if(index<0)return null;
  const removed={node:nodes[index],index,place:camera.getPlace(id),links:camera.getLinks().filter(link=>link.from===id||link.to===id),fields:Object.fromEntries([...nodes[index].element.querySelectorAll('[data-field]')].filter(input=>input.dataset.field in state.fields).map(input=>[input.dataset.field,state.fields[input.dataset.field]]))};
  if(state.selected===id){clearModulePreview();selectNode(null);}
  const [node]=nodes.splice(index,1);node.element.querySelectorAll('[data-field]').forEach(input=>delete state.fields[input.dataset.field]);node.element.remove();camera.removeNode(id);syncEnvironment();updateToolbar();
  emit('node-remove',{nodeId:id});return removed;
}

function showPopover(anchor,html,kind=''){closePopover();$('popover').classList.toggle('autocomplete-menu',kind==='autocomplete');$('popover').classList.toggle('node-actions-menu',kind==='node-actions');$('popover').setAttribute('role',kind==='autocomplete'||kind==='node-actions'?'menu':'region');lastFocus=anchor;$('popover').innerHTML=html;$('popover').hidden=false;anchor.setAttribute('aria-expanded','true');const rect=anchor.getBoundingClientRect();const p=$('popover');p.style.left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,rect.left))+'px';p.style.top=Math.max(64,Math.min(innerHeight-p.offsetHeight-88,rect.bottom+8))+'px';p.querySelector('button,input')?.focus();}
 
function pending(action){emit('action',{action,nodeId:state.selected});if(!embeddedTimeline)notify('Esta acción estará disponible al conectar el mapa con el simulador.');closePopover();}
 
const PREVIOUS_KEY='espora:new:project:anterior';
const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
 
function replaceProject(next){
  clearTimeout(saveTimer);restoring=true;
  try{const current=read(STORE_KEY);if(next)localStorage.setItem(STORE_KEY,next);else localStorage.removeItem(STORE_KEY);if(current&&JSON.parse(current).nodes?.length)localStorage.setItem(PREVIOUS_KEY,current);else if(next)localStorage.removeItem(PREVIOUS_KEY);}catch{}
  location.reload();
}
 
const CSV_EJEMPLO=['variable;valor;velocidad;etapa','temperatura;10;0,6;micelio','temperatura;15;1,5;micelio','humedad;60;0,7;fructificación','temperatura;20;2,4;micelio','temperatura;25;3,1;micelio','temperatura;30;2,3;micelio','temperatura;34;0,5;micelio','humedad;90;1;fructificación'];
function elegirMediciones(){
  const input=document.createElement('input');input.type='file';input.accept='.csv,.txt,text/csv,text/plain';
  input.onchange=async()=>{
    try{
      const {parseMeasurementSets,fitCardinals,formatCurve,GROWTH_MODELS}=await import('./thermal-model.js');
      const sets=parseMeasurementSets(await input.files[0].text());
      if(!sets.length)throw new Error('No se encontraron mediciones: usá columnas variable;valor;velocidad[;etapa] o temperatura;velocidad.');
      const target=nodes.find(n=>catalogNameForNode(n)==='Cepa');
      if(!target)throw new Error('Agregá un nodo Cepa para guardar la calibración.');
      selectNode(target.id);
      if(!getNodeModules(target.id).some(m=>m.optionId==='thermal-response'&&m.visible))addReadingModule('thermal-response');
      anotarValores(target.element);
      const base=`${target.id}-thermal-response-`;
      const write=(index,value)=>{const field=target.element.querySelector(`[data-field="${base}${index}"]`);if(field){field.value=String(value);field.dispatchEvent(new Event('input',{bubbles:true}));}};
       
      const curveIndex={vegetative:{humidity:18,co2:19,light:20,ph:21,o2:22},fruiting:{humidity:23,co2:24,light:25,o2:26}};
      const summary=[];
      history.group('Calibrar la Cepa con mediciones',()=>{for(const set of sets){
        const stageName=set.stage==='fruiting'?'fructificación':'micelio';
        if(set.variable==='temperature'){
          const fit=fitCardinals(set.points.map(p=>({temperature:p.x,rate:p.y}))),offset=set.stage==='fruiting'?4:0;
          write(offset,String(fit.min).replace('.',','));write(offset+1,String(fit.optimum).replace('.',','));write(offset+2,String(fit.max).replace('.',','));
          const reference=target.element.querySelector(`[data-field="${base}${offset+3}"]`);
          if(reference&&!reference.value.trim())write(offset+3,String((set.stage==='fruiting'?GROWTH_MODELS.fruiting:GROWTH_MODELS.vegetative).reference).replace('.',','));
          summary.push(`temperatura ${stageName} (mín ${fit.min} · óptima ${fit.optimum} · máx ${fit.max} °C)`.replaceAll('.',','));
        }else{
          const index=curveIndex[set.stage]?.[set.variable];
          if(index===undefined||set.points.length<2)continue;
          write(index,formatCurve([...set.points].sort((a,b)=>a.x-b.x)));
          summary.push(`${({humidity:'humedad',co2:'CO₂',light:'luz',ph:'pH',o2:'O₂'})[set.variable]||set.variable} ${stageName} (${set.points.length} puntos)`);
        }
      }});
      if(!summary.length)throw new Error('Las mediciones no alcanzan: cada curva necesita al menos 2 puntos y la temperatura 4.');
      focusNode(target.id);notify(`Calibración guardada en la Cepa: ${summary.join(' · ')}.`,{label:'Deshacer',run:undoChange});
    }catch(error){notify(error.message||'No se pudo leer el archivo de mediciones.');}
  };
  input.click();closePopover();
}
const projectCommands={
   
   
  async 'load-strain'(anchor){
    try{
      const {loadDatabase}=await import('./base-de-datos/cargar.js'),{describeApplied,resolveStrain,coverage}=await import('./base-de-datos/base.js');
      const db=await loadDatabase();
      showPopover(anchor,`<h2>Cepas de la base de datos</h2>${db.strains.map(strain=>{const c=coverage(strain,db.schema);return `<button data-strain="${escape(strain.id)}" title="${escape(strain.nota||'')}">${escape(strain.identidad.especie)} · ${escape(strain.identidad.cepa)}<small>${c.present} de ${c.total} datos${c.byOrigin.medicion?'':' · ninguno medido'}</small></button>`;}).join('')}`);
      $('popover').querySelectorAll('[data-strain]').forEach(button=>button.onclick=async()=>{
        try{
          const strain=db.strains.find(item=>item.id===button.dataset.strain),{strainToThermalFields}=await import('./base-de-datos/base.js');
          const target=nodes.find(n=>catalogNameForNode(n)==='Cepa');
          if(!target)throw new Error('Agregá un nodo Cepa para cargar los datos de la cepa.');
          selectNode(target.id);
          if(!getNodeModules(target.id).some(m=>m.optionId==='thermal-response'&&m.visible))addReadingModule('thermal-response');
          anotarValores(target.element);
          const set=(selector,value)=>{const input=target.element.querySelector(selector);if(input){input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));}};
           
          history.group(`Cargar la cepa «${strain.identidad.cepa}»`,()=>{
          const codigo=target.element.querySelector('output[data-codigo]'),anterior=codigo?.dataset.propio||'';
          history.record('',{undo:()=>ponerCodigo(codigo,anterior),redo(){}});
          [['especie','species'],['origen','origin'],['sitio','site'],['fecha','date']].forEach(([key,suffix])=>set(`[data-field$="strain-${suffix}"]`,strain.identidad[key]));
          for(const [index,value] of Object.entries(strainToThermalFields(strain,db.schema)))set(`[data-field="${target.id}-thermal-response-${index}"]`,value);
          ponerCodigo(codigo,strain.identidad.cepa);history.record('',{undo(){},redo:()=>ponerCodigo(codigo,strain.identidad.cepa)});
          });
          target.element.querySelectorAll('.field-effect-note').forEach(note=>{note.hidden=true;});
          closePopover();focusNode(target.id);
          notify(`Cepa «${strain.identidad.cepa}» cargada: ${describeApplied(strain,db.schema)}. ${resolveStrain(strain).tipo==='referencia-de-especie'?'Son rangos de literatura de la especie, no medidas de tu cepa.':'Sin mediciones cargadas el modelo sigue siendo ilustrativo.'}`,{label:'Deshacer',run:undoChange});
        }catch(error){notify(error.message||'No se pudo cargar la cepa.');}
      });
    }catch(error){notify(error.message||'No se pudo leer la base de datos de cepas.');}
  },
   
   
   
  'calibrate-response'(anchor){
    if(!nodes.some(n=>catalogNameForNode(n)==='Cepa')){closePopover();notify('Agregá un nodo Cepa para guardar la calibración.');return;}
    showPopover(anchor,`<h2>Calibrar respuesta con CSV</h2><p>Ajusta la Cepa con tus mediciones: a qué velocidad crece según cada condición.</p><pre>${CSV_EJEMPLO.slice(0,4).join('\n')}</pre><p>Variables: temperatura (4 puntos o más), humedad, CO₂, luz, pH y O₂ (2 o más). Si falta la etapa, se toma micelio.</p><button id="calibrate-file">Elegir archivo…</button><button id="calibrate-sample">Descargar un ejemplo<small>Con números inventados, para ver el formato</small></button>`);
    $('calibrate-file').onclick=elegirMediciones;
    $('calibrate-sample').onclick=()=>{const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+CSV_EJEMPLO.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}));link.download='ejemplo-mediciones.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);};
  },
  'clear-project'(){saveProject();replaceProject(null);},
  'restore-previous'(){saveProject();const previous=read(PREVIOUS_KEY);if(previous)replaceProject(previous);else notify('No hay un proyecto anterior guardado.');},
   
  'export-project'(){saveProject();const blob=new Blob([localStorage.getItem(STORE_KEY)||'{}'],{type:'application/json'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='espora-proyecto.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);closePopover();notify('Proyecto exportado como espora-proyecto.json.');},
  'import-project'(){const input=document.createElement('input');input.type='file';input.accept='application/json,.json';input.onchange=async()=>{try{const data=JSON.parse(await input.files[0].text());if(data?.v!==1||!Array.isArray(data.nodes)||!Array.isArray(data.links))throw new Error('formato');saveProject();replaceProject(JSON.stringify(data));}catch{notify('El archivo no es un proyecto de Espora válido.');}};input.click();}
};
export function runProjectCommand(id){const command=projectCommands[id];if(!command)return false;command(linkAnchor(24,72));return true;}
window.esporaMapCommand=runProjectCommand;window.esporaMapHistory={undo:undoChange,redo:redoChange};
function showActions(action,anchor){
  if(action==='nodes'){
    if(anchor.getAttribute('aria-expanded')==='true'&&!$('popover').hidden){closePopover();return;}
    if(!state.selected){closePopover();emit('catalog-open',{});return;}
    const title=nodeTitle(state.selected);
    showPopover(anchor,`<button role="menuitem" data-node-action="input">Como input de ${title}</button><button role="menuitem" data-node-action="output">Como output de ${title}</button><button role="menuitem" data-node-action="free">Sin conectar</button>`,'node-actions');
    $('popover').querySelectorAll('[data-node-action]').forEach(button=>button.onclick=()=>{const next=button.dataset.nodeAction;closePopover();showActions(next,anchor);});return;
  }
  if(action==='free'){closePopover();emit('catalog-open',{});return;}
  if(action==='modules'&&selectedElement()){closePopover();emit('modules-open',{nodeId:state.selected});return;}
  if(action==='input'){
    if(!state.selected){notify('Seleccioná un nodo antes de agregar un input.');return;}
    closePopover();emit('input-expand',{nodeId:state.selected});return;
  }else if(action==='output'){
    if(!state.selected){notify('Seleccioná un nodo antes de agregar un output.');return;}
    closePopover();emit('output-expand',{nodeId:state.selected});return;
  }else if(action==='node'){
    const nodeId=state.selected;
    const own=camera.getLinks().filter(link=>link.kind!=='reading'&&(link.from===nodeId||link.to===nodeId));
    const unlink=own.map(({from,to})=>`<button data-unlink="${escape(from)} ${escape(to)}">Quitar conexión ${from===nodeId?'a':'desde'} ${nodeTitle(from===nodeId?to:from)}</button>`).join('');
    showPopover(anchor,'<h2>'+escape(nodes.find(n=>n.id===nodeId).title)+'</h2><button data-focus="'+nodeId+'">Centrar en el mapa</button><button data-pending="report">Generar reporte…</button><button id="connect-node">Conectar a…</button>'+unlink+'<button id="delete-node">Eliminar</button>');
     
    $('connect-node').onclick=()=>{
      const linked=new Set(own.filter(link=>link.from===nodeId).map(link=>link.to)),targets=nodes.filter(n=>n.id!==nodeId&&!linked.has(n.id));
      showPopover(anchor,`<h2>Conectar ${nodeTitle(nodeId)} a</h2>${targets.length?`<div class="popover-lista">${targets.map(n=>`<button data-connect="${escape(n.id)}">${escape(n.title)}</button>`).join('')}</div>`:'<p>Ya está conectado a todos los nodos.</p>'}`);
      $('popover').querySelectorAll('[data-connect]').forEach(button=>button.onclick=()=>{const to=button.dataset.connect;closePopover();if(camera.addLink(nodeId,to))emit('connection-add',{from:nodeId,to,kind:'connection'});});
    };
    $('popover').querySelectorAll('[data-unlink]').forEach(button=>button.onclick=()=>{const [from,to]=button.dataset.unlink.split(' ');closePopover();removeConnection(from,to);});
     
    $('delete-node').onclick=()=>{closePopover();deleteNode(nodeId);};
  }else if(action==='project'){
    showPopover(anchor,`<h2>Cultivo experimental</h2>${emptyProject?'':'<p>PO-W-2024 · Pleurotus ostreatus</p>'}<button id="reset-view">Volver al encuadre inicial</button><button id="fit-all">Ver todos los nodos</button><button id="load-strain">Cargar cepa de la base de datos</button><button id="calibrate-response">Calibrar respuesta (CSV)</button>${emptyProject?'<button id="export-project">Exportar proyecto</button><button id="import-project">Importar proyecto</button><button id="clear-project">Vaciar proyecto</button>'+(read(PREVIOUS_KEY)?'<button id="restore-previous">Recuperar el anterior</button>':''):''}`);
    for(const id of Object.keys(projectCommands)){const button=$(id);if(button)button.onclick=()=>projectCommands[id](anchor);}
    $('reset-view').onclick=()=>{camera.travelFit();selectNode(emptyProject?null:'petri');};$('fit-all').onclick=()=>{camera.fitAll();closePopover();};
  }else if(action==='autocomplete'){
    
    const modules=pendingModules();if(!modules.length){updateAutocomplete();return;}
    const options=modules.map(m=>'<button role="menuitem" data-complete="'+m.dataset.module+'">'+escape(m.querySelector('h3').textContent)+'</button>').join('');
    showPopover(anchor,'<button role="menuitem" data-complete="all">Todos</button><hr>'+options,'autocomplete');
    $('popover').querySelectorAll('[data-complete]').forEach(button=>button.onclick=()=>{
      const completed=button.dataset.complete==='all'?modules:modules.filter(m=>m.dataset.module===button.dataset.complete);
      completed.forEach(m=>m.querySelectorAll('[data-field]').forEach(input=>{
        if(!input.value.trim()){input.value=input.dataset.default;input.dispatchEvent(new Event('input',{bubbles:true}));}
      }));
      completed.forEach(m=>m.querySelectorAll('[data-autocomplete-image][hidden]').forEach(image=>{
        image.hidden=false;
        emit('node-change',{nodeId:state.selected,field:'inoculum-image',value:image.getAttribute('src')});
      }));
      emit('autocomplete',{nodeId:state.selected,modules:completed.map(m=>m.dataset.module)});
      closePopover();updateAutocomplete();if(!anchor.disabled)anchor.focus();else selectedElement()?.querySelector('.node-title').focus();
    });return;

  }else{pending(action);return;}
  $('popover').querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>focusNode(b.dataset.focus));$('popover').querySelectorAll('[data-pending]').forEach(b=>b.onclick=()=>pending(b.dataset.pending));
}
document.querySelectorAll('[data-action]').forEach(button=>button.onclick=()=>showActions(button.dataset.action,button));
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#popover,[data-action],.more,.port,#instant,.time-marker'))closePopover();});
document.addEventListener('keydown',e=>{
  const writing=e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,select,[contenteditable]');
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&(!writing||writing.matches('select'))){
    const key=e.key.toLowerCase();
    if(key==='z'){e.preventDefault();if(e.shiftKey)redoChange();else undoChange();return;}
    if(key==='y'){e.preventDefault();redoChange();return;}
  }
  if(e.key==='Delete'&&state.selected&&$('popover').hidden&&(e.target===document.body||e.target===$('map')||e.target.closest?.('.node-title'))){e.preventDefault();deleteNode(state.selected);return;}
  if(!$('popover').hidden&&e.target.closest('[role="menu"]')&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
    e.preventDefault();const items=[...$('popover').querySelectorAll('[role="menuitem"]')],i=items.indexOf(document.activeElement);
    items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();return;
  }
  if(e.key==='Escape'&&!e.defaultPrevented){if(!$('popover').hidden){closePopover()?.focus();}else if(!$('detail').open){selectNode(null);$('map').focus();}}});
function openPreview(button,n){
  selectNode(n.id);
  const preview=button.dataset.preview;
   
  if(preview==='conectada'){
    const destino=nodes.find(item=>item.id===button.dataset.vistaNodo),propia=destino?.element.querySelector('[data-preview]:not([data-preview="conectada"]):not([data-preview="extraction"])');
    if(!propia)return;
    if(embeddedTimeline)emit('visualizer-open',{nodeId:destino.id,module:propia.dataset.preview});else openPreview(propia,destino);
    return;
  }
  if(preview==='velo'||preview==='velo-conjunto'){if(embeddedTimeline)emit('visualizer-open',{nodeId:n.id,module:preview});else location.href=preview==='velo'?'/espora-prototype/espora/#velo-seta':'/espora-prototype/espora/#velo-setas';return;}
  if(preview==='extraction'){if(embeddedTimeline)emit('visualizer-open',{nodeId:n.id,module:preview});else location.href='/espora-prototype/espora/#micelio';return;}
  if(['mushrooms','substrate','primordia'].includes(preview)&&embeddedTimeline){emit('visualizer-open',{nodeId:n.id,module:preview,...(button.hasAttribute('data-opening-focus')?{openingFocus:true}:{})});return;}
  if(['substrate','mushrooms','primordia'].includes(preview)&&!embeddedTimeline){location.href=preview==='mushrooms'?'/espora-prototype/espora/#seta':'/espora-prototype/espora/#setas';return;}
   
   
  if(embeddedTimeline&&(!emptyProject||/Nodo (Seta|Primordio|Fructificaci|Sustrato|Spawn|Placa de Petri)/.test(n.element.getAttribute('aria-label')||''))){emit('visualizer-open',{nodeId:n.id,module:preview});return;}
  $('detail-title').textContent=preview==='mushrooms'?`Visualizador · ${n.title}`:preview==='empty'?`Visualizador 1 · ${n.title}`:`Visualizador 2 · ${n.title}`;
  const image=button.querySelector('img');
  $('detail-content').innerHTML=preview==='empty'?`<div class="empty-dish">${img(dishImage(n.element.querySelector('[data-field$="petri-shape"]')?.value),'Placa de Petri vacía')}</div>`:image&&!image.hidden?`<img src="${escape(image.getAttribute('src'))}" alt="${escape(image.alt)}">`:`<p>${escape(cultivationAt(state.time).bulkPhase)} · ${dateLabel(state.time)}</p>`;
  $('detail').showModal();if(!n.newNode||embeddedTimeline)emit('visualizer-open',{nodeId:n.id,module:preview});
}
$('close-detail').onclick=()=>$('detail').close();

let markerSequence=emptyProject?0:4;
const markers=veloProject?veloMarkers():emptyProject?[]:scenarioMarkers();
markerSequence=markers.length;
function renderMarkers(){
  $('markers').innerHTML=markers.map(m=>`<button class="time-marker" data-marker="${m.id}" aria-label="${escape(m.label)} · ${dateLabel(m.time)}" title="${escape(m.label)}">${img(m.file)}</button>`).join('');
  $('markers').querySelectorAll('button').forEach(b=>b.onclick=()=>{const m=markers.find(m=>String(m.id)===b.dataset.marker);pause();state.time=m.time;renderTime();showPopover(b,`<h2>${escape(m.label)}</h2><p>${dateLabel(m.time)}</p><button id="remove-marker">Quitar marcador</button>`);$('remove-marker').onclick=()=>{markers.splice(markers.indexOf(m),1);closePopover();renderMarkers();emit('marker-remove',{id:m.id});};});renderTime();
}
function renderTime(){
  contaminationMap?.update(state.time);
  lecturasDelMapa();
  standalonePreviewBridge?.refresh();
  if(veloProject){veloLecturasAhora();}else renderCultivationNodes(state.time);
  lecturasNuevas();
  if(!emptyProject||veloProject)renderVistas({nodes:nodes.filter(n=>n.newNode||n.addedModules?.length),time:state.time,catalogNameOf:catalogNameForNode});
  renderExtractionPreview(document.querySelector('.node[data-id="extraction"] [data-extraction-preview]'),extractionPreview,state.time);
  const span=1/state.temporalZoom,start=Math.max(0,Math.min(1-span,state.time-span/2));const fraction=(state.time-start)/span;
  const track=document.querySelector('.timeline-track');track.style.setProperty('--cursor',fraction*100+'%');$('time').min=start;$('time').max=start+span;$('time').value=state.time;
  const date=calendarAt(state.time);$('instant').textContent=`Día ${String(date.day).padStart(2,'0')}, ${date.hour} h`;
   
  $('time').setAttribute('aria-valuetext',$('instant').textContent);$('time-zoom').setAttribute('aria-valuetext',`Zoom ×${state.temporalZoom}`);
  document.querySelectorAll('.time-labels span').forEach((el,i)=>el.textContent=dayLabel(start+i*span/4));
  document.querySelector('.ticks img').style.transform=`scaleX(${track.clientWidth/1381})`;
  $('markers').querySelectorAll('button').forEach(b=>{const m=markers.find(m=>String(m.id)===b.dataset.marker),x=(m.time-start)/span;b.hidden=x<0||x>1;b.style.left=x*100+'%';b.classList.toggle('lifted',track.clientWidth>0&&Math.abs(x-fraction)*track.clientWidth<20);});
}
 
window.addEventListener('espora-escenario',()=>{lecturasNuevas();});
function pause(){state.playing=false;cancelAnimationFrame(frameId);$('play').classList.remove('playing');$('play').setAttribute('aria-label','Reproducir línea de tiempo');}
let previousFrame=0,frameId=0;
function advance(stamp){if(!state.playing)return;if(previousFrame)state.time=Math.min(1,state.time+(stamp-previousFrame)/60000);previousFrame=stamp;renderTime();emit('time-change',{time:state.time});if(state.time>=1)pause();else frameId=requestAnimationFrame(advance);}
$('play').onclick=()=>{if(state.playing){pause();return;}if(state.time>=1)state.time=0;state.playing=true;previousFrame=0;$('play').classList.add('playing');$('play').setAttribute('aria-label','Pausar línea de tiempo');frameId=requestAnimationFrame(advance);};
$('time').oninput=()=>{pause();state.time=Number($('time').value);renderTime();emit('time-change',{time:state.time});};
$('add-marker').onclick=()=>{const m={id:++markerSequence,time:state.time,label:`Marcador ${String(markerSequence).padStart(2,'0')}`,file:'a040d.svg'};markers.push(m);renderMarkers();emit('marker-add',{...m});};
$('instant').onclick=()=>{pause();const date=calendarAt(state.time);showPopover($('instant'),`<h2>Instante actual</h2><label>Día <input id="day-value" type="number" min="1" max="${LAST_DAY}" value="${date.day}"></label><label>Hora <input id="hour-value" type="time" value="${date.hour}"></label><button class="done" id="apply-time">Aplicar</button>`);$('apply-time').onclick=()=>{state.time=timeAtDate($('day-value').value,$('hour-value').value);renderTime();closePopover();emit('time-change',{time:state.time});$('instant').focus();};};
$('time-zoom').oninput=()=>{state.temporalZoom=Number($('time-zoom').value);renderTime();};
for(const [id,delta] of [['zoom-in',1],['zoom-out',-1]])$(id).onclick=()=>{$('time-zoom').value=Math.max(1,Math.min(5,state.temporalZoom+delta));$('time-zoom').dispatchEvent(new Event('input'));};
$('expand').onclick=()=>pending('timeline-expand');
new ResizeObserver(()=>{camera.resize();renderTime();scheduleOpeningFocus();}).observe($('map'));
if(!embeddedTimeline&&!emptyProject&&!veloProject)standalonePreviewBridge=installCultivationPreviewBridge({readState:()=>({time:state.time,opening:fruitingOpeningControls.getOpening()}),onPreview:value=>{setCultivationPreviews(value);renderCultivationNodes(state.time);}});
renderMarkers();fit();updateAutocomplete();
updateToolbar();nodes.forEach(n=>remember(n.id));
function restoreProject(){
  let saved=null;try{saved=JSON.parse(localStorage.getItem(STORE_KEY)||'null');}catch{}
  if(!emptyProject||saved?.v!==1||!saved.nodes?.length)return;
  restoring=true;
  try{
    for(const item of saved.nodes){
      addNode({name:item.name,x:item.x,y:item.y,designVariant:item.designVariant,id:item.id});
       
      if(CONTROL_DE[item.name]&&Object.entries(saved.fields||{}).some(([k,v])=>v&&k.startsWith(`${item.id}-properties-`)))addReadingModule('properties');
      for(const moduleId of item.addedModules||[])addReadingModule(moduleId);
      for(const moduleId of item.hiddenModules||[])setModuleVisible(item.id,moduleId,false);
    }
    for(const link of saved.links||[])camera.addLink(link.from,link.to);
    for(const [key,value] of Object.entries(saved.fields||{})){
      const input=document.querySelector(`[data-field="${CSS.escape(key)}"]`);
      if(input&&value&&input.value!==value){input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));}
    }
     
    for(const output of document.querySelectorAll('output[data-codigo]')){const nombre=saved.fields?.[output.dataset.codigo];if(nombre){output.dataset.propio=nombre;output.dispatchEvent(new Event('codigo-propio'));}
    }
    newNodeSequence=Math.max(newNodeSequence,saved.sequence||0);
    selectNode(null);
  }finally{restoring=false;}
  previos.clear();
  syncEnvironment();camera.fit();saveProject();
}
restoreProject();
for(const n of nodes)anotarValores(n.element);
if(veloProject){state.selected=null;state.time=0;selectNode('vn-seta');renderTime();}

export const mapPrototype={
  selectNode,focusNode,highlightNode,resetView:fit,fitAll:camera.fitAll,addNode,removeNode,
   
  connect(from,to){if(camera.addLink(from,to)){syncEnvironment();emit('connection-add',{from,to,kind:'connection'});return true;}return false;},screenToWorld:camera.screenToWorld,
  clearOutputPreview:camera.clearOutputPreview,
   
  getNodeSize:id=>{const n=nodes.find(item=>item.id===id),full=!state.simplified;if(full&&window.__relieve&&!$('world').classList.contains('relieve-medio'))ajustarNodoAGrilla(n.element,window);return {width:Math.max(n.width,full?n.element.offsetWidth:0),height:Math.max(n.height,full?n.element.offsetHeight:0)};},
  placeNode(id,x,y){const n=nodes.find(item=>item.id===id);if(!n)return;camera.placeNode(id,x,y);emit('node-move',{nodeId:id,x,y});},
  previewModule,clearModulePreview,addModule:addReadingModule,getNodeModules,setModuleVisible,
  getCatalogName:nodeId=>{const node=nodes.find(n=>n.id===nodeId);return node?catalogNameForNode(node):null;},
  getModuleOptions:nodeId=>{const node=nodes.find(n=>n.id===nodeId);return node?optionsForNode(node):[];},
  montarVistaPrevia:root=>montarVistaPrevia(root,{time:state.time,nuevo:emptyProject&&!veloProject,propiedades:!veloProject}),undo:undoChange,redo:redoChange,zoomStep:camera.zoomStep,setPanel:camera.setPanel,group:history.group,
  getState:()=>structuredClone({...state,contamination:contaminationMap?.getConfig(),fruitingOpening:fruitingOpeningControls?.getOpening(),markers,links:camera.getLinks(),nodes:nodes.map(({id,x,y,addedModules})=>({id,x,y,addedModules:[...(addedModules||[])],modules:getNodeModules(id)})),pendingModules:pendingModules().map(m=>m.dataset.module)}),
  getFruitingOpening:()=>fruitingOpeningControls?.getOpening(),
  getContamination:()=>contaminationMap?.getConfig(),
  setContamination(value){contaminationMap?.setConfig(value);},
  setFruitingOpening(value){fruitingOpeningControls?.setOpening(value);renderTime();},
  setTime(time){pause();state.time=Math.max(0,Math.min(1,Number(time)||0));renderTime();},
  palette:PALETTE
};
if(veloProject)window.esporaVeloMap=mapPrototype;
if(embeddedTimeline){
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==parent||event.data?.source!=='espora-timeline')return;
  const {type,detail={}}=event.data;
  if(type==='map-ready-ack'){timelineParentReady=true;return;}
  if(type==='set-time')mapPrototype.setTime(detail.time);
   
  else if(type==='set-morphology'){morfologiaDelShell=detail;if(emptyProject&&!veloProject)renderSetaReadings({nodes,time:state.time,catalogNameOf:catalogNameForNode,morfologia:detail});}
  else if(type==='request-environment'){lastEnvironmentSources=null;syncEnvironment();}
  else if(type==='set-velo-preview'&&veloProject&&Math.abs(detail.time-state.time)<.0001){veloPreview=detail;veloLecturasAhora();}
  else if(type==='set-velo-conjunto'&&veloProject&&Math.abs(detail.time-state.time)<.0001)renderVeloConjunto(document,detail);
  else if(type==='timeline-mode'){const expanded=Boolean(detail.expanded);document.documentElement.classList.toggle('timeline-expanded',expanded);if(expanded&&!state.simplified)mapPrototype.fitAll();else if(!expanded&&veloProject&&state.simplified)mapPrototype.focusNode(state.selected||'vn-seta');}
  else if(type==='set-readings'&&detail.parameter==='temperature'&&Array.isArray(detail.readings)){
   const targets={petri:'.temperature .metric',substrate3:'.substrate-temperature .metric'};
   for(const reading of detail.readings){
    const selector=targets[reading.nodeId],metric=selector&&document.querySelector(`.node[data-id="${reading.nodeId}"] ${selector}`);
    if(metric&&typeof reading.value==='string')metric.textContent=reading.value;
   }
   renderDifferential();
  }
  else if(type==='select-node')mapPrototype.selectNode(detail.nodeId||null);
  else if(type==='focus-node')mapPrototype.focusNode(detail.nodeId);
  else if(type==='set-fruiting-opening'&&detail.nodeId==='substrate3')mapPrototype.setFruitingOpening(detail.opening);
  else if(type==='set-contamination'&&detail.nodeId==='contamination')mapPrototype.setContamination(detail.config);
  else if(type==='set-extraction-preview'){extractionPreview=detail;renderExtractionPreview(document.querySelector('.node[data-id="extraction"] [data-extraction-preview]'),detail,state.time);}
  else if(type==='set-plate-preview'){
   const crop=document.querySelector('.node[data-id="petri"] .mycelium-crop'),image=crop?.querySelector('img'),marker=document.querySelector('.node[data-id="petri"] .spatial-marker');
   if(image&&detail.image&&Math.abs(detail.time-state.time)<.005){crop.dataset.livePreview='true';delete crop.dataset.pendiente;image.src=detail.image;image.alt=`Placa de Petri · simulación · Día ${Math.floor(detail.day)}`;crop.dataset.time=detail.time;
    if(marker){marker.hidden=!detail.detected;marker.style.left=`${crop.offsetLeft+crop.offsetWidth*detail.focus.x}px`;marker.style.top=`${crop.offsetTop+crop.offsetHeight*detail.focus.y}px`;marker.style.transform='translate(-5px,-5px)';marker.title='Origen de Contaminación 1';}
   }
  }
  else if(type==='set-cultivation-previews'){setCultivationPreviews(detail);renderCultivationNodes(state.time);}
  else if(type==='focus-module'&&detail.nodeId==='substrate3'&&detail.module==='fruiting-opening'){pendingOpeningFocus=true;scheduleOpeningFocus();}
  else if(type==='highlight-node')mapPrototype.highlightNode(detail.nodeId);
  else if(type==='fit-all')mapPrototype.fitAll();
  else if(type==='toggle-simplified'){if(state.simplified)camera.travelFit();else mapPrototype.fitAll();}
  else if(type==='search')searchNodes(detail.query);
 });
 const announceReady=()=>parent.postMessage({source:'espora-node-map',type:'map-ready'},location.origin);
 announceReady();
 const readyTimer=setInterval(()=>{if(timelineParentReady){clearInterval(readyTimer);return;}announceReady();},250);
}

