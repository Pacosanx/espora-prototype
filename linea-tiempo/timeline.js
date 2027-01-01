import {LAST_DAY,DAY_SPAN,calendarAt,timeAtDate,dayLabel,clampTime} from '../calendar.js';
import {PALETTE} from '../palette.js';
import {geometry} from '../mapa-nodos/graph-nodes.js';
import {ASSETS,CHARTS} from './reference-data.js';
import {mountChart,layoutChart,sampleCurve,pickCurve,SERIES_GRAYS} from './vector-charts.js';
import {GRAPH_ANNOTATIONS,FIRST_PRIMORDIA} from './annotation-data.js';
import {annotationMarkup,mountAnnotations,layoutAnnotations} from './chart-annotations.js';

import {markers as scenarioMarkers,onScenarioChange} from '../cultivation-scenario.js';

const $=id=>document.getElementById(id);
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const art=(file,extra='')=>`<img src="./assets/${file}" alt="" ${extra}>`;
const tintedShape=(file,className,color)=>{const {width,height}=ASSETS[file];return `<span class="${className} shape-tint" aria-hidden="true" style="--shape:url('./assets/${file}');--shape-width:${width}px;--shape-height:${height}px${color?`;--shape-color:${color}`:''}"></span>`;};
let parameters=[
  
  
 {id:'temperature',name:'Temperatura',unit:'°C',range:[14,27],step:.1,source:'56671',series:[{label:'PLACA PETRI',origin:'petri',sourceIndex:0},{label:'SUSTRATO 3',origin:'substrate3',sourceIndex:1},{label:'SPAWN',origin:'spawn',sourceIndex:3}]},
 {id:'humidity',name:'Humedad',unit:'%',range:[0,100],step:5,source:'56726',series:[{label:'HUMID. 1 · HR ext.',origin:'humid1',sourceIndex:0},{label:'HUMID. 2 · HR amb.',origin:'humid2',sourceIndex:1},{label:'AMBIENTE 1 · HR',origin:null,sourceIndex:2},{label:'SUSTRATO 3 · agua',origin:'substrate3',sourceIndex:3}]},
 {id:'ph',name:'pH',unit:'pH',range:[5.5,7.5],step:.1,source:'56780',series:[{label:'NUTRIENTES 1',origin:'nutrients',sourceIndex:0},{label:'SUSTRATO 1',origin:'substrate1',sourceIndex:1},{label:'HUMIDIFICACIÓN 2',origin:'humid2',sourceIndex:2},{label:'SUSTRATO 3',origin:'substrate3',sourceIndex:3}]},
 {id:'light',name:'Luz',unit:'lx',range:[450,600],step:10,source:'56835',series:[{label:'PRIMORDIOS',origin:'primordia',sourceIndex:2},{label:'SETAS',origin:'mushrooms',sourceIndex:3}]},
 {id:'pressure',name:'P. atmosférica',unit:'hPa',range:[1011.75,1012.5],step:.05,source:'56889',series:[{label:'SPAWN',origin:'spawn',sourceIndex:0},{label:'SUSTRATO 3',origin:'substrate3',sourceIndex:1}]},
 {id:'co2',name:'Cons. CO₂',unit:'ppm',range:[500,1000],step:50,source:'56946',series:[{label:'SPAWN',origin:'spawn',sourceIndex:0},{label:'SUSTRATO 3',origin:'substrate3',sourceIndex:1},{label:'PRIMORDIOS',origin:'primordia',sourceIndex:2},{label:'SETAS',origin:'mushrooms',sourceIndex:3}]},
 {id:'o2',name:'Cons. O₂',unit:'%',range:[19,21],step:.1,source:'57015',series:[{label:'SPAWN',origin:'spawn',sourceIndex:0},{label:'SUSTRATO 3',origin:'substrate3',sourceIndex:1},{label:'PRIMORDIOS',origin:'primordia',sourceIndex:2},{label:'SETAS',origin:'mushrooms',sourceIndex:3}]}
];
const demoParameters=parameters;
function prepareParameters(){for(const p of parameters)if(!Object.hasOwn(p,"nodes"))Object.defineProperties(p,{nodes:{get:()=>p.series.map(s=>s.label)},origins:{get:()=>p.series.map(s=>s.origin)}});}
prepareParameters();
for(const [name,value] of Object.entries({text:PALETTE.text,white:PALETTE.white,line:PALETTE.line,muted:PALETTE.muted,cyan:PALETTE.cyan,selected:PALETTE.cyanDark}))document.documentElement.style.setProperty('--'+name,value);
let state={time:timeAtDate(56,'12:00'),zoom:1,expanded:null,selection:null,comparison:'all',ranges:Object.fromEntries(parameters.map(p=>[p.id,[...p.range]])),markers:scenarioMarkers(),selectedMarker:null};
let playing=false,frame=0,lastFrame=0,viewStart=0,noticeTimer,markerCounter=0;
let mapFrame=$('node-map-frame'),presentation=null;
 
