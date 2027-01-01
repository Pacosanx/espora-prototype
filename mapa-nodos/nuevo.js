import {habituales} from './conexiones-habituales.js';
import {buildNodePreview,fitNodePreview} from './node-previews.js';
import {enableNodePlacement} from './node-placement.js';
import {PROJECT} from './project-config.js';
import {mapPrototype} from './mapa.js?v=input-node-link';
import {mountCatalogUI,renderModuleOptions} from './catalog-ui.js';
import {getCatalogNode,matchesCatalogNode,normalize} from './node-catalog.js';
import {designedVariants} from './designed-node-profiles.js';
import {getTemplate,templatePreview,placeTemplate} from './project-templates.js';

mountCatalogUI();

const catalog=document.getElementById('node-catalog');
const preview=document.querySelector('.catalog-preview');
const map=document.getElementById('map');
const moduleInspector=document.getElementById('module-inspector');
const existingModules=document.createElement('div');existingModules.className='module-inspector-existing';
moduleInspector.querySelector('.module-inspector-list').prepend(existingModules);
let catalogWasVisible=false;
let previewButton;
let pendingOutputNodeId=null;
let pendingInputNodeId=null;
let previewVariant;

const descripcionInicial=catalog.querySelector('.catalog-description').textContent;
function marcarElegido(button){previewButton?.removeAttribute('aria-current');previewButton=button;button?.setAttribute('aria-current','true');}
function showPreview(button){
  if(button===previewButton)return;
  marcarElegido(button);document.getElementById('catalog-add').disabled=false;
  const category=button.closest('[data-category-panel]').dataset.categoryPanel;
  const name=button.dataset.nodeName,entry=getCatalogNode(name);
  const variants=designedVariants(name),select=document.getElementById('catalog-variant');
  select.replaceChildren();
  for(const item of variants){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;select.append(option);}
  select.closest('label').hidden=!variants.length;
  previewVariant=variants[0]?.id;
  renderPreview(name,category);
  const composition=entry.fixedModules.length?`${entry.fixedModules.length} módulos fijos · ${entry.modules.length-entry.fixedModules.length} opcionales`:`${entry.modules.length} módulos disponibles`;
  catalog.querySelector('.catalog-description').textContent=`${entry.description.replace(/\.$/,'')}. ${composition}.`;
}
function renderPreview(name,category){
  preview.innerHTML=buildNodePreview(name,category,{variant:previewVariant});
  mapPrototype.montarVistaPrevia(preview);fitNodePreview(preview);
  preview.setAttribute('aria-label',`Vista previa de ${name}`);
}
function clearPreview(){
  marcarElegido(null);previewVariant=undefined;catalog.querySelector('.catalog-description').textContent=descripcionInicial;document.getElementById('catalog-add').disabled=true;preview.innerHTML='<p>Elegí un nodo para ver sus módulos base.</p>';
  preview.setAttribute('aria-label','Vista previa del nodo');
  document.getElementById('catalog-variant').closest('label').hidden=true;
}
document.getElementById('catalog-variant').addEventListener('change',event=>{
  if(!previewButton)return;
  previewVariant=event.target.value;
  renderPreview(previewButton.dataset.nodeName,previewButton.closest('[data-category-panel]').dataset.categoryPanel);
});
new ResizeObserver(()=>fitNodePreview(preview)).observe(preview);
catalog.addEventListener('pointerover',event=>{
  const button=event.target.closest('.group-items button');
  if(button&&catalog.contains(button))(button.dataset.templateId?showTemplate:showPreview)(button);
});
catalog.addEventListener('focusin',event=>{
  const button=event.target.closest('.group-items button');
  if(button)(button.dataset.templateId?showTemplate:showPreview)(button);
});
 
 
function showTemplate(button){
  if(button===previewButton)return;
  marcarElegido(button);previewVariant=undefined;document.getElementById('catalog-add').disabled=false;
  const template=getTemplate(button.dataset.templateId);
  document.getElementById('catalog-variant').closest('label').hidden=true;
  preview.innerHTML=templatePreview(template);preview.setAttribute('aria-label',`Vista previa de ${template.name}`);
  catalog.querySelector('.catalog-description').textContent=`${template.description} · ${template.nodes.length} nodos.`;
}
function addTemplate(id,origin){
  const template=getTemplate(id);
  if(!origin){
     
    const placed=mapPrototype.getState().nodes||[];
    if(placed.length){const right=Math.max(...placed.map(n=>(n.x||0)+(n.width||420)));origin={x:right+240,y:Math.min(...placed.map(n=>n.y||0))};}
    else{const rect=map.getBoundingClientRect(),center=mapPrototype.screenToWorld(rect.left+rect.width/2,rect.top+rect.height/2);const width=Math.max(...template.nodes.map(n=>n.x))+420;origin={x:center.x-width/2,y:center.y-260};}
  }
  cancelOutputExpansion();cancelInputExpansion();
  mapPrototype.group('Agregar '+template.name,()=>placeTemplate(mapPrototype,template,origin));
   
  catalog.hidden=true;mapPrototype.setPanel?.(0);mapPrototype.resetView();
}
catalog.addEventListener('dblclick',event=>{const button=event.target.closest('[data-template-id]');if(button)addTemplate(button.dataset.templateId);});
catalog.addEventListener('keydown',event=>{const button=event.target.closest('[data-template-id]');if(button&&event.key==='Enter'){event.preventDefault();addTemplate(button.dataset.templateId);}});
catalog.addEventListener('pointerdown',event=>{
  const source=event.target.closest('.catalog-preview .template-preview');
  if(!source||event.button!==0)return;
  event.preventDefault();
  const start={x:event.clientX,y:event.clientY},rect=source.getBoundingClientRect();let ghost=null;
  const move=e=>{
    if(!ghost&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<5)return;
    if(!ghost){ghost=source.cloneNode(true);ghost.classList.add('template-drag-ghost');ghost.style.width=rect.width+'px';document.body.append(ghost);document.body.classList.add('dragging-catalog-node');}
    ghost.style.left=e.clientX-(start.x-rect.left)+'px';ghost.style.top=e.clientY-(start.y-rect.top)+'px';
  };
  const end=e=>{
    window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
    const target=document.elementFromPoint(e.clientX,e.clientY);
    if(ghost&&e.type==='pointerup'&&target&&(target===map||map.contains(target))){const world=mapPrototype.screenToWorld(e.clientX,e.clientY);addTemplate(source.dataset.template,{x:world.x,y:world.y});}
    ghost?.remove();document.body.classList.remove('dragging-catalog-node');
  };
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
});
 
 
function addFromCatalog(){
  if(!previewButton)return;
  if(previewButton.dataset.templateId){addTemplate(previewButton.dataset.templateId);return;}
  const name=previewButton.dataset.nodeName,category=previewButton.closest('[data-category-panel]').dataset.categoryPanel,variant=previewVariant;
  const from=pendingOutputNodeId,to=pendingInputNodeId,state=mapPrototype.getState(),boxes=state.nodes.map(n=>({id:n.id,x:n.x,y:n.y,...mapPrototype.getNodeSize(n.id)}));
  const base=boxes.find(b=>b.id===(from||to||state.selected))||boxes.reduce((a,b)=>!a||b.x+b.width>a.x+a.width?b:a,null);
  const rect=map.getBoundingClientRect(),center=mapPrototype.screenToWorld(rect.left+rect.width/2,rect.top+rect.height/2);
  const element=mapPrototype.addNode({name,category,x:center.x-300,y:center.y-160,connectFrom:from,connectTo:to,designVariant:variant});
  const id=element.dataset.id,size=mapPrototype.getNodeSize(id);
  if(base){
    let x=to?base.x-size.width-180:base.x+base.width+180,y=base.y;
    for(let hit;(hit=boxes.find(b=>x<b.x+b.width+40&&b.x<x+size.width+40&&y<b.y+b.height+120&&b.y<y+size.height+120));)y=hit.y+hit.height+120;
    mapPrototype.placeNode(id,x,y);
  }
  pendingOutputNodeId=pendingInputNodeId=null;mapPrototype.clearOutputPreview();
  catalog.hidden=true;mapPrototype.focusNode(id);element.querySelector('.node-title').focus({preventScroll:true});
}
document.getElementById('catalog-add').addEventListener('click',()=>mapPrototype.group('Agregar '+(previewButton?.dataset.nodeName||'nodos'),addFromCatalog));
catalog.addEventListener('dblclick',event=>{if(event.target.closest('[data-node-name]'))document.getElementById('catalog-add').click();});
catalog.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.closest('[data-node-name]')){event.preventDefault();document.getElementById('catalog-add').click();}});
enableNodePlacement({catalog,map,mapPrototype,
  getOutputSource:()=>pendingOutputNodeId,
  getInputTarget:()=>pendingInputNodeId,
  onOutputPlaced:connected=>{if(pendingOutputNodeId&&!connected)mapPrototype.clearOutputPreview();pendingOutputNodeId=null;},
  onInputPlaced:()=>{pendingInputNodeId=null;}
});

