 
 
 
import {buildDesignedTemplate} from './designed-node-templates.js';
import {renderCatalogModule,escape} from './catalog-module-content.js';
import {MODULES,getCatalogNode} from './node-catalog.js';
import {linkedEnvironment} from './environment-link.js';
import {strainToThermalFields} from './base-de-datos/base.js';
import {morfologia,morphologyProfile,substrateMassKg} from './morfologia.js';
import {HORAS,etiquetaHora,hitos,respuestaVelo,lecturaEn,instanteDe,horaDe,ejemplaresDe,medidasCultivo,haEmergido,haDesplegado} from './velo-model.js';

export const VELO_TITLE='Velo de novia / VN-07';
export const VELO_CEPA='phallus-indusiatus-referencia';
const CEPA='vn-strain';
 
let camposCepa={};
export function setVeloStrain(strain,schema){camposCepa=Object.fromEntries(Object.entries(strainToThermalFields(strain,schema)).map(([index,value])=>[`${CEPA}-thermal-response-${index}`,String(value)]));}
if(typeof window!=='undefined'&&/^https?:$/.test(window.location.protocol)){
  try{const {loadDatabase}=await import('./base-de-datos/cargar.js'),db=await loadDatabase();setVeloStrain(db.strains.find(s=>s.id===VELO_CEPA),db.schema);}catch{}
}

 
export const veloLinks=[
  ['vn-strain','vn-substrate'],['vn-humidifier','vn-humidity'],['vn-ventilation','vn-co2'],
  ['vn-substrate','vn-fruiting'],['vn-soil','vn-fruiting'],['vn-temperature','vn-fruiting'],['vn-humidity','vn-fruiting'],['vn-light','vn-fruiting'],['vn-co2','vn-fruiting'],
  ['vn-fruiting','vn-primordium'],['vn-primordium','vn-seta'],['vn-seta','vn-harvest'],
  ['vn-primordium','vn-volva','reading'],['vn-seta','vn-indusium','reading']
];
 
 
 
 
export const veloLayout={
  'vn-humidifier':[0,102,170],'vn-strain':[0,186,150],'vn-ventilation':[0,270,150],
  'vn-humidity':[220,102,190],'vn-substrate':[220,186,150],'vn-co2':[220,270,150],
  'vn-light':[450,60,150],'vn-temperature':[450,144,160],'vn-soil':[450,228,150],
  'vn-fruiting':[680,186,170],'vn-primordium':[900,186,150],
  'vn-seta':[1100,186,150],'vn-volva':[1100,264,150],
  'vn-harvest':[1300,186,150],'vn-indusium':[1300,108,150]
};
const POSICIONES={
  'vn-humidifier':[-96,120],'vn-strain':[0,860],'vn-ventilation':[0,1380],
  'vn-humidity':[1000,340],'vn-substrate':[1000,860],'vn-co2':[1000,1380],
  'vn-light':[1960,-20],'vn-temperature':[1960,520],'vn-soil':[1960,1040],
  'vn-fruiting':[2900,860],'vn-primordium':[3864,860],
  'vn-seta':[4560,860],'vn-volva':[4560,1600],
  'vn-harvest':[5480,860],'vn-indusium':[5480,440]
};

const lecturas=(id,titulo,filas)=>`<section class="module catalog-module" data-module="${id}" data-module-option="${id}" data-module-kind="reading"><h3>${escape(titulo)}</h3><div class="catalog-module-content"><div class="fields">${filas.map(f=>`<div class="row"><span>${escape(f)}</span><output>—</output></div>`).join('')}</div></div></section>`;
 
const VISTA_CONJUNTO='<section class="module designed-module vista-conjunto" data-module="visualizer" data-module-option="visualizer" data-module-kind="reading"><h3>Visualizador</h3><button type="button" class="graph-photo substrate-simulation" data-preview="velo-conjunto" aria-label="Abrir visualizador del conjunto de setas"><img data-velo-conjunto hidden alt="Conjunto de setas VN-07 en el instante compartido"><span data-velo-conjunto-carga data-simulation-status>Preparando simulación…</span></button></section>';
const leido=id=>lecturas(id,MODULES[id].title,MODULES[id].fields);
 
