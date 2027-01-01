 
 
 
import * as THREE from 'three';
import {buildInspector,setEye} from '../inspector.js';
import {installViewerExport} from '../viewer-export.js';
import {CutEditor} from '../cut-editor.js';
import {Ribbons} from '../demo-overlays.js';
import {PALETTE} from '../palette.js';
import {renderReading} from '/espora-prototype/design-system/components/reading.js';
import {renderVisibilityButton} from '/espora-prototype/design-system/components/visibility.js';
import {instalarCamaraVisor} from '/espora-prototype/design-system/components/camara-visor.js';
import {viajarCamara} from '/espora-prototype/design-system/components/viaje-camara.js';
import {mostrarFallo} from '/espora-prototype/design-system/components/fallo-visor.js';
import {HORAS,etiquetaHora,lecturaEn,desarrollo,MAX_MODELADOS} from '/espora-prototype/mapa-nodos/velo-model.js';
import {veloAmbiente,veloConjunto,veloConjuntoEn,veloFieldsIniciales,veloLinks} from '/espora-prototype/mapa-nodos/velo-project.js';

const $=id=>document.getElementById(id),d=document;
const fmt=(n,p=1)=>Number.isFinite(n)?n.toLocaleString('es-AR',{maximumFractionDigits:p,minimumFractionDigits:p}):'—',mm=n=>Number.isFinite(n)?fmt(n)+' mm':'—';
const emit=(type,detail={})=>parent!==window&&parent.postMessage({source:'espora-velo',type,...detail},location.origin);
const toggle=(id,label,on=false)=>`<div class="toggle-row"><span>${label}</span>${renderVisibilityButton(id,label,on)}</div>`;
const datum=(label,id)=>`<div class="datum"><span>${label}</span><output id="${id}">—</output></div>`;
const lectura=(label,id,valor='—')=>renderReading(label,valor,{id});
const origen=(id,nombre)=>`<div class="module-datum"><span>Nodo de origen</span><button class="module-origin" data-origin="${id}" data-node-id="${id}">${nombre} <img src="/espora-prototype/assets/figma/bookmark.svg" width="24" height="24" alt=""></button></div>`;
const SIMULADO='Cada seta es el mismo modelo VN-07 con un retraso y un tamaño simulados; la Seta 1 es la del resto del proyecto. Nada fue medido.';

