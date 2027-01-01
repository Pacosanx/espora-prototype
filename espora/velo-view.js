 
import * as THREE from 'three';
import {buildInspector,setEye} from '/espora-prototype/inspector.js';
import {installViewerExport} from '/espora-prototype/viewer-export.js';
import {MushroomCutaway} from '/espora-prototype/cutaway.js';
import {CutEditor} from '/espora-prototype/cut-editor.js';
import {Ribbons} from '/espora-prototype/demo-overlays.js';
import {COLOR_FAMILIES,PALETTE} from '/espora-prototype/palette.js';
import {visibleOpacity} from '/espora-prototype/velo-engine/model.js';
import {bindNamedMarker} from '/espora-prototype/design-system/components/named-marker.js';
import {renderVisibilityButton} from '/espora-prototype/design-system/components/visibility.js';
import {instalarCamaraVisor} from '/espora-prototype/design-system/components/camara-visor.js';
import {desarrollo,etiquetaHora,lecturaEn,instanteDe,HORAS} from '/espora-prototype/mapa-nodos/velo-model.js';
import {veloAmbiente,veloFieldsIniciales} from '/espora-prototype/mapa-nodos/velo-project.js';
import {renderReading} from '/espora-prototype/design-system/components/reading.js';
const d=document,$=id=>d.getElementById(id),emit=(type,detail={})=>parent.postMessage({source:'espora-velo',type,...detail},location.origin);
const stage=$('stage'),legacy=d.createElement('div');legacy.hidden=true;legacy.style.display='none';
 
const old=[...d.body.children].filter(el=>el.tagName!=='SCRIPT'&&el.tagName!=='TEMPLATE');
d.body.append(legacy);d.body.append(stage);for(const el of old)if(el!==stage)legacy.append(el);
for(const link of [...d.querySelectorAll('link[rel=stylesheet]')])if(link.href.includes('/espora-prototype/velo-engine/style.css'))link.remove();
await Promise.all(['inspector.css','figma-layout.css','viewer-shell.css','viewer-grid.css','viewer-export.css','espora/system.css','espora/embedded.css','cut-editor.css'].map(file=>new Promise(resolve=>{const link=d.createElement('link');link.rel='stylesheet';link.href='/espora-prototype/'+file;link.onload=resolve;link.onerror=resolve;d.head.append(link);})));
d.documentElement.classList.add('espora-embedded');
const authored=new DOMParser().parseFromString(await(await fetch('/espora-prototype/mushroom.html')).text(),'text/html');
for(const selector of ['.viewer-top-windows','.viewport-footer','#viewport-annotations','#pick-hint','#inspector-root'])d.body.append(d.importNode(authored.querySelector(selector),true));
for(const el of d.querySelectorAll('.viewer-top-windows [src]'))el.src=new URL(el.getAttribute('src'),location.origin+'/espora-prototype/').href;
const chip=d.querySelector('.viewer-input-node');chip.querySelector('.viewer-node-name').lastChild.textContent='Seta 1';chip.setAttribute('aria-label','Seta 1 · Abrir mapa de nodos');chip.dataset.origin='vn-seta';
const origin=(id,name='Seta 1')=>'<div class="module-datum"><span>Nodo de origen</span><button class="module-origin" data-origin="'+id+'">'+name+' <img src="/espora-prototype/assets/figma/bookmark.svg" width="24" height="24" alt=""></button></div>';
buildInspector({title:'SETA 1',subtitle:'Análisis individual · Phallus indusiatus',timeline:false,modules:[{label:'LECTURA',modules:[
 {label:'AMBIENTE',open:true,html:origin('vn-fruiting','Fructificación 1')+[['Temperatura','temperature'],['Humedad relativa','humidity'],['Luz','light'],['CO₂','co2'],['Velocidad de desarrollo','rate']].map(([name,id])=>renderReading(name,'—',{id:'velo-env-'+id})).join('')},
 {label:'PROPIEDADES',open:true,readings:[['Especie',null,'Phallus indusiatus'],['Identificador',null,'VN-07'],['Origen',null,'Huevo / cuerpo fructífero']]},
 {label:'MORFOLOGÍA',open:true,html:origin('vn-seta')+['Altura total|height','Diámetro de sombrero|capWidth','Longitud de tallo|stemHeight','Ancho del velo|width'].map(row=>{const [name,id]=row.split('|');return renderReading(name,'—',{id:'velo-module-'+id});}).join('')},
 {label:'DESARROLLO',open:true,readings:[['Estadio','velo-module-stage'],['Hora','velo-module-time'],['Desarrollo','velo-module-growth'],['Siguiente hito','velo-module-next']]},
 {label:'MARCADORES VINCULADOS',html:'<div id="module-markers" class="module-marker-list">Sin marcadores</div>'}
]}]});
function assets(){for(const el of d.querySelectorAll('#inspector-root img[src^="./"]'))el.src=new URL(el.getAttribute('src'),location.origin+'/espora-prototype/').href;}
assets();
const parts=[['sombrero','Sombrero y gleba',2],['pie','Pie',1],['velo','Velo / indusio',3],['volva','Volva',0]];
for(const select of d.querySelectorAll('.part-select'))select.innerHTML=parts.map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('');
const nativeRows=d.querySelector('.parts-box');
for(const row of [...nativeRows.querySelectorAll('.toggle-row')])row.remove();
for(const [id,name]of parts){const row=d.createElement('div');row.className='toggle-row';row.innerHTML='<span>'+name+'</span>'+renderVisibilityButton('part-'+id,name,true);nativeRows.append(row);}
 
