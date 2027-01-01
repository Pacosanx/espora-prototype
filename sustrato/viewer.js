import * as THREE from 'three';
import {buildInspector,setEye,timeline} from '../inspector.js';
import {installViewerExport} from '../viewer-export.js';
import {CutEditor} from '../cut-editor.js';
import {Ribbons} from '../demo-overlays.js';
import {VolumeCut} from './volume-cut.js';
import {mostrarFallo} from '/espora-prototype/design-system/components/fallo-visor.js';
import {instalarCamaraVisor} from '/espora-prototype/design-system/components/camara-visor.js';
import {viajarCamara} from '/espora-prototype/design-system/components/viaje-camara.js';
import {OpeningPicker} from './opening-picker.js';
import {createSpecimenSelection} from './specimen-selection.js';
import {substrateAt} from './clock.js';
import {createIndividualNodePreviews} from './individual-node-previews.js';
import {dateLabel,timeAtDate,clampTime} from '../calendar.js';
import {record,RECORDS,onScenarioChange} from '../cultivation-scenario.js';
 
 
onScenarioChange(()=>{if(typeof document==='undefined')return;for(const option of document.querySelectorAll('#comparison-mode option[data-record]'))option.value=String(record(option.dataset.record).time);});
import {DEFAULT_FRUITING_OPENING,normalizeFruitingOpening} from '/espora-prototype/mapa-nodos/fruiting-opening.js';
import {renderReading} from '/espora-prototype/design-system/components/reading.js';
import {renderVisibilityButton} from '/espora-prototype/design-system/components/visibility.js';
import {installMorphPanel,MAX_MODELED} from '../morph-panel.js';
 
 
 
const phaseLabel=phase=>!window.esporaMorfologia?phase:!window.esporaEscenario?.stages?.fruiting?'Agregá Fructificación al mapa para ver la etapa':phase.replace('de Inoculación 2','de inoculación').replace('Colonización de Sustrato 3','Colonización del sustrato').replace(' en Sustrato 3','');
const shownSpecimens=()=>window.esporaMorfologia?Math.min(MAX_MODELED,window.esporaMorfologia.count):MAX_MODELED;

