 
 
 
 
import {siluetaNodo,rutaBrazo,rutaLectura,extremos,MEDIDAS} from './relieve-silueta.js';
import {instalarVivo,ajustarNodoAGrilla} from './relieve-vivo.js';

const SVG='http://www.w3.org/2000/svg';
const numero=(style,name,fallback)=>{const v=parseFloat(style.getPropertyValue(name));return Number.isFinite(v)?v:fallback;};

export function medidasDesdeCSS(element){
  const s=element.ownerDocument.defaultView.getComputedStyle(element);
  return {
    muesca:numero(s,'--espora-relieve-muesca',MEDIDAS.muesca),
    separacion:numero(s,'--espora-relieve-separacion',MEDIDAS.separacion),
    radio:numero(s,'--espora-relieve-radio-silueta',MEDIDAS.radio),
    radioMuesca:numero(s,'--espora-relieve-radio-muesca',MEDIDAS.radioMuesca)
  };
}

export function prepararSilueta(host){
  let svg=host.querySelector(':scope>.relieve-silueta');
  if(!svg){
    const doc=host.ownerDocument;
    svg=doc.createElementNS(SVG,'svg');svg.setAttribute('class','relieve-silueta');svg.setAttribute('aria-hidden','true');
    svg.append(doc.createElementNS(SVG,'path'));host.prepend(svg);
  }
  return svg;
}

 
export function dibujarSilueta(host,{etiqueta=0,acciones=0,medidas=MEDIDAS}={}){
  const svg=prepararSilueta(host),ancho=host.offsetWidth,alto=host.offsetHeight;
  if(!ancho||!alto)return;
  svg.setAttribute('width',ancho);svg.setAttribute('height',alto);svg.setAttribute('viewBox',`0 0 ${ancho} ${alto}`);
  svg.firstElementChild.setAttribute('d',siluetaNodo({ancho,alto,etiqueta,acciones,...medidas}));
}

 
function piezasGenericas(host){
  const cab=host.querySelector(':scope>.relieve-cabecera');if(!cab)return {etiqueta:0,acciones:0};
  const et=cab.querySelector(':scope>.relieve-pieza--etiqueta'),acc=cab.querySelector(':scope>.relieve-acciones,:scope>.relieve-pieza--accion');
  return {etiqueta:et?et.offsetWidth:0,acciones:acc?cab.offsetWidth-acc.offsetLeft:0};
}
export function instalarSiluetas(scope=document){
  const doc=scope.ownerDocument||scope,win=doc.defaultView,medidas=medidasDesdeCSS(doc.documentElement);
  const dibujar=host=>dibujarSilueta(host,{...piezasGenericas(host),medidas});
  const ro=new win.ResizeObserver(entries=>{const hosts=new Set(entries.map(e=>e.target.closest('.relieve-superficie')).filter(Boolean));for(const h of hosts)dibujar(h);});
  for(const host of scope.querySelectorAll('.relieve-superficie')){
    prepararSilueta(host);ro.observe(host);
    for(const pieza of host.querySelectorAll(':scope>.relieve-cabecera>*'))ro.observe(pieza);
    dibujar(host);
  }
  return {redibujar:()=>scope.querySelectorAll('.relieve-superficie').forEach(dibujar),desinstalar:()=>ro.disconnect()};
}

 
 
 
export function instalarVistasPrevias(doc=document){
  const win=doc.defaultView;if(win.__relieveVistas)return win.__relieveVistas;
  const medidas=medidasDesdeCSS(doc.documentElement);
  const dibujar=nodo=>{const t=nodo.querySelector('.node-title'),m=nodo.querySelector('.node-header .more');dibujarSilueta(nodo,{etiqueta:t?.offsetWidth||0,acciones:m?.offsetWidth||0,medidas});};
  const ro=new win.ResizeObserver(es=>{for(const n of new Set(es.map(e=>e.target.closest('.node')).filter(Boolean)))dibujar(n);});
  const vistos=new WeakSet();
   
  const encajar=nodo=>{const full=nodo.parentElement,wrap=full?.parentElement;if(!wrap?.classList.contains('preview-shared'))return;
    const w=nodo.offsetWidth,h=nodo.offsetHeight,escala=Number(/scale\(([\d.]+)\)/.exec(full.style.transform)?.[1]||wrap.dataset.previewScale||1);
    full.style.width=w+'px';full.style.height=h+'px';wrap.dataset.fullWidth=w;wrap.dataset.fullHeight=h;wrap.style.width=w*escala+'px';wrap.style.height=h*escala+'px';};
  const tomar=()=>{for(const n of doc.querySelectorAll('.preview-full-node>.node')){if(vistos.has(n))continue;vistos.add(n);prepararSilueta(n);ro.observe(n);for(const p of n.querySelectorAll('.node-title,.node-header .more'))ro.observe(p);ajustarNodoAGrilla(n,win);encajar(n);dibujar(n);}};
  tomar();
  const mo=new win.MutationObserver(tomar);mo.observe(doc.body,{childList:true,subtree:true});
  win.__relieveVistas={desinstalar(){mo.disconnect();ro.disconnect();for(const svg of doc.querySelectorAll('.preview-full-node>.node>.relieve-silueta'))svg.remove();win.__relieveVistas=null;}};
  return win.__relieveVistas;
}

 
 
 
 
