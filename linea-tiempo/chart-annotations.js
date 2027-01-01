import {GRAPH_ANNOTATIONS} from './annotation-data.js';
import {PALETTE} from '../palette.js';
import {dateLabel} from '../calendar.js';
import {sampleCurve} from './vector-charts.js';

const mounts=new WeakMap();
const categories={cyan:'Intervención',green:'Setas',pink:'Ambiente'};
const create=(tag,className,parent)=>{const el=document.createElement(tag);el.className=className;parent.append(el);return el;};
const format=(n,unit)=>`${Number(n.toFixed(1)).toLocaleString('es-AR')}${unit?' '+unit:''}`;
const seriesOf=record=>record.kind==='observation'?record.scopeSeries:record.series;

export function annotationMarkup(parameter){
 const config=GRAPH_ANNOTATIONS[parameter];if(!config)return '';
 return '<div class="annotation-key" aria-label="Indicadores del gráfico"><span><i class="annotation-dot-key"></i>Eventos</span><span><i class="annotation-ring-key"></i>Observaciones</span></div>';
}

export function mountAnnotations(row,parameter,callbacks){
 const config=GRAPH_ANNOTATIONS[parameter.id];if(!config||!row.classList.contains('expanded'))return;
 const plot=row.querySelector('.plot-window'),host=row.querySelector('.plot');
 const bands=create('div','annotation-bands',plot);
 const targetBands=(config.targets||[config.target]).map(target=>{
  const band=create('div','annotation-band',bands);band.setAttribute('role','img');band.setAttribute('aria-label',`${target.name||target.label} · ${format(target.min,target.unit)} a ${format(target.max,target.unit)}`);
  const name=create('span','annotation-band-name',bands);name.textContent=target.name||target.label;name.setAttribute('aria-hidden','true');
  return {target,band,name};
 });
 const marks=create('div','annotation-marks',plot);
 const label=create('section','annotation-label',host);label.hidden=true;label.setAttribute('aria-label','Detalle del indicador');label.setAttribute('aria-live','polite');
 const heading=create('div','annotation-label-heading',label),dot=create('i','',heading),title=create('strong','',heading);
 const close=create('button','annotation-close',heading);close.type='button';close.textContent='×';close.setAttribute('aria-label','Cerrar detalle');close.onclick=()=>callbacks.select(null);
 const date=create('p','annotation-date',label),value=create('p','annotation-value',label),context=create('p','annotation-context',label),source=create('small','annotation-source',label);source.textContent='Registro ilustrativo';
 const actions=create('div','annotation-actions',label),jump=create('button','',actions),locate=create('button','',actions);
 jump.type=locate.type='button';jump.textContent='Ir al instante';locate.textContent='Ver nodo';
 label.addEventListener('click',e=>e.stopPropagation());
 host.addEventListener('click',e=>{if(e.target.closest('.annotation-label,.chart-annotation'))return;callbacks.select(null);});
 const state={config,parameter,row,plot,host,bands,targetBands,marks,label,dot,title,date,value,context,source,jump,locate,callbacks,buttons:new Map(),names:new Map()};
 mounts.set(row,state);
}

function buttonFor(mount,key,parent){
 let button=mount.buttons.get(key);
 if(!button){button=create('button','chart-annotation',parent);button.type='button';mount.buttons.set(key,button);
  button.onclick=e=>{e.stopPropagation();mount.callbacks.select(button.dataset.annotationId);};
 }
 return button;
}

function layoutPassingNames(m,placed,cursorX,selected){
 for(const name of m.names.values())name.hidden=true;
 const width=m.host.clientWidth,height=m.host.clientHeight,occupied=[];
 if(!m.label.hidden)occupied.push({x:m.label.offsetLeft,y:m.label.offsetTop,w:m.label.offsetWidth,h:m.label.offsetHeight});
 const overlaps=(a,b)=>a.x<b.x+b.w+4&&a.x+a.w+4>b.x&&a.y<b.y+b.h+4&&a.y+a.h+4>b.y;
 for(const record of placed){
  if(record.id===selected||Math.abs(record.px-cursorX)>8)continue;
  let name=m.names.get(record.id);
  if(!name){name=create('span','annotation-name',m.host);name.dataset.annotationName=record.id;m.names.set(record.id,name);}
  name.textContent=record.label;name.hidden=false;
  const w=name.offsetWidth,h=name.offsetHeight,px=m.plot.offsetLeft+record.px,py=m.plot.offsetTop+record.py;
  const left=px+14+w<=width-8?px+14:px-w-14;
  const box={x:Math.max(8,Math.min(width-w-8,left)),y:Math.max(8,Math.min(height-h-8,py-h/2)),w,h};
  if(occupied.some(other=>overlaps(box,other))){
   box.y=Math.min(height-h-8,py+18);
   if(occupied.some(other=>overlaps(box,other)))box.y=Math.max(8,py-h-18);
  }
  if(occupied.some(other=>overlaps(box,other))){name.hidden=true;continue;}
  name.style.left=box.x+'px';name.style.top=box.y+'px';occupied.push(box);
 }
}