const percentClock=()=>Boolean(presentation)&&presentation.clock!=='days';
const mapNodeByOrigin={humid1:'humidificationSmall',humid2:'humidification',sterile1:'sterilization',sterile2:'sterilization2'};
const originByMapNode=Object.fromEntries(Object.entries(mapNodeByOrigin).map(([origin,id])=>[id,origin]));
const timelineOrigin=id=>originByMapNode[id]||id;
function seriesColors(parameter,index){
 const origin=parameter.origins[index],type=parameter.series[index].type||geometry[mapNodeByOrigin[origin]||origin]?.[4]||'pink';
 return {bright:PALETTE[type],dark:PALETTE[type+'Dark']};
}
function sendMapCommand(type,detail={}){mapFrame?.contentWindow?.postMessage({source:'espora-timeline',type,detail},location.origin);}
function syncMapTimelineMode(){sendMapCommand('timeline-mode',{expanded:!document.body.classList.contains('collapsed')});}
 
function syncViewerReadings(){
 const leer=id=>{const i=parameters.find(p=>p.id===id)?.origins.indexOf('mushrooms');return i>=0?document.querySelector(`[data-parameter="${id}"] [data-reading="${i}"]`)?.textContent:undefined;};
 emit('lecturas',{co2:leer('co2'),light:leer('light')});
}
function syncNodeTemperatureReadings(){
 syncViewerReadings();
 if(presentation)return;
 const parameter=parameters.find(item=>item.id==='temperature');
 const readings=parameter.origins.map((nodeId,index)=>({nodeId,value:document.querySelector(`[data-parameter="temperature"] [data-reading="${index}"]`)?.textContent}))
  .filter(reading=>['petri','substrate3'].includes(reading.nodeId)&&reading.value&&reading.value!=='—');
 sendMapCommand('set-readings',{parameter:'temperature',readings});
}
const history=[],future=[];
state.annotationViews=[];state.selectedAnnotation=null;
const snapshot=()=>structuredClone(state);
function prepareAnnotationView(){
 const id=state.expanded,config=GRAPH_ANNOTATIONS[id];
 if(presentation||!config||state.annotationViews.includes(id))return;
 const p=parameters.find(p=>p.id===id);
 if(state.ranges[id].every((v,i)=>v===p.range[i]))state.ranges[id]=[...config.initialView];
 state.annotationViews.push(id);
}
function emit(type,detail){$('espora-timeline').dispatchEvent(new CustomEvent(`espora:${type}`,{bubbles:true,detail}));}
function commit(fn){history.push(snapshot());if(history.length>50)history.shift();future.length=0;fn();prepareAnnotationView();renderChannels();renderTime();updateHistory();}
function updateHistory(){document.querySelector('[data-action="undo"]').disabled=!history.length;document.querySelector('[data-action="redo"]').disabled=!future.length;}
function notice(message,action){$('notice').textContent=message;if(action){const button=document.createElement('button');button.type='button';button.textContent=action.label;button.onclick=()=>{$('notice').hidden=true;action.run();};$('notice').append(button);}$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,action?8000:4500);}
function popover(anchor,html){const box=anchor.getBoundingClientRect();$('popover').innerHTML=html;$('popover').hidden=false;const r=$('popover').getBoundingClientRect();$('popover').style.left=Math.max(8,Math.min(innerWidth-r.width-8,box.left))+'px';$('popover').style.top=(box.bottom+r.height+8>innerHeight?Math.max(8,box.top-r.height-8):box.bottom+8)+'px';}
function fitMap(){sendMapCommand('fit-all');}
function markMap(id){const nodeId=mapNodeByOrigin[id]||id;sendMapCommand('focus-node',{nodeId});}
const shapeFiles=['b0ccb.svg','42d42.svg','5d5ab.svg','d3831.svg'];
const readingPrecision={temperature:1,humidity:0,ph:1,light:0,pressure:1,co2:0,o2:1};
function formatReading(p,value){
 if(value===null||!Number.isFinite(value))return '—';
 const precision=p.precision??readingPrecision[p.id]??1,rounded=Number(value.toFixed(precision));
 const unit={temperature:'°C',humidity:'%',ph:'',light:'lx',pressure:'hPa',co2:'ppm',o2:'%'}[p.id]??p.unit;
 return `${rounded.toFixed(precision).replace('.',',')}${unit?' '+unit:''}`;
}
function chartSource(p){if(presentation||p.id!=='humidity'||state.expanded!=='humidity')return p.source;if(state.selection?.parameter==='humidity'&&state.selection.index===0)return state.ranges.humidity[0]===0&&state.ranges.humidity[1]===100?'61882':'60149';return '58426';}
 
