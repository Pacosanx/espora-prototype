import {mountMainMenu} from './main-menu.js';
import '../linea-tiempo/timeline.js';
import {installSelectMenus} from './select-menu.js';
import {installInterfaceIcons} from './interface-icons.js';
import {installConnectionScrolling} from './connection-scroll.js';
import {instalarVacios} from '/espora-prototype/design-system/relieve/relieve-vacios.js';
installInterfaceIcons(document);
installSelectMenus(document);
import {dateLabel} from '../calendar.js';
import {fillMarkerRow} from '/espora-prototype/design-system/components/marker-row.js';
import {mountOpening} from './opening.js';
import {DEFAULT_FRUITING_OPENING,normalizeFruitingOpening} from '/espora-prototype/mapa-nodos/fruiting-opening.js';
const $=id=>document.getElementById(id),timeline=window.EsporaTimeline;
import {veloMarkers,VELO_TITLE,veloRespuesta,veloConjunto} from '/espora-prototype/mapa-nodos/velo-project.js';
import {desarrollo,respuestaEn} from '/espora-prototype/mapa-nodos/velo-model.js';
import {veloPresentation,setVeloCurves} from './velo-timeline.js';
import {newPresentation,setNewSources} from './new-timeline.js';
import {snapshotFromDocument} from '/espora-prototype/mapa-nodos/report-snapshot.js';
import {papeles} from '/espora-prototype/mapa-nodos/papeles.js';
import {DAYS,setProfileOverrides,setScenarioConditions,markers as scenarioMarkers,dayFromText} from '/espora-prototype/mapa-nodos/cultivation-scenario.js';
import {setPlateHeat,setPlateReference} from '/espora-prototype/mapa-nodos/plate-heat.js';
import {vegetativeFactor,fruitingFactor,modelFromFields} from '/espora-prototype/mapa-nodos/thermal-model.js';
import {createProjectStore} from '/espora-prototype/mapa-nodos/project-store.js';
import {micelioRate} from '/espora-prototype/mapa-nodos/micelio-rate.js';
import {morfologiaDesdeNodos} from '/espora-prototype/mapa-nodos/morfologia.js';
 
const store=createProjectStore();

const frames=new Map([['map',$('node-map-frame')]]);
const names={projects:'Proyectos',map:'Mapa de nodos',new:'Mapa de nodos',micelio:'Simulación de micelio',setas:'Sustrato completo',seta:'Análisis de seta individual',report:'Reporte PO-W-2024','velo-map':'Mapa de nodos · Velo de novia','velo-setas':'Conjunto de velo de novia','velo-seta':'Análisis de velo de novia','velo-report':'Reporte VN-07','new-report':'Reporte del proyecto'};
const paths={projects:'/espora-prototype/jardin/',new:'/espora-prototype/mapa-nodos/nuevo.html?embed=timeline',micelio:'/espora-prototype/micelio/',setas:'/espora-prototype/sustrato/',seta:'/espora-prototype/mushroom.html',report:'/reporte/','velo-map':'/espora-prototype/mapa-nodos/index.html?embed=timeline&project=velo','velo-setas':'/espora-prototype/velo-setas/','velo-seta':'/espora-prototype/velo-engine/?embed=workspace','velo-report':'/reporte/velo.html','new-report':'/reporte/proyecto.html'};
let screen='projects',project='demo',lastTime=timeline.getState().time;
let entryNode=location.hash==='#map'?new URLSearchParams(location.search).get('node'):null;
let fruitingOpening={...DEFAULT_FRUITING_OPENING};
let extractionPreview=null;
let pendingOpeningFocus=false,pendingSubstratePreviewFocus=false;
function applyPendingSubstrateFocus(){
 const viewer=frames.get('setas')?.contentWindow.substrateViewer;
 if(screen!=='setas'||!viewer?.ready)return;
 if(pendingOpeningFocus)viewer.focusOpening();
 else if(pendingSubstratePreviewFocus)viewer.focusNodePreview();
 pendingOpeningFocus=false;pendingSubstratePreviewFocus=false;
}
 
const projectMarkers={demo:timeline.getState().markers,new:[],velo:veloMarkers()},projectTimes={demo:lastTime,new:0,velo:projectMarkers.velo.at(-1)?.time??0};
 
try{
 const guardados=performance.getEntriesByType('navigation')[0]?.type==='reload'&&JSON.parse(sessionStorage.getItem('espora-instantes')||'null');
 if(guardados){for(const key of Object.keys(projectTimes))if(Number.isFinite(guardados[key])&&guardados[key]>=0&&guardados[key]<=1)projectTimes[key]=guardados[key];timeline.setTime(projectTimes.demo);lastTime=projectTimes.demo;}
}catch{}
addEventListener('pagehide',()=>{try{sessionStorage.setItem('espora-instantes',JSON.stringify({...projectTimes,[project]:lastTime}));}catch{}});
const header=document.querySelector('.app-header'),projectButton=header.querySelector('.project');
header.querySelector('.brand').removeAttribute('data-action');
projectButton.removeAttribute('data-action');projectButton.setAttribute('aria-expanded','false');projectButton.setAttribute('aria-controls','workspace-menu');
const menu=document.createElement('nav');menu.id='workspace-menu';menu.hidden=true;menu.setAttribute('aria-label','Cambiar proyecto');
menu.innerHTML='<button data-route="projects">Todos los proyectos</button><hr><div class="recent-projects"><button id="recent-trigger" aria-expanded="false" aria-controls="recent-menu">Recientes<img src="../mapa-nodos/assets/figma/8ea22.svg" alt=""></button><div id="recent-menu" hidden><button data-project="demo">Cultivo experimental / PO-W-2024</button><button data-project="velo">Velo de novia / VN-07</button></div></div><hr><button data-project="new">Proyecto nuevo</button>';
document.body.append(menu);
const recentGroup=menu.querySelector('.recent-projects'),recentTrigger=$('recent-trigger'),recentMenu=$('recent-menu');
 
const projectActions=document.createElement('div');projectActions.className='project-actions';projectActions.setAttribute('role','group');projectActions.setAttribute('aria-label','Este proyecto');menu.append(projectActions);
const NEW_KEY='espora:new:project:v1',PREVIOUS_KEY='espora:new:project:anterior';
const storedNodes=key=>{try{return JSON.parse(localStorage.getItem(key)||'null')?.nodes?.length||0;}catch{return 0;}};
function renderProjectActions(){
 const items=project==='velo'||screen==='projects'?[]:[['load-strain','Cargar cepa…'],['calibrate-response','Calibrar respuesta con CSV…']];
 if(items.length&&project==='new'){items.push(['export-project','Exportar proyecto'],['import-project','Importar proyecto…'],['clear-project','Vaciar proyecto']);if(storedNodes(PREVIOUS_KEY))items.push(['restore-previous','Recuperar el anterior']);}
 projectActions.innerHTML=items.length?'<hr>'+items.map(([id,label])=>`<button type="button" data-project-command="${id}">${label}</button>`).join(''):'';
}
function projectCommand(id){
 navigate('map');const frame=ensureFrame(project==='new'?'new':'map');
 if(['clear-project','restore-previous'].includes(id)){projectMarkers.new=[];timeline.setMarkers([]);}
 if(frame.contentWindow.esporaMapCommand)frame.contentWindow.esporaMapCommand(id);
 else frame.addEventListener('load',()=>setTimeout(()=>frame.contentWindow.esporaMapCommand?.(id),300),{once:true});
}
 