const $=id=>document.getElementById(id),fmt=(n,d=1)=>n.toLocaleString('es-AR',{maximumFractionDigits:d,minimumFractionDigits:d});
const eye=(id,label,on=false)=>renderVisibilityButton(id,label,on);
const toggle=(id,label,on=false)=>`<div class="toggle-row"><span>${label}</span>${eye(id,label,on)}</div>`;
const lectura=(label,id,value='—')=>renderReading(label,value,{id});
const datum=(label,id,value='—')=>`<div class="datum"><span>${label}</span><output id="${id}">${value}</output></div>`;
buildInspector();
document.querySelector('.inspector h1').textContent='SUSTRATO 3';document.querySelector('.inspector .subtitle').textContent='Cultivo completo · Pleurotus ostreatus';
document.querySelector('.inspector').setAttribute('aria-label','Inspector del sustrato completo');
const cutSection=document.querySelector('.cutaway-section');
$('layers-panel').innerHTML=`<div class="help-box"><h2 class="box-heading">Ayudas</h2>${toggle('whole-bounds','Límites de objeto')}${toggle('whole-dimensions','Dimensiones de objeto')}${toggle('whole-frame','Tiempos de fotograma')}${toggle('whole-camera','Info de cámara')}</div>
<details class="section parts-section" open><summary>VER</summary><div class="section-body parts-box"><div class="whole-render-modes" aria-label="Representación del cultivo"><button data-whole-mode="splats" aria-pressed="true">Gaussian splat</button><button data-whole-mode="geometry" aria-pressed="false">Geometría</button><button data-whole-mode="wireframe" aria-pressed="false">Malla metálica</button></div>${['bag','straw','spawn','mycelium','fungus'].map((id,i)=>toggle('whole-'+id,['Bolsa','Paja','Spawn','Micelio','Setas'][i],true)).join('')}${toggle('whole-detail','Detalle completo de paja')}</div></details>
<details class="section" open><summary>SETAS</summary><div class="section-body"><p class="volume-hint">Seleccioná una seta en la vista o en el listado para consultar su detalle.</p><select id="specimen" class="specimen-selector" aria-label="Seta seleccionada"><option value="">Sin selección</option>${Array.from({length:7},(_,i)=>`<option value="${i}">Seta ${i+1}</option>`).join('')}</select><div id="selection-status" class="substrate-status">Sin selección</div><button id="analyze-specimen" class="specimen-action" disabled>Analizar seta individual</button></div></details>
<details class="section"><summary>ANÁLISIS DEL SUSTRATO${eye('whole-measures','análisis del sustrato')}</summary><div class="section-body substrate-readings">${datum('Ancho de la bolsa','measure-bag-width')}${datum('Altura con cierre','measure-bag-height')}${datum('Volumen de relleno','measure-volume')}${datum('Paja seca equivalente','measure-dry')}${datum('Paja hidratada y escurrida','measure-wet')}<p class="volume-hint">Carga inicial estimada. El peso depende de la compactación y del agua retenida; excluye spawn y plástico.</p></div></details>
<details class="section"><summary>COMPARACIÓN DE CRECIMIENTO</summary><div class="section-body"><div class="datum"><span>Actual</span><output id="comparison-current-time"></output></div><div class="field-row"><label for="comparison-mode">Punto comparado</label><select id="comparison-mode"><option value="specific">Momento específico</option>${RECORDS.filter(r=>['bulk-inoculation','bulk-ready','primordia','adult'].includes(r.id)).map(r=>`<option value="${r.time}" data-record="${r.id}">${r.label.split(' · ')[0]}</option>`).join('')}</select></div><div class="date-row"><input id="comparison-day" type="number" min="1" max="60" value="38" aria-label="Día del punto comparado"><input id="comparison-time" type="time" value="12:00" aria-label="Hora del punto comparado"></div>${datum('Colonización · actual','comparison-current-bulk')}${datum('Colonización · comparada','comparison-old-bulk')}${datum('Diferencia','comparison-difference')}<svg id="whole-chart" class="whole-chart" viewBox="0 0 300 96" role="img" aria-label="Colonización e instantes comparados"></svg><p class="volume-hint">Lectura del escenario temporal. No modifica el cultivo.</p></div></details>
<details class="section"><summary>BOLSA</summary><div class="section-body">${toggle('whole-condensation','Condensación')}<p class="volume-hint">Velo y gotas sobre el plástico. La pausa y el retroceso conservan su estado.</p></div></details>`;
$('layers-panel').append(cutSection);
$('layers-panel').insertAdjacentHTML('beforeend','<button class="whole-focus" id="whole-focus">Encuadrar el cultivo</button>');
$('modules-panel').innerHTML=`<p class="module-category">LECTURA</p><details class="section module-section" open><summary>SUSTRATO DE FRUCTIFICACIÓN</summary><div class="module-body substrate-readings">${lectura('Material','material-name','Paja de trigo, pasteurizada')}${lectura('Tamaño de la bolsa','module-bag')}${lectura('Volumen de relleno','module-volume')}${lectura('Paja seca equivalente','module-dry')}${lectura('Colonización','module-bulk')}${lectura('Estado','module-phase')}</div></details><details class="section module-section" open><summary>CEPA Y TRAZABILIDAD</summary><div class="module-body">${lectura('Especie','species','Pleurotus ostreatus')}${lectura('Cultivo','project-code','PO-W-2024')}${lectura('Origen','input-origin','Spawn → Inoculación 2 → Sustrato 3')}<p class="module-note">Inoculación 2 · Día 30, 09:00 h. Consultá parámetros del cultivo desde el mapa de nodos.</p></div></details><details class="section module-section" open><summary>CRECIMIENTO</summary><div class="module-body">${lectura('Momento actual','module-current-time')}${lectura('Setas identificadas','module-specimens')}<p class="module-note">Cronología ilustrativa del cultivo PO-W-2024.</p></div></details><details class="section module-section"><summary>MARCADORES VINCULADOS</summary><div id="module-markers" class="module-marker-list substrate-marker-list">Sin marcadores</div></details>`;
const bridge=document.createElement('div');bridge.hidden=true;bridge.innerHTML=`${['splats','geometry','focus','half'].map(id=>`<button id="${id}"></button>`).join('')}${['bag','straw','spawn','mycelium','fungus','condensation','cut','detail','edges'].map(id=>`<input type="checkbox" id="${id}" ${['bag','straw','spawn','mycelium','fungus'].includes(id)?'checked':''}>`).join('')}<input id="timeline" type="range" min="1" max="240" value="100">${['offset','yaw','pitch'].map(id=>`<input id="${id}" value="0"><output id="${id}-value"></output>`).join('')}${['frame-value','stage-name','mode-name','edges-row','cut-settings','bag-size','straw-mass'].map(id=>`<span id="${id}"></span>`).join('')}`;document.body.append(bridge);
const diagnostics=document.createElement('div');diagnostics.className='whole-diagnostics';document.body.append(diagnostics);
let fruitingOpening={...DEFAULT_FRUITING_OPENING};
$('modules-panel').querySelector('.module-category').insertAdjacentHTML('beforebegin',`<p class="module-category">EDITABLES</p><details class="section module-section" open><summary>ABERTURA DE FRUCTIFICACIÓN</summary><div class="module-body substrate-readings">${toggle('opening-enabled','Abertura activa',true)}${lectura('Altura del relleno','opening-height')}${lectura('Posición alrededor','opening-angle')}<div class="field-row opening-size-row"><label for="opening-size-input">Diámetro · mm</label><div class="stepper"><button id="opening-size-less" aria-label="Reducir diámetro de abertura">−</button><input id="opening-size-input" aria-label="Diámetro de abertura en milímetros" type="number" min="10" max="100" step="1" value="30"><button id="opening-size-more" aria-label="Aumentar diámetro de abertura">+</button></div></div><button id="edit-fruiting-opening" class="whole-focus" aria-pressed="false" disabled>Marcar abertura sobre la bolsa</button><p class="module-note">Elegí su centro directamente sobre la bolsa. La guía blanca delimita la salida del racimo.</p><button id="focus-fruiting-opening" class="whole-focus">Localizar abertura</button><button id="reset-fruiting-opening" class="whole-focus">Restablecer posición original</button><button id="opening-node-map" class="whole-focus">Ver Sustrato 3 en el mapa</button></div></details>`);
installMorphPanel({bag:true});
 