function selectCatalogCategory(category){
  const button=document.querySelector(`.catalog-tabs button[data-category="${category}"]`);
  if(!button)return;
  document.querySelectorAll('.catalog-tabs button').forEach(tab=>{
    const active=tab===button;tab.classList.toggle('active',active);
    if(active)tab.setAttribute('aria-current','true');else tab.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-category-panel]').forEach(panel=>{panel.hidden=panel.dataset.categoryPanel!==category;});
  document.getElementById('catalog-search').value='';filterCatalog();
}
function filterCatalog(){
  const query=document.getElementById('catalog-search').value.trim();
  const category=catalog.querySelector('.catalog-tabs .active').dataset.category;
  let count=0;
  catalog.querySelectorAll('[data-category-panel]').forEach(panel=>{
    let panelCount=0;
    panel.querySelectorAll('.group').forEach(group=>{
      let groupCount=0;
      group.querySelectorAll('[data-node-name],[data-template-id]').forEach(button=>{
        const template=button.dataset.templateId&&getTemplate(button.dataset.templateId);
        const show=template?!query||[template.name,template.description,...template.nodes.map(n=>n.name)].some(text=>normalize(text+' '+__en(text)).includes(normalize(query))):matchesCatalogNode(getCatalogNode(button.dataset.nodeName),query);
        button.hidden=!show;if(show)groupCount++;
      });
      group.hidden=groupCount===0;group.querySelector('.group-count').textContent=`· ${groupCount}`;
      const heading=group.querySelector('.group-heading');
      group.querySelector('.group-items').hidden=query?false:heading.getAttribute('aria-expanded')!=='true';
      panelCount+=groupCount;
    });
    panel.hidden=query?panelCount===0:panel.dataset.categoryPanel!==category;
    if(!panel.hidden)count+=panelCount;
  });
  catalog.classList.toggle('catalog-searching',Boolean(query));
  document.getElementById('catalog-empty').hidden=count>0;
}
document.getElementById('catalog-search').addEventListener('input',filterCatalog);
function cancelOutputExpansion(){
  if(!pendingOutputNodeId)return;
  pendingOutputNodeId=null;mapPrototype.clearOutputPreview();
}
function cancelInputExpansion(){pendingInputNodeId=null;}
 
function openCatalogFor(nodeId,direction){
  const name=mapPrototype.getCatalogName(nodeId),names=habituales(name,direction),context=catalog.querySelector('.catalog-context'),options=context.querySelector('.catalog-context-options');
  selectCatalogCategory(getCatalogNode(names[0])?.category||(direction==='input'?'Fungi':'Herramienta'));
  context.querySelector('p').textContent=`Como ${direction} de ${name}.${names.length?' Suelen conectarse:':''}`;
  options.replaceChildren(...names.map(option=>{
    const button=document.createElement('button');button.type='button';button.textContent=option;button.dataset.type=getCatalogNode(option).category;
    button.onclick=()=>{
      const item=catalog.querySelector(`[data-node-name="${CSS.escape(option)}"]`);selectCatalogCategory(item.closest('[data-category-panel]').dataset.categoryPanel);
      const heading=item.closest('.group').querySelector('.group-heading');heading.setAttribute('aria-expanded','true');heading.nextElementSibling.hidden=false;
      showPreview(item);item.scrollIntoView({block:'nearest'});for(const other of options.children)other.setAttribute('aria-pressed',String(other===button));
    };
    button.setAttribute('aria-pressed','false');return button;
  }));
  context.hidden=false;
  const firstGroup=catalog.querySelector('[data-category-panel]:not([hidden]) .group-heading');
  firstGroup?.setAttribute('aria-expanded','true');if(firstGroup)firstGroup.nextElementSibling.hidden=false;
  catalog.hidden=false;(options.firstElementChild||document.getElementById('catalog-search')).focus({preventScroll:true});
}
window.addEventListener('espora:output-expand',event=>{
  pendingOutputNodeId=event.detail.nodeId;
  pendingInputNodeId=null;
  if(!moduleInspector.hidden)closeModuleInspector();
  clearPreview();
  openCatalogFor(pendingOutputNodeId,'output');
});
window.addEventListener('espora:input-expand',event=>{
  pendingOutputNodeId=null;mapPrototype.clearOutputPreview();
  pendingInputNodeId=event.detail.nodeId;
  if(!moduleInspector.hidden)closeModuleInspector();
  clearPreview();
  openCatalogFor(pendingInputNodeId,'input');
});
window.addEventListener('espora:catalog-open',event=>{
  if(!moduleInspector.hidden)closeModuleInspector();
  cancelOutputExpansion();cancelInputExpansion();
  catalog.querySelector('.catalog-context').hidden=true;
  if(event.detail.category)selectCatalogCategory(event.detail.category);
  catalog.hidden=false;document.getElementById('catalog-search').focus({preventScroll:true});
});
function closeModuleInspector(){
  if(moduleInspector.hidden)return;
  moduleInspector.hidden=true;
  mapPrototype.clearModulePreview();
  catalog.hidden=!catalogWasVisible;
}
function openModuleInspector(nodeId){
  cancelOutputExpansion();cancelInputExpansion();
   
  if(mapPrototype.getState().simplified)mapPrototype.focusNode(nodeId);
  if(moduleInspector.hidden)catalogWasVisible=!catalog.hidden;
  catalog.hidden=true;
  moduleInspector.hidden=false;
  moduleInspector.dataset.nodeId=nodeId;
  const name=mapPrototype.getCatalogName(nodeId);
  moduleInspector.querySelector('.module-inspector-context').textContent=name;
  moduleInspector.querySelector('.module-inspector-options').innerHTML=renderModuleOptions(name,mapPrototype.getModuleOptions(nodeId));
  document.getElementById('module-search').value='';
  refreshModuleInspector();
}
function refreshModuleInspector(){
  const modules=mapPrototype.getNodeModules(moduleInspector.dataset.nodeId);
  existingModules.replaceChildren();
  const hasFixed=modules.some(item=>item.fixed);
  const groups=hasFixed?[['MÓDULOS FIJOS',modules.filter(item=>item.fixed)],['ELEGIDOS POR EL MICÓLOGO',modules.filter(item=>!item.fixed)]]:[['MÓDULOS DEL NODO',modules]];
  for(const [heading,items] of groups){
   if(!items.length)continue;
   const title=document.createElement('h3');title.textContent=heading;existingModules.append(title);
   for(const item of items){
    const label=document.createElement('label');label.dataset.moduleKind=item.kind;
    const input=document.createElement('input');input.type='checkbox';input.checked=item.visible;input.disabled=item.fixed;
    input.addEventListener('change',()=>{mapPrototype.setModuleVisible(moduleInspector.dataset.nodeId,item.id,input.checked);refreshModuleInspector();});
    label.append(input,document.createTextNode(item.title));existingModules.append(label);
   }
  }
  moduleInspector.querySelectorAll('.module-option').forEach(button=>{
    const added=modules.some(item=>item.optionId===button.dataset.moduleOption&&item.visible);
    button.classList.toggle('added',added);button.setAttribute('aria-pressed',String(added));
    button.querySelector('small').textContent=button.dataset.moduleFixed==='true'?'Fijo':added?'Agregado':button.dataset.moduleKind==='editable'?'Editable':'Lectura';
    button.disabled=added;
  });
  filterModules();
}
function filterModules(){
  const filter=moduleInspector.querySelector('[data-module-filter].active').dataset.moduleFilter;
  const query=normalize(document.getElementById('module-search').value.trim());
  let visible=0;
  existingModules.querySelectorAll('label').forEach(label=>{label.hidden=(filter!=='all'&&label.dataset.moduleKind!==filter)||!normalize(label.textContent+' '+label.innerText).includes(query);if(!label.hidden)visible++;});
  existingModules.hidden=![...existingModules.querySelectorAll('label')].some(label=>!label.hidden);
  moduleInspector.querySelectorAll('.module-inspector-group').forEach(group=>{
    let groupCount=0;
     
    group.querySelectorAll('[data-module-option]').forEach(option=>{const show=option.dataset.moduleFixed!=='true'&&(filter==='all'||option.dataset.moduleKind===filter)&&normalize(option.textContent+' '+__en(option.querySelector('strong,b,span')?.textContent||option.textContent)).includes(query);option.hidden=!show;if(show)groupCount++;});
    group.querySelector('.module-inspector-count').textContent=`· ${groupCount}`;
    group.hidden=groupCount===0;visible+=groupCount;
  });
  moduleInspector.querySelector('.module-inspector-empty').hidden=visible>0;
}
document.getElementById('module-search').addEventListener('input',filterModules);
window.addEventListener('espora:modules-open',event=>openModuleInspector(event.detail.nodeId));
window.addEventListener('espora:node-select',event=>{
  if(!moduleInspector.hidden&&event.detail.nodeId!==moduleInspector.dataset.nodeId)closeModuleInspector();
  if(event.detail.nodeId!==pendingOutputNodeId)cancelOutputExpansion();
  if(event.detail.nodeId!==pendingInputNodeId)cancelInputExpansion();
});
document.getElementById('close-module-inspector').addEventListener('click',closeModuleInspector);
moduleInspector.addEventListener('pointerover',event=>{
  const option=event.target.closest('[data-module-option]');
  if(option?.hasAttribute('data-module-preview'))mapPrototype.previewModule(option.dataset.moduleOption);
  else if(option)mapPrototype.clearModulePreview();
});
moduleInspector.addEventListener('focusin',event=>{
  const option=event.target.closest('[data-module-option]');
  if(option?.hasAttribute('data-module-preview'))mapPrototype.previewModule(option.dataset.moduleOption);
  else if(option)mapPrototype.clearModulePreview();
});
moduleInspector.addEventListener('pointerout',event=>{
  if(event.target.closest('[data-module-option]')&&!event.relatedTarget?.closest('[data-module-option]'))mapPrototype.clearModulePreview();
});
moduleInspector.addEventListener('click',event=>{
  const option=event.target.closest('[data-module-option]');
  if(option){
    mapPrototype.addModule(option.dataset.moduleOption);
    refreshModuleInspector();
    return;
  }
  const group=event.target.closest('.module-inspector-group-title');
  if(group){const expanded=group.getAttribute('aria-expanded')==='true';group.setAttribute('aria-expanded',String(!expanded));group.nextElementSibling.hidden=expanded;}
});
moduleInspector.querySelectorAll('[data-module-filter]').forEach(button=>button.addEventListener('click',()=>{
  mapPrototype.clearModulePreview();
  moduleInspector.querySelectorAll('[data-module-filter]').forEach(tab=>{
    const active=tab===button;tab.classList.toggle('active',active);
    if(active)tab.setAttribute('aria-current','true');else tab.removeAttribute('aria-current');
  });
  filterModules();
}));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!moduleInspector.hidden){event.stopImmediatePropagation();closeModuleInspector();}
},true);

