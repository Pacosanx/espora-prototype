const decimal=(value,digits=1)=>Number(value).toLocaleString('es-AR',{minimumFractionDigits:digits,maximumFractionDigits:digits});
import {namedMarker,bindNamedMarker,escapeMarkerText} from '/espora-prototype/design-system/components/named-marker.js';
import {buildTimeline} from './timeline.js';
import {visibilityPanel,temperaturePanel,measurePanel,extractionPanel,spatialButton,connectAnalysisUI} from './analysis-ui.js';
import {dateLabel,calendarAt,timeAtDate,LAST_DAY} from './calendar.js';
import {COLOR_FAMILIES} from './palette.js';
import {growthLayerPanel} from './growth-layers.js';
import {markerRowContent} from '/espora-prototype/design-system/components/marker-row.js';
import {contaminationPanel,contaminationModule} from './contamination-view.js';
import {inspectorVisible} from './inspector-visible.js';
import {dayAtTime,profileValue} from '../cultivation-scenario.js';
import {phaseAt} from './lifecycle.js';
import {setThermalAmbient,thermalBase,thermalCelsius,formatCelsius} from './thermal-base.js';
import {linked,applyLinkedFields} from '../linked-fields.js';
import {GROWTH_SOURCE} from '/espora-prototype/mapa-nodos/thermal-model.js';
import {micelioRate,propagationNotes} from '/espora-prototype/mapa-nodos/micelio-rate.js';
import {installConnectionScrolling} from '../espora/connection-scroll.js';
import {installInspectorScrolling} from '../inspector-scroll.js';
import {bindNumberControl} from '/espora-prototype/design-system/components/number-control.js';
import {renderVisibilityButton,setVisibility} from '/espora-prototype/design-system/components/visibility.js';
import {renderReading,renderModuleSection} from '/espora-prototype/design-system/components/reading.js';
const $=id=>document.getElementById(id);
const icon=name=>`<img src="./assets/figma/${name}.svg" alt="">`;
const eye=(id,label,on=false,disabled=false)=>renderVisibilityButton(id,label,on,disabled);
const section=(title,body,open=true)=>renderModuleSection(title,body,{open,placeholder:false});
const datum=(label,value)=>renderReading(label,value,{html:/^<span (?:id="(?:environment-temperature|surface-temperature|surface-difference|module-radius|module-time|module-phase|module-rate|module-colonized)"|data-link="[\w-]+"(?: data-link-always)?)>[\s\S]*<\/span>$/.test(value)});
const reference=(label,value)=>renderReading(label,value,{title:'Valor de referencia del diseño',html:/^<span (?:id="(?:environment-humidity|environment-co2|environment-light)"|data-link="[\w-]+"(?: data-link-always)?)>[\s\S]*<\/span>$/.test(value)});
 