const newDialog=document.createElement('dialog');newDialog.id='new-project-dialog';newDialog.setAttribute('aria-labelledby','new-project-title');
newDialog.innerHTML='<h2 id="new-project-title">Ya tenés un proyecto empezado</h2><p></p><div class="dialog-actions"><button type="button" value="continue">Seguir con ese</button><button type="button" value="empty">Empezar uno vacío</button><button type="button" value="cancel">Cancelar</button></div>';
document.body.append(newDialog);
newDialog.addEventListener('click',e=>{
 const choice=e.target.closest('button')?.value;if(!choice)return;newDialog.close();if(choice==='cancel')return;
 chooseProject('new');navigate('new');if(choice==='empty')projectCommand('clear-project');
});
function startNewProject(){
 closeMenu();const count=storedNodes(NEW_KEY);
 if(!count){chooseProject('new');navigate('new');return;}
 newDialog.querySelector('p').textContent=`Tiene ${count} ${count===1?'nodo':'nodos'}. Si empezás uno vacío, este queda guardado y lo recuperás desde el menú del proyecto.`;
 newDialog.showModal();
}
function showRecent(open){recentMenu.hidden=!open;recentTrigger.setAttribute('aria-expanded',String(open));}
recentGroup.addEventListener('pointerenter',()=>showRecent(true));
recentGroup.addEventListener('pointerleave',()=>{if(!recentGroup.contains(document.activeElement))showRecent(false);});
recentGroup.addEventListener('focusout',e=>{if(!recentGroup.contains(e.relatedTarget))showRecent(false);});
recentTrigger.onclick=()=>showRecent(recentMenu.hidden);
recentTrigger.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();showRecent(true);recentMenu.querySelector('button').focus();}};
recentMenu.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();recentTrigger.focus();showRecent(false);}};
projectButton.onclick=()=>{menu.hidden=!menu.hidden;if(!menu.hidden)renderProjectActions();projectButton.setAttribute('aria-expanded',String(!menu.hidden));};
const nav=document.createElement('nav');nav.className='workspace-nav';nav.setAttribute('aria-label','Vistas del proyecto');
nav.innerHTML='<button data-route="map">Mapa de nodos</button><button data-route="timeline">Línea de tiempo</button><button data-route="micelio">Micelio</button><button data-route="setas">Sustrato y setas</button>';
header.querySelector('.header-right').prepend(nav);
const close=header.querySelector('.close');
close.removeAttribute('data-action');close.setAttribute('aria-label','Volver a proyectos');close.onclick=()=>navigate('projects');
const mainMenu=mountMainMenu({trigger:header.querySelector('.brand'),currentView:()=>!document.body.classList.contains('collapsed')?'timeline':screen==='new'||screen==='velo-map'?'map':screen==='velo-seta'||screen==='velo-setas'?'setas':screen==='new-report'||screen==='velo-report'?'report':screen,beforeOpen(){document.querySelector('#espora-main-menu [data-view=setas]').textContent='Sustrato y setas';timeline.pause();closeMenu();$('popover').hidden=true;},available:view=>(view!=='new'||EsporaDemo.abierto('new'))&&(project!=='velo'||view!=='micelio'),navigate(view){if(view==='new'){startNewProject();return;}navigate(view);}});
 
header.querySelector('[data-action=report]').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();navigate('report');},true);
const empty=document.createElement('p');empty.id='workspace-empty';empty.hidden=true;empty.textContent='Este proyecto todavía no tiene registros para comparar. Agregá nodos desde el mapa.';$('timeline-panel').append(empty);
 
