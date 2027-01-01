import {plateDiameterMm} from './plate-scale.js';
import {thermalGradient} from './thermal-palette.js';
import {COLOR_FAMILIES} from './palette.js';
import {thermalBase,thermalCelsius,formatCelsius} from './thermal-base.js';
import {syncNumberControl} from '/espora-prototype/design-system/components/number-control.js';
import {renderVisibilityButton} from '/espora-prototype/design-system/components/visibility.js';
import {renderReading} from '/espora-prototype/design-system/components/reading.js';
import {appearancePanel,bindAppearance} from './layer-appearance.js';
const $=id=>document.getElementById(id);
const icon=name=>`<img src="./assets/figma/${name}.svg" alt="">`;
const eye=(id,label,on=false)=>renderVisibilityButton(id,label,on);
 
const bandNumber=value=>Number.isInteger(value)?String(value):value.toFixed(1).replace('.',',');
const bandLabel=i=>`${bandNumber(thermalBase()+i)}–${bandNumber(thermalBase()+i+1)} °C`;
export const spatialButton=(id,label)=>`<button id="${id}" class="marker-button spatial-button"><span class="spatial-icon">${icon('sector-empty')}</span><span>${label}</span></button>`;
export function visibilityPanel(){return `<details class="section layer-section parts-section" id="section-view"><summary>VER</summary><div class="section-body parts-box">${[['plate','Placa de Petri'],['agar','Agar'],['inoculum','Inóculo'],['mycelium','Micelio'],['drops','Gotas'],['primordia','Primordios']].map(([id,label])=>`<div class="toggle-row"><span>${label}</span>${eye('part-'+id,label.toLowerCase(),true)}</div>`).join('')}<div class="toggle-row"><span>Contaminación</span>${eye('layer-contamination','contaminación',true)}</div></div></details>`;}
const thermalRow=(label,id)=>`<div class="temperature-data-row"><span>${label}</span><output id="${id}">—</output></div>`;
export function temperaturePanel(){return `<details class="section layer-section" id="section-temperature"><summary>TEMPERATURA SUPERFICIAL${eye('layer-temperature','temperatura superficial')}</summary><div class="section-body analysis-body temperature-body">
<details class="temperature-block" open><summary>APARIENCIA</summary><div class="temperature-block-body"><label class="slider-label" for="temperature-opacity">Opacidad</label><div class="temperature-opacity-row"><div class="temperature-stepper"><button id="temperature-opacity-less" aria-label="Reducir opacidad">${icon('minus')}</button><output id="temperature-opacity-value">45%</output><button id="temperature-opacity-more" aria-label="Aumentar opacidad">${icon('plus')}</button></div><input id="temperature-opacity" type="range" min="0" max="100" value="45" aria-label="Opacidad del mapa de calor"></div><div class="temperature-scale-label">Temperatura simulada</div><div class="thermal-scale" style="--thermal-gradient:${thermalGradient}" aria-label="Escala de temperatura simulada"><div></div><span id="temperature-scale-min">24 °C</span><span id="temperature-scale-max">29 °C</span></div></div></details>
<details class="temperature-block" open><summary>LECTURA ESPACIAL</summary><div class="temperature-block-body">${thermalRow('Promedio del agar','temperature-mean')}${thermalRow('Centro','temperature-center')}${thermalRow('Borde','temperature-edge')}${thermalRow('Contraste centro–borde','temperature-contrast')}</div></details>
<details class="temperature-block" open><summary>CONSULTA PUNTUAL</summary><div class="temperature-block-body">${spatialButton('temperature-probe','Marcar sobre la simulación')}<div class="temperature-point" aria-live="polite"><span id="temperature-point">Sin punto seleccionado</span><span id="temperature-point-time"></span></div>${thermalRow('Temperatura local','temperature-local')}${thermalRow('Cambio desde Día 01','temperature-change')}</div></details>
<details class="temperature-distribution"><summary>PERFIL RADIAL Y SUPERFICIE POR BANDA</summary><div class="temperature-profile" id="temperature-profile" aria-label="Perfil radial de temperatura simulada"></div><div class="temperature-band-list" id="temperature-bands" aria-label="Porcentaje de superficie por banda de temperatura simulada"></div></details>
<p class="temperature-note">Temperaturas ilustrativas del modelo para este instante; no son mediciones de la placa.</p></div></details>`;}
 