buildInspector({title:'FRUCTIFICACIÓN 1',subtitle:'Conjunto de setas · Phallus indusiatus',timeline:false});
d.querySelector('.inspector').setAttribute('aria-label','Inspector del conjunto de velo de novia');
const corteSeccion=d.querySelector('.cutaway-section');
$('layers-panel').innerHTML=`<div class="help-box"><h2 class="box-heading">Ayudas</h2>${toggle('whole-bounds','Límites de objeto')}${toggle('whole-dimensions','Dimensiones de objeto')}${toggle('whole-frame','Tiempos de fotograma')}${toggle('whole-camera','Info de cámara')}</div>
<details class="section parts-section" open><summary>VER</summary><div class="section-body parts-box"><div class="whole-render-modes" aria-label="Representación del conjunto"><button type="button" data-whole-mode="surface" aria-pressed="true">Geometría</button><button type="button" data-whole-mode="wireframe" aria-pressed="false">Malla metálica</button></div>${toggle('ver-suelo','Suelo',true)}${toggle('ver-sustrato','Sustrato',true)}${toggle('ver-micelio','Micelio',true)}${toggle('ver-setas','Setas',true)}<details class="subsection"><summary>PARTES DE LAS SETAS</summary>${[['sombrero','Sombrero y gleba'],['pie','Pie'],['velo','Velo / indusio'],['volva','Volva']].map(([id,n])=>toggle('parte-'+id,n,true)).join('')}</details></div></details>
<details class="section" open><summary>SETAS</summary><div class="section-body"><p class="volume-hint">Seleccioná una seta en la vista o en el listado para consultar su detalle.</p><div id="lista-setas" class="lista-setas" role="group" aria-label="Setas del conjunto"></div><div id="selection-status" class="substrate-status">Sin selección</div><div class="substrate-readings" id="medidas-elegida" hidden>${datum('Altura total','elegida-altura')}${datum('Longitud de tallo','elegida-pie')}${datum('Diámetro de sombrero','elegida-sombrero')}${datum('Ancho del velo','elegida-ancho')}${datum('Siguiente hito','elegida-hito')}</div><button type="button" id="analyze-specimen" class="specimen-action" disabled>Analizar seta individual</button></div></details>
<details class="section"><summary>ANÁLISIS DEL CONJUNTO</summary><div class="section-body substrate-readings">${datum('Setas emergidas','conjunto-emergidas')}${datum('Con el velo desplegado','conjunto-desplegadas')}${datum('Altura media','conjunto-altura')}${datum('Entre la más baja y la más alta','conjunto-rango')}${datum('Ancho medio del velo','conjunto-ancho')}<p class="volume-hint">Promedios de las setas que ya emergieron en este instante.</p></div></details>
<details class="section"><summary>COMPARACIÓN DE CRECIMIENTO</summary><div class="section-body"><div class="datum"><span>Actual</span><output id="comparison-current-time"></output></div><div class="field-row"><label for="comparison-mode">Punto comparado</label><select id="comparison-mode"><option value="specific">Momento específico</option></select></div><div class="date-row"><label for="comparison-hour">Hora</label><input id="comparison-hour" type="number" min="0" max="${HORAS}" step="0.5" value="12"></div>${datum('Setas emergidas · actual','comparada-ahora')}${datum('Setas emergidas · comparadas','comparada-antes')}<div class="datum"><span id="comparada-nombre">Altura media</span><output id="comparada-altura">—</output></div>${datum('Diferencia de altura','comparada-diferencia')}<svg id="whole-chart" class="whole-chart" viewBox="0 0 300 96" role="img" aria-label="Altura de cada seta e instantes comparados"></svg><p class="volume-hint">Altura de cada seta a lo largo de las 24 h. No modifica el cultivo.</p></div></details>`;
$('layers-panel').append(corteSeccion);
$('layers-panel').insertAdjacentHTML('beforeend','<button type="button" class="whole-focus" id="whole-focus">Encuadrar el conjunto</button>');
const seccion=(titulo,cuerpo,abierta=true)=>`<details class="section module-section" ${abierta?'open':''}><summary>${titulo}</summary><div class="module-body substrate-readings">${cuerpo}</div></details>`;
$('modules-panel').innerHTML='<p class="module-category">LECTURA</p>'
 +seccion('CONJUNTO',origen('vn-fruiting','Fructificación 1')+lectura('Setas del cultivo','modulo-total')+lectura('Emergidas','modulo-emergidas')+lectura('Con el velo desplegado','modulo-desplegadas')+lectura('Hora','modulo-hora')+`<p class="module-note" id="nota-cantidad"></p><p class="module-note">${SIMULADO}</p>`)
 +seccion('SUSTRATO',origen('vn-substrate','Sustrato 1')+lectura('Material','cultivo-material')+lectura('Cantidad','cultivo-cantidad')+lectura('Volumen','cultivo-volumen')+lectura('Largo × ancho','cultivo-lados')+lectura('Altura del bloque','cultivo-altura'))
 +seccion('CAPA DE SUELO',origen('vn-soil','Suelo 1')+lectura('Material','suelo-material')+lectura('Cantidad','suelo-cantidad')+lectura('Espesor','suelo-espesor')+'<p class="module-note">La superficie sale de la cantidad y el espesor de suelo, y la altura, del sustrato. Las densidades son simuladas.</p>')
 +seccion('AMBIENTE',origen('vn-fruiting','Fructificación 1')+lectura('Temperatura','ambiente-temperature')+lectura('Humedad relativa','ambiente-humidity')+lectura('Luz','ambiente-light')+lectura('CO₂','ambiente-co2')+lectura('Velocidad de desarrollo','ambiente-velocidad'))
 +seccion('CEPA Y TRAZABILIDAD',origen('vn-strain','Cepa')+lectura('Especie','cepa-especie')+lectura('Cultivo','cepa-codigo')+lectura('Origen','cepa-origen','Sustrato 1 → Fructificación 1 → Primordio 1'))
 +seccion('MARCADORES VINCULADOS','<div id="module-markers" class="substrate-marker-list">Sin marcadores.</div>',false);