export function layoutAnnotations(row,{range,defaultRange,naturalHeight,sy,ty,viewStart,zoom,time,markers,visibleSeries,primary,selected}){
 const m=mounts.get(row);if(!m)return;
 const {config,plot}=m,width=plot.clientWidth,height=plot.clientHeight;
 const x=time=>(time-viewStart)*width*zoom,y=value=>(range[1]-value)/(range[1]-range[0])*height;
  
 const displayIndex=source=>m.parameter.series.findIndex(s=>s.sourceIndex===source);
 const visible=source=>{const index=displayIndex(source);return index>=0&&(visibleSeries===null||visibleSeries.includes(index));};
 for(const {target:t,band,name} of m.targetBands){
  const showTarget=(primary===null||primary===displayIndex(t.series))&&visible(t.series);
  const lo=y(t.max),hi=y(t.min),top=Math.max(0,lo),bottom=Math.min(height,hi),left=Math.max(0,x(t.start??0)),right=Math.min(width,x(t.end??1));
  band.hidden=!showTarget||bottom<=top||right<=left;
  if(!band.hidden){band.style.left=left+'px';band.style.width=Math.max(0,right-left)+'px';band.style.right='auto';band.style.top=top+'px';band.style.height=(bottom-top)+'px';}
  name.hidden=band.hidden||lo<18||right-left<32;
  if(!name.hidden){name.style.left=left+'px';name.style.width=Math.max(0,right-left)+'px';name.style.top=Math.max(0,lo-22)+'px';}
 }
 const placed=[];
 for(const source of config.records){
  if(source.kind==='usage')continue;
  const marker=source.markerId?markers.find(item=>item.id===source.markerId):null;
  const record=marker?{...source,time:marker.time,label:marker.label}:source;
  if(!visible(seriesOf(record)))continue;
  const px=x(record.time);if(px<0||px>width)continue;
  const sourceY=record.kind==='event'?sampleCurve(row.querySelector('.vector-chart'),displayIndex(record.series),record.time*1379):null;
  const numeric=record.kind==='observation'?record.value:sourceY===null?null:defaultRange[1]-sourceY/naturalHeight*(defaultRange[1]-defaultRange[0]);
  const py=record.kind==='observation'?y(numeric):sourceY===null?null:ty+sourceY*sy;
  if(py===null||py<0||py>height)continue;
  placed.push({...record,px,py,numeric});
 }
 const activeIds=new Set();let active=null;
 for(const record of placed){
  const key=record.id;activeIds.add(key);
  const button=buttonFor(m,key,m.marks),pressed=record.id===selected;
  const color={dark:PALETTE[record.category+'Dark'],bright:PALETTE[record.category]};
  button.hidden=false;button.className=`chart-annotation annotation-${record.kind}`;
  button.dataset.annotationId=record.id;button.dataset.annotationKind=record.kind;button.dataset.numeric=record.numeric??'';
  button.style.left=record.px+'px';button.style.top=record.py+'px';
  button.style.setProperty('--annotation-dark',color.dark);button.style.setProperty('--annotation-accent',color.bright);
  button.setAttribute('aria-pressed',String(pressed));
  button.setAttribute('aria-label',`${record.label} · ${dateLabel(record.time)} · ${format(record.numeric,m.parameter.unit)} · ilustrativo`);
  if(pressed)active={...record,color};
 }
 for(const [id,button] of m.buttons)if(!activeIds.has(id))button.hidden=true;
 m.label.hidden=!active;
 if(!active){layoutPassingNames(m,placed,x(time),selected);return;}
 m.label.style.setProperty('--annotation-accent',active.color.bright);
 m.title.textContent=active.label;
 m.date.textContent=dateLabel(active.time);
 m.value.textContent=format(active.numeric,m.parameter.unit);
 const location=active.location;
 m.context.textContent=location?`${location.frame} · x ${location.x}, y ${location.y}, z ${location.z} ${location.unit}`:`${categories[active.category]} · valor de la curva en ese instante`;
 m.jump.onclick=()=>m.callbacks.jump(active.time);
 m.locate.hidden=!active.nodeId;m.locate.onclick=()=>m.callbacks.locate(active.nodeId);
 const hostWidth=m.host.clientWidth,hostHeight=m.host.clientHeight,boxWidth=m.label.offsetWidth,boxHeight=m.label.offsetHeight;
 const px=plot.offsetLeft+active.px,py=plot.offsetTop+active.py;
 m.label.style.left=Math.max(8,Math.min(hostWidth-boxWidth-8,px-boxWidth/2))+'px';
 m.label.style.top=Math.max(8,Math.min(hostHeight-boxHeight-8,py>=boxHeight+24?py-boxHeight-18:py+18))+'px';
 layoutPassingNames(m,placed,x(time),selected);
}