const origin=(name,label=name)=>`<div class="module-datum" data-origin-row><span>Nodo de origen</span><button class="module-origin" data-origin="${name}"><span>${label}</span><svg class="module-origin-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 13.5 17 7M10 7h7v7"/></svg></button></div>`;
function modules(){return `<p class="module-category">SE EDITAN EN EL MAPA</p>
${section('PROPIEDADES DEL RECIPIENTE',datum('Formato',linked('petri-shape','Placa circular'))+datum('Dimensiones de referencia',linked('petri-size','90 × 15 mm'))+datum('Material',linked('petri-material','—',true)),false)}
${section('SUSTRATO 1',[['Tipo','substrate1-0'],['Composición','substrate1-1'],['Composición 2','substrate1-2'],['pH','substrate1-ph']].map(([label,key])=>datum(label,linked(key,'—',true))).join('')+origin('Sustrato 1'),false)}
${section('ESTERILIZACIÓN',[['Temperatura','sterilization-temperature'],['Tiempo','sterilization-time'],['Presión','sterilization-pressure'],['Tamaño','sterilization-size']].map(([label,key])=>datum(label,linked(key,'—',true))).join('')+origin('Esterilización 1'),false)}
${section('MEDIO DE CULTIVO',datum('Base',linked('nutrients-0','PDA modificado'))+[['pH',linked('nutrients-ph','5,8')],['Agar-agar',linked('nutrients-composition-0','20 g/L')],['Dextrosa',linked('nutrients-composition-1','20 g/L')],['Extracto de malta',linked('nutrients-composition-2','15 g/L')],['Peptona',linked('nutrients-composition-3','2 g/L')]].map(x=>reference(...x)).join('')+origin('Nutrientes 1'))}
${section('AMBIENTE',datum('Escenario de incubación','<span id="environment-temperature">—</span>')+[['Humedad relativa','<span id="environment-humidity">—</span>'],['CO₂','<span id="environment-co2">—</span>'],['Iluminación','<span id="environment-light">—</span>']].map(x=>reference(...x)).join(''))}
<p class="module-category">LECTURA</p>
${section('CEPA E INÓCULO',[['Cepa',linked('strain-name','PO-W-2024')],['Especie',linked('strain-species','Pleurotus ostreatus')],['Origen',linked('strain-origin','Silvestre')],['Inóculo',linked('strain-type','Tejido de carpóforo')],['Viabilidad de referencia',linked('strain-viability','74 %')]].map(x=>datum(...x)).join('')+origin('Cepa'))}
${section('EXTRACCIÓN',[['Material','extraction-0'],['Tamaño','extraction-1'],['Técnica','extraction-2'],['Punto de extracción','extraction-3']].map(([label,key])=>datum(label,linked(key,'—',true))).join('')+origin('Extracción','Extracción 1'),false)}
${section('TEMPERATURA DE SUPERFICIE',datum('Promedio del agar','<span id="surface-temperature">Sin medición</span>')+datum('Diferencial ambiente','<span id="surface-difference">Sin ambiente conectado</span>')+'<button id="open-temperature" class="module-link">Abrir como capa</button>')}
${section('CRECIMIENTO',datum('Velocidad relativa','<span id="module-rate">—</span>')+datum('Placa completa','<span id="module-colonized">—</span>')+datum('Radio medio del frente','<span id="module-radius">—</span>')+datum('Instante','<span id="module-time">—</span>')+datum('Etapa','<span id="module-phase">—</span>')+'<p id="module-propagation" class="module-note" hidden></p><p class="module-note" data-demo-only>Referencia de expansión en PDA a 24 °C con micelio activo: 8 días desde que el micelio arranca. El tejido de carpóforo tarda en arrancar (micelio visible desde los 6 días en PDA; Singh et al., 2025), así que el día en que se completa la placa sale de esas condiciones. Las fibras crecen y se densifican detrás del frente. Son aproximaciones; requieren mediciones propias. <a href="https://doi.org/10.5941/MYCO.2015.43.1.14" target="_blank" rel="noopener">Referencia experimental</a>. Extracción: día 15; primordios en placa: escenario ilustrativo desde el día 22.</p>')}
${contaminationModule()}
${section('RECIPIENTE',datum('Formato',linked('petri-shape','Placa circular'))+datum('Medio visible',linked('nutrients-0','Agar transparente')))}
${section('MARCADORES VINCULADOS','<div id="module-markers" class="module-marker-list">Sin marcadores.</div>')}`;}
function layers(){return `${visibilityPanel()}${growthLayerPanel('area')}${growthLayerPanel('direction')}
<details id="section-fronts" class="section layer-section"><summary>FRENTE DE CRECIMIENTO${eye('layer-fronts','frentes de crecimiento',false)}</summary><div class="section-body front-body">
<details class="subsection points-section" open><summary>PUNTOS <span class="point-count">· &nbsp; 2</span></summary>
${[0,1].map(i=>`<div class="front-row"><button id="front-select-${i}" aria-pressed="${i===0}" title="Editar apariencia del frente ${i?'comparado':'actual'}"><span>${i+1}.</span><span id="front-time-${i}">—</span><small>${i?'Comparado':'Actual'}</small></button><label class="front-visibility" title="Mostrar frente ${i?'comparado':'actual'}"><input id="front-visible-${i}" type="checkbox" checked aria-label="Mostrar frente ${i?'comparado':'actual'}"><span>${icon('eye')}${icon('eyeOff')}</span></label></div>`).join('')}
<p class="point-hint">Seleccioná un punto para editar su apariencia.</p></details>
<details class="subsection appearance-section" open><summary>APARIENCIA <span id="appearance-title" class="sr-only">Frente actual</span></summary><div class="slider-label">Color</div><div class="color-selector" role="group" aria-label="Color del frente seleccionado">${Object.entries(COLOR_FAMILIES).map(([key,{label}])=>`<button class="color-choice" data-color="${key}" aria-label="${label} para el frente seleccionado" aria-pressed="${key==='green'}">${['Active','Inactive','Hover'].map(s=>`<img class="color-${s.toLowerCase()}" src="./assets/figma/${key}${s}.svg" alt="">`).join('')}</button>`).join('')}</div><input id="front-color" type="hidden" value="#d4fe00">
<label class="slider-label" for="front-opacity">Opacidad</label><div class="slider-row"><div class="stepper"><button id="opacity-less" aria-label="Reducir opacidad">−</button><output id="front-opacity-value">90%</output><button id="opacity-more" aria-label="Aumentar opacidad">+</button></div><input id="front-opacity" aria-label="Opacidad del frente seleccionado" type="range" min="0" max="100" value="90"></div>
<label class="slider-label" for="front-style">Estilo de trazo</label><div class="style-row"><div class="stepper"><button id="width-less" aria-label="Reducir grosor">−</button><div class="width-value"><input id="front-width" type="number" min="0.5" max="6" step="0.5" value="1.5" aria-label="Grosor del frente">px</div><button id="width-more" aria-label="Aumentar grosor">+</button></div><select id="front-style" aria-label="Estilo del frente"><option value="solid">Sólido</option><option value="dashed" selected>Punteado</option><option value="pulse">Animado (pulso)</option></select></div></details>
<details class="subsection growth-section" open><summary>AVANCE DEL CRECIMIENTO</summary><div class="growth-content"><div class="growth-current time-heading"><span class="current-dot" aria-hidden="true"></span><span>PUNTO ACTUAL</span><output id="current-time">—</output></div><div class="growth-comparison"><label class="slider-label" for="comparison-mode">Punto comparado</label><select id="comparison-mode" class="full-select" aria-label="Punto comparado"><option value="previous">Registro anterior</option><option value="specific">Momento específico</option><option value="start">Inicio del cultivo</option></select><div class="date-row"><label class="comparison-day-field"><span>Día</span><input id="comparison-day" type="number" min="1" max="${LAST_DAY}" value="17" aria-label="Día del punto comparado"></label><input id="comparison-time" type="time" value="19:12" aria-label="Hora del punto comparado"></div></div><div class="growth-chart-block"><div class="delta-row">Radio medio · % del agar <output id="comparison-delta">—</output></div><svg id="growth-chart" viewBox="0 0 324 96" role="img" aria-label="Comparación del radio medio del micelio"></svg></div><div class="growth-actions">${namedMarker('marker-front')}${spatialButton('marker-spatial','Marcar sobre la simulación')}</div><div class="front-distance-reading" aria-live="polite"><span>Distancia al límite del micelio</span><output id="front-distance">Sin punto marcado</output></div></div></details></div></details>
${growthLayerPanel('isochrones')}${growthLayerPanel('grid')}${measurePanel()}${temperaturePanel()}${contaminationPanel()}${extractionPanel()}<details class="section layer-section"><summary>MARCADORES VINCULADOS</summary><div class="section-body" id="layer-marker-list">Sin marcadores.</div></details>`;}
const nodeChip=(name,kind)=>`<button class="node-chip" data-origin="${name}">${icon('port')}${icon(kind+'-dot')}<span>${name}</span><span class="node-more">•••</span>${icon('port')}</button>`;
export function buildUI(){
 $('shell-root').innerHTML=`<header class="global-header"><div class="project-identity">${icon('logo')}<span class="header-divider"></span><details class="project-menu"><summary>Cultivo experimental / PO-W-2024 <span>▾</span></summary><nav><a href="./">Placa de Petri · Micelio</a><a href="../index.html">Seta · Visualizador</a><a href="/espora-prototype/espora/#map" target="_blank" rel="noopener">Mapa de nodos ↗</a></nav></details></div><div class="global-actions"><button id="report-open">Reporte ▾</button><a class="close-view" href="../index.html" aria-label="Salir al visor de la seta">${icon('close')}</a></div></header>
<div class="context-bar"><nav class="view-navigation"><a href="/espora-prototype/espora/#map" target="_blank" rel="noopener" title="Abrir el prototipo del mapa; requiere su servidor local">← Mapa de nodos</a><span>Visualización de micelio</span></nav><nav class="connections" aria-label="Conexiones de la placa"><div><strong>Inputs</strong>${nodeChip('Esterilización 1','tool')}${nodeChip('Cepa','fungi')}</div><div><strong>Outputs</strong>${nodeChip('Extracción 1','tool')}</div><div><strong>Outputs visuales</strong>${nodeChip('Contaminación 1','ambient')}</div></nav></div>
<div class="viewport-footer"><p>Arrastrar · orbitar &nbsp; Shift + arrastrar · desplazar &nbsp; Rueda · acercar</p></div>
<dialog id="context-dialog" aria-labelledby="dialog-title"><div class="dialog-header"><h2 id="dialog-title"></h2><button id="dialog-close" aria-label="Cerrar">${icon('close')}</button></div><div id="dialog-content"></div></dialog>`;
 $('inspector-root').innerHTML=`<aside class="inspector" aria-label="Inspector de la placa de Petri"><div class="inspector-heading"><h1>PLACA DE PETRI</h1><p class="subtitle">Cultivo en placa · ${linked('strain-species','Pleurotus ostreatus').replace('<span ','<span data-vacio="sin especie definida" ')}</p></div><div class="tabs" role="tablist"><button id="tab-modules" role="tab" aria-controls="modules-panel" aria-selected="false">Módulos</button><button id="tab-layers" role="tab" aria-controls="layers-panel" aria-selected="true">Capas</button></div><div class="inspector-scroll-frame"><div class="inspector-scroll" tabindex="0" aria-label="Contenido del inspector"><div id="modules-panel" role="tabpanel" aria-labelledby="tab-modules" hidden>${modules()}</div><div id="layers-panel" role="tabpanel" aria-labelledby="tab-layers">${layers()}</div></div></div></aside>`;
 installInspectorScrolling(document.querySelector('.inspector-scroll'));
 for(const control of [
  {sourceId:'front-opacity',readoutId:'front-opacity-value',minusId:'opacity-less',plusId:'opacity-more',increment:5,unit:'%',label:'Opacidad del frente seleccionado (%)'},
  {sourceId:'front-width',minusId:'width-less',plusId:'width-more',increment:.5,unit:'px',label:'Grosor del frente seleccionado (px)'},
  {sourceId:'temperature-opacity',readoutId:'temperature-opacity-value',minusId:'temperature-opacity-less',plusId:'temperature-opacity-more',increment:5,unit:'%',label:'Opacidad del mapa de calor (%)'},
  {sourceId:'extraction-opacity',readoutId:'extraction-opacity-value',minusId:'extraction-opacity-less',plusId:'extraction-opacity-more',increment:5,unit:'%',label:'Opacidad de la zona seleccionada (%)'},
  {sourceId:'extraction-stroke-width',minusId:'extraction-width-less',plusId:'extraction-width-more',increment:.5,unit:'px',label:'Grosor del contorno de extracción (px)'}
 ])bindNumberControl(document,control);
 function selectTab(id){for(const tab of ['modules','layers']){$('tab-'+tab).setAttribute('aria-selected',String(tab===id));$(tab+'-panel').hidden=tab!==id;}document.querySelector('.inspector-scroll').scrollTop=0;refresh();document.dispatchEvent(new Event('inspector-tab-change'));}
 for(const id of ['modules','layers'])$('tab-'+id).onclick=()=>selectTab(id);
 const tabs=[...document.querySelectorAll('[role=tab]')];tabs.forEach((tab,i)=>tab.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();tabs[1-i].click();tabs[1-i].focus();}});
 function dialog(title,content){$('dialog-title').textContent=title;$('dialog-content').innerHTML=content;$('context-dialog').showModal();}
 $('dialog-close').onclick=()=>$('context-dialog').close();
 document.querySelectorAll('[data-origin]').forEach(b=>b.onclick=()=>dialog(b.dataset.origin,`<p>Vínculo representado en el diseño de la placa. Este visor todavía no comparte datos con el mapa.</p><a href="/espora-prototype/espora/#map" target="_blank" rel="noopener">Abrir el prototipo del mapa ↗</a><p class="tiny-note">Requiere que el mapa esté abierto mediante «Abrir mapa.cmd».</p>`));
 $('report-open').onclick=()=>dialog('Reporte del cultivo','<p>El reporte paso a paso del proceso completo todavía no está disponible en este prototipo.</p><p>Podés explorar el crecimiento, comparar sus frentes y colocar marcadores en la línea de tiempo.</p>');
  
 function abrirCapa(name){
  const section=$('section-'+name),eye=$('layer-'+name);if(!section)return;
  selectTab('layers');section.open=true;if(eye?.getAttribute('aria-pressed')==='false')eye.click();
  section.open=true;requestAnimationFrame(()=>section.scrollIntoView({block:'start'}));
 }
 $('open-temperature').onclick=()=>{selectTab('layers');$('section-temperature').open=true;$('section-temperature').scrollIntoView({block:'nearest'});};
 const timeline=buildTimeline();let api=null,current=.75,selected=0,markers=[],nextMarker=1,selectedMarker=null;
 document.querySelectorAll('.front-body .color-choice').forEach(b=>b.onclick=()=>{$('front-color').value=COLOR_FAMILIES[b.dataset.color].bright;$('front-color').dispatchEvent(new Event('input'));});
 document.addEventListener('front-appearance',e=>{selected=e.detail.selected;const a=e.detail.appearance;for(const b of document.querySelectorAll('.front-body .color-choice'))b.setAttribute('aria-pressed',String(COLOR_FAMILIES[b.dataset.color].bright===a.color));document.querySelector('.time-heading').style.setProperty('--accent',api?.fronts.state[0].color||a.color);});
 const setEye=(id,on)=>setVisibility($(id),on);
 $('layer-fronts').onclick=e=>{e.preventDefault();const show=$('layer-fronts').getAttribute('aria-pressed')!=='true';api?.fronts.setVisible(show);setEye('layer-fronts',show);};
 const compare=()=>{if(!api)return;const mode=$('comparison-mode').value;api.fronts.compare(mode==='specific'?timeAtDate($('comparison-day').value,$('comparison-time').value):mode==='start'?0:null);refresh();};
 $('comparison-mode').onchange=compare;for(const id of ['comparison-day','comparison-time'])$(id).oninput=$(id).onchange=()=>{if(!$(id).value)return;$('comparison-mode').value='specific';compare();};
 function renderMarkers(){
  $('timeline-markers').innerHTML=markers.map(m=>`<button class="timeline-marker" data-time="${m.time}" data-marker="${m.id}" style="--marker-color:${m.color}" aria-label="${escapeMarkerText(m.label||'Marcador '+m.id)} · ${dateLabel(m.time)}" aria-pressed="${m.id===selectedMarker}" title="${escapeMarkerText(m.label||'Marcador '+m.id)} · ${dateLabel(m.time)}"></button>`).join('');
  const list=markers.map(m=>`<button class="module-marker-link marker-row" data-marker="${m.id}">${markerRowContent(m.label||'Marcador '+m.id,dateLabel(m.time))}</button>`).join('')||'<p class="module-note">Sin marcadores.</p>';
  $('module-markers').innerHTML=list;$('layer-marker-list').innerHTML=list;
  document.querySelectorAll('[data-marker]').forEach(b=>b.onclick=e=>{selectedMarker=Number(b.dataset.marker);const m=markers.find(x=>x.id===selectedMarker);$('marker-actions-label').textContent=`${m.label||'Marcador '+m.id} · ${dateLabel(m.time)}`;$('marker-actions').hidden=false;$('marker-actions').style.left=Math.max(8,Math.min(innerWidth-232,e.clientX||innerWidth-280))+'px';$('marker-actions').style.bottom='90px';renderMarkers();});timeline.update(current);
 }
 function addMarker(label=''){if(!api)return false;const name=label||'Frente de crecimiento · Micelio';if(window.EsporaShared){window.EsporaShared.addMarker(name,api.fronts.state[selected].color);return;}markers.push({id:nextMarker++,time:current,color:api.fronts.state[selected].color,label:name});renderMarkers();}
 bindNamedMarker(document,'marker-front',addMarker);
 $('marker-remove').onclick=()=>{markers=markers.filter(m=>m.id!==selectedMarker);selectedMarker=null;$('marker-actions').hidden=true;renderMarkers();};
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-marker],#marker-actions'))$('marker-actions').hidden=true;});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$('marker-actions').hidden=true;});
 function refresh(){if(!api)return;
  applyLinkedFields();
  const day=dayAtTime(current);
  const ramp=Math.max(0,Math.min(1,(day-14)/8));
   
  const ambient=window.esporaAmbient||{};
  const {rate,model,plate,colonizedDay,inoculum}=micelioRate(window.esporaFields||{},ambient);
  const origin=model.custom?'parámetros de la Cepa':GROWTH_SOURCE.label;
  const notes=propagationNotes({plate,model,inoculum}),note=$('module-propagation');
  if(note){note.hidden=!notes.length;note.textContent=notes.join(' ');}
   
  const colonized=$('module-colonized');
  if(colonized)colonized.textContent=Number.isFinite(colonizedDay)?`Día ${(Math.round(colonizedDay*10)/10).toString().replace('.',',')} · ${inoculum.origin==='medicion'?`medición propia (${String(inoculum.measuredDays).replace('.',',')} d)`:inoculum.type?inoculum.type.toLowerCase()+(inoculum.days?` (arranca a los ${inoculum.days} d)`:''):'micelio activo de referencia'}`:'Sin crecimiento';
  $('module-rate').textContent=Math.abs(rate-1)>1e-9?`${rate.toFixed(2).replace('.',',')}× · ${origin}`:`1,00× · referencia a ${String(model.vegetative.reference).replace('.',',')} °C y pH ${String(model.vegetative.ph.reference).replace('.',',')}`;
  $('environment-temperature').textContent=ambient.temperature?ambient.temperature.value.toFixed(1).replace('.',',')+' °C':window.esporaProject==='new'?'—':formatCelsius(thermalBase());
   
  const superficie=window.esporaProject==='new'?null:thermalCelsius(api.analysis?.state.thermal.mean??0),una=v=>v.toFixed(1).replace('.',',')+' °C';
  $('surface-temperature').textContent=superficie===null?'Sin medición':una(superficie);
  const difference=superficie!==null&&ambient.temperature?Math.round((superficie-ambient.temperature.value)*10)/10:null;
  $('surface-difference').textContent=difference===null?(ambient.temperature?'Sin medición':'Sin ambiente conectado'):(difference>0?'+':difference<0?'−':'')+una(Math.abs(difference));
  $('environment-humidity').textContent=ambient.humidity?Math.round(ambient.humidity.value)+' %':window.esporaProject==='new'?'—':Math.round(profileValue('humidity',2,day))+' %';
  $('environment-co2').textContent=ambient.co2?Math.round(ambient.co2.value)+' ppm':window.esporaProject==='new'?'—':Math.round(980-380*ramp+35*Math.sin(day*.55))+' ppm';
  $('environment-light').textContent=ambient.light?Math.round(ambient.light.value)+' lx':window.esporaProject==='new'?'—':(day<15?0:Math.round(450+50*Math.sin(day*.4)))+' lx';
  const f=api.fronts.state;f.forEach((front,i)=>{$('front-time-'+i).textContent=dateLabel(front.time);});$('current-time').textContent=dateLabel(current);$('module-time').textContent=dateLabel(current);$('module-phase').textContent=phaseAt(current);
  const date=calendarAt(f[1].time);if(document.activeElement!==$('comparison-day'))$('comparison-day').value=date.day;if(document.activeElement!==$('comparison-time'))$('comparison-time').value=date.hour;
  const r1=api.fronts.radius(current);
  const radiusMm=plate=>plate.sizeChanged?` · ${(r1/100*plate.diameterMm/2).toFixed(1).replace('.',',')} mm`:'';
  $('module-radius').textContent=decimal(r1)+' % del agar'+radiusMm(plate);
  if(!inspectorVisible($('growth-chart')))return;
  const r0=api.fronts.radius(f[1].time),delta=r1-r0;
  $('module-radius').textContent=decimal(r1)+' % del agar'+radiusMm(plate);$('comparison-delta').textContent=(delta>=0?'+':'−')+decimal(Math.abs(delta))+' pp';
  const from=Math.min(current,f[1].time),to=Math.max(current,f[1].time),series=Array.from({length:33},(_,i)=>api.fronts.radius(from+(to-from)*i/32));
  const low=Math.max(0,Math.min(...series)-2),high=Math.max(...series)+2,span=high-low,y=r=>68-(r-low)/span*52;
  const path=series.map((r,i)=>(i?'L':'M')+(34+i/32*274).toFixed(2)+','+y(r).toFixed(2)).join(' '),x0=current<f[1].time?34:308,x1=342-x0;
  $('growth-chart').innerHTML=`<path d="M34 16H318 M34 68H318" stroke="#505a5a"/><path d="M34 12V74 M308 12V74" stroke="#a3adad" stroke-dasharray="2 4"/><path d="${path}" fill="none" stroke="#d2dcdc" stroke-width="1.7"/><circle cx="${x1}" cy="${y(r0)}" r="4" fill="#121416" stroke="${f[1].color}" stroke-width="2"/><circle cx="${x0}" cy="${y(r1)}" r="4" fill="${f[0].color}"/><g font-size="10" fill="#dce3e3"><text x="0" y="20">${high.toFixed(0)}</text><text x="0" y="72">${low.toFixed(0)}</text><text x="34" y="92">${dateLabel(from).slice(0,-2)}</text><text x="308" y="92" text-anchor="end">${dateLabel(to).slice(0,-2)}</text></g>`;
 }
 document.addEventListener('front-appearance',refresh);
  
 window.addEventListener('espora-ambient',()=>{setThermalAmbient(window.esporaAmbient?.temperature?.value);api?.analysis?.update(window.mycelium?.growth??0);refresh();});
 document.querySelectorAll('#section-fronts details,#section-fronts').forEach(section=>section.addEventListener('toggle',refresh));
 installConnectionScrolling(document);
 return {commitTime(time){current=time;},update(time){current=time;timeline.update(time);refresh();},connect(controller){api=controller;connectAnalysisUI(controller,setEye);window.esporaAbrirCapa=abrirCapa;if(window.parent.esporaCapaPedida){abrirCapa(window.parent.esporaCapaPedida);window.parent.esporaCapaPedida=null;}timeline.connect({setTime:controller.setGrowth,pause:controller.pause,addMarker},[['growth',controller.fronts.series,'#d4fe00']]);refresh();},setPlaying(value){$('play').classList.toggle('is-playing',value);},setEye};
}