function camposDe(body,valores={}){
  const out={};
  for(const [modulo,porEtiqueta] of Object.entries(valores)){
    const inicio=body.indexOf(`data-module="${modulo}"`);if(inicio<0)throw new Error(`Falta el módulo ${modulo}`);
    const fin=body.indexOf('</section>',inicio),card=body.slice(inicio,fin);
    for(const [etiqueta,valor] of Object.entries(porEtiqueta)){
      const campo=[...card.matchAll(/<label for="([^"]+)"[^>]*>([^<]*)<\/label>/g)].find(m=>m[2].trim()===escape(etiqueta))?.[1];
      if(!campo)throw new Error(`Falta «${etiqueta}» en ${modulo}`);out[campo]=valor;
    }
  }
  return out;
}
 
function conValores(body,fields){return body.replace(/<input\b[^>]*>/g,tag=>{const key=tag.match(/data-field="([^"]+)"/)?.[1];return key===undefined||fields[key]===undefined?tag:tag.replace(/ value="[^"]*"/,'').replace('<input',`<input value="${escape(fields[key])}"`);});}
const TIPO={Fungi:['green','92f57.svg','5cbab.svg','d9dcc.svg'],Ambiente:['pink','9b0b6.svg','2ee16.svg','2ee16.svg'],Herramienta:['cyan','7c480.svg','2ee16.svg','2ee16.svg']};
function catalogo(id,title,name,modulos,valores,{width=784,height=264}={}){
  const {category}=getCatalogNode(name),[type,dot,input,output]=TIPO[category]||TIPO.Herramienta;
  const tarjeta=m=>typeof m==='string'?renderCatalogModule(m,{name,nodeId:id}):m.html;
   
  const filas=modulos.length>1?Array.from({length:Math.ceil(modulos.length/2)},(_,i)=>modulos.slice(i*2,i*2+2)):null;
  const body=filas?filas.map(f=>`<div class="graph-row">${f.map(tarjeta).join('')}</div>`).join(''):modulos.map(tarjeta).join('');
  const initialFields=camposDe(body,valores);
  return {id,title,catalogName:name,category,kind:name==='Cepa'?'strain':'other',type,dot,input,output,width,height,body:conValores(body,initialFields),bodyClass:filas?'nodo-en-filas':undefined,initialFields,addedModules:[]};
}
function disenado(id,title,name,variant,valores={},{fixedOnly=true,addedModules=[],herramienta}={}){
  const {category}=getCatalogNode(name),d=buildDesignedTemplate(name,id,variant,herramienta?{[`${id}-tool-selection`]:herramienta}:{}, {fixedOnly}),initialFields=camposDe(d.body,valores);
  if(herramienta)initialFields[`${id}-tool-selection`]=herramienta;
  return {id,title,catalogName:name,category,kind:'designed',designVariant:d.profile.id||d.profile.reference,width:d.width,height:d.height,type:d.type,dot:d.dot,input:d.input,output:d.output,body:conValores(d.body,initialFields),bodyClass:d.bodyClass,initialFields,addedModules};
}
export function veloNodes(){
  const ambiente=(id,title,name,modulo,unidad,valores)=>catalogo(id,title,name,['properties',modulo],{properties:{Fuente:'Referencia de la especie','Ubicación':'Cámara de fructificación',Unidad:unidad,Inicio:'Huevo maduro'},[modulo]:valores});
  const cepa=disenado(CEPA,'Cepa','Cepa',undefined,{properties:{Especie:'Phallus indusiatus',Cepa:'VN-07',Origen:'Literatura'},inoculum:{Tipo:'Micelio vegetativo'}});
  Object.assign(cepa.initialFields,camposCepa);
  const seta=disenado('vn-seta','Seta 1','Seta',undefined,{}, {fixedOnly:false,addedModules:['development']});
  seta.body=seta.body.replace(/<div class="graph-photo designed-empty-surface">[\s\S]*?<\/div>/,'<button type="button" class="graph-photo mushroom-photo simulation-preview" data-preview="velo" aria-label="Abrir visualizador de Seta 1"><img data-velo-image hidden alt="Seta VN-07 en el instante compartido"><span data-velo-loading>Preparando simulación…</span></button>');
  const nodos=[
    cepa,
    disenado('vn-substrate','Sustrato 1','Sustrato','substrate3',{properties:{Tipo:'Aserrín de bambú colonizado',Cantidad:'1 kg'}}),
    catalogo('vn-soil','Suelo 1','Suelo',['properties','casing'],{properties:{Tipo:'Suelo sin esterilizar',Cantidad:'0,5',Unidad:'kg',Profundidad:'2 cm'},casing:{Material:'Suelo',Espesor:'2 cm','Humedad inicial':'60 %','Aplicación':'Sobre el sustrato colonizado'}}),
    ambiente('vn-temperature','Temperatura','Temperatura','temperature-control','°C',{'Temperatura objetivo (°C)':'24 °C',Fuente:'Referencia de la especie','Ubicación':'Cámara de fructificación','Variación temporal':'Constante'}),
    ambiente('vn-humidity','Humedad relativa','Humedad relativa','humidity-control','%',{'Humedad objetivo (%)':'92 %',Fuente:'Humidificación 1','Ubicación':'Cámara de fructificación','Variación temporal':'Constante'}),
    ambiente('vn-light','Luz','Luz','lighting','lx',{Intensidad:'200',Unidad:'lx',Espectro:'Blanco','Fotoperíodo (h)':'12','Dirección':'Cenital'}),
    ambiente('vn-co2','CO₂','CO₂','gas-control','ppm',{Gas:'CO₂','Concentración':'800',Unidad:'ppm',Fuente:'Aire renovado'}),
    disenado('vn-humidifier','Humidificación 1','Humidificación','humidification',{properties:{Tipo:'Atomizador',Capacidad:'500 ml',Material:'Plástico',Cobertura:'900 cm²'},'water-quality':{'Tipo de agua':'Agua destilada'},usage:{Frecuencia:'Cada 6 h','Volumen por ciclo':'20 ml'}},{fixedOnly:false,herramienta:'Atomizador'}),
    catalogo('vn-ventilation','Ventilación 1','Ventilación',['properties','airflow'],{properties:{Frecuencia:'Continua',Duración:'24 h',Caudal:'2 m³/h',Equipo:'Extractor'},airflow:{Caudal:'2',Unidad:'m³/h','Dirección':'Lateral','Renovaciones por hora':''}}),
    catalogo('vn-fruiting','Fructificación 1','Fructificación',['properties',{html:leido('environment')},'targets',{html:lecturas('response-reading','Respuesta al ambiente',['Velocidad de desarrollo','Largo del pie','Sombrero','Ancho del velo','Cantidad de setas'])},{html:VISTA_CONJUNTO}],{properties:{'Cultivo de origen':'Sustrato 1',Etapa:'Fructificación',Inicio:'Huevo maduro',Criterio:'Huevo de consistencia firme'},targets:{Etapa:'Despliegue del velo','Parámetro':'Humedad relativa','Mínimo':'90','Máximo':'95',Fuente:'Yang y Jong, 1987'}},{height:740}),
    disenado('vn-primordium','Primordio 1','Primordio',undefined,{},{addedModules:['morphology']}),
    seta,
    catalogo('vn-volva','Volva 1','Volva',[{html:lecturas('properties','Propiedades',['Seta de origen','Especie','Sector','Inicio'])},{html:lecturas('volva-reading','Apertura de la volva',['Estado','Apertura','Comienza','Termina'])}],{}),
    catalogo('vn-indusium','Indusio 1','Indusio',[{html:lecturas('properties','Propiedades',['Seta de origen','Especie','Sector','Inicio'])},{html:lecturas('veil-reading','Despliegue del velo',['Despliegue','Ancho actual','Ancho al final','Respecto de la referencia'])}],{}),
    catalogo('vn-harvest','Cosecha 1','Cosecha',['properties','harvest-plan',{html:lecturas('maturity','Madurez',['Estadio','Criterio','Instante','Fuente'])}],{properties:{Cultivo:'Seta 1','Técnica':'Corte en la base',Inicio:'Velo desplegado',Oleada:'1','Masa cosechada':''},'harvest-plan':{Madurez:'Velo desplegado','Parte a retirar':'Cuerpo fructífero sin volva','Técnica':'Corte en la base',Instante:'Al desplegarse el velo'}},{height:440})
  ];
  for(const n of nodos)[n.x,n.y]=POSICIONES[n.id];
  return nodos;
}
 
