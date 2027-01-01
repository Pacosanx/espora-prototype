import {renderProjectMinimap} from './project-minimap.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mostrarFallo} from '/espora-prototype/design-system/components/fallo-visor.js';
import {SparkRenderer,SplatMesh} from '@sparkjsdev/spark';

const $=id=>document.getElementById(id), viewport=$('viewport');
const groups=[
 {id:'edodes-tronco',name:'Lentinula edodes',anchor:[1.20603,.09602,.99291],label:[.154,.215],count:1,eye:[2.02,.64,.20],target:[1.3,.16,1.15],fov:48,detailDistance:.95,layer:5,region:{center:[1.32,.15,1.2],radius:[.48,.32,.48]}},
 {id:'edodes-roble',name:'Lentinula edodes',anchor:[.05339,.49148,.80171],label:[.558,.151],count:1,eye:[.70,.75,-.45],target:[.05339,.49148,.80171],fov:48,detailDistance:.95,layer:1,region:{center:[.07,.5,.8],radius:[.3,.43,.23]}},
 {id:'edodes-rojas',name:'Lentinula edodes',anchor:[1.87,.12,-.3],label:[.137,.452],count:3,frame:30},
 {id:'chlorophyllum',name:'Chlorophyllum molybdites',anchor:[1.033,.228,-.033],label:[.252,.87],count:5,eye:[1.38,1,-1.42],fov:27,target:[.79,.12,-.40]},
 {id:'coprinus',name:'Coprinus comatus',anchor:[-1.17358,-.03923,-1.14520],label:[.783,.642],count:1,eye:[0,.8,-2.45],target:[-1.22,-.02,-.95],fov:45,detailDistance:1.25,layer:3,region:{center:[-1.3,.03,-.7],radius:[.6,.4,1.3]}},
 {id:'pleurotus',name:'Pleurotus ostreatus',anchor:[-.385,.09,.9],label:[.709,.27],count:1,frame:240}
];
const chlorophyllum=[
 {anchor:[1.033,.228,-.033],label:[.165,.53]},
 {anchor:[.832,.067,.424],label:[.462,.18]},
 {anchor:[.886,.139,-.344],label:[.643,.33]},
 {anchor:[.830,.112,-.478],label:[.76,.48]},
 {anchor:[.721,.051,-1.052],label:[.734,.86]}
];
const redAnchors=[[1.758,.14,-.334],[2.001,.135,-.354],[1.865,.14,-.183]];
const instances=g=>Array.from({length:g.count},(_,i)=>({id:g.id+'-'+(i+1),group:g,number:String(i+1).padStart(3,'0'),anchor:g.id==='chlorophyllum'?chlorophyllum[i].anchor:g.id==='edodes-rojas'?redAnchors[i]:g.anchor,label:g.id==='chlorophyllum'?chlorophyllum[i].label:[[.25,.32],[.58,.24],[.66,.66]][i%3]}));
const projects=groups.flatMap(instances);
const speciesNumbers=new Map();
for(const p of projects){const n=(speciesNumbers.get(p.group.name)||0)+1;speciesNumbers.set(p.group.name,n);p.listName=p.group.name+' '+String(n).padStart(3,'0');}
const listProjects=[...projects.filter(p=>p.group.id==='chlorophyllum'),...projects.filter(p=>p.group.id==='coprinus'),...projects.filter(p=>p.group.id.startsWith('edodes')), ...projects.filter(p=>p.group.id==='pleurotus')];
for(const [i,p] of listProjects.entries()){p.listState=['En seguimiento','En seguimiento','Archivado','En seguimiento','En seguimiento','Archivado','Listo','En seguimiento','En seguimiento','Archivado','Listo','Listo'][i];p.records=[1,6,5,4,2,3,8,5,4,3,2,12][i];p.modified=['Hoy · 10:42','Ayer · 18:20','15 sep · 17:11','Hoy · 09:14','Ayer · 16:30','12 sep · 11:04','18 sep · 16:05','18 sep · 09:32','17 sep · 14:48','16 sep · 12:20','15 sep · 10:15','16 sep · 14:18'][i];}
listProjects.unshift({id:'velo-vn07',code:'VN-07',kind:'study',listName:'Velo de novia / VN-07',group:{id:'velo',name:'Phallus indusiatus'},number:'001',listState:'En seguimiento',records:61,modified:'6 oct · V07',route:'Sustrato → huevo → seta',graph:{nodes:[],links:[]},nodes:{fungi:[],environment:[],tools:[]}});
 
{const p=projects.find(p=>p.group.id==='pleurotus');Object.assign(p,{code:'PO-W-2024',listName:'Cultivo experimental / PO-W-2024',listState:'En seguimiento'});listProjects.splice(listProjects.indexOf(p),1);listProjects.unshift(p);}
 
import('../mapa-nodos/velo-project.js').then(({veloResumen})=>{
 const p=listProjects.find(x=>x.code==='VN-07'),graph=veloResumen(),de=type=>graph.nodes.filter(n=>n.type===type).map(n=>[n.title,n.detail]);
 p.graph=graph;p.nodes={fungi:de('green'),environment:de('pink'),tools:de('cyan')};
 if(previewProject===p){renderMicelioNodes(p);buildGraph(p);}
}).catch(()=>{});
const recorrido=p=>p.route||(p.group.id==='chlorophyllum'&&p.number!=='001'?'Placa → spawn → seta':'Placa → extracción → spawn → seta');
for(const p of listProjects)p.route=recorrido(p);
let previewProject=null,previewManifest=null,previewMesh=null,previewRequest=0;
const previewCache=new Map();
   
  const plateAssets=['89696','po-c-2024-piloto','le-c-2023-piloto','he-w-2022-piloto','gl-c-2025-piloto','cc-w-2024-piloto','pp-c-2023-piloto','pd-c-2025-piloto','po-w-2021-piloto','le-w-2020-piloto','he-c-2024-piloto','gl-w-2019-piloto','f6461','d48f8','89696','e91b2','ff7e2','db71c','5386a','5386a','5386a','5386a','5386a','5386a'];