{const section=$('layer-spores').closest('details.section');section.querySelector('summary').firstChild.textContent='GLEBA';
 for(const el of [...section.querySelectorAll('.style-row')]){el.previousElementSibling?.remove();el.remove();}
 for(const el of [...section.querySelectorAll('.section-body>.subsection')].filter(el=>el.querySelector('summary').textContent.trim()==='VER'))el.remove();
 const medidas=section.querySelector('.measure-parameters'),marcador=medidas.lastElementChild;section.querySelector('.part-heading').textContent='SOMBRERO';
 const dato=(nombre,id)=>`<div class="datum"><span>${nombre}</span><output id="${id}">—</output></div>`;medidas.innerHTML=dato('Superficie con gleba','gleba-area')+dato('Parte del sombrero','gleba-parte')+'<p class="module-note">Medido sobre el modelo. No simula cómo se pierde la gleba.</p>';medidas.append(marcador);
 setEye('layer-spores',false);$('layer-spores').setAttribute('aria-label','Mostrar gleba');$('layer-spores').title='Mostrar gleba';}
const comparedInput=$('comparison-day');comparedInput.previousSibling.textContent='Hora ';comparedInput.min='0';comparedInput.max=String(HORAS);comparedInput.step='.1';comparedInput.value='0';$('comparison-time').hidden=true;
const fmt=v=>v.toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1});
let api;while(!window.esporaVelo?.ready)await new Promise(r=>setTimeout(r,100));api=window.esporaVelo;
api.renderer.setClearColor(0x040506,0);
let part='sombrero',compared=0,picking=null,lastGeometry='';
const enabled={morph:false,comparison:false,bounds:false,dimensions:false,frame:false,camera:false};
const current=new Ribbons(PALETTE.green),previous=new Ribbons(PALETTE.cyan),bounds=new Ribbons(PALETTE.white);
for(const line of [current,previous,bounds])api.scene.add(line);
 
