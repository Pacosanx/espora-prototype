import {PROJECT} from './project-config.js';
import {CATALOG,getModuleOptions} from './node-catalog.js';
import {escape} from './catalog-module-content.js';
import {PROJECT_TEMPLATES} from './project-templates.js';
export function mountCatalogUI(){
  if(document.getElementById('node-catalog'))return;
  const panels=['Fungi','Herramienta','Ambiente'].map(category=>{
    const groups=[...new Set(CATALOG.filter(n=>n.category===category).map(n=>n.group))];
    return `<div data-category-panel="${category}"${category!=='Fungi'?' hidden':''}><h2 class="catalog-category-label">${category}</h2>${groups.map((group,i)=>{
      const entries=CATALOG.filter(n=>n.category===category&&n.group===group);
      return `<div class="group"><button class="group-heading" aria-expanded="${i===0}"><span><img src="./assets/figma/79097.svg" alt="">${escape(group.toUpperCase())}</span><span class="group-count">· ${entries.length}</span></button><div class="group-items"${i!==0?' hidden':''}>${entries.map(n=>`<button data-node-name="${escape(n.name)}" title="${escape(n.description)}"><span>${escape(n.name)}</span><small>${n.modules.length} módulos</small></button>`).join('')}</div></div>`;
    }).join('')}</div>`;
  }).join('');
  document.body.insertAdjacentHTML('beforeend',`
    <aside id="node-catalog" aria-label="Agregar nodos">
      <div class="catalog-heading"><h1>Agregar nodos <small>${CATALOG.length}</small></h1><button id="close-catalog" aria-label="Cerrar catálogo">×</button></div>
      <nav class="catalog-tabs" aria-label="Tipos de nodos"><button data-category="Templates">Plantillas</button><button data-category="Herramienta">Herramienta</button><button data-category="Ambiente">Ambiente</button><button data-category="Fungi" class="active" aria-current="true">Fungi</button></nav>
      <label class="catalog-search"><span class="sr-only">Buscar nodos o módulos en todo el catálogo</span><input id="catalog-search" type="search" placeholder="Buscar nodos o módulos…" autocomplete="off"></label>
      <div class="catalog-context" role="group" aria-labelledby="catalog-context-text" hidden><p id="catalog-context-text"></p><div class="catalog-context-options"></div></div>
      <label class="catalog-variant" hidden>Diseño <select class="espora-map-field" id="catalog-variant" aria-label="Variante del diseño del nodo"></select></label>
      <div class="catalog-preview" aria-label="Vista previa del nodo" aria-live="polite"><p>Elegí un nodo para ver sus módulos base.</p></div>
      <p class="catalog-description" aria-live="polite">${CATALOG.length} opciones para explorar nuevos cultivos y ensayos.</p>
      <div class="catalog-groups" aria-label="Nodos disponibles">${panels}<div data-category-panel="Templates" hidden><h2 class="catalog-category-label">Plantillas</h2><div class="group"><button class="group-heading" aria-expanded="true"><span><img src="./assets/figma/79097.svg" alt="">CONJUNTOS PARA EMPEZAR</span><span class="group-count">· ${PROJECT_TEMPLATES.length}</span></button><div class="group-items">${PROJECT_TEMPLATES.map(t=>`<button data-template-id="${t.id}" title="${escape(t.description)}"><span>${escape(t.name)}</span><small>${t.nodes.length} nodos</small></button>`).join('')}</div></div></div><p id="catalog-empty" class="catalog-empty" hidden>No se encontraron nodos ni módulos con ese nombre.</p></div>
      <button type="button" id="catalog-add" disabled title="También podés arrastrar la vista previa al mapa">Agregar al mapa</button>
    </aside>
    <aside id="module-inspector" class="module-inspector" aria-label="Agregar módulos" hidden>
      <header class="module-inspector-heading"><h2>Agregar módulos</h2><button id="close-module-inspector" aria-label="Cerrar inspector">×</button></header>
      <p class="module-inspector-context"></p>
      <nav class="module-inspector-tabs" aria-label="Tipo de módulo"><button data-module-filter="all" class="active" aria-current="true">Todos</button><button data-module-filter="editable">Editables</button><button data-module-filter="reading">Lectura</button></nav>
      <label class="catalog-search"><span class="sr-only">Buscar módulos de este nodo</span><input id="module-search" type="search" placeholder="Buscar módulos…" autocomplete="off"></label>
      <section class="module-inspector-list" aria-label="Módulos disponibles"><div class="module-inspector-options"></div><p class="module-inspector-empty" hidden>No hay módulos que coincidan con este filtro.</p></section>
      <p class="module-inspector-help">Elegí los módulos de este nodo. Podés ocultarlos y recuperar sus valores.</p>
    </aside>`);
  document.getElementById('node-catalog').hidden=!PROJECT.empty;
}
export function renderModuleOptions(name,options=getModuleOptions(name)){
  return [...new Set(options.map(m=>m.group))].map(group=>`<div class="module-inspector-group"><button class="module-inspector-group-title" aria-expanded="true"><span><img src="./assets/figma/79097.svg" alt="">${escape(group.toUpperCase())}</span><span class="module-inspector-count">· ${options.filter(m=>m.group===group).length}</span></button><div class="module-inspector-items">${options.filter(m=>m.group===group).map(m=>`<button class="module-option" data-module-option="${m.id}" data-module-kind="${m.kind}" data-module-fixed="${m.fixed}" data-module-preview title="${escape([...m.fields,...m.sections.flatMap(s=>[s.title,...s.fields])].join(' · '))}"><span>${escape(m.title)}</span><small>${m.kind==='editable'?'Editable':'Lectura'}</small></button>`).join('')}</div></div>`).join('');
}
