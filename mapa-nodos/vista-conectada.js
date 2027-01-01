 
 
 
export function vistaConectada(nodeId,links,tieneVista){
  const vistos=new Set([nodeId]);let nivel=[nodeId];
  while(nivel.length){
    const propio=nivel.find(tieneVista);if(propio)return propio;
    const siguiente=[];
    for(const [de,a] of [['from','to'],['to','from']])for(const id of nivel)for(const link of links)
      if(link[de]===id&&!vistos.has(link[a])){vistos.add(link[a]);siguiente.push(link[a]);}
    nivel=siguiente;
  }
  return null;
}
const PROPIAS='[data-preview="empty"],[data-preview="mycelium"],[data-preview="substrate"],[data-preview="mushrooms"],[data-preview="primordia"],[data-preview="velo"],[data-preview="velo-conjunto"]';
export function renderVistasConectadas({nodes,links,catalogNameOf}){
  const porId=new Map(nodes.map(n=>[n.id,n]));
  const tieneVista=id=>{const n=porId.get(id);return Boolean(n?.element.querySelector(PROPIAS))&&catalogNameOf(n)!=='Medio de cultivo';};
  for(const n of nodes)for(const surface of n.element.querySelectorAll('.new-node-visual.added-visualizer-surface:not([data-preview]),[data-preview="conectada"]')){
    const destino=porId.get(vistaConectada(n.id,links,tieneVista));
    const texto=destino?`Ver en ${destino.title}`:'Conectá el nodo para verlo';
    if(surface.dataset.vistaNodo===(destino?.id||'')&&surface.textContent===texto)continue;
     
    const next=document.createElement(destino?'button':'div');next.className=surface.className;next.dataset.vistaNodo=destino?.id||'';
    if(destino){next.type='button';next.dataset.preview='conectada';next.setAttribute('aria-label',`Abrir el visualizador de ${destino.title}`);}
    const span=document.createElement('span');span.textContent=texto;next.append(span);surface.replaceWith(next);
    const card=next.closest('[data-module]');if(!card)continue;
    card.dataset.vista=!destino?'—':catalogNameOf(destino)==='Placa de Petri'?'Superior · 2D':'Orbital · 3D';
    const vista=card.querySelector('.row output');if(vista)vista.textContent=card.dataset.vista;
  }
}