for(const el of d.querySelectorAll('#inspector-root img[src^="./"]'))el.src=new URL(el.getAttribute('src'),location.origin+'/').href;

let tiempo=1,campos=veloFieldsIniciales(),enlaces=veloLinks,conjunto=veloConjunto(campos,enlaces),estado=null,escena=null,corte=null,editor=null,elegida=null,firma='',medidasLinea=null,cajaAyuda=null,dirigida=false;
const ayudas={bounds:false,dimensions:false,frame:false,camera:false};
const anotacion=d.createElement('div');anotacion.className='whole-diagnostics';d.body.append(anotacion);
const muestras=()=>escena?.muestras;
const visibles=()=>estado.lista.slice(0,MAX_MODELADOS);
const media=(lista,k)=>lista.length?lista.reduce((s,e)=>s+(e.lectura[k]||0),0)/lista.length:NaN;
const emergidas=e=>e.lista.filter(x=>x.lectura.growth>=.25-1e-9);

 
function escribirNodos(){
 const c=conjunto.cultivo,a=veloAmbiente(campos,enlaces),valor=(v,u)=>v===undefined?'Sin conectar':v.toLocaleString('es-AR')+' '+u;
 $('modulo-total').textContent=String(conjunto.total);
 $('nota-cantidad').textContent=(conjunto.total>MAX_MODELADOS?`La vista dibuja ${MAX_MODELADOS} de las ${conjunto.total}. `:'')+'La cantidad sale de las setas por kilo de la Cepa, el sustrato, la temperatura y la humedad.';
 $('cultivo-material').textContent=c.tipo||'Sin conectar';$('cultivo-cantidad').textContent=c.sustratoKg===null?'Sin dato, se toma 1 kg':c.sustratoKg.toLocaleString('es-AR')+' kg';$('cultivo-volumen').textContent=fmt(c.litros)+' L';
 $('cultivo-lados').textContent=fmt(c.largo)+' × '+fmt(c.ancho)+' cm';$('cultivo-altura').textContent=fmt(c.alturaSustrato)+' cm';
 $('suelo-material').textContent=c.suelo||'Sin capa de suelo';$('suelo-cantidad').textContent=c.suelo?c.sueloKg.toLocaleString('es-AR')+' kg':'—';$('suelo-espesor').textContent=c.suelo?fmt(c.espesorSuelo)+' cm':'—';
 for(const [k,u] of [['temperature','°C'],['humidity','%'],['light','lx'],['co2','ppm']])$('ambiente-'+k).textContent=valor(a[k],u);
 $('ambiente-velocidad').textContent=fmt(conjunto.ejemplares[0]?.respuesta.velocidad??1,2)+' ×';
 $('cepa-especie').textContent=campos['vn-strain-strain-species']||'—';$('cepa-codigo').textContent=campos['vn-strain-strain-name']||'VN-07';
 const sinSuelo=!c.suelo;$('ver-suelo').disabled=sinSuelo;$('ver-suelo').closest('.toggle-row').classList.toggle('absent',sinSuelo);
 $('lista-setas').innerHTML=conjunto.ejemplares.slice(0,MAX_MODELADOS).map((e,i)=>`<button type="button" data-seta="${i}" aria-pressed="${elegida===i}"><b>${e.nombre}</b><span></span><output></output></button>`).join('');
}
function escribirHora(){
 estado=veloConjuntoEn(tiempo,conjunto,muestras());const hora=etiquetaHora(tiempo),de=n=>`${n} of ${conjunto.total}`,fuera=emergidas(estado);
 $('crop-phase').textContent=estado.desplegados===conjunto.total?(conjunto.total===1?'Velo desplegado':'Todas con el velo desplegado'):!estado.emergidos?'Huevos':`${de(estado.emergidos)} setas emergidas`;
 $('modulo-emergidas').textContent=$('conjunto-emergidas').textContent=de(estado.emergidos);$('modulo-desplegadas').textContent=$('conjunto-desplegadas').textContent=de(estado.desplegados);$('modulo-hora').textContent=hora;
 $('conjunto-altura').textContent=mm(media(fuera,'altura'));$('conjunto-ancho').textContent=mm(media(fuera,'ancho'));
 const alturas=fuera.map(e=>e.lectura.altura).filter(Number.isFinite);$('conjunto-rango').textContent=alturas.length?fmt(Math.min(...alturas))+' – '+mm(Math.max(...alturas)):'—';
 for(const [i,b] of [...$('lista-setas').children].entries()){const l=estado.lista[i].lectura;b.children[1].textContent=l.etapa.label;b.children[2].textContent=mm(l.altura);}
 escribirElegida();if($('whole-chart').closest('details').open)escribirComparacion();
 d.body.dataset.projectTime=String(tiempo);
}
function escribirElegida(){
 const e=elegida===null?null:estado?.lista[elegida];$('analyze-specimen').disabled=!e||!escena;$('medidas-elegida').hidden=!e;
 $('selection-status').textContent=e?`${e.nombre} · ${e.lectura.etapa.label} · ${etiquetaHora(tiempo)}`:'Sin selección';
 for(const b of $('lista-setas').children)b.setAttribute('aria-pressed',String(Number(b.dataset.seta)===elegida));
 d.body.dataset.selectedSpecimen=elegida===null?'':String(elegida);if(!e)return;
 for(const [id,k] of [['altura','altura'],['pie','pie'],['sombrero','sombrero'],['ancho','ancho']])$('elegida-'+id).textContent=mm(e.lectura[k]);
 $('elegida-hito').textContent=e.lectura.proximo?e.lectura.proximo.hito+' · '+etiquetaHora(e.lectura.proximo.time):'Ninguno, velo desplegado';
}
let curvas='',curvasFirma='';
function escribirComparacion(){
 const modo=$('comparison-mode').value,comparado=Math.max(0,Math.min(1,modo==='specific'?Number($('comparison-hour').value)/HORAS:Number($('comparison-mode').selectedOptions[0]?.dataset.time)||0));
 const antes=veloConjuntoEn(comparado,conjunto,muestras()),altura=e=>elegida===null?media(e.lista,'altura'):e.lista[elegida]?.lectura.altura,a=altura(estado),b=altura(antes),dif=a-b;
 $('comparison-hour').closest('.date-row').hidden=modo!=='specific';$('comparison-current-time').textContent=etiquetaHora(tiempo);$('comparada-ahora').textContent=`${estado.emergidos} of ${conjunto.total}`;$('comparada-antes').textContent=`${antes.emergidos} of ${conjunto.total}`;
 $('comparada-nombre').textContent=elegida===null?'Altura media':'Altura de '+estado.lista[elegida].nombre;$('comparada-altura').textContent=mm(a);$('comparada-diferencia').textContent=Number.isFinite(dif)?(dif>=0?'+':'−')+mm(Math.abs(dif)):'—';
 const clave=firma+elegida+!!muestras();
 if(clave!==curvasFirma&&muestras()){curvasFirma=clave;const filas=conjunto.ejemplares.slice(0,MAX_MODELADOS).map(e=>Array.from({length:49},(_,i)=>lecturaEn(i/48,e.respuesta,muestras()).altura)),max=Math.max(...filas.flat(),1);
  curvas=filas.map((f,i)=>`<path d="${f.map((v,j)=>`${j?'L':'M'}${(j*6.25).toFixed(1)},${(90-v/max*82).toFixed(1)}`).join(' ')}" fill="none" stroke="${i===elegida?PALETTE.green:'#d2dcdc'}" stroke-opacity="${elegida===null||i===elegida?1:.35}" stroke-width="1.5"/>`).join('');}
 $('whole-chart').innerHTML=curvas+`<path d="M${tiempo*300} 4V92" stroke="${PALETTE.green}"/><path d="M${comparado*300} 4V92" stroke="${PALETTE.cyan}" stroke-dasharray="3 3"/>`;
}
function elegir(i){elegida=i===null||i===''||!conjunto.ejemplares[i]||i>=MAX_MODELADOS?null:Number(i);escena?.elegir(elegida);escribirElegida();escribirComparacion();}
function aplicar(){if(!escena)return;escena.setDesarrollo(conjunto.ejemplares.map(e=>desarrollo(tiempo,e.respuesta.velocidad,e.respuesta.retraso)));}
function setNodos(fields,links){
 const nueva=JSON.stringify([veloConjunto(fields,links),veloAmbiente(fields,links),fields['vn-strain-strain-species'],fields['vn-strain-strain-name']]);if(nueva===firma)return;firma=nueva;
 campos=fields;enlaces=links;conjunto=veloConjunto(fields,links);if(elegida!==null&&elegida>=conjunto.ejemplares.length)elegida=null;escribirNodos();
 if(escena){escena.setEjemplares(conjunto.ejemplares,conjunto.cultivo);aplicar();if(corte)rehacerCorte();if(!dirigida)escena.encuadrar({final:true});medir();}
}
function setEstado({time=tiempo,fields=campos,links=enlaces}={}){tiempo=Math.max(0,Math.min(1,time));setNodos(fields||veloFieldsIniciales(),links||veloLinks);aplicar();escribirHora();}
function medir(){if(!medidasLinea)return;const b=escena.limites(),{min,max}=b;medidasLinea.setSegments([min.x,max.y,min.z,max.x,max.y,min.z,max.x,max.y,min.z,max.x,max.y,max.z,max.x,min.y,min.z,max.x,max.y,min.z]);cajaAyuda.box.copy(b);}
const pausa=()=>emit('pause');
const marcador=(label,cut)=>emit('marker',{label:label||'Conjunto · '+etiquetaHora(tiempo),cut});
function rehacerCorte(){const pose={...corte.pose},on=corte.enabled;const nuevo=new corte.constructor(escena);for(const k of ['source','bounds','anchor'])corte[k]=nuevo[k];corte.enabled=on;corte.setPose(pose);}