document.getElementById('close-catalog').addEventListener('click',()=>{catalog.hidden=true;cancelOutputExpansion();cancelInputExpansion();});
document.getElementById('map').addEventListener('contextmenu',event=>{
  event.preventDefault();
  if(!moduleInspector.hidden)closeModuleInspector();
  cancelOutputExpansion();cancelInputExpansion();
  catalog.hidden=false;
});
 
if(PROJECT.empty&&mapPrototype.getState().nodes.length)catalog.hidden=true;
if(PROJECT.empty)document.querySelector('.brand').addEventListener('click',()=>{catalog.hidden=false;});
 
const avisarPanel=()=>{const panel=[catalog,moduleInspector].find(el=>!el.hidden);mapPrototype.setPanel(panel?panel.offsetWidth+16:0);};
for(const panel of [catalog,moduleInspector])new MutationObserver(avisarPanel).observe(panel,{attributes:true,attributeFilter:['hidden']});
window.addEventListener('resize',avisarPanel);avisarPanel();
 
if(PROJECT.empty)window.esporaProjectMap=mapPrototype;
document.querySelectorAll('.catalog-tabs button').forEach(button=>button.addEventListener('click',()=>{
  selectCatalogCategory(button.dataset.category);
}));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!catalog.hidden){event.stopImmediatePropagation();catalog.hidden=true;cancelOutputExpansion();cancelInputExpansion();}},true);
document.querySelectorAll('.group-heading').forEach(button=>button.addEventListener('click',()=>{
  const expanded=button.getAttribute('aria-expanded')==='true';
  button.setAttribute('aria-expanded',String(!expanded));
  button.nextElementSibling.hidden=expanded;
}));


