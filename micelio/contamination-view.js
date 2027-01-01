import {createGpuMold} from './gpu-mold.js';
import {getContamination,setContamination,subscribeContamination} from '/espora-prototype/mapa-nodos/contamination-state.js';
import {createManagedCompetition} from '/espora-prototype/mapa-nodos/contamination-managed-model.js';
import {dayAtTime} from './lifecycle.js';
import {plateLag,onPlateLag} from '/espora-prototype/mapa-nodos/plate-growth.js';
import {LAST_DAY,onScenarioChange} from '/espora-prototype/mapa-nodos/cultivation-scenario.js';
import {isVideoScenario,normalizeManagement,normalizeProjectManagement} from '/espora-prototype/mapa-nodos/contamination-management.js';
import {inspectorVisible} from './inspector-visible.js';
import {renderVisibilityButton,setVisibility} from '/espora-prototype/design-system/components/visibility.js';
import {bindNumberControl} from '/espora-prototype/design-system/components/number-control.js';
import {renderReading,renderModuleSection} from '/espora-prototype/design-system/components/reading.js';
const $=id=>document.getElementById(id);
export function contaminationModule(){return renderModuleSection('CONTAMINACIÓN',`<details class="subsection" open><summary>LECTURA DEL CULTIVO</summary>${renderReading("Moho · área del agar","0 %",{id:"contamination-area"})}${renderReading("Micelio respecto a referencia","100 %",{id:"contamination-host"})}${renderReading("Estado del moho","Sin evidencia visible",{id:"contamination-state"})}${renderReading("Manejo de la placa","En observación",{id:"contamination-handling"})}<p id="contamination-reference-state" class="module-note"></p></details><details class="subsection" open><summary>EVOLUCIÓN Y REFERENCIA</summary><svg id="contamination-chart" viewBox="0 0 324 115" role="img" aria-label="Evolución de superficie ocupada por Pleurotus y moho"></svg><p class="module-note">Área del agar: Pleurotus <span class="contamination-legend-host">—</span> · moho <span class="contamination-legend-mold">—</span> · referencia limpia <span class="contamination-legend-reference">┄</span>. La referencia es una comparación, no una acción sobre el cultivo.</p></details><details class="subsection" open><summary>INTERVENCIONES</summary><div id="contamination-interventions" class="module-note">Sin intervenciones.</div><a class="contamination-map-link" data-origin="Contaminación 1" href="/espora-prototype/espora/?node=contamination#map" target="_top">Ir al nodo Contaminación 1 ↗</a></details><p class="module-note">Modelo experimental sin calibración biológica. El manejo se realiza en el nodo Contaminación.</p>`,{id:'module-contamination',bodyClass:'contamination-body'});}
export function contaminationPanel(){return `<details class="section layer-section" id="section-contamination"><summary>CONTAMINACIÓN${renderVisibilityButton('layer-contamination-analysis','análisis de contaminación',true)}</summary><div class="section-body analysis-body contamination-body"><details class="subsection" open><summary>APARIENCIA</summary><div class="layer-appearance-body"><label class="slider-label" for="contamination-opacity">Opacidad</label><div class="slider-row"><div class="stepper"><button id="contamination-opacity-less" aria-label="Reducir opacidad">−</button><output id="contamination-opacity-value">100%</output><button id="contamination-opacity-more" aria-label="Aumentar opacidad">+</button></div><input id="contamination-opacity" type="range" min="0" max="100" value="100" aria-label="Opacidad de contaminación"></div></div><p class="module-note">La colonia se muestra desde VER. El ojo de CONTAMINACIÓN controla el punto consultado y su etiqueta.</p></details><details class="subsection" open><summary>CONSULTA PUNTUAL</summary><button id="contamination-probe" class="contamination-action" aria-pressed="false">Elegir punto sobre la placa</button>${renderReading("Posición · X / Y","Sin punto",{id:"contamination-probe-position"})}${renderReading("Presencia local de moho","—",{id:"contamination-probe-density"})}${renderReading("Esporulación local","—",{id:"contamination-probe-spores"})}<p class="module-note">Consultá el mismo punto al recorrer la timeline. Lecturas relativas del modelo, no identificación de especie.</p><button id="contamination-clear" class="contamination-action">Quitar punto</button></details></div></details>`;}
export async function createContamination(scene,{onChange=()=>{}}={}){
 const response=await fetch('/espora-prototype/mapa-nodos/data/contamination-reference.json');if(!response.ok)throw Error('Falta la referencia de contaminación');const reference=await response.json();
  
 const nuevo=()=>window.esporaProject==='new',vigente=()=>!nuevo()?getContamination():window.esporaContaminacion?normalizeProjectManagement({}):normalizeManagement();
 let model=createManagedCompetition(reference,vigente()),visible=true,opacity=1,last=-1,lastKey='',revision=0,timer,modelKey='';
  
 const keyFor=value=>JSON.stringify([value.trial,value.scenario,value.conditions,value.interventions,plateLag(),LAST_DAY]);modelKey=keyFor(model.config);
 let mold,mesh;
 function change(value){const key=keyFor(value);if(key===modelKey)return;modelKey=key;clearTimeout(timer);$('contamination-state').textContent='Calculando…';timer=setTimeout(()=>{model=createManagedCompetition(reference,value);revision++;last=-1;lastKey='';onChange();},160);}
  
 const revisar=()=>change(vigente());
 subscribeContamination(revisar);onPlateLag(revisar);onScenarioChange(revisar);
 const secciones=[$('module-contamination'),$('section-contamination'),$('layer-contamination').closest('.toggle-row')];
 const mostrar=()=>{for(const s of secciones)if(s)s.hidden=nuevo()&&!window.esporaContaminacion;};
 window.addEventListener('espora-fields',()=>{mostrar();revisar();});mostrar();
 bindNumberControl(document,{sourceId:'contamination-opacity',readoutId:'contamination-opacity-value',minusId:'contamination-opacity-less',plusId:'contamination-opacity-more',increment:5,unit:'%',label:'Opacidad de contaminación (%)'});
 $('contamination-opacity').oninput=()=>{opacity=Number($('contamination-opacity').value)/100;$('contamination-opacity-value').textContent=Math.round(opacity*100)+'%';last=-1;onChange();};
 $('layer-contamination').onclick=event=>{event.preventDefault();event.stopPropagation();visible=!visible;mesh.visible=visible&&model.activeAt(dayAtTime(last));setVisibility($('layer-contamination'),visible);};
 function chart(day){
  if(!inspectorVisible($('contamination-chart')))return;
  const key=JSON.stringify([model.config,Math.floor(day*4)]);if(lastKey===key)return;lastKey=key;
  const end=Math.max(2,day),values=Array.from({length:65},(_,i)=>model.frameAt(1+(end-1)*i/64).readings);
  const path=field=>values.map((r,i)=>(i?'L':'M')+(30+i/64*278).toFixed(1)+','+(84-r[field]*.66).toFixed(1)).join(' ');
  $('contamination-chart').innerHTML=`<g fill="#dce3e3" font-size="10"><text x="0" y="22">100</text><text x="12" y="87">0</text><text x="30" y="108">Día 01</text><text x="308" y="108" text-anchor="end">Día ${Math.floor(end)}</text></g><path d="M30 18H312M30 84H312" stroke="#505a5a"/><path d="${path('referenceArea')}" stroke="#a3adad" stroke-dasharray="3 3" fill="none"/><path d="${path('hostArea')}" stroke="#d2dcdc" fill="none"/><path d="${path('moldArea')}" stroke="#dd00b4" fill="none"/>`;
 }
 $('module-contamination').querySelectorAll('details').forEach(section=>section.addEventListener('toggle',()=>{if(last>=0)chart(dayAtTime(last));}));
 $('module-contamination').addEventListener('toggle',()=>{if(last>=0)chart(dayAtTime(last));});
 document.addEventListener('inspector-tab-change',()=>{if(last>=0)chart(dayAtTime(last));});
 function update(time){
  const day=dayAtTime(time),frame=model.frameAt(day),r=frame.readings;
  $('contamination-area').textContent=r.moldArea.toFixed(1).replace('.',',')+' %';$('contamination-host').textContent=r.relativeMycelium.toFixed(1).replace('.',',')+' %';$('contamination-state').textContent=r.state;
  $('contamination-handling').textContent=r.handling;
  $('contamination-reference-state').textContent='Ensayo '+model.config.trial+(nuevo()?' · foco de moho de ejemplo, no una medición.':isVideoScenario(model.config)?' · muestra PO-W-2024 con foco de moho.':' · lecturas simuladas, no diagnóstico de una placa real.');
  $('contamination-interventions').textContent=model.config.interventions.length?model.config.interventions.map(e=>'Día '+e.day.toFixed(2).replace('.',',')+' · '+(e.action==='isolate'?'Aislamiento':'Descarte')+(e.day>day?' · pendiente':'')).join('\n'):'Sin intervenciones. La placa continúa en observación.';
  chart(day);mesh.visible=visible&&model.activeAt(day);
  if(time===last)return;last=time;
  mold.update(opacity);
 }
 function connectAnalysis(analysis){
  $('layer-contamination-analysis').onclick=event=>{event.preventDefault();event.stopPropagation();analysis.setVisible('contamination',!analysis.state.contamination.visible);};
  $('contamination-probe').onclick=()=>analysis.pick('contamination');$('contamination-clear').onclick=()=>analysis.clearContamination();
  analysis.subscribe(state=>{const c=state.contamination,p=c.probe,fmt=v=>v.toFixed(1).replace('.',',');
   $('contamination-clear').disabled=!p;
   setVisibility($('layer-contamination-analysis'),c.visible);
   $('contamination-probe').setAttribute('aria-pressed',String(state.picking==='contamination'));
   $('contamination-probe-position').textContent=p?`${fmt(p.xMm)} / ${fmt(p.yMm)} mm`:'Sin punto';
   $('contamination-probe-density').textContent=p?(p.mold<.01?'Sin evidencia visible':fmt(p.mold*100)+' % relativo'):'—';
   $('contamination-probe-spores').textContent=p?(p.mold<.01?'Sin evidencia visible':fmt(p.spores*100)+' % relativo'):'—';
  });
 }
 return {update,connectAnalysis,attachRenderer(competition,tissueSurface){mold=createGpuMold(scene,competition,tissueSurface);mesh=mold.mesh;},get visible(){return visible;},get model(){return model;},get revision(){return revision;},get referenceMode(){return false;},effectiveTime(time){const day=dayAtTime(time),effective=model.effectiveDay(day);return effective===day?time:(effective-1)/59;},frameAt(time){return model.frameAt(dayAtTime(time));},activeAt(time){return model.activeAt(dayAtTime(time));},sample(x,y,time){return model.sampleWorld(x,y,dayAtTime(time));},setConfig:setContamination};
}