const gleba=(()=>{const r=api.manifest.ranges.find(r=>r.id==='sombrero'),index=api.geometry.index.array,c=api.geometry.attributes.color.array,oliva=v=>c[v*3+2]<c[v*3]*.55,ids=[],todos=[];
 for(let k=r.start;k<r.start+r.count;k+=3){const t=[index[k],index[k+1],index[k+2]];todos.push(...t);if(t.every(oliva))ids.push(...t);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',api.geometry.attributes.position);geometry.setIndex(ids);
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:COLOR_FAMILIES.pink.bright,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 mesh.frustumCulled=false;mesh.renderOrder=3;mesh.visible=false;api.scene.add(mesh);
 const suma=(lista,p)=>{const a=new THREE.Vector3(),b=new THREE.Vector3(),e=new THREE.Vector3();let total=0;for(let k=0;k<lista.length;k+=3){a.fromArray(p,lista[k]*3);b.fromArray(p,lista[k+1]*3).sub(a);e.fromArray(p,lista[k+2]*3).sub(a);total+=b.cross(e).length()/2;}return total*(api.manifest.mmPerUnit/10)**2;};
 return {mesh,activa:false,medir:p=>({area:suma(ids,p),total:suma(todos,p)})};})();
const point=new THREE.Mesh(new THREE.SphereGeometry(.014,12,8),new THREE.MeshBasicMaterial({color:PALETTE.green,depthTest:false}));point.renderOrder=8;point.visible=false;api.scene.add(point);
let sectorVertex=null;const chartCache=new Map();
const box=(p,id)=>{const b=new THREE.Box3(),v=new THREE.Vector3();for(const r of api.manifest.ranges){if(id&&r.id!==id)continue;if(visibleOpacity(r.id,api.growth)<.01)continue;for(let k=r.vertexStart*3;k<(r.vertexStart+r.vertexCount)*3;k+=3)b.expandByPoint(v.fromArray(p,k));}return b;};
const partBox=(p,id,t)=>{if(visibleOpacity(id,t)<.01)return new THREE.Box3();const r=api.manifest.ranges.find(r=>r.id===id),b=new THREE.Box3(),v=new THREE.Vector3();for(let k=r.vertexStart*3;k<(r.vertexStart+r.vertexCount)*3;k+=3)b.expandByPoint(v.fromArray(p,k));return b;};
function edges(b){if(b.isEmpty())return [];const a=b.min,c=b.max,pts=[[a.x,a.y,a.z],[c.x,a.y,a.z],[c.x,c.y,a.z],[a.x,c.y,a.z],[a.x,a.y,c.z],[c.x,a.y,c.z],[c.x,c.y,c.z],[a.x,c.y,c.z]];return [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].flatMap(([i,j])=>[...pts[i],...pts[j]]);}
function contour(p,id,t){const b=partBox(p,id,t);if(b.isEmpty())return [];const z=(b.min.z+b.max.z)/2,r=api.manifest.ranges.find(r=>r.id===id),indices=api.geometry.index.array,result=[];for(let k=r.start;k<r.start+r.count;k+=3){const hit=[];for(let j=0;j<3;j++){const a=indices[k+j]*3,c=indices[k+(j+1)%3]*3,za=p[a+2],zc=p[c+2];if((za<z)!==(zc<z)){const u=(z-za)/(zc-za);hit.push(p[a]+(p[c]-p[a])*u,p[a+1]+(p[c+1]-p[a+1])*u,z);}}if(hit.length===6)result.push(...hit);}return result;}
 
const velocidad=()=>api.respuesta?.velocidad??1,retraso=()=>api.respuesta?.retraso??0,instante=()=>api.instante??instanteDe(api.growth,velocidad(),retraso())??1,desarrolloEn=t=>desarrollo(t,velocidad(),retraso());
function compareInstant(){const mode=$('comparison-mode').value,t=instante();if(mode==='previous')return Math.max(0,t-1/HORAS);if(mode==='next')return Math.min(1,t+1/HORAS);if(mode==='start')return 0;if(mode.startsWith('marker:'))return Number($('comparison-mode').selectedOptions[0]?.dataset.time)||0;return Math.max(0,Math.min(1,Number(comparedInput.value)/HORAS));}
function primary(p,t){const size=partBox(p,part,t).getSize(new THREE.Vector3());return (part==='pie'?size.z:Math.max(size.x,size.y))*api.manifest.mmPerUnit;}
 
let volvaPorDesarrollo=null;
function valoresPorHora(id){
 const r=api.respuesta||{velocidad:1},clave={pie:'pie',sombrero:'sombrero',velo:'ancho'}[id],tiempos=Array.from({length:49},(_,i)=>i/48);
 if(clave)return tiempos.map(time=>({time,value:lecturaEn(time,r,api.readingSeries)[clave]}));
 volvaPorDesarrollo||=api.manifest.keys.map((t,i)=>primary(api.frames[i],t));
 return tiempos.map(time=>({time,value:volvaPorDesarrollo[Math.round(desarrolloEn(time)*(volvaPorDesarrollo.length-1))]*(api.respuesta?.escala??1)}));
}
function refresh(){
 api.readings();const p=api.geometry.attributes.position.array,t=api.growth,ahora=instante(),comparado=compareInstant();compared=desarrolloEn(comparado);
 const lectura=lecturaEn(ahora,api.respuesta||{velocidad:1},api.readingSeries),reading={height:lectura.altura,capWidth:lectura.sombrero,stemHeight:lectura.pie,width:lectura.ancho};
 for(const key of ['height','capWidth','stemHeight','width'])$('velo-module-'+key).textContent=fmt(reading[key])+' mm';
 $('velo-module-stage').textContent=lectura.etapa.label;$('velo-module-time').textContent=$('current-time').textContent=etiquetaHora(ahora);$('velo-module-growth').textContent=Math.round(t*100)+' %';
 $('velo-module-next').textContent=lectura.proximo?lectura.proximo.hito+' · '+etiquetaHora(lectura.proximo.time):'Ninguno, velo desplegado';
 const hayGleba=visibleOpacity('sombrero',t)>.01;gleba.mesh.visible=gleba.activa&&hayGleba&&api.layers[2];
 if(hayGleba){const g=gleba.medir(p);$('gleba-area').textContent=fmt(g.area)+' cm²';$('gleba-parte').textContent=Math.round(g.area/g.total*100)+' %';}else for(const id of ['gleba-area','gleba-parte'])$(id).textContent='Sin asomar';
 const b=partBox(p,part,t),size=b.getSize(new THREE.Vector3()).multiplyScalar(api.manifest.mmPerUnit);
 $('measure-primary-label').textContent=part==='pie'?'Longitud de tallo':part==='velo'?'Ancho del velo':part==='volva'?'Ancho de la volva':'Diámetro de sombrero';
 $('measure-secondary-label').textContent=part==='pie'?'Diámetro del pie':'Altura de la parte';
 $('measure-primary').textContent=fmt(primary(p,t))+' mm';$('measure-secondary').textContent=fmt(part==='pie'?Math.max(size.x,size.y):size.z)+' mm';$('measure-height').textContent=fmt(reading.height)+' mm';
 d.querySelectorAll('.selected-part-name').forEach(el=>el.textContent=parts.find(row=>row[0]===part)[1].toUpperCase());
 const old=api.positionsAt(compared);const cambio=primary(p,t)-primary(old,compared);$('comparison-delta').textContent=(cambio>=0?'+':'−')+fmt(Math.abs(cambio))+' mm';
 const selected=parts.find(row=>row[0]===part)[2],visible=api.layers[selected];
 const key=[t,compared,part,enabled.morph,enabled.comparison,enabled.bounds].join(':');
 if(lastGeometry!==key){lastGeometry=key;current.setSegments((enabled.morph||enabled.comparison)?contour(p,part,t):[]);previous.setSegments(enabled.comparison?contour(old,part,compared):[]);bounds.setSegments(enabled.bounds||enabled.dimensions?edges(box(p)):[]);}
 current.visible=visible&&(enabled.morph||enabled.comparison)&&$('comparison-current').getAttribute('aria-pressed')==='true';previous.visible=visible&&enabled.comparison&&$('comparison-previous').getAttribute('aria-pressed')==='true';bounds.visible=enabled.bounds||enabled.dimensions;
 if(!chartCache.has(part))chartCache.set(part,valoresPorHora(part));const values=chartCache.get(part),max=Math.max(1,...values.map(v=>v.value));
 $('growth-chart').innerHTML='<path d="'+values.map((v,i)=>(i?'L':'M')+(v.time*300)+','+(106-v.value/max*100)).join(' ')+'" fill="none" stroke="'+PALETTE.cyan+'" stroke-width="1.5"/>'+[ahora,comparado].map((u,i)=>'<path d="M'+u*300+' 4V108" stroke="'+(i?PALETTE.cyan:PALETTE.green)+'" stroke-width="1" stroke-dasharray="'+(i?'3 3':'')+'"/>').join('');
 point.visible=sectorVertex!==null&&(enabled.morph||enabled.comparison)&&visible;if(sectorVertex!==null)point.position.fromArray(p,sectorVertex*3);
 $('viewport-annotations').replaceChildren();
 if(enabled.dimensions){const label=d.createElement('div');label.className='annotation';label.textContent=fmt(reading.height)+' mm · '+fmt(reading.width)+' mm';label.style.left='35%';label.style.top='85%';$('viewport-annotations').append(label);}
 if(enabled.frame||enabled.camera){const label=d.createElement('div');label.className='annotation muted';label.textContent=[enabled.frame?'Fotograma '+Math.round(t*60)+' / 60':null,enabled.camera?'Cámara '+api.camera.position.toArray().map(v=>v.toFixed(2).replace('.',',')).join(' · '):null].filter(Boolean).join(' · ');label.style.left='35%';label.style.top='90%';$('viewport-annotations').append(label);}
}
for(const [id,key]of [['layer-morph','morph'],['layer-comparison','comparison'],['layer-bounds','bounds'],['layer-dimensions','dimensions'],['layer-frame','frame'],['layer-camera','camera']])$(id).onclick=e=>{e.preventDefault();enabled[key]=!enabled[key];setEye(id,enabled[key]);assets();lastGeometry='';refresh();};
for(const [id,,index]of parts)$('part-'+id).onclick=()=>{const on=!api.layers[index];api.setLayer(index,on);setEye('part-'+id,on);assets();refresh();};
for(const button of d.querySelectorAll('[data-render-mode]')){button.setAttribute('aria-pressed',String(button.dataset.renderMode==='surface'));button.onclick=()=>{api.setMode(button.dataset.renderMode);for(const b of d.querySelectorAll('[data-render-mode]'))b.setAttribute('aria-pressed',String(b===button));refresh();};}
for(const select of d.querySelectorAll('.part-select'))select.onchange=()=>{part=select.value;for(const s of d.querySelectorAll('.part-select'))s.value=part;sectorVertex=null;refresh();};
for(const id of ['comparison-mode','comparison-day'])$(id).addEventListener('change',refresh);
for(const id of ['comparison-current','comparison-previous'])$(id).onclick=()=>{setEye(id,$(id).getAttribute('aria-pressed')!=='true');assets();refresh();};
for(const layer of ['morph','comparison']){
 const line=layer==='morph'?current:previous;
 const style=()=>{const opacity=Number($(layer+'-opacity').value),width=Number($(layer+'-width').value);$(layer+'-opacity-value').textContent=opacity+'%';$(layer+'-width-value').textContent=width+'px';line.style(opacity/100,width,$(layer+'-style').value);};
 for(const suffix of ['opacity','width','style'])$(layer+'-'+suffix).addEventListener('input',style);style();
 for(const b of d.querySelectorAll('[data-layer="'+layer+'"][data-color]'))b.onclick=()=>{line.material.uniforms.tint.value.set(COLOR_FAMILIES[b.dataset.color].bright);for(const other of d.querySelectorAll('[data-layer="'+layer+'"][data-color]'))other.setAttribute('aria-pressed',String(other===b));};
 $('sector-'+layer).onclick=()=>{picking=picking===layer?null:layer;api.orbit.enabled=!picking;$('pick-hint').hidden=!picking;d.body.classList.toggle('picking',Boolean(picking));$('sector-'+layer).setAttribute('aria-pressed',String(Boolean(picking)));};
 bindNamedMarker(d,'marker-'+layer,label=>emit('marker',{label:label||parts.find(p=>p[0]===part)[1]+' · '+etiquetaHora(instante())}));
}
 
let deFrenteAlCorte=false;
function frameCurrent(minimo=0){const b=box(api.positionsAt(api.growth));if(b.isEmpty())return;const size=b.getSize(new THREE.Vector3()).length(),lado=Math.max(size,Number(minimo)||0),fit=lado/2/Math.sin(api.camera.fov*Math.PI/360)*1.32;b.getCenter(api.orbit.target);api.camera.position.copy(api.orbit.target).add(new THREE.Vector3(...(deFrenteAlCorte?[4,1.5,1.1]:[2.2,4,1.25])).setLength(Math.max(api.orbit.minDistance,Math.min(api.orbit.maxDistance,fit/Math.min(1,api.camera.aspect)))));api.orbit.update();}
const camara=instalarCamaraVisor({camera:api.camera,orbit:api.orbit,canvas:api.renderer.domElement,encuadrar:frameCurrent,nombre:'Seta en 3D'});
 
 
let sigue=true;const entero=box(api.positionsAt(1)).getSize(new THREE.Vector3()).length();
const seguir=()=>{if(sigue)frameCurrent(entero*.5);};
for(const tipo of ['pointerdown','wheel','keydown'])api.renderer.domElement.addEventListener(tipo,e=>{if(tipo!=='keydown'||e.key!=='Tab')sigue=false;},{capture:true,passive:true});
camara.barra.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.camara;if(a)sigue=a==='encuadrar';});
window.addEventListener('velo-update',seguir);window.addEventListener('resize',seguir);seguir();
 