export function veloResumen(){
  const nodos=veloNodes(),v=(id,k)=>nodos.find(n=>n.id===id).initialFields[`${id}-${k}`];
  const detalle={'vn-strain':v('vn-strain','strain-species'),'vn-substrate':v('vn-substrate','substrate3-0'),'vn-soil':v('vn-soil','properties-0'),'vn-temperature':v('vn-temperature','temperature-control-0'),'vn-humidity':v('vn-humidity','humidity-control-0'),
    'vn-light':`${v('vn-light','lighting-0')} ${v('vn-light','lighting-1')}`,'vn-co2':`${v('vn-co2','gas-control-1')} ${v('vn-co2','gas-control-2')}`,'vn-humidifier':v('vn-humidifier','tool-selection'),'vn-ventilation':v('vn-ventilation','properties-3'),
    'vn-fruiting':'Desde el huevo maduro','vn-primordium':'Huevo','vn-seta':'VN-07','vn-volva':'Apertura','vn-indusium':'Despliegue del velo','vn-harvest':v('vn-harvest','properties-1')};
  return {links:veloLinks,lejos:veloLayout,nodes:nodos.map(({id,x,y,width,type,title})=>({id,x,y,width,type,title,detail:detalle[id]||''}))};
}
 
export function veloAmbiente(fields={},links=veloLinks){
  const lista=links.map(l=>Array.isArray(l)?{from:l[0],to:l[1],kind:l[2]}:l).filter(l=>l.kind!=='reading');
  return Object.fromEntries(Object.entries(linkedEnvironment('vn-fruiting',lista,fields)).map(([k,r])=>[k,r.value]));
}
let camposIniciales=null;
export const veloFieldsIniciales=()=>camposIniciales||=Object.assign({},...veloNodes().map(n=>n.initialFields));
export function veloRespuesta(fields=veloFieldsIniciales(),links=veloLinks){return respuestaVelo(veloAmbiente(fields,links),fields);}
 
 
const cifra=v=>{const m=String(v??'').replace(',','.').match(/\d+(?:\.\d+)?/);return m?Number(m[0]):0;};
export function veloConjunto(fields=veloFieldsIniciales(),links=veloLinks){
  const llega=id=>links.some(l=>{const [from,to,kind]=Array.isArray(l)?l:[l.from,l.to,l.kind];return from===id&&to==='vn-fruiting'&&kind!=='reading';});
  const f=k=>fields[k],conSustrato=llega('vn-substrate'),conSuelo=llega('vn-soil');
  const tipo=conSustrato?f('vn-substrate-substrate3-0')||'':'',kg=conSustrato?substrateMassKg(f('vn-substrate-substrate3-1')):null;
  const perfil=morphologyProfile(Object.fromEntries(Object.entries(fields).map(([k,value])=>[k,{value}])));
  const total=morfologia({...veloAmbiente(fields,links),substrateType:tipo,substrateMassKg:kg??undefined},perfil).count;
  const sueloKg=conSuelo?substrateMassKg(f('vn-soil-properties-1'),f('vn-soil-properties-2'))||0:0,espesorCm=conSuelo?cifra(f('vn-soil-casing-1')):0;
  return {total,ejemplares:ejemplaresDe(total,veloRespuesta(fields,links)),
    cultivo:{...medidasCultivo({sustratoKg:kg??1,sueloKg,espesorCm}),tipo,sustratoKg:kg,suelo:sueloKg>0&&espesorCm>0?f('vn-soil-casing-0')||f('vn-soil-properties-0')||'Suelo':'',sueloKg}};
}
 
