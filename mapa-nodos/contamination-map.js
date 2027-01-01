import {mapContaminationControls,installContaminationControls,PERFIL_SIMULADO} from './contamination-config.js';
import {getContamination,setContamination,subscribeContamination} from './contamination-state.js';
import {createManagedCompetition} from './contamination-managed-model.js';
import {paintMoldZones,hexToRgb} from './contamination-drawing.js';
import {dayAtTime,LAST_DAY,onScenarioChange} from './cultivation-scenario.js';
import {plateLag,onPlateLag} from './plate-growth.js';
export function renderContaminationModule(){return `<section class="module contamination-experiment added-catalog-module" data-module="contamination-experiment" data-module-option="contamination-experiment" data-module-kind="editable"><h3>Manejo de la contaminación</h3>${mapContaminationControls('map-contamination',getContamination())}</section>`;}
export function installContaminationMap({root,onChange=()=>{},onResize=()=>{},onModel=()=>{}}){
 let controller,model,reference,timer,time=0;
 let trial=getContamination().trial,modelKey='';
 const properties=root.querySelector('.node[data-id="contamination"] .contamination-properties');
 if(properties)properties.querySelector('.fields').innerHTML='<div class="row"><span>Moho · área del agar</span><output data-mold-reading="area">0 %</output></div><div class="row"><span>Perfil simulado</span><output>'+PERFIL_SIMULADO+'</output></div><div class="row"><span>Estado</span><output data-mold-reading="state">Sin evidencia visible</output></div>';
 const surface=root.querySelector('.node[data-id="contamination"] .contamination-image');
 let canvas,zonas=null;
 if(surface){surface.innerHTML='<button type="button" class="contamination-preview" data-preview="mycelium" aria-label="Abrir contaminación en la placa"><canvas width="520" height="364" aria-label="Distribución simulada de moho"></canvas></button>';canvas=surface.querySelector('canvas');}
 function readings(){
  if(!model)return;const day=dayAtTime(time),frame=model.frameAt(day),r=frame.readings;controller?.refresh();
  const marker=root.querySelector('.node[data-id="petri"] .spatial-marker');if(marker)marker.hidden=!r.detected;
  if(properties){properties.querySelector('[data-mold-reading="area"]').textContent=r.moldArea.toFixed(1).replace('.',',')+' %';properties.querySelector('[data-mold-reading="state"]').textContent=r.state;}
  dibujar(frame,r);
 }
  
 let aLaVista=true;
 if(canvas&&globalThis.IntersectionObserver)new IntersectionObserver(entries=>{aLaVista=entries.at(-1).isIntersecting;if(aLaVista)readings();}).observe(canvas);
 function dibujar(frame,r){
  if(canvas&&aLaVista){
   const ctx=canvas.getContext('2d'),tokens=getComputedStyle(canvas),token=name=>tokens.getPropertyValue(name).trim();
   ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,260,182);
    
   if(r.moldArea>0){
    zonas||=new ImageData(316,316);
    paintMoldZones(model,frame,316,{avance:hexToRgb(token('--espora-relieve-texto-tenue')),esporulada:hexToRgb(token('--espora-color-fungi-dark'))},zonas.data);
    ctx.putImageData(zonas,260-158,182-158);
   }
   ctx.strokeStyle=token('--espora-color-border');ctx.beginPath();ctx.arc(130,91,80,0,Math.PI*2);ctx.stroke();
   if(r.moldArea===0){ctx.fillStyle=token('--espora-relieve-texto-tenue');ctx.textAlign='center';ctx.font='14px "Source Sans 3"';ctx.fillText(r.state,130,96);}
  }
 }
  
  
 function rebuild(){const value=getContamination(),key=JSON.stringify([value.trial,value.conditions,value.interventions,plateLag(),LAST_DAY]);if(key===modelKey)return;modelKey=key;clearTimeout(timer);timer=setTimeout(()=>{if(!reference)return;model=createManagedCompetition(reference,getContamination());readings();onModel();},160);}
 onPlateLag(rebuild);onScenarioChange(rebuild);
 subscribeContamination(value=>{const restart=value.trial!==trial;trial=value.trial;controller?.setConfig(value);rebuild();onChange(value,{restart});});
 fetch(new URL('./data/contamination-reference.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Falta referencia de competencia');return r.json();}).then(value=>{reference=value;model=createManagedCompetition(reference,getContamination());readings();onModel();}).catch(error=>{console.error(error);if(properties)properties.querySelector('[data-mold-reading="state"]').textContent='Sin simulación';});
 return {bind(){const card=root.querySelector('.node[data-id="contamination"] .contamination-experiment');if(!card)return;controller=installContaminationControls(card,{value:getContamination(),onChange:setContamination,getDay:()=>dayAtTime(time),getReading:()=>model&&model.config.trial===getContamination().trial?model.frameAt(dayAtTime(time)).readings:{detected:false,action:'observe',handling:'Preparando ensayo…'}});card.querySelectorAll('details').forEach(settings=>settings.addEventListener('toggle',onResize));requestAnimationFrame(onResize);},update(value){time=value;readings();},getConfig:getContamination,setConfig:setContamination,
   
  getReadings:day=>model?model.frameAt(day===undefined?dayAtTime(time):day).readings:null};
}