$('layer-spores').onclick=e=>{e.preventDefault();e.stopPropagation();gleba.activa=!gleba.activa;setEye('layer-spores',gleba.activa);assets();refresh();};
$('spores-opacity').addEventListener('input',()=>{const v=Number($('spores-opacity').value);$('spores-opacity-value').textContent=v+'%';gleba.mesh.material.opacity=v/100;});
for(const b of d.querySelectorAll('[data-layer="spores"][data-color]'))b.onclick=()=>{gleba.mesh.material.color.set(COLOR_FAMILIES[b.dataset.color].bright);for(const other of d.querySelectorAll('[data-layer="spores"][data-color]'))other.setAttribute('aria-pressed',String(other===b));};
bindNamedMarker(d,'marker-spores',label=>emit('marker',{label:label||'Gleba · '+etiquetaHora(instante())}));
 
const rangoDe=id=>api.manifest.ranges.find(r=>r.id===id),pieFinal=rangoDe('pie'),adulto=api.frames.at(-1);
const cuello=(()=>{const ids=Array.from({length:pieFinal.vertexCount},(_,i)=>pieFinal.vertexStart+i),z=ids.map(i=>adulto[i*3+2]),alto=Math.max(...z),bajo=Math.min(...z);return ids.filter((_,i)=>{const u=(z[i]-bajo)/(alto-bajo);return u>.84&&u<.9;});})();
api.renderer.localClippingEnabled=true;
const corte=new MushroomCutaway(api.scene,{index:api.geometry.index,groups:[{...rangoDe('sombrero'),materialIndex:0},{...pieFinal,materialIndex:1}]},cuello);api.setCorte(corte);
let editorCorte=null;
const setCorte=on=>{deFrenteAlCorte=on;corte.setEnabled(on,[...api.materialesDeCorte(),gleba.mesh.material]);if(!on)editorCorte?.edit(false);setEye('view-cutaway',on);assets();api.redibujar();refresh();seguir();};
editorCorte=new CutEditor({scene:api.scene,camera:api.camera,orbit:api.orbit,canvas:api.renderer.domElement,stage,cutaway:corte,pause:()=>emit('pause'),setEnabled:setCorte,changed:()=>{api.redibujar();refresh();},beforeEdit:()=>{if(picking)$('sector-'+picking).click();},marker:(label,cut)=>emit('marker',{label:label==='Corte · Seta'?label+' · '+etiquetaHora(instante()):label,cut:{...cut,scope:'velo'}})});
$('view-cutaway').onclick=e=>{e.preventDefault();e.stopPropagation();setCorte(!corte.enabled);};
const ray=new THREE.Raycaster();
api.renderer.domElement.addEventListener('pointerdown',e=>{if(!picking)return;const rect=api.renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),api.camera);const hit=ray.intersectObject(api.surface).find(h=>api.layers[h.face.materialIndex]&&visibleOpacity(api.manifest.parts[h.face.materialIndex],api.growth)>.01);if(!hit)return;sectorVertex=hit.face.a;part=api.manifest.parts[hit.face.materialIndex];d.querySelectorAll('.part-select').forEach(s=>s.value=part);const status=$('sector-value-'+picking);status.hidden=false;status.textContent=parts.find(p=>p[0]===part)[1]+' · sector seleccionado';$('sector-'+picking).setAttribute('aria-pressed','false');picking=null;api.orbit.enabled=true;$('pick-hint').hidden=true;d.body.classList.remove('picking');refresh();});
d.addEventListener('keydown',e=>{if(e.key==='Escape'&&picking){picking=null;api.orbit.enabled=true;$('pick-hint').hidden=true;d.body.classList.remove('picking');}if(e.target.closest?.('input,select,textarea,button,a,summary,[role=combobox],[role=option]'))return;if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();emit('play');}if(e.code==='Home'&&!e.target.matches?.('.connection-drag-scroll')){e.preventDefault();e.stopImmediatePropagation();emit('time',{time:0});}},true);
d.addEventListener('click',e=>{const target=e.target.closest('.module-origin,.viewer-input-node,.viewer-navigation a');if(target){e.preventDefault();emit('map',{nodeId:target.dataset.origin||'vn-seta'});}});
const exporter=installViewerExport({name:'VN-07',capture:()=>{return editorCorte.gizmo.capture(()=>{api.renderer.render(api.scene,api.camera);return api.renderer.domElement;});}});exporter.enable();
window.addEventListener('velo-update',refresh);api.orbit.addEventListener('change',()=>{if(enabled.camera)refresh();});
function animate(time){for(const line of [current,previous,bounds])line.frame(time/1000,stage.clientWidth,stage.clientHeight);editorCorte.frame(api.growth,stage.clientWidth,stage.clientHeight);requestAnimationFrame(animate);}requestAnimationFrame(animate);
refresh();
 