function emptyTimelineText(){
 const nodes=frames.get('new')?.contentWindow?.esporaProjectMap?.getState()?.nodes||[];
 empty.textContent=nodes.length?'Todavía no hay curvas para comparar. Aparecen cuando un nodo de ambiente tiene un valor fijado (temperatura, humedad, pH, luz, CO₂, O₂ o presión), cuando una Cepa y una Placa de Petri están en el mapa (crecimiento del micelio) o cuando hay Cepa y Sustrato (cantidad de setas).':'Este proyecto todavía no tiene registros para comparar. Agregá nodos desde el mapa.';
}
document.addEventListener('click',e=>{
 const route=e.target.closest('[data-route]');if(route)navigate(route.dataset.route);
 const choice=e.target.closest('#workspace-menu [data-project]');if(choice){if(choice.dataset.project==='new')startNewProject();else{chooseProject(choice.dataset.project);navigate('map');}}
 const command=e.target.closest('[data-project-command]');if(command){closeMenu();projectCommand(command.dataset.projectCommand);return;}
 if(!e.target.closest('#workspace-menu,.project'))closeMenu();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
 
document.addEventListener('keydown',e=>{
 const key=e.key.toLowerCase();if(!(e.ctrlKey||e.metaKey)||e.altKey||!['z','y'].includes(key)||e.target.closest?.('input,textarea,[contenteditable]')||!['map','new','velo-map'].includes(screen))return;
 const api=frames.get(screen)?.contentWindow?.esporaMapHistory;if(!api)return;
 e.preventDefault();if(key==='y'||e.shiftKey)api.redo();else api.undo();
});
function closeMenu(){showRecent(false);menu.hidden=true;projectButton.setAttribute('aria-expanded','false');}
function chooseProject(next){if(!EsporaDemo.abierto(next))return;
 if(next===project)return;
 timeline.pause();projectTimes[project]=lastTime;projectMarkers[project]=timeline.getState().markers;
  
 if((next==='new')!==(project==='new'))for(const name of ['setas','seta']){frames.get(name)?.remove();frames.delete(name);}
 project=next;timeline.setPresentation(project==='velo'?veloPresentation:project==='new'?newPresentation:null);document.body.toggleAttribute('data-has-series',project==='new'&&newPresentation.parameters.length>0);timeline.setMarkers(projectMarkers[project]);timeline.setTime(projectTimes[project]);
  
 if(project!=='velo'){scenarioState=null;syncScenario();}
}
function setExpanded(value){if(document.body.classList.contains('collapsed')===value)$('collapse').click();}
function ensureFrame(view){
 if(frames.has(view))return frames.get(view);
 const frame=document.createElement('iframe');frame.title=names[view];frame.hidden=true;
  
  
 frame.style.visibility=view==='new'?'':'hidden';frame.src=paths[view];frames.set(view,frame);frame.addEventListener('load',()=>connectFrame(view,frame));$('node-map').append(frame);return frame;
}
 
var lecturasSeta={};
document.addEventListener('espora:lecturas',e=>{lecturasSeta=e.detail;const w=frames.get('seta')?.contentWindow;if(w){w.esporaLecturas=lecturasSeta;w.dispatchEvent(new Event('espora-lecturas'));}});
function applyTime(view,frame){
 lastTime=timeline.getState().time;
 const w=frame.contentWindow;pushScenario(w);
 if(view==='setas'){w.substrateViewer?.setOpening(fruitingOpening);w.substrateViewer?.setTime(lastTime);pushMorfologia();}
 if(view==='seta'){w.esporaProject=project;w.esporaAmbient=ambientFor('substrate');w.esporaFields=viewerFields();w.esporaLecturas=lecturasSeta;w.espora?.setTime(lastTime);w.dispatchEvent(new Event('espora-ambient'));w.dispatchEvent(new Event('espora-fields'));pushMorfologia();syncOrigins();}
 if(view==='velo-seta')setVeloInstant(w);
 if(view==='velo-setas')setVeloConjunto(w);
 if(view==='velo-map'){w.postMessage({source:'espora-timeline',type:'set-time',detail:{time:lastTime}},location.origin);scheduleVeloPreview();}
 if(view==='micelio'){renderMicelioConnections();syncOrigins();w.esporaProject=project;w.esporaAmbient=ambientFor('petri');w.esporaContaminacion=contaminacionEnPlaca();w.esporaFields=viewerFields();w.mycelium?.setTime(lastTime);w.dispatchEvent(new Event('espora-ambient'));w.dispatchEvent(new Event('espora-fields'));}
 if(view==='map'||view==='new'){
  w.postMessage({source:'espora-timeline',type:'set-time',detail:{time:lastTime}},location.origin);
  w.postMessage({source:'espora-timeline',type:'request-environment'},location.origin);
  if(view==='map')w.postMessage({source:'espora-timeline',type:'set-fruiting-opening',detail:{nodeId:'substrate3',opening:fruitingOpening}},location.origin);
  if(view==='map'){
   scheduleCultivationPreviews();
   w.postMessage({source:'espora-timeline',type:'set-extraction-preview',detail:extractionPreview||{zones:[]}},location.origin);
   frames.get('micelio')?.contentWindow.mycelium?.setTime(lastTime);
  }
 }
}
 
 
 
function moveTime(view,frame){
 if(!['map','new','velo-map'].includes(view)){applyTime(view,frame);return;}
 frame.contentWindow.postMessage({source:'espora-timeline',type:'set-time',detail:{time:lastTime}},location.origin);
 if(view==='map')scheduleCultivationPreviews();
 if(view==='velo-map')scheduleVeloPreview();
}
 
let veloEstado={},veloMuestras=null,veloEjemplar=1; 
function readVeloMap(){const state=frames.get('velo-map')?.contentWindow.esporaVeloMap?.getState();if(state)veloEstado={fields:state.fields,links:state.links};return veloEstado;}
 
function renderVeloConnections(d,links,nodo='vn-seta',nombreNodo='Seta 1'){
 const content=d?.querySelector('.viewer-inputs-content');if(!content||!links)return;
 const map=frames.get('velo-map')?.contentWindow.esporaVeloMap,titulo=id=>frames.get('velo-map')?.contentDocument.querySelector('article.node[data-id="'+id+'"]')?.getAttribute('aria-label')?.replace(/^Nodo /,'')||map?.getCatalogName(id)||id;
 const chip=id=>viewerChip(titulo(id)).replace('<a ','<a data-origin="'+id+'" '),puerto='<img src="/espora-prototype/assets/figma/node-port.svg" width="8" height="8" alt="">',arco='<img src="/espora-prototype/assets/figma/viewer-io-link.svg" width="18" height="8" alt="Conexión de input/output">',lectura='<img src="/espora-prototype/assets/figma/input-reading-port.svg" width="8" height="8" alt=""><img src="/espora-prototype/assets/figma/input-reading-link.svg" width="14" height="2.0001" alt="Vínculo de lectura">';
 const grupo=(nombre,html)=>html?'<section class="viewer-connection-group" aria-label="'+nombre+' de '+nombreNodo+'"><h2>'+nombre+'</h2>'+html+'</section>':'',fila=(kind,html)=>'<div class="viewer-node-connection" data-link-kind="'+kind+'">'+html+'</div>';
 const io=links.filter(l=>l.kind!=='reading');
 const next=grupo('Inputs',io.filter(l=>l.to===nodo).map(l=>fila('connection',chip(l.from)+arco+puerto)).join(''))+grupo('Outputs',io.filter(l=>l.from===nodo).map(l=>fila('connection',puerto+arco+chip(l.to))).join(''))+grupo('Lecturas',links.filter(l=>l.kind==='reading'&&l.from===nodo).map(l=>fila('reading',lectura+chip(l.to))).join(''));
 if(content.dataset.signature!==next){content.dataset.signature=next;content.innerHTML=next;}
}
function setVeloInstant(w=frames.get('velo-seta')?.contentWindow,ejemplar=veloEjemplar){
 const api=w?.esporaVelo;if(!api?.ready)return;
 const estado=readVeloMap(),lista=veloConjunto(estado.fields,estado.links).ejemplares,elegido=lista[ejemplar-1]||lista[0],r=elegido?.respuesta||veloRespuesta(estado.fields,estado.links);
 veloMuestras=api.readingSeries;api.instante=lastTime;api.respuesta=r;
 api.setRespuesta(g=>({...respuestaEn(g,r),escala:r.escala}));w.esporaVeloInspector?.setEjemplar(elegido?.numero||1);w.esporaVeloInspector?.setEnvironment(estado.fields,estado.links);api.setTime(desarrollo(lastTime,r.velocidad,r.retraso));renderVeloConnections(w.document,estado.links);
}
 
function setVeloConjunto(w=frames.get('velo-setas')?.contentWindow){
 const api=w?.veloSetas;if(!api?.ready)return;
 const {fields,links}=readVeloMap();veloMuestras||=api.readingSeries;api.setEstado({time:lastTime,fields,links});renderVeloConnections(w.document,links,'vn-fruiting','Fructificación 1');
}
function openVeloSpecimen(numero){veloEjemplar=numero;navigate('velo-seta');}
function syncVelo(){
 const {fields,links}=readVeloMap(),cambio=setVeloCurves({fields,links,muestras:veloMuestras});
 if(project!=='velo'||!cambio)return;
  
 const actuales=timeline.getState().markers,nuevos=veloMarkers(veloRespuesta(fields,links));
 const hito=m=>String(m.id).startsWith('vn-stage-');
 if(JSON.stringify(actuales.filter(hito).map(m=>[m.id,m.time]))!==JSON.stringify(nuevos.map(m=>[m.id,m.time]))){timeline.setMarkers([...nuevos,...actuales.filter(m=>!hito(m))].sort((a,b)=>a.time-b.time));projectMarkers.velo=timeline.getState().markers;renderLinkedMarkers();}
 timeline.refresh();setVeloInstant();setVeloConjunto();scheduleVeloPreview();
}
let veloPreviewTimer;
function scheduleVeloPreview(){
 if(project!=='velo'||screen!=='velo-map'||veloPreviewTimer)return;
 const frame=ensureFrame('velo-seta');
 veloPreviewTimer=setTimeout(()=>{veloPreviewTimer=null;if(project!=='velo'||screen!=='velo-map')return;const api=frame.contentWindow.esporaVelo;if(!api?.ready){scheduleVeloPreview();return;}const inicio=performance.now();setVeloInstant(frame.contentWindow,1);syncVelo();const detail={...api.captureNodePreview(),time:lastTime,muestras:api.readingSeries};frames.get('velo-map')?.contentWindow.postMessage({source:'espora-timeline',type:'set-velo-preview',detail},location.origin);costoVista.velo=performance.now()-inicio;scheduleConjuntoPreview();},esperaVista('velo'));
}
 
let conjuntoPreviewTimer;
function scheduleConjuntoPreview(){
 if(project!=='velo'||screen!=='velo-map'||conjuntoPreviewTimer)return;
 const frame=ensureFrame('velo-setas');
 conjuntoPreviewTimer=setTimeout(()=>{conjuntoPreviewTimer=null;if(project!=='velo'||screen!=='velo-map')return;const api=frame.contentWindow.veloSetas;if(!api?.ready){scheduleConjuntoPreview();return;}const inicio=performance.now();setVeloConjunto(frame.contentWindow);const detail=api.captureNodePreview();frames.get('velo-map')?.contentWindow.postMessage({source:'espora-timeline',type:'set-velo-conjunto',detail},location.origin);costoVista.conjunto=performance.now()-inicio;},esperaVista('conjunto'));
}
 
 
const costoVista={velo:0,conjunto:0,placa:0,cultivo:0};
const esperaVista=vista=>Math.max(120,Math.min(600,costoVista[vista]*4));
let previewTimer;
let platePreviewTimer;
function schedulePlatePreview(){
 if(project!=='demo'||screen!=='map'||platePreviewTimer)return;
 const frame=ensureFrame('micelio');
 platePreviewTimer=setTimeout(async ()=>{
  if(project!=='demo'||screen!=='map'){platePreviewTimer=null;return;}
  const api=frame.contentWindow.mycelium;
  if(!api?.capturePlatePreview){platePreviewTimer=null;schedulePlatePreview();return;}
  const inicio=performance.now();
  api.setTime(lastTime);
  let detail;
  try{detail=await api.capturePlatePreview();}finally{platePreviewTimer=null;costoVista.placa=performance.now()-inicio;}
  if(detail)frames.get('map').contentWindow.postMessage({source:'espora-timeline',type:'set-plate-preview',detail},location.origin);
  if(!detail||detail.time!==lastTime)schedulePlatePreview();
 },esperaVista('placa'));
}
function scheduleCultivationPreviews(){
 schedulePlatePreview();
 if(project!=='demo'||screen!=='map')return;
 if(previewTimer)return;
 const frame=ensureFrame('setas');
 previewTimer=setTimeout(()=>{
  previewTimer=null;
  if(screen!=='map'||project!=='demo')return;
  const api=frame.contentWindow.substrateViewer;if(!api?.ready){scheduleCultivationPreviews();return;}
  const inicio=performance.now();
  api.setOpening(fruitingOpening);api.setTime(lastTime);
  const detail=api.captureNodePreviews();
  if(detail)frames.get('map').contentWindow.postMessage({source:'espora-timeline',type:'set-cultivation-previews',detail},location.origin);else scheduleCultivationPreviews();
  costoVista.cultivo=performance.now()-inicio;
 },esperaVista('cultivo'));
}
function navigate(target,{history=true}={}){if(target.endsWith('report'))target='map';if(!EsporaDemo.permite(target))target='projects';
 lastTime=timeline.getState().time;projectTimes[project]=lastTime;
 timeline.pause();mainMenu.close();closeMenu();$('popover').hidden=true;$('notice').hidden=true;
 if(project==='velo'){if(target==='map')target='velo-map';if(target==='setas')target='velo-setas';if(target==='seta')target='velo-seta';if(target==='report')target='velo-report';if(target==='micelio')return;}
 if(project==='new'&&target==='report')target='new-report';
 if(target==='map')target=project==='new'?'new':'map';
 const expanded=target==='timeline';if(expanded)target=project==='new'?'new':project==='velo'?'velo-map':'map';
 screen=target;document.body.dataset.screen=screen;document.body.dataset.project=project;
 projectButton.textContent=screen==='projects'?'Proyectos':project==='new'?'Proyecto nuevo':project==='velo'?VELO_TITLE:'Cultivo experimental / PO-W-2024';
 const projectChevron=document.createElement('img');projectChevron.className='dropdown-chevron';projectChevron.src='/espora-prototype/mapa-nodos/assets/figma/8ea22.svg';projectChevron.alt='';projectButton.append(projectChevron);
 document.title='Espora · '+names[screen];
 if((screen==='velo-report'||screen==='new-report'||(screen==='report'&&project==='demo'))&&frames.has(screen))frames.get(screen).src=paths[screen]+'?snapshot='+Date.now();ensureFrame(screen);if(screen!=='projects'){timeline.setMapFrame(project==='velo'?ensureFrame('velo-map'):project==='new'?ensureFrame('new'):frames.get('map'));}
 for(const [view,frame]of frames){frame.hidden=view!==screen;frame.contentWindow.esporaActive=view===screen;if(view===screen){applyTime(view,frame);frame.contentWindow.dispatchEvent(new Event('resize'));}}
 setExpanded(expanded);empty.hidden=project!=='new'||newPresentation.parameters.length>0;if(!empty.hidden)emptyTimelineText();
 header.querySelector('[data-action=report]').disabled=false;
 close.hidden=screen==='projects';
 for(const b of nav.querySelectorAll('button')){b.disabled=project==='velo'&&b.dataset.route==='micelio';b.setAttribute('aria-current',b.dataset.route===(expanded?'timeline':screen==='new'||screen==='velo-map'?'map':screen==='velo-seta'||screen==='velo-setas'?'setas':screen)?'page':'false');}
 if(history)window.history.pushState({screen,project,expanded},'',location.pathname+'#'+(expanded?(project==='new'?'new-timeline':project==='velo'?'velo-timeline':'timeline'):screen));
}
window.addEventListener('popstate',e=>{if(e.state?.project)chooseProject(e.state.project);if(e.state)navigate(e.state.expanded?'timeline':e.state.screen||'projects',{history:false});else openHash();});
document.addEventListener('espora:timechange',e=>{lastTime=e.detail.time;projectTimes[project]=lastTime;const frame=frames.get(screen);if(frame)moveTime(screen,frame);});
 
 
let ambientByNode={};
 
 
function mapFrame(){return frames.get(project==='new'?'new':'map');}
 
function nodeIdByName(...names){
 const doc=mapFrame()?.contentDocument;if(!doc)return null;
 for(const name of names){
   
  if(name==='Sustrato'&&project==='new'){const id=newRoles().bulk;if(id)return id;continue;}
  const el=[...doc.querySelectorAll('article.node')].find(n=>n.getAttribute('aria-label')==='Nodo '+name);if(el)return el.dataset.id;}
 return null;
}
 
function viewerFields(){
 const fields={...mapFields()},roles=project==='new'?{medio:newRoles().medio,nutrientes:nodeIdByName('Nutrientes')}:{medio:'substrate1',nutrientes:'nutrients'};
 for(const [key,id] of [['substrate1-ph',roles.medio],['nutrients-ph',roles.nutrientes]]){const ph=id&&ambientByNode[id]?.ph?.value;if(Number.isFinite(ph))fields[key]={value:ph.toFixed(1).replace('.',','),default:''};}
  
 if(project==='new'){const r=newRoles();for(const [prefix,id] of [['inoculation1',r.inoculation],['inoculation2',r.inoculationBulk]]){
  if(!id)continue;const de=(...claves)=>claves.map(k=>fields[`${id}-inoculation-${k}`]).find(f=>f&&String(f.value).trim())||{value:'',default:''};
  const valores=prefix==='inoculation1'?[de('material'),de('forceps-1'),de('forceps-2'),de('technique')]:[de('technique'),de('gloves-1')];
  valores.forEach((v,i)=>fields[`${prefix}-${i}`]=v);}}
 return fields;
}
function newRoles(){
 const frame=frames.get('new'),api=frame?.contentWindow.esporaProjectMap,doc=frame?.contentDocument;if(!api||!doc)return {};
 const tipo=el=>{const label=[...el.querySelectorAll('[data-module="properties"] label')].find(l=>l.textContent.trim()==='Tipo');return label?doc.getElementById(label.getAttribute('for'))?.value||'':'';};
 return papeles([...doc.querySelectorAll('article.node[data-id]')].map(el=>({id:el.dataset.id,name:api.getCatalogName(el.dataset.id),tipo:tipo(el)})),api.getState().links||[]);
}
function ambientFor(role){
 if(project!=='new')return role==='petri'?ambientByNode.petri||{}:ambienteDeFructificacion(ambientByNode.substrate3||{});
 const id=role==='petri'?nodeIdByName('Placa de Petri'):nodeIdByName('Sustrato','Spawn');
 return role==='petri'?(id&&ambientByNode[id])||{}:ambienteDeFructificacion((id&&ambientByNode[id])||{});
}
 
 
function ambienteDeFructificacion(sustrato){
 const {ph,...resto}=Object.assign({},...(project==='new'?['Seta','Primordio','Fructificación'].map(name=>nodeIdByName(name)):['mushrooms','primordia']).map(id=>(id&&ambientByNode[id])||{}));
 return {...sustrato,...resto};
}
function mapFields(){
 const doc=mapFrame()?.contentDocument;if(!doc)return store.snapshot();
  
 const codigos=[...doc.querySelectorAll('output[data-codigo]')].map(o=>[o.dataset.codigo,{value:o.value==='—'?'':o.value,default:o.dataset.default}]);
 store.replace(Object.fromEntries([...[...doc.querySelectorAll('[data-field]')].map(input=>[input.dataset.field,{value:input.value,default:input.dataset.default??input.defaultValue}]),...codigos]));
 return store.snapshot();
}
 
const chipKind=name=>name==='Cepa'?'fungi':/Temperatura|Humedad|Luz|Presi|Gas|pH|Ambiente|Contaminaci/.test(name)?'ambient':'tool';
function connectionChip(name,id=''){
 const kind=chipKind(name);
 return '<button class="unified-node-chip" data-origin="'+name+'"'+(id?' data-node-id="'+id+'"':'')+' aria-label="'+name+' · Abrir mapa de nodos"><img class="unified-chip-port" src="./assets/figma/port.svg" width="8" height="8" alt=""><span class="unified-chip-box"><img src="./assets/figma/'+kind+'-dot.svg" width="5" height="5" alt=""><span>'+name+'</span><span class="unified-chip-more">•••</span></span><img class="unified-chip-port" src="./assets/figma/port.svg" width="8" height="8" alt=""></button>';
}
 
 
function syncMicelioBars(){
 const d=frames.get('micelio')?.contentDocument;if(!d)return;
  
  
 for(const el of d.querySelectorAll('.context-bar,.viewer-inputs')){if(el.closest('.unified-context'))continue;el.dataset.hiddenBefore??=String(el.hidden);el.hidden=el.classList.contains('context-bar')?project!=='new':project==='new'||el.dataset.hiddenBefore==='true';}
  
 const nav=d.querySelector('.context-bar>.view-navigation');if(nav)nav.style.visibility=project==='new'?'hidden':'';
  
 d.querySelector('.unified-micelio-connections')?.classList.toggle('solo-angosto',project==='new');
}
function micelioChip(name,id){
 return '<button class="node-chip" data-origin="'+name+'" data-node-id="'+id+'" aria-label="'+name+' · Abrir en el mapa de nodos"><img src="./assets/figma/port.svg" alt=""><img src="./assets/figma/'+chipKind(name)+'-dot.svg" alt=""><span>'+name+'</span><span class="node-more">•••</span><img src="./assets/figma/port.svg" alt=""></button>';
}
 
function contaminacionEnPlaca(){
 if(project!=='new')return true;
 const api=frames.get('new')?.contentWindow.esporaProjectMap,placa=nodeIdByName('Placa de Petri');if(!api||!placa)return false;
 return (api.getState().links||[]).some(l=>(l.from===placa&&api.getCatalogName(l.to)==='Contaminación')||(l.to===placa&&api.getCatalogName(l.from)==='Contaminación'));
}
function renderMicelioConnections(){syncMicelioBars();
 const d=frames.get('micelio')?.contentDocument;
  
 for(const el of d?d.querySelectorAll('.unified-connections-content,.context-bar>.connections'):[]){el.dataset.original??=el.innerHTML;if(project!=='new'&&el.dataset.signature){delete el.dataset.signature;el.innerHTML=el.dataset.original;}}
 if(project!=='new')return;
 const content=d?.querySelector('.unified-connections-content'),api=frames.get('new')?.contentWindow.esporaProjectMap,plateId=nodeIdByName('Placa de Petri');
 if(!content||!api||!plateId)return;
 const {links=[]}=api.getState(),label=id=>api.getCatalogName(id)||id;
 const inputs=links.filter(l=>l.to===plateId).map(l=>l.from),outputs=links.filter(l=>l.from===plateId).map(l=>l.to);
 const group=(title,ids,output)=>'<section class="unified-connection-group"><strong>'+title+'</strong>'+(ids.length?ids.map(id=>'<span class="unified-linked-chip'+(output?' unified-output-chip':'')+'">'+(output?'<img src="./assets/figma/port.svg" width="8" height="8" alt=""><i></i>'+connectionChip(label(id),id):connectionChip(label(id),id)+'<i></i><img src="./assets/figma/port.svg" width="8" height="8" alt="">')+'</span>').join(''):'<span class="module-note">Sin conexiones</span>')+'</section>';
 const next=group('Inputs',inputs,false)+group('Outputs',outputs,true);
 if(content.dataset.signature!==next){content.dataset.signature=next;content.innerHTML=next;}
 const chips=d.querySelector('.context-bar>.connections');
 if(chips){const empty='<span class="module-note">Sin conexiones</span>',bar='<div><strong>Inputs</strong>'+(inputs.map(id=>micelioChip(label(id),id)).join('')||empty)+'</div><div><strong>Outputs</strong>'+(outputs.map(id=>micelioChip(label(id),id)).join('')||empty)+'</div>';
  if(chips.dataset.signature!==bar){chips.dataset.signature=bar;chips.innerHTML=bar;}}
}
 
 
function morfologiaNuevo(){
 if(project!=='new')return null;
 const subId=nodeIdByName('Sustrato','Spawn');if(!subId)return null;
 const fields=mapFields(),api=frames.get('new')?.contentWindow.esporaProjectMap,cepaId=nodeIdByName('Cepa');
 const origin=api?(api.getState().links||[]).filter(l=>l.to===subId).map(l=>api.getCatalogName(l.from)).filter(Boolean):[];
 return {...morfologiaDesdeNodos(fields,ambientFor('substrate'),subId),nodeId:subId,nodeName:api?.getCatalogName(subId)||'Sustrato',species:cepaId?String(fields[`${cepaId}-strain-species`]?.value||'').trim():'',strainName:cepaId?String(fields[`${cepaId}-strain-name`]?.value||fields[`${cepaId}-strain-strain`]?.value||'').trim():'',origin:origin.length?origin.join(' → ')+' → '+(api?.getCatalogName(subId)||'Sustrato'):''};
}
function pushMorfologia(){
 if(project!=='new')return;
 const morphology=morfologiaNuevo();
 if(morphology)frames.get('new')?.contentWindow?.postMessage({source:'espora-timeline',type:'set-morphology',detail:{count:morphology.count,ratios:morphology.ratios,species:morphology.species}},location.origin);
 for(const name of ['setas','seta']){const w=frames.get(name)?.contentWindow;if(w){w.esporaMorfologia=morphology;w.dispatchEvent(new Event('espora-morfologia'));}}
 renderViewerConnections();
}
 
function viewerChip(name){
 const dot=name==='Cepa'||/Seta|Primordio|Fructific|Indusio|Volva/.test(name)?'fungi':/Temperatura|Humedad|Luz|Presi|Gas|pH|Ambiente|Contaminaci/.test(name)?'ambient':'tool';
 return '<a class="viewer-input-node" href="#map" aria-label="'+name+' · Abrir mapa de nodos"><img class="viewer-node-input" src="/espora-prototype/assets/figma/node-port.svg" width="8" height="8" alt=""><span class="viewer-node-box"><span class="viewer-node-name"><img src="/espora-prototype/micelio/assets/figma/'+dot+'-dot.svg" width="5" height="5" alt="">'+name+'</span><span aria-hidden="true">•••</span></span><img class="viewer-node-output" src="/espora-prototype/assets/figma/node-port.svg" width="8" height="8" alt=""></a>';
}
function renderViewerConnections(){
 if(project!=='new')return;
 const api=frames.get('new')?.contentWindow.esporaProjectMap;if(!api)return;
 for(const view of ['setas','seta']){
  const d=frames.get(view)?.contentDocument,content=d?.querySelector('.viewer-inputs-content');if(!content)continue;
  const id=view==='seta'?(nodeIdByName('Seta','Primordio','Fructificación')||nodeIdByName('Sustrato','Spawn')):nodeIdByName('Sustrato','Spawn');
  if(!id){const vacio='<p class="module-note">Agregá un Sustrato o un Spawn al mapa para ver sus conexiones.</p>';if(content.dataset.signature!==vacio){content.dataset.signature=vacio;content.innerHTML=vacio;}continue;}
  const {links=[]}=api.getState(),name=api.getCatalogName(id)||'Nodo',label=n=>api.getCatalogName(n)||n;
  const inputs=links.filter(l=>l.to===id).map(l=>'<div class="viewer-node-connection" data-link-kind="connection">'+viewerChip(label(l.from))+'<img src="/espora-prototype/assets/figma/viewer-io-link.svg" width="18" height="8" alt="Conexión de input/output"><img src="/espora-prototype/assets/figma/node-port.svg" width="8" height="8" alt=""></div>').join('');
  const outputs=links.filter(l=>l.from===id).map(l=>'<div class="viewer-node-connection" data-link-kind="connection"><img src="/espora-prototype/assets/figma/node-port.svg" width="8" height="8" alt=""><img src="/espora-prototype/assets/figma/viewer-io-link.svg" width="18" height="8" alt="Conexión de input/output">'+viewerChip(label(l.to))+'</div>').join('');
  const empty='<p class="module-note">Sin conexiones</p>';
  const next='<section class="viewer-connection-group" aria-label="Inputs de '+name+'"><h2>Inputs</h2>'+(inputs||empty)+'</section><section class="viewer-connection-group" aria-label="Outputs de '+name+'"><h2>Outputs</h2>'+(outputs||empty)+'</section>';
  if(content.dataset.signature!==next){content.dataset.signature=next;content.innerHTML=next;const bar=content.closest('.viewer-inputs');if(bar){bar.dataset.nodeId=id;bar.setAttribute('aria-label','Inputs y outputs de '+name);}}
  const nav=d.querySelector('.unified-view-navigation span');if(nav&&view==='setas')nav.textContent=name;
 }
}
 
let lastNewSources=[];
function growthSources(){
 const plateId=nodeIdByName('Placa de Petri'),sources=[];
 if(plateId&&nodeIdByName('Cepa')){const {rate}=micelioRate(mapFields(),ambientFor('petri'));sources.push({parameter:'growth',title:'Micelio',nodeId:plateId,value:Number(rate.toFixed(3))});}
  
 const morphology=morfologiaNuevo();
 if(morphology)sources.push({parameter:'mushrooms',title:'Setas',nodeId:morphology.nodeId,value:morphology.count,startDay:DAYS.primordia});
 return sources;
}
function applyNewSources(){
 const change=setNewSources([...lastNewSources,...growthSources()]);
 document.body.toggleAttribute('data-has-series',newPresentation.parameters.length>0);
 empty.hidden=project!=='new'||newPresentation.parameters.length>0;if(!empty.hidden)emptyTimelineText();
 if(change==='structure')timeline.setPresentation(newPresentation);else if(change==='values')timeline.refresh();
}
 
const ORIGEN_EN_MAPA={'Cepa':['Cepa'],'Nutrientes 1':['Nutrientes'],'Sustrato 3':['Sustrato'],'Humidificación 1':['Humidificación'],'Sustrato 1':['Sustrato'],'Esterilización 1':['Esterilización'],'Extracción':['Extracción'],'Contaminación 1':['Contaminación'],'Spawn':['Spawn']};
function syncOrigins(){
 if(project!=='new')return;
 const api=frames.get('new')?.contentWindow.esporaProjectMap;if(!api)return;
 for(const name of ['micelio','seta']){
  const d=frames.get(name)?.contentDocument;if(!d)continue;
  for(const button of d.querySelectorAll('.module-origin[data-origin]')){
   const original=(button.dataset.originCatalog??=button.dataset.origin),papel={'Sustrato 1':'medio','Inoculación 1':'inoculation','Inoculación 2':'inoculationBulk'}[original],id=papel?newRoles()[papel]:nodeIdByName(...(ORIGEN_EN_MAPA[original]||[original])),row=button.closest('[data-origin-row]')||button;
    
   const section=button.closest('details.module-section,.module-section');
   if(id){row.dataset.nodeId=id;button.dataset.nodeId=id;const label=button.querySelector('span');if(label)label.textContent=api.getCatalogName(id)||original;row.hidden=false;if(section)section.hidden=false;}
   else{delete row.dataset.nodeId;delete button.dataset.nodeId;row.hidden=true;if(section)section.hidden=true;}
  }
 }
}
 
 
 
var SCENARIO_IDS=new Set(['plate-colonized','plate-inoculation','extraction','grain-inoculation','plate-primordia','plate-contamination','spawn-ready','bulk-inoculation','bulk-ready','fruiting','primordia','adult','harvest']);
var scenarioState=null; 
function stageAmbient(demoId,...names){
 if(project!=='new')return ambientByNode[demoId]||{};
 const id=nodeIdByName(...names);return (id&&ambientByNode[id])||{};
}
function scenarioFromNodes(){
 const fields=mapFields(),model=modelFromFields(fields),plate=micelioRate(fields,ambientFor('petri'));
 const veg=a=>vegetativeFactor({temperature:a.temperature?.value,humidity:a.humidity?.value,co2:a.co2?.value,light:a.light?.value,o2:a.o2?.value,pressure:a.pressure?.value},model.vegetative);
 const substrate=stageAmbient('substrate3','Sustrato');
  
 const stages=project==='new'?{plate:nodeIdByName('Placa de Petri'),extraction:nodeIdByName('Extracción'),...(({inoculation,inoculationBulk})=>({inoculation,inoculationBulk}))(newRoles()),primordia:nodeIdByName('Primordio'),mushroom:nodeIdByName('Seta'),spawn:nodeIdByName('Spawn'),bulk:nodeIdByName('Sustrato'),fruiting:nodeIdByName('Fructificación','Seta'),harvest:nodeIdByName('Cosecha')}:null;
  
  
 const dates={};
 if(stages){
  const value=key=>fields[key]?.value;
   
   
  const inicio=id=>{if(!id)return undefined;if(String(value(`${id}-schedule-0`)??'').trim())return value(`${id}-schedule-0`);const doc=mapFrame()?.contentDocument,label=[...(doc?.querySelectorAll(`article.node[data-id="${id}"] [data-module="properties"] label`)||[])].find(l=>l.textContent.trim()==='Inicio');return label?value(label.getAttribute('for')):undefined;};
  const fruiting=dayFromText(value(`${stages.fruiting}-fruiting-0`))??dayFromText(inicio(stages.fruiting)),inoculation=dayFromText(inicio(stages.inoculation)),inoculationBulk=dayFromText(inicio(stages.inoculationBulk));
  const harvest=dayFromText(value(`${stages.harvest}-harvest-plan-3`))??dayFromText(inicio(stages.harvest));
  if(fruiting!==null)dates.fruiting=fruiting;if(inoculation!==null)dates.inoculation=inoculation;if(inoculationBulk!==null)dates.inoculationBulk=inoculationBulk;if(harvest!==null)dates.harvest=harvest;
 }
 return {plateRate:plate.rate,lag:plate.inoculum.days,spawnRate:veg(stageAmbient('spawn','Spawn')),bulkRate:veg(substrate),fruitRate:fruitingFactor(ambienteDeFructificacion(substrate),model.fruiting),stages,dates};
}
function pushScenario(w){if(!w||!scenarioState)return;if(w.esporaEscenario!==scenarioState){w.esporaEscenario=scenarioState;w.dispatchEvent(new Event('espora-escenario'));}}
function syncScenario(){
 if(project==='velo')return;
 const next=scenarioFromNodes();
  
 if(setPlateReference(modelFromFields(mapFields()).vegetative.reference)&&project==='demo')timeline.refresh();
 if(scenarioState&&JSON.stringify(next)===JSON.stringify(scenarioState))return;
 scenarioState=next;setScenarioConditions(next);
 for(const frame of frames.values())pushScenario(frame?.contentWindow);
  
 if(project==='demo'||project==='new'){
  const own=timeline.getState().markers.filter(m=>!SCENARIO_IDS.has(m.id));
  timeline.setMarkers([...own,...scenarioMarkers()].sort((a,b)=>a.time-b.time));projectMarkers[project]=timeline.getState().markers;
 }
  
 if(project==='new')applyNewSources();
 timeline.refresh();
}
function syncPlateMarker(){syncScenario();}
function pushFields(){
 syncPlateMarker();
 const fields=viewerFields();
 for(const name of ['micelio','seta']){const w=frames.get(name)?.contentWindow;if(w){w.esporaFields=fields;if(name==='micelio')w.esporaContaminacion=contaminacionEnPlaca();w.dispatchEvent(new Event('espora-fields'));}}
 pushMorfologia();syncOrigins();
}
document.addEventListener('espora:mapnodechange',()=>{if(project==='demo'||project==='new')pushFields();if(project==='new')applyNewSources();});
function pushAmbient(){
 const mycelium=frames.get('micelio')?.contentWindow,seta=frames.get('seta')?.contentWindow;
 if(mycelium){mycelium.esporaAmbient=ambientFor('petri');mycelium.dispatchEvent(new Event('espora-ambient'));}
 if(seta){seta.esporaAmbient=ambientFor('substrate');seta.dispatchEvent(new Event('espora-ambient'));}
}
document.addEventListener('espora:environmentchange',e=>{
 if(project==='demo'){
  ambientByNode=e.detail.linked||{};pushAmbient();
   
   
  const seriesByNode={temperature:{petri:0,substrate3:1,strain:2,spawn:3},humidity:{humidificationSmall:0,humidification:1,substrate3:3},
   ph:{nutrients:0,substrate1:1,humidification:2,substrate3:3},light:{primordia:2,mushrooms:3},pressure:{spawn:0,substrate3:1},
   co2:{spawn:0,substrate3:1,primordia:2,mushrooms:3},o2:{spawn:0,substrate3:1,primordia:2,mushrooms:3}},overrides={};
  for(const [parameter,nodes] of Object.entries(seriesByNode))for(const [nodeId,index] of Object.entries(nodes)){const value=ambientByNode[nodeId]?.[parameter]?.value;if(Number.isFinite(value))(overrides[parameter] ||= {})[index]=value;}
  setProfileOverrides(overrides);timeline.refresh();syncPlateMarker();pushFields();
  return;
 }
 if(project!=='new')return;
 ambientByNode=e.detail.linked||{};pushAmbient();pushFields();renderMicelioConnections();
 lastNewSources=e.detail.sources||[];applyNewSources();
});
document.addEventListener('espora:markerschange',()=>{
 projectMarkers[project]=timeline.getState().markers;renderLinkedMarkers();
  
 if(project==='new')frames.get('new')?.contentWindow.esporaProjectMarkers?.set(projectMarkers.new.filter(m=>!SCENARIO_IDS.has(m.id)));
});
 
 
var lastSpecimen=0;
function openIndividual(){openSpecimen(lastSpecimen);}
function openSpecimen(specimen){
 lastSpecimen=Number.isInteger(specimen)&&specimen>=0&&specimen<7?specimen:0;specimen=lastSpecimen;
 if(frames.get('setas')?.contentWindow.substrateViewer?.ready)frames.get('setas').contentWindow.substrateViewer.select(specimen);
 const src='/espora-prototype/mushroom.html?specimen='+specimen+'&time='+lastTime;paths.seta=src;
 const frame=frames.get('seta');
 if(frame&&new URL(frame.src).searchParams.get('specimen')!==String(specimen)){frame.style.visibility='hidden';frame.src=src;}
 navigate('seta');
}
function restoreMarkerCut(marker){
 const cut=marker?.cut;if(!cut)return;
 const view=cut.scope==='velo'?'velo-seta':cut.scope==='velo-conjunto'?'velo-setas':cut.scope==='substrate'?'setas':'seta';
 if(view==='seta'&&Number.isInteger(cut.specimen))openSpecimen(cut.specimen);else if(view==='velo-seta')openVeloSpecimen(cut.specimen||1);else if(screen!==view)navigate(view);
 const frame=frames.get(view);let attempts=0;
 const restore=()=>{const api=view==='setas'?frame?.contentWindow.substrateViewer:view==='velo-setas'?frame?.contentWindow.veloSetas:view==='velo-seta'?frame?.contentWindow.esporaVeloInspector:frame?.contentWindow.espora,matches=view!=='seta'||!Number.isInteger(cut.specimen)||frame?.contentDocument?.body?.dataset.specimen===String(cut.specimen);if(api&&matches&&(!['setas','velo-setas'].includes(view)||api.ready))api.restoreCut(cut);else if(++attempts<240)setTimeout(restore,250);};restore();
}
document.addEventListener('espora:markeractivate',e=>restoreMarkerCut(e.detail.marker));
function renderLinkedMarkers(){
 for(const view of ['micelio','setas','seta','velo-setas','velo-seta']){
  const deVelo=view==='velo-setas'||view==='velo-seta';
  const d=frames.get(view)?.contentDocument;if(!d)continue;
  if(view!=='micelio'){
   const select=d.getElementById('comparison-mode');
   if(select){
    const previous=select.value;
    select.querySelector('optgroup[data-timeline-markers]')?.remove();
    const group=d.createElement('optgroup');group.label='Marcadores de la línea de tiempo';group.dataset.timelineMarkers='true';
    for(const marker of projectMarkers[deVelo?'velo':project==='new'?'new':'demo']){const option=d.createElement('option');option.value='marker:'+marker.id;option.dataset.time=String(marker.time);option.textContent=marker.label+' · '+(deVelo?veloPresentation.label(marker.time):dateLabel(marker.time));group.append(option);}
    if(group.children.length)select.append(group);
    select.value=previous;
    if(!select.value)select.value='specific';
    select.dispatchEvent(new d.defaultView.Event('change',{bubbles:true}));
   }
  }
  for(const root of d.querySelectorAll('#module-markers,#layer-marker-list')){
   root.replaceChildren();
   for(const marker of projectMarkers[deVelo?'velo':project==='new'?'new':'demo']){const b=fillMarkerRow(d.createElement('button'),marker.label,deVelo?veloPresentation.label(marker.time):dateLabel(marker.time));b.onclick=()=>{timeline.pause();timeline.setTime(marker.time);restoreMarkerCut(marker);};root.append(b);}
   if(!projectMarkers[deVelo?'velo':project==='new'?'new':'demo'].length)root.textContent='Sin marcadores.';
  }
 }
}
document.addEventListener('espora:locatenode',()=>navigate('map'));
$('collapse').addEventListener('click',()=>{
 const expanded=!document.body.classList.contains('collapsed');
 if(expanded&&['micelio','setas','seta','velo-setas','velo-seta'].includes(screen))navigate('timeline');
 for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-current',b.dataset.route===(expanded?'timeline':screen==='new'?'map':screen)?'page':'false');
});
function connectFrame(view,frame){
 const w=frame.contentWindow,d=frame.contentDocument;
  
  
 if(!d?.body||d.URL==='about:blank')return;
 if(view==='velo-seta'&&!w.esporaVeloInspector){w.addEventListener('velo-inspector-ready',()=>connectFrame(view,frame),{once:true});return;}
 if(view==='velo-setas'&&!w.veloSetas){setTimeout(()=>connectFrame(view,frame),100);return;}
 if(view==='report'||view==='velo-report'){frame.style.visibility='';return;}
  
 if(view==='new'&&!w.esporaProjectMarkers)w.addEventListener('espora-marcadores-guardados',()=>connectFrame(view,frame),{once:true});
 if(view==='new'&&w.esporaProjectMarkers&&!w.esporaMarcadoresLeidos){
  w.esporaMarcadoresLeidos=true;
  const propios=w.esporaProjectMarkers.get(),otros=(project==='new'?timeline.getState().markers:projectMarkers.new).filter(m=>SCENARIO_IDS.has(m.id));
  projectMarkers.new=[...otros,...propios].sort((a,b)=>a.time-b.time);if(project==='new')timeline.setMarkers(projectMarkers.new);
 }
 if(d.documentElement.dataset.workspaceConnected)return;
 d.documentElement.dataset.workspaceConnected='true';
 if(view==='map'&&entryNode){w.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId:entryNode}},location.origin);entryNode=null;}
 installSelectMenus(d);
 installInterfaceIcons(d);
 installConnectionScrolling(d);
 w.esporaActive=view===screen;
 d.documentElement.classList.add('espora-embedded');
  
  
 for(const href of ['/espora-prototype/design-system/relieve/relieve-tokens.css','/espora-prototype/design-system/relieve/relieve-interfaz.css'])if(!d.querySelector(`link[href="${href}"]`)){const hoja=d.createElement('link');hoja.rel='stylesheet';hoja.href=href;d.head.append(hoja);}
  
 if(view!=='map')instalarVacios(d);
 const style=d.createElement('link');style.rel='stylesheet';style.href='/espora-prototype/espora/embedded.css';
 style.onload=()=>{frame.style.visibility='';w.dispatchEvent(new Event('resize'));};
 d.head.append(style);
 d.addEventListener('pointerdown',()=>{closeMenu();$('popover').hidden=true;},true);
 d.addEventListener('click',e=>{
  if(e.target.closest('[data-return-substrate]')){e.preventDefault();e.stopImmediatePropagation();navigate('setas');return;}
   
  const mapaAbierto=()=>project==='velo'?ensureFrame('velo-map'):mapFrame();
  const inputNode=e.target.closest('.viewer-input-node,.node-chip[data-node-id],.unified-node-chip[data-node-id]');
  if(inputNode){e.preventDefault();e.stopImmediatePropagation();navigate('map');mapaAbierto().contentWindow.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId:inputNode.dataset.nodeId||inputNode.dataset.origin||'substrate3'}},location.origin);return;}
  const contextNode=e.target.closest('.unified-node-chip[data-origin]');
  if(contextNode){e.preventDefault();e.stopImmediatePropagation();navigate('map');const nodeId={'Esterilización 1':'sterilization','Cepa':'strain','Extracción 1':'extraction','Contaminación 1':'contamination'}[contextNode.dataset.origin];if(nodeId)mapFrame().contentWindow.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId}},location.origin);return;}
  if(view==='micelio'&&e.target.closest('.extraction-linked a')){e.preventDefault();e.stopImmediatePropagation();navigate('map');mapFrame().contentWindow.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId:'extraction'}},location.origin);return;}
  const back=e.target.closest('.viewer-navigation a,.view-navigation a,.unified-view-navigation a');
  if(back){e.preventDefault();e.stopImmediatePropagation();navigate('map');}
  if(view==='projects'&&e.target.closest('#new-project')){e.preventDefault();e.stopImmediatePropagation();startNewProject();}
  if(view==='projects'&&e.target.closest('#open-project')){
   const selected=w.EsporaLibrary?.selected();
   if(selected?.code==='VN-07'){e.preventDefault();e.stopImmediatePropagation();chooseProject('velo');navigate('map');return;}
   if(selected?.code==='PO-W-2024'||selected?.id==='micelio-1'){e.preventDefault();e.stopImmediatePropagation();chooseProject('demo');navigate('map');}
  }
  const origin=e.target.closest('.module-origin[data-origin],.contamination-map-link[data-origin]');
  if(origin&&origin.dataset.nodeId){e.preventDefault();e.stopImmediatePropagation();navigate('map');mapaAbierto().contentWindow.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId:origin.dataset.nodeId}},location.origin);return;}
  if(origin){const nodeId={'Cepa':'strain','Nutrientes 1':'nutrients','Sustrato 1':'substrate1','Contaminación 1':'contamination','Esterilización 1':'sterilization','Extracción':'extraction','Spawn':'spawn','Inoculación 2':'inoculation2','Humidificación 2':'humidification','Sustrato 3':'substrate3','Esterilización 2':'sterilization2','Sustrato 2':'substrate2','Humidificación 1':'humidificationSmall','Inoculación 1':'inoculation1'}[origin.dataset.origin];if(nodeId){e.preventDefault();e.stopImmediatePropagation();navigate('map');mapFrame().contentWindow.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId}},location.origin);}}
 },true);
 const individual=view==='seta'||view==='velo-seta',grupo=view==='setas'||view==='velo-setas';
 if(view==='micelio'||grupo||individual){
  const old=d.querySelector('.context-bar,.viewer-top-windows');if(old)old.hidden=true;
  const bar=d.createElement('div');bar.className='unified-context';
  bar.innerHTML='<nav class="unified-view-navigation" aria-label="Navegación del visualizador"><a '+(individual?'data-return-substrate':'')+' href="#'+(individual?'setas':'map')+'">← '+(view==='seta'?'Sustrato completo':individual?'Conjunto de setas':'Mapa de nodos')+'</a><span>'+(view==='setas'?'Sustrato 3':view==='velo-setas'?'Fructificación 1':names[view])+'</span></nav>';
  if(grupo||individual){
    
   bar.append(d.querySelector('.viewer-inputs'));
  }else{
   const chip=(name,kind)=>'<button class="unified-node-chip" data-origin="'+name+'" aria-label="'+name+' · Abrir mapa de nodos"><img class="unified-chip-port" src="./assets/figma/port.svg" width="8" height="8" alt=""><span class="unified-chip-box"><img src="./assets/figma/'+kind+'-dot.svg" width="5" height="5" alt=""><span>'+name+'</span><span class="unified-chip-more">•••</span></span><img class="unified-chip-port" src="./assets/figma/port.svg" width="8" height="8" alt=""></button>';
   bar.insertAdjacentHTML('beforeend','<nav class="unified-micelio-connections" aria-label="Conexiones de la placa"><div class="unified-connections-scroll"><div class="unified-connections-content"><section class="unified-connection-group"><strong>Inputs</strong><span class="unified-linked-chip">'+chip('Esterilización 1','tool')+'<i></i><img src="./assets/figma/port.svg" width="8" height="8" alt=""></span><span class="unified-linked-chip">'+chip('Cepa','fungi')+'<i></i><img src="./assets/figma/port.svg" width="8" height="8" alt=""></span></section><section class="unified-connection-group"><strong>Outputs</strong><span class="unified-linked-chip unified-output-chip"><img src="./assets/figma/port.svg" width="8" height="8" alt=""><i></i>'+chip('Extracción 1','tool')+'</span></section><section class="unified-connection-group"><strong>Outputs visuales</strong><span class="unified-linked-chip unified-output-chip"><img src="./assets/figma/port.svg" width="8" height="8" alt=""><img class="unified-reading-link" src="./assets/figma/reading-link.svg" width="14" height="2" alt="">'+chip('Contaminación 1','ambient')+'</span></section></div></div></nav>');
  }
  d.body.append(bar);
  installConnectionScrolling(d);
  if(project==='new'&&(view==='setas'||view==='seta'))renderViewerConnections();
  if(project==='new'&&view==='micelio')renderMicelioConnections();
  w.EsporaShared={pause:()=>timeline.pause(),togglePlay:()=>$('play').click(),addMarker(label,color,cut){timeline.pause();if(cut&&view==='seta')cut={...cut,scope:'specimen',specimen:Number(d.body.dataset.specimen)};timeline.addMarker({time:lastTime,label:label||'Marcador de '+view,color,cut});}};
 }
 let attempts=0;const wait=()=>{
  const ready=view==='velo-seta'?w.esporaVelo?.ready:view==='velo-setas'?w.veloSetas?.ready:view==='micelio'?w.mycelium:view==='setas'?w.substrateViewer?.ready:view==='seta'?w.espora:view==='projects'?w.EsporaLibrary:true;
  if(ready){applyTime(view,frame);if(view==='velo-seta'||view==='velo-setas'){ensureFrame('velo-map');syncVelo();}if(view==='setas')scheduleCultivationPreviews();if(view==='projects')w.EsporaLibrary.showGarden();if(view==='setas'){w.dispatchEvent(new Event('resize'));applyPendingSubstrateFocus();}renderLinkedMarkers();return;}
  if(++attempts<240)setTimeout(wait,250);
 };wait();
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin)return;
 const entry=[...frames].find(([,f])=>f.contentWindow===e.source);if(!entry)return;
 if(e.data?.source==='espora-library'&&entry[0]==='projects'&&e.data.type==='report'){chooseProject(e.data.code==='VN-07'?'velo':'demo');navigate('report');return;}
 if(e.data?.source==='espora-velo'&&entry[0]==='projects'&&e.data.type==='open'){chooseProject('velo');navigate('map');return;}
 if(e.data?.source==='espora-velo'&&['velo-seta','velo-setas'].includes(entry[0])&&project==='velo'){if(e.data.type==='analyze-specimen'&&Number.isInteger(e.data.specimen)){timeline.pause();timeline.setTime(e.data.time);openVeloSpecimen(e.data.specimen);return;}if(e.data.type==='map'){navigate('map');if(e.data.nodeId)frames.get('velo-map')?.contentWindow.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId:e.data.nodeId}},location.origin);}if(e.data.type==='play')$('play').click();if(e.data.type==='time'){timeline.pause();timeline.setTime(e.data.time);}if(e.data.type==='marker')timeline.addMarker({label:e.data.label,cut:entry[0]==='velo-seta'&&e.data.cut?{...e.data.cut,specimen:veloEjemplar}:e.data.cut});if(e.data.type==='pause')timeline.pause();return;}
 if(e.data?.source==='espora-velo'&&entry[0]==='velo-report'){navigate('map');return;}
  
 if(e.data?.source==='espora-mycelium'&&entry[0]==='micelio'&&e.data.type==='plate-heat'){if(project==='demo'&&setPlateHeat(e.data.detail))timeline.refresh();return;}
 if(e.data?.source==='espora-mycelium'&&entry[0]==='micelio'&&e.data.type==='extraction-preview'){
  extractionPreview=e.data.detail;
  frames.get('map')?.contentWindow.postMessage({source:'espora-timeline',type:'set-extraction-preview',detail:extractionPreview},location.origin);
  return;
 }
 if(e.data?.source==='espora-substrate'&&entry[0]==='setas'){
  if(e.data.type==='analyze-specimen'&&Number.isInteger(e.data.specimen)&&e.data.specimen>=0&&e.data.specimen<7){
   timeline.pause();timeline.setTime(e.data.time);openSpecimen(e.data.specimen);
  }else if(e.data.type==='set-time'){timeline.pause();timeline.setTime(e.data.time);}
  else if(e.data.type==='fruiting-opening-change'){
   timeline.pause();fruitingOpening=normalizeFruitingOpening(e.data.opening,fruitingOpening);
   frames.get('map')?.contentWindow.postMessage({source:'espora-timeline',type:'set-fruiting-opening',detail:{nodeId:'substrate3',opening:fruitingOpening}},location.origin);
  }
  else if(e.data.type==='edit-opening'){
   navigate('map');frames.get('map').contentWindow.postMessage({source:'espora-timeline',type:'focus-module',detail:{nodeId:'substrate3',module:'fruiting-opening'}},location.origin);
  }
  return;
 }
 if(e.data?.source==='espora-specimen'&&entry[0]==='seta'){if(e.data.type==='return-substrate'){timeline.pause();timeline.setTime(e.data.time);navigate('setas');}else if(e.data.type==='set-time'){timeline.pause();timeline.setTime(e.data.time);}return;}
 if(e.data?.source!=='espora-node-map')return;
 const {type,detail={}}=e.data;
 if(type==='fruiting-opening-change'&&entry[0]==='map'&&detail.nodeId==='substrate3'){
  timeline.pause();fruitingOpening=normalizeFruitingOpening(detail.opening,fruitingOpening);frames.get('setas')?.contentWindow.substrateViewer?.setOpening(fruitingOpening);scheduleCultivationPreviews();
 }
 if(type==='contamination-change'&&entry[0]==='map'&&detail.nodeId==='contamination'){
  timeline.pause();if(detail.restart)timeline.setTime(0);frames.get('micelio')?.contentWindow.mycelium?.setContamination(detail.config);
 }
 if(entry[0]==='velo-map'&&['node-change','environment-change','connection-add','connection-remove','node-remove','map-ready'].includes(type))syncVelo();
 if(type==='map-ready'){
  e.source.postMessage({source:'espora-timeline',type:'map-ready-ack'},location.origin);applyTime(entry[0],entry[1]);
  if(entry[0]==='map'&&entryNode){e.source.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId:entryNode}},location.origin);entryNode=null;}
 }
 if(type==='visualizer-open'&&project==='velo'){entry[1].contentDocument.getElementById('detail')?.close();if(detail.module==='velo-conjunto')navigate('velo-setas');else openVeloSpecimen(1);}
  
 if(type==='action'&&detail.action==='report')navigate('report');
 if(type==='visualizer-open'&&project==='new'&&entry[0]==='new'){
   
   
  const label=entry[1].contentDocument.querySelector('article.node[data-id="'+detail.nodeId+'"]')?.getAttribute('aria-label')||'';
  const target=/Nodo (Seta|Primordio|Fructificaci)/.test(label)?'seta':/Nodo (Sustrato|Spawn)/.test(label)?'setas':/Nodo Placa de Petri/.test(label)?'micelio':null;
  if(target){entry[1].contentDocument.getElementById('detail')?.close();if(target==='seta')openIndividual();else navigate(target);}
 }
 if(type==='visualizer-open'&&project==='demo'){
  entry[1].contentDocument.getElementById('detail')?.close();pendingOpeningFocus=!!detail.openingFocus;pendingSubstratePreviewFocus=detail.nodeId==='substrate3'&&!pendingOpeningFocus;
  if(detail.nodeId==='mushrooms')openIndividual();else navigate(['substrate3','primordia'].includes(detail.nodeId)?'setas':'micelio');
   
  if(['extraction','contamination'].includes(detail.nodeId)){const open=frames.get('micelio')?.contentWindow.esporaAbrirCapa;if(open)open(detail.nodeId);else window.esporaCapaPedida=detail.nodeId;}
  applyPendingSubstrateFocus();
 }
 if(type==='action'&&detail.action==='timeline-expand')navigate('timeline');
});
const map=frames.get('map');map.addEventListener('load',()=>connectFrame('map',map));if(map.contentDocument?.readyState==='complete'&&map.contentDocument.URL!=='about:blank')connectFrame('map',map);
window.EsporaWorkspace={navigate,setTime:t=>timeline.setTime(t),modeloVelo(){const v=frames.get('velo-seta')?.contentWindow.esporaVelo;return v?.ready?{frames:v.frames,manifest:v.manifest}:null;},createProject(){chooseProject('new');navigate('new');},getState:()=>({screen,project,time:lastTime,markers:timeline.getState().markers,veloFields:frames.get('velo-map')?.contentWindow.esporaVeloMap?.getState()?.fields,mapNodes:frames.get('map')?.contentDocument?snapshotFromDocument(frames.get('map').contentDocument):[],mapFields:mapFields(),ambientByNode}),store};
 
function openHash(){
 const requested=EsporaDemo.ruta(location.hash.slice(1));
 if(requested.startsWith('velo'))chooseProject('velo');
 else if(requested.startsWith('new'))chooseProject('new');
  
 else if(['micelio','setas','seta'].includes(requested)&&window.history.state?.project==='new')chooseProject('new');
 else if(['map','timeline','micelio','setas','seta','report'].includes(requested))chooseProject('demo');
 navigate(requested==='new-timeline'||requested==='velo-timeline'?'timeline':requested==='velo'?'velo-map':Object.hasOwn(names,requested)||requested==='timeline'?requested:'projects',{history:false});
 window.history.replaceState({screen,project,expanded:!document.body.classList.contains('collapsed')},'',location.href);
 return requested;
}
const requested=openHash();
const opening=$('opening-screen');
if(!requested||requested==='opening'){
 mountOpening(opening,{onEnter(){navigate('projects');header.querySelector('.brand').focus({preventScroll:true});}});
}else{opening.remove();document.body.classList.remove('is-opening');}

EsporaDemo.entorno();
