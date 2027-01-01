 
 
 
 
 
 
 
 
 
 
 

const PROCEDENCIA=/\s+·\s+(medición propia|medición|literatura|estimado)\s*$/i;
const SVG='http://www.w3.org/2000/svg';

 
export function quitarProcedencia(texto){const m=PROCEDENCIA.exec(texto||'');return m?{texto:texto.slice(0,m.index),origen:m[1]}:null;}

 
export function tipoDeLectura(texto){const t=(texto||'').trim();return !t||/\d/.test(t)||/^[—–-]$/.test(t)?'cifra':'texto';}

function instalarDatosLimpios(nodos,win){
  const limpiar=output=>{
    const tipo=tipoDeLectura(output.textContent.replace(PROCEDENCIA,''));if(output.dataset.relieveLectura!==tipo)output.dataset.relieveLectura=tipo;
    const r=quitarProcedencia(output.textContent);if(!r)return;
    output.dataset.relieveProcedencia=r.origen;
    const base=(output.title||'').replace(/^Procedencia: [^.]*\.\s*/,'');
    output.title=`Procedencia: ${r.origen}.${base?' '+base:''}`;
    output.textContent=r.texto;
  };
  const todos=()=>nodos.querySelectorAll('.node output').forEach(limpiar);
  todos();
  const mo=new win.MutationObserver(records=>{for(const r of records){const o=(r.target.nodeType===1?r.target:r.target.parentElement)?.closest?.('output');if(o)limpiar(o);else if(r.type==='childList')for(const a of r.addedNodes)if(a.nodeType===1)a.querySelectorAll?.('output').forEach(limpiar);}});
  mo.observe(nodos,{subtree:true,childList:true,characterData:true});
  return ()=>{mo.disconnect();for(const o of nodos.querySelectorAll('output[data-relieve-procedencia]')){o.textContent=`${o.textContent} · ${o.dataset.relieveProcedencia}`;o.title=o.title.replace(/^Procedencia: [^.]*\.\s*/,'');delete o.dataset.relieveProcedencia;}for(const o of nodos.querySelectorAll('output[data-relieve-lectura]'))delete o.dataset.relieveLectura;};
}

 
 
 
export const DATO_CLAVE={
  nutrients:['Relación C:N'],
  substrate:['Retención de agua','Humedad del sustrato','Cantidad'],
  sterilization:['Temperatura'],
  strain:['Viabilidad actual'],
  petri:['Temperatura de superficie'],
  contamination:['Moho · área del agar'],
  extraction:['Probabilidad de éxito'],
  inoculation:['Spawn rate','Puntos','Técnica'],
  spawn:['Colonización'],
  humidification:['Frecuencia','Tipo'],
  primordia:['Probabilidad de éxito','Cantidad detectada'],
  mushrooms:['Diámetro de sombrero','Cuerpos fructíferos']
};
export const tipoDeNodo=id=>String(id||'').replace(/\d+$/,'').replace(/Small$/,'');