const micelioRecords=[
 ['Pleurotus ostreatus','PO-W-2024',29,'En seguimiento'],
 ['Pleurotus ostreatus','PO-C-2024',24,'Listo'],
 ['Lentinula edodes','LE-C-2023',18,'En seguimiento'],
 ['Hericium erinaceus','HE-W-2022',27,'Listo'],
 ['Ganoderma lucidum','GL-C-2025',21,'En seguimiento'],
 ['Coprinus comatus','CC-W-2024',16,'Archivado'],
 ['Pleurotus pulmonarius','PP-C-2023',23,'En seguimiento'],
 ['Pleurotus djamor','PD-C-2025',19,'Listo'],
 ['Pleurotus ostreatus','PO-W-2021',28,'Archivado'],
 ['Lentinula edodes','LE-W-2020',22,'En seguimiento'],
 ['Hericium erinaceus','HE-C-2024',25,'Listo'],
 ['Ganoderma lucidum','GL-W-2019',29,'Archivado'],
 ['Coprinus comatus','CC-C-2022',14,'En seguimiento'],
 ['Grifola frondosa','GF-W-2021',26,'Listo'],
 ['Trametes versicolor','TV-W-2023',20,'Archivado'],
 ['Pleurotus citrinopileatus','PC-C-2026',17,'En seguimiento'],
 ['Pleurotus ostreatus','PO-C-2022',28,'Listo'],
 ['Lentinula edodes','LE-C-2026',13,'En seguimiento'],
 ['Hericium erinaceus','HE-W-2020',29,'Archivado'],
 ['Ganoderma lucidum','GL-C-2023',24,'Listo'],
 ['Coprinus comatus','CC-W-2021',12,'En seguimiento'],
 ['Grifola frondosa','GF-C-2024',22,'Archivado'],
 ['Trametes versicolor','TV-W-2020',27,'Listo'],
 ['Pleurotus pulmonarius','PP-W-2022',15,'En seguimiento']
];
const inspectorSets=[
 {fungi:[['Placa de Petri','Agar nutritivo'],['Cepa','PO-C-2024'],['Micelio','T2 · Día 24'],['Frente','46 mm']],environment:[['Temperatura','24 °C'],['Humedad','72 %'],['Fotoperíodo','12/12 h']],tools:[['Sensor','30 min'],['Cámara','6 h']]},
 {fungi:[['Placa de Petri','Extracto de malta'],['Cepa','LE-C-2023'],['Micelio','T1 · Día 18']],environment:[['Temperatura','22 °C'],['Humedad','78 %']],tools:[['Termohigrómetro','60 min'],['Balanza','g'],['Cámara','12 h']]},
 {fungi:[['Muestra','Haya · H22'],['Placa de Petri','Agar nutritivo'],['Cepa','HE-W-2022'],['Micelio','T1 · Día 27']],environment:[['Temperatura','20 °C'],['Humedad','80 %'],['Luz','Indirecta'],['Ventilación','Periódica']],tools:[['Termohigrómetro','60 min'],['Cámara','12 h']]}
];
  const micelioProjects=micelioRecords.map(([species,code,day,state],i)=>{const kind=code.includes('-W-')?'silvestre':'cultivada',number=String(i+1).padStart(3,'0'),reference=i===0;return{id:'micelio-'+(i+1),kind:'micelio',group:{id:reference?'pleurotus':'micelio-'+species.toLocaleLowerCase().replaceAll(' ','-'),name:species},number,code,day,listName:species+' '+code,image:reference?'./assets/micelio/po-w-2024-claro.png':'./assets/micelio/'+plateAssets[i]+'.png',designMeta:code+'  /  Día '+day,listState:state,records:reference?5:Math.max(2,Math.ceil(day/4)),modified:reference?'Día 5':'Día '+day,route:'Placa → micelio',cultureKind:kind};});
for(let i=1;i<micelioProjects.length;i++){
 const p=micelioProjects[i],specific=inspectorSets[i-1];
 if(specific){p.nodes=specific;continue;}
 const species=p.group.name,code=p.code,day=p.day;
 p.nodes={fungi:[['Placa de Petri',p.group.name==='Lentinula edodes'?'Extracto de malta':'Agar nutritivo'],['Cepa',code],['Micelio','Día '+day]],environment:[['Temperatura',(19+i%6)+' °C'],['Humedad',(65+(i*7)%21)+' %'],...(i%2?[['Fotoperíodo','12/12 h']]:[])],tools:[['Sensor','60 min'],...(i%3?[['Cámara','12 h']]:[])]};
 if(i%4===0)p.nodes.fungi.push(['Frente','Día '+day]);
 if(i%5===0)p.nodes.tools.push(['Balanza','g']);
}
let collection='setas',galleryLimit=12,micelioSelection=micelioProjects[0];
const referenceCategoryMarkup=$('inspector').querySelector('.categories').innerHTML;
const currentProjects=()=>collection==='micelio'?micelioProjects:listProjects;
$('library-count').textContent=(micelioProjects.length+listProjects.length)+' proyectos';
const projectName=p=>p.listName||projects.find(item=>item.id===p.id)?.listName||p.group.name+' '+p.number;
let renderer,camera,scene,orbit,manifest,activeGroup=null,selected=null,transition=null,labels=[],isList=false,ready=false;
const meshes=[],projected=new THREE.Vector3(),mouse=new THREE.Vector2(),ray=new THREE.Raycaster();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 
const gardenLift=height=>height*80/936;
function notify(title,body){$('notice-title').textContent=title;$('notice-body').textContent=body;$('notice').showModal();}
function fail(e){mostrarFallo($('loading'),e,'el jardín');}
function resize(){if(!renderer)return;const host=isList?$('list-preview'):viewport,w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;
  
 if(selected&&!isList){const panel=$('inspector').getBoundingClientRect();camera.setViewOffset(w,h,(w-panel.left)/2,0,w,h);}
 else if(collection==='setas'&&!activeGroup&&!isList)camera.setViewOffset(w,h,0,gardenLift(h),w,h);
 else camera.clearViewOffset();
 camera.updateProjectionMatrix();}
 
 