export function veloConjuntoEn(t,conjunto,muestras){
  const lista=conjunto.ejemplares.map(e=>({...e,lectura:lecturaEn(t,e.respuesta,muestras)}));
  return {lista,total:conjunto.total,emergidos:lista.filter(e=>haEmergido(e.lectura.growth)).length,desplegados:lista.filter(e=>haDesplegado(e.lectura.growth)).length};
}
export const veloLabel=etiquetaHora;
 
const NODO_HITO={huevo:'vn-primordium',apertura:'vn-volva',emergencia:'vn-seta',despliegue:'vn-indusium',desplegado:'vn-indusium'};
export const veloMarkers=(respuesta=veloRespuesta())=>hitos(respuesta.velocidad).map(h=>({id:'vn-stage-'+h.id,label:h.hito,nodeId:NODO_HITO[h.id],time:h.time,file:'d50a5.svg',color:'#D4FE00'}));

const numero=(v,d=1)=>v===undefined||v===null||!Number.isFinite(v)?'—':v.toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d});
const mm=v=>v===undefined?'—':numero(v)+' mm';
const porciento=v=>numero(v,0)+' %';
const cambio=v=>{const d=Math.round((v-1)*100);return d===0?'Igual a la referencia':`${d>0?'+':'−'}${Math.abs(d)} %`;};
const instante=(g,velocidad)=>{const t=instanteDe(g,velocidad);return t===null?`No llega en ${HORAS} h`:etiquetaHora(t);};
 