function applyNodeData(){
 const m=window.esporaMorfologia;if(!m)return;
 const name=m.nodeName||'Sustrato';
 document.querySelector('.inspector h1').textContent=name.toUpperCase();
 document.querySelector('.inspector .subtitle').textContent=`Cultivo completo · ${m.species||'sin especie definida'}`;
 const nav=document.querySelector('.viewer-navigation span');if(nav)nav.textContent=name;
 $('material-name').textContent=m.substrate.type;$('species').textContent=m.species||'—';$('project-code').textContent=m.strainName||'Proyecto nuevo';
 $('input-origin').textContent=m.origin||'Nodos del proyecto';
 for(const note of document.querySelectorAll('#modules-panel .module-note')){
  if(/Inoculación 2 · Día 30/.test(note.textContent))note.textContent='Condiciones, tipo y cantidad del sustrato: se editan en el mapa de nodos.';
  else if(/Cronología ilustrativa del cultivo PO-W-2024/.test(note.textContent))note.textContent='La cronología sale de los nodos del proyecto (reglas simuladas).';
 }
 const mapButton=$('opening-node-map');if(mapButton)mapButton.textContent='Ver '+name+' en el mapa';
 const growth=document.querySelector('[data-channel="growth"] span');if(growth)growth.textContent='Colonización · '+name;
 $('module-specimens').textContent=String(shownSpecimens())+(m.count>MAX_MODELED?` de ${m.count}`:'');
 for(const option of $('specimen').options)if(option.value!=='')option.disabled=Number(option.value)>=shownSpecimens();
 if(window.sustrato?.setMorphology)window.sustrato.setMorphology({...m.ratios,visible:shownSpecimens()});
 if(selected!==null&&selected>=shownSpecimens())selectSpecimen(null);
}
window.addEventListener('espora-morfologia',()=>{applyNodeData();if(api)updateOpening();});
$('whole-condensation').closest('.section-body').insertAdjacentHTML('beforeend',toggle('whole-opening','Zona de salida',true)+'<p class="volume-hint">La guía marca la abertura de fructificación. Podés reubicarla desde Módulos.</p>');
let time=clampTime(new URLSearchParams(location.search).get('time')??timeAtDate(56,'12:00')),api,cut,editor,playing=false,previousStamp=0,selected=null;
let bounds,measureLines,selectionMesh,specimenSelection,openingGuide,openingPicker,openingPreview,openingGuideKey;const guideRaycaster=new THREE.Raycaster(),aids={bounds:false,dimensions:false,frame:false,camera:false};
function updateOpening(){
 setEye('opening-enabled',fruitingOpening.enabled);$('opening-height').textContent=fmt(fruitingOpening.height*100)+' %';$('opening-angle').textContent=fmt(fruitingOpening.angle,0)+'°';$('opening-size-input').value=fruitingOpening.sizeMm;
 document.body.dataset.fruitingOpening=JSON.stringify(fruitingOpening);$('focus-fruiting-opening').disabled=!fruitingOpening.enabled;
 $('module-specimens').textContent=fruitingOpening.enabled&&substrateAt(time).age>0?String(shownSpecimens()):'0';
 const growthState=substrateAt(time),phase=!fruitingOpening.enabled&&growthState.colonization>=.999?'Sustrato colonizado · bolsa cerrada':growthState.phase;$('crop-phase').textContent=phaseLabel(phase);$('module-phase').textContent=phaseLabel(phase);
 if(openingGuide)openingGuide.visible=!!(api.state.layers.bag&&(openingPreview||fruitingOpening.enabled&&$('whole-opening').getAttribute('aria-pressed')==='true'));
}
function setOpening(value){
 const next=normalizeFruitingOpening(value,fruitingOpening),changed=JSON.stringify(next)!==JSON.stringify(fruitingOpening);fruitingOpening=next;
 if(changed&&api)api.setFruitingOpening(fruitingOpening);
 updateOpening();if(api)updateSelection();
}
function commitOpening(value){openingPicker?.cancel();pause();setOpening(value);if(window.parent!==window)window.parent.postMessage({source:'espora-substrate',type:'fruiting-opening-change',opening:{...fruitingOpening}},location.origin);}
function updateOpeningGuide(){
 const surface=openingPreview||api?.context.openingSurface;if(!surface||!openingGuide)return;
 const key=[...surface.center.toArray(),...surface.normal.toArray(),surface.radius].join(',');
 if(key!==openingGuideKey){
  const u=new THREE.Vector3(-surface.normal.y,surface.normal.x,0).normalize(),v=new THREE.Vector3(0,0,1),points=[];
  api.context.bagMesh.updateMatrixWorld(true);
  for(let i=0;i<64;i++){
   const target=surface.center.clone().addScaledVector(u,surface.radius*Math.cos(i/64*Math.PI*2)).addScaledVector(v,surface.radius*Math.sin(i/64*Math.PI*2));
   guideRaycaster.set(target.clone().addScaledVector(surface.normal,3),surface.normal.clone().negate());
   const hit=guideRaycaster.intersectObject(api.context.bagMesh,false)[0];points.push((hit?.point||target).clone().addScaledVector(surface.normal,.012));
  }
  openingGuide.geometry.setFromPoints(points);openingGuideKey=key;
 }
 updateOpening();
}
function focusOpening(){
 const surface=api?.context.openingSurface;if(!surface||!fruitingOpening.enabled)return;openingPicker?.cancel();pause();const {camera,orbit}=api.context;viajarCamara(camera,orbit,()=>{orbit.target.copy(surface.center);camera.position.copy(surface.center).addScaledVector(surface.normal,16).add(new THREE.Vector3(0,0,3));orbit.update();});
}
$('edit-fruiting-opening').onclick=()=>{
 if(!openingPicker)return;if(openingPicker.active){openingPicker.cancel();return;}
 editor.edit(false);if(!api.state.layers.bag){api.setState({layers:{bag:true}});setEye('whole-bag',true);$('whole-condensation').disabled=false;}openingPicker.start();
};
$('opening-enabled').onclick=()=>commitOpening({...fruitingOpening,enabled:!fruitingOpening.enabled});
$('opening-size-input').onchange=e=>commitOpening({...fruitingOpening,sizeMm:e.target.value});
$('opening-size-input').oninput=e=>{if(e.target.value!==''&&e.target.checkValidity())commitOpening({...fruitingOpening,sizeMm:e.target.value});};
$('opening-size-less').onclick=()=>commitOpening({...fruitingOpening,sizeMm:fruitingOpening.sizeMm-1});
$('opening-size-more').onclick=()=>commitOpening({...fruitingOpening,sizeMm:fruitingOpening.sizeMm+1});
$('reset-fruiting-opening').onclick=()=>{openingPicker?.cancel();commitOpening({...fruitingOpening,height:DEFAULT_FRUITING_OPENING.height,angle:DEFAULT_FRUITING_OPENING.angle});};
$('opening-node-map').onclick=()=>{openingPicker?.cancel();pause();if(window.parent!==window)window.parent.postMessage({source:'espora-substrate',type:'edit-opening'},location.origin);else location.href='/espora-prototype/espora/?node=substrate3#map';};
$('focus-fruiting-opening').onclick=focusOpening;
$('whole-opening').onclick=()=>{setEye('whole-opening',$('whole-opening').getAttribute('aria-pressed')!=='true');updateOpening();};
document.addEventListener('sustrato:update',updateOpeningGuide);
const viewerExport=installViewerExport({name:'sustrato',capture:()=>editor.gizmo.capture(()=>api.capture())});
function pause(){playing=false;previousStamp=0;$('play').classList.remove('is-playing');$('play').setAttribute('aria-label','Reproducir crecimiento');window.EsporaShared?.pause();}
function marker(label='Marcador · Sustrato',state){pause();const snapshot=state?{...state,scope:'substrate'}:undefined;if(window.EsporaShared)window.EsporaShared.addMarker(label,'#fafafa',snapshot);else{const button=document.createElement('button');button.className='timeline-marker';button.dataset.time=time;button.title=label+' · '+dateLabel(time);button.setAttribute('aria-label',button.title);const at=time;button.onclick=()=>{setTime(at);if(snapshot)editor.restore(snapshot);};$('timeline-markers').append(button);timeline.update(time);}}
function requestTime(value){pause();setTime(value);if(window.parent!==window)window.parent.postMessage({source:'espora-substrate',type:'set-time',time},location.origin);}
function setTime(value){time=clampTime(value);playing=false;applyTime();}
function applyTime(){
 const state=substrateAt(time);timeline.update(time);$('crop-phase').textContent=phaseLabel(state.phase);$('module-phase').textContent=phaseLabel(state.phase);$('module-current-time').textContent=dateLabel(time);$('module-bulk').textContent=fmt(state.colonization*100)+' %';$('module-specimens').textContent=state.age>0?String(shownSpecimens()):'0';
 document.body.dataset.projectTime=String(time);document.body.dataset.fungusAge=String(state.age);updateOpening();
 if(api){api.setState({time:state.visualTime,layers:{spawn:state.inoculated&&$('whole-spawn').getAttribute('aria-pressed')==='true'}});updateSelection();updateComparison();}
}
function updateComparison(){
 const value=$('comparison-mode').value,option=$('comparison-mode').selectedOptions[0],compared=value==='specific'?timeAtDate($('comparison-day').value,$('comparison-time').value):clampTime(option?.dataset.time??Number(value));const now=substrateAt(time),old=substrateAt(compared);
 $('comparison-current-time').textContent=dateLabel(time);$('comparison-current-bulk').textContent=fmt(now.colonization*100)+' %';$('comparison-old-bulk').textContent=fmt(old.colonization*100)+' %';$('comparison-difference').textContent=fmt((now.colonization-old.colonization)*100)+' pp';
 const path=Array.from({length:61},(_,i)=>`${i?'L':'M'}${i*5},${88-substrateAt(i/60).colonization*80}`).join(' ');$('whole-chart').innerHTML=`<path d="${path}" fill="none" stroke="#d2dcdc" stroke-width="1.5"/><path d="M${time*300} 4V92" stroke="#d4fe00"/><path d="M${compared*300} 4V92" stroke="#009dfe" stroke-dasharray="3 3"/>`;
}
function selectSpecimen(owner){const value=owner===''||owner===null?null:Number(owner);selected=Number.isInteger(value)&&value>=0&&value<7?value:null;if(specimenSelection)selected=specimenSelection.select(selected);$('specimen').value=selected===null?'':String(selected);updateSelection();}
function updateSelection(){
 const age=substrateAt(time).age,enabled=selected!==null&&age>0&&api?.state.layers.fungus&&fruitingOpening.enabled;
 $('analyze-specimen').disabled=!enabled;$('selection-status').textContent=selected===null?'Sin selección':!fruitingOpening.enabled?'Bolsa cerrada · sin salida para las setas.':age<=0?'La seta todavía no está visible en este instante.':'Seta '+(selected+1)+' · '+dateLabel(time);
 if(selectionMesh)selectionMesh.visible=!!enabled;
 document.body.dataset.selectedSpecimen=selected===null?'':String(selected);
}
function analyze(){if($('analyze-specimen').disabled)return;pause();if(window.parent!==window)window.parent.postMessage({source:'espora-substrate',type:'analyze-specimen',specimen:selected,time},location.origin);else location.href='/espora-prototype/mushroom.html?specimen='+selected+'&time='+time;}
$('specimen').onchange=e=>selectSpecimen(e.target.value);$('analyze-specimen').onclick=analyze;
for(const id of ['comparison-mode','comparison-day','comparison-time'])$(id).oninput=$(id).onchange=updateComparison;
for(const name of ['bag','straw','spawn','mycelium','fungus'])$('whole-'+name).onclick=()=>{if(!api)return;pause();const enabled=$('whole-'+name).getAttribute('aria-pressed')!=='true';if(name==='bag'&&!enabled)openingPicker?.cancel();setEye('whole-'+name,enabled);api.setState({layers:{[name]:enabled&&(name!=='spawn'||substrateAt(time).inoculated)}});$('whole-condensation').disabled=!api.state.layers.bag;updateSelection();};
for(const name of ['bounds','dimensions','frame','camera'])$('whole-'+name).onclick=()=>{aids[name]=!aids[name];setEye('whole-'+name,aids[name]);if(name==='dimensions')setEye('whole-measures',aids[name]);};
$('whole-measures').onclick=()=>{aids.dimensions=!aids.dimensions;setEye('whole-measures',aids.dimensions);setEye('whole-dimensions',aids.dimensions);};
$('whole-detail').onclick=()=>{if(api){const on=!api.state.detail;api.setState({detail:on});setEye('whole-detail',on);}};
 