export function instalarRelieveMapa(doc=document){
  const win=doc.defaultView,root=doc.documentElement;
  const nodos=doc.getElementById('nodes'),conexiones=doc.getElementById('connections'),mundo=doc.getElementById('world');
  if(!nodos||!conexiones||!mundo)throw new Error('No es el documento del mapa de nodos (faltan #nodes, #connections o #world).');
  if(win.__relieve)return win.__relieve;   
  const medidas=medidasDesdeCSS(root);

  const dibujarNodo=nodo=>{
    const titulo=nodo.querySelector('.node-title'),mas=nodo.querySelector('.node-header .more');
    dibujarSilueta(nodo,{etiqueta:titulo?.offsetWidth||0,acciones:mas?.offsetWidth||0,medidas});
  };
  const ro=new win.ResizeObserver(entries=>{const set=new Set(entries.map(e=>e.target.closest('.node')).filter(Boolean));for(const n of set){dibujarNodo(n);rehacerDe(n);}});
  const vigilar=nodo=>{
    prepararSilueta(nodo);ro.observe(nodo);
    for(const pieza of nodo.querySelectorAll('.node-title,.node-header .more'))ro.observe(pieza);
    dibujarNodo(nodo);
  };

   
   
  const anclaje=(id,lado)=>{
    const el=nodos.querySelector(`.node[data-id="${win.CSS.escape(id)}"]`);if(!el)return null;
    const puerto=el.querySelector(':scope>.port.output');
    return {x:el.offsetLeft+(lado==='salida'?el.offsetWidth:0),y:el.offsetTop+(puerto?puerto.offsetTop+puerto.offsetHeight/2:el.offsetHeight/2)};
  };
   
  const pasillo=({a,b})=>{
    const medio=(a.x+b.x)/2,arriba=Math.min(a.y,b.y),abajo=Math.max(a.y,b.y);if(b.x-a.x<200||abajo-arriba<1)return 0;
    let borde=0;for(const n of nodos.children){const x=n.offsetLeft,r=x+n.offsetWidth;if(x<medio&&medio<r&&r<b.x&&n.offsetTop<abajo&&n.offsetTop+n.offsetHeight>arriba)borde=Math.max(borde,r);}
    return borde?(borde+b.x)/2-medio:0;
  };
  const rehacer=path=>{
    if(!path.classList?.contains('graph-link')||path.classList.contains('pending-output-link'))return;
    const d=path.getAttribute('d');if(!d||d===path.__relieveD)return;
    const [de,a]=(path.dataset.link||'').split(' ');
    let ext={a:de&&anclaje(de,'salida'),b:a&&anclaje(a,'entrada')};
    if(!ext.a||!ext.b)ext=extremos(d);
    if(!ext)return;
    path.dataset.relieveOriginal=d;
     
    const alejado=mundo.classList.contains('simplified');
     
    const hueco=ext.b.x-ext.a.x,salida=alejado?(hueco>0?Math.max(4,Math.min(12,hueco/2)):12):(hueco>0?Math.max(8,Math.min(MEDIDAS.brazoSalida,hueco/2)):MEDIDAS.brazoSalida);
     
     
    const carril=alejado?(hueco>40?hueco/2-20:0):pasillo(ext);
    path.__relieveD=path.classList.contains('reading-link')?rutaLectura(ext.a,ext.b,{salida:alejado?Math.min(salida,Math.max(4,hueco/4)):MEDIDAS.lecturaSalida}):rutaBrazo(ext.a,ext.b,alejado?{radio:Math.min(8,Math.max(4,salida)),salida,carril}:{salida,carril});
    path.setAttribute('d',path.__relieveD);
  };
  const rehacerDe=nodo=>{const id=nodo.dataset.id;for(const p of conexiones.querySelectorAll('.graph-link')){const [de,a]=(p.dataset.link||'').split(' ');if(de===id||a===id){delete p.__relieveD;rehacer(p);}}};
  const marcarActivos=()=>{
    const sel=nodos.querySelector('.node.selected')?.dataset.id;
    for(const p of conexiones.querySelectorAll('.graph-link')){const [de,a]=(p.dataset.link||'').split(' ');p.classList.toggle('relieve-activo',Boolean(sel)&&(de===sel||a===sel));}
  };
   
  const publicarEscala=()=>{const m=/scale\(([-\d.e]+)\)/.exec(mundo.style.transform);conexiones.style.setProperty('--espora-camara-escala',m?m[1]:'1');};

  nodos.querySelectorAll('.node').forEach(vigilar);
  conexiones.querySelectorAll('.graph-link').forEach(rehacer);
  marcarActivos();publicarEscala();

  const moNodos=new win.MutationObserver(records=>{
    let seleccion=false;
    for(const r of records){
      if(r.type==='childList')for(const a of r.addedNodes){if(a.nodeType===1&&a.classList.contains('node'))vigilar(a);}
      else if(r.target.classList?.contains('node'))seleccion=true;
    }
    if(seleccion)marcarActivos();
  });
  moNodos.observe(nodos,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  const moConexiones=new win.MutationObserver(records=>{
    let nuevas=false;
    for(const r of records){if(r.type==='attributes')rehacer(r.target);else for(const a of r.addedNodes){if(a.nodeType===1){rehacer(a);nuevas=true;}}}
    if(nuevas)marcarActivos();
  });
  moConexiones.observe(conexiones,{subtree:true,childList:true,attributes:true,attributeFilter:['d']});
  let alejadoAntes=mundo.classList.contains('simplified');
  const moMundo=new win.MutationObserver(()=>{
    publicarEscala();
    const alejado=mundo.classList.contains('simplified');
    if(alejado!==alejadoAntes){alejadoAntes=alejado;for(const p of conexiones.querySelectorAll('.graph-link')){delete p.__relieveD;rehacer(p);}}
  });
  moMundo.observe(mundo,{attributes:true,attributeFilter:['style','class']});
  const vivo=instalarVivo(doc);

  return {
    redibujar:()=>nodos.querySelectorAll('.node').forEach(dibujarNodo),
    densidad:vivo.densidad,
    pulso:vivo.pulso,
    desinstalar(){
      vivo.desinstalar();ro.disconnect();moNodos.disconnect();moConexiones.disconnect();moMundo.disconnect();
      for(const svg of nodos.querySelectorAll('.node>.relieve-silueta'))svg.remove();
      for(const p of conexiones.querySelectorAll('.graph-link')){if(p.dataset.relieveOriginal){p.setAttribute('d',p.dataset.relieveOriginal);delete p.dataset.relieveOriginal;}delete p.__relieveD;p.classList.remove('relieve-activo');}
      conexiones.style.removeProperty('--espora-camara-escala');delete root.dataset.relieveArranque;if(win.__relieve===this)win.__relieve=null;
    }
  };
}