const enCampo=value=>Math.round(value*100)/100;
function rangeField(p,side){return `<span class="stepper"><button data-step="${side}:-1" aria-label="Disminuir ${side===0?'mínimo':'máximo'} de ${p.name}">${art('b0cb1.svg')}</button><input type="number" value="${enCampo(state.ranges[p.id][side])}" style="--cifras:${String(enCampo(state.ranges[p.id][side])).length}" step="${p.step}" data-range="${side}" aria-label="${side===0?'Mínimo':'Máximo'} del rango de ${p.name}"><button data-step="${side}:1" aria-label="Aumentar ${side===0?'mínimo':'máximo'} de ${p.name}">${art('c4770.svg')}</button></span>`;}
function renderChannels(){

 const scroll=$('channels').scrollTop;
  
 const focused=document.activeElement,focusKey=focused?.closest?.('#channels')?(focused.dataset.expand?`[data-expand="${focused.dataset.expand}"]`:focused.dataset.seriesSelect!==undefined?`[data-parameter="${focused.closest('[data-parameter]')?.dataset.parameter}"] [data-series-select="${focused.dataset.seriesSelect}"]`:null):null;
 $('channels').innerHTML=parameters.map(p=>{
  const expanded=state.expanded===p.id,selection=state.selection?.parameter===p.id?state.selection.index:null,source=chartSource(p),chart=CHARTS[source];
  const selectedIndex=expanded&&selection!==null?selection:null;
  const humiditySelected=!presentation&&expanded&&p.id==='humidity'&&selection===0;
  const compare=expanded&&(presentation||p.id==='humidity')?`<div class="detail-row"><label for="comparison">Comparación</label><select id="comparison"><option value="all" ${state.comparison==='all'?'selected':''}>Todos</option><option value="selected" ${state.comparison==='selected'?'selected':''}>Solo selección</option>${p.nodes.map((name,index)=>`<option value="series:${index}" ${state.comparison===`series:${index}`?'selected':''}>${name}</option>`).join('')}</select></div>`:'';
  const detail=expanded&&selection!==null?`<div class="selection-detail">${humiditySelected?`<div class="detail-row"><span>Herramienta</span><output>Atomizador</output></div><div class="detail-row"><span>Frecuencia</span><output>Cada 8 h</output></div><div class="detail-row"><span>Volumen por ciclo</span><output>3,5 ml</output></div>`:`<div class="detail-row"><span>Nodo</span><output>${escape(p.nodes[selection])}</output></div><div class="detail-row"><span>Lectura</span><output data-detail-reading="${selection}">—</output></div>`}${compare}<button class="locate" data-locate="${p.origins[selection]||''}">Ver nodo en el mapa</button></div>`:'';
  return `<article class="parameter ${expanded?'expanded':''} ${expanded&&!presentation&&GRAPH_ANNOTATIONS[p.id]?'has-annotations':''}" data-parameter="${p.id}" data-source="${source}" aria-label="${p.name}"><div class="parameter-label"><h2 class="parameter-title"><button class="expand-parameter" data-expand="${p.id}" aria-expanded="${expanded}" aria-label="${expanded?'Plegar':'Expandir'} ${p.name}" title="${expanded?'Plegar':'Expandir'} ${p.name}"><span class="parameter-name">${p.name}</span><span class="unit">${p.unit===p.name?'':p.unit}</span><svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M3 4.5L6 7.5L9 4.5"/></svg></button></h2>${detail}${expanded&&!presentation?annotationMarkup(p.id):''}<div class="range-controls${state.ranges[p.id].some(value=>String(enCampo(value)).length>5)?' largo':''}"><span>Rango</span><div class="range-fields">${rangeField(p,0)}${rangeField(p,1)}</div></div></div>
  <div class="plot" aria-label="Curvas de ${p.name}"><div class="plot-window"><div class="grid-lines"></div><div class="vertical-grid"></div><svg class="vector-chart" aria-hidden="true"></svg><div class="plot-cursor">${p.series.map((series,i)=>`<span class="curve-point" data-point="${i}" hidden>${tintedShape(humiditySelected&&i===0?'4d5b4.svg':shapeFiles[series.sourceIndex%shapeFiles.length],'point-shape',selectedIndex===i?undefined:SERIES_GRAYS[i%SERIES_GRAYS.length])}</span>`).join('')}</div></div></div>
  <div class="y-zoom"><button data-scale="1" aria-label="Acercar escala de ${p.name}">${art('ac2b5.svg')}</button><input type="range" min="0" max="100" step="1" value="50" data-scale-slider aria-label="Escala vertical de ${p.name}"><button data-scale="-1" aria-label="Alejar escala de ${p.name}">${art('4bb2c.svg')}</button></div>
  <div class="legend">${p.nodes.map((name,i)=>{const label=name;const shape=!presentation&&p.id==='humidity'&&expanded&&i===0?(selection===0?'4d5b4.svg':'f26db.svg'):shapeFiles[p.series[i].sourceIndex%shapeFiles.length];return `<button class="legend-entry" data-series-select="${i}" aria-pressed="${selection===i}" title="${label}: lectura según la altura del indicador">${tintedShape(shape,'legend-shape',selectedIndex===i?undefined:SERIES_GRAYS[i%SERIES_GRAYS.length])}<span class="legend-label">${label}</span><output data-reading="${i}">—</output></button>`;}).join('')}</div></article>`;
 }).join('');
 for(const row of document.querySelectorAll('.parameter')){
  const parameter=parameters.find(item=>item.id===row.dataset.parameter),selectedIndex=state.expanded===parameter.id&&state.selection?.parameter===parameter.id?state.selection.index:null;
  const colors=selectedIndex===null?{bright:PALETTE.cyan,dark:PALETTE.cyanDark}:seriesColors(parameter,selectedIndex);
  row.style.setProperty('--cyan',colors.bright);
  row.style.setProperty('--selected',colors.dark);
  for(const [index,entry] of [...row.querySelectorAll('.legend-entry')].entries()){
   const color=seriesColors(parameter,index);
   entry.style.setProperty('--cyan',color.bright);
   entry.style.setProperty('--selected',color.dark);
  }
  mountChart(row.querySelector('.vector-chart'),CHARTS[row.dataset.source],selectedIndex,colors.bright,{parameter:parameter.id,series:parameter.series,range:row.dataset.source==='61882'?[0,100]:parameter.range,height:['58426','60149','61882'].includes(row.dataset.source)?325:100});
  if(!presentation)mountAnnotations(row,parameter,{
   select(id){state.selectedAnnotation=id?{parameter:parameter.id,id}:null;layoutCharts();},
   jump(time){pause();setTime(time);},
   locate:locateNode
  });
 }
 $('channels').scrollTop=scroll;
 if(focusKey)document.querySelector(focusKey)?.focus({preventScroll:true});
 for(const p of parameters){const row=document.querySelector(`[data-parameter="${p.id}"]`);const span=p.range[1]-p.range[0];row.querySelector('[data-scale-slider]').value=String(Math.max(0,Math.min(100,50+25*Math.log2(span/(state.ranges[p.id][1]-state.ranges[p.id][0])))));}
 layoutCharts();
  
  
}
 
 
function refreshChartData(){
 for(const row of document.querySelectorAll('.parameter')){
  const parameter=parameters.find(item=>item.id===row.dataset.parameter);if(!parameter)continue;
  const selectedIndex=state.expanded===parameter.id&&state.selection?.parameter===parameter.id?state.selection.index:null;
  const colors=selectedIndex===null?{bright:PALETTE.cyan,dark:PALETTE.cyanDark}:seriesColors(parameter,selectedIndex);
  const svg=row.querySelector('.vector-chart');svg.replaceChildren();
  mountChart(svg,CHARTS[row.dataset.source],selectedIndex,colors.bright,{parameter:parameter.id,series:parameter.series,range:row.dataset.source==='61882'?[0,100]:parameter.range,height:['58426','60149','61882'].includes(row.dataset.source)?325:100});
 }
 layoutCharts();
}
function layoutCharts(){
  
 const filas=[...document.querySelectorAll('.parameter')].map(row=>{const plot=row.querySelector('.plot-window');return {row,plot,ancho:plot.clientWidth,alto:plot.clientHeight};});
 for(const {row,plot,ancho,alto} of filas){
  const p=parameters.find(p=>p.id===row.dataset.parameter),source=row.dataset.source,svg=row.querySelector('.vector-chart');
  const naturalHeight=['58426','60149','61882'].includes(source)?325:100;
  const defaultRange=source==='61882'?[0,100]:p.range,range=state.ranges[p.id],factor=(defaultRange[1]-defaultRange[0])/(range[1]-range[0]);
  const sy=alto/naturalHeight*factor,ty=(range[1]-defaultRange[1])/(range[1]-range[0])*alto;
  const primary=state.selection?.parameter===p.id?state.selection.index:null;
  const comparisonMode=(presentation?state.expanded===p.id:p.id==='humidity')?state.comparison:'all';
  const comparisonSeries=comparisonMode.startsWith('series:')?Number(comparisonMode.slice(7)):null;
  const visibleSeries=comparisonMode==='selected'?(primary===null?[]:[primary]):comparisonSeries!==null?(primary===null?[comparisonSeries]:[...new Set([primary,comparisonSeries])]):null;
  layoutChart(svg,{sx:ancho/1379*state.zoom,sy,tx:-viewStart*ancho*state.zoom,ty,selected:visibleSeries});
  plot.style.setProperty('--position',((state.time-viewStart)*state.zoom*100)+'%');
  for(const point of row.querySelectorAll('.curve-point')){
   const index=Number(point.dataset.point),sourceY=sampleCurve(svg,index,state.time*1379,{includeHidden:true});
   const y=sourceY===null?null:ty+sourceY*sy;
   point.hidden=y===null||y<0||y>alto||(visibleSeries!==null&&!visibleSeries.includes(index));
   if(!point.hidden)point.style.top=y+'px';
   const value=sourceY===null?null:defaultRange[1]-sourceY/naturalHeight*(defaultRange[1]-defaultRange[0]);
   const output=row.querySelector(`[data-reading="${index}"]`),reading=formatReading(p,value);
   output.textContent=reading;output.dataset.value=value===null?'':String(value);
   output.closest('.legend-entry').title=output.closest('.legend-entry').querySelector('.legend-label').textContent+': '+reading;
   const detail=row.querySelector(`[data-detail-reading="${index}"]`);if(detail)detail.textContent=reading;
  }
  row.querySelector('.vertical-grid').style.backgroundSize=`${state.zoom*100}% 100%`;
  row.querySelector('.vertical-grid').style.backgroundPositionX=(-viewStart*ancho*state.zoom)+'px';
  if(!presentation)layoutAnnotations(row,{range,defaultRange,naturalHeight,sy,ty,viewStart,zoom:state.zoom,time:state.time,markers:state.markers,visibleSeries,primary,selected:state.selectedAnnotation?.parameter===p.id?state.selectedAnnotation.id:null});
 }
 syncNodeTemperatureReadings();
}
function renderTime(){
 const track=document.querySelector('.time-track'),anchoPista=track.clientWidth,anchoReglas=document.querySelector('.ticks').clientWidth;
 const span=1/state.zoom;viewStart=Math.max(0,Math.min(1-span,state.time-span/2));
 const date=calendarAt(state.time);$('instant').textContent=percentClock()?presentation.label(state.time):`Día ${String(date.day).padStart(2,'0')}, ${date.hour} h`;
 $('time').min=String(viewStart);$('time').max=String(viewStart+span);$('time').value=String(state.time);$('time').setAttribute('aria-valuetext',$('instant').textContent);
 document.querySelector('.time-track').style.setProperty('--position',((state.time-viewStart)/span*100)+'%');
 document.querySelector('.time-labels').innerHTML=Array.from({length:5},(_,i)=>`<span style="left:${i*25}%">${percentClock()?presentation.label(viewStart+i*span/4):dayLabel(viewStart+i*span/4)}</span>`).join('');
 document.querySelector('.ticks-art').style.transform=`scaleX(${anchoReglas/1380})`;
 $('markers').innerHTML=state.markers.map(m=>{const x=(m.time-viewStart)/span;const color=m.color||(m.alert?'#CF2DF7':m.file==='a040d.svg'?'#009DFE':'#D4FE00');return `<button class="marker ${anchoPista>0&&Math.abs(m.time-state.time)/span*anchoPista<20?'is-lifted':''}" style="left:${x*100}%;--marker-color:${color}" data-marker="${m.id}" aria-label="${escape(m.label)} · ${percentClock()?presentation.label(m.time):dayLabel(m.time)}" aria-pressed="${state.selectedMarker===m.id}" ${x<0||x>1?'hidden':''}>${art(m.file)}</button>`;}).join('');
 $('zoom').value=String(state.zoom);for(const [id,tope]of [['zoom-out',1],['zoom-in',5]]){const b=$(id),fin=state.zoom===tope;if(fin&&document.activeElement===b)$('zoom').focus();b.disabled=fin;}$('zoom').setAttribute('aria-valuetext',`Zoom ×${state.zoom}`);layoutCharts();
}
function setTime(value,{notify=true,syncMap=true}={}){state.time=clampTime(value);renderTime();if(syncMap)sendMapCommand('set-time',{time:state.time});if(notify)emit('timechange',{time:state.time,...calendarAt(state.time)});}
function pause(){playing=false;cancelAnimationFrame(frame);$('play').classList.remove('playing');$('play').setAttribute('aria-label','Reproducir línea de tiempo');}
const clockDefaults={label:$('day-input').parentElement.firstChild.textContent,max:$('day-input').max,min:$('day-input').min,step:$('day-input').step};
 