$('lista-setas').onclick=e=>{const b=e.target.closest('[data-seta]');if(b){const i=Number(b.dataset.seta);elegir(elegida===i?null:i);}};
$('analyze-specimen').onclick=()=>{if(elegida===null)return;pausa();if(parent!==window)emit('analyze-specimen',{specimen:elegida+1,time:tiempo});else location.href='/espora-prototype/espora/#velo-seta';};
for(const id of ['comparison-mode','comparison-hour'])$(id).oninput=$(id).onchange=escribirComparacion;
$('whole-chart').closest('details').addEventListener('toggle',()=>estado&&escribirComparacion());
for(const [id,capa] of [['ver-suelo','suelo'],['ver-sustrato','sustrato'],['ver-micelio','micelio'],['ver-setas','setas']])$(id).onclick=()=>{if(!escena)return;escena.capas[capa]=!escena.capas[capa];setEye(id,escena.capas[capa]);escena.ver();};
for(const [id,parte] of [['volva',0],['pie',1],['sombrero',2],['velo',3]])$('parte-'+id).onclick=()=>{if(!escena)return;const p=escena.capas.partes;p[parte]=!p[parte];setEye('parte-'+id,p[parte]);escena.ver();};
for(const b of d.querySelectorAll('[data-whole-mode]'))b.onclick=()=>{escena?.setModo(b.dataset.wholeMode);for(const o of d.querySelectorAll('[data-whole-mode]'))o.setAttribute('aria-pressed',String(o===b));};
for(const k of Object.keys(ayudas))$('whole-'+k).onclick=()=>{ayudas[k]=!ayudas[k];setEye('whole-'+k,ayudas[k]);escena?.redibujar();};
d.addEventListener('keydown',e=>{if(e.target.closest?.('input,select,textarea,button,a,summary,[role=combobox],[role=option]'))return;if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();emit('play');}if(e.code==='Home'&&!e.target.matches?.('.connection-drag-scroll')){e.preventDefault();e.stopImmediatePropagation();emit('time',{time:0});}},true);
const exportar=installViewerExport({name:'VN-07-group',capture:()=>editor.gizmo.capture(()=>{escena.dibujar(true);return escena.renderer.domElement;})});
escribirNodos();firma='';escribirHora();

