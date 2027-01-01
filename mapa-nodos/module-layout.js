 
 
 
 
 
 
 
export const TENDENCIA_ANCHA=['properties','composition','recipe','usage','water-properties','nutrient-composition','composition-percent','fruiting-opening','openings','expected-rate','schedule','targets','thermal-response'];
export const TENDENCIA_ALTA=['visualizer','visualizer-1','visualizer-2','visualizer-3d','tool','marker','network-view','spatial-view','thermal-view'];
const CLASES_ANCHAS=/graph-properties|nutrient-composition|water-properties|composition-percent|fruiting-opening|mushroom-properties|primordia-properties/;
const CLASES_ALTAS=/substrate-visual|graph-photo|graph-tool|graph-marker|extraction-visual|contamination-image/;

 
export function tendenciaDe(card){
  const id=card.dataset.moduleOption||card.dataset.sourceModule||card.dataset.module||'',cls=card.className||'';
  if(TENDENCIA_ALTA.includes(id)||CLASES_ALTAS.test(cls))return 'alta';
  if(TENDENCIA_ANCHA.includes(id)||CLASES_ANCHAS.test(cls))return 'ancha';
  return null;
}
export function etiquetarModulos(nodeElement){
  for(const card of nodeElement.querySelectorAll('.module')){const t=tendenciaDe(card);if(t)card.dataset.tendency=t;else delete card.dataset.tendency;}
}
 
const COLUMNA=300,HUECO=8,BORDE=22,RELLENO=24;
export const ocupaFila=(id,nodo)=>id==='fruiting-opening'||id==='contamination-experiment'||(id==='openings'&&nodo==='Sustrato');
export function repartoDeSumados(ids,anchoDiseno,nodo){
  const entran=Math.max(1,Math.floor((anchoDiseno-BORDE+HUECO)/(COLUMNA+HUECO)));
  if(ids.includes('contamination-experiment'))return {columns:1,width:anchoDiseno};
  const pedidas=ids.length>=7?3:ids.length>=3||ids.some(id=>ocupaFila(id,nodo))?2:1,columns=Math.max(entran,pedidas);
  if(columns===entran)return {columns,width:anchoDiseno};
  return {columns,width:Math.ceil((columns*COLUMNA+(columns-1)*HUECO+BORDE-RELLENO+HUECO)/48)*48-HUECO+RELLENO};
}
export function filasDeSumados(ids,columns,nodo){
  const filas=[];let fila=null;
  for(const id of ids){if(ocupaFila(id,nodo)){filas.push([id]);fila=null;continue;}if(!fila||fila.length>=columns)filas.push(fila=[]);fila.push(id);}
  return filas;
}
const MARGEN=11,TOLERANCIA=4;
 
export function tamanoNecesario(element){
  const body=element.querySelector('.node-body');if(!body||!body.children.length)return null;
  let right=0,bottom=0;
  for(const child of body.children){if(child.hidden)continue;right=Math.max(right,child.offsetLeft+Math.max(child.offsetWidth,child.scrollWidth));bottom=Math.max(bottom,child.offsetTop+Math.max(child.offsetHeight,child.scrollHeight));}
   
  return {width:Math.ceil(body.offsetLeft+right+MARGEN),height:Math.ceil(body.offsetTop+bottom+MARGEN)};
}
 
 
 
export function ajustarNodo(n,renderCamera){
  const element=n.element;if(!element||!n.adaptable)return false;
  const need=tamanoNecesario(element);if(!need)return false;
  if(n.height!==n.ultimoAlto||n.width!==n.ultimoAncho){n.extraAlto=0;n.extraAncho=0;n.extraSumados=0;}
  const sinExtraAlto=n.height-(n.extraAlto||0)-(n.extraSumados||0),baseWidth=n.width-(n.extraAncho||0);
   
  const diseno=n.baseHeight??=sinExtraAlto,declarado=Math.max(0,sinExtraAlto-diseno);
   
  const exceso=(valor,base)=>valor-base>TOLERANCIA?valor-base:0;
  const extraAlto=exceso(need.height,diseno),extraAncho=exceso(need.width,baseWidth);
   
  const sumadosEl=element.querySelector('.node-extra-modules');
  const extraSumados=sumadosEl?Math.max(0,Math.ceil(sumadosEl.offsetHeight+3+8)-declarado):0;
  if(extraAlto===(n.extraAlto||0)&&extraAncho===(n.extraAncho||0)&&extraSumados===(n.extraSumados||0))return false;
  n.extraAlto=extraAlto;n.extraAncho=extraAncho;n.extraSumados=extraSumados;
  n.height=diseno+extraAlto+declarado+extraSumados;n.width=baseWidth+extraAncho;n.ultimoAlto=n.height;n.ultimoAncho=n.width;
  element.style.height=`${n.height}px`;element.style.width=`${n.width}px`;
   
  if(sumadosEl)sumadosEl.style.top=`${diseno+extraAlto-3}px`;
  renderCamera?.();return true;
} 
export function instalarDiseñoAdaptable({root,nodes,renderCamera,adaptable=()=>true}){
  const pendientes=new Set();let frame=0;
  const programar=n=>{pendientes.add(n);if(!frame)frame=requestAnimationFrame(()=>{frame=0;for(const item of [...pendientes]){pendientes.delete(item);ajustarNodo(item,renderCamera);}});};
  const observer=new ResizeObserver(entries=>{for(const entry of entries){const element=entry.target.closest('.node'),n=nodes.find(item=>item.element===element);if(n)programar(n);}});
  const vigilar=element=>{
    const n=nodes.find(item=>item.element===element);if(!n)return;
    etiquetarModulos(element);if(!adaptable(n))return;
    n.adaptable=true;n.baseWidth??=n.width;
    const body=element.querySelector('.node-body');if(!body)return;
    observer.observe(body);for(const child of body.querySelectorAll('.module'))observer.observe(child);
    const vigilarSumados=()=>{const s=element.querySelector('.node-extra-modules');if(s){observer.observe(s);for(const c of s.querySelectorAll('.module'))observer.observe(c);}};vigilarSumados();
    new MutationObserver(()=>{vigilarSumados();programar(n);}).observe(element,{childList:true});
    new MutationObserver(()=>{etiquetarModulos(element);for(const child of body.querySelectorAll('.module'))observer.observe(child);programar(n);}).observe(body,{childList:true,subtree:true});
    programar(n);
  };
  for(const element of root.querySelectorAll('.node'))vigilar(element);
  new MutationObserver(records=>{for(const record of records)for(const added of record.addedNodes)if(added.nodeType===1&&added.classList.contains('node'))vigilar(added);}).observe(root,{childList:true});
}