const clockSpan=()=>presentation?.hours||100;
function configureClock(){const input=$('day-input'),percent=percentClock(),hours=presentation?.hours;input.parentElement.firstChild.textContent=hours?'Hora ':percent?'Desarrollo (%) ':clockDefaults.label;input.max=percent?String(clockSpan()):clockDefaults.max;input.min=percent?'0':clockDefaults.min;input.step=percent?'0.1':clockDefaults.step;$('hour-input').parentElement.hidden=percent;$('hour-input').disabled=percent;}
function play(){if(playing){pause();return;}if(state.time>=1)setTime(0);playing=true;lastFrame=0;$('play').classList.add('playing');$('play').setAttribute('aria-label','Pausar línea de tiempo');const tick=now=>{if(!playing)return;if(lastFrame)setTime(state.time+(now-lastFrame)/(presentation?.duration||60000));lastFrame=now;if(state.time>=1){pause();return;}frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);}
function selectSeries(parameter,index,{syncMap=true}={}){const p=parameters.find(p=>p.id===parameter);if(!p||!Number.isInteger(index)||index<0||index>=p.nodes.length)return;commit(()=>{state.expanded=parameter;state.selection={parameter,index};});const origin=p.origins[index];if(syncMap&&origin)sendMapCommand('highlight-node',{nodeId:mapNodeByOrigin[origin]||origin});emit('selectionchange',{parameter,nodeId:origin,series:index});}
function setRange(id,range){const p=parameters.find(p=>p.id===id);if(!p||!range.every(Number.isFinite)||range[1]<=range[0]){notice('El máximo del rango debe ser mayor que el mínimo.');renderChannels();return;}commit(()=>{state.ranges[id]=range.map(v=>Math.round(v*10000)/10000);});emit('rangechange',{parameter:id,range:[...state.ranges[id]]});}
function changeScale(id,direction){const p=parameters.find(p=>p.id===id),[min,max]=state.ranges[id],center=(min+max)/2,half=(max-min)/2*(direction>0?.8:1.25);setRange(p.id,[center-half,center+half]);}
function addMarker(options={}){const id='custom-'+Date.now()+'-'+(++markerCounter);commit(()=>{state.markers.push({id,time:Number.isFinite(options.time)?clampTime(options.time):state.time,label:options.label||'Marcador '+markerCounter,color:/^#[0-9a-f]{6}$/i.test(options.color||'')?options.color:PALETTE.green,file:'d50a5.svg',...(options.cut?{cut:structuredClone(options.cut)}:{})});state.selectedMarker=id;});emit('markerschange',{markers:structuredClone(state.markers)});}
function setMarkers(markers){pause();state.markers=structuredClone(markers);state.selectedMarker=null;history.length=0;future.length=0;renderTime();updateHistory();}
function locateNode(id){if(!id){notice('Este indicador no tiene un nodo de origen asociado.');return;}markMap(id);emit('locatenode',{nodeId:id});}
function matchingSeries(nodeId){const origin=timelineOrigin(nodeId);const active=parameters.find(p=>p.id===state.expanded&&p.origins.includes(origin));const p=active||parameters.find(p=>p.origins.includes(origin));return p?{parameter:p.id,index:p.origins.indexOf(origin)}:null;}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==mapFrame.contentWindow||event.data?.source!=='espora-node-map')return;
 const {type,detail={}}=event.data;
 if(type==='map-ready'){syncMapFrame();sendMapCommand('map-ready-ack');return;}
 if(type==='time-change'){setTime(detail.time,{syncMap:false});return;}
 if(type==='node-select'){
  if(!detail.nodeId){return;}
  if(!document.body.classList.contains('collapsed')){emit('mapnodeselect',detail);return;}
  const match=matchingSeries(detail.nodeId);
  if(match){selectSeries(match.parameter,match.index,{syncMap:false});document.querySelector(`[data-parameter="${match.parameter}"]`)?.scrollIntoView({block:'nearest'});}
  emit('mapnodeselect',detail);return;
 }
  
  
 if(type==='node-change'||type==='node-add'||type==='node-remove'||type==='modules-change'||type==='connection-add'||type==='connection-remove'){emit('mapnodechange',detail);return;}
 if(type==='environment-change'){emit('environmentchange',detail);return;}
 if(type==='node-move'){emit('mapnodemove',detail);return;}
 if(type==='marker-add'||type==='marker-remove')emit(type,detail);
});
function syncMapFrame(){
 if(!mapFrame.contentDocument?.getElementById('map'))return;
 syncMapTimelineMode();
 sendMapCommand('set-time',{time:state.time});
 syncNodeTemperatureReadings();
 const origin=state.selection&&parameters.find(p=>p.id===state.selection.parameter)?.origins[state.selection.index];
 if(origin&&!document.body.classList.contains('collapsed'))sendMapCommand('highlight-node',{nodeId:mapNodeByOrigin[origin]||origin});
}
mapFrame.addEventListener('load',syncMapFrame);
if(mapFrame.contentDocument?.readyState==='complete')syncMapFrame();
function exportReadings(){const lines=['Parameter;Node;Illustrative reading from the curve',...parameters.flatMap(p=>p.nodes.map((node,i)=>`${__en(p.name)};${__en(node)};${document.querySelector(`[data-parameter="${p.id}"] [data-reading="${i}"]`)?.textContent||'—'}`))];const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='espora-illustrative-readings.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

function pickSeries(row,event){
 const index=pickCurve(row.querySelector('.vector-chart'),event.clientX,event.clientY);
 if(index!==null)selectSeries(row.dataset.parameter,index);
}

$('channels').addEventListener('click',event=>{
 const locate=event.target.closest('[data-velo-locate]');if(locate){locateNode(locate.dataset.veloLocate);return;}const row=event.target.closest('[data-parameter]');if(!row)return;const id=row.dataset.parameter,button=event.target.closest('button');if(!button){if(event.target.closest('.plot-window'))pickSeries(row,event);return;}
 if(button.dataset.expand){commit(()=>{state.expanded=state.expanded===id?null:id;if(state.expanded!==id)state.selection=null;});if(state.expanded===id)document.querySelector(`[data-parameter="${id}"]`).scrollIntoView({block:'nearest'});document.querySelector(`[data-parameter="${id}"] .expand-parameter`).focus({preventScroll:true});return;}
 if(button.dataset.seriesSelect!==undefined){selectSeries(id,Number(button.dataset.seriesSelect));return;}
 if(button.dataset.step){const [side,direction]=button.dataset.step.split(':').map(Number),range=[...state.ranges[id]],p=parameters.find(p=>p.id===id);range[side]+=direction*p.step;setRange(id,range);return;}
 if(button.dataset.scale){changeScale(id,Number(button.dataset.scale));return;}
 if(button.hasAttribute('data-locate'))locateNode(button.dataset.locate);
});
$('channels').addEventListener('change',event=>{const row=event.target.closest('[data-parameter]');if(!row)return;if(event.target.dataset.range!==undefined){const range=[...state.ranges[row.dataset.parameter]];range[Number(event.target.dataset.range)]=event.target.value===''?NaN:Number(event.target.value);setRange(row.dataset.parameter,range);}if(event.target.matches('[data-scale-slider]')){const p=parameters.find(p=>p.id===row.dataset.parameter),old=state.ranges[p.id],center=(old[0]+old[1])/2,half=(p.range[1]-p.range[0])/2/(2**((Number(event.target.value)-50)/25));setRange(p.id,[center-half,center+half]);}if(event.target.id==='comparison'){const value=event.target.value;if(value==='all'||value==='selected'||(/^series:\d+$/.test(value)&&Number(value.slice(7))<parameters.find(p=>p.id===row.dataset.parameter).series.length))commit(()=>state.comparison=value);}});
$('play').onclick=play;$('time').addEventListener('input',()=>{pause();setTime($('time').value);});$('add-marker').onclick=addMarker;
$('instant').onclick=()=>{pause();if(percentClock()){$('day-input').value=String(Number((state.time*clockSpan()).toFixed(1)));$('time-dialog').showModal();return;}const date=calendarAt(state.time);$('day-input').value=String(date.day);$('hour-input').value=date.hour;$('time-dialog').showModal();};
$('time-dialog').addEventListener('close',()=>{if($('time-dialog').returnValue==='apply')setTime(percentClock()?Number($('day-input').value)/clockSpan():timeAtDate($('day-input').value,$('hour-input').value));});
function setZoom(zoom){state.zoom=Math.max(1,Math.min(5,Number(zoom)||1));renderTime();emit('zoomchange',{zoom:state.zoom});}
$('zoom').oninput=()=>setZoom($('zoom').value);$('zoom-out').onclick=()=>setZoom(state.zoom-1);$('zoom-in').onclick=()=>setZoom(state.zoom+1);
$('collapse').onclick=()=>{const collapsed=document.body.classList.toggle('collapsed');$('collapse').setAttribute('aria-expanded',String(!collapsed));$('collapse').setAttribute('aria-label',collapsed?'Expandir línea de tiempo':'Plegar línea de tiempo');syncMapTimelineMode();};
$('markers').addEventListener('click',event=>{const button=event.target.closest('[data-marker]');if(!button)return;const marker=state.markers.find(m=>m.id===button.dataset.marker);state.selectedMarker=marker.id;button.setAttribute('aria-pressed','true');const propio=String(marker.id).startsWith('custom-');popover(button,`${propio?`<input type="text" maxlength="64" value="${escape(marker.label)}" data-marker-name="${marker.id}" aria-label="Nombre del marcador">`:`<strong>${escape(marker.label)}</strong>`}<p>${presentation?presentation.label(marker.time):dayLabel(marker.time)+' · '+calendarAt(marker.time).hour+' h'}</p><button data-marker-jump="${marker.id}">Ir a este instante</button>${propio?`<button data-marker-remove="${marker.id}">Quitar marcador</button>`:marker.nodeId?`<button data-marker-node="${marker.nodeId}">Ver nodo en el mapa</button>`:''}${vecinos(marker)}`);renderTime();$('popover').querySelector('button').focus({preventScroll:true});});
 
$('popover').addEventListener('change',event=>{const id=event.target.dataset.markerName;if(!id)return;const label=event.target.value.trim();if(!label){event.target.value=state.markers.find(m=>m.id===id)?.label||'';return;}commit(()=>{state.markers=state.markers.map(m=>m.id===id?{...m,label}:m);});emit('markerschange',{markers:structuredClone(state.markers)});});
$('popover').addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.dataset.markerName){event.preventDefault();event.target.blur();$('popover').hidden=true;focusMarker();}});
 