export function veloLecturas(t,{fields=veloFieldsIniciales(),links=veloLinks,muestras}={}){
  const r=veloRespuesta(fields,links),l=lecturaEn(t,r,muestras),fin=lecturaEn(1,r,muestras),v=r.velocidad;
  const especie=fields['vn-strain-strain-species']||'—',etapa=l.etapa.label,conjunto=veloConjuntoEn(t,veloConjunto(fields,links));
  const emergio=instanteDe(.25,v);
  return {
    'vn-fruiting':{environment:{Fuente:'Nodos conectados'},'response-reading':{'Velocidad de desarrollo':`${numero(v,2)} ×`,'Largo del pie':cambio(r.pie),Sombrero:cambio(r.sombrero),'Ancho del velo':cambio(r.velo),'Cantidad de setas':String(conjunto.total)}},
    'vn-primordium':{properties:{'Cantidad detectada':String(conjunto.total),Estado:l.growth<.08?'Huevo cerrado':l.growth<.25?'Huevo abierto':'Emergido'},morphology:{'Diámetro actual':mm(l.altura===undefined?undefined:Math.min(l.altura,lecturaEn(0,r,muestras).altura)),'Diámetro proyectado':mm(lecturaEn(0,r,muestras).altura),'Simetría':'Radial'}},
    'vn-seta':{properties:{Especie:especie,'Cuerpos fructíferos':`${conjunto.emergidos} of ${conjunto.total}`,Estadio:etapa,'Días desde primordio':emergio===null||t<emergio?'Sin emerger':`${numero(horaDe(t-emergio)/24,1)}`},morphology:{'Diámetro de sombrero':mm(l.sombrero),'Longitud de tallo':mm(l.pie),'Simetría':'Radial'},
      development:{Estadio:etapa,Inicio:emergio===null?'Sin emerger':etiquetaHora(emergio),'Duración':instanteDe(.97,v)===null?`No se despliega en ${HORAS} h`:`${numero(horaDe(instanteDe(.97,v)-emergio),1)} h hasta desplegarse`,'Siguiente hito':l.proximo?`${l.proximo.hito} · ${etiquetaHora(l.proximo.time)}`:'Ninguno, velo desplegado'}},
    'vn-volva':{properties:{'Seta de origen':'Seta 1',Especie:especie,Sector:'Base',Inicio:'Huevo maduro'},'volva-reading':{Estado:l.apertura<1?'Cerrada':l.apertura>99?'Abierta':'Abriéndose',Apertura:porciento(l.apertura),Comienza:instante(.08,v),Termina:instante(.28,v)}},
    'vn-indusium':{properties:{'Seta de origen':'Seta 1',Especie:especie,Sector:'Bajo el sombrero',Inicio:instante(.25,v)},'veil-reading':{Despliegue:porciento(l.despliegue),'Ancho actual':mm(l.ancho),'Ancho al final':mm(fin.ancho),'Respecto de la referencia':cambio(r.velo)}},
    'vn-harvest':{maturity:{Estadio:etapa,Criterio:'Velo desplegado',Instante:instante(.97,v),Fuente:'Modelo simulado'}}
  };
}
export function renderVeloReadings(root,t,detail,{fields,links}={}){
  if(detail&&Math.abs(detail.time-t)>.0001)detail={...detail,image:null};
  for(const [id,modulos] of Object.entries(veloLecturas(t,{fields,links,muestras:detail?.muestras}))){
    const nodo=root.querySelector(`.node[data-id="${id}"]`);if(!nodo)continue;
    for(const [modulo,filas] of Object.entries(modulos))for(const fila of nodo.querySelectorAll(`[data-module="${modulo}"] .row`)){
      const valor=filas[fila.querySelector('span')?.textContent.trim()],salida=fila.querySelector('output');
      if(valor!==undefined&&salida&&salida.textContent!==valor)salida.textContent=valor;
    }
  }
  if(detail?.image){root.querySelectorAll('[data-velo-image]').forEach(el=>{el.src=detail.image;el.dataset.time=String(detail.time);el.hidden=false;});root.querySelectorAll('[data-velo-loading]').forEach(el=>el.hidden=true);}
  else if(!detail){root.querySelectorAll('[data-velo-image]').forEach(el=>el.hidden=true);root.querySelectorAll('[data-velo-loading]').forEach(el=>el.hidden=false);}
}
 
export function renderVeloConjunto(root,detail){
  if(!detail?.image)return;
  root.querySelectorAll('[data-velo-conjunto]').forEach(el=>{el.src=detail.image;el.dataset.time=String(detail.time);el.hidden=false;});
  root.querySelectorAll('[data-velo-conjunto-carga]').forEach(el=>el.hidden=true);
}