const visible=el=>el&&!el.closest('[hidden],[aria-hidden=true],.sr-only');
const conValor=t=>{const s=(t||'').trim();return s&&s!=='—'&&!/^(Seleccionar|Elegir|Escribir)…$/.test(s)?s:'';};
const tituloModulo=m=>(m?.querySelector('h3')?.childNodes[0]?.textContent||m?.querySelector('h3')?.textContent||'').trim();
const etiquetaFila=f=>(f?.querySelector(':scope>label,:scope>span:first-child')?.textContent||'').trim();
function valorDeCampo(c){
  const unidad=c.closest('.espora-number-control')?.querySelector('.espora-number-unit')?.textContent||'';
  const v=c.tagName==='SELECT'?c.selectedOptions[0]?.textContent:c.value;
  return conValor(v)?`${v}${unidad?' '+unidad:''}`.trim():'';
}
function valorDeFila(fila){
  const o=fila.querySelector(':scope>output');if(o&&visible(o)&&conValor(o.textContent))return o.textContent.trim();
  const c=[...fila.querySelectorAll('select,input:not([type=range]):not([type=checkbox])')].find(visible);
  return c?conValor(valorDeCampo(c)):'';
}
function buscarPorNombre(nodo,nombre){
  for(const m of nodo.querySelectorAll('.module')){
    const metrica=m.querySelector('.metric');
    if(metrica&&visible(metrica)&&tituloModulo(m).startsWith(nombre)&&conValor(metrica.textContent))return {valor:metrica.textContent.trim(),nombre:tituloModulo(m),fuente:metrica};
  }
  for(const f of nodo.querySelectorAll('.row')){
    const e=etiquetaFila(f);if(!e.startsWith(nombre)||!visible(f))continue;
    const valor=valorDeFila(f);if(valor)return {valor,nombre:e,fuente:f};
  }
  return null;
}
export function datoClave(nodo){
  for(const nombre of DATO_CLAVE[tipoDeNodo(nodo.dataset.id)]||[]){const d=buscarPorNombre(nodo,nombre);if(d)return d;}
   
  const metrica=[...nodo.querySelectorAll('.metric')].find(m=>visible(m)&&conValor(m.textContent));
  if(metrica)return {valor:metrica.textContent.trim(),nombre:tituloModulo(metrica.closest('.module')),fuente:metrica};
  for(const f of nodo.querySelectorAll('.row')){if(!visible(f))continue;const valor=valorDeFila(f);if(valor)return {valor,nombre:etiquetaFila(f)||tituloModulo(f.closest('.module')),fuente:f};}
  return null;
}

 
export function numeroDe(texto){const m=/[−-]?\d+(?:[.\s]\d{3})*(?:,\d+)?|[−-]?\d+(?:\.\d+)?/.exec(String(texto||'').replace(/\u00a0/g,' '));if(!m)return null;const s=m[0].replace('−','-');if(s.includes(','))return Number(s.replace(/[.\s]/g,'').replace(',','.'));return Number(/^-?\d{1,3}(?:[.\s]\d{3})+$/.test(s)?s.replace(/[.\s]/g,''):s);}
export function tendencia(antes,ahora){
  const a=numeroDe(antes),b=numeroDe(ahora);if(a===null||b===null||a===b)return '';
  const decimales=Math.max(...[antes,ahora].map(t=>(/,(\d+)/.exec(t)||[,''])[1].length));
  const d=b-a;return `${d>0?'+':'−'}${Math.abs(d).toLocaleString('es-AR',{minimumFractionDigits:decimales,maximumFractionDigits:decimales})}`;
}

 
 
 
export const UMBRAL_COMPLETO=.8;
export function bandaDensidad(zoom,simplificado,umbral=UMBRAL_COMPLETO){return simplificado?'chip':zoom<umbral-1e-6?'media':'completa';}
const escalaDe=mundo=>{const z=parseFloat(mundo.style.getPropertyValue('--espora-camara-zoom'));if(Number.isFinite(z))return z;const m=/matrix\(([^,]+)/.exec(mundo.ownerDocument.defaultView.getComputedStyle(mundo).transform||'');return m?Number(m[1])/0.75:1;};

function instalarFranjas(nodos,mundo,doc,win){
  const franjas=new Map(),ultimo=new Map(),inicio=win.performance.now(),CALMA=4000;
  let modo='auto';
  const pintar=nodo=>{
    let f=franjas.get(nodo);
    if(!f){f=doc.createElement('div');f.className='relieve-franja';f.setAttribute('aria-hidden','true');f.innerHTML='<span></span><b></b><i></i>';nodo.append(f);franjas.set(nodo,f);}
    const dato=datoClave(nodo),valor=dato?.valor||'—',nombre=dato?.nombre||'Sin datos';
    const previo=ultimo.get(nodo);
     
    if(previo&&previo.nombre===nombre&&previo.valor!==valor&&win.performance.now()-inicio>CALMA){const t=tendencia(previo.valor,valor);f.querySelector('i').textContent=t;f.dataset.tendencia=t.startsWith('+')?'sube':t?'baja':'';}
    else if(previo?.nombre!==nombre){f.querySelector('i').textContent='';delete f.dataset.tendencia;}
    ultimo.set(nodo,{nombre,valor});
    f.querySelector('b').textContent=valor;f.querySelector('span').textContent=nombre;
  };
  const todas=()=>nodos.querySelectorAll('.node').forEach(pintar);
  const aplicarBanda=()=>{
    const banda=modo==='auto'?bandaDensidad(escalaDe(mundo),mundo.classList.contains('simplified')):modo==='media'?'media':'completa';
    if(mundo.classList.contains('relieve-medio')!==(banda==='media')){mundo.classList.toggle('relieve-medio',banda==='media');if(banda==='media')todas();}
  };
  todas();aplicarBanda();
  let pendiente=0;const programar=()=>{if(!pendiente)pendiente=win.requestAnimationFrame(()=>{pendiente=0;todas();});};
  const mo=new win.MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('.relieve-franja')&&!(r.target.parentElement?.closest?.('.relieve-franja'))))programar();});
  mo.observe(nodos,{subtree:true,childList:true,characterData:true});
  const moMundo=new win.MutationObserver(aplicarBanda);moMundo.observe(mundo,{attributes:true,attributeFilter:['style','class']});
  nodos.addEventListener('input',programar);nodos.addEventListener('change',programar);
  return {
    densidad(m='auto'){modo=['auto','media','completa'].includes(m)?m:'auto';aplicarBanda();return modo;},
    desinstalar(){mo.disconnect();moMundo.disconnect();nodos.removeEventListener('input',programar);nodos.removeEventListener('change',programar);for(const f of franjas.values())f.remove();mundo.classList.remove('relieve-medio');}
  };
}

 
 
 
export function faltaEnCampo(campo,win){
  if(!campo.offsetWidth)return 0;
  if(campo.tagName==='SELECT'){const o=campo.options[campo.selectedIndex];if(!o)return 0;const st=win.getComputedStyle(campo);const c=win.document.createElement('canvas').getContext('2d');c.font=`${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;return Math.max(0,Math.ceil(c.measureText(o.text).width-(campo.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight))));}
  const el=campo.matches('input')?campo:campo.querySelector('input');
  return el?Math.max(0,el.scrollWidth-el.clientWidth):0;
}
export function filaPartida(fila){const hijos=[...fila.children].filter(h=>h.offsetWidth);return hijos.length>1&&hijos.some(h=>h.offsetTop>hijos[0].offsetTop+4);}
const CAMPOS_DE_FILA='.module .row > select, .module .row > input:not([type=range]):not([type=checkbox]):not([type=radio]), .module .row > .espora-map-field, .module .row > .espora-number-control';
export const GRILLA={columna:40,medianil:8,relleno:24};
export function ajustarAGrilla(ancho,{columna=40,medianil=8}=GRILLA){const paso=columna+medianil;return paso*Math.max(1,Math.round((ancho+medianil)/paso))-medianil;}



export function ajustarNodoAGrilla(nodo,win,tocados=new Set()){
  if(nodo.dataset.relieveGrilla)return tocados;
  const marcar=(el,clase,ancho)=>{el.classList.add(clase);if(ancho!=null)el.style.setProperty('--relieve-grilla',ancho+'px');tocados.add(el);};
  const filas=cuerpo=>[cuerpo,...cuerpo.querySelectorAll('*')].filter(el=>!el.closest('.module')||el===cuerpo).filter(el=>{const s=win.getComputedStyle(el);return s.display.includes('flex')&&el.children.length>1;});
  const cuerpo=nodo.querySelector(':scope>.node-body');if(!cuerpo||!nodo.offsetWidth)return tocados;
   
  const plan=[];
  for(const c of filas(cuerpo)){
    const fila=win.getComputedStyle(c).flexDirection.startsWith('row');
    const hijos=[...c.children].filter(h=>h.offsetWidth&&win.getComputedStyle(h).position!=='absolute');
    if(fila&&hijos.length>1){hijos.forEach((h,i)=>plan.push(i<hijos.length-1?[h,'relieve-grilla-celda',ajustarAGrilla(h.offsetWidth)]:[h,'relieve-grilla-resto']));}
    else if(!fila)plan.push([c,'relieve-grilla-columna']);
  }
  plan.push([nodo,'relieve-grilla-nodo',ajustarAGrilla(nodo.offsetWidth-GRILLA.relleno)+GRILLA.relleno]);
  for(const [el,clase,ancho] of plan)marcar(el,clase,ancho);
   
   
  const ancho=el=>parseFloat(el.style.getPropertyValue('--relieve-grilla'))||0;
   
  for(const modulo of cuerpo.querySelectorAll('.module')){
    const campos=[...modulo.querySelectorAll(CAMPOS_DE_FILA)].filter(c=>c.closest('.module')===modulo);
    const falta=Math.max(0,...campos.map(c=>faltaEnCampo(c,win)));
    if(falta)for(const c of campos){c.style.setProperty('--relieve-campo-extra',Math.ceil(falta/8)*8+'px');tocados.add(c);}
  }
  for(let vuelta=0;vuelta<6;vuelta++){
    const partidas=[...cuerpo.querySelectorAll('.module .row')].filter(filaPartida);
    if(!partidas.length)break;
    const celdas=new Set();
    for(const f of partidas)for(let el=f.closest('.module');el&&el!==cuerpo;el=el.parentElement)if(el.classList.contains('relieve-grilla-celda'))celdas.add(el);
    for(const c of celdas)c.style.setProperty('--relieve-grilla',ancho(c)+GRILLA.columna+GRILLA.medianil+'px');
    nodo.style.setProperty('--relieve-grilla',ancho(nodo)+GRILLA.columna+GRILLA.medianil+'px');
    nodo.dataset.relieveEnsanche=vuelta+1;
  }
  nodo.dataset.relieveGrilla='1';tocados.add(nodo);
  return tocados;
}
export function deshacerGrilla(tocados){for(const el of tocados){el.classList.remove('relieve-grilla-celda','relieve-grilla-resto','relieve-grilla-columna','relieve-grilla-nodo');el.style.removeProperty('--relieve-grilla');el.style.removeProperty('--relieve-campo-extra');delete el.dataset.relieveEnsanche;delete el.dataset.relieveGrilla;}}

function instalarGrilla(nodos,mundo,win){
  const tocados=new Set();
  const medible=()=>!mundo.classList.contains('simplified')&&!mundo.classList.contains('relieve-medio');
  const ajustarNodo=nodo=>{if(medible())ajustarNodoAGrilla(nodo,win,tocados);};
  const todos=()=>nodos.querySelectorAll('.node').forEach(ajustarNodo);
  todos();
  const mo=new win.MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(a=>a.nodeType===1&&a.classList?.contains('node'))))todos();});
  mo.observe(nodos,{childList:true});
  const moMundo=new win.MutationObserver(todos);moMundo.observe(mundo,{attributes:true,attributeFilter:['class']});
   
  const alAparecer=win.ResizeObserver?new win.ResizeObserver(todos):null;alAparecer?.observe(mundo);
  return ()=>{mo.disconnect();moMundo.disconnect();alAparecer?.disconnect();deshacerGrilla(tocados);};
}

 
 
export function profundidades(enlaces){
  const prof=new Map(),entrantes=new Map();
  for(const [a,b] of enlaces){if(!entrantes.has(b))entrantes.set(b,[]);entrantes.get(b).push(a);}
  const calcular=(id,visitando=new Set())=>{
    if(prof.has(id))return prof.get(id);if(visitando.has(id))return 0;visitando.add(id);
    const p=Math.max(-1,...(entrantes.get(id)||[]).map(o=>calcular(o,visitando)))+1;prof.set(id,p);return p;
  };
  for(const [a,b] of enlaces){calcular(a);calcular(b);}
  return prof;
}
 
export function huella(nodo){
  return [...nodo.querySelectorAll('.metric,output')].map(o=>o.textContent.trim()).join('|')+'#'+(nodo.dataset.cultivationState||'')+'#'+(nodo.dataset.bulkProgress||'');
}
export function nodosCambiados(antes,ahora){const c=new Set();for(const [id,h] of ahora)if(antes.has(id)&&antes.get(id)!==h)c.add(id);return c;}

function instalarPulso(nodos,conexiones,mundo,win,{velocidad=0.7,escalon=520,intervalo=2600,espera=160}={}){
  const reducido=win.matchMedia('(prefers-reduced-motion: reduce)');
  let ultima=0,activas=[],espera_=0;
  const huellas=()=>new Map([...nodos.querySelectorAll('.node')].map(n=>[n.dataset.id,huella(n)]));
  let anteriores=huellas();
  const ola=({desde=null,enlaces=null}={})=>{
    if(reducido.matches)return 0;
    const brazos=[...conexiones.querySelectorAll('.graph-link:not(.reading-link):not(.pending-output-link)')].filter(p=>p.dataset.link&&p.getTotalLength);
    const prof=profundidades(brazos.map(p=>p.dataset.link.split(' ')));
    const elegidos=brazos.filter(p=>enlaces?enlaces.has(p.dataset.link):!desde||desde.has(p.dataset.link.split(' ')[0]));
    const base=Math.min(...elegidos.map(p=>prof.get(p.dataset.link.split(' ')[0])||0));
    const alejado=mundo.classList.contains('simplified');
    for(const p of elegidos){
      const [de,a]=p.dataset.link.split(' ');const largo=p.getTotalLength();if(!(largo>1))continue;
      const origen=nodos.querySelector(`.node[data-id="${win.CSS.escape(de)}"]`),destino=nodos.querySelector(`.node[data-id="${win.CSS.escape(a)}"]`);
      const color=win.getComputedStyle(origen||nodos).getPropertyValue('--type').trim()||'#fff';
      const retraso=((prof.get(de)||0)-base)*escalon,dur=Math.max(480,Math.min(1600,largo/velocidad));
      const trazo=(clase,ancho)=>{const t=conexiones.ownerDocument.createElementNS(SVG,'path');t.setAttribute('d',p.getAttribute('d'));t.setAttribute('class',clase);t.style.stroke=color;t.style.color=color;t.style.strokeWidth=ancho+'px';conexiones.append(t);return t;};
       
      const filamento=trazo('relieve-pulso-filamento',alejado?1.5:3),punta=trazo('relieve-pulso-punta',alejado?4:10);
      filamento.style.strokeDasharray=`${largo} ${largo}`;punta.style.strokeDasharray=`0 ${largo+20}`;
      const f=filamento.animate([{strokeDashoffset:largo,opacity:.9},{strokeDashoffset:0,opacity:.9,offset:.62},{strokeDashoffset:0,opacity:0}],{duration:dur*1.6,delay:retraso,easing:'cubic-bezier(.3,.1,.3,1)',fill:'both'});
      const t=punta.animate([{strokeDashoffset:0,opacity:0},{opacity:1,offset:.08},{strokeDashoffset:-largo,opacity:1,offset:.92},{strokeDashoffset:-largo,opacity:0}],{duration:dur,delay:retraso,easing:'cubic-bezier(.45,0,.25,1)',fill:'both'});
      activas.push(f,t);
      t.onfinish=()=>{punta.remove();const cuello=destino?.querySelector(':scope>.port.input');if(cuello){cuello.style.setProperty('--relieve-pulso-color',color);cuello.classList.remove('relieve-absorbe');void cuello.offsetWidth;cuello.classList.add('relieve-absorbe');win.setTimeout(()=>cuello.classList.remove('relieve-absorbe'),700);}};
      f.onfinish=()=>filamento.remove();
    }
    return elegidos.length;
  };
   
   
  const alCambiarTiempo=()=>{
    if(espera_)return;
    espera_=win.setTimeout(()=>{
      espera_=0;const ahora=win.performance.now();if(ahora-ultima<intervalo)return;
      const actuales=huellas(),cambiados=nodosCambiados(anteriores,actuales);
      if(!cambiados.size)return;
      anteriores=actuales;ultima=ahora;ola({desde:cambiados});
    },espera);
  };
  win.addEventListener('espora:time-change',alCambiarTiempo);
   
   
  let nuevas=null;
  const sumar=enlace=>{
   if(!nuevas){nuevas=new Set();win.requestAnimationFrame(()=>{const enlaces=nuevas;nuevas=null;ola({enlaces});});}
   nuevas.add(enlace);};
  const alConectar=e=>{const {from,to}=e.detail||{};if(from&&to)sumar(`${from} ${to}`);};
   
  const alSumarConectado=e=>{const {nodeId,connectFrom,connectTo}=e.detail||{};if(!nodeId)return;if(connectFrom)sumar(`${connectFrom} ${nodeId}`);if(connectTo)sumar(`${nodeId} ${connectTo}`);};
  win.addEventListener('espora:connection-add',alConectar);win.addEventListener('espora:node-add',alSumarConectado);
  const control=win.document.getElementById('time');
  control?.addEventListener('input',alCambiarTiempo);
  return {
    ola,
    desinstalar(){win.clearTimeout(espera_);win.removeEventListener('espora:time-change',alCambiarTiempo);win.removeEventListener('espora:connection-add',alConectar);win.removeEventListener('espora:node-add',alSumarConectado);control?.removeEventListener('input',alCambiarTiempo);for(const a of activas)a.cancel();activas=[];conexiones.querySelectorAll('.relieve-pulso-filamento,.relieve-pulso-punta').forEach(e=>e.remove());}
  };
}

 
 
 
 
 
export function nuevosModulos(antes,ahora){const previos=new Set(antes||[]);return (ahora||[]).filter(id=>!previos.has(id));}
const HOJA_DE_LECTURA=':is(span,output,strong,b,small,dd,td,p,em)';
const esLectura=el=>!el.children.length&&!el.closest('label,button,select,.espora-number-control,.number-control,h3,.node-header,[hidden]')&&(el.textContent||'').trim();
function marcar(el,clase){el.classList.remove(clase);void el.offsetWidth;el.classList.add(clase);el.addEventListener('animationend',()=>el.classList.remove(clase),{once:true});}
function instalarMovimiento(nodos,win){
  const reducido=win.matchMedia('(prefers-reduced-motion: reduce)');
  const visibles=new Map(),previas=new Map();
   
   
  const moPrevias=new win.MutationObserver(()=>{for(const n of nodos.querySelectorAll('.node'))previas.set(n.dataset.id,n.querySelector('.module.module-preview')?.dataset.module||null);});
  moPrevias.observe(nodos,{childList:true,subtree:true});
  const leer=nodo=>[...nodo.querySelectorAll('.module[data-module]')].filter(m=>!m.hidden).map(m=>m.dataset.module);
  for(const n of nodos.querySelectorAll('.node'))visibles.set(n.dataset.id,leer(n));
  const alCambiarModulos=e=>{
    const {nodeId,modules}=e.detail||{};const nodo=nodos.querySelector(`.node[data-id="${win.CSS.escape(String(nodeId))}"]`);if(!nodo)return;
    const ahora=leer(nodo);const nuevos=nuevosModulos(visibles.get(nodeId)||[],ahora);visibles.set(nodeId,ahora);
    if(reducido.matches)return;
    for(const id of nuevos){const m=nodo.querySelector(`.module[data-module="${win.CSS.escape(id)}"]`);if(m)marcar(m,previas.get(nodeId)===id?'relieve-asienta':'relieve-nace');}
  };
  const alAgregarNodo=e=>{
    const nodo=nodos.querySelector(`.node[data-id="${win.CSS.escape(String(e.detail?.nodeId))}"]`);if(!nodo)return;
    visibles.set(nodo.dataset.id,leer(nodo));if(!reducido.matches)marcar(nodo,'relieve-nace');
  };
   
   
  let foto=null,hasta=0,temporizador=0;
  const tomarFoto=()=>{foto=new Map([...nodos.querySelectorAll(`.module ${HOJA_DE_LECTURA}`)].filter(esLectura).map(el=>[el,el.textContent]));};
  const alEmpezar=e=>{if(e.target.closest?.('.module'))tomarFoto();};
  const alEditar=e=>{
    if(!e.target.closest?.('.module')||reducido.matches)return;
    if(!foto)tomarFoto();hasta=win.performance.now()+700;
    win.clearTimeout(temporizador);temporizador=win.setTimeout(()=>{
      if(!foto||win.performance.now()>hasta+400)return;let n=0;
      for(const [el,texto] of foto){if(el.isConnected&&el.textContent!==texto&&n<40){marcar(el,'relieve-cambia');n++;}}
      foto=null;
    },180);
  };
   
   
   
  const doc=nodos.ownerDocument;let medidas=new Map();
  const medir=()=>{medidas=new Map();for(const n of nodos.querySelectorAll('.node[data-id]')){
     
    const caja=n.getBoundingClientRect(),escala=caja.width/(n.offsetWidth||1)||1;
    const piezas=new Map([...n.querySelectorAll('.module[data-module]')].filter(m=>!m.hidden&&m.offsetParent).map(m=>{const r=m.getBoundingClientRect();
      return [m.dataset.module,{padre:n,x:(r.left-caja.left)/escala-n.clientLeft,y:(r.top-caja.top)/escala-n.clientTop,w:r.width/escala,h:r.height/escala}];}));
    medidas.set(n.dataset.id,{padre:n.offsetParent||n.parentElement,x:n.offsetLeft,y:n.offsetTop,w:n.offsetWidth,h:n.offsetHeight,piezas});}};
  const huella=(m,clase)=>{if(!m?.padre?.isConnected||!m.w||!m.h)return;const el=doc.createElement('div');el.className=`relieve-huella ${clase}`;el.setAttribute('aria-hidden','true');
    Object.assign(el.style,{left:`${m.x}px`,top:`${m.y}px`,width:`${m.w}px`,height:`${m.h}px`});m.padre.append(el);
    const quitar=()=>el.remove();el.addEventListener('animationend',quitar,{once:true});win.setTimeout(quitar,600);};
  const alPresionar=()=>medir();
  const moSalidas=new win.MutationObserver(cambios=>{if(reducido.matches)return;for(const c of cambios)for(const n of c.removedNodes)
    if(n.nodeType===1&&n.classList.contains('node')&&n.dataset.id&&!nodos.querySelector(`.node[data-id="${win.CSS.escape(n.dataset.id)}"]`))huella(medidas.get(n.dataset.id),'relieve-huella-nodo');});
  moSalidas.observe(nodos,{childList:true});
  const alQuitarModulos=e=>{if(reducido.matches)return;const {nodeId}=e.detail||{};const antes=medidas.get(nodeId);if(!antes)return;
    const nodo=nodos.querySelector(`.node[data-id="${win.CSS.escape(String(nodeId))}"]`);if(!nodo)return;const ahora=new Set(leer(nodo));
    for(const [id,m] of antes.piezas)if(!ahora.has(id))huella(m,'relieve-huella-modulo');medir();};
  doc.addEventListener('pointerdown',alPresionar,true);doc.addEventListener('keydown',alPresionar,true);
  win.addEventListener('espora:modules-change',alQuitarModulos);
  win.addEventListener('espora:modules-change',alCambiarModulos);win.addEventListener('espora:node-add',alAgregarNodo);
  nodos.addEventListener('pointerdown',alEmpezar,true);nodos.addEventListener('keydown',alEmpezar,true);
  nodos.addEventListener('input',alEditar);nodos.addEventListener('change',alEditar);
  return ()=>{moPrevias.disconnect();moSalidas.disconnect();doc.removeEventListener('pointerdown',alPresionar,true);doc.removeEventListener('keydown',alPresionar,true);
    win.removeEventListener('espora:modules-change',alQuitarModulos);win.removeEventListener('espora:modules-change',alCambiarModulos);win.removeEventListener('espora:node-add',alAgregarNodo);
    nodos.removeEventListener('pointerdown',alEmpezar,true);nodos.removeEventListener('keydown',alEmpezar,true);
    nodos.removeEventListener('input',alEditar);nodos.removeEventListener('change',alEditar);win.clearTimeout(temporizador);};
}

export function instalarVivo(doc){
  const win=doc.defaultView,nodos=doc.getElementById('nodes'),conexiones=doc.getElementById('connections'),mundo=doc.getElementById('world');
  const sinProcedencia=instalarDatosLimpios(nodos,win);
   
  const sinGrilla=instalarGrilla(nodos,mundo,win);
  const franjas=instalarFranjas(nodos,mundo,doc,win);
  const pulso=instalarPulso(nodos,conexiones,mundo,win);
  const sinMovimiento=instalarMovimiento(nodos,win);
  return {densidad:franjas.densidad,pulso:pulso.ola,desinstalar(){sinMovimiento();pulso.desinstalar();franjas.desinstalar();sinGrilla();sinProcedencia();}};
}