function vecinos(marker){const ancho=document.querySelector('.time-track').clientWidth*state.zoom,cerca=state.markers.filter(m=>m.id!==marker.id&&Math.abs(m.time-marker.time)*ancho<12);return cerca.length?`<p>También en este punto</p>${cerca.map(m=>`<button data-marker-open="${m.id}">${escape(m.label)}</button>`).join('')}`:'';}
function focusMarker(){document.querySelector(`#markers [data-marker="${CSS.escape(state.selectedMarker||'')}"]`)?.focus({preventScroll:true});}
$('popover').onclick=event=>{const b=event.target.closest('button');if(!b)return;if(b.dataset.markerJump){pause();const marker=state.markers.find(m=>m.id===b.dataset.markerJump);setTime(marker.time);if(marker.cut)emit('markeractivate',{marker:structuredClone(marker)});}if(b.dataset.markerOpen){document.querySelector(`#markers [data-marker="${CSS.escape(b.dataset.markerOpen)}"]`).click();return;}if(b.dataset.markerNode)locateNode(b.dataset.markerNode);if(b.dataset.markerRemove){const quitado=structuredClone(state.markers.find(m=>m.id===b.dataset.markerRemove));commit(()=>{state.markers=state.markers.filter(m=>m.id!==b.dataset.markerRemove);state.selectedMarker=null;});emit('markerschange',{markers:structuredClone(state.markers)});
   
  if(quitado)notice(`Se quitó «${quitado.label}».`,{label:'Deshacer',run(){if(state.markers.some(m=>m.id===quitado.id))return;commit(()=>{state.markers=[...state.markers,quitado].sort((x,y)=>x.time-y.time);});emit('markerschange',{markers:structuredClone(state.markers)});}});}if(b.dataset.addParameter){document.querySelector(`[data-parameter="${b.dataset.addParameter}"]`).scrollIntoView({block:'nearest'});}if(b.dataset.view){document.body.classList.remove('collapsed');if(b.dataset.view==='general')commit(()=>{state.expanded=null;state.selection=null;});if(b.dataset.view==='humidity')commit(()=>{state.expanded='humidity';state.selection=null;});if(b.dataset.view==='selected')selectSeries('humidity',0);if(b.dataset.view==='full'){selectSeries('humidity',0);setRange('humidity',[0,100]);}$('channels').scrollTop=0;$('collapse').setAttribute('aria-expanded','true');$('collapse').setAttribute('aria-label','Plegar línea de tiempo');}if(b.dataset.export!==undefined)exportReadings();$('popover').hidden=true;};