function detalleDisponible(on){const b=$('whole-detail'),row=b.closest('.toggle-row');b.disabled=!on;row.classList.toggle('absent',!on);row.querySelector('small')?.remove();if(!on)row.firstElementChild.insertAdjacentHTML('beforeend',' <small>· solo en Geometría</small>');}
$('whole-condensation').onclick=()=>{if(api){const on=!api.state.condensation;api.setState({condensation:on});setEye('whole-condensation',on);}};
for(const b of document.querySelectorAll('[data-whole-mode]'))b.onclick=()=>{if(!api)return;const mode=b.dataset.wholeMode;api.setState({mode:mode==='splats'?'splats':'geometry',edges:mode==='wireframe'});document.querySelectorAll('[data-whole-mode]').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));detalleDisponible(mode!=='splats');};
$('whole-focus').onclick=()=>{openingPicker?.cancel();if(api)viajarCamara(api.context.camera,api.context.orbit,()=>api.focus());};
let individualPreviews=null;
window.substrateViewer={setTime,pause,setOpening,focusOpening,focusNodePreview(){openingPicker?.cancel();api?.focusNodePreview();},captureNodePreviews(){if(!api||!individualPreviews)return null;const state=substrateAt(time),visible=fruitingOpening.enabled&&state.crop.pins;return {...api.captureNodePreviews({fruitVisible:visible&&state.age>0,inoculated:state.inoculated,openingGuide:fruitingOpening.enabled?openingGuide:null}),...individualPreviews({growth:state.age,visible}),time,opening:{...fruitingOpening},phase:state.phase};},get opening(){return {...fruitingOpening};},get time(){return time;},get ready(){return !!api;},get selected(){return selected;},select:selectSpecimen,restoreCut:state=>editor?.restore(state),get cut(){return editor?.snapshot();}};
document.addEventListener('sustrato:ready',async()=>{
 api=window.sustrato;const {scene,camera,orbit,renderer,fungusGeometry,bagMesh}=api.context;
 createIndividualNodePreviews(renderer).then(capture=>{individualPreviews=capture;}).catch(error=>console.error('No se pudieron preparar las capturas individuales',error));
 openingGuide=new THREE.LineLoop(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xfafafa,transparent:true,opacity:.8,depthWrite:false}));openingGuide.frustumCulled=false;openingGuide.renderOrder=11;openingGuide.visible=false;scene.add(openingGuide);api.setFruitingOpening(fruitingOpening);
 cut=new VolumeCut(api);const setEnabled=value=>{cut.setEnabled(value);setEye('view-cutaway',value);for(const mesh of [selectionMesh,openingGuide])if(mesh){mesh.material.clippingPlanes=value?[cut.plane]:[];mesh.material.needsUpdate=true;}if(!value)editor.edit(false);};
 editor=new CutEditor({scene,camera,orbit,canvas:renderer.domElement,stage:$('stage'),cutaway:cut,pause,setEnabled,changed:()=>{},beforeEdit:()=>openingPicker?.cancel(),marker,markerLabel:'Corte · Sustrato'});$('view-cutaway').onclick=e=>{e.preventDefault();e.stopPropagation();pause();setEnabled(!cut.enabled);};
 openingPicker=new OpeningPicker({camera,orbit,canvas:renderer.domElement,bagMesh,stage:$('stage'),pause,
  acceptPoint:hit=>!cut.contains(hit.point)?'Elegí una pared visible de la bolsa · Esc para cancelar':api.configFromSurfacePoint(hit.point.toArray())?true:'Elegí una pared lateral del relleno · Esc para cancelar',
  onPick:point=>{const value=api.configFromSurfacePoint(point.toArray());if(value)commitOpening({...value,enabled:true});},
  onHover:hit=>{openingPreview=hit?{center:hit.point.clone(),normal:new THREE.Vector3(hit.point.x,hit.point.y,0).normalize(),radius:fruitingOpening.sizeMm/(2*38.05597882074443)}:null;updateOpeningGuide();},
  onChange:active=>{$('edit-fruiting-opening').textContent=active?'Cancelar marcado':'Marcar abertura sobre la bolsa';$('edit-fruiting-opening').setAttribute('aria-pressed',String(active));document.body.dataset.openingPicking=String(active);}
 });$('edit-fruiting-opening').disabled=false;
 specimenSelection=createSpecimenSelection(fungusGeometry,api.context.fungusOwners);
 selectionMesh=new THREE.Mesh(specimenSelection.geometry,new THREE.MeshBasicMaterial({color:0xd4fe00,wireframe:true,transparent:true,opacity:.22,depthWrite:false}));selectionMesh.frustumCulled=false;selectionMesh.renderOrder=11;scene.add(selectionMesh);selectionMesh.visible=false;selectSpecimen(selected);
 bounds=new THREE.Box3Helper(cut.bounds,0xd2dcdc);scene.add(bounds);bounds.visible=false;
 measureLines=new Ribbons(0xd4fe00);measureLines.visible=false;scene.add(measureLines);const size=cut.bounds.getSize(new THREE.Vector3());measureLines.setSegments([cut.bounds.min.x,cut.bounds.max.y,cut.bounds.min.z,cut.bounds.max.x,cut.bounds.max.y,cut.bounds.min.z,cut.bounds.max.x,cut.bounds.max.y,cut.bounds.min.z,cut.bounds.max.x,cut.bounds.max.y,cut.bounds.max.z]);
 const mm=38.05597882074443,mass=api.massEstimate;$('measure-bag-width').textContent=fmt(size.x*mm)+' mm';$('measure-bag-height').textContent=fmt(size.z*mm)+' mm';$('module-bag').textContent=fmt(size.x*mm/10,0)+' × '+fmt(size.z*mm/10,0)+' cm';$('module-volume').textContent=fmt(mass.volume_liters)+' L';$('module-dry').textContent='290–500 g';$('measure-volume').textContent=fmt(mass.volume_liters)+' L';$('measure-dry').textContent='290–500 g';$('measure-wet').textContent='950–1430 g';
 $('play').disabled=$('growth').disabled=false;$('play').onclick=()=>{if(window.EsporaShared){window.EsporaShared.togglePlay?.();return;}playing=!playing;if(playing&&time>=1)time=0;$('play').classList.toggle('is-playing',playing);$('play').setAttribute('aria-label',playing?'Pausar crecimiento':'Reproducir crecimiento');};$('growth').oninput=e=>requestTime(e.target.value);
 timeline.connect({pause,setTime:requestTime,addMarker:()=>marker()},[['growth',Array.from({length:61},(_,i)=>({time:i/60,value:substrateAt(i/60).colonization*100})),'#d2dcdc'],['diameter',[{time:0,value:200},{time:1,value:200}],'#74848b'],['height',Array.from({length:61},(_,i)=>({time:i/60,value:substrateAt(i/60).age*100})),'#9badb4']]);
 for(const [channel,label] of [['growth','Colonización · Sustrato 3'],['diameter','Ancho de bolsa · mm'],['height','Desarrollo de setas · %']])document.querySelector(`[data-channel="${channel}"] span`).textContent=label;
 instalarCamaraVisor({camera,orbit:api.context.orbit,canvas:renderer.domElement,encuadrar:()=>api.focus(),nombre:'Sustrato completo en 3D'});
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down;
 renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===0)down=[e.clientX,e.clientY];});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||editor.gizmo.editing||!api.state.layers.fungus||!fruitingOpening.enabled||substrateAt(time).age<=0){down=null;return;}down=null;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObject(api.context.fungusMesh).find(hit=>cut.contains(hit.point));if(hit){selectSpecimen(api.context.fungusOwners[hit.face.a]);$('tab-layers').click();$('specimen').closest('details').open=true;$('analyze-specimen').scrollIntoView({block:'nearest',behavior:'smooth'});}});
 api.onFrame(stamp=>{if(playing){if(previousStamp){time=clampTime(time+Math.min(.1,(stamp-previousStamp)/1000)/60);const wasPlaying=playing;applyTime();playing=wasPlaying;if(time>=1)pause();}previousStamp=stamp;}else previousStamp=0;editor.frame(1,$('stage').clientWidth,$('stage').clientHeight);bounds.visible=aids.bounds;measureLines.visible=aids.dimensions;measureLines.frame(0,$('stage').clientWidth,$('stage').clientHeight);measureLines.style(.6,1,'solid');diagnostics.textContent=[aids.dimensions?'200 × 175 × 312 mm':null,aids.frame?'Fotograma '+Math.round(1+api.state.time*239):null,aids.camera?'Cámara '+camera.position.toArray().map(v=>fmt(v,2)).join(' · '):null].filter(Boolean).join('   ');});
 viewerExport.enable();detalleDisponible(false);applyTime();
 applyNodeData();updateOpening();
 document.body.dataset.ready='true';
});
applyTime();
 
try{await import('/espora-prototype/sustrato-engine/app.js');}catch(error){mostrarFallo($('loading'),error,'el sustrato');throw error;}