let ejemplar=1;const aviso=d.createElement('p');aviso.className='module-note';aviso.hidden=true;$('velo-module-stage').closest('.module-body').append(aviso);
function setEjemplar(numero){
 const {escala=1,retraso:horas=0}=api.respuesta||{};if(numero!==ejemplar){ejemplar=numero;sectorVertex=null;lastGeometry='';}
 d.querySelector('.inspector-heading h1').textContent='SETA '+numero;aviso.hidden=numero===1;
 aviso.textContent=numero===1?'':`Esta seta va ${horas.toLocaleString('es-AR')} h por detrás de la Seta 1 y mide el ${Math.round(escala*100)} %. Los dos datos son simulados.`;
}
window.esporaVeloInspector={setEjemplar,get ejemplar(){return ejemplar;},restoreCut:state=>editorCorte.restore(state),getState:()=>({part,compared,enabled:{...enabled},sectorVertex}),setEnvironment(fields=veloFieldsIniciales(),links){const a=veloAmbiente(fields,links),valor=(v,unidad)=>v===undefined?'Sin conectar':v.toLocaleString('es-AR')+' '+unidad;for(const [key,unidad]of [['temperature','°C'],['humidity','%'],['light','lx'],['co2','ppm']])$('velo-env-'+key).textContent=valor(a[key],unidad);$('velo-env-rate').textContent=(api.respuesta?.velocidad??1).toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2})+' ×';chartCache.clear();lastGeometry='';}};
window.dispatchEvent(new Event('velo-inspector-ready'));