window.veloSetas={setEstado,select:elegir,get selected(){return elegida;},get ready(){return !!escena;},get readingSeries(){return muestras();},get time(){return tiempo;},lecturas:()=>estado,get escena(){return escena;},
 captureNodePreview:()=>({time:tiempo,image:escena.capturar()}),restoreCut:state=>editor?.restore(state),get cut(){return editor?.snapshot();}};
try{
 const {crearEscena}=await import('./escena.js'),{CorteConjunto}=await import('./corte.js');
  
 let prestados=null;try{prestados=parent!==window?parent.EsporaWorkspace?.modeloVelo?.()||null:null;}catch{}
 const nueva=await crearEscena({stage:$('stage'),prestados,avance:u=>{$('loading').textContent=`Preparando el conjunto… ${Math.round(u*100)} %`;}});
 escena=nueva;const {scene,camera,orbit,renderer}=escena;
 escena.setEjemplares(conjunto.ejemplares,conjunto.cultivo);aplicar();
 corte=new CorteConjunto(escena);
 const setCorte=on=>{corte.setEnabled(on);setEye('view-cutaway',on);if(!on)editor.edit(false);escena.redibujar();};
 editor=new CutEditor({scene,camera,orbit,canvas:renderer.domElement,stage:$('stage'),cutaway:corte,pause:pausa,setEnabled:setCorte,changed:()=>escena.redibujar(),beforeEdit(){},marker:(label,cut)=>marcador(label,{...cut,scope:'velo-conjunto'}),markerLabel:'Corte · Conjunto'});
 $('view-cutaway').onclick=e=>{e.preventDefault();e.stopPropagation();pausa();setCorte(!corte.enabled);};
 cajaAyuda=new THREE.Box3Helper(new THREE.Box3(),0xd2dcdc);cajaAyuda.visible=false;scene.add(cajaAyuda);medidasLinea=new Ribbons(PALETTE.green);medidasLinea.visible=false;scene.add(medidasLinea);
  
 const encuadrar=()=>{dirigida=false;escena.encuadrar({final:true});};encuadrar();
 $('whole-focus').onclick=()=>viajarCamara(camera,orbit,encuadrar);
 instalarCamaraVisor({camera,orbit,canvas:renderer.domElement,encuadrar,nombre:'Conjunto de velo de novia en 3D'});
 new ResizeObserver(()=>{if(!dirigida&&$('stage').clientWidth)escena.encuadrar({final:true});}).observe($('stage'));
 let abajo=null;for(const tipo of ['pointerdown','wheel'])renderer.domElement.addEventListener(tipo,()=>{dirigida=true;},{capture:true,passive:true});
 renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===0)abajo=[e.clientX,e.clientY];});
 renderer.domElement.addEventListener('pointerup',e=>{const p=abajo;abajo=null;if(!p||Math.hypot(e.clientX-p[0],e.clientY-p[1])>5||editor.gizmo.editing||!escena.capas.setas)return;const i=escena.setaEn(e.clientX,e.clientY);if(i===null)return;elegir(i);$('tab-layers').click();const s=$('lista-setas').closest('details');s.open=true;$('analyze-specimen').scrollIntoView({block:'nearest',behavior:'smooth'});});
 let medido='';
 renderer.setAnimationLoop(t=>{
  if(window.esporaActive===false)return;
  const w=$('stage').clientWidth,h=$('stage').clientHeight,conCorte=corte.enabled||editor.gizmo.editing;editor.frame(1,w,h);
  cajaAyuda.visible=ayudas.bounds;medidasLinea.visible=ayudas.dimensions;medidasLinea.frame(0,w,h);medidasLinea.style(.6,1,'solid');
  if(ayudas.bounds||ayudas.dimensions){const k=firma+tiempo;if(k!==medido){medido=k;medir();}}
  if(ayudas.dimensions||ayudas.frame||ayudas.camera){const s=cajaAyuda.box.getSize(new THREE.Vector3());anotacion.textContent=[ayudas.dimensions?s.toArray().map(v=>fmt(v*100,0)).join(' × ')+' mm':null,ayudas.frame?'Time '+etiquetaHora(tiempo):null,ayudas.camera?'Camera '+camera.position.toArray().map(v=>fmt(v,2)).join(' · '):null].filter(Boolean).join('   ');}else anotacion.textContent='';
  escena.dibujar(conCorte);
 });
 exportar.enable();$('loading').hidden=true;escribirHora();d.body.dataset.ready='true';window.dispatchEvent(new Event('velo-setas-ready'));
}catch(error){mostrarFallo($('loading'),error,'el conjunto');throw error;}