document.addEventListener('pointerdown',event=>{if(!event.target.closest('#popover,[data-marker],[data-action]'))$('popover').hidden=true;});
document.addEventListener('click',event=>{const button=event.target.closest('[data-action]');if(!button)return;switch(button.dataset.action){
 case 'fit':fitMap();break;
 case 'clear':commit(()=>{state.selection=null;state.selectedMarker=null;});$('search').value='';sendMapCommand('search',{query:''});sendMapCommand('select-node',{nodeId:null});break;
 case 'undo':if(history.length){future.push(snapshot());state=history.pop();renderChannels();renderTime();updateHistory();}break;
 case 'redo':if(future.length){history.push(snapshot());state=future.pop();renderChannels();renderTime();updateHistory();}break;
 case 'view':popover(button,'<strong>Línea de tiempo</strong><button data-view="general">Lectura general</button><button data-view="humidity">Humedad expandida</button><button data-view="selected">Humedad · Humidificación 1</button><button data-view="full">Humedad · Rango 0–100 %</button>');break;
 case 'add':popover(button,'<strong>Comparar parámetros</strong>'+parameters.map(p=>`<button data-add-parameter="${p.id}">${p.name}</button>`).join(''));break;
 case 'project':popover(button,'<strong>Cultivo experimental</strong><p>Placa → extracción → spawn → seta</p>');break;
 case 'report':emit('reportrequest',{nodeId:parameters.find(p=>p.id===state.selection?.parameter)?.origins[state.selection?.index]||null});popover(button,'<strong>Lecturas de esta vista</strong><button data-export>Descargar lecturas · CSV</button><p>Datos ilustrativos de Figma. El reporte del proceso se conectará al integrar el prototipo.</p>');break;
 case 'simplified':sendMapCommand('toggle-simplified');break;
}});
$('search').addEventListener('input',()=>sendMapCommand('search',{query:$('search').value}));
function resizePanel(height){const max=$('espora-timeline').clientHeight-242;const bounded=Math.max(200,Math.min(max,height));$('timeline-panel').style.height=bounded+'px';$('resize').setAttribute('aria-valuenow',String(Math.round(bounded)));$('resize').setAttribute('aria-valuemax',String(max));layoutCharts();}
let resizeStart=null;$('resize').addEventListener('pointerdown',event=>{resizeStart={y:event.clientY,height:$('timeline-panel').clientHeight};$('resize').setPointerCapture(event.pointerId);});$('resize').addEventListener('pointermove',event=>{if(resizeStart)resizePanel(resizeStart.height+resizeStart.y-event.clientY);});for(const name of ['pointerup','pointercancel'])$('resize').addEventListener(name,()=>resizeStart=null);$('resize').addEventListener('keydown',event=>{if(!['ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();resizePanel($('timeline-panel').clientHeight+(event.key==='ArrowUp'?20:-20));});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){const volver=!$('popover').hidden&&$('popover').contains(document.activeElement);$('popover').hidden=true;if(volver)focusMarker();state.selectedAnnotation=null;layoutCharts();pause();}if(event.code==='Space'&&!event.target.closest('input,select,button,dialog')){event.preventDefault();play();}});
new ResizeObserver(()=>{renderTime();}).observe($('espora-timeline'));
 
 
new ResizeObserver(()=>{renderTime();}).observe(document.querySelector('.time-track'));
document.fonts.ready.then(()=>renderTime());
new ResizeObserver(()=>{layoutCharts();}).observe($('timeline-panel'));
new ResizeObserver(()=>{
 const channels=$('channels');
 if(channels.offsetWidth){
  $('timeline-panel').style.setProperty('--channel-scrollbar',`${channels.offsetWidth-channels.clientWidth}px`);
  renderTime();
 }
}).observe($('channels'));
$('day-input').max=String(LAST_DAY);$('time').step='any';
renderChannels();renderTime();updateHistory();
 
 
onScenarioChange((records,{previousSpan,span}={})=>{
 if(percentClock())return;
 $('day-input').max=String(LAST_DAY);
 if(!previousSpan||previousSpan===span){renderChannels();renderTime();return;}
 const k=previousSpan/span;
 state.markers=state.markers.map(m=>({...m,time:clampTime(m.time*k)}));
 renderChannels();setTime(state.time*k);
});
 
 
window.EsporaTimeline=Object.freeze({getState:snapshot,setPresentation(value){pause();presentation=value;parameters=value?.parameters||demoParameters;prepareParameters();state.ranges=Object.fromEntries(parameters.map(p=>[p.id,[...p.range]]));state.zoom=1;state.comparison="all";state.annotationViews=[];state.selectedAnnotation=null;configureClock();state.expanded=null;state.selection=null;history.length=0;future.length=0;renderChannels();renderTime();updateHistory();},refresh(){refreshChartData();},setMapFrame(value){mapFrame=value;syncMapFrame();},setTime,pause,selectSeries,setRange,setZoom,locateNode,addMarker,setMarkers});
export {parameters};