const gardenCenter=[.2,.15,.4];
function pose(frame){const p=manifest.poses.find(p=>p.frame===frame);return{eye:frame===0?p.position.map((v,i)=>gardenCenter[i]+(v-gardenCenter[i])*1.12):p.position,target:frame===0?gardenCenter:p.target,fov:frame===0?40:p.fov};}
function moveTo(p,instant=false){
 transition={from:camera.position.clone(),to:new THREE.Vector3(...p.eye),fromTarget:orbit.target.clone(),toTarget:new THREE.Vector3(...p.target),fromFov:camera.fov,toFov:p.fov,start:performance.now(),duration:instant||reduced?0:1050};
}
function groupPose(g){return g.frame!=null?pose(g.frame):{eye:g.eye,target:g.target||g.anchor,fov:g.fov};}
function updateCrumbs(){
 $('crumb-garden').textContent='Vista del jardín';
 $('crumb-group-wrap').hidden=!activeGroup;$('crumb-group').textContent=activeGroup?.name||'';
 $('crumb-item').hidden=!selected;$('crumb-item').textContent=selected?'/ '+(selected.code||projectName(selected).slice(-3)):'';
}
function showGarden(){if(collection==='micelio'){showGallery();return;}if(!ready)return;activeGroup=null;selected=null;$('inspector').hidden=true;document.body.dataset.view='garden';setList(false);moveTo(pose(0));updateCrumbs();makeLabels();}
function showGroup(g){if(!ready)return;activeGroup=g;selected=null;$('inspector').hidden=true;document.body.dataset.view='group';setList(false);moveTo(groupPose(g));updateCrumbs();makeLabels();}
function selectProject(p){
 if(!ready)return;activeGroup=p.group;selected=p;setList(false);document.body.dataset.view='detail';
 $('project-title').textContent=projectName(p);buildGraph(p);$('strain').textContent=p.group.name;$('inspector').hidden=false;
 if(p.group.detailDistance){
  const base=groupPose(p.group),target=new THREE.Vector3(...p.anchor);
  const direction=new THREE.Vector3(...base.eye).sub(new THREE.Vector3(...base.target)).normalize();
  moveTo({eye:target.clone().addScaledVector(direction,p.group.detailDistance).toArray(),target:target.toArray(),fov:48});
  updateCrumbs();makeLabels();return;
 }
 const base=groupPose(p.group),target=new THREE.Vector3(...p.anchor);
 const direction=new THREE.Vector3(...base.eye).sub(new THREE.Vector3(...base.target)).normalize();
 direction.y=Math.min(direction.y,.27);direction.normalize();
 const distance=p.group.id==='chlorophyllum'? (p.number==='001'?.36:.27):p.group.id==='edodes-rojas'?.48:.58;
 const eye=target.clone().addScaledVector(direction,distance);eye.y=target.y+.025;
 const right=new THREE.Vector3().crossVectors(camera.up,direction).normalize();
 const framing=target.clone().addScaledVector(right,.075);framing.y-=.10;
 moveTo({eye:eye.toArray(),target:framing.toArray(),fov:48});updateCrumbs();makeLabels();
}
function back(){if(collection==='micelio'){if(isList)showGallery();else{$('inspector').hidden=true;micelioSelection=null;renderGallery();}return;}if(isList)showGarden();else if(selected)showGroup(activeGroup);else showGarden();}
function switchCollection(next){
 ++previewRequest;if(previewMesh)previewMesh.visible=false;previewProject=null;collection=next;document.body.dataset.collection=next;activeGroup=null;selected=null;
 for(const kind of ['setas','micelio']){$(kind).classList.toggle('active',kind===next);$(kind).setAttribute('aria-pressed',String(kind===next));}
 $('garden').textContent=next==='micelio'?'Galería':'Jardín 3D';$('home').setAttribute('aria-label',next==='micelio'?'Volver a la galería':'Volver al jardín');viewport.setAttribute('aria-label',next==='micelio'?'Biblioteca de micelio':'Jardín tridimensional navegable');
 $('search').value='';$('status-filter').value='';populateSpecies();if(next==='micelio')showGallery();else{$('inspector').querySelector('.categories').innerHTML=referenceCategoryMarkup;$('graph-content').replaceChildren();buildGraph();$('graph').setAttribute('aria-label','Vista ilustrativa del recorrido de nodos');setList(false);document.body.dataset.view='garden';showGarden();}
}
function populateSpecies(){const filter=$('species-filter');filter.replaceChildren(new Option('Todas las especies',''));for(const name of new Set(currentProjects().map(p=>p.group.name)))filter.add(new Option(name,name));}
function showGallery(){setList(false);document.body.dataset.view='gallery';$('micelio-gallery').hidden=false;$('crumb-garden').textContent='Vista de la galería';$('crumb-group-wrap').hidden=true;$('crumb-item').hidden=true;renderGallery();if(micelioSelection)inspectMicelio(micelioSelection);}
 