const MEASURE_LOOK={color:'light',opacity:100,width:1.5,style:'solid'};
export function measurePanel(){return `<details class="section layer-section" id="section-measure"><summary>MEDICIÓN${eye('layer-measure','medición',true)}</summary><div class="section-body analysis-body measure-body">${spatialButton('measure-start','Medir entre dos puntos')}${renderReading('Distancia sobre el agar','Sin medición',{id:'measure-distance'})}<p class="temperature-note">Elegí dos puntos en la placa. Esc cancela la selección.</p><button id="measure-clear" class="marker-button" disabled>Quitar medición</button>${appearancePanel('measure','medición',MEASURE_LOOK)}</div></details>`;}
export function extractionPanel(){return `<details class="section layer-section" id="section-extraction" data-demo-only><summary>ZONAS DE EXTRACCIÓN${eye('layer-extraction','zonas de extracción')}</summary><div class="section-body analysis-body extraction-body">
<p class="module-note">Definí el corte sobre la placa.</p>
<section class="extraction-list-card"><details open><summary>ZONAS EN PLACA <span>· <output id="extraction-count">0</output></span></summary><div id="extraction-list" aria-label="Zonas en placa"></div></details><button id="extraction-add" class="marker-button spatial-button"><span class="spatial-icon">${icon('sector-empty')}</span><span>Nueva zona</span></button></section>
<details class="extraction-config" open><summary>CONFIGURAR CORTE</summary><div class="extraction-config-content"><label class="slider-label">Forma</label><div class="shape-selector" role="group" aria-label="Forma de la zona"><button data-shape="circle" aria-pressed="true">Circular</button><button data-shape="rectangle" aria-pressed="false">Rectangular</button><button data-shape="freehand" aria-pressed="false">Mano alzada</button></div><div id="extraction-dimensions"></div><div class="extraction-measure" id="extraction-measure"></div>
<button id="extraction-place" class="marker-button spatial-button" disabled><span class="spatial-icon">${icon('sector-empty')}</span><span>Reubicar corte en la placa</span></button><button id="extraction-redraw" class="marker-button spatial-button" hidden><span class="spatial-icon">${icon('sector-empty')}</span><span>Redibujar contorno en la placa</span></button><p id="extraction-help" class="tiny-note">Circular: ajustá el diámetro y ubicá el corte sobre la placa.</p></div></details>
<details class="extraction-linked" open><summary>NODO VINCULADO</summary><div class="extraction-linked-content"><a href="/espora-prototype/espora/?node=extraction#map">EXTRACCIÓN 1 ↗</a><p>Este nodo lee el contorno. La extracción se decide desde el mapa.</p></div></details>
<section class="extraction-appearance"><details open><summary>APARIENCIA</summary><div class="slider-label">Color</div><div class="color-selector" role="group" aria-label="Color de la zona seleccionada">${Object.entries(COLOR_FAMILIES).map(([key,{label}])=>`<button class="color-choice zone-color-choice" data-zone-color="${key}" aria-label="${label} para la zona seleccionada" aria-pressed="${key==='cyan'}">${['Active','Inactive','Hover'].map(s=>`<img class="color-${s.toLowerCase()}" src="./assets/figma/${key}${s}.svg" alt="">`).join('')}</button>`).join('')}</div>
<label class="slider-label" for="extraction-opacity">Opacidad</label><div class="slider-row"><div class="stepper"><button id="extraction-opacity-less" aria-label="Reducir opacidad">−</button><output id="extraction-opacity-value">45%</output><button id="extraction-opacity-more" aria-label="Aumentar opacidad">+</button></div><input id="extraction-opacity" type="range" min="0" max="100" value="45" aria-label="Opacidad de la zona seleccionada"></div>
<label class="slider-label" for="extraction-stroke-width">Estilo de trazo</label><div class="style-row"><div class="stepper"><button id="extraction-width-less" aria-label="Reducir grosor">−</button><div class="width-value"><input id="extraction-stroke-width" type="number" min="0.5" max="6" step="0.5" value="1" aria-label="Grosor del contorno">px</div><button id="extraction-width-more" aria-label="Aumentar grosor">+</button></div><select id="extraction-style" aria-label="Estilo del contorno"><option value="solid">Sólido</option><option value="dashed" selected>Punteado</option><option value="pulse">Animado (pulso)</option></select></div></details></section>
</div></details>`;}
export function connectAnalysisUI(api,setEye){
 let zonesKey='',dimensionsKey='',lastSelectedZone;
 for(const part of ['plate','agar','inoculum','mycelium','drops','primordia'])$('part-'+part).onclick=()=>{const on=$('part-'+part).getAttribute('aria-pressed')!=='true';api.setPart(part,on);};
 for(const name of ['temperature','extraction','measure'])$('layer-'+name).onclick=e=>{e.preventDefault();const on=$('layer-'+name).getAttribute('aria-pressed')!=='true';api.analysis.setVisible(name,on);};
 const setTemperatureOpacity=value=>{const percent=Math.max(0,Math.min(100,Number(value)));$('temperature-opacity').value=percent;$('temperature-opacity-value').textContent=percent+'%';$('temperature-opacity').style.setProperty('--progress',percent+'%');api.analysis.setOpacity(percent/100);};
 $('temperature-opacity').oninput=e=>setTemperatureOpacity(e.target.value);
 setTemperatureOpacity($('temperature-opacity').value);
 $('temperature-probe').onclick=()=>api.analysis.pick('temperature');
 $('measure-start').onclick=()=>api.analysis.pick('measure');$('measure-clear').onclick=()=>api.analysis.clearMeasure();
 const aplicar=look=>api.analysis.setMeasureAppearance(look);aplicar(bindAppearance('measure','medición',MEASURE_LOOK,aplicar));
 $('extraction-add').onclick=()=>api.analysis.pick('extraction');
 $('marker-spatial').onclick=()=>api.analysis.pick('front');
  for(const b of document.querySelectorAll('[data-shape]'))b.onclick=()=>api.analysis.setShape(b.dataset.shape);
  $('extraction-dimensions').oninput=e=>{const field=e.target.dataset.dimension,value=e.target.valueAsNumber;if(field&&Number.isFinite(value))api.analysis.setDimensions({[field]:value});};
  $('extraction-add').onclick=()=>api.analysis.pick('extraction');
  $('extraction-place').onclick=()=>api.analysis.pick('move');
  $('extraction-redraw').onclick=()=>api.analysis.pick('redraw');
  for(const b of document.querySelectorAll('[data-zone-color]'))b.onclick=()=>api.analysis.setZoneAppearance({color:COLOR_FAMILIES[b.dataset.zoneColor].bright});
  const setZoneOpacity=value=>api.analysis.setZoneAppearance({opacity:Math.max(0,Math.min(100,Number(value)))});
  $('extraction-opacity').oninput=e=>setZoneOpacity(e.target.value);
  $('extraction-stroke-width').oninput=e=>{const value=e.target.valueAsNumber;if(Number.isFinite(value))api.analysis.setZoneAppearance({strokeWidth:value});};
  $('extraction-style').onchange=e=>api.analysis.setZoneAppearance({style:e.target.value});
 const unsubscribe=api.analysis.subscribe(state=>{
  for(const name of ['temperature','extraction'])setEye('layer-'+name,state[name]);
  const m=state.measure;setEye('layer-measure',m.visible);$('measure-clear').disabled=m.distanceMm===null&&!m.pending;
  $('measure-distance').textContent=m.distanceMm===null?(m.pending?'Elegí el segundo punto':'Sin medición'):m.distanceMm.toFixed(1).replace('.',',')+' mm';
  const t=state.thermal,celsius=v=>formatCelsius(thermalCelsius(v)),delta=v=>(v>=0?'+':'')+(5*v).toFixed(1).replace('.',',')+' °C';
  $('temperature-scale-min').textContent=bandNumber(thermalBase())+' °C';$('temperature-scale-max').textContent=bandNumber(thermalBase()+5)+' °C';
  $('temperature-mean').textContent=celsius(t.mean);$('temperature-center').textContent=celsius(t.center);$('temperature-edge').textContent=celsius(t.edge);
  $('temperature-contrast').textContent=delta(t.center-t.edge);
  $('temperature-point').textContent=t.probe?`●  SECTOR ${t.probe.sector} · r ${t.probe.radiusMm} mm`:'Sin punto seleccionado';
  $('temperature-point-time').textContent=t.probe?t.probe.date:'';
  $('temperature-local').textContent=t.probe?celsius(t.probe.value):'—';
  $('temperature-change').textContent=t.probe?delta(t.probe.value):'—';
  $('front-distance').textContent=state.frontPoint?state.frontPoint.distanceMm===null?'Sin micelio activo':state.frontPoint.distanceMm.toFixed(1).replace('.',',')+' mm':'Sin punto marcado';
  $('temperature-probe').querySelector('.spatial-icon img').src='./assets/figma/sector-'+(t.probe?'selected':'empty')+'.svg';
  $('temperature-profile').innerHTML=t.profile.map((v,i)=>`<div><span>${Math.round(i/(t.profile.length-1)*100)}%</span><i style="--temperature-value:${Math.round(v*100)}%"></i><output>${celsius(v)}</output></div>`).join('');
  $('temperature-bands').innerHTML=t.bands.map((v,i)=>`<div><span>${bandLabel(i)}</span><output>${v}%</output></div>`).join('');
  const nextKey=JSON.stringify([state.zones.map(z=>[z.id,z.type,z.date,z.sector]),state.selected]);
  if(nextKey!==zonesKey){
   zonesKey=nextKey;
   $('extraction-count').textContent=state.zones.length;
   $('extraction-list').innerHTML=state.zones.length?state.zones.map(z=>`<div class="extraction-zone-row"><button data-zone="${z.id}" aria-pressed="${z.id===state.selected}"><span>${z.id}.</span><span>${({circle:'Circular',rectangle:'Rectangular',freehand:'Mano alzada'})[z.type]}</span><small>Sector ${z.sector} · ${z.date}</small></button><button data-remove-zone="${z.id}" aria-label="Quitar zona ${z.id}">×</button></div>`).join(''):'<p class="empty-zone-list">Sin zonas marcadas.</p>';
   for(const b of $('extraction-list').querySelectorAll('[data-zone]'))b.onclick=()=>api.analysis.select(Number(b.dataset.zone));
   for(const b of $('extraction-list').querySelectorAll('[data-remove-zone]'))b.onclick=()=>{api.analysis.select(Number(b.dataset.removeZone));api.analysis.remove();};
  }
  const selected=state.zones.find(z=>z.id===state.selected),shape=selected?.type||state.shape,d=selected||state.dimensions;
  const contextChanged=state.selected!==lastSelectedZone;lastSelectedZone=state.selected;
  for(const b of document.querySelectorAll('[data-shape]'))b.setAttribute('aria-pressed',String(b.dataset.shape===shape));
  const dimensionMarkup=shape==='circle'?`<div class="extraction-dimension-row"><label for="extraction-diameter">Diámetro</label><div class="stepper"><button data-dimension-step="diameter" data-step="-1" aria-label="Reducir diámetro">−</button><input id="extraction-diameter" data-dimension="diameter" type="number" min="4" max="36" step="1" value="${d.diameter}"><span>mm</span><button data-dimension-step="diameter" data-step="1" aria-label="Aumentar diámetro">+</button></div></div>`:shape==='rectangle'?['width','height'].map((key,i)=>`<div class="extraction-dimension-row"><label for="extraction-${key}">${i?'Alto':'Ancho'}</label><div class="stepper"><button data-dimension-step="${key}" data-step="-1" aria-label="Reducir ${i?'alto':'ancho'}">−</button><input id="extraction-${key}" data-dimension="${key}" type="number" min="4" max="40" step="1" value="${d[key]}"><span>mm</span><button data-dimension-step="${key}" data-step="1" aria-label="Aumentar ${i?'alto':'ancho'}">+</button></div></div>`).join(''):'<p class="module-note">Arrastrá para dibujar; el contorno se cierra al soltar.</p>';
  const dimKey=JSON.stringify([shape,state.selected]);
  if(dimKey!==dimensionsKey){dimensionsKey=dimKey;$('extraction-dimensions').innerHTML=dimensionMarkup;for(const b of $('extraction-dimensions').querySelectorAll('[data-dimension-step]'))b.onclick=()=>{const key=b.dataset.dimensionStep,input=$('extraction-'+({diameter:'diameter',width:'width',height:'height'})[key]);api.analysis.setDimensions({[key]:Number(input.value)+Number(b.dataset.step)});};}
  for(const key of ['diameter','width','height']){const input=$('extraction-'+key);if(input&&document.activeElement!==input)input.value=d[key];}
  const area=selected?.areaMm2??(shape==='circle'?Math.PI*(d.diameter/2)**2:d.width*d.height),perimeter=selected?.perimeterMm??(shape==='circle'?Math.PI*d.diameter:2*(d.width+d.height)),areaPercent=area/(Math.PI*(plateDiameterMm()/2)**2)*100;
  $('extraction-measure').innerHTML=shape==='freehand'?`<div><span>Área delimitada</span><output>${selected?selected.areaMm2.toFixed(0)+' mm²':'—'}</output></div><div><span>Perímetro</span><output>${selected?selected.perimeterMm.toFixed(0)+' mm':'—'}</output></div>`:`<div><span>Área prevista</span><output>${area.toFixed(0)} mm² · ${areaPercent.toFixed(1).replace('.',',')} %</output></div>${selected?`<div><span>Perímetro</span><output>${perimeter.toFixed(0)} mm</output></div>`:''}`;
  $('extraction-place').disabled=!selected;$('extraction-redraw').hidden=shape!=='freehand'||!selected;
  $('extraction-help').textContent=selected?(shape==='freehand'?'Mano alzada: podés redibujar el contorno desde la placa.':'Ajustá las dimensiones o reubicá el corte sobre la placa.'):(shape==='circle'?'Circular: ajustá el diámetro y ubicá el corte sobre la placa.':shape==='rectangle'?'Rectangular: ajustá ancho y alto antes de ubicar el corte.':'Mano alzada: dibujá el contorno; se calcularán el área y el perímetro.');
  if(contextChanged||document.activeElement!==$('extraction-opacity'))$('extraction-opacity').value=d.opacity??45;
  $('extraction-opacity-value').textContent=(d.opacity??45)+'%';
  if(contextChanged||document.activeElement!==$('extraction-stroke-width'))$('extraction-stroke-width').value=d.strokeWidth??1;
  syncNumberControl(document,'extraction-opacity',contextChanged);
  syncNumberControl(document,'extraction-stroke-width',contextChanged);
  $('extraction-style').value=d.style??'dashed';
  for(const b of document.querySelectorAll('[data-zone-color]'))b.setAttribute('aria-pressed',String(COLOR_FAMILIES[b.dataset.zoneColor].bright===(d.color??'#009dfe')));
  for(const [id,mode] of [['marker-spatial','front'],['temperature-probe','temperature'],['measure-start','measure'],['extraction-add','extraction'],['extraction-place','move'],['extraction-redraw','redraw']]){const control=$(id);if(control)control.setAttribute('aria-pressed',String(state.picking===mode));}
 });
 return unsubscribe;
}
