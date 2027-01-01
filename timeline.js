import {calendarAt,timeAtDate,dayLabel,LAST_DAY,DAY_SPAN} from './calendar.js';
import {PALETTE} from './palette.js';
const $=id=>document.getElementById(id);
const icon=name=>`<img src="./assets/figma/${name}.svg" alt="">`;
export function buildTimeline(){
 $('timeline-root').innerHTML=`<section class="timeline-panel" aria-label="Línea de tiempo"><div class="timeline-controls"><button id="play" class="icon-button" aria-label="Reproducir crecimiento" disabled>${icon('play')}<span class="pause-icon" aria-hidden="true"></span></button><button id="timeline-add-marker" class="icon-button" aria-label="Colocar marcador en la línea de tiempo">${icon('addMarker')}</button><div class="timeline-instant"><label for="timeline-day">Día</label><input id="timeline-day" type="number" aria-label="Día de la línea de tiempo" min="1" max="${LAST_DAY}" value="1"><input id="timeline-time" type="time" aria-label="Hora de la línea de tiempo" value="00:00" step="60"></div></div><div class="timeline-main"><div class="timeline-track"><div class="timeline-progress"></div><input id="growth" aria-label="Instante de la línea de tiempo" type="range" min="0" max="1" step="any" value="0" disabled><div class="timeline-cursor" aria-hidden="true"><div class="timeline-handle"></div><div class="timeline-needle"></div></div><div id="timeline-markers"></div></div><div class="timeline-ticks"><img src="./assets/figma/ticks.svg" alt=""></div><div class="timeline-labels"></div></div><div class="timeline-tools"><button id="timeline-zoom-out" class="increment-icon" aria-label="Alejar línea de tiempo">${icon('minus')}</button><input id="timeline-zoom" aria-label="Zoom temporal" type="range" min="1" max="5" step="1" value="1"><button id="timeline-zoom-in" class="increment-icon" aria-label="Acercar línea de tiempo">${icon('plus')}</button><button id="timeline-expand" aria-label="Expandir línea de tiempo" aria-expanded="false">${icon('expand')}</button></div><div id="marker-actions" hidden><span id="marker-actions-label"></span><button id="marker-remove">Quitar marcador</button></div><div id="timeline-expanded" hidden><div class="timeline-channel" data-channel="growth"><span>Crecimiento · Seta 1</span><svg viewBox="0 0 1000 44" preserveAspectRatio="none" aria-label="Crecimiento de la seta"></svg></div><div class="timeline-channel" data-channel="diameter"><span>Diámetro · Seta 1</span><svg viewBox="0 0 1000 44" preserveAspectRatio="none" aria-label="Diámetro del sombrero"></svg></div><div class="timeline-channel" data-channel="height"><span>Altura · Seta 1</span><svg viewBox="0 0 1000 44" preserveAspectRatio="none" aria-label="Altura total"></svg></div></div><output id="growth-value" hidden>0.00</output><span id="status" hidden></span><span id="demo-phase" hidden></span></section>`;
 let current=0,zoom=1,start=0,api=null,series=null;
 const redraw=()=>{
  const span=1/zoom;start=Math.max(0,Math.min(1-span,current-span/2));
  $('growth').min=String(start);$('growth').max=String(start+span);$('growth').value=String(current);
  const percent=Math.max(0,Math.min(100,(current-start)/span*100));
  const track=document.querySelector('.timeline-track');
  track.style.setProperty('--cursor',percent+'%');
  const date=calendarAt(current);if(document.activeElement!==$('timeline-time'))$('timeline-time').value=date.hour;if(document.activeElement!==$('timeline-day'))$('timeline-day').value=String(date.day);
  document.querySelector('.timeline-labels').innerHTML=Array.from({length:5},(_,i)=>`<span>${dayLabel(start+i*span/4)}</span>`).join('');
  $('timeline-markers').querySelectorAll('button').forEach(b=>{
   const x=(Number(b.dataset.time)-start)/span;b.hidden=x<0||x>1;b.style.left=(x*100)+'%';
    
   b.classList.toggle('is-lifted',Math.abs(x-percent/100)*track.clientWidth<20);
  });
  if(series)for(const [name,values,color] of series){const max=Math.max(...values.map(v=>v.value),.001),path=values.map((v,i)=>(i?'L':'M')+((v.time-start)/span*1000).toFixed(2)+','+(40-v.value/max*34).toFixed(2)).join(' ');document.querySelector(`[data-channel="${name}"] svg`).innerHTML=`<path d="${path}" fill="none" stroke="${color}" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="M${percent*10} 0V44" stroke="${PALETTE.text}" stroke-width="1" vector-effect="non-scaling-stroke"/>`;}
 };
 $('timeline-zoom').oninput=()=>{zoom=Number($('timeline-zoom').value);redraw();};
 for(const [id,delta] of [['timeline-zoom-out',-1],['timeline-zoom-in',1]])$(id).onclick=()=>{$('timeline-zoom').value=String(Math.max(1,Math.min(5,zoom+delta)));$('timeline-zoom').dispatchEvent(new Event('input'));};
 $('timeline-expand').onclick=()=>{const expanded=$('timeline-expanded').hidden;$('timeline-expanded').hidden=!expanded;$('timeline-expand').setAttribute('aria-expanded',String(expanded));$('timeline-expand').setAttribute('aria-label',expanded?'Plegar línea de tiempo':'Expandir línea de tiempo');document.body.classList.toggle('timeline-is-expanded',expanded);window.dispatchEvent(new Event('resize'));redraw();};
 for(const id of ['timeline-day','timeline-time']){ $(id).onfocus=()=>api?.pause();$(id).onblur=redraw;$(id).oninput=$(id).onchange=()=>{if(!api||!$('timeline-time').value)return;api.setTime(timeAtDate($('timeline-day').value,$('timeline-time').value));};}
 $('timeline-add-marker').onclick=()=>api?.addMarker();
 new ResizeObserver(redraw).observe(document.querySelector('.timeline-track'));
 redraw();
 return {update(time){current=time;redraw();},connect(controller,channels){api=controller;series=channels;redraw();}};
}