function buildMicelioMinimap(p){renderProjectMinimap(document.getElementById('graph-content'),p);}
function renderMicelioNodes(p){
 const groups=[['NODOS FUNGI','fungi'],['NODOS AMBIENTE','environment'],['NODOS HERRAMIENTA','tools']],categories=$('inspector').querySelector('.categories');categories.replaceChildren();
 for(const [label,key] of groups){const nodes=p.nodes[key],details=document.createElement('details');details.open=key==='fungi';const summary=document.createElement('summary');const closed=document.createElement('img');closed.className='closed';closed.src='./assets/79097.svg';closed.alt='';const opened=document.createElement('img');opened.className='opened';opened.src='./assets/a0853.svg';opened.alt='';const type=document.createTextNode(label+' '),count=document.createElement('span');count.textContent='·  '+nodes.length;summary.append(closed,opened,type,count);details.append(summary);for(const [name,value] of nodes){const row=document.createElement('div');row.className='row';const title=document.createElement('span');title.textContent=name;const detail=document.createElement('small');detail.textContent=value;row.append(title,detail);details.append(row);}categories.append(details);}
}
function inspectMicelio(p){
 micelioSelection=p;$('project-title').textContent=p.listName;if($('strain'))$('strain').textContent=p.group.name;$('inspector').hidden=false;
 if(p.id==='micelio-1'){$('inspector').querySelector('.categories').innerHTML=referenceCategoryMarkup;if($('strain'))$('strain').textContent='PO-W-2024 · Pleurotus ostreatus';$('graph-content').replaceChildren();buildGraph();$('graph').setAttribute('aria-label','Vista ilustrativa del recorrido de nodos');}
 else{renderMicelioNodes(p);buildMicelioMinimap(p);$('graph').setAttribute('aria-label','Minimapa de nodos de '+p.listName);}
 for(const card of $('micelio-cards').children){card.classList.toggle('selected',card.dataset.project===p.id);card.setAttribute('aria-pressed',String(card.dataset.project===p.id));}
}
function renderGallery(){
 const found=micelioProjects.filter(p=>matches(p.listName)),root=$('micelio-cards');root.replaceChildren();
 for(const p of found.slice(0,galleryLimit)){const card=document.createElement('button');card.className='micelio-card';card.classList.toggle('abierto',EsporaDemo.codigoAbierto(p.code));card.dataset.project=p.id;card.setAttribute('aria-label',p.listName+' · Día '+p.day);card.setAttribute('aria-pressed',String(p.id===micelioSelection?.id));card.classList.toggle('selected',p.id===micelioSelection?.id);const frame=document.createElement('span');frame.className='plate-frame';const image=document.createElement('img');image.src=p.image;image.alt='Placa de micelio de '+p.group.name;image.loading='lazy';frame.append(image);const info=document.createElement('span');info.className='plate-info';const title=document.createElement('strong');title.textContent=p.group.name;const meta=document.createElement('small');meta.textContent=p.designMeta;info.append(title,meta);card.append(frame,info);card.onclick=()=>inspectMicelio(p);if(conMapa(p)){info.append(mapTag());card.ondblclick=()=>openMap(p);}root.append(card);}
 $('gallery-empty').hidden=!!found.length;$('gallery-more').hidden=found.length<=galleryLimit;
 $('inspector').hidden=!micelioSelection||!found.some(p=>p.id===micelioSelection.id);
}
function setList(on){
 if(on&&!ready&&collection==='setas')return;
 isList=on;document.body.dataset.plateDetail='false';document.body.dataset.list=String(on);$('list-panel').hidden=!on;$('list').classList.toggle('active',on);$('garden').classList.toggle('active',!on);$('list').setAttribute('aria-pressed',String(on));$('garden').setAttribute('aria-pressed',String(!on));
 if(renderer)(on?$('preview-scene'):$('scene')).append(renderer.domElement);
 $('micelio-gallery').hidden=on||collection!=='micelio';$('plate-preview').hidden=collection!=='micelio';$('preview-scene').hidden=collection==='micelio';ayudaPrevia(collection==='micelio');
 for(const mesh of meshes)mesh.visible=!on&&collection==='setas';
 if(on){document.body.dataset.view='list';for(const details of $('inspector').querySelectorAll('details'))details.open=false;renderList();}else{++previewRequest;previewProject=null;if(previewMesh)previewMesh.visible=false;$('inspector').hidden=!selected;}
 resize();
}
 
 
const conMapa=p=>p?.code==='VN-07'||p?.code==='PO-W-2024'||p?.id==='micelio-1';
const actual=()=>collection==='micelio'?micelioSelection:(previewProject||selected);
function updateActions(){
 const p=actual(),map=conMapa(p),open=$('open-project'),report=$('report');if(!p)return;
 open.textContent=map?'Abrir mapa':collection==='micelio'?(document.body.dataset.plateDetail==='true'?'Cerrar placa':'Ver placa'):'Ver ejemplar';open.classList.toggle('principal',map);
 open.hidden=!map&&collection==='setas'&&!isList;
  
 report.hidden=!map;$('sample-note').hidden=map;$('inspector').querySelector('footer').hidden=open.hidden&&report.hidden;
 abrirGrupos();
}
new MutationObserver(updateActions).observe($('project-title'),{childList:true,characterData:true,subtree:true});
new MutationObserver(updateActions).observe(document.body,{attributes:true,attributeFilter:['data-view','data-list','data-plate-detail']});
 
 
let gruposElegidos=false;
$('inspector').addEventListener('click',e=>{if(e.target.closest('summary'))gruposElegidos=true;});
function abrirGrupos(){
 if(gruposElegidos||(collection==='setas'&&!isList))return;
 requestAnimationFrame(()=>{const caja=$('inspector').querySelector('.categories');if(!caja.clientHeight||gruposElegidos)return;
  const grupos=[...caja.querySelectorAll('details')];grupos.forEach((d,i)=>d.open=i===0);
  for(const d of grupos.slice(1)){d.open=true;if(caja.scrollHeight>caja.clientHeight)d.open=false;}
 });
}
function mapTag(){const tag=document.createElement('span');tag.className='map-tag';tag.textContent='Con mapa';return tag;}
function openMap(p){if(p!==actual()){if(collection==='micelio')inspectMicelio(p);else previewProject3D(p);}$('open-project').click();}
function matches(name){return (name+' '+__en(name)).toLocaleLowerCase().includes($('search').value.trim().toLocaleLowerCase());}
function renderList(){
 const root=$('list-rows');root.replaceChildren();
 const found=currentProjects().filter(p=>matches(p.listName)&&(!$('species-filter').value||p.group.name===$('species-filter').value)&&(!$('status-filter').value||p.listState===$('status-filter').value));
 if($('list-sort').value==='name')found.sort((a,b)=>a.listName.localeCompare(b.listName));
 $('list-count').textContent=found.length+' '+(found.length===1?'proyecto':'proyectos')+' · '+($('list-sort').value==='name'?'ordenados por nombre':'primero los que tienen mapa');
 for(const p of found){
  const row=document.createElement('div');row.className='project-row';row.classList.toggle('abierto',EsporaDemo.codigoAbierto(p.code));row.dataset.project=p.id;
  const identity=document.createElement('div');identity.className='project-identity';const name=document.createElement('button');name.className='project-name';name.textContent=p.listName;row.onclick=()=>previewProject3D(p);if(conMapa(p))row.ondblclick=()=>openMap(p);
  const meta=document.createElement('small');const prefix={chlorophyllum:'CM',coprinus:'CC',pleurotus:'PL'}[p.group.id]||'LE';meta.textContent=p.code==='VN-07'?'VN-07 / 61 registros':p.code?`${p.code} / ${p.records} registros`:p.kind==='micelio'?p.designMeta:prefix+'–'+p.listName.slice(-3)+'  /  '+p.records+' '+(p.records===1?'registro':'registros');if(EsporaDemo.codigoAbierto(p.code))meta.textContent=p.code+' · Full project';identity.append(name,meta);row.append(identity);if(conMapa(p))meta.append(mapTag());
  for(const [className,value] of [['project-state',p.listState],['project-route',recorrido(p)],['project-modified',p.modified]]){const span=document.createElement('span');span.className=className;span.textContent=value;row.append(span);}
  root.append(row);
 }
 if(!found.length){const empty=document.createElement('p');empty.className='list-empty';empty.textContent='No hay proyectos que coincidan con los filtros.';root.append(empty);clearPreview();}
 else previewProject3D(found.find(p=>p.id===previewProject?.id)||found[0]);
}
function clearPreview(){++previewRequest;previewProject=null;if(previewMesh)previewMesh.visible=false;$('plate-image').hidden=true;transition=null;$('inspector').hidden=true;$('preview-status').hidden=false;$('preview-status').textContent='No hay proyectos para mostrar.';}
async function previewProject3D(p){
 if(!isList)return;
 if(p.kind==='micelio'){previewPlate(p);return;}
 if(p.code==='VN-07'){++previewRequest;previewProject=p;markPreviewRow();if(previewMesh)previewMesh.visible=false;renderMicelioNodes(p);$('project-title').textContent=p.listName;buildGraph(p);$('inspector').hidden=false;$('preview-scene').hidden=true;$('plate-preview').hidden=false;ayudaPrevia(true);const img=$('plate-image');$('crumb-garden').textContent='Vista del listado';img.src='./assets/velo-vn07.jpg';img.alt='Velo de novia · modelo V07';img.hidden=false;resetPlate();$('preview-status').hidden=true;return;}
 $('preview-scene').hidden=false;$('plate-preview').hidden=true;ayudaPrevia(false);
 if(previewProject?.id===p.id&&previewMesh?.visible){markPreviewRow();return;}
 const request=++previewRequest;previewProject=p;markPreviewRow();
 if(previewMesh)previewMesh.visible=false;
 $('project-title').textContent=p.listName;buildGraph(p);$('strain').textContent=p.group.name;$('inspector').hidden=false;
 $('preview-status').hidden=false;$('preview-status').textContent='Preparando '+p.listName+'…';
 $('crumb-garden').textContent='Vista del listado';$('crumb-group-wrap').hidden=true;$('crumb-item').hidden=true;
 try{
  previewManifest||=await(await fetch('./data/previews/manifest.json')).json();
  const info=previewManifest[p.id];
  if(!previewCache.has(p.id))previewCache.set(p.id,(async()=>{const response=await fetch('./data/'+info.url);if(!response.ok)throw new Error('No se pudo cargar la vista previa');const fileBytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());const mesh=new SplatMesh({fileBytes,fileName:'preview.splat',fileType:'splat'});await mesh.initialized;mesh.visible=false;scene.add(mesh);return mesh;})());
  const mesh=await previewCache.get(p.id);if(request!==previewRequest||!isList)return;
  previewMesh=mesh;mesh.visible=true;resize();
  const base=groupPose(p.group),center=new THREE.Vector3(...info.center),direction=new THREE.Vector3(...base.eye).sub(new THREE.Vector3(...base.target)).normalize();
  if(p.group.id==='chlorophyllum'){direction.set(.15,.14,-1).normalize();}
  const fov=42,vertical=THREE.MathUtils.degToRad(fov),horizontal=2*Math.atan(Math.tan(vertical/2)*camera.aspect);
  const width=Math.hypot(info.size[0],info.size[2]),height=info.size[1],distance=Math.max(height/(2*Math.tan(vertical/2)),width/(2*Math.tan(horizontal/2)))*1.25+Math.min(info.size[0],info.size[2])*.5;
  camera.position.copy(center).addScaledVector(direction,distance);orbit.target.copy(center);camera.fov=fov;transition=null;orbit.update();camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  $('preview-status').hidden=true;$('list-preview').setAttribute('aria-label','Vista previa 3D de '+p.listName);
 }catch(error){if(request!==previewRequest||!isList)return;previewCache.delete(p.id);$('preview-status').textContent='No se pudo cargar esta vista previa. Volvé a seleccionar el proyecto.';console.error(error);}
}
let plateTransform={x:0,y:0,scale:1},plateDrag=null;
function transformPlate(){$('plate-image').style.transform=`translate(${plateTransform.x}px,${plateTransform.y}px) scale(${plateTransform.scale})`;}
 
