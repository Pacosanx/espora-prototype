import {fillMarkerRow} from '/espora-prototype/design-system/components/marker-row.js';
import {dayAtTime,cultivationAt,profileValue} from './cultivation-scenario.js';
import {calendarAt,timeAtDate,growthAt,timeAtGrowth,dayLabel,dateLabel,DAY_SPAN,LAST_DAY} from './calendar.js';
import {PALETTE} from './palette.js';
import * as THREE from 'three';
import {layerDefaults,setEye,timeline} from './inspector.js';
import {PARTS,primaryMeasure,vertexPart} from './demo-overlays.js';
import {applyContext} from './context.js';
import {bindNamedMarker} from '/espora-prototype/design-system/components/named-marker.js';
const $=id=>document.getElementById(id);
const fmt=x=>x.toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1});
export class DemoController {
 constructor(api,overlays,rings){
  Object.assign(this,{api,overlays,rings});this.layers=layerDefaults();overlays.state=this.layers;this.parts=overlays.visibleParts;this.markerCount=0;this.chartCache=null;this.pickMode=null;this.specificDate=timeAtDate(53,'08:30');
  rings.tint=new THREE.Color(overlays.color('spores'));
  for(const name of Object.keys(this.layers))$('layer-'+name).onclick=e=>{e.preventDefault();e.stopPropagation();api.pause();this.layers[name]=!this.layers[name];setEye('layer-'+name,this.layers[name]);this.refresh();};
  for(const part of Object.keys(this.parts))$('part-'+part).onclick=()=>{api.pause();this.parts[part]=!this.parts[part];setEye('part-'+part,this.parts[part]);api.setParts(this.parts);};
  document.querySelectorAll('.part-select').forEach(select=>select.onchange=e=>{overlays.part=e.target.value;document.querySelectorAll('.part-select').forEach(el=>el.value=overlays.part);this.chartCache=null;this.refresh();});
  for(const layer of ['morph','comparison','spores'])for(const kind of ['opacity','width','style'])$(layer+'-'+kind).addEventListener('input',()=>{
   overlays.styles[layer]=[Number($(layer+'-opacity').value)/100,Number($(layer+'-width').value),$(layer+'-style').value];$(layer+'-opacity-value').textContent=$(layer+'-opacity').value+'%';$(layer+'-width-value').textContent=$(layer+'-width').value+'px';this.refresh();
  });
  for(const layer of ['morph','comparison','spores']){
   const section=$('layer-'+layer).closest('.section');section.dataset.layer=layer;section.style.setProperty('--layer-color',overlays.color(layer));
  }
  document.querySelectorAll('.color-choice').forEach(button=>button.onclick=()=>{
   const {layer,color}=button.dataset;api.pause();overlays.colors[layer]=color;
   document.querySelectorAll(`.color-choice[data-layer="${layer}"]`).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color)));
   $('layer-'+layer).closest('.section').style.setProperty('--layer-color',overlays.color(layer));
   $('timeline-markers').querySelectorAll(`[data-layer="${layer}"]`).forEach(b=>b.style.setProperty('--marker-color',overlays.color(layer)));
   if(layer==='spores'){rings.tint=new THREE.Color(overlays.color(layer));rings.update(api.growth);}
   this.refresh();
  });
  $('comparison-mode').onchange=()=>this.refresh();
  for(const id of ['comparison-day','comparison-time'])$(id).oninput=$(id).onchange=()=>{if($('comparison-mode').value==='specific')this.specificDate=timeAtDate($('comparison-day').value,$('comparison-time').value);this.refresh();};
  $('comparison-current').onclick=()=>{overlays.currentContour=!overlays.currentContour;setEye('comparison-current',overlays.currentContour);this.refresh();};
  $('comparison-previous').onclick=()=>{overlays.previousContour=!overlays.previousContour;setEye('comparison-previous',overlays.previousContour);this.refresh();};
  for(const name of ['morph','comparison','spores']){
   bindNamedMarker(document,'marker-'+name,label=>{if(window.EsporaShared)window.EsporaShared.addMarker(label||({morph:'Morfología · Seta',comparison:'Crecimiento · Seta',spores:'Esporulación · Seta'}[name]),overlays.color(name));else this.addMarker(name,label);});
  }
  for(const name of ['morph','comparison'])$('sector-'+name).onclick=()=>{api.pause();this.pickMode=this.pickMode===name?null:name;this.updatePickUI();};
  $('marker-remove').onclick=()=>this.removeMarker(this.selectedMarker);
   
  window.addEventListener('espora-ambient',()=>this.refresh());
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.timeline-marker')&&!$('marker-actions').contains(e.target))this.closeMarkerActions();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')this.closeMarkerActions();const marker=e.target.closest?.('.timeline-marker');if(marker&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();this.removeMarker(marker);}});
  this.raycaster=new THREE.Raycaster();this.down=null;
  api.canvas.addEventListener('pointerdown',e=>this.down=[e.clientX,e.clientY]);
  api.canvas.addEventListener('pointerup',e=>{if(!this.pickMode||this.api.growth<=0||!this.down||Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])>5)return;
   const rect=api.canvas.getBoundingClientRect(),pointer=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);api.surface.updateMatrixWorld();this.raycaster.setFromCamera(pointer,api.camera);
   const hits=this.raycaster.intersectObject(api.surface).filter(hit=>this.parts[vertexPart(hit.face.a)]&&api.containsPoint(hit.point));const hit=hits[0];if(!hit)return;
   const pos=api.geometry.attributes.position,a=new THREE.Vector3().fromBufferAttribute(pos,hit.face.a),b=new THREE.Vector3().fromBufferAttribute(pos,hit.face.b),c=new THREE.Vector3().fromBufferAttribute(pos,hit.face.c),bary=new THREE.Triangle(a,b,c).getBarycoord(hit.point,new THREE.Vector3());
   const part=vertexPart(hit.face.a);overlays.selections[this.pickMode]={ids:[hit.face.a,hit.face.b,hit.face.c],weights:bary.toArray(),part};overlays.part=part;document.querySelectorAll('.part-select').forEach(el=>el.value=part);
   this.layers[this.pickMode]=true;setEye('layer-'+this.pickMode,true);this.pickMode=null;this.updatePickUI();this.refresh();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){this.pickMode=null;this.updatePickUI();}});
  document.addEventListener('keydown',e=>{if(e.key==='Home'&&(e.target===document.body||e.target===api.canvas)){e.preventDefault();this.restart();}});
  this.frameLabel=document.createElement('div');this.frameLabel.className='viewer-diagnostic';document.body.appendChild(this.frameLabel);
  this.cameraLabel=this.frameLabel.cloneNode();this.cameraLabel.classList.add('camera');document.body.appendChild(this.cameraLabel);
 }
 updatePickUI(){document.body.classList.toggle('picking',!!this.pickMode);$('pick-hint').hidden=!this.pickMode;
  for(const name of ['morph','comparison']){
   const button=$('sector-'+name),selected=this.overlays.selections[name];
   button.setAttribute('aria-pressed',String(this.pickMode===name));
   button.dataset.hasSelection=String(!!selected);
   button.querySelector('img').src='./assets/figma/sector-'+(selected?'selected':'empty')+'.svg';
   button.title=selected?'Cambiar sector seleccionado':'Marcar sector';
   const status=$('sector-value-'+name);status.hidden=!selected;status.textContent=selected?'Sector seleccionado · '+PARTS[selected.part]:'';
  }
  this.api.orbit.enabled=!this.pickMode;
 }
 compared(){const time=this.api.time,keys=[0,...this.api.manifest.keys.map(timeAtGrowth)],mode=$('comparison-mode').value;
  if(mode.startsWith('marker:'))return Number($('comparison-mode').selectedOptions[0].dataset.time);
  if(mode==='start')return 0;
  if(mode==='previous'){let k=keys.length-1;while(k>0&&keys[k]>=time-1e-6)k--;return keys[k];}
  if(mode==='next'){let k=0;while(k<keys.length-1&&keys[k]<=time+1e-6)k++;return keys[k];}
  return this.specificDate;
 }
 refresh(){if(!this.api.ready)return;this.comparedTime=this.compared();this.overlays.compared=growthAt(this.comparedTime);const g=this.api.growth;this.overlays.update(this.api.positions,g,this.api.context,this.api.amount);this.chart();
  $('current-time').textContent=dateLabel(this.api.time);const specific=$('comparison-mode').value==='specific',date=calendarAt(this.comparedTime);
  $('comparison-time').disabled=!specific;$('comparison-day').disabled=!specific;$('comparison-time').value=date.hour;$('comparison-day').value=String(date.day);
  $('comparison-mode').querySelector('[value=next]').disabled=this.api.time>=1;$('comparison-mode').querySelector('[value=previous]').disabled=this.api.time<=0;
  const culture=cultivationAt(this.api.time);$('environment-humidity').textContent=window.esporaAmbient?.humidity?Math.round(window.esporaAmbient.humidity.value)+' %':window.esporaProject==='new'||culture.bulkAge===null?'—':Math.round(profileValue('humidity',2,dayAtTime(this.api.time)))+' %';
  this.renderAmbient();
  $('module-current-time').textContent=dateLabel(this.api.time);$('module-growth').textContent=Math.round(g*100)+' %';this.updateMarkerList();
  $('demo-phase').textContent=culture.bulkAge===null?(window.esporaProject==='new'?'Pendiente de inoculación':'Pendiente de Inoculación 2'):!culture.pins?culture.bulkPhase:g>=1?'Seta adulta · explorar capas':this.api.playing?'Creciendo':'Crecimiento en pausa';$('demo-phase').classList.toggle('timeline-phase',g>=1);this.frameLabel.hidden=!this.layers.frame;this.cameraLabel.hidden=!this.layers.camera;
 }
  
 renderAmbient(){for(const [id,canal,unidad] of [['environment-co2','co2',' ppm'],['environment-light','light',' lx']]){const v=window.esporaAmbient?.[canal]?.value,o=$(id);if(o)o.textContent=Number.isFinite(v)?Math.round(v)+unidad:window.esporaProject==='new'?'—':window.esporaLecturas?.[canal]||'—';}}
 chart(){const {overlays:o,api}=this,key=api.context+'|'+api.amount+'|'+o.part;
  if(this.chartCache?.key!==key){
   const times=api.manifest.keys,values=[],diameter=[],height=[];
   api.frames.forEach((frame,i)=>{const t=times[i],p=frame.slice();applyContext(p,t,api.context,api.amount,api.neckIds);
    values.push(t===0?0:primaryMeasure(p,o.part)*o.mm);diameter.push({time:timeAtGrowth(t),value:t===0?0:primaryMeasure(p,'cap')*o.mm});
    let lo=Infinity,hi=-Infinity;for(let j=2;j<p.length;j+=3){lo=Math.min(lo,p[j]);hi=Math.max(hi,p[j]);}height.push({time:timeAtGrowth(t),value:t===0?0:(hi-lo)*o.mm});
   });
   this.chartCache={key,values};
   timeline.connect({pause:()=>api.pause(),setTime:v=>api.setTime(v),addMarker:()=>this.addMarker(this.layers.spores?'spores':this.layers.comparison?'comparison':'morph')},[
    ['growth',[{time:0,value:0},...times.map(t=>({time:timeAtGrowth(t),value:t}))],PALETTE.green],['diameter',[{time:0,value:0},...diameter],PALETTE.cyan],['height',[{time:0,value:0},...height],PALETTE.pink]
   ]);
  }
  const g=api.growth,comp=o.compared,start=Math.min(api.time,this.comparedTime),end=Math.max(api.time,this.comparedTime);const actual=g===0?0:primaryMeasure(api.positions,o.part)*o.mm,previous=comp===0?0:primaryMeasure(o.previous,o.part)*o.mm;
  const keys=api.manifest.keys,values=this.chartCache.values,valueAt=time=>{const t=growthAt(time);if(t===0)return 0;let hi=1;while(hi<keys.length-1&&keys[hi]<t)hi++;const lo=hi-1,f=Math.max(0,Math.min(1,(t-keys[lo])/(keys[hi]-keys[lo])));return values[lo]+(values[hi]-values[lo])*f;};
  const span=Math.max(.001,end-start),samples=Array.from({length:25},(_,i)=>({time:start+(end-start)*i/24,value:valueAt(start+(end-start)*i/24)}));
  const low=Math.min(actual,previous,...samples.map(s=>s.value)),high=Math.max(actual,previous,...samples.map(s=>s.value)),padding=Math.max(.5,(high-low)*.15);
  const x=v=>42+(v-start)/span*242,y=v=>82-(v-low+padding)/(high-low+padding*2)*60;
  const path=samples.map((s,i)=>(i?'L':'M')+x(s.time).toFixed(1)+','+y(s.value).toFixed(1)).join(' ');
  $('comparison-delta').textContent=(actual>=previous?'+':'−')+fmt(Math.abs(actual-previous))+' mm en '+fmt(Math.abs(api.time-this.comparedTime)*DAY_SPAN)+' días';
  $('growth-chart').innerHTML=`<path d="M42 22V82H284" fill="none" stroke="#2e3134"/><path d="${path}" fill="none" stroke="${o.color('comparison')}" stroke-width="1.8"/><path d="M${x(this.comparedTime)} ${y(previous)}V82 M${x(api.time)} ${y(actual)}V82" stroke="${PALETTE.muted}" stroke-dasharray="2 4"/><circle cx="${x(this.comparedTime)}" cy="${y(previous)}" r="4" fill="#121416" stroke="${o.color('comparison')}" stroke-width="1.8"/><circle cx="${x(api.time)}" cy="${y(actual)}" r="4" fill="${o.color('comparison')}"/><text x="42" y="106" fill="${PALETTE.muted}" font-size="11">${dayLabel(start)}</text><text x="284" y="106" text-anchor="end" fill="${o.color('comparison')}" font-size="11">${dayLabel(end)}</text><text x="0" y="${Math.max(16,y(actual)+4)}" fill="${PALETTE.muted}" font-size="11">${fmt(actual)}</text>`;
 }
 addMarker(layer,name='',cutState=null){this.api.pause();const time=this.api.time,button=document.createElement('button');button.className='timeline-marker';button.dataset.time=String(time);button.dataset.layer=layer;button.style.left=(time*100)+'%';button.style.setProperty('--marker-color',layer==='cut'?PALETTE.white:this.overlays.color(layer));button.title=(name||PARTS[this.overlays.part])+' · '+dateLabel(time);button.setAttribute('aria-label','Marcador '+(++this.markerCount)+' · '+button.title);button.setAttribute('aria-pressed','false');
  button.onclick=()=>{this.api.pause();$('timeline-markers').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));if(layer==='cut'){this.api.setTime(time);this.api.restoreCut(cutState);this.openMarkerActions(button);return;}if(layer==='comparison'){this.specificDate=time;$('comparison-mode').value='specific';}this.layers[layer]=true;setEye('layer-'+layer,true);this.overlays.part=button.dataset.part;document.querySelectorAll('.part-select').forEach(el=>el.value=this.overlays.part);this.refresh();this.openMarkerActions(button);};
  button.oncontextmenu=e=>{e.preventDefault();button.click();};button.dataset.part=this.overlays.part;$('timeline-markers').appendChild(button);timeline.update(time);this.updateMarkerList();$('status').textContent='Marcador colocado · '+dateLabel(time);
 }
 openMarkerActions(button){this.selectedMarker=button;const menu=$('marker-actions');menu.hidden=false;$('marker-actions-label').textContent=button.title;const rect=button.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,rect.left+rect.width/2-menu.offsetWidth/2))+'px';menu.style.top=Math.max(8,rect.top-menu.offsetHeight-8)+'px';}
 closeMarkerActions(){this.selectedMarker=null;$('marker-actions').hidden=true;}
 removeMarker(button){if(!button?.isConnected)return;button.remove();this.closeMarkerActions();timeline.update(this.api.time);this.updateMarkerList();$('timeline-add-marker').focus();}
 updateMarkerList(){
   
  if(document.documentElement.dataset.workspaceConnected)return;
  const list=$('module-markers'),markers=[...$('timeline-markers').querySelectorAll('button')];list.replaceChildren();if(!markers.length){list.textContent='Sin marcadores';return;}for(const marker of markers){const at=marker.title.lastIndexOf(' · Día '),link=fillMarkerRow(document.createElement('button'),at<0?marker.title:marker.title.slice(0,at),at<0?'':marker.title.slice(at+3));link.onclick=()=>{marker.focus();marker.click();};list.appendChild(link);}}
 restart(){this.api.pause();this.api.setCutaway(false);Object.assign(this.layers,layerDefaults());for(const name of Object.keys(this.layers))setEye('layer-'+name,this.layers[name]);for(const part of Object.keys(this.parts)){this.parts[part]=true;setEye('part-'+part,true);}this.api.setParts(this.parts);this.rings.enabled=false;this.rings.update(0);setEye('footprints',false);$('ring-settings').hidden=true;$('timeline-markers').replaceChildren();this.markerCount=0;this.overlays.selections={morph:null,comparison:null};this.pickMode=null;this.updatePickUI();this.closeMarkerActions();this.api.setTime(0);this.api.play();this.refresh();}
 frame(time,w,h){this.overlays.frame(time,w,h);const elapsed=this.lastTime?Math.max(.001,time-this.lastTime):1/60;this.lastTime=time;if(this.layers.frame)this.frameLabel.textContent='Fotograma '+Math.round(this.api.growth*180)+' / 180 · '+(elapsed*1000).toFixed(1).replace('.',',')+' ms · '+Math.round(1/elapsed)+' fps';if(this.layers.camera){const c=this.api.camera.position;this.cameraLabel.textContent='Perspectiva '+this.api.camera.fov+'° · '+['x','y','z'].map(k=>k+' '+c[k].toFixed(2).replace('.',',')).join(' ');}}
}
