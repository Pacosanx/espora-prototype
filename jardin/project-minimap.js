import {compactLayout,geometry,links} from '../mapa-nodos/graph-nodes.js';
import {recorridoDe} from '../mapa-nodos/recorridos-muestra.js';
import {MINI,miniAlto,miniDisposicion,miniForma,miniTrazo} from '../mapa-nodos/minimapa.js';

 
export const REFERENCIA={nutrients:'PDA modificado',substrate1:'Base gelificada',sterilization:'Autoclave · 121 °C',strain:'Pleurotus ostreatus',petri:'90 × 15 mm',contamination:'Trichoderma spp.',extraction:'Fragmento 5 × 5 mm',substrate2:'Grano de trigo',sterilization2:'Autoclave · 121 °C',humidificationSmall:'Ultrasónico',inoculation1:'Siembra puntual',spawn:'Grano de trigo',humidification:'Ultrasónico',inoculation2:'Capas alternadas',substrate3:'Paja de trigo, pasteurizada',primordia:'7 detectados',mushrooms:'7 cuerpos fructíferos'};
const ns='http://www.w3.org/2000/svg';
const element=(tag,attrs)=>{const node=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);return node;};

 
export function projectGraph(project){
   
  if(project?.graph)return project.graph;
  if(!project||project.id==='micelio-1'||project.code==='PO-W-2024')return {
    nodes:Object.entries(geometry).map(([id,[x,y,width,,type]])=>({id,x,y,width,type})),links,lejos:compactLayout
  };
   
  return recorridoDe(project);
}

const TIPOS=[['green','Fungi'],['pink','Ambiente'],['cyan','Herramienta']];
export function renderProjectMinimap(host,project){
  const graph=projectGraph(project),nodes=graph.nodes;
  const aside=host.closest('aside'),pie=aside?.querySelector('#graph-pie');
  const fichas=renderNodeInventory(aside?.querySelector('.categories'),nodes,project);
   
  const alto=miniAlto(miniForma()),points=miniDisposicion(nodes.map(n=>({id:n.id,x:graph.lejos[n.id][0],y:graph.lejos[n.id][1]})),alto);
  const svg=element('svg',{viewBox:`0 0 ${MINI.ancho} ${alto}`,width:'100%','aria-hidden':'true'});
  for(const [from,to,kind] of graph.links)svg.append(element('path',{d:miniTrazo(points.get(from),points.get(to),kind),class:kind==='reading'?'mini-link mini-reading':'mini-link'}));
  const chips=nodes.map(n=>{const {x,y,width,height}=points.get(n.id),chip=element('rect',{x,y,width,height,rx:2,class:'mini-chip','data-node':n.id,'data-tipo':n.type});svg.append(chip);return chip;});
  host.replaceChildren(svg);
   
  const senalar=(ids,texto,tipo)=>{
    for(const chip of chips){const si=ids?.has(chip.dataset.node);chip.classList.toggle('elegido',Boolean(si));chip.classList.toggle('atenuado',Boolean(ids)&&!si);}
    for(const [id,{row}] of fichas)row.classList.toggle('senalado',Boolean(ids?.size===1&&ids.has(id)));
    if(!pie)return;
    pie.replaceChildren(...(texto||[`${nodes.length} nodos`,project?project.route:'Placa → extracción → spawn → seta']).filter(Boolean).map(t=>{const s=document.createElement('span');s.textContent=t;return s;}));
    if(tipo)pie.dataset.tipo=tipo;else delete pie.dataset.tipo;
  };
  const nodo=id=>{const n=nodes.find(x=>x.id===id),f=fichas.get(id);senalar(new Set([id]),f&&[f.nombre,f.detalle],n.type);};
  for(const chip of chips){
    chip.addEventListener('pointerenter',()=>nodo(chip.dataset.node));chip.addEventListener('pointerleave',()=>senalar());
    chip.addEventListener('click',()=>{const row=fichas.get(chip.dataset.node)?.row;if(!row)return;row.closest('details').open=true;row.scrollIntoView({block:'nearest'});});
  }
  for(const [id,{row}] of fichas){row.addEventListener('pointerenter',()=>nodo(id));row.addEventListener('pointerleave',()=>senalar());}
  for(const summary of aside?.querySelectorAll('.categories summary[data-tipo]')||[]){
    const tipo=summary.dataset.tipo,grupo=()=>{const de=nodes.filter(n=>n.type===tipo);senalar(new Set(de.map(n=>n.id)),[TIPOS.find(t=>t[0]===tipo)[1],`${de.length} ${de.length===1?'nodo':'nodos'}`],tipo);};
    summary.addEventListener('pointerenter',grupo);summary.addEventListener('focus',()=>{if(summary.matches(':focus-visible'))grupo();});
    for(const fin of ['pointerleave','blur'])summary.addEventListener(fin,()=>senalar());
  }
  senalar();
  host.parentElement.setAttribute('aria-label',`Minimapa de nodos de ${project?.listName||'Pleurotus ostreatus PO-W-2024'}`);
}

 
function renderNodeInventory(host,nodes,project){
  const fichas=new Map();if(!host)return fichas;
  const opened=[...host.querySelectorAll('details')].map(item=>item.open);
  const referenceNames={nutrients:'Nutrientes 1',substrate1:'Sustrato 1',sterilization:'Esterilización 1',strain:'Cepa',petri:'Placa de Petri',contamination:'Contaminación 1',extraction:'Extracción 1',substrate2:'Sustrato 2',sterilization2:'Esterilización 2',humidificationSmall:'Humidificación 1',inoculation1:'Inoculación 1',spawn:'Spawn',humidification:'Humidificación 2',inoculation2:'Inoculación 2',substrate3:'Sustrato 3',primordia:'Primordios',mushrooms:'Setas'};
  host.replaceChildren();
  for(const [index,[type,label]] of TIPOS.entries()){
    const matching=nodes.filter(n=>n.type===type),details=document.createElement('details');
    details.open=opened.some(Boolean)?opened[index]:index===0;
    const summary=document.createElement('summary');summary.dataset.tipo=type;
    for(const [className,file] of [['closed','79097.svg'],['opened','a0853.svg']]){
      const icon=document.createElement('img');icon.className=className;icon.src=`./assets/${file}`;icon.alt='';summary.append(icon);
    }
    const nombreTipo=document.createElement('b');nombreTipo.className='tipo';nombreTipo.textContent=label;
    const count=document.createElement('span');count.textContent=matching.length;summary.append(nombreTipo,count);details.append(summary);
    matching.forEach((node,i)=>{
      const row=document.createElement('div');row.className='row';row.dataset.node=node.id;
      const title=document.createElement('span'),detail=document.createElement('small');
      title.textContent=node.title||referenceNames[node.id];detail.textContent=node.title?node.detail:REFERENCIA[node.id];
      if(type==='green'&&i===0)detail.id='strain';
      detail.title=detail.textContent||'';row.append(title,detail);details.append(row);fichas.set(node.id,{row,nombre:title.textContent,detalle:detail.textContent});
    });
    host.append(details);
  }
  return fichas;
}