function ayudaPrevia(imagen){$('preview-help').innerHTML=imagen?'<span>Arrastrar · desplazar</span><span>Rueda · acercar</span><span>Doble click · centrar</span>':'<span>Arrastrar · orbitar</span><span>Shift + arrastrar · desplazar</span><span>Rueda · acercar</span>';}
function resetPlate(){plateTransform={x:0,y:0,scale:1};transformPlate();}
function previewPlate(p){
 if(previewProject?.id===p.id&&!$('plate-image').hidden){markPreviewRow();return;}
 const request=++previewRequest;previewProject=p;if(previewMesh)previewMesh.visible=false;inspectMicelio(p);markPreviewRow();resetPlate();const img=$('plate-image');img.hidden=true;$('preview-status').hidden=false;$('preview-status').textContent='Preparando '+p.listName+'…';
 img.onload=()=>{if(request!==previewRequest||collection!=='micelio')return;img.hidden=false;$('preview-status').hidden=true;};img.onerror=()=>{if(request===previewRequest)$('preview-status').textContent='No se pudo cargar esta placa. Volvé a seleccionar el proyecto.';};img.alt='Placa de micelio de '+p.listName;img.src=p.image;$('list-preview').setAttribute('aria-label','Vista previa 2D de '+p.listName);$('crumb-garden').textContent='Vista del listado';$('crumb-group-wrap').hidden=true;$('crumb-item').hidden=true;
}
function markPreviewRow(){for(const row of $('list-rows').children){row.classList.toggle('selected',row.dataset.project===previewProject?.id);const button=row.querySelector('.project-name');if(button)button.setAttribute('aria-pressed',String(row.dataset.project===previewProject?.id));}}
function groupTitle(g){
 if(groups.filter(other=>other.name===g.name).length<2)return g.name;
 const names=projects.filter(p=>p.group===g).map(projectName),number=name=>name.slice(g.name.length).trim();
 return names.length===1?names[0]:`${g.name} ${number(names[0])}–${number(names.at(-1))}`;
}
function makeLabels(){
 $('labels').replaceChildren();$('leaders').replaceChildren();labels=[];
 const items=selected?[]:activeGroup?instances(activeGroup):groups;
 for(const item of items){
   
   
  const completo=item.group?null:projects.find(p=>p.group===item&&conMapa(p)),title=completo?completo.listName:item.group?projectName(item):groupTitle(item);if(!matches(title))continue;
  const el=document.createElement('div');el.className='tag';el.classList.toggle('abierto',!!completo);const button=document.createElement('button');button.textContent=title;button.onclick=()=>completo?selectProject(completo):item.group?selectProject(item):showGroup(item);
  const more=document.createElement('button');more.className='more';more.textContent='•••';more.setAttribute('aria-label','Opciones de '+title);more.onclick=button.onclick;el.append(button,more);
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');$('leaders').append(line);$('labels').append(el);labels.push({item,el,line,anchor:new THREE.Vector3(...item.anchor)});
 }
 $('no-results').hidden=!!selected||labels.length>0||!$('search').value;
}
function positionLabels(){
 const w=viewport.clientWidth,h=viewport.clientHeight;
 const placed=[],halfWidth=Math.max(0,...labels.map(l=>l.el.offsetWidth))/2;
 for(const l of labels){projected.copy(l.anchor).project(camera);const visible=projected.z>=-1&&projected.z<=1&&!isList;
 l.el.hidden=!visible;l.line.style.display=visible?'':'none';if(!visible)continue;
 const ax=(projected.x+1)*w/2,ay=(1-projected.y)*h/2;
  
 if(!transition&&!l.reference)l.reference=[ax/w,ay/h];
 const dx=l.reference?ax-l.reference[0]*w:0,dy=l.reference?ay-l.reference[1]*h:0;
 const x=THREE.MathUtils.clamp(l.item.label[0]*w+dx+l.el.offsetWidth/2,16+halfWidth,Math.max(16+halfWidth,w-halfWidth-16));
 const y=THREE.MathUtils.clamp(l.item.label[1]*h+dy-(collection==='setas'&&!activeGroup&&!isList?gardenLift(h):0),16,h-70);
 placed.push({l,ax,ay,x,y:y+14});
 }
  
 const side=(ax,ay,bx,by,cx,cy)=>(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
 const crosses=(a,b)=>side(a.ax,a.ay,a.x,a.y,b.ax,b.ay)*side(a.ax,a.ay,a.x,a.y,b.x,b.y)<0&&side(b.ax,b.ay,b.x,b.y,a.ax,a.ay)*side(b.ax,b.ay,b.x,b.y,a.x,a.y)<0;
 for(let pass=0;pass<placed.length*placed.length*4;pass++){
  let changed=false;
  for(let i=0;i<placed.length&&!changed;i++)for(let j=i+1;j<placed.length;j++)if(crosses(placed[i],placed[j])){
   const a=placed[i],b=placed[j];[a.x,b.x]=[b.x,a.x];[a.y,b.y]=[b.y,a.y];changed=true;break;
  }
  if(!changed)break;
 }
 for(const {l,ax,ay,x,y} of placed){
  l.el.style.left=(x-l.el.offsetWidth/2)+'px';l.el.style.top=(y-14)+'px';
  l.line.setAttribute('x1',ax);l.line.setAttribute('y1',ay);l.line.setAttribute('x2',x);l.line.setAttribute('y2',y);
 }
}
function buildGraph(p){renderProjectMinimap(document.getElementById('graph-content'),p&&{...p,route:recorrido(p)});}
async function start(){
 buildGraph();renderer=new THREE.WebGLRenderer({antialias:false,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x040506,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;$('scene').append(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(60,1,.01,100);orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.dampingFactor=.08;orbit.minDistance=.08;orbit.maxDistance=20;orbit.maxPolarAngle=Math.PI*.49;orbit.addEventListener('start',()=>transition=null);
 const spark=new SparkRenderer({renderer});scene.add(spark);manifest=await(await fetch('./data/manifest.json')).json();
 const initial=pose(0);camera.position.fromArray(initial.eye);orbit.target.fromArray(initial.target);camera.fov=initial.fov;orbit.update();resize();
 let done=0;
  
 for(const layer of manifest.layers){
  $('load-detail').textContent=`Preparando escena ${done+1} de ${manifest.layers.length}`;
  const response=await fetch('./data/'+layer.url);if(!response.ok)throw new Error('No se encontró '+layer.url);
  const fileBytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const mesh=new SplatMesh({fileBytes,fileName:'layer.splat',fileType:'splat',raycastable:true});await mesh.initialized;mesh.visible=collection==='setas'&&!isList;scene.add(mesh);meshes.push(mesh);$('progress').value=++done;
 }
 ready=true;$('loading').hidden=true;makeLabels();if(collection==='setas')updateCrumbs();
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('Se perdió la conexión gráfica. Podés volver a cargar la escena.'));});
  
 const hover={x:0,y:0,targetX:0,targetY:0,dragging:false};
 const hoverReduced=matchMedia('(prefers-reduced-motion: reduce)');
 const basePosition=new THREE.Vector3(),baseQuaternion=new THREE.Quaternion(),hoverSphere=new THREE.Spherical();
 const renderedCamera=camera.clone();
 let hoverStamp=0;
 viewport.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||e.buttons||hover.dragging)return;
  const r=viewport.getBoundingClientRect();
  hover.targetX=THREE.MathUtils.clamp((e.clientX-r.left)/r.width*2-1,-1,1);
  hover.targetY=THREE.MathUtils.clamp((e.clientY-r.top)/r.height*2-1,-1,1);
 });
 viewport.addEventListener('pointerleave',()=>{hover.targetX=hover.targetY=0;});
 orbit.addEventListener('start',()=>{hover.dragging=true;hover.targetX=hover.targetY=0;});
 orbit.addEventListener('end',()=>{hover.dragging=false;});
 let down=null;
 renderer.domElement.addEventListener('pointerdown',e=>{down=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId,dragged:false}:null;});
 renderer.domElement.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down.dragged=true;});
 renderer.domElement.addEventListener('pointercancel',()=>down=null);
 renderer.domElement.addEventListener('pointerup',e=>{
  const gesture=down;down=null;
  if(!ready||isList||!gesture||gesture.dragged||e.pointerId!==gesture.id||Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5||e.button!==0)return;
  const rect=viewport.getBoundingClientRect();mouse.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
  ray.setFromCamera(mouse,renderedCamera);
  const hit=ray.intersectObjects(meshes,false)[0];
  if(activeGroup){
   const g=activeGroup;
   const inside=hit&&(g.region?meshes.indexOf(hit.object)===g.layer&&hit.point.toArray().reduce((sum,v,i)=>sum+((v-g.region.center[i])/g.region.radius[i])**2,0)<=1:instances(g).some(p=>hit.point.distanceTo(new THREE.Vector3(...p.anchor))<(g.id==='chlorophyllum'?.28:.4)));
   if(!inside){showGarden();return;}
   if(selected)return;
  }
  if(!hit)return;
  const items=activeGroup?instances(activeGroup):groups;let nearest=null,dist=Infinity;
  for(const item of items){const d=hit.point.distanceTo(new THREE.Vector3(...item.anchor));if(d<dist){dist=d;nearest=item;}}
  if(nearest&&(activeGroup||dist<.65)) nearest.group?selectProject(nearest):showGroup(nearest);
 });
 let stamp=performance.now(),frames=0;
 renderer.setAnimationLoop(now=>{
  if(window.esporaActive===false)return;
  if(collection==='micelio')return;
  if(transition){const t=transition.duration?Math.min(1,(now-transition.start)/transition.duration):1,u=t*t*(3-2*t);camera.position.lerpVectors(transition.from,transition.to,u);orbit.target.lerpVectors(transition.fromTarget,transition.toTarget,u);camera.fov=THREE.MathUtils.lerp(transition.fromFov,transition.toFov,u);camera.updateProjectionMatrix();if(t===1)transition=null;}
  orbit.update();
  const dt=hoverStamp?Math.min((now-hoverStamp)/1000,.05):0;hoverStamp=now;
  const hoverEnabled=!hoverReduced.matches&&!hover.dragging&&!transition&&!isList&&!activeGroup;
  const ease=1-Math.exp(-4*dt);
  hover.x+=((hoverEnabled?hover.targetX:0)-hover.x)*ease;
  hover.y+=((hoverEnabled?hover.targetY:0)-hover.y)*ease;
  basePosition.copy(camera.position);baseQuaternion.copy(camera.quaternion);
  hoverSphere.setFromVector3(camera.position.sub(orbit.target));
  hoverSphere.theta+=hover.x*.070;hoverSphere.phi+=hover.y*.036;hoverSphere.makeSafe();
  camera.position.setFromSpherical(hoverSphere).add(orbit.target);camera.lookAt(orbit.target);
  camera.updateMatrixWorld(true);renderedCamera.copy(camera);positionLabels();renderer.render(scene,camera);
  camera.position.copy(basePosition);camera.quaternion.copy(baseQuaternion);camera.updateMatrixWorld(true);
  if(++frames===120){document.body.dataset.fps=String(Math.round(frames*1000/(now-stamp)));frames=0;stamp=now;}
 });
}
$('home').onclick=showGarden;$('garden').onclick=showGarden;$('setas').onclick=()=>switchCollection('setas');$('back').onclick=back;$('close-inspector').onclick=back;$('crumb-garden').onclick=showGarden;$('crumb-group').onclick=()=>showGroup(activeGroup);
$('list').onclick=()=>setList(true);$('search').addEventListener('input',()=>{if(collection==='micelio'&&!isList)renderGallery();else makeLabels();if(isList)renderList();});
$('micelio').onclick=()=>switchCollection('micelio');$('gallery-more').onclick=()=>{galleryLimit+=12;renderGallery();};
window.EsporaLibrary={selected:()=>collection==='micelio'?micelioSelection:(previewProject||selected),showGarden:()=>{switchCollection('setas');showGarden();},showProjects:()=>{switchCollection('micelio');inspectMicelio(micelioProjects[0]);}};

