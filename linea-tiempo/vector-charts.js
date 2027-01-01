import {CURVES} from './curve-data.js';
import {seriesWindow,profileValue,profileOverride,dayAtTime,timeAtDay,RECORDS} from '../cultivation-scenario.js';
import {plateHeatDays} from '../mapa-nodos/plate-heat.js';
import {profileY,overlapRuns} from './curve-overlap.js';
import {SERIES_GRAYS,seriesSelection} from '/espora-prototype/design-system/components/palette.js';
const NS='http://www.w3.org/2000/svg';
const charts=new WeakMap();
let maskId=0;
const seriesIndex=i=>i===0?0:i<3?1:i===3?2:3;
 
export {SERIES_GRAYS};
function element(tag,attrs,parent){
 const node=document.createElementNS(NS,tag);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
 parent.append(node);return node;
}
function stroke(path,color){
 path.setAttribute('fill','none');path.setAttribute('stroke',color);
 path.setAttribute('stroke-width','2');path.setAttribute('vector-effect','non-scaling-stroke');
 path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
}
const worldPoint=(segment,point)=>({x:segment.span===undefined?segment.x+point.x:segment.start*1379+(segment.x+point.x)*segment.span,y:segment.y+point.y});
function finishChart(svg,world,segments,joins,caps){
  
  
 for(const segment of segments)for(const [edge,point] of [['start',segment.first],['end',segment.last]]){
  const at=worldPoint(segment,point);
  const connected=segments.some(other=>other!==segment&&other.index===segment.index&&
   [other.first,other.last].some(p=>{const b=worldPoint(other,p);return Math.abs(b.x-at.x)<.5&&Math.abs(b.y-at.y)<.5;}))||
   joins.some(join=>join.index===segment.index&&[join.from,join.to].some(p=>Math.abs(p.x-at.x)<.5&&Math.abs(p.y-at.y)<.5));
  if(connected)continue;
  const path=element('path',{'data-curve-endpoint':edge,'data-curve-series':segment.index,'data-endpoint-time':at.x/1379},svg);
  stroke(path,segment.color);path.setAttribute('stroke-linecap','butt');
  caps.push({path,point:at,index:segment.index,edge});
 }
 const profiles=new Map(),layers=new Map(),defs=element('defs',{},svg);
 for(const segment of segments){
   
   
  const points=[],steps=Math.max(1,Math.ceil(segment.length/1.5));
  for(let i=0;i<=steps;i++)points.push(worldPoint(segment,segment.path.getPointAtLength(segment.length*i/steps)));
   
  segment.xs=points.map(p=>segment.span===undefined?p.x-segment.x:(p.x-segment.start*1379)/segment.span-segment.x);
  if(!profiles.has(segment.index))profiles.set(segment.index,[]);
  profiles.get(segment.index).push(points);
  if(!layers.has(segment.index)){
   const group=element('g',{},world),id=`curve-overlap-mask-${++maskId}`;
   const mask=element('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse'},defs);
   const white=element('rect',{fill:'white'},mask),cuts=element('g',{fill:'black'},mask);
   layers.set(segment.index,{group,mask,white,cuts,id});
  }
  layers.get(segment.index).group.append(segment.group);
 }
 for(const join of joins)layers.get(join.index).group.append(join.path);
 const overlaps=element('g',{'data-curve-overlaps':'','pointer-events':'none'},svg);
 const ys=[...profiles.values()].flat(2).map(p=>p.y),minY=Math.min(0,...ys)-10,maxY=Math.max(100,...ys)+10;
 for(const layer of layers.values())for(const node of [layer.mask,layer.white]){
  for(const [key,value] of Object.entries({x:-10,y:minY,width:1399,height:maxY-minY}))node.setAttribute(key,value);
 }
 charts.set(svg,{world,segments,joins,caps,profiles,layers,overlaps,overlapKey:null,runs:[],transform:null});
}
export function mountChart(svg,chart,selectedIndex=null,selectedColor=seriesSelection(),scenario=null){
 const world=element('g',{},svg),segments=[],joins=[],caps=[];
 const sources=scenario?.series||[...new Set(chart.images.slice(0,5).map((_,i)=>seriesIndex(i)))].map(sourceIndex=>({sourceIndex}));
 if(sources.some(source=>Array.isArray(source.values))){
  for(const [index,source]of sources.entries()){
   const points=(source.values||[]).filter(s=>Number.isFinite(s.value)).map(s=>[s.time*1379,(scenario.range[1]-s.value)/(scenario.range[1]-scenario.range[0])*scenario.height]);
   if(points.length<2)continue;
   const color=index===selectedIndex?selectedColor:SERIES_GRAYS[index%SERIES_GRAYS.length],group=element('g',{},world);
   const path=element('path',{d:points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' '),'data-curve-series':index,'data-source-series':source.sourceIndex},group);stroke(path,color);
   const length=path.getTotalLength();segments.push({path,group,index,color,length,x:0,y:0,first:path.getPointAtLength(0),last:path.getPointAtLength(length)});
  }
  finishChart(svg,world,segments,joins,caps);return;
 }
 if(scenario&&['temperature','humidity'].includes(scenario.parameter)){
  for(const [index,source] of sources.entries()){
   const [start,end]=seriesWindow(scenario.parameter,source.sourceIndex),color=index===selectedIndex?selectedColor:SERIES_GRAYS[index%SERIES_GRAYS.length];
   const group=element('g',{},world),points=[];
   const instants=[start,end,...RECORDS.map(r=>r.time),...(scenario.parameter==='temperature'&&source.sourceIndex===0?plateHeatDays().map(timeAtDay):[]),...Array.from({length:500},(_,i)=>i/499)].filter(t=>t>=start&&t<=end).sort((a,b)=>a-b);
   for(const t of instants){const value=profileValue(scenario.parameter,source.sourceIndex,dayAtTime(t));points.push([t*1379,(scenario.range[1]-value)/(scenario.range[1]-scenario.range[0])*scenario.height]);}
   const path=element('path',{d:points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' '),'data-curve-series':index,'data-source-series':source.sourceIndex},group);stroke(path,color);
   const length=path.getTotalLength();segments.push({path,group,index,color,length,x:0,y:0,first:path.getPointAtLength(0),last:path.getPointAtLength(length),start,end});
  }
  finishChart(svg,world,segments,joins,caps);return;
 }
 const forcedDone=new Set();
 chart.images.slice(0,5).forEach((asset,i)=>{
  const sourceIndex=seriesIndex(i),index=sources.findIndex(s=>s.sourceIndex===sourceIndex);
  if(index<0)return;
  const color=index===selectedIndex?selectedColor:SERIES_GRAYS[index%SERIES_GRAYS.length];
  const [start,end]=scenario?seriesWindow(scenario.parameter,sourceIndex):[0,1],span=end-start;
   
  const forced=scenario?profileOverride(scenario.parameter,sourceIndex):undefined;
  if(forced!==undefined){
   if(forcedDone.has(index))return;forcedDone.add(index);
   const y=(scenario.range[1]-forced)/(scenario.range[1]-scenario.range[0])*scenario.height,group=element('g',{},world);
   const path=element('path',{d:`M${start*1379} ${y} L${end*1379} ${y}`,'data-curve-series':index,'data-source-series':sourceIndex},group);stroke(path,color);
   const length=path.getTotalLength();
   segments.push({path,group,index,color,length,x:0,y:0,first:path.getPointAtLength(0),last:path.getPointAtLength(length),start,end});
   return;
  }
  const group=element('g',{transform:`translate(${start*1379+asset.x*span} ${asset.y}) scale(${span} 1)`},world);
  for(const data of CURVES[asset.file]){
   const path=element('path',{d:data.d,'data-curve-series':index,'data-source-series':sourceIndex},group);stroke(path,color);
   const length=path.getTotalLength(),first=path.getPointAtLength(0),last=path.getPointAtLength(length);
   segments.push({path,group,index,color,length,x:asset.x,y:asset.y,first,last,start,end,span});
  }
 });
 for(const [index] of sources.entries()){
 const split=segments.filter(s=>s.index===index);
 if(split.length===2){
  const [a,b]=split,from=worldPoint(a,a.last),to=worldPoint(b,b.first);
  if(Math.abs(to.x-from.x)<=4*(a.span??1)){
   const x=(from.x+to.x)/2;
   const path=element('path',{d:`M${from.x} ${from.y} H${x} V${to.y} H${to.x}`,'data-curve-series':index},world);
   stroke(path,a.color);joins.push({path,index,from,to,x});
  }
 }
 }
 finishChart(svg,world,segments,joins,caps);
}
export function layoutChart(svg,{sx,sy,tx,ty,selected=null}){
 const chart=charts.get(svg);chart.transform={sx,sy,tx,ty};
 chart.world.setAttribute('transform',`translate(${tx} ${ty}) scale(${sx} ${sy})`);
 const visible=selected===null?null:new Set(Array.isArray(selected)?selected:[selected]);
 for(const part of [...chart.segments,...chart.joins,...chart.caps])
  part.path.style.display=visible!==null&&!visible.has(part.index)?'none':'';
 for(const cap of chart.caps){
  const x=tx+cap.point.x*sx,y=ty+cap.point.y*sy;
  const inward=cap.edge==='start'?5:-5;
  cap.path.setAttribute('d',`M${x+inward} ${y} H${x} M${x} ${y-4} V${y+4}`);
 }
 layoutOverlaps(chart,{sx,sy,tx,ty,visible});
}
function layoutOverlaps(chart,{sx,sy,tx,ty,visible}){
 chart.overlaps.setAttribute('transform',`translate(${tx} ${ty})`);
 const profiles=new Map([...chart.profiles].filter(([index])=>visible===null||visible.has(index)));
 const key=`${sx}:${sy}:${[...profiles.keys()]}`;
 if(chart.overlapKey===key)return;
 chart.overlapKey=key;chart.overlaps.replaceChildren();
 for(const layer of chart.layers.values()){layer.cuts.replaceChildren();layer.group.removeAttribute('mask');}
 chart.runs=overlapRuns(profiles,{sx,sy});
 for(const run of chart.runs){
  const count=Math.max(1,Math.ceil((run.end-run.start)*sx)),xs=Array.from({length:count+1},(_,i)=>run.start+(run.end-run.start)*i/count);
  run.points=xs.map(x=>({x:sx*x,y:sy*profileY(profiles.get(run.indices[0]),x)}));
  run.lengths=[0];
  for(let i=1;i<run.points.length;i++){const a=run.points[i-1],b=run.points[i];run.lengths.push(run.lengths.at(-1)+Math.hypot(b.x-a.x,b.y-a.y));}
  for(const [slot,index] of run.indices.entries()){
   const layer=chart.layers.get(index),color=chart.segments.find(s=>s.index===index).color;
   layer.group.setAttribute('mask',`url(#${layer.id})`);
   element('rect',{x:run.start,y:layer.white.getAttribute('y'),width:run.end-run.start,height:layer.white.getAttribute('height')},layer.cuts);
   const points=xs.map(x=>({x:sx*x,y:sy*profileY(profiles.get(index),x)}));
   const path=element('path',{d:points.map((p,i)=>`${i?'L':'M'}${p.x} ${p.y}`).join(' '),'data-overlap-series':index,'data-overlap-start':run.start/1379,'data-overlap-end':run.end/1379,'stroke-dasharray':`5 ${run.indices.length*6-5}`,'stroke-dashoffset':-slot*6},chart.overlaps);
   stroke(path,color);path.setAttribute('stroke-linecap','butt');
  }
 }
}
function segmentY(segment,x){
 if(segment.start!==undefined&&(x<segment.start*1379-1e-6||x>segment.end*1379+1e-6))return null;
 if(segment.span!==undefined)x=(x-segment.start*1379)/segment.span;
 const local=x-segment.x;
 if(local<segment.first.x-1.5||local>segment.last.x+1.5)return null;
  
 const xs=segment.xs,steps=xs.length-1;let a=0,b=steps;
 while(b-a>1){const mid=(a+b)>>1;if(xs[mid]<local)a=mid;else b=mid;}
 let low=segment.length*a/steps,high=segment.length*b/steps;
 for(const precision=segment.length/2**24;high-low>precision;){const mid=(low+high)/2;if(segment.path.getPointAtLength(mid).x<local)low=mid;else high=mid;}
 return segment.y+segment.path.getPointAtLength((low+high)/2).y;
}
export function sampleCurve(svg,index,x,{includeHidden=false}={}){
 const chart=charts.get(svg);
 for(const segment of chart.segments){
  if(segment.index!==index||(!includeHidden&&segment.path.style.display==='none'))continue;
  const y=segmentY(segment,x);if(y!==null)return y;
 }
 return null;
}
export function pickCurve(svg,clientX,clientY){
 const chart=charts.get(svg),rect=svg.getBoundingClientRect(),{sx,sy,tx,ty}=chart.transform;
 const x=(clientX-rect.left-tx)/sx,y=clientY-rect.top;
 for(const run of chart.runs){
  if(x<run.start||x>run.end)continue;
  const at=(x-run.start)/(run.end-run.start)*(run.points.length-1),i=Math.min(run.points.length-2,Math.floor(at)),fraction=at-i;
  const a=run.points[i],b=run.points[i+1];
  if(Math.abs(ty+a.y+(b.y-a.y)*fraction-y)>8)continue;
  const length=run.lengths[i]+(run.lengths[i+1]-run.lengths[i])*fraction;
  return run.indices[Math.floor(length/6)%run.indices.length];
 }
 let best=null,distance=8;
 for(const segment of chart.segments){
  if(segment.path.style.display==='none')continue;
  const sourceY=segmentY(segment,x);if(sourceY===null)continue;
  const d=Math.abs(ty+sourceY*sy-y);if(d<distance){distance=d;best=segment.index;}
 }
 for(const join of chart.joins){
  if(join.path.style.display==='none')continue;
  const d=Math.abs(tx+join.x*sx-(clientX-rect.left));
  const a=ty+join.from.y*sy,b=ty+join.to.y*sy;
  if(d<distance&&y>=Math.min(a,b)-4&&y<=Math.max(a,b)+4){distance=d;best=join.index;}
 }
 return best;
}
