 
 
 
import {getCatalogNode} from './node-catalog.js';

const COLUMNA=170,FILA=60,LEJOS=104,PASO=19,TIPO={Fungi:'green',Ambiente:'pink',Herramienta:'cyan'};
 
const PROPIOS={Spawn:'pink',Primordios:'green',Setas:'green'};
export const tipoDe=titulo=>{const nombre=titulo.replace(/ \d+$/,'');return PROPIOS[nombre]||TIPO[getCatalogNode(nombre)?.category];};

function crear(){
  const nodes=[],links=[],lejos={};
  return {nodes,links,lejos,
     
    nodo(id,title,detail,columna,y,de=[],kind='connection'){nodes.push({id,title,detail,type:tipoDe(title)});lejos[id]=[columna*COLUMNA,y];for(const origen of [de].flat())links.push([origen,id,kind]);return id;},
    unir(de,a){links.push([de,a,'connection']);}};
}
 
function condiciones(r,lista,columna,destino){lista.forEach(([title,detail],i)=>{r.nodo('condicion-'+i,title,detail,columna,[-FILA,FILA,-LEJOS,LEJOS][i]);r.unir('condicion-'+i,destino);});}
function medio(r,detalle){
  r.nodo('nutrientes','Nutrientes',detalle,0,0);r.nodo('sustrato-1','Sustrato 1','Base gelificada',1,PASO,'nutrientes');
  return r.nodo('esterilizacion-1','Esterilización 1','Autoclave',2,0,'sustrato-1');
}

 
function placa(p){
  const r=crear(),de=k=>Object.fromEntries(p.nodes[k]),fungi=de('fungi'),ambiente=de('environment'),util=de('tools'),repique=/T2/.test(fungi.Micelio);
  medio(r,fungi['Placa de Petri']);
  if(p.cultureKind==='silvestre'){
    r.nodo('clonacion','Clonación de tejido',fungi.Muestra||'Seta silvestre',0,FILA);r.nodo('aislamiento','Aislamiento','Cultivo puro',1,FILA+PASO,'clonacion');r.nodo('cepa','Cepa',fungi.Cepa,2,FILA,'aislamiento');
  }else{r.nodo('cepa','Cepa',fungi.Cepa,1,FILA+PASO);r.nodo('inoculacion','Inoculación','Siembra puntual',2,FILA,'cepa');}
  let c=3,ultima=r.nodo('placa-1',repique?'Placa de Petri 1':'Placa de Petri',repique?'T1':'90 mm',c,PASO,['esterilizacion-1',p.cultureKind==='silvestre'?'cepa':'inoculacion']);
  if(repique){r.nodo('extraccion','Extracción','Corte circular',4,0,ultima);ultima=r.nodo('placa-2','Placa de Petri 2','T2',c=5,PASO,'extraccion');}
  const incubacion=r.nodo('incubacion','Incubación','Cámara de cultivo',c+1,0,ultima);
  condiciones(r,[['Temperatura',ambiente.Temperatura],['Humedad relativa',ambiente.Humedad],...(ambiente.Fotoperíodo||ambiente.Luz?[['Luz',ambiente.Fotoperíodo||ambiente.Luz]]:[]),...(ambiente.Ventilación?[['Ventilación',ambiente.Ventilación]]:[])],c,incubacion);
  r.nodo('micelio','Micelio',`Día ${p.day}`,c+2,0,incubacion);
  r.nodo('sensor','Sensor ambiental',util.Sensor||util.Termohigrómetro,c+2,FILA,incubacion,'reading');
  const lecturas=[...(util.Cámara?[['Registro experimental',`Cámara · ${util.Cámara}`]]:[]),...(util.Balanza?[['Análisis de muestra','Balanza']]:[])];
  lecturas.forEach(([title,detail],i)=>r.nodo('lectura-'+i,title,detail,c+3,lecturas.length===1?0:i?39:-39,'micelio','reading'));
  return r;
}

 
const COMPOST={sustrato:'Compost',tratamiento:['Pasteurización','Vapor'],siembra:'Capas alternadas'};
const BLOQUE={sustrato:'Aserrín suplementado',tratamiento:['Esterilización 3','Autoclave'],siembra:'Siembra puntual'};
const TRONCO={soporte:'Tarugos de madera',sustrato:'Tronco de cultivo',siembra:'Orificios en el tronco'};
const HUMEDAD=['Humidificación','Atomizador'],AIRE=['Ventilación','Extractor'],LUZ=['Luz','12/12 h'],COBERTURA=['Capa de cobertura','Suelo'],RIEGO=['Riego','Atomizador'],REMOJO=['Rehidratación','Remojo'];
export const RECETAS={
  'chlorophyllum-1':{...COMPOST,extraccion:true,condiciones:[HUMEDAD,AIRE]},
  'chlorophyllum-2':{...COMPOST,condiciones:[HUMEDAD,COBERTURA]},
  'chlorophyllum-3':{...COMPOST,condiciones:[HUMEDAD,AIRE,LUZ]},
  'chlorophyllum-4':{...COMPOST,condiciones:[AIRE,COBERTURA,RIEGO]},
  'chlorophyllum-5':{...COMPOST,clonacion:true,condiciones:[HUMEDAD,LUZ]},
  'coprinus-1':{...COMPOST,extraccion:true,clonacion:true,condiciones:[HUMEDAD,COBERTURA,AIRE]},
  'edodes-tronco-1':{...TRONCO,extraccion:true,clonacion:true,condiciones:[RIEGO,REMOJO]},
  'edodes-roble-1':{...TRONCO,extraccion:true,condiciones:[LUZ,REMOJO,RIEGO]},
  'edodes-rojas-1':{...BLOQUE,extraccion:true,condiciones:[HUMEDAD,AIRE]},
  'edodes-rojas-2':{...BLOQUE,extraccion:true,condiciones:[HUMEDAD,REMOJO,LUZ]},
  'edodes-rojas-3':{...BLOQUE,extraccion:true,clonacion:true,condiciones:[HUMEDAD,AIRE,LUZ]}
};
function seta(p){
  const r=crear(),x=RECETAS[p.id]||RECETAS['chlorophyllum-1'];
  medio(r,p.group.name==='Lentinula edodes'?'Extracto de malta':'PDA modificado');
  if(x.clonacion)r.nodo('clonacion','Clonación de tejido','Seta silvestre',1,FILA+PASO);
  r.nodo('cepa','Cepa',p.group.name,2,FILA,x.clonacion?'clonacion':[]);
  let c=3,ultima=r.nodo('placa-1','Placa de Petri','90 mm',c,PASO,['esterilizacion-1','cepa']);
  if(x.extraccion)ultima=r.nodo('extraccion','Extracción','Corte circular',++c,0,ultima);
  r.nodo('sustrato-2','Sustrato 2',x.soporte||'Grano de trigo',c,-FILA);r.nodo('esterilizacion-2','Esterilización 2','Autoclave',c+1,-FILA,'sustrato-2');
  r.nodo('inoculacion-1','Inoculación 1','Siembra puntual',c+1,0,ultima);
  r.nodo('spawn','Spawn',x.soporte||'Grano de trigo',c+2,0,['inoculacion-1','esterilizacion-2']);
  r.nodo('inoculacion-2','Inoculación 2',x.siembra,c+3,PASO,'spawn');
  if(x.tratamiento)r.nodo('tratamiento',...x.tratamiento,c+3,-FILA);
  r.nodo('sustrato-3','Sustrato 3',x.sustrato,c+4,0,['inoculacion-2',...(x.tratamiento?['tratamiento']:[])]);
  r.nodo('fructificacion','Fructificación','Primera oleada',c+5,0,'sustrato-3');condiciones(r,x.condiciones,c+4,'fructificacion');
  r.nodo('setas','Setas',`${p.records||1} ${p.records>1?'registros':'registro'}`,c+6,-39,'fructificacion','reading');
  r.nodo('primordios','Primordios','Etapa inicial',c+6,39,'fructificacion','reading');
  return r;
}
export const recorridoDe=p=>{const {nodes,links,lejos}=p.nodes&&p.cultureKind?placa(p):seta(p);return {nodes,links,lejos};};