$('new-project').onclick=()=>parent!==window?parent.document.querySelector('#workspace-menu [data-project=new]').click():notify('Nuevo proyecto','La creación de proyectos se conectará con el mapa de nodos de Espora. Por ahora podés recorrer los ejemplares del jardín.');
$('open-project').onclick=()=>{if(document.body.dataset.plateDetail==='true'){showGallery();return;}if(previewProject?.code==='VN-07'){if(parent!==window)parent.postMessage({source:'espora-velo',type:'open'},location.origin);else location.href='/espora-prototype/espora/#velo-map';return;}if(collection==='micelio'&&micelioSelection){const p=micelioSelection;setList(true);previewPlate(p);document.body.dataset.plateDetail='true';$('crumb-garden').textContent='Detalle de la placa';}else if(isList&&previewProject)selectProject(previewProject);else notify('Abrir proyecto','Este ejemplar todavía no tiene un mapa de nodos conectado. El resumen reproduce los datos ilustrativos del diseño.');};
$('report').onclick=()=>conMapa(actual())?parent!==window?parent.postMessage({source:'espora-library',type:'report',code:actual().code||'PO-W-2024'},location.origin):location.assign('/espora-prototype/espora/#report'):notify('Generar reporte','Para generar la guía del proceso necesitamos los registros y nodos del proyecto. Este ejemplar todavía contiene datos ilustrativos.');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('notice').open&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName))back();});
populateSpecies();
const plate=$('plate-preview');plate.addEventListener('pointerdown',e=>{if(e.button!==0)return;plateDrag={id:e.pointerId,x:e.clientX,y:e.clientY,baseX:plateTransform.x,baseY:plateTransform.y};plate.setPointerCapture(e.pointerId);});plate.addEventListener('pointermove',e=>{if(!plateDrag||plateDrag.id!==e.pointerId)return;plateTransform.x=plateDrag.baseX+e.clientX-plateDrag.x;plateTransform.y=plateDrag.baseY+e.clientY-plateDrag.y;transformPlate();});for(const event of ['pointerup','pointercancel','lostpointercapture'])plate.addEventListener(event,()=>plateDrag=null);plate.addEventListener('wheel',e=>{e.preventDefault();plateTransform.scale=THREE.MathUtils.clamp(plateTransform.scale*Math.exp(-e.deltaY*.001),.5,5);transformPlate();},{passive:false});plate.addEventListener('dblclick',resetPlate);
for(const id of ['species-filter','status-filter','list-sort'])$(id).addEventListener('change',renderList);
window.addEventListener('resize',resize);
 
let redibujo=0;window.addEventListener('resize',()=>{clearTimeout(redibujo);redibujo=setTimeout(()=>{const p=actual();if(!p||$('inspector').hidden)return;const abiertos=[...$('inspector').querySelectorAll('details')].map(d=>d.open);if(collection!=='micelio')buildGraph(p);else if(p.id==='micelio-1')buildGraph();else buildMicelioMinimap(p);$('inspector').querySelectorAll('details').forEach((d,i)=>d.open=abiertos[i]);},150);});const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(viewport);resizeObserver.observe($('list-preview'));start().catch(fail);

